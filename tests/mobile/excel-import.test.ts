import { expect, it, vi } from "vitest";
import * as XLSX from "xlsx";
import { parseStatement, mappingColumns } from "@hamster-ledger/importers";
import { readStatement } from "../../apps/mobile/src/platform/files";

const picker = vi.hoisted(() => ({ bytes: new Uint8Array(), remove: vi.fn() }));
vi.mock("expo-document-picker", () => ({}));
vi.mock("expo-sharing", () => ({}));
vi.mock("../../apps/mobile/src/platform/archive-crypto", () => ({
  decryptArchive: vi.fn(),
}));
vi.mock("expo-crypto", () => ({
  CryptoDigestAlgorithm: { SHA256: "SHA-256" },
  digest: (algorithm: string, bytes: Uint8Array<ArrayBuffer>) =>
    crypto.subtle.digest(algorithm, bytes),
}));
vi.mock("expo-file-system", () => ({
  Paths: { cache: { uri: "file:///cache/" } },
  File: class {
    constructor(readonly uri: string) {}
    exists = true;
    size = picker.bytes.length;
    bytes = () => Promise.resolve(picker.bytes);
    delete = picker.remove;
  },
}));

it("reads packed native Excel statements using real date cells, even when date is not the first column", async () => {
  const book = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(
    book,
    XLSX.utils.aoa_to_sheet([
      [
        "交易对方",
        "交易日期",
        "金额",
        "收支",
        "地铁",
        new Date(2026, 10, 1, 9, 30),
        3.5,
        "支出",
        "咖啡",
        new Date(2026, 10, 2, 12, 15),
        12,
        "支出",
      ],
    ]),
    "明细",
  );
  picker.bytes = new Uint8Array(
    XLSX.write(book, { type: "array", bookType: "xlsx" }),
  );
  const file = await readStatement({
    name: "微信账单.xlsx",
    uri: "file:///cache/test.xlsx",
    size: picker.bytes.length,
    lastModified: 0,
  });
  expect(mappingColumns(file)).toHaveLength(4);
  const result = parseStatement(file, {});
  expect(result.errors).toEqual([]);
  expect(
    result.records.map((item) => [item.date, item.merchant, item.amount]),
  ).toEqual([
    ["2026-11-01 09:30:00", "地铁", 350],
    ["2026-11-02 12:15:00", "咖啡", 1200],
  ]);
  expect(picker.remove).toHaveBeenCalledOnce();
});
