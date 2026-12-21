import { BalanceSurface, MoneyHeadline } from "../ui/BalanceSurface";
import { ChoiceField } from "../ui/ChoiceField";
import { heroCardColors } from "../ui/category-glyphs";
import { ReportRecordList } from "./ReportRecordList";
import { useState } from "react";
import { Pressable, StyleSheet, useWindowDimensions, View } from "react-native";
import { Segments, Panel } from "../ui/Panel";
import { Text, useTheme } from "react-native-paper";
import {
  statementMonths,
  ledgerPeriods,
  periodRecords,
  reportGroups,
  type BillRecord,
  addMinor,
  money,
  type Ledger,
} from "@hamster-ledger/core";
export function StatementPanel({
  ledger,
  month,
  onMonth,
  onRecord,
}: {
  ledger: Ledger;
  month: string;
  onMonth: (m: string) => void;
  onRecord?: (record: BillRecord) => void;
}) {
  const { width, fontScale } = useWindowDimensions(),
    theme = useTheme(),
    stacked = width / fontScale < 330;
  const [annual, setAnnual] = useState(false),
    fmt = (v: number) =>
      ledger.preferences?.hideAmounts ? "••••" : "¥" + money(v);
  const hero = heroCardColors(theme);
  const periods = ledgerPeriods(ledger, month, month);
  const confirmed = annual
    ? []
    : periodRecords(ledger, month).filter(
        (record) => record.status === "confirmed" && !record.isDeleted,
      );
  const expenses = reportGroups({
    records: confirmed,
    kind: "支出",
    dimension: "category",
  });
  const years = [...new Set(periods.map((p) => p.slice(0, 4)))];
  const rows = statementMonths(ledger, month.slice(0, 4)).filter(
    (r) => annual || r.month === month,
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
    <View style={{ gap: 8 }}>
      <Segments
        label="账单周期"
        items={[
          { value: "month", label: "月账单" },
          { value: "year", label: "年账单" },
        ]}
        value={annual ? "year" : "month"}
        onChange={(v) => setAnnual(v === "year")}
      />
      <BalanceSurface style={{ gap: 6 }}>
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <Text style={{ color: hero.muted }}>
            {annual ? "年度结余" : "本期结余"}
          </Text>
          <ChoiceField
            compact
            onDark
            label={annual ? "年份" : "账期"}
            value={annual ? month.slice(0, 4) : month}
            options={
              annual
                ? years.map((value) => ({ value, label: value + " 年" }))
                : periods.map((value) => ({
                    value,
                    label: value.replace("-", " 年 ") + " 月",
                  }))
            }
            onChange={(value) =>
              onMonth(annual ? value + month.slice(4) : value)
            }
          />
        </View>
        <MoneyHeadline value={fmt(summary.net)} color={hero.ink} />
        <View
          style={{
            flexDirection: "row",
            paddingTop: 12,
            borderTopWidth: 1,
            borderColor: hero.divider,
          }}
        >
          {(
            [
              ["收入", summary.income, hero.income],
              ["支出", summary.expense, hero.accent],
            ] as const
          ).map(([label, value, color]) => (
            <View key={label} style={{ flex: 1, gap: 4 }}>
              <Text variant="bodySmall" style={{ color: hero.muted }}>
                {label}
              </Text>
              <Text
                variant="titleLarge"
                numberOfLines={1}
                adjustsFontSizeToFit
                style={{ color, fontVariant: ["tabular-nums"] }}
              >
                {fmt(value)}
              </Text>
            </View>
          ))}
        </View>
      </BalanceSurface>
      {annual ? (
        <Panel style={{ gap: 0 }}>
          {!stacked && (
            <View style={styles.row}>
              <Text style={styles.month}>月份</Text>
              {["收入", "支出", "结余"].map((t) => (
                <Text key={t} style={styles.cell}>
                  {t}
                </Text>
              ))}
            </View>
          )}
          {[...rows].reverse().map((r) => (
            <Pressable
              key={r.month}
              accessibilityRole="button"
              accessibilityLabel={
                r.month +
                " 收入 " +
                fmt(r.income) +
                " 支出 " +
                fmt(r.expense) +
                " 结余 " +
                fmt(r.net)
              }
              onPress={() => {
                onMonth(r.month);
                setAnnual(false);
              }}
              style={[
                styles.row,
                {
                  borderTopWidth: StyleSheet.hairlineWidth,
                  borderColor: theme.colors.outlineVariant,
                },
                stacked && styles.stack,
              ]}
            >
              <Text style={[styles.month, { color: theme.colors.primary }]}>
                {Number(r.month.slice(5))}月
              </Text>
              {(["income", "expense", "net"] as const).map((key, i) => (
                <Text key={key} style={stacked ? undefined : styles.cell}>
                  {stacked ? ["收入 ", "支出 ", "结余 "][i] : ""}
                  {fmt(r[key])}
                </Text>
              ))}
            </Pressable>
          ))}
        </Panel>
      ) : ledger.preferences?.hideAmounts ? (
        <Panel>
          <Text>金额已隐藏，分类和明细暂不展示。</Text>
        </Panel>
      ) : (
        <>
          <Panel title="支出分类" style={{ gap: 4 }}>
            {expenses.length ? (
              expenses.map((group) => (
                <View
                  key={group.name}
                  style={[
                    styles.row,
                    {
                      borderBottomWidth: StyleSheet.hairlineWidth,
                      borderColor: theme.colors.outlineVariant,
                    },
                  ]}
                >
                  <Text style={{ flex: 1 }}>{group.name}</Text>
                  <Text variant="titleMedium">{fmt(group.amount)}</Text>
                </View>
              ))
            ) : (
              <Text>本期暂无支出。</Text>
            )}
          </Panel>
          <Panel title="本期收支明细">
            <ReportRecordList
              key={month}
              records={confirmed.filter((item) =>
                ["收入", "支出", "退款"].includes(item.kind),
              )}
              onRecord={onRecord}
            />
          </Panel>
        </>
      )}
    </View>
  );
}
const styles = StyleSheet.create({
  row: { minHeight: 48, alignItems: "center", flexDirection: "row", gap: 4 },
  month: { minWidth: 40 },
  cell: { flex: 1, textAlign: "right", fontVariant: ["tabular-nums"] },
  stack: {
    alignItems: "flex-start",
    flexDirection: "column",
    paddingVertical: 6,
  },
});
