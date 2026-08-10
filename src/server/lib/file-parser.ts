import * as XLSX from "xlsx";

export type ParsedFile = {
  headers: string[];
  rows: Record<string, unknown>[];
  fileName: string;
};

export function parseFile(fileName: string, buffer: Buffer): ParsedFile {
  const isExcel =
    fileName.endsWith(".xlsx") ||
    fileName.endsWith(".xls") ||
    fileName.endsWith(".csv");

  if (!isExcel) {
    throw new Error("Only CSV and XLSX files are supported");
  }

  const workbook = XLSX.read(buffer, { type: "buffer" });
  const firstSheet = workbook.Sheets[workbook.SheetNames[0]];
  const jsonData = XLSX.utils.sheet_to_json(firstSheet, { header: 1 }) as unknown[][];

  if (jsonData.length < 2) {
    throw new Error("File must contain at least a header row and one data row");
  }

  const headers = (jsonData[0] as string[]).map((h) => String(h).trim());
  const rows = jsonData.slice(1).map((row) => {
    const record: Record<string, unknown> = {};
    headers.forEach((header, index) => {
      record[header] = row[index];
    });
    return record;
  });

  return {
    headers,
    rows,
    fileName,
  };
}
