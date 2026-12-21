import { DateField } from "../../ui/DateField";
import { useState } from "react";
import {
  statementMonths,
  addMinor,
  money,
  type Ledger,
} from "@hamster-ledger/core";
export function StatementPanel({
  ledger,
  month,
  onMonth,
}: {
  ledger: Ledger;
  month: string;
  onMonth: (m: string) => void;
}) {
  const [annual, setAnnual] = useState(false);
  const amount = (n: number) =>
    ledger.preferences?.hideAmounts ? "••••" : "¥" + money(n);
  const rows = statementMonths(ledger, month.slice(0, 4)).filter(
    (row) => annual || row.month === month,
  );
  const summary = rows.reduce(
    (tot, r) => ({
      income: addMinor(tot.income, r.income),
      expense: addMinor(tot.expense, r.expense),
      net: addMinor(tot.net, r.net),
    }),
    { income: 0, expense: 0, net: 0 },
  );
  return (
    <section className="panel atlas-statements">
      <div className="section-heading">
        <DateField
          type="month"
          label={<>账单月份</>}
          value={month}
          onChange={(value) => {
            if (value) onMonth(value);
          }}
        />
        <div className="report-range-shortcuts">
          {["月账单", "年账单"].map((name, i) => (
            <button
              type="button"
              key={name}
              aria-pressed={annual === Boolean(i)}
              onClick={() => setAnnual(Boolean(i))}
            >
              {name}
            </button>
          ))}
        </div>
      </div>
      {annual && (
        <div className="annual-totals">
          <strong>{month.slice(0, 4)} 年合计</strong>
          <span>
            收入 <b>{amount(summary.income)}</b>
          </span>
          <span>
            支出 <b>{amount(summary.expense)}</b>
          </span>
          <span>
            结余 <b>{amount(summary.net)}</b>
          </span>
        </div>
      )}
      <table>
        <thead>
          <tr>
            {["账期", "收入", "支出", "结余"].map((x) => (
              <th key={x}>{x}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {[...rows].reverse().map((row) => (
            <tr key={row.month}>
              <th>
                <button
                  type="button"
                  onClick={() => {
                    onMonth(row.month);
                    setAnnual(false);
                  }}
                >
                  <span className="statement-year">
                    {row.month.slice(0, 4)} 年{" "}
                  </span>
                  {Number(row.month.slice(5))} 月
                </button>
              </th>
              <td>{amount(row.income)}</td>
              <td>{amount(row.expense)}</td>
              <td>{amount(row.net)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
