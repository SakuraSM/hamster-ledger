import { Segments } from "../ui/Panel";
import { accountIcon } from "@hamster-ledger/core";
import { accountGlyphs } from "./account-glyphs";
import { accountTone } from "../ui/category-glyphs";
import { MIN_TOUCH_TARGET } from "../constants";
import { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { CHART_PALETTE } from "../ui/category-glyphs";
import tokens from "@hamster-ledger/design-tokens/tokens.json";
import { AppIcon } from "../ui/Icons";
import { Button, Text, useTheme } from "react-native-paper";
import {
  allocationRows,
  allocationGroups,
  money,
  type summarizeAssets,
} from "@hamster-ledger/core";
import { AtlasBand } from "../ui/AtlasBand";
import { FormSheet } from "../ui/FormSheet";
export function AssetAllocation({
  totals,
  hidden,
  onAccount,
}: {
  totals: ReturnType<typeof summarizeAssets>;
  hidden: boolean;
  onAccount: (id: string) => void;
}) {
  const [open, setOpen] = useState(false),
    [mode, setMode] = useState("资产"),
    theme = useTheme();
  const palette = theme.dark ? tokens.chart.categoriesDark : CHART_PALETTE;
  const hasValuation = totals.balances.some(
    ({ netMinor }) => netMinor !== undefined,
  );
  const amount = (value: number) =>
    hidden ? "••••" : hasValuation ? "¥" + money(value) : "暂无估值";
  const partial = Boolean(
    totals.missingCurrencies.length || totals.missingBaselines.length,
  );
  function chart(debt: boolean) {
    const textStyle = { color: theme.colors.onSurface };
    const total = debt ? totals.liabilities : totals.assets,
      groups = allocationGroups(allocationRows(totals.balances, debt));
    return hidden ? (
      <Text style={textStyle}>金额与占比已隐藏</Text>
    ) : total > 0 ? (
      <>
        <AtlasBand groups={groups} />
        <View style={styles.legend}>
          {groups.map((group, index) => (
            <View key={group.label} style={styles.legendItem}>
              <View
                style={[
                  styles.dot,
                  { backgroundColor: palette[index % palette.length] },
                ]}
              />
              <Text variant="bodySmall" style={textStyle}>
                {group.label} {((group.value / total) * 100).toFixed(1)}%
              </Text>
            </View>
          ))}
        </View>
        {partial && (
          <Text style={textStyle} variant="bodySmall">
            仅含已估值账户
          </Text>
        )}
      </>
    ) : (
      <Text style={textStyle}>
        {partial ? "估值待补全" : "暂无" + (debt ? "负债" : "资产") + "余额"}
      </Text>
    );
  }
  return (
    <View
      style={{
        backgroundColor: theme.colors.surface,
        paddingHorizontal: 16,
        paddingBottom: 10,
        borderRadius: 18,
        gap: 2,
      }}
    >
      <View
        style={{
          flexDirection: "row",
          justifyContent: "space-between",
          alignItems: "center",
        }}
      >
        <Text
          style={{ color: theme.colors.onSurface, fontWeight: "700" }}
          variant="titleMedium"
          accessibilityRole="header"
        >
          资产构成
        </Text>
        <Button
          contentStyle={{ minHeight: MIN_TOUCH_TARGET }}
          textColor={theme.colors.primary}
          compact
          onPress={() => setOpen(true)}
        >
          资产分析
        </Button>
      </View>
      {chart(false)}
      {open && (
        <FormSheet
          bottomSheet
          title={mode + "分析"}
          onClose={() => setOpen(false)}
        >
          <Segments
            label="分析口径"
            items={["资产", "负债", "净资产"].map((value) => ({
              value,
              label: value,
            }))}
            value={mode}
            onChange={setMode}
          />
          {mode === "净资产" ? (
            <>
              <View style={styles.stat}>
                <Text accessibilityRole="header" variant="titleMedium">
                  {partial ? "已估值净资产" : "净资产"}
                </Text>
                <Text variant="headlineSmall" style={styles.value}>
                  {amount(totals.netAssets)}
                </Text>
              </View>
              <View style={styles.stat}>
                <Text>总资产</Text>
                <Text style={styles.value}>{amount(totals.assets)}</Text>
              </View>
              <View style={styles.stat}>
                <Text>总负债</Text>
                <Text style={styles.value}>{amount(totals.liabilities)}</Text>
              </View>
              <View style={styles.stat}>
                <Text>资产负债率</Text>
                <Text style={styles.value}>
                  {hidden
                    ? "••••"
                    : totals.assets && !partial
                      ? ((100 * totals.liabilities) / totals.assets).toFixed(
                          1,
                        ) + "%"
                      : "—"}
                </Text>
              </View>
              {partial && (
                <Text variant="bodySmall">
                  部分账户缺少估值，暂不计算负债率。
                </Text>
              )}
            </>
          ) : (
            <>
              <View style={styles.stat}>
                <Text accessibilityRole="header" variant="titleMedium">
                  {mode === "资产" ? "总资产" : "总负债"}
                </Text>
                <Text variant="headlineSmall" style={styles.value}>
                  {amount(mode === "资产" ? totals.assets : totals.liabilities)}
                </Text>
              </View>
              {chart(mode === "负债")}
              {!hidden && (
                <View>
                  <View style={styles.stat}>
                    <Text variant="titleMedium">
                      {mode === "负债" ? "待还账户" : "账户排行"}
                    </Text>
                    <Text
                      variant="bodySmall"
                      style={{ color: theme.colors.onSurfaceVariant }}
                    >
                      折合人民币
                    </Text>
                  </View>
                  {allocationRows(totals.balances, mode === "负债").map(
                    ({ account, value }, index) => {
                      const key = accountIcon(account),
                        Icon = accountGlyphs[key],
                        tone = accountTone(key, theme.dark);
                      return (
                        <Pressable
                          key={account.id}
                          accessibilityRole="button"
                          accessibilityLabel={
                            account.name + "，" + amount(value)
                          }
                          style={[
                            styles.rank,
                            { borderTopColor: theme.colors.outlineVariant },
                          ]}
                          onPress={() => {
                            setOpen(false);
                            onAccount(account.id);
                          }}
                        >
                          <View
                            style={{
                              backgroundColor: tone.bg,
                              borderRadius: 12,
                              padding: 8,
                            }}
                          >
                            <Icon color={tone.fg} size={21} />
                          </View>
                          <Text
                            variant="labelLarge"
                            style={{ color: theme.colors.onSurfaceVariant }}
                          >
                            {index + 1}
                          </Text>
                          <View style={{ flex: 1 }}>
                            <Text variant="titleMedium" numberOfLines={2}>
                              {account.name}
                            </Text>
                            <Text
                              variant="bodySmall"
                              style={{ color: theme.colors.onSurfaceVariant }}
                            >
                              {account.type}
                            </Text>
                          </View>
                          <Text
                            variant="titleMedium"
                            adjustsFontSizeToFit
                            numberOfLines={1}
                            style={styles.value}
                          >
                            {amount(value)}
                          </Text>
                          <AppIcon
                            name="chevron-right"
                            size={16}
                            color={theme.colors.onSurfaceVariant}
                          />
                        </Pressable>
                      );
                    },
                  )}
                </View>
              )}
            </>
          )}
        </FormSheet>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  legend: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 4 },
  legendItem: { flexDirection: "row", alignItems: "center", gap: 4 },
  dot: { height: 7, width: 7, borderRadius: 4 },

  stat: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    minHeight: MIN_TOUCH_TARGET,
    flexWrap: "wrap",
    gap: 8,
  },
  rank: {
    flexDirection: "row",
    alignItems: "center",
    minHeight: 52,
    gap: 10,
    paddingVertical: 6,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  value: {
    fontVariant: ["tabular-nums"],
    fontWeight: "700",
    maxWidth: "65%",
    textAlign: "right",
  },
});
