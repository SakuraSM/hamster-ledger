import { cycleMonthForDate } from "@hamster-ledger/core";
import { StatementPanel } from "./StatementPanel";

import { Segments } from "../ui/Panel";
import { heroCardColors } from "../ui/category-glyphs";
import { ExtendedReports } from "./ExtendedReports";
import { NetWorthReport } from "./NetWorthReport";
import { ReportDistribution } from "./ReportDistribution";
import { CashFlowChart } from "./CashFlowChart";
import { ReportDateControls } from "../ui/ReportDateControls";
import { DATE_KEY_LENGTH, MONTH_KEY_LENGTH } from "../constants";
import { memo, useMemo, useState } from "react";
import { View } from "react-native";
import { Button, Text, useTheme } from "react-native-paper";
import {
  reportGroups,
  addDays,
  cycleRange,
  summarize,
  money,
  reimbursementReport,
  type BillRecord,
  type Ledger,
} from "@hamster-ledger/core";
import { Screen, Section } from "../ui/Screen";
import { localNow } from "../platform/runtime";
interface ReportsScreenProps {
  onBudget?: () => void;
  ledger: Ledger;
  month?: string;
  bookId?: string;
  onRecord?: (record: BillRecord) => void;
  onReimburse?: (record: BillRecord) => void;
}
export const ReportsScreen = memo(function ReportsScreen({
  ledger,
  month,
  bookId,
  onRecord,
  onReimburse,
  onBudget,
}: ReportsScreenProps): React.JSX.Element {
  const theme = useTheme();
  const hero = heroCardColors(theme);
  const [billView, setBillView] = useState(false);
  const isAmountHidden = Boolean(ledger.preferences?.hideAmounts);
  const amount = (value: number): string =>
    isAmountHidden ? "••••" : `¥${money(value)}`;
  const reimbursementAmount = (value: number | null): string =>
    value === null ? "数据状态需核对" : amount(value);
  const initialCycle = month
    ? cycleRange(month, ledger.preferences?.cycleStartDay ?? 1)
    : null;
  const [start, setStart] = useState(
    initialCycle?.start ?? localNow().slice(0, MONTH_KEY_LENGTH) + "-01",
  );
  const [end, setEnd] = useState(
    initialCycle
      ? addDays(initialCycle.end, -1)
      : localNow().slice(0, DATE_KEY_LENGTH),
  );
  const [dimension, setDimension] = useState<"category" | "tag">("category");
  const [kind, setKind] = useState<"支出" | "收入">("支出");
  const records = useMemo(
    () =>
      ledger.records.filter(
        (record) =>
          record.date.slice(0, DATE_KEY_LENGTH) >= start &&
          record.date.slice(0, DATE_KEY_LENGTH) <= end,
      ),
    [ledger.records, start, end],
  );
  const groups = useMemo(
    () => reportGroups({ records, dimension, kind }),
    [records, dimension, kind],
  );
  const totals = useMemo(() => summarize(records), [records]);
  const reimbursement = useMemo(
    () => reimbursementReport({ ledger, start, end }),
    [ledger, start, end],
  );
  function changeRange(nextStart: string, nextEnd: string): void {
    setStart(nextStart);
    setEnd(nextEnd);
  }
  return (
    <Screen>
      <Segments
        label="报表视图"
        items={[
          { value: "analysis", label: "收支分析" },
          { value: "bill", label: "收支账单" },
          ...(onBudget ? [{ value: "budget", label: "预算管理" }] : []),
        ]}
        value={billView ? "bill" : "analysis"}
        onChange={(value) =>
          value === "budget" ? onBudget?.() : setBillView(value === "bill")
        }
      />
      {!billView && (
        <ReportDateControls
          today={localNow().slice(0, DATE_KEY_LENGTH)}
          start={start}
          end={end}
          cycleStartDay={ledger.preferences?.cycleStartDay}
          summary={
            start <= end ? (
              <View style={{ flexDirection: "row", gap: 8, paddingBottom: 2 }}>
                {(
                  [
                    ["净支出", totals.expense, hero.accent],
                    ["收入", totals.income, hero.income],
                    ["结余", totals.net, hero.ink],
                  ] as const
                ).map(([label, value, color]) => (
                  <View key={label} style={{ flex: 1, gap: 3 }}>
                    <Text variant="bodySmall" style={{ color: hero.muted }}>
                      {label}
                    </Text>
                    <Text
                      numberOfLines={1}
                      adjustsFontSizeToFit
                      style={{
                        fontWeight: "700",
                        fontSize: 17,
                        color,
                        fontVariant: ["tabular-nums"],
                      }}
                    >
                      {amount(value)}
                    </Text>
                  </View>
                ))}
              </View>
            ) : undefined
          }
          onChange={changeRange}
        />
      )}
      {!billView && start > end ? (
        <Text accessibilityLiveRegion="polite">结束日期不能早于开始日期。</Text>
      ) : billView ? (
        <StatementPanel
          onRecord={onRecord}
          ledger={ledger}
          month={cycleMonthForDate(
            start,
            ledger.preferences?.cycleStartDay ?? 1,
          )}
          onMonth={(m) => {
            const range = cycleRange(m, ledger.preferences?.cycleStartDay ?? 1);
            changeRange(range.start, addDays(range.end, -1));
          }}
        />
      ) : (
        <>
          <Segments
            label="报表筛选"
            value={dimension === "tag" ? "标签" : kind}
            items={["支出", "收入", "标签"].map((value) => ({
              value,
              label: value,
            }))}
            onChange={(value) => {
              if (value === "标签") setDimension("tag");
              else {
                setDimension("category");
                setKind(value === "支出" ? "支出" : "收入");
              }
            }}
          />
          {dimension === "tag" && (
            <Segments
              label="标签收支"
              value={kind}
              items={[
                { value: "支出", label: "支出" },
                { value: "收入", label: "收入" },
              ]}
              onChange={setKind}
            />
          )}
          {isAmountHidden ? (
            <Text>金额已隐藏，图表和明细暂不展示。</Text>
          ) : (
            <>
              <ReportDistribution
                key={`${kind}:${dimension}:${start}:${end}`}
                groups={groups}
                records={records}
                dimension={dimension}
                kind={kind}
                onRecord={onRecord}
              />
              <CashFlowChart
                key={`${start}:${end}`}
                records={records}
                start={start}
                end={end}
                onRecord={onRecord}
              />
            </>
          )}
          {!isAmountHidden ? (
            <NetWorthReport
              key={`${start}:${end}`}
              ledger={ledger}
              start={start}
              end={end}
            />
          ) : null}
          <Section title="回款与分摊">
            <Text>
              统计 {start} 至 {end}{" "}
              的已确认、未删除且非重复的可报销支出；已确认关联退款和报销回款按截至{" "}
              {end}{" "}
              抵减。当前可继续记录上限按全部已确认关联回款计算，金额为人民币记账金额。
            </Text>
            <Text>
              待回款 · {reimbursementAmount(reimbursement.outstanding)}
            </Text>
            <Text>已回款 · {reimbursementAmount(reimbursement.received)}</Text>
            {reimbursement.rows.map((row, index) => (
              <View key={row.record.id}>
                <Text>
                  {isAmountHidden || row.hasConflict
                    ? `原支出 ${index + 1}`
                    : row.record.merchant}
                </Text>
                {row.hasConflict ? (
                  <>
                    <Text>数据状态需核对</Text>
                    <Text>
                      存在重复关联或交易类型不一致，请检查原支出及异常关联。
                    </Text>
                  </>
                ) : (
                  <>
                    <Text>
                      原金额 {amount(row.record.amount)} · 已回款{" "}
                      {reimbursementAmount(row.received)} · 待回款{" "}
                      {reimbursementAmount(row.outstanding)}
                    </Text>
                    <Text>
                      当前可继续记录上限：
                      {reimbursementAmount(row.currentAvailable)}
                    </Text>
                  </>
                )}
                {onRecord ? (
                  <Button
                    accessibilityLabel={`查看原支出 ${index + 1}`}
                    onPress={() => onRecord(row.record)}
                  >
                    查看原支出
                  </Button>
                ) : null}
                {row.returns.map((record, returnIndex) =>
                  onRecord ? (
                    <Button
                      key={record.id}
                      accessibilityLabel={`查看回款 ${index + 1}-${returnIndex + 1}`}
                      onPress={() => onRecord(record)}
                    >
                      查看回款 {returnIndex + 1}
                    </Button>
                  ) : null,
                )}
                {row.laterReturns.map((record, returnIndex) =>
                  onRecord ? (
                    <Button
                      key={record.id}
                      accessibilityLabel={`查看截止日后回款 ${index + 1}-${returnIndex + 1}`}
                      onPress={() => onRecord(record)}
                    >
                      查看截止日后回款 {returnIndex + 1}
                    </Button>
                  ) : null,
                )}
                {row.anomalies.map((record, returnIndex) =>
                  onRecord ? (
                    <Button
                      key={record.id}
                      accessibilityLabel={`查看异常关联 ${index + 1}-${returnIndex + 1}`}
                      onPress={() => onRecord(record)}
                    >
                      查看异常关联 {returnIndex + 1}
                    </Button>
                  ) : null,
                )}
                {onReimburse &&
                row.currentAvailable !== null &&
                row.currentAvailable > 0 ? (
                  <Button
                    accessibilityLabel={`记录回款 ${index + 1}`}
                    onPress={() => onReimburse(row.record)}
                  >
                    记录回款
                  </Button>
                ) : null}
              </View>
            ))}
            {!reimbursement.rows.length ? (
              <Text>当前范围没有可报销支出。</Text>
            ) : null}
          </Section>
          {!isAmountHidden ? (
            <ExtendedReports
              ledger={ledger}
              records={records}
              kind={kind}
              bookId={bookId}
            />
          ) : null}
        </>
      )}
    </Screen>
  );
});
