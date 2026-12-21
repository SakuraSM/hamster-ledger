import { mapHeaders, type FieldMap } from "./fields.js";
import { parseAmount, parseDate } from "./parseValues.js";
import { MAX_FILE_ROWS } from "./statement-model.js";

const LINE_BREAK = /\r\n?|\n/;
const SEPARATOR = /[,\t;|]/;
const MIN_PACKED_RECORDS = 2;
const SAMPLE_ROWS = 5;
function hasAmounts(mapping: FieldMap): boolean {
  return (
    mapping.amount !== undefined ||
    mapping.income !== undefined ||
    mapping.expense !== undefined
  );
}

function supportsRow(row: string[], mapping: FieldMap): boolean {
  return (
    mapping.date !== undefined &&
    parseDate(row[mapping.date] ?? "") !== null &&
    [mapping.amount, mapping.expense, mapping.income].some(
      (index) => index !== undefined && parseAmount(row[index] ?? "") !== null,
    )
  );
}

// No delimiter remains between records. Only accept a fixed stride proven
// by at least two transactions, with the same date and amount columns.
function unflatten(cells: string[]): string[][] | undefined {
  const firstDate = cells.findIndex((cell) => parseDate(cell) !== null);
  if (firstDate < 2) return;
  const { date } = mapHeaders(cells.slice(0, firstDate));
  if (date === undefined) return;
  const width = firstDate - date;
  if (width < 2 || cells.length <= width * MIN_PACKED_RECORDS) return;
  const header = cells.slice(0, width);
  const mapping = mapHeaders(header);
  if (!hasAmounts(mapping)) return;
  const table = [header];
  let valid = 0;
  for (let start = width; start < cells.length; start += width) {
    const row = cells.slice(start, start + width);
    // A missing trailing note may shorten the last row. Never turn a
    // partial fragment without a verifiable date/amount into a record.
    if (supportsRow(row, mapping)) valid++;
    else if (row.length < width) return;
    table.push(row);
  }
  return valid >= MIN_PACKED_RECORDS ? table : undefined;
}

function splitLines(cells: string[]): string[][] {
  const columns = cells.map((cell) =>
    cell.split(LINE_BREAK, MAX_FILE_ROWS + 1),
  );
  const count = columns[0].length;
  // Excel can store an entire column as a stack of lines in one cell.
  if (count > 1 && columns.every((column) => column.length === count)) {
    return Array.from({ length: count }, (_, i) =>
      columns.map((column) => column[i]),
    );
  }
  // Or the last column and the first column of the next record share a cell.
  const rows: string[][] = [[]];
  for (const column of columns) {
    rows[rows.length - 1].push(column[0]);
    for (const value of column.slice(1)) {
      rows.push([value]);
      if (rows.length > MAX_FILE_ROWS) return rows;
    }
  }
  return rows;
}

// sheet_to_json pads titles and totals to the width of the packed row.
// Drop only these empty cells so they don't become extra selectable fields.
function unpad(row: string[]): string[] {
  let end = row.length;
  while (end > 0 && !row[end - 1].trim()) end--;
  return row.slice(0, end);
}

export function parseExcelRows(
  rows: string[][],
  parseText: (text: string) => string[][],
): string[][] {
  if (rows.length > MAX_FILE_ROWS) return rows;
  if (rows.length > 1 && rows.every((row) => row.length === 1)) {
    const text = rows.map((row) => row[0]).join("\n");
    if (!SEPARATOR.test(text)) return rows;
    const parsed = parseText(text);
    return containsTable(parsed) ? parsed : rows;
  }
  for (const [index, cells] of rows.entries()) {
    if (!cells.length) continue;
    let table: string[][] | undefined;
    if (cells.every((cell) => SEPARATOR.test(cell))) {
      table = parseText(cells.join("\n"));
      if (table.length === 1) table = unflatten(table[0]);
    } else {
      table = unflatten(cells);
      if (!table && cells.some((cell) => LINE_BREAK.test(cell)))
        table = splitLines(cells);
    }
    if (table && containsTable(table)) {
      return [
        ...rows.slice(0, index).map(unpad),
        ...table,
        ...rows.slice(index + 1).map(unpad),
      ];
    }
    // A conventional header takes precedence over any spreadsheet-like
    // text in subsequent notes. A dated statement title is not a header.
    const mapping = mapHeaders(cells);
    if (mapping.date !== undefined && hasAmounts(mapping)) return rows;
  }
  return rows;
}

function containsTable(rows: string[][]): boolean {
  return rows.some((row, i) => {
    const mapping = mapHeaders(row);
    return (
      mapping.date !== undefined &&
      hasAmounts(mapping) &&
      rows
        .slice(i + 1, i + 1 + SAMPLE_ROWS)
        .some((next) => supportsRow(next, mapping))
    );
  });
}
