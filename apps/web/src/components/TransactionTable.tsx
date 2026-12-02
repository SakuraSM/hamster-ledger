import { Fragment } from "react";
import { type dailyTotals, money } from "@hamster-ledger/core";
import { UnstyledButton, Button, Checkbox } from "@mantine/core";
const MONTH_START = 5;
const DAY_END = 10;
import { CategoryIcon, Icons } from "./Icons";
import {
  type BillRecord,
  signedMoney,
  displayAccount,
  resolveAssetAccount,
  type AssetAccount,
} from "@hamster-ledger/core";
interface TransactionTableProps {
  byDay?: ReturnType<typeof dailyTotals>;
  records: BillRecord[];
  onSelect: (record: BillRecord) => void;
  showStatus?: boolean;
  hideAmounts?: boolean;
  accounts?: AssetAccount[];
  selected?: string[];
  onToggle?: (record: BillRecord) => void;
}
const STATUS_LABELS = {
  confirmed: "已入账",
  pending: "待确认",
  duplicate: "重复记录",
};
export function TransactionTable({
  records,
  onSelect,
  showStatus = false,
  byDay,
  hideAmounts = false,
  accounts = [],
  selected = [],
  onToggle,
}: TransactionTableProps): React.JSX.Element {
  if (!records.length)
    return (
      <div className="empty-state">
        <Icons.Empty size={38} weight="duotone" />
        <h3>这里还没有账单</h3>
        <p>试试调整筛选条件，或导入一份账单。</p>
      </div>
    );
  return (
    <div className="table-scroll">
      <table className="transaction-table">
        <thead>
          <tr>
            {onToggle ? <th>选择</th> : null}
            <th>日期</th>
            <th>商户与说明</th>
            <th>分类</th>
            <th>收付款账户</th>
            {showStatus ? <th>状态</th> : null}
            <th className="amount-cell">金额</th>
            <th className="detail-cell">操作</th>
          </tr>
        </thead>
        <tbody>
          {records.map((record, index) => {
            const date = record.date.slice(0, 10),
              sum = byDay?.get(date);
            const managed = resolveAssetAccount(record, accounts);
            return (
              <Fragment key={record.id}>
                {sum && date !== records[index - 1]?.date.slice(0, 10) && (
                  <tr className="atlas-day">
                    <th
                      colSpan={
                        6 + Number(Boolean(onToggle)) + Number(showStatus)
                      }
                    >
                      <span className="day-heading">
                        <span className="day-date">{date}</span>{" "}
                        <span>
                          收入 {hideAmounts ? "••••" : money(sum.income)}
                        </span>{" "}
                        <span>
                          支出 {hideAmounts ? "••••" : money(sum.expense)}
                        </span>
                      </span>
                    </th>
                  </tr>
                )}
                <tr>
                  {onToggle ? (
                    <td>
                      <Checkbox
                        aria-label={`选择${record.merchant} ${record.date}账单`}
                        checked={selected.includes(record.id)}
                        onChange={() => onToggle(record)}
                      />
                    </td>
                  ) : null}
                  <td className="date-cell">
                    {record.date.slice(MONTH_START, DAY_END).replace("-", ".")}
                  </td>
                  <td>
                    <UnstyledButton
                      type="submit"
                      className="merchant-button"
                      aria-label={`打开${record.merchant}账单`}
                      onClick={() => onSelect(record)}
                    >
                      <span className="merchant-icon">
                        <CategoryIcon
                          category={record.category}
                          merchant={record.merchant}
                        />
                      </span>
                      <span className="merchant-copy">
                        <strong>{record.merchant}</strong>
                        <small>
                          {[record.source, ...record.linkedSources].join(" + ")}
                          {record.linkedSources.length ? " · 已关联" : ""}
                        </small>
                      </span>
                    </UnstyledButton>
                  </td>
                  <td>
                    <span
                      className={`category-tag category-${record.category}`}
                    >
                      <CategoryIcon category={record.category} />
                      {record.category}
                    </span>
                  </td>
                  <td className="account-cell">
                    {managed?.name ?? displayAccount(record)}
                    {managed && managed.name !== record.account ? (
                      <small>账单记载：{record.account || "未提供"}</small>
                    ) : null}
                    {record.kind === "转账" && record.transferToAccountId ? (
                      <small>
                        →{" "}
                        {accounts.find(
                          (account) =>
                            account.id === record.transferToAccountId,
                        )?.name ?? "未知转入账户"}
                      </small>
                    ) : null}
                  </td>
                  {showStatus ? (
                    <td>
                      <span className={`record-status ${record.status}`}>
                        {STATUS_LABELS[record.status]}
                      </span>
                    </td>
                  ) : null}
                  <td
                    className={`amount-cell ${record.kind === "收入" || record.kind === "退款" ? "positive" : ""}`}
                  >
                    {hideAmounts ? "••••" : signedMoney(record)}
                  </td>
                  <td className="detail-cell">
                    <Button
                      variant="subtle"
                      type="submit"
                      className="text-button record-detail-button"
                      onClick={() => onSelect(record)}
                      aria-label={`查看${record.merchant}账单详情`}
                    >
                      详情
                      <Icons.Caret size={16} />
                    </Button>
                  </td>
                </tr>
              </Fragment>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
