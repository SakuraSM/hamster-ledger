import { afterEach, describe, expect, it, vi } from "vitest";
import { formatCurrency } from "../packages/ledger-core/src/currency";

afterEach(() => vi.restoreAllMocks());

describe("currency display", () => {
  it("shows the local yuan symbol and keeps foreign symbols", () => {
    expect(formatCurrency({ minor: 375900, currency: "CNY" })).toBe(
      "¥3,759.00",
    );
    expect(formatCurrency({ minor: -48500, currency: "CNY" })).toBe("-¥485.00");
    expect(formatCurrency({ minor: 1200, currency: "JPY" })).toContain("1,200");
    expect(formatCurrency({ minor: 1200, currency: "USD" })).toContain("12.00");
  });

  it("normalises runtimes that render CNY as CN¥", () => {
    const original = Intl.NumberFormat;
    vi.spyOn(Intl, "NumberFormat").mockImplementation(
      function (locale, options) {
        return {
          format: (value: number) =>
            new original(locale, options).format(value).replace("¥", "CN¥"),
        } as Intl.NumberFormat;
      },
    );
    expect(formatCurrency({ minor: 157175, currency: "CNY" })).toBe(
      "¥1,571.75",
    );
  });
});
