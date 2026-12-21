import { describe, expect, it } from "vitest";
import * as XLSX from "xlsx";
import { readStatement } from "../apps/web/src/platform/browser/files";
import { EMPTY_LEDGER, planImport, summarize } from "@hamster-ledger/core";
import {
  parseStatement,
  mappingColumns,
  MAX_FILE_ROWS,
} from "@hamster-ledger/importers";

function excelFile(format: string): File {
  const sheet = XLSX.utils.aoa_to_sheet([
    ["交易时间", "交易对方", "金额", "收/支", "支付方式"],
    [new Date(2026, 8, 30, 13, 5, 0), "地铁出行", 8, "支出", "零钱"],
  ]);
  sheet.A2.z = format;
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, sheet, "微信账单");
  const bytes: ArrayBuffer = XLSX.write(workbook, {
    type: "array",
    bookType: "xlsx",
  });
  return new File([bytes], "wechat-date-cell.xlsx");
}

describe("Excel date cell import", () => {
  it.each(["m/d/yy", "yyyy年m月d日 h:mm", "yyyy-mm-dd hh:mm:ss"])(
    "reads date values independently of the display format %s",
    async (format) => {
      const file = await readStatement(excelFile(format));
      const result = parseStatement(file, {});
      expect(result.errors).toEqual([]);
      expect(result.records[0]).toMatchObject({
        date: "2026-09-30 13:05:00",
        amount: 800,
        source: "微信支付",
      });
    },
  );
});

