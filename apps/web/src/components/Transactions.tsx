import type { TransactionsProps } from "./transaction-props";
export type { BillFilter } from "./transaction-props";
import { SavedFilters } from "./finance/SavedFilters";
import {
  useBatchRecords,
  useBookMembers,
  useTransactionQuery,
} from "@hamster-ledger/ledger-react";
import {
  dailyTotals,
  money,
  type ReimbursementState,
} from "@hamster-ledger/core";
import { useNetworkClient } from "../hooks/useNetworkController";
import { BatchActions } from "./finance/BatchActions";
import { RecordFilters } from "./finance/RecordFilters";
import { TransactionRange, EMPTY_RANGE } from "./finance/TransactionRange";
import { Button, TextInput } from "@mantine/core";
import { Choice } from "../ui/Choice";
import { useEffect, useMemo, useState } from "react";
import {
  CATEGORIES,
  SOURCES,
  type BillRecord,
  type Category,
  type Source,
  UNASSIGNED_ACCOUNT_FILTER,
} from "@hamster-ledger/core";
import { Icons } from "./Icons";
import { TransactionTable } from "./TransactionTable";
import { exportRecords } from "../platform/browser/downloads";
const PAGE_SIZE = 20;
export function Transactions({
  records,
  month,
  controller,
  accounts,
  filter,
  onFilter,
  onSelect,
  onClearPeriod,
}: TransactionsProps): React.JSX.Element {
  const remoteMembers = useBookMembers(
    useNetworkClient(),
    controller.books.find((book) => book.id === controller.mode)?.cloud?.id,
  );
  const memberIds = useMemo(
    () => [
      ...new Set(
        records
          .flatMap((record) => [
            record.detail?.memberId,
            ...(record.detail?.splits.map((item) => item.memberId) ?? []),
          ])
          .filter((id): id is string => !!id),
      ),
    ],
    [records],
  );
  const members = useMemo(
    () =>
      memberIds.map((id) => ({
        id,
        username: remoteMembers.find((item) => item.id === id)?.username ?? id,
      })),
    [memberIds, remoteMembers],
  );
  const [memberId, setMember] = useState("");
  const [reimbursement, setReimbursement] = useState<ReimbursementState>("");
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<BillRecord["status"] | "">("");
  const [range, setRange] = useState(EMPTY_RANGE);
  const [pageIndex, setPageIndex] = useState(0);
  const [filtersOpen, setFiltersOpen] = useState(false);
  useEffect(() => {
    if (month) {
      setRange((previous) =>
        previous.startDate || previous.endDate
          ? { ...previous, startDate: "", endDate: "" }
          : previous,
      );
      setPageIndex(0);
    }
  }, [month]);
  const extraCount = [
    filter.category,
    filter.source,
    filter.accountId,
    memberId,
    reimbursement,
    status,
    range.startDate || range.endDate,
  ].filter(Boolean).length;
  const hasFilters = Boolean(extraCount || query || range.kind);
  const queryFilter = useMemo(
    () => ({ ...filter, ...range, query, status, memberId, reimbursement }),
    [filter, range, query, status, memberId, reimbursement],
  );
  const result = useTransactionQuery(controller.ledger, queryFilter, records);
  const filtered = result.records;
  const byDay = useMemo(() => dailyTotals(filtered), [filtered]);
  const batch = useBatchRecords(controller, filtered);
  function clearFilters(): void {
    onFilter({ source: "", category: "" });
    setRange(EMPTY_RANGE);
    setQuery("");
    setStatus("");
    setMember("");
    setReimbursement("");
    setPageIndex(0);
  }
  const amount = (value: number): string =>
    controller.ledger.preferences?.hideAmounts ? "••••" : `¥${money(value)}`;
  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(pageIndex, totalPages - 1);
  return (
    <section className="transactions-page">
      <div className="ledger-title">
        <h1>全部账单</h1>
        <Button
          variant="outline"
          type="submit"
          className="secondary-button"
          onClick={() => exportRecords(filtered)}
          disabled={!filtered.length}
        >
          <Icons.Download size={19} />
          导出账单
        </Button>
      </div>
      {result.error ? (
        <p role="alert" className="error-message">
          {result.error}
        </p>
      ) : (
        <section className="ledger-metrics" aria-label="筛选内已入账">
          <div className="daily-metrics">
            <div>
              <span>净支出</span>
              <strong>{amount(result.summary.expense)}</strong>
            </div>
            <div>
              <span>收入</span>
              <strong>{amount(result.summary.income)}</strong>
            </div>
            <div>
              <span>结余</span>
              <strong>{amount(result.summary.net)}</strong>
            </div>
          </div>
          <small>已扣退款，仅统计已入账收支</small>
        </section>
      )}
      <div className="bill-controls">
        <TextInput
          leftSection={<Icons.Search size={18} />}
          aria-label="搜索账单"
          placeholder="搜索商户、备注等"
          type="search"
          value={query}
          onChange={(event) => {
            setQuery(event.currentTarget.value);
            setPageIndex(0);
          }}
        />
        <div className="bill-kinds" role="group" aria-label="快捷收支筛选">
          {(["", "支出", "收入", "退款", "转账"] as const).map((kind) => (
            <button
              key={kind}
              type="button"
              aria-pressed={range.kind === kind}
              onClick={() => {
                setRange({ ...range, kind });
                setPageIndex(0);
              }}
            >
              {kind || "全部"}
            </button>
          ))}
        </div>
        <button
          type="button"
          className="bill-filter-toggle"
          aria-controls="bill-filters"
          aria-expanded={filtersOpen}
          onClick={() => setFiltersOpen(!filtersOpen)}
        >
          <Icons.Settings size={18} />
          {filtersOpen ? "收起" : "筛选"}
          {extraCount ? " · " + extraCount : ""}
        </button>
      </div>
      <div id="bill-filters" hidden={!filtersOpen}>
        <SavedFilters
          bookId={`web:${controller.mode}`}
          filter={queryFilter}
          position={pageIndex}
          restoreLast={!filter.source && !filter.category && !filter.accountId}
          onApply={({ filter: value, position }) => {
            onFilter({
              source: value.source,
              category: value.category,
              accountId: value.accountId,
            });
            setRange({
              startDate: value.startDate,
              endDate: value.endDate,
              kind: value.kind,
            });
            setQuery(value.query);
            setStatus(value.status);
            setMember(value.memberId);
            setReimbursement(value.reimbursement);
            setPageIndex(position);
            if (value.startDate || value.endDate) onClearPeriod();
          }}
        />
        <div className="filter-bar">
          <Choice
            aria-label="账单来源"
            value={filter.source}
            onChange={(value) => {
              onFilter({ ...filter, source: value as Source | "" });
              setPageIndex(0);
            }}
          >
            <option value="">全部来源</option>
            {SOURCES.map((source) => (
              <option key={source}>{source}</option>
            ))}
          </Choice>
          <Choice
            aria-label="账单分类"
            value={filter.category}
            onChange={(value) => {
              onFilter({
                ...filter,
                category: value as Category | "",
              });
              setPageIndex(0);
            }}
          >
            <option value="">全部分类</option>
            {[
              ...new Set([
                ...CATEGORIES,
                ...records.map((record) => record.category),
              ]),
            ].map((category) => (
              <option key={category}>{category}</option>
            ))}
          </Choice>
          <Choice
            aria-label="关联资产账户"
            value={filter.accountId ?? ""}
            onChange={(value) => {
              onFilter({ ...filter, accountId: value });
              setPageIndex(0);
            }}
          >
            <option value="">全部账户</option>
            <option value={UNASSIGNED_ACCOUNT_FILTER}>未关联账户</option>
            {accounts.map((account) => (
              <option key={account.id} value={account.id}>
                {account.name}
                {account.isArchived ? "（已归档）" : ""}
              </option>
            ))}
          </Choice>
          <Choice
            aria-label="处理状态"
            value={status}
            onChange={(value) => {
              setStatus(value as BillRecord["status"] | "");
              setPageIndex(0);
            }}
          >
            <option value="">有效与待确认</option>
            <option value="confirmed">已入账</option>
            <option value="pending">待确认</option>
            <option value="duplicate">重复记录</option>
          </Choice>
          <RecordFilters
            memberId={memberId}
            reimbursement={reimbursement}
            members={members}
            onMember={(value) => {
              setMember(value);
              setPageIndex(0);
            }}
            onReimbursement={(value) => {
              setReimbursement(value);
              setPageIndex(0);
            }}
          />
        </div>
        <TransactionRange
          value={range}
          onChange={(value) => {
            setRange(value);
            setPageIndex(0);
            if (
              value.startDate !== range.startDate ||
              value.endDate !== range.endDate
            )
              onClearPeriod();
          }}
          onClear={clearFilters}
        />
      </div>
      <div className="bill-list-meta">
        <span role="status">
          共 {filtered.length} 笔
          {extraCount && !filtersOpen ? " · 已筛选 " + extraCount + " 项" : ""}
        </span>
        {hasFilters && (
          <button type="button" onClick={clearFilters}>
            重置筛选
          </button>
        )}
        {filtered.length > 0 && !batch.selected.length && (
          <button type="button" onClick={() => batch.select(filtered)}>
            选择当前筛选结果
          </button>
        )}
      </div>
      {Boolean(batch.selected.length || batch.error || batch.isBusy) && (
        <BatchActions
          ledger={controller.ledger}
          batch={batch}
          onSelectAll={() => batch.select(filtered)}
        />
      )}
      <TransactionTable
        byDay={byDay}
        accounts={accounts}
        hideAmounts={Boolean(controller.ledger.preferences?.hideAmounts)}
        records={filtered.slice(
          safePage * PAGE_SIZE,
          (safePage + 1) * PAGE_SIZE,
        )}
        onSelect={onSelect}
        selected={batch.selected}
        onToggle={batch.toggle}
        showStatus
      />
      {totalPages > 1 && (
        <div className="pagination">
          <span>
            第 {safePage + 1} / {totalPages} 页
          </span>
          <Button
            variant="outline"
            type="submit"
            className="secondary-button"
            disabled={safePage === 0}
            onClick={() => setPageIndex(safePage - 1)}
          >
            上一页
          </Button>
          <Button
            variant="outline"
            type="submit"
            className="secondary-button"
            disabled={safePage === totalPages - 1}
            onClick={() => setPageIndex(safePage + 1)}
          >
            下一页
          </Button>
        </div>
      )}
    </section>
  );
}
