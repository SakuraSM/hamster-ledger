import { signedMoney, type BillRecord } from "@hamster-ledger/core";
import { Icons, CategoryIcon } from "./Icons";
import type { PageId } from "../app-config";
export interface DailyActions {
  onNavigate: (page: PageId) => void;
  onSelect: (record: BillRecord) => void;
  onAdd: () => void;
}

const RECENT_LIMIT = 5;

export function DailyActivity({
  records,
  hidden,
  onNavigate,
  onSelect,
  onAdd,
}: DailyActions & {
  records: BillRecord[];
  hidden: boolean;
}) {
  const recent = records
    .filter((item) => item.status === "confirmed")
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, RECENT_LIMIT);
  return (
    <section className="daily-activity">
      <header>
        <h2>本期账单</h2>
        <button type="button" onClick={() => onNavigate("transactions")}>
          查看全部 <Icons.Caret size={15} />
        </button>
      </header>
      {recent.length ? (
        recent.map((record) => (
          <button
            key={record.id}
            type="button"
            className="daily-record"
            onClick={() => onSelect(record)}
          >
            <span className="merchant-icon">
              {hidden ? (
                <Icons.Receipt size={20} />
              ) : (
                <CategoryIcon
                  category={record.category}
                  merchant={record.merchant}
                />
              )}
            </span>
            <span className="daily-name">
              <b>{hidden ? "账单" : record.merchant || record.category}</b>
              <small>
                {record.date
                  .slice(5, 16)
                  .replace("-", "月")
                  .replace(" ", "日 ")}
                {!hidden && " · " + record.category}
              </small>
            </span>
            <strong>{hidden ? "••••" : signedMoney(record)}</strong>
          </button>
        ))
      ) : (
        <div className="daily-empty">
          <Icons.Receipt size={32} weight="duotone" />
          <h3>本期还没有已入账的账单</h3>
          <button type="button" className="primary-button" onClick={onAdd}>
            <Icons.Plus size={18} />
            记一笔
          </button>
        </div>
      )}
    </section>
  );
}