const headings = [
  "交易时间",
  "交易对方",
  "金额（元）",
  "收/支",
  "交易单号",
  "备注",
];
const first = [
  "2026-10-01 09:30:00",
  "早餐店",
  "12.34",
  "支出",
  "000001",
  "早饭",
];
const second = [
  "2026-10-02 10:00:00",
  "小店",
  "20.00",
  "收入",
  "000002",
  "收款",
];
const table = [headings, first, second];
function workbookFile(
  rows: unknown[][],
  bookType: "xls" | "xlsx" = "xlsx",
): File {
  const book = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(book, XLSX.utils.aoa_to_sheet(rows), "明细");
  const bytes: ArrayBuffer = XLSX.write(book, { type: "array", bookType });
  return new File([bytes], "支付宝账单." + bookType);
}
async function checkRecoveredRows(input: File, offset = 0) {
  const file = await readStatement(input);
  expect(file.headerIndex).toBe(offset);
  expect(file.rows.slice(offset)).toEqual(table);
  expect(mappingColumns(file).map((c) => c.header)).toEqual(headings);
  const parsed = parseStatement(file, {});
  expect(parsed.errors).toEqual([]);
  expect(
    parsed.records.map((r) => [r.merchant, r.amount, r.orderId, r.id]),
  ).toEqual([
    ["早餐店", 1234, "000001", file.hash + "-" + (offset + 1)],
    ["小店", 2000, "000002", file.hash + "-" + (offset + 2)],
  ]);
  const plan = planImport(EMPTY_LEDGER, parsed.records);
  expect(plan.added).toBe(2);
  const reexported = parsed.records.map((r) => ({ ...r, id: "other-" + r.id }));
  expect(planImport(plan.ledger, reexported).duplicate).toBe(2);
  expect(summarize(plan.ledger.records)).toEqual({
    expense: 1234,
    income: 2000,
    net: 766,
  });
}
describe("Excel statement row boundaries", () => {
  it.each(["xls", "xlsx"] as const)(
    "recovers a header followed by two transactions in the same %s row",
    async (type) => {
      await checkRecoveredRows(
        workbookFile([["支付宝交易明细"], table.flat()], type),
        1,
      );
    },
  );
  it("keeps a footer and reports bad rows between valid fixed-width records", async () => {
    const invalid = [...second];
    invalid[2] = "金额异常";
    const file = await readStatement(
      workbookFile([
        ["支付宝账单"],
        [...headings, ...first, ...invalid, ...second],
        ["合计", "32.34"],
      ]),
    );
    expect(file.headerIndex).toBe(1);
    expect(file.rows[5]).toEqual(["合计", "32.34"]);
    expect(mappingColumns(file)).toHaveLength(headings.length);
    const parsed = parseStatement(file, {});
    expect(parsed.records.map((item) => item.orderId)).toEqual([
      "000001",
      "000002",
    ]);
    expect(parsed.errors).toEqual(["第 4 行：金额缺失或不是有效人民币金额"]);
  });
  it("does not mistake the export date for the first transaction and accepts a missing final note", async () => {
    const file = await readStatement(
      workbookFile([
        ["导出时间", "2026-12-10"],
        [...headings, ...first, ...second.slice(0, -1)],
      ]),
    );
    expect(file.headerIndex).toBe(1);
    expect(
      parseStatement(file, {}).records.map((record) => record.description),
    ).toEqual(["早饭", ""]);
  });
  it("unpacks an entire tab delimited table from a single cell", async () => {
    await checkRecoveredRows(
      workbookFile([[table.map((row) => row.join("\t")).join("\r\n")]]),
    );
  });
  it("recovers a row with one serialized record per cell", async () => {
    await checkRecoveredRows(workbookFile([table.map((row) => row.join(","))]));
  });
  it("separates the end of each row from the next date inside a cell", async () => {
    await checkRecoveredRows(
      workbookFile([
        table
          .map((row) => row.join("\t"))
          .join("\n")
          .split("\t"),
      ]),
    );
  });
  it("restores aligned line breaks down each column", async () => {
    await checkRecoveredRows(
      workbookFile([
        headings.map((_, col) => table.map((row) => row[col]).join("\n")),
      ]),
    );
  });
  it("does not split an ordinary multiline description or header", async () => {
    const note = "备注,第一行\n2026-10-02,小店,20,收入";
    const rows = [
      ["交易\n时间", ...headings.slice(1)],
      [...first.slice(0, -1), note],
      second,
    ];
    const file = await readStatement(workbookFile(rows));
    expect(file.rows).toEqual(rows);
    expect(parseStatement(file, {}).records[0].description).toBe(note);
  });
  it("does not discard a malformed record when restoring lines", async () => {
    const text = table
      .concat([["错误日期", "地铁", "30", "支出", "000003", ""]])
      .map((row) => row.join(","))
      .join("\n");
    const parsed = parseStatement(
      await readStatement(workbookFile([[text]])),
      {},
    );
    expect(parsed.records).toHaveLength(2);
    expect(parsed.errors).toEqual(["第 4 行：交易日期缺失或格式错误"]);
  });
  it("reads the real cell coordinates when the workbook reports only the header row", async () => {
    const file = workbookFile(table);
    const archive = XLSX.CFB.read(Buffer.from(await file.arrayBuffer()), {
      type: "buffer",
    });
    const sheet = XLSX.CFB.find(archive, "/xl/worksheets/sheet1.xml");
    const xml = sheet.content.toString();
    expect(xml).toContain('ref="A1:F3"');
    sheet.content = Buffer.from(xml.replace('ref="A1:F3"', 'ref="A1:F1"'));
    sheet.size = sheet.content.length;
    const bytes = XLSX.CFB.write(archive, { type: "buffer", fileType: "zip" });
    await checkRecoveredRows(new File([bytes], file.name));
  });
  it("preserves quoted separators, embedded line breaks and text IDs in a packed spreadsheet", async () => {
    const text =
      '交易时间,交易对方,金额,收支,交易单号,备注\n2026-12-01,"小店,分店","1,234.50",支出,000013,"第一行\n第二行"\n2026-12-02,商场,2,收入,000014,退款';
    const file = await readStatement(workbookFile([[text]]));
    const result = parseStatement(file, {});
    expect(result.errors).toEqual([]);
    expect(result.records).toHaveLength(2);
    expect(result.records[0]).toMatchObject({
      merchant: "小店,分店",
      description: "第一行\n第二行",
      orderId: "000013",
      amount: 123450,
    });
  });
  it("accepts a single column of tab-separated lines", async () => {
    await checkRecoveredRows(
      workbookFile(table.map((row) => [row.join("\t")])),
    );
  });
  it("does not infer missing boundaries from a single date-like value", async () => {
    const rows = [[...headings, ...first, "2026-10-02", "不完整"]];
    const file = await readStatement(workbookFile(rows));
    expect(file.rows).toEqual(rows);
    expect(parseStatement(file, {}).records).toHaveLength(0);
  });
  it("enforces the row limit after recovery", async () => {
    const text =
      "日期,金额\n2026-01-02,1\n" +
      "\n".repeat(MAX_FILE_ROWS - 2) +
      "2026-01-03,2";
    await expect(readStatement(workbookFile([[text]]))).rejects.toThrow(
      "15,000",
    );
  });
});
