import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { Prisma } from "@/generated/prisma/client";
import { createTRPCRouter, protectedProcedure } from "../trpc";
import { parseFile } from "@/server/lib/file-parser";
import { suggestColumnMappings } from "@/server/lib/column-mapper";
import { reconcileTransactions } from "@/server/lib/matcher";

const fileUploadInput = z.object({
  ledgerFile: z.object({
    name: z.string(),
    data: z.string(), // base64
  }),
  bankFile: z.object({
    name: z.string(),
    data: z.string(), // base64
  }),
});

const runReconciliationInput = z.object({
  ledgerFile: z.object({
    name: z.string(),
    data: z.string(),
  }),
  bankFile: z.object({
    name: z.string(),
    data: z.string(),
  }),
  mappings: z.array(
    z.object({
      ledgerColumn: z.string(),
      bankColumn: z.string(),
    })
  ),
});

const updateTransactionInput = z.object({
  reconciliationRunId: z.string(),
  transactionId: z.string(),
  status: z.enum(["MANUALLY_VERIFIED", "NEEDS_REVIEW"]),
  notes: z.string().optional(),
});

function base64ToBuffer(base64: string): Buffer {
  return Buffer.from(base64, "base64");
}

export const reconciliationRouter = createTRPCRouter({
  parseFiles: protectedProcedure
    .input(fileUploadInput)
    .mutation(async ({ ctx, input }) => {
      try {
        const ledgerBuffer = base64ToBuffer(input.ledgerFile.data);
        const bankBuffer = base64ToBuffer(input.bankFile.data);

        const ledger = parseFile(input.ledgerFile.name, ledgerBuffer);
        const bank = parseFile(input.bankFile.name, bankBuffer);

        const mappings = suggestColumnMappings(ledger.headers, bank.headers);

        return {
          ledger: {
            headers: ledger.headers,
            preview: ledger.rows.slice(0, 5),
            totalRows: ledger.rows.length,
          },
          bank: {
            headers: bank.headers,
            preview: bank.rows.slice(0, 5),
            totalRows: bank.rows.length,
          },
          suggestedMappings: mappings,
        };
      } catch (error) {
        console.error("Parse error:", error);
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: error instanceof Error ? error.message : "Failed to parse files",
        });
      }
    }),

  runReconciliation: protectedProcedure
    .input(runReconciliationInput)
    .mutation(async ({ ctx, input }) => {
      const session = ctx.session;

      try {
        const ledgerBuffer = base64ToBuffer(input.ledgerFile.data);
        const bankBuffer = base64ToBuffer(input.bankFile.data);

        const ledger = parseFile(input.ledgerFile.name, ledgerBuffer);
        const bank = parseFile(input.bankFile.name, bankBuffer);

        const result = reconcileTransactions(ledger, bank, input.mappings);

        const prisma = await ctx.getPrisma();

        const run = await prisma.reconciliationRun.create({
          data: {
            userId: session.user.id,
            ledgerFile: input.ledgerFile.name,
            bankFile: input.bankFile.name,
            totalLedger: ledger.rows.length,
            totalBank: bank.rows.length,
            matchedCount: result.matches.length,
            unmatchedLedgerCount: result.unmatchedLedger.length,
            unmatchedBankCount: result.unmatchedBank.length,
            status: "completed",
          },
        });

        const transactionData: Prisma.TransactionCreateManyInput[] = [
          ...ledger.rows.map((row, index) => ({
            reconciliationRunId: run.id,
            sourceType: "LEDGER" as const,
            rowIndex: index,
            amount: new Prisma.Decimal(0),
            rawData: row as unknown as Prisma.InputJsonValue,
          })),
          ...bank.rows.map((row, index) => ({
            reconciliationRunId: run.id,
            sourceType: "BANK" as const,
            rowIndex: index,
            amount: new Prisma.Decimal(0),
            rawData: row as unknown as Prisma.InputJsonValue,
          })),
        ];

        await prisma.transaction.createMany({
          data: transactionData,
        });

        const createdTransactions = await prisma.transaction.findMany({
          where: { reconciliationRunId: run.id },
        });

        const ledgerTxns = createdTransactions.filter((t) => t.sourceType === "LEDGER");
        const bankTxns = createdTransactions.filter((t) => t.sourceType === "BANK");

        const amountMapping = input.mappings.find(
          (m) =>
            m.ledgerColumn.toLowerCase().includes("amount") ||
            m.ledgerColumn.toLowerCase().includes("amt")
        );
        const dateMapping = input.mappings.find(
          (m) =>
            m.ledgerColumn.toLowerCase().includes("date") ||
            m.bankColumn.toLowerCase().includes("date")
        );

        for (const match of result.matches) {
          const ledgerIndex = ledger.rows.findIndex(
            (r) => JSON.stringify(r) === JSON.stringify(match.ledgerRow)
          );
          const bankIndex = bank.rows.findIndex(
            (r) => JSON.stringify(r) === JSON.stringify(match.bankRow)
          );

          const ledgerTxn = ledgerTxns[ledgerIndex];
          const bankTxn = bankTxns[bankIndex];

          if (ledgerTxn && bankTxn) {
            const amount = amountMapping
              ? new Prisma.Decimal(String(match.ledgerRow[amountMapping.ledgerColumn] ?? "0").replace(/[$,\s]/g, ""))
              : new Prisma.Decimal(0);

            const date = dateMapping
              ? new Date(String(match.ledgerRow[dateMapping.ledgerColumn]))
              : null;

            await prisma.transaction.update({
              where: { id: ledgerTxn.id },
              data: {
                amount,
                date,
                matchStatus: "MATCHED",
                matchedWithId: bankTxn.id,
                matchConfidence: new Prisma.Decimal(match.confidence.toFixed(4)),
                matchReason: match.reasons.join(", "),
              },
            });

            const bankAmount = amountMapping
              ? new Prisma.Decimal(String(match.bankRow[amountMapping.bankColumn] ?? "0").replace(/[$,\s]/g, ""))
              : new Prisma.Decimal(0);

            const bankDate = dateMapping
              ? new Date(String(match.bankRow[dateMapping.bankColumn]))
              : null;

            await prisma.transaction.update({
              where: { id: bankTxn.id },
              data: {
                amount: bankAmount,
                date: bankDate,
                matchStatus: "MATCHED",
                matchedWithId: ledgerTxn.id,
                matchConfidence: new Prisma.Decimal(match.confidence.toFixed(4)),
                matchReason: match.reasons.join(", "),
              },
            });
          }
        }

        for (const row of result.unmatchedLedger) {
          const index = ledger.rows.findIndex(
            (r) => JSON.stringify(r) === JSON.stringify(row)
          );
          const txn = ledgerTxns[index];
          if (txn) {
            const amount = amountMapping
              ? new Prisma.Decimal(String(row[amountMapping.ledgerColumn] ?? "0").replace(/[$,\s]/g, ""))
              : new Prisma.Decimal(0);
            const date = dateMapping
              ? new Date(String(row[dateMapping.ledgerColumn]))
              : null;

            await prisma.transaction.update({
              where: { id: txn.id },
              data: { amount, date, matchStatus: "UNMATCHED_LEDGER" },
            });
          }
        }

        for (const row of result.unmatchedBank) {
          const index = bank.rows.findIndex(
            (r) => JSON.stringify(r) === JSON.stringify(row)
          );
          const txn = bankTxns[index];
          if (txn) {
            const amount = amountMapping
              ? new Prisma.Decimal(String(row[amountMapping.bankColumn] ?? "0").replace(/[$,\s]/g, ""))
              : new Prisma.Decimal(0);
            const date = dateMapping
              ? new Date(String(row[dateMapping.bankColumn]))
              : null;

            await prisma.transaction.update({
              where: { id: txn.id },
              data: { amount, date, matchStatus: "UNMATCHED_BANK" },
            });
          }
        }

        await prisma.auditLog.create({
          data: {
            reconciliationRunId: run.id,
            userId: session.user.id,
            action: "RECONCILIATION_RUN",
            details: {
              ledgerFile: input.ledgerFile.name,
              bankFile: input.bankFile.name,
              totalLedger: ledger.rows.length,
              totalBank: bank.rows.length,
              matchedCount: result.matches.length,
            },
          },
        });

        return {
          runId: run.id,
          summary: {
            totalLedger: ledger.rows.length,
            totalBank: bank.rows.length,
            matchedCount: result.matches.length,
            unmatchedLedgerCount: result.unmatchedLedger.length,
            unmatchedBankCount: result.unmatchedBank.length,
          },
        };
      } catch (error) {
        console.error("Reconciliation error:", error);
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message:
            error instanceof Error ? error.message : "Failed to run reconciliation",
        });
      }
    }),

  getRun: protectedProcedure
    .input(z.object({ runId: z.string() }))
    .query(async ({ ctx, input }) => {
      const prisma = await ctx.getPrisma();

      const run = await prisma.reconciliationRun.findUnique({
        where: { id: input.runId },
        include: {
          transactions: {
            orderBy: [{ sourceType: "asc" }, { rowIndex: "asc" }],
          },
          user: {
            select: { name: true, email: true },
          },
        },
      });

      if (!run) {
        throw new TRPCError({ code: "NOT_FOUND", message: "Run not found" });
      }

      return run;
    }),

  listRuns: protectedProcedure.query(async ({ ctx }) => {
    const session = ctx.session;
    const prisma = await ctx.getPrisma();

    return prisma.reconciliationRun.findMany({
      where: { userId: session.user.id },
      orderBy: { createdAt: "desc" },
      include: {
        user: {
          select: { name: true, email: true },
        },
        _count: {
          select: { transactions: true },
        },
      },
    });
  }),

  updateTransactionStatus: protectedProcedure
    .input(updateTransactionInput)
    .mutation(async ({ ctx, input }) => {
      const session = ctx.session;
      const prisma = await ctx.getPrisma();

      const txn = await prisma.transaction.findFirst({
        where: {
          id: input.transactionId,
          reconciliationRunId: input.reconciliationRunId,
        },
      });

      if (!txn) {
        throw new TRPCError({ code: "NOT_FOUND", message: "Transaction not found" });
      }

      await prisma.transaction.update({
        where: { id: input.transactionId },
        data: {
          matchStatus: input.status,
          reviewNotes: input.notes,
          reviewedBy: session.user.name,
          reviewedAt: new Date(),
        },
      });

      await prisma.auditLog.create({
        data: {
          reconciliationRunId: input.reconciliationRunId,
          userId: session.user.id,
          action: "MANUAL_REVIEW",
          details: {
            transactionId: input.transactionId,
            status: input.status,
            notes: input.notes,
          },
        },
      });

      return { success: true };
    }),
});
