export function escapeCsvCell(value: unknown): string {
  if (value === null || value === undefined) {
    return "";
  }
  const str = String(value);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function buildCsvContent(
  columns: string[],
  rows: Array<Record<string, unknown>>,
): string {
  const headerLine = columns.map(escapeCsvCell).join(",");
  const dataLines = rows.map((row) => columns.map((col) => escapeCsvCell(row[col])).join(","));
  return [headerLine, ...dataLines].join("\r\n");
}

export function exportRowsToCsv(
  filename: string,
  columns: string[],
  rows: Array<Record<string, unknown>>,
): void {
  const csvText = buildCsvContent(columns, rows);
  const blob = new Blob([csvText], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename.endsWith(".csv") ? filename : `${filename}.csv`;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}
