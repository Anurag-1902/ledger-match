import type { ParsedFile } from "./file-parser";

export type MatchResult = {
  ledgerRow: Record<string, unknown>;
  bankRow: Record<string, unknown>;
  confidence: number;
  reasons: string[];
};

export type ReconciliationResult = {
  matches: MatchResult[];
  unmatchedLedger: Record<string, unknown>[];
  unmatchedBank: Record<string, unknown>[];
};

function normalizeAmount(value: unknown): number | null {
  if (value === null || value === undefined) return null;
  if (typeof value === "number") return value;
  if (typeof value === "string") {
    const cleaned = value.replace(/[$,\s]/g, "");
    const num = parseFloat(cleaned);
    if (!isNaN(num)) return num;
  }
  return null;
}

function parseDate(value: unknown): Date | null {
  if (value === null || value === undefined) return null;
  if (value instanceof Date) return value;
  if (typeof value === "number") {
    if (value > 30000 && value < 50000) {
      return new Date(Math.round((value - 25569) * 86400 * 1000));
    }
    return new Date(value);
  }
  if (typeof value === "string") {
    const date = new Date(value);
    if (!isNaN(date.getTime())) return date;
  }
  return null;
}

function descriptionSimilarity(d1: string, d2: string): number {
  const words1 = d1
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, "")
    .split(/\s+/)
    .filter((w) => w.length > 2);
  const words2 = d2
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, "")
    .split(/\s+/)
    .filter((w) => w.length > 2);

  if (words1.length === 0 || words2.length === 0) return 0;

  const common = words1.filter((w) => words2.includes(w));
  return (2 * common.length) / (words1.length + words2.length);
}

function amountWithinTolerance(
  amount1: number,
  amount2: number,
  tolerance = 0.0001
): boolean {
  const diff = Math.abs(amount1 - amount2);
  const maxAmount = Math.max(Math.abs(amount1), Math.abs(amount2));
  if (maxAmount === 0) return diff === 0;
  return diff / maxAmount <= tolerance;
}

function dateWithinTolerance(date1: Date, date2: Date, days = 1): boolean {
  const diffMs = Math.abs(date1.getTime() - date2.getTime());
  return diffMs <= days * 24 * 60 * 60 * 1000;
}

export function reconcileTransactions(
  ledger: ParsedFile,
  bank: ParsedFile,
  mappings: { ledgerColumn: string; bankColumn: string }[]
): ReconciliationResult {
  const dateMapping = mappings.find(
    (m) =>
      m.ledgerColumn.toLowerCase().includes("date") ||
      m.bankColumn.toLowerCase().includes("date")
  );
  const amountMapping = mappings.find(
    (m) =>
      m.ledgerColumn.toLowerCase().includes("amount") ||
      m.ledgerColumn.toLowerCase().includes("amt") ||
      m.bankColumn.toLowerCase().includes("amount") ||
      m.bankColumn.toLowerCase().includes("amt")
  );
  const descMapping = mappings.find(
    (m) =>
      m.ledgerColumn.toLowerCase().includes("desc") ||
      m.ledgerColumn.toLowerCase().includes("memo") ||
      m.ledgerColumn.toLowerCase().includes("narr") ||
      m.bankColumn.toLowerCase().includes("desc") ||
      m.bankColumn.toLowerCase().includes("memo") ||
      m.bankColumn.toLowerCase().includes("narr")
  );

  const matches: MatchResult[] = [];
  const unmatchedLedger: Record<string, unknown>[] = [];
  const unmatchedBank = new Map<number, Record<string, unknown>>();

  bank.rows.forEach((row, index) => unmatchedBank.set(index, row));

  for (const ledgerRow of ledger.rows) {
    let bestMatch: { bankIndex: number; confidence: number; reasons: string[] } | null =
      null;

    const ledgerAmount = amountMapping
      ? normalizeAmount(ledgerRow[amountMapping.ledgerColumn])
      : null;
    const ledgerDate = dateMapping
      ? parseDate(ledgerRow[dateMapping.ledgerColumn])
      : null;
    const ledgerDesc = descMapping
      ? String(ledgerRow[descMapping.ledgerColumn] ?? "")
      : "";

    for (const [bankIndex, bankRow] of unmatchedBank.entries()) {
      const bankAmount = amountMapping
        ? normalizeAmount(bankRow[amountMapping.bankColumn])
        : null;
      const bankDate = dateMapping
        ? parseDate(bankRow[dateMapping.bankColumn])
        : null;
      const bankDesc = descMapping
        ? String(bankRow[descMapping.bankColumn] ?? "")
        : "";

      let score = 0;
      const reasons: string[] = [];

      if (ledgerAmount !== null && bankAmount !== null) {
        if (amountWithinTolerance(ledgerAmount, bankAmount)) {
          score += 0.5;
          reasons.push("Amount matched");
        }
      }

      if (ledgerDate && bankDate) {
        if (dateWithinTolerance(ledgerDate, bankDate)) {
          score += 0.2;
          reasons.push("Date matched");
        }
      }

      if (ledgerDesc && bankDesc) {
        const descScore = descriptionSimilarity(ledgerDesc, bankDesc);
        if (descScore > 0.3) {
          score += descScore * 0.3;
          reasons.push("Description similar");
        }
      }

      if (score > 0.5 && (!bestMatch || score > bestMatch.confidence)) {
        bestMatch = { bankIndex, confidence: score, reasons };
      }
    }

    if (bestMatch) {
      const bankRow = unmatchedBank.get(bestMatch.bankIndex)!;
      matches.push({
        ledgerRow,
        bankRow,
        confidence: bestMatch.confidence,
        reasons: bestMatch.reasons,
      });
      unmatchedBank.delete(bestMatch.bankIndex);
    } else {
      unmatchedLedger.push(ledgerRow);
    }
  }

  return {
    matches,
    unmatchedLedger,
    unmatchedBank: Array.from(unmatchedBank.values()),
  };
}
