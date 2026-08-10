export type ColumnMapping = {
  ledgerColumn: string;
  bankColumn: string;
  confidence: number;
};

const COLUMN_ALIASES: Record<string, string[]> = {
  date: [
    "date",
    "txn date",
    "transaction date",
    "posted date",
    "date posted",
    "value date",
    "booking date",
    "posting date",
    "dt",
    "trx_date",
    "date_time",
  ],
  description: [
    "description",
    "desc",
    "memo",
    "narrative",
    " particulars",
    "details",
    "transaction description",
    "payee",
    "merchant",
    "note",
    "purpose",
    "ref",
    "reference",
    "narration",
    "transaction id",
  ],
  amount: [
    "amount",
    "txn amount",
    "transaction amount",
    "debit",
    "credit",
    "value",
    "sum",
    "total",
    "amt",
    "amount_usd",
    "amount_local",
    "amount_currency",
    "debit amount",
    "credit amount",
    "payment",
    "money",
    "price",
    "cost",
  ],
  balance: [
    "balance",
    "running balance",
    "available balance",
    "ending balance",
    "current balance",
  ],
  type: [
    "type",
    "transaction type",
    "txn type",
    "category",
    "transaction code",
    "debit/credit",
    "dc",
  ],
};

function normalizeColumn(col: string): string {
  return col
    .toLowerCase()
    .replace(/[_\.\-$]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function scoreColumnMatch(col1: string, col2: string): number {
  const n1 = normalizeColumn(col1);
  const n2 = normalizeColumn(col2);

  if (n1 === n2) return 1.0;
  if (n1.includes(n2) || n2.includes(n1)) return 0.9;

  const words1 = n1.split(" ");
  const words2 = n2.split(" ");
  const common = words1.filter((w) => words2.includes(w));
  const similarity = common.length / Math.max(words1.length, words2.length);
  return similarity;
}

function getColumnCategory(column: string): string | null {
  const normalized = normalizeColumn(column);
  for (const [category, aliases] of Object.entries(COLUMN_ALIASES)) {
    if (aliases.some((a) => normalized === a || normalized.includes(a))) {
      return category;
    }
    for (const alias of aliases) {
      if (alias.includes(normalized)) {
        return category;
      }
    }
  }
  return null;
}

export function suggestColumnMappings(
  ledgerHeaders: string[],
  bankHeaders: string[]
): ColumnMapping[] {
  const mappings: ColumnMapping[] = [];
  const usedBank = new Set<string>();

  for (const ledgerCol of ledgerHeaders) {
    const ledgerCategory = getColumnCategory(ledgerCol);
    if (!ledgerCategory) continue;

    let bestMatch: { bankColumn: string; confidence: number } | null = null;

    for (const bankCol of bankHeaders) {
      if (usedBank.has(bankCol)) continue;

      const bankCategory = getColumnCategory(bankCol);
      let confidence = 0;

      if (ledgerCategory === bankCategory) {
        confidence = 0.7;
        const nameScore = scoreColumnMatch(ledgerCol, bankCol);
        confidence = Math.max(confidence, nameScore * 0.85 + 0.15);
      } else {
        confidence = scoreColumnMatch(ledgerCol, bankCol) * 0.3;
      }

      if (confidence > 0.5 && (!bestMatch || confidence > bestMatch.confidence)) {
        bestMatch = { bankColumn: bankCol, confidence };
      }
    }

    if (bestMatch) {
      mappings.push({
        ledgerColumn: ledgerCol,
        bankColumn: bestMatch.bankColumn,
        confidence: bestMatch.confidence,
      });
      usedBank.add(bestMatch.bankColumn);
    }
  }

  return mappings.sort((a, b) => b.confidence - a.confidence);
}
