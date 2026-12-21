import { useMemo } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { Text, useTheme } from "react-native-paper";
import {
  formatCurrency,
  budgetProgress,
  cycleMonthForDate,
  ledgerPeriods,
  periodRecords,
  summarize,
  type BillRecord,
  type Ledger,
} from "@hamster-ledger/core";
import type { AppTool } from "../ui/AuxiliaryPages";
import { AppIcon } from "../ui/Icons";
import { accountTone, heroCardColors } from "../ui/category-glyphs";
import { HIDDEN_AMOUNT, MIN_TOUCH_TARGET } from "../constants";
import { BalanceSurface, MoneyHeadline } from "../ui/BalanceSurface";
import { ChoiceField } from "../ui/ChoiceField";
import { localNow } from "../platform/runtime";
import { RecordRow } from "./RecordRow";

export interface DailyActions {
  month: string;
  onMonth: (value: string) => void;
  onBills: () => void;
  onOpen: (tool: AppTool) => void;
  onRecord: (record: BillRecord) => void;
}
const RECENT_LIMIT = 4;
type SummaryProps = Pick<DailyActions, "month" | "onOpen" | "onMonth"> & {
  ledger: Ledger;
  onOverview: () => void;
  onImport: () => void;
};

export function DailySummary({
  ledger,
  month,
  onMonth,
  onOpen,
  onOverview,
  onImport,
}: SummaryProps) {
  const theme = useTheme();
  const colors = heroCardColors(theme);
  const current = cycleMonthForDate(
    localNow(),
    ledger.preferences?.cycleStartDay ?? 1,
  );
  const periods = useMemo(
    () =>
      ledgerPeriods(ledger, current, month).map((value) => ({
        value,
        label: value.replace("-", " 年 ") + " 月",
      })),
    [ledger, current, month],
  );
  const summary = useMemo(
    () => summarize(periodRecords(ledger, month)),
    [ledger, month],
  );
  const budget = useMemo(
    () =>
      budgetProgress(ledger, month).find(
        (item) => !item.category && (item.period ?? "monthly") === "monthly",
      ),
    [ledger, month],
  );
  const amount = (value: number) =>
    ledger.preferences?.hideAmounts
      ? HIDDEN_AMOUNT
      : formatCurrency({ minor: value, currency: "CNY" });
  const actions = [
    { label: "导入账单", icon: "upload", tone: "savings", press: onImport },
    {
      label: "账单日历",
      icon: "calendar",
      tone: "bank",
      press: () => onOpen("calendar"),
    },
    {
      label: "预算管理",
      icon: "atlas-budget",
      tone: "card",
      press: () => onOpen("budgets"),
    },
    {
      label: "收支报表",
      icon: "chart-pie",
      tone: "wallet",
      press: () => onOpen("reports-home"),
    },
  ] as const;
  return (
    <>
      <BalanceSurface>
        <View style={styles.row}>
          <ChoiceField
            compact
            onDark
            label="首页账期"
            value={month}
            options={periods}
            onChange={onMonth}
          />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="收支总览"
            style={styles.overview}
            onPress={onOverview}
          >
            <Text variant="labelLarge" style={{ color: colors.ink }}>
              收支总览
            </Text>
            <AppIcon name="chevron-right" size={16} color={colors.ink} />
          </Pressable>
        </View>
        <Text variant="labelLarge" style={{ color: colors.muted }}>
          本期净支出
        </Text>
        <MoneyHeadline value={amount(summary.expense)} color={colors.accent} />
        <View
          style={[
            styles.row,
            styles.metrics,
            { borderTopColor: colors.divider },
          ]}
        >
          <View style={styles.metric}>
            <Text variant="labelMedium" style={{ color: colors.muted }}>
              收入
            </Text>
            <Text
              variant="titleLarge"
              numberOfLines={1}
              adjustsFontSizeToFit
              style={[styles.money, { color: colors.income }]}
            >
              {amount(summary.income)}
            </Text>
          </View>
          <View
            style={[
              styles.metric,
              {
                borderLeftWidth: 1,
                borderColor: colors.divider,
                paddingLeft: 14,
              },
            ]}
          >
            <Text variant="labelMedium" style={{ color: colors.muted }}>
              结余
            </Text>
            <Text
              variant="titleLarge"
              numberOfLines={1}
              adjustsFontSizeToFit
              style={[styles.money, { color: colors.ink }]}
            >
              {amount(summary.net)}
            </Text>
          </View>
        </View>
        {budget && (
          <Pressable
            onPress={() => onOpen("budgets")}
            accessibilityRole="button"
            style={styles.budget}
          >
            <View style={styles.row}>
              <Text variant="labelMedium" style={{ color: colors.muted }}>
                {budget.remaining < 0 ? "预算超出" : "预算剩余"}
              </Text>
              <Text variant="labelLarge" style={{ color: colors.ink }}>
                {amount(Math.abs(budget.remaining))}
              </Text>
            </View>
            {!ledger.preferences?.hideAmounts && budget.available > 0 && (
              <View style={[styles.track, { backgroundColor: colors.divider }]}>
                <View
                  style={{
                    height: "100%",
                    width: `${Math.min(100, Math.max(0, budget.ratio * 100))}%`,
                    backgroundColor: colors.accent,
                  }}
                />
              </View>
            )}
          </Pressable>
        )}
      </BalanceSurface>
      <View
        style={[
          styles.row,
          styles.links,
          { backgroundColor: theme.colors.surface },
        ]}
      >
        {actions.map((action) => {
          const tone = accountTone(action.tone, theme.dark);
          return (
            <Pressable
              key={action.label}
              style={styles.shortcut}
              accessibilityRole="button"
              onPress={action.press}
              android_ripple={{ color: theme.colors.surfaceVariant }}
            >
              <View style={[styles.badge, { backgroundColor: tone.bg }]}>
                <AppIcon
                  name={action.icon}
                  size={23}
                  color={tone.fg}
                  weight="duotone"
                />
              </View>
              <Text
                variant="labelMedium"
                numberOfLines={1}
                adjustsFontSizeToFit
                style={styles.label}
              >
                {action.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </>
  );
}
export function RecentBills({
  ledger,
  month,
  onRecord,
  onBills,
}: Pick<DailyActions, "month" | "onRecord" | "onBills"> & { ledger: Ledger }) {
  const theme = useTheme();
  const recent = periodRecords(ledger, month)
    .filter((item) => item.status === "confirmed")
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, RECENT_LIMIT);
  return (
    <View style={[styles.recent, { backgroundColor: theme.colors.surface }]}>
      <View style={styles.row}>
        <Text
          accessibilityRole="header"
          variant="titleMedium"
          style={{ fontWeight: "700" }}
        >
          最近入账
        </Text>
        <Pressable
          style={styles.overview}
          accessibilityRole="button"
          onPress={onBills}
        >
          <Text variant="labelLarge" style={{ color: theme.colors.primary }}>
            本期明细
          </Text>
          <AppIcon
            name="chevron-right"
            size={16}
            color={theme.colors.primary}
          />
        </Pressable>
      </View>
      {!recent.length && (
        <Text
          style={{ color: theme.colors.onSurfaceVariant, paddingBottom: 12 }}
        >
          本期暂无已入账记录
        </Text>
      )}
      {recent.map((item) => (
        <View
          key={item.id}
          style={{
            borderTopWidth: StyleSheet.hairlineWidth,
            borderColor: theme.colors.outlineVariant,
          }}
        >
          <RecordRow
            record={item}
            onPress={onRecord}
            isAmountHidden={ledger.preferences?.hideAmounts}
          />
        </View>
      ))}
    </View>
  );
}
const styles = StyleSheet.create({
  track: { height: 5, borderRadius: 3, overflow: "hidden" },
  budget: {
    minHeight: MIN_TOUCH_TARGET,
    justifyContent: "center",
    gap: 6,
    marginTop: 6,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  overview: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    minHeight: MIN_TOUCH_TARGET,
  },
  money: { fontWeight: "700", fontVariant: ["tabular-nums"] },
  metric: { flex: 1, minWidth: 0, gap: 3 },
  metrics: {
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: 10,
    marginTop: 8,
  },
  links: { paddingVertical: 8, borderRadius: 18, gap: 0 },
  shortcut: {
    flex: 1,
    alignItems: "center",
    gap: 6,
    paddingVertical: 4,
    minHeight: MIN_TOUCH_TARGET,
  },
  badge: {
    width: 42,
    height: 42,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  label: { textAlign: "center", fontSize: 13 },
  recent: { paddingHorizontal: 12, paddingBottom: 6, borderRadius: 18 },
});
