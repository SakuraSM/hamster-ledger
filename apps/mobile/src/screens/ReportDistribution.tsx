import { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { AppIcon } from "../ui/Icons";
import { categoryGlyph, categoryStyle } from "../ui/category-glyphs";
import { Card, Text, useTheme } from "react-native-paper";
import Svg, { Circle, Path } from "react-native-svg";
import { CHART_PALETTE } from "../ui/category-glyphs";
import tokens from "@hamster-ledger/design-tokens/tokens.json";
import {
  money,
  reportDistribution,
  reportGroupRecords,
  type BillRecord,
} from "@hamster-ledger/core";
import { ReportRecordList } from "./ReportRecordList";
import {
  buildDistributionSegments,
  DONUT_LAYOUT,
} from "../ui/distribution-chart";

const CHART_SIZE = DONUT_LAYOUT.size;
const RADIUS = DONUT_LAYOUT.radius;
const STROKE_WIDTH = DONUT_LAYOUT.strokeWidth;
const DIAMETER_DIVISOR = 2;
const UNSELECTED_OPACITY = 0.55;
interface ReportDistributionProps {
  groups: Array<{ name: string; amount: number }>;
  records: BillRecord[];
  dimension: "category" | "tag";
  kind: "支出" | "收入";
  onRecord?: (record: BillRecord) => void;
}
export function ReportDistribution({
  groups,
  records,
  dimension,
  kind,
  onRecord,
}: ReportDistributionProps): React.JSX.Element {
  const theme = useTheme();
  const [selectedName, setSelectedName] = useState<string | null>(null);
  const selected = groups.find((group) => group.name === selectedName);
  const data = reportDistribution(groups);
  const palette = theme.dark ? tokens.chart.categoriesDark : CHART_PALETTE;
  const segments = buildDistributionSegments(data.slices);
  const matching = selected
    ? reportGroupRecords({ records, dimension, kind, name: selected.name })
    : [];
  function toggleGroup(name: string): void {
    setSelectedName((current) => (current === name ? null : name));
  }
  return (
    <Card mode="outlined" style={{ backgroundColor: theme.colors.surface }}>
      <Card.Content style={styles.content}>
        <Text variant="titleLarge" accessibilityRole="header">
          {kind}分布
        </Text>

        {data.slices.length ? (
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: 12,
              flexWrap: "wrap",
            }}
          >
            <View
              style={styles.chart}
              accessible
              accessibilityLabel={`正向${dimension === "tag" ? "标签" : "分类"}合计 ${data.total === null ? "金额过大" : `¥${money(data.total)}`}，分类占比见下方列表`}
            >
              <Svg
                viewBox={"0 0 " + CHART_SIZE + " " + CHART_SIZE}
                width="100%"
                height="100%"
                accessible={false}
              >
                <Circle
                  cx={CHART_SIZE / DIAMETER_DIVISOR}
                  cy={CHART_SIZE / DIAMETER_DIVISOR}
                  r={RADIUS}
                  fill="none"
                  stroke={theme.colors.outlineVariant}
                  strokeWidth={STROKE_WIDTH}
                />
                {segments.map((segment, index) => (
                  <Path
                    key={segment.name}
                    d={segment.path}
                    fill="none"
                    stroke={palette[index % palette.length]}
                    opacity={
                      selected && selected.name !== segment.name
                        ? UNSELECTED_OPACITY
                        : 1
                    }
                    onPress={() => toggleGroup(segment.name)}
                    strokeWidth={STROKE_WIDTH}
                  />
                ))}
              </Svg>
              <View style={styles.chartCenter} pointerEvents="none">
                <Text variant="labelSmall">
                  {data.hasNegativeGroups
                    ? "正向合计"
                    : dimension === "tag"
                      ? "标签合计"
                      : "净" + kind}
                </Text>
                <Text
                  variant="titleMedium"
                  numberOfLines={1}
                  adjustsFontSizeToFit
                >
                  {data.total === null ? "金额过大" : `¥${money(data.total)}`}
                </Text>
              </View>
            </View>
            <View style={{ flexGrow: 1, minWidth: 110, gap: 9 }}>
              {data.slices.slice(0, 6).map((item, index) => (
                <View
                  key={item.name}
                  style={{ flexDirection: "row", alignItems: "center", gap: 6 }}
                >
                  <View
                    style={[
                      styles.dot,
                      { backgroundColor: palette[index % palette.length] },
                    ]}
                  />
                  <Text
                    variant="bodySmall"
                    numberOfLines={1}
                    style={{ flexShrink: 1 }}
                  >
                    {item.name}
                  </Text>
                  <Text variant="labelMedium">{item.percent.toFixed(1)}%</Text>
                </View>
              ))}
            </View>
          </View>
        ) : (
          <Text>这个时间段暂无正向{kind}分布。</Text>
        )}
        {dimension === "tag" ? (
          <Text variant="bodySmall">
            一笔账单可含多个标签，标签合计可能重复。
          </Text>
        ) : null}
        {data.hasNegativeGroups ? (
          <Text variant="bodySmall">
            退款超过支出的分类单独列出，不计入正向占比。
          </Text>
        ) : null}
        {groups.length > 0 && (
          <Text variant="titleMedium">
            {dimension === "tag" ? "标签" : "分类"}排行
          </Text>
        )}
        <View>
          {groups.map((group) => {
            const tone = categoryStyle(group.name, kind, theme.dark);
            const index = data.slices.findIndex(
              (slice) => slice.name === group.name,
            );
            const slice = data.slices[index];
            const share = slice ? `${slice.percent.toFixed(1)}%` : "退款抵减";
            return (
              <Pressable
                key={group.name}
                accessibilityRole="button"
                accessibilityLabel={`${group.name}，${share}，¥${money(group.amount)}`}
                accessibilityState={{ selected: selected?.name === group.name }}
                onPress={() => toggleGroup(group.name)}
                style={[
                  styles.group,
                  { borderBottomColor: theme.colors.outlineVariant },
                ]}
              >
                <View style={styles.groupLabel}>
                  <View
                    style={{
                      backgroundColor: tone.bg,
                      borderRadius: 12,
                      padding: 9,
                    }}
                  >
                    <AppIcon
                      name={
                        dimension === "tag"
                          ? "atlas-tag"
                          : categoryGlyph(group.name)
                      }
                      size={20}
                      color={tone.fg}
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.name}>{group.name}</Text>
                    <Text
                      variant="bodySmall"
                      style={{ color: theme.colors.onSurfaceVariant }}
                    >
                      {share}
                    </Text>
                  </View>
                </View>
                <Text style={styles.amount}>¥{money(group.amount)}</Text>
              </Pressable>
            );
          })}
        </View>
        {selected ? (
          <View style={styles.detail}>
            <Text variant="titleMedium" accessibilityRole="header">
              {selected.name} · {matching.length} 笔
            </Text>
            <ReportRecordList
              key={selected.name}
              records={matching}
              onRecord={onRecord}
            />
          </View>
        ) : null}
      </Card.Content>
    </Card>
  );
}
const styles = StyleSheet.create({
  content: { gap: 12 },
  chart: {
    width: "48%",
    aspectRatio: 1,
    alignSelf: "center",
    marginVertical: 8,
  },
  chartCenter: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: "14%",
  },
  group: {
    minHeight: 50,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
    paddingVertical: 8,
  },
  groupLabel: { flex: 1, flexDirection: "row", alignItems: "center", gap: 9 },
  dot: { width: 7, height: 7, borderRadius: 5 },
  name: { flexShrink: 1 },
  amount: { fontWeight: "700", fontVariant: ["tabular-nums"] },
  detail: { gap: 8, paddingTop: 6 },
});
