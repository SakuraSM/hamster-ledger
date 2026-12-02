import { MIN_TOUCH_TARGET } from "../constants";
import { cycleMonthForDate } from "@hamster-ledger/core";
import { useMemo } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { Button, Text, useTheme } from "react-native-paper";
import {
  assetActivity,
  signedMoney,
  money,
  type Ledger,
  type BillRecord,
} from "@hamster-ledger/core";
import { AppIcon } from "../ui/Icons";
import { AmountText } from "../ui/AmountText";
import { recordAmountTone } from "../ui/amount-tones";
import { categoryStyle, recordGlyph } from "../ui/category-glyphs";
const DATE_START = 5;
const DATE_END = 10;
const ICON_SIZE = 16;
export function AtlasSnapshot({
  ledger,
  date,
  hidden,
  onRecord,
  onBudget,
}: {
  onBudget?: (month: string) => void;
  ledger: Ledger;
  date: string;
  hidden: boolean;
  onRecord: (r: BillRecord) => void;
}) {
  const theme = useTheme(),
    { budget, recent } = useMemo(
      () => assetActivity(ledger, date),
      [ledger, date],
    );
  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: theme.colors.surface,
          borderColor: theme.colors.outlineVariant,
        },
      ]}
    >
      <View style={styles.header}>
        <Text variant="titleMedium" accessibilityRole="header">
          最近流水
        </Text>
        {onBudget && (
          <Button
            compact
            icon="atlas-budget"
            contentStyle={{ minHeight: MIN_TOUCH_TARGET }}
            onPress={() =>
              onBudget(
                cycleMonthForDate(date, ledger.preferences?.cycleStartDay ?? 1),
              )
            }
          >
            {budget ? "查看本期预算" : "设置本期预算"}
          </Button>
        )}
      </View>
      {budget && (
        <Text style={{ color: theme.colors.onSurfaceVariant }}>
          本期预算剩余 {hidden ? "••••" : "¥" + money(budget.remaining)}
        </Text>
      )}
      {recent.length ? (
        recent.map((r) => {
          const badgeTone = categoryStyle(r.category, r.kind, theme.dark);
          return (
            <Pressable
              key={r.id}
              onPress={() => onRecord(r)}
              accessibilityRole="button"
              accessibilityLabel={
                hidden
                  ? `${r.date.slice(DATE_START, DATE_END)} 账单，金额已隐藏`
                  : `${r.date.slice(DATE_START, DATE_END)} ${r.merchant || r.category} ${signedMoney(r)}`
              }
              android_ripple={{ color: theme.colors.surfaceVariant }}
              style={[
                styles.row,
                { borderTopColor: theme.colors.outlineVariant },
              ]}
            >
              <Text
                variant="labelMedium"
                style={[styles.date, { color: theme.colors.onSurfaceVariant }]}
              >
                {r.date.slice(DATE_START, DATE_END)}
              </Text>
              <View
                style={[styles.miniBadge, { backgroundColor: badgeTone.bg }]}
              >
                <AppIcon
                  name={recordGlyph(r)}
                  size={ICON_SIZE}
                  color={badgeTone.fg}
                />
              </View>
              <Text style={styles.name} numberOfLines={1}>
                {hidden ? "账单" : r.merchant || r.category}
              </Text>
              <AmountText
                amount={r.amount}
                tone={recordAmountTone(r)}
                isMuted={hidden}
              >
                {hidden ? "••••" : signedMoney(r)}
              </AmountText>
            </Pressable>
          );
        })
      ) : (
        <Text style={{ color: theme.colors.onSurfaceVariant }}>
          暂无已确认流水
        </Text>
      )}
    </View>
  );
}
const styles = StyleSheet.create({
  card: {
    gap: 4,
    borderRadius: 18,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    minHeight: MIN_TOUCH_TARGET,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  miniBadge: {
    width: 28,
    height: 28,
    borderRadius: 9,
    alignItems: "center",
    justifyContent: "center",
  },
  date: { fontVariant: ["tabular-nums"], width: 40 },
  name: { flex: 1, minWidth: 0 },
});
