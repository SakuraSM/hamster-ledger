import { MIN_TOUCH_TARGET } from "../constants";
import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import { Button, IconButton, Text, useTheme } from "react-native-paper";
import { money } from "@hamster-ledger/core";
import type { AssetSummaryController } from "@hamster-ledger/ledger-react";
import { BalanceSurface, MoneyHeadline } from "../ui/BalanceSurface";
import { heroCardColors } from "../ui/category-glyphs";

interface AssetSummaryProps {
  trend?: ReactNode;
  valuationDate: string;
  currentYear?: string;
  totals: AssetSummaryController["totals"];
  comparison: AssetSummaryController["comparison"];
  isAmountHidden: boolean;
  onShowValuation: () => void;
  onToggleAmounts: () => void;
}
export function AssetSummary({
  valuationDate,
  currentYear,
  trend,
  totals,
  comparison,
  isAmountHidden,
  onShowValuation,
  onToggleAmounts,
}: AssetSummaryProps): React.JSX.Element {
  const theme = useTheme();
  const hero = heroCardColors(theme);
  const hasValuation = totals.balances.some(
    ({ account, baseline }) =>
      Boolean(baseline) &&
      !totals.missingCurrencies.includes(account.currency ?? "CNY"),
  );
  const amount = (minor: number): string =>
    hasValuation ? (isAmountHidden ? "••••" : `¥${money(minor)}`) : "暂无估值";
  return (
    <>
      <BalanceSurface style={styles.summary}>
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 6,
          }}
        >
          <View style={{ flex: 1 }}>
            <View style={styles.summaryHeading}>
              <Text style={{ color: hero.muted }}>
                {totals.missingCurrencies.length ||
                totals.missingBaselines.length
                  ? "已估值净资产"
                  : "当前净资产"}
              </Text>
              <IconButton
                icon={isAmountHidden ? "eye-off-outline" : "eye-outline"}
                size={20}
                iconColor={hero.muted}
                style={{
                  width: MIN_TOUCH_TARGET,
                  height: MIN_TOUCH_TARGET,
                  margin: 0,
                }}
                accessibilityLabel={
                  isAmountHidden ? "显示资产金额" : "隐藏资产金额"
                }
                onPress={onToggleAmounts}
              />
            </View>
            <MoneyHeadline color={hero.ink} value={amount(totals.netAssets)} />
          </View>
          {trend}
        </View>
        <View style={[styles.metrics, { borderColor: hero.divider }]}>
          <View style={styles.metric}>
            <Text variant="bodySmall" style={{ color: hero.muted }}>
              总资产
            </Text>
            <Text
              variant="titleMedium"
              style={[styles.strong, { color: hero.ink }]}
            >
              {amount(totals.assets)}
            </Text>
          </View>
          <View
            style={[
              styles.metric,
              {
                paddingLeft: 16,
                borderLeftWidth: 1,
                borderColor: hero.divider,
              },
            ]}
          >
            <Text variant="bodySmall" style={{ color: hero.muted }}>
              总负债
            </Text>
            <Text
              variant="titleMedium"
              style={[styles.strong, { color: hero.accent }]}
            >
              {amount(totals.liabilities)}
            </Text>
          </View>
        </View>
        <View style={styles.change}>
          <Text variant="labelMedium" style={{ color: hero.muted }}>
            本月变化
          </Text>
          <Text
            variant="labelMedium"
            style={[
              styles.strong,
              {
                color:
                  comparison.netChange === null || isAmountHidden
                    ? hero.ink
                    : comparison.netChange >= 0
                      ? hero.income
                      : hero.accent,
              },
            ]}
          >
            {comparison.netChange === null
              ? "暂无可比数据"
              : `${!isAmountHidden && comparison.netChange >= 0 ? "+" : ""}${amount(comparison.netChange)}`}
          </Text>
          <Button
            compact
            textColor={hero.muted}
            onPress={onShowValuation}
            accessibilityLabel={
              "截至 " +
              valuationDate +
              "，对比 " +
              comparison.previousDate +
              "，更改估值日期"
            }
            style={{ marginLeft: "auto", marginRight: -6 }}
            labelStyle={{ fontSize: 12, marginHorizontal: 6 }}
            contentStyle={styles.touch}
          >
            截至{" "}
            {currentYear === valuationDate.slice(0, 4)
              ? valuationDate.slice(5).replace("-", "月") + "日"
              : valuationDate}
          </Button>
        </View>
      </BalanceSurface>
      {totals.missingCurrencies.length ? (
        <Text accessibilityRole="alert">
          {totals.missingCurrencies.join("、")} 缺少汇率；合计仅含已估值账户。
        </Text>
      ) : null}
      {totals.missingBaselines.length ? (
        <Text accessibilityRole="alert">
          {isAmountHidden ? "部分账户" : totals.missingBaselines.join("、")}{" "}
          在此日期尚无基准，未计入合计。
        </Text>
      ) : null}
      {comparison.unavailableAccounts.length ? (
        <Text>
          {isAmountHidden
            ? "部分账户"
            : comparison.unavailableAccounts.join("、")}{" "}
          缺少月初以前的余额基准。
        </Text>
      ) : null}
    </>
  );
}
const styles = StyleSheet.create({
  summary: { paddingBottom: 0, paddingHorizontal: 16, paddingTop: 2 },
  change: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 8,
  },
  summaryHeading: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: -8,
  },

  metrics: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    paddingVertical: 6,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  metric: { flex: 1, gap: 2 },
  strong: { fontWeight: "700", fontVariant: ["tabular-nums"] },
  touch: { minHeight: MIN_TOUCH_TARGET },
});
