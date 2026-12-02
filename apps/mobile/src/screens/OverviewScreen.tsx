import { memo } from "react";
import { HIDDEN_AMOUNT, MONTH_KEY_LENGTH } from "../constants";
const RECENT_RECORD_LIMIT = 5;
const MIN_SUMMARY_METRIC_WIDTH = 132;
import { StyleSheet, View } from "react-native";
import { useSystemFontScale } from "../hooks/useSystemFontScale";
import { Button, Card, Text, ProgressBar, useTheme } from "react-native-paper";
import {
  money,
  summarize,
  periodRecords,
  reportGroups,
  budgetProgress,
  pendingReviewCount,
  type Ledger,
  type BillRecord,
} from "@hamster-ledger/core";
import { Screen, Section, styles } from "../ui/Screen";
import { ChoiceField } from "../ui/ChoiceField";
import { AmountText, useAmountColors } from "../ui/AmountText";
import { RecordRow } from "./RecordRow";
import { AppIcon } from "../ui/Icons";
import {
  categoryGlyph,
  categoryStyle,
  heroCardColors,
} from "../ui/category-glyphs";
import { AssetSnapshot } from "./AssetSnapshot";
import { localNow } from "../platform/runtime";
interface OverviewScreenProps {
  ledger: Ledger;
  month: string;
  onMonth: (month: string) => void;
  isDemo: boolean;
  onRecord: (record: BillRecord) => void;
  onReview: () => void;
  onAssets: () => void;
}
export const OverviewScreen = memo(function OverviewScreen({
  ledger,
  month,
  onMonth,
  isDemo,
  onRecord,
  onReview,
  onAssets,
}: OverviewScreenProps): React.JSX.Element {
  const colors = useAmountColors();
  const theme = useTheme();
  const hero = heroCardColors(theme);
  const fontScale = useSystemFontScale();
  const metricStyle = {
    flexGrow: 1,
    flexShrink: 1,
    flexBasis: MIN_SUMMARY_METRIC_WIDTH * fontScale,
  };
  const isAmountHidden = Boolean(ledger.preferences?.hideAmounts);
  const records = periodRecords(ledger, month);
  const summary = summarize(records);
  const groups = reportGroups({ records, dimension: "category", kind: "支出" });
  const pending = pendingReviewCount(ledger);
  const budget = budgetProgress(ledger, month).find(
    (item) => item.category === null,
  );
  const months = [
    ...new Set([
      month,
      localNow().slice(0, MONTH_KEY_LENGTH),
      ...ledger.records.map((record) => record.date.slice(0, MONTH_KEY_LENGTH)),
    ]),
  ]
    .sort()
    .reverse();
  const amount = (value: number): string =>
    isAmountHidden ? HIDDEN_AMOUNT : `¥${money(value)}`;
  return (
    <Screen>
      <Text
        variant="headlineLarge"
        accessibilityRole="header"
        style={{ fontWeight: "700" }}
      >
        这个月，花得清楚
      </Text>
      {isDemo ? <Text>示例账本 · 以下均为虚拟数据</Text> : null}
      <ChoiceField
        label="账期"
        value={month}
        options={months.map((value) => ({ value, label: value }))}
        onChange={onMonth}
      />
      <Card
        mode="contained"
        style={{ backgroundColor: hero.bg, borderRadius: 20 }}
      >
        <Card.Content style={{ gap: 12 }}>
          <Text variant="titleMedium" style={{ color: hero.muted }}>
            本期支出
          </Text>
          <AmountText
            variant="displayMedium"
            style={[styles.amount, { color: hero.accent }]}
            amount={summary.expense}
            tone="expense"
            isMuted={isAmountHidden}
          >
            {amount(summary.expense)}
          </AmountText>
          <View style={[styles.row, { alignItems: "flex-start" }]}>
            <View style={metricStyle}>
              <Text style={{ color: hero.muted }}>收入</Text>
              <AmountText
                variant="titleLarge"
                style={{ color: hero.income, fontWeight: "700" }}
                amount={summary.income}
                tone="income"
                isMuted={isAmountHidden}
              >
                {amount(summary.income)}
              </AmountText>
            </View>
            <View style={metricStyle}>
              <Text style={{ color: hero.muted }}>结余</Text>
              <AmountText
                variant="titleLarge"
                style={{ color: hero.ink, fontWeight: "700" }}
                amount={summary.net}
                tone="neutral"
                isMuted={isAmountHidden}
              >
                {amount(summary.net)}
              </AmountText>
            </View>
          </View>
          <Text variant="bodySmall" style={{ color: hero.muted }}>
            已确认账单，转账不计入收支
          </Text>
        </Card.Content>
      </Card>
      {pending ? (
        <Button icon="content-duplicate" mode="outlined" onPress={onReview}>
          {pending} 项流水待核对
        </Button>
      ) : null}
      {budget ? (
        <Section title="本月预算">
          <Text>
            {budget.remaining >= 0 ? "还可支出" : "已超出"}{" "}
            {amount(Math.abs(budget.remaining))} / {amount(budget.available)}
          </Text>
          {!isAmountHidden ? (
            <ProgressBar
              color={colors.expense}
              progress={Math.min(1, budget.ratio)}
            />
          ) : null}
        </Section>
      ) : null}
      <AssetSnapshot ledger={ledger} onOpen={onAssets} />
      <Section title="支出分类">
        {isAmountHidden ? (
          <Text>金额已隐藏，分类图表暂不展示。</Text>
        ) : groups.length ? (
          groups.map((group) => {
            const badgeTone = categoryStyle(group.name, "支出", theme.dark);
            return (
              <View key={group.name} style={categoryStyles.row}>
                <View
                  style={[
                    categoryStyles.badge,
                    { backgroundColor: badgeTone.bg },
                  ]}
                >
                  <AppIcon
                    name={categoryGlyph(group.name)}
                    size={CATEGORY_ICON_SIZE}
                    color={badgeTone.fg}
                  />
                </View>
                <View style={categoryStyles.body}>
                  <View style={categoryStyles.line}>
                    <Text style={categoryStyles.name} numberOfLines={1}>
                      {group.name}
                    </Text>
                    <AmountText
                      amount={group.amount}
                      tone="expense"
                      isMuted={isAmountHidden}
                    >
                      {amount(group.amount)}
                    </AmountText>
                  </View>
                  <ProgressBar
                    color={badgeTone.fg}
                    style={categoryStyles.bar}
                    progress={
                      summary.expense > 0
                        ? Math.max(
                            0,
                            Math.min(1, group.amount / summary.expense),
                          )
                        : 0
                    }
                  />
                </View>
              </View>
            );
          })
        ) : (
          <Text>本期还没有已确认的支出。</Text>
        )}
      </Section>
      <Section title="最近账单">
        {isAmountHidden ? (
          <Text>金额已隐藏，可前往账单页查看明细。</Text>
        ) : (
          records
            .filter((record) => record.status !== "duplicate")
            .sort((left, right) => right.date.localeCompare(left.date))
            .slice(0, RECENT_RECORD_LIMIT)
            .map((record) => (
              <RecordRow key={record.id} record={record} onPress={onRecord} />
            ))
        )}
      </Section>
    </Screen>
  );
});
const CATEGORY_ICON_SIZE = 20;
const categoryStyles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: 12 },
  badge: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  body: { flex: 1, gap: 6, minWidth: 0 },
  line: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 8,
  },
  name: { flexShrink: 1 },
  bar: { height: 6, borderRadius: 3 },
});
