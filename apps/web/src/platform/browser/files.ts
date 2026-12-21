import Papa from "papaparse";
import {
  createStatement,
  parseCsvRows,
  parseExcelRows,
  MAX_FILE_ROWS,
  type StatementFile,
} from "@hamster-ledger/importers";
const MAX_FILE_MEGABYTES = 10;
const BYTES_PER_KIB = 1024;
const MAX_FILE_BYTES = MAX_FILE_MEGABYTES * BYTES_PER_KIB * BYTES_PER_KIB;
const HEX_RADIX = 16;
const TWO_DIGITS = 2;
function normalizeExcelCell(value: unknown): string {
  if (value instanceof Date) {
    if (!Number.isFinite(value.getTime()))
      throw new Error("Excel 日期单元格无效。");
    const pad = (part: number): string =>
      String(part).padStart(TWO_DIGITS, "0");
    return `${value.getFullYear()}-${pad(value.getMonth() + 1)}-${pad(value.getDate())} ${pad(value.getHours())}:${pad(value.getMinutes())}:${pad(value.getSeconds())}`;
  }
  return String(value ?? "");
}
function readDelimited(text: string): string[][] {
  return parseCsvRows({
    text,
    parse: (options) =>
      Papa.parse<string[]>(text, { ...options, skipEmptyLines: false }),
  });
}
export async function readStatement(file: File): Promise<StatementFile> {
  if (file.size > MAX_FILE_BYTES)
    throw new Error("文件超过 10 MB，请按月拆分后导入。");
  const buffer = await file.arrayBuffer();
  const hash = Array.from(
    new Uint8Array(await crypto.subtle.digest("SHA-256", buffer)),
    (byte) => byte.toString(HEX_RADIX).padStart(TWO_DIGITS, "0"),
  ).join("");
  let rows: string[][];
  if (/\.csv$/i.test(file.name)) {
    const utf8 = new TextDecoder("utf-8").decode(buffer);
    const text = utf8.includes("\uFFFD")
      ? new TextDecoder("gb18030").decode(buffer)
      : utf8;
    rows = readDelimited(text);
  } else if (/\.xlsx?$/i.test(file.name)) {
    const XLSX = await import("xlsx");
    const workbook = XLSX.read(buffer, {
      type: "array",
      cellDates: true,
      nodim: true,
      sheetRows: MAX_FILE_ROWS + 1,
    });
    if (workbook.SheetNames.length !== 1)
      throw new Error("此文件包含多个工作表，请每次导入一个账单工作表。");
    const sheet = workbook.Sheets[workbook.SheetNames[0]];
    rows = XLSX.utils
      .sheet_to_json<unknown[]>(sheet, {
        header: 1,
        raw: true,
        defval: "",
      })
      .map((row) => row.map(normalizeExcelCell));
    rows = parseExcelRows(rows, readDelimited);
  } else {
    throw new Error("当前支持 CSV、XLSX 和 XLS。PDF 账单请先转换为表格。");
  }
  return createStatement({ name: file.name, hash, rows });
}
