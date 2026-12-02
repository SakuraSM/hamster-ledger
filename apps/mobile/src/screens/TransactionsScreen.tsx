import { SavedFilters } from "./SavedFilters";
import {
  useBatchRecords,
  useBookMembers,
  useTransactionQuery,
  type LedgerController,
} from "@hamster-ledger/ledger-react";
import { useNativeAccount } from "../auth/NativeAccount";
import { BatchActions } from "./BatchActions";
import {
  RecordFilters,
  EMPTY_FILTER,
  type FinanceFilter,
} from "./RecordFilters";
import { useCallback, useMemo, useRef, useState } from "react";
import {
  FlatList,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
  type ListRenderItemInfo,
} from "react-native";
import { useSystemFontScale } from "../hooks/useSystemFontScale";
import { Searchbar, Text, Checkbox, useTheme } from "react-native-paper";
import {
  dailyTotals,
  money,
  type Source,
  type BillRecord,
} from "@hamster-ledger/core";
import { RecordRow } from "./RecordRow";
import { ChoiceField } from "../ui/ChoiceField";
import { AmountText } from "../ui/AmountText";
import { heroCardColors } from "../ui/category-glyphs";
import { AppIcon } from "../ui/Icons";
import { MIN_TOUCH_TARGET } from "../constants";
const WEEKDAYS = ["周日", "周一", "周二", "周三", "周四", "周五", "周六"];
function weekday(date: string): string {
  const day = new Date(`${date}T00:00:00`).getDay();
  return Number.isNaN(day) ? "" : WEEKDAYS[day];
}
interface TransactionsScreenProps {
  controller: LedgerController;
  onRecord: (record: BillRecord) => void;
}
export function TransactionsScreen({
  controller,
  onRecord,
}: TransactionsScreenProps): React.JSX.Element {
  const restoreOffset = useRef<number | null>(null);
  const list = useRef<FlatList<BillRecord>>(null);
  const [position, setPosition] = useState(0);
  const fontScale = useSystemFontScale();
  const theme = useTheme();
  const ledger = controller.ledger;
  const remoteMembers = useBookMembers(
    useNativeAccount().client,
    controller.books.find((book) => book.id === controller.mode)?.cloud?.id,
  );
  const ids = useMemo(
    () => [
      ...new Set(
        ledger.records
          .flatMap((record) => [
            record.detail?.memberId,
            ...(record.detail?.splits.map((item) => item.memberId) ?? []),
          ])
          .filter((id): id is string => !!id),
      ),
    ],
    [ledger.records],
  );
  const members = useMemo(
    () =>
      ids.map((id) => ({
        id,
        username: remoteMembers.find((item) => item.id === id)?.username ?? id,
      })),
    [ids, remoteMembers],
  );
  const [filtersOpen, setFiltersOpen] = useState(false),
    [batchOpen, setBatchOpen] = useState(false);
  const [filter, setFilter] = useState<FinanceFilter>(EMPTY_FILTER);
  const [query, setQuery] = useState("");
  const [view, setView] = useState("active");
  const [source, setSource] = useState<Source | "">("");
  const queryFilter = useMemo(
    () => ({
      ...filter,
      query,
      source,
      isDeleted: view === "deleted",
      status: view === "pending" ? ("pending" as const) : filter.status,
    }),
    [filter, query, source, view],
  );
  const result = useTransactionQuery(ledger, queryFilter);
  const records = result.records;
  const byDay = useMemo(() => dailyTotals(records), [records]);
  const batch = useBatchRecords(controller, records);
  const isAmountHidden = Boolean(ledger.preferences?.hideAmounts);
  const amount = (value: number): string =>
    isAmountHidden ? "••••" : `¥${money(value)}`;
  function clearFilters(): void {
    setFilter(EMPTY_FILTER);
    setQuery("");
    setSource("");
    setView("active");
  }
  const sources = useMemo(
    () =>
      Array.from(
        new Set(
          ledger.records.flatMap((record) => [
            record.source,
            ...record.linkedSources,
          ]),
        ),
      ),
    [ledger.records],
  );
  const selectedIds = useMemo(() => new Set(batch.selected), [batch.selected]);
  const toggleRecord = batch.toggle;
  const hero = heroCardColors(theme);
  const renderRecord = useCallback(
    ({ item, index }: ListRenderItemInfo<BillRecord>) => {
      const safeIndex = index ?? 0;
      const day = item.date.slice(0, 10);
      const isFirstOfDay = day !== records[safeIndex - 1]?.date.slice(0, 10);
      const isLastOfDay = day !== records[safeIndex + 1]?.date.slice(0, 10);
      return (
        <View
          style={[
            styles.dayCardSlice,
            {
              backgroundColor: theme.colors.surface,
              borderColor: theme.colors.outlineVariant,
            },
            isFirstOfDay && styles.dayCardTop,
            isLastOfDay && styles.dayCardBottom,
          ]}
        >
          {isFirstOfDay ? (
            <View
              style={[
                styles.dayHeader,
                { borderBottomColor: theme.colors.outlineVariant },
              ]}
              accessible
              accessibilityRole="header"
            >
              <Text variant="labelLarge" style={styles.dayDate}>
                {item.date.slice(5, 10).replace("-", "月")}日 {weekday(day)}
              </Text>
              <Text
                variant="labelMedium"
                style={{
                  color: theme.colors.onSurfaceVariant,
                  fontVariant: ["tabular-nums"],
                }}
              >
                收{" "}
                {isAmountHidden ? "••••" : money(byDay.get(day)?.income ?? 0)}
                {"  "}支{" "}
                {isAmountHidden ? "••••" : money(byDay.get(day)?.expense ?? 0)}
              </Text>
            </View>
          ) : (
            <View
              style={[
                styles.rowDivider,
                { backgroundColor: theme.colors.outlineVariant },
              ]}
            />
          )}
          {batchOpen && !item.isDeleted ? (
            <Checkbox.Item
              label={
                isAmountHidden
                  ? `选择 ${item.date} 的账单`
                  : `选择 ${item.merchant}`
              }
              status={selectedIds.has(item.id) ? "checked" : "unchecked"}
              onPress={() => toggleRecord(item)}
            />
          ) : null}
          <RecordRow
            record={item}
            isAmountHidden={isAmountHidden}
            isTimeOnly
            onPress={onRecord}
          />
        </View>
      );
    },
    [
      batchOpen,
      selectedIds,
      toggleRecord,
      onRecord,
      isAmountHidden,
      records,
      byDay,
      theme,
    ],
  );
  const viewTabs = [
    { value: "active", label: "全部" },
    { value: "pending", label: "待确认" },
    { value: "deleted", label: "回收站" },
  ] as const;
  return (
    <View style={{ flex: 1, paddingHorizontal: 16 }}>
      <FlatList
        ref={list}
        onContentSizeChange={() => {
          if (restoreOffset.current !== null) {
            list.current?.scrollToOffset({
              offset: restoreOffset.current,
              animated: false,
            });
            restoreOffset.current = null;
          }
        }}
        onScrollEndDrag={(event) =>
          setPosition(Math.round(event.nativeEvent.contentOffset.y))
        }
        onMomentumScrollEnd={(event) =>
          setPosition(Math.round(event.nativeEvent.contentOffset.y))
        }
        key={fontScale}
        ListHeaderComponent={
          <>
            {result.error ? (
              <Text accessibilityRole="alert" style={styles.errorAlert}>
                {result.error}
              </Text>
            ) : (
              <View style={[styles.heroCard, { backgroundColor: hero.bg }]}>
                <View style={styles.heroHeader}>
                  <Text
                    variant="labelLarge"
                    accessibilityRole="header"
                    style={{ color: hero.muted }}
                  >
                    当前账本 · 本期收支
                  </Text>
                  <View
                    style={[
                      styles.heroCountPill,
                      { backgroundColor: hero.divider },
                    ]}
                  >
                    <Text
                      variant="labelSmall"
                      style={{ color: hero.ink, fontWeight: "600" }}
                    >
                      共 {records.length} 笔
                    </Text>
                  </View>
                </View>
                <View style={styles.metrics}>
                  <View style={styles.metric}>
                    <Text variant="labelSmall" style={{ color: hero.muted }}>
                      净支出
                    </Text>
                    <AmountText
                      variant="titleLarge"
                      amount={result.summary.expense}
                      tone="expense"
                      isMuted={isAmountHidden}
                      numberOfLines={1}
                      adjustsFontSizeToFit
                      style={[styles.heroAmount, { color: hero.accent }]}
                    >
                      {amount(result.summary.expense)}
                    </AmountText>
                  </View>
                  <View style={styles.metric}>
                    <Text variant="labelSmall" style={{ color: hero.muted }}>
                      收入
                    </Text>
                    <AmountText
                      variant="titleLarge"
                      amount={result.summary.income}
                      tone="income"
                      isMuted={isAmountHidden}
                      numberOfLines={1}
                      adjustsFontSizeToFit
                      style={[styles.heroAmount, { color: hero.income }]}
                    >
                      {amount(result.summary.income)}
                    </AmountText>
                  </View>
                  <View style={styles.metric}>
                    <Text variant="labelSmall" style={{ color: hero.muted }}>
                      结余
                    </Text>
                    <AmountText
                      variant="titleLarge"
                      amount={result.summary.net}
                      tone="neutral"
                      isMuted={isAmountHidden}
                      numberOfLines={1}
                      adjustsFontSizeToFit
                      style={[styles.heroAmount, { color: hero.ink }]}
                    >
                      {amount(result.summary.net)}
                    </AmountText>
                  </View>
                </View>
                <Text variant="bodySmall" style={{ color: hero.muted }}>
                  净支出已扣退款；待确认、重复、转账及不计收支不计入合计。
                </Text>
              </View>
            )}
            <Searchbar
              icon="magnify"
              clearIcon="close"
              searchAccessibilityLabel="搜索"
              clearAccessibilityLabel="清空搜索"
              placeholder="搜索商户、备注、分类、流水号"
              accessibilityLabel="搜索账单"
              value={query}
              onChangeText={setQuery}
              elevation={0}
              style={[
                styles.search,
                {
                  backgroundColor: theme.colors.surface,
                  borderColor: theme.colors.outlineVariant,
                },
              ]}
            />
            <View
              style={[
                styles.tabTrack,
                { backgroundColor: theme.colors.surfaceVariant },
              ]}
            >
              {viewTabs.map((tab) => {
                const active = view === tab.value;
                return (
                  <Pressable
                    key={tab.value}
                    accessibilityRole="tab"
                    accessibilityState={{ selected: active }}
                    onPress={() => {
                      setView(tab.value);
                      setFilter((previous) => ({ ...previous, status: "" }));
                    }}
                    style={[
                      styles.tabItem,
                      active && {
                        backgroundColor: theme.colors.surface,
                        borderColor: theme.colors.outlineVariant,
                      },
                    ]}
                  >
                    <Text
                      variant="labelLarge"
                      style={{
                        color: active
                          ? theme.colors.primary
                          : theme.colors.onSurfaceVariant,
                        fontWeight: active ? "700" : "500",
                      }}
                    >
                      {tab.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.filterPills}
            >
              <ChoiceField
                compact
                label="账单来源"
                value={source}
                onChange={(value) => setSource(value as Source | "")}
                options={[
                  { value: "", label: "全部来源" },
                  ...sources.map((value) => ({ value, label: value })),
                ]}
              />
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ expanded: filtersOpen }}
                onPress={() => setFiltersOpen(!filtersOpen)}
                style={[
                  styles.filterPill,
                  {
                    backgroundColor: filtersOpen
                      ? theme.colors.secondaryContainer
                      : theme.colors.surface,
                    borderColor: filtersOpen
                      ? theme.colors.primary
                      : theme.colors.outlineVariant,
                  },
                ]}
              >
                <AppIcon
                  name="tune"
                  size={16}
                  color={
                    filtersOpen
                      ? theme.colors.primary
                      : theme.colors.onSurfaceVariant
                  }
                />
                <Text
                  variant="labelLarge"
                  style={{
                    color: filtersOpen
                      ? theme.colors.primary
                      : theme.colors.onSurface,
                    fontWeight: filtersOpen ? "700" : "500",
                  }}
                >
                  {filtersOpen ? "收起筛选" : "更多筛选"}
                </Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ selected: batchOpen }}
                onPress={() => setBatchOpen(!batchOpen)}
                style={[
                  styles.filterPill,
                  {
                    backgroundColor: batchOpen
                      ? theme.colors.secondaryContainer
                      : theme.colors.surface,
                    borderColor: batchOpen
                      ? theme.colors.primary
                      : theme.colors.outlineVariant,
                  },
                ]}
              >
                <AppIcon
                  name="checkbox-marked"
                  size={16}
                  color={
                    batchOpen
                      ? theme.colors.primary
                      : theme.colors.onSurfaceVariant
                  }
                />
                <Text
                  variant="labelLarge"
                  style={{
                    color: batchOpen
                      ? theme.colors.primary
                      : theme.colors.onSurface,
                    fontWeight: batchOpen ? "700" : "500",
                  }}
                >
                  {batchOpen ? "收起批量整理" : "批量整理"}
                </Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                onPress={clearFilters}
                style={[
                  styles.filterPill,
                  {
                    backgroundColor: theme.colors.surface,
                    borderColor: theme.colors.outlineVariant,
                  },
                ]}
              >
                <Text
                  variant="labelLarge"
                  style={{ color: theme.colors.onSurfaceVariant }}
                >
                  清除全部筛选
                </Text>
              </Pressable>
            </ScrollView>
            {filtersOpen ? (
              <RecordFilters
                ledger={ledger}
                filter={{ ...filter, status: queryFilter.status }}
                isTrash={view === "deleted"}
                members={members}
                onChange={(value) => {
                  setFilter(value);
                  if (view === "pending" && value.status !== "pending")
                    setView("active");
                }}
              />
            ) : null}
            {batchOpen ? (
              <BatchActions
                ledger={ledger}
                batch={batch}
                onSelectAll={() =>
                  batch.select(records.filter((item) => !item.isDeleted))
                }
              />
            ) : null}
            <SavedFilters
              bookId={`native:${controller.mode}`}
              filter={queryFilter}
              position={position}
              isAmountHidden={isAmountHidden}
              onApply={({ filter: value, position: offset }) => {
                setFilter(value);
                setQuery(value.query);
                setSource(value.source);
                setView(value.isDeleted ? "deleted" : "active");
                setPosition(offset);
                restoreOffset.current = offset;
                list.current?.scrollToOffset({ offset, animated: false });
              }}
            />
          </>
        }
        data={records}
        keyExtractor={(record) => record.id}
        renderItem={renderRecord}
        contentContainerStyle={{ paddingBottom: 100 }}
        keyboardShouldPersistTaps="handled"
        ListEmptyComponent={
          <Text style={{ padding: 24 }}>没有符合条件的账单。</Text>
        }
      />
    </View>
  );
}
const styles = StyleSheet.create({
  errorAlert: { marginTop: 12, marginBottom: 8 },
  heroCard: {
    marginTop: 12,
    marginBottom: 12,
    padding: 18,
    borderRadius: 20,
    gap: 12,
  },
  heroHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 8,
  },
  heroCountPill: {
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 999,
  },
  metrics: { flexDirection: "row", gap: 12 },
  metric: { flex: 1, gap: 2, minWidth: 0 },
  heroAmount: { fontWeight: "700" },
  search: {
    marginBottom: 10,
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
  },
  tabTrack: {
    flexDirection: "row",
    borderRadius: 16,
    padding: 4,
    gap: 4,
    marginBottom: 10,
  },
  tabItem: {
    flex: 1,
    minHeight: MIN_TOUCH_TARGET,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: "transparent",
  },
  filterPills: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingVertical: 2,
    marginBottom: 4,
  },
  filterPill: {
    minHeight: MIN_TOUCH_TARGET,
    paddingHorizontal: 14,
    borderRadius: 24,
    borderWidth: StyleSheet.hairlineWidth,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  dayCardSlice: {
    borderLeftWidth: StyleSheet.hairlineWidth,
    borderRightWidth: StyleSheet.hairlineWidth,
    overflow: "hidden",
  },
  dayCardTop: {
    marginTop: 12,
    borderTopLeftRadius: 18,
    borderTopRightRadius: 18,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  dayCardBottom: {
    borderBottomLeftRadius: 18,
    borderBottomRightRadius: 18,
    borderBottomWidth: StyleSheet.hairlineWidth,
    paddingBottom: 4,
  },
  dayHeader: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  dayDate: { fontWeight: "700" },
  rowDivider: {
    height: StyleSheet.hairlineWidth,
    marginLeft: 68,
    marginRight: 16,
  },
});
