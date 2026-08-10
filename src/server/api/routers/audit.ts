import { z } from "zod";
import { createTRPCRouter, protectedProcedure } from "../trpc";

export const auditRouter = createTRPCRouter({
  list: protectedProcedure
    .input(
      z
        .object({
          reconciliationRunId: z.string().optional(),
          limit: z.number().min(1).max(100).default(50),
          offset: z.number().default(0),
        })
        .optional()
    )
    .query(async ({ ctx, input }) => {
      const prisma = await ctx.getPrisma();

      const where = input?.reconciliationRunId
        ? { reconciliationRunId: input.reconciliationRunId }
        : {};

      const [logs, total] = await Promise.all([
        prisma.auditLog.findMany({
          where,
          orderBy: { createdAt: "desc" },
          take: input?.limit ?? 50,
          skip: input?.offset ?? 0,
          include: {
            user: {
              select: { name: true, email: true },
            },
          },
        }),
        prisma.auditLog.count({ where }),
      ]);

      return { logs, total };
    }),

  getRunAudit: protectedProcedure
    .input(z.object({ runId: z.string() }))
    .query(async ({ ctx, input }) => {
      const prisma = await ctx.getPrisma();

      return prisma.auditLog.findMany({
        where: { reconciliationRunId: input.runId },
        orderBy: { createdAt: "desc" },
        include: {
          user: {
            select: { name: true, email: true },
          },
        },
      });
    }),
});
