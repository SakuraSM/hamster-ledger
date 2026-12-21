import {
  money,
  pendingReviewCount,
  pendingPreviewRecord,
  periodRecords,
  resolveAssetAccount,
  signedMoney,
  summarize,
  type Ledger,
} from "@hamster-ledger/core";
import { Icons } from "./Icons";
import { DailyActivity, type DailyActions } from "./DailyActivity";

export interface InboxPageProps {
  ledger: Ledger;
  month: string;
  onReview: () => void;
  onAi: () => void;
  onImport: () => void;
  onLater: () => void;
  dailyActions?: DailyActions;
}

export function InboxPage({
  ledger,
  month,
  onReview,
  onAi,
  onImport,
  onLater,
  dailyActions,
}: InboxPageProps): React.JSX.Element {
  const drafts = (ledger.aiDrafts ?? []).filter(
    (draft) => draft.state === "pending",
  );
  const reviewCount = pendingReviewCount(ledger);
  const draft = drafts[0];
  const record = pendingPreviewRecord(ledger);
  const isHidden = Boolean(ledger.preferences?.hideAmounts);
  const name = isHidden
    ? "待核对账单"
    : draft
      ? draft.candidate.merchant || "交易对象待确认"
      : record?.merchant || "待核对账单";
  const date = draft ? draft.candidate.date : record?.date;
  const category = draft ? draft.candidate.category : record?.category;
  const amount = isHidden
    ? "••••"
    : draft
      ? `${draft.candidate.currency} ${draft.candidate.amount || "金额待填写"}`
      : record
        ? signedMoney(record)
        : "";
  const records = periodRecords(ledger, month);
  const summary = summarize(records);
  const display = (value: number) => (isHidden ? "••••" : "¥" + money(value));
  const pendingCount = drafts.length + reviewCount;
  const canReview = Boolean(draft || record || reviewCount);
  return (
    <section className="inbox-workspace" aria-labelledby="inbox-title">
      <div className="daily-balance">
        <div className="daily-period">
          <span>
            <Icons.Calendar size={18} />
            {month.replace("-", " 年 ")} 月
          </span>
          <button type="button" onClick={onLater}>
            收支总览 <Icons.Caret size={15} />
          </button>
        </div>
        <div className="daily-metrics">
          <div>
            <span>净支出</span>
            <strong>{display(summary.expense)}</strong>
          </div>
          <div>
            <span>收入</span>
            <strong>{display(summary.income)}</strong>
          </div>
          <div>
            <span>结余</span>
            <strong>{display(summary.net)}</strong>
          </div>
        </div>
      </div>
      {dailyActions && (
        <nav className="daily-shortcuts" aria-label="常用功能">
          <button type="button" onClick={onImport}>
            <Icons.Upload size={23} />
            导入账单
          </button>
          <button
            type="button"
            onClick={() => dailyActions.onNavigate("calendar")}
          >
            <Icons.Calendar size={23} />
            账单日历
          </button>
          <button
            type="button"
            onClick={() => dailyActions.onNavigate("budgets")}
          >
            <Icons.Budget size={23} />
            预算管理
          </button>
          <button
            type="button"
            onClick={() => dailyActions.onNavigate("reports")}
          >
            <Icons.Chart size={23} />
            收支报表
          </button>
        </nav>
      )}
      <div className="inbox-main">
        <header className="inbox-heading">
          <div>
            <h1 id="inbox-title">待处理</h1>
            {canReview && <p>核对后才会入账</p>}
          </div>
          <strong aria-label={`${pendingCount} 项待处理`}>
            {pendingCount} 项
          </strong>
        </header>
        <div className="inbox-filters" aria-label="待处理入口">
          <button type="button" onClick={onAi}>
            AI 草稿 {drafts.length}
          </button>
          <button type="button" onClick={onReview}>
            账单核对 {reviewCount}
          </button>
        </div>
        {canReview ? (
          <div className="inbox-paper">
            <div className="inbox-paper-content">
              <span className="inbox-source">
                <Icons.Receipt size={17} /> {draft ? "AI 草稿" : "账单核对"} ·
                未入账
              </span>
              <h2>{name}</h2>
              {amount ? (
                <strong className="inbox-amount">{amount}</strong>
              ) : (
                <p>存在待核对的账单</p>
              )}
              {!isHidden && date ? <p className="inbox-date">{date}</p> : null}
              {!isHidden && (draft || record) ? (
                <dl>
                  <div>
                    <dt>分类</dt>
                    <dd>{category || "待选择"}</dd>
                  </div>
                  <div>
                    <dt>账户</dt>
                    <dd>
                      {draft
                        ? (ledger.accounts.find(
                            (account) =>
                              account.id === draft.candidate.accountId,
                          )?.name ?? "待选择")
                        : record
                          ? (resolveAssetAccount(record, ledger.accounts)
                              ?.name ?? "待选择")
                          : "待选择"}
                    </dd>
                  </div>
                </dl>
              ) : null}
            </div>
          </div>
        ) : (
          <div className="inbox-empty">
            <Icons.Check size={26} />
            <h2>暂无待核对账单</h2>
            <p>导入的疑似重复账单和未确认草稿会显示在这里。</p>
          </div>
        )}
        {canReview && (
          <button
            type="button"
            className="primary-button inbox-primary"
            onClick={draft ? onAi : onReview}
          >
            {draft ? "核对并入账" : "核对这笔账单"}
          </button>
        )}
      </div>
      {dailyActions && (
        <DailyActivity records={records} hidden={isHidden} {...dailyActions} />
      )}
    </section>
  );
}
