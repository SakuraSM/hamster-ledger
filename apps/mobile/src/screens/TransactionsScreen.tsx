import { SavedFilters } from "./SavedFilters";
import { BalanceSurface } from "../ui/BalanceSurface";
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
  StyleSheet,
  View,
  type ListRenderItemInfo,
} from "react-native";
import { useSystemFontScale } from "../hooks/useSystemFontScale";
import { Searchbar, Text, Checkbox, useTheme } from "react-native-paper";
import {
  dailyTotals,
  addDays,
  cycleRange,
  ledgerPeriods,
  formatCurrency,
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
function periodDates(month: string, startDay: number) {
  if (!month) return { startDate: "", endDate: "" };
  const range = cycleRange(month, startDay);
  return { startDate: range.start, endDate: addDays(range.end, -1) };
}
interface TransactionsScreenProps {
  startInPeriod?: boolean;
  activeMonth?: string;
  controller: LedgerController;
  onRecord: (record: BillRecord) => void;
}
export function TransactionsScreen({
  controller,
  activeMonth,
  startInPeriod = false,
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
  const startDay = ledger.preferences?.cycleStartDay ?? 1;
  const [filter, setFilter] = useState<FinanceFilter>(() =>
    startInPeriod && activeMonth
      ? { ...EMPTY_FILTER, ...periodDates(activeMonth, startDay) }
      : EMPTY_FILTER,
  );
  const periods = useMemo(
    () => (activeMonth ? ledgerPeriods(ledger, activeMonth, activeMonth) : []),
    [ledger, activeMonth],
  );
  const period = periods.find((value) => {
    const cycle = cycleRange(value, startDay);
    return (
      cycle.start === filter.startDate &&
      addDays(cycle.end, -1) === filter.endDate
    );
  });
  const customDates = Boolean(!period && (filter.startDate || filter.endDate));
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
    isAmountHidden ? "••••" : formatCurrency({ minor: value, currency: "CNY" });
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
  const extraCount = [
    source,
    filter.kind,
    filter.accountId,
    filter.category,
    filter.memberId,
    filter.reimbursement,
    filter.status,
    customDates,
  ].filter(Boolean).length;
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
    <View style={{ flex: 1, paddingHorizontal: 14 }}>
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
              <BalanceSurface style={styles.heroCard}>
                <View style={styles.heroHeader}>
                  {activeMonth ? (
                    <ChoiceField
                      compact
                      onDark
                      label="账期"
                      value={period ?? (customDates ? "custom" : "")}
                      options={[
                        { value: "", label: "全部账期" },
                        ...(customDates
                          ? [{ value: "custom", label: "自定义日期" }]
                          : []),
                        ...periods.map((value) => ({
                          value,
                          label: value.replace("-", "年") + "月",
                        })),
                      ]}
                      onChange={(value) => {
                        if (value === "custom") return;
                        setFilter({
                          ...filter,
                          ...periodDates(value, startDay),
                        });
                      }}
                    />
                  ) : (
                    <Text style={{ color: hero.muted }}>全部账期</Text>
                  )}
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
                  {filter.startDate || filter.endDate
                    ? (filter.startDate || "不限") +
                      " 至 " +
                      (filter.endDate || "不限") +
                      " · "
                    : ""}
                  已入账收支，已扣退款
                </Text>
              </BalanceSurface>
            )}
            <Searchbar
              inputStyle={{ fontSize: 14, minHeight: MIN_TOUCH_TARGET }}
              icon="magnify"
              clearIcon="close"
              searchAccessibilityLabel="搜索"
              clearAccessibilityLabel="清空搜索"
              placeholder="搜索商户、分类、备注"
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
            <View style={styles.filterPills}>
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
                  {filtersOpen
                    ? "收起筛选"
                    : extraCount
                      ? "筛选 · " + extraCount
                      : "更多筛选"}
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
            </View>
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
              onKind={(kind) => setFilter({ ...filter, kind: kind || "" })}
              restoreLast={!startInPeriod}
              open={filtersOpen}
              onClose={() => setFiltersOpen(false)}
              onReset={clearFilters}
              count={records.length}
              error={result.error}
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
            >
              <ChoiceField
                label="账单来源"
                value={source}
                onChange={(value) => setSource(value as Source | "")}
                options={[
                  { value: "", label: "全部来源" },
                  ...sources.map((value) => ({ value, label: value })),
                ]}
              />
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
            </SavedFilters>
          </>
        }
        data={records}
        keyExtractor={(record) => record.id}
        renderItem={renderRecord}
        contentContainerStyle={{ paddingBottom: 100 }}
        keyboardShouldPersistTaps="handled"
        ListEmptyComponent={
          <View style={{ padding: 24, gap: 8, alignItems: "center" }}>
            <Text style={{ color: theme.colors.onSurfaceVariant }}>
              没有符合条件的账单。
            </Text>
            {(query || extraCount > 0) && (
              <Pressable
                accessibilityRole="button"
                style={{ minHeight: 48, justifyContent: "center" }}
                onPress={clearFilters}
              >
                <Text
                  variant="labelLarge"
                  style={{ color: theme.colors.primary }}
                >
                  清空筛选条件
                </Text>
              </Pressable>
            )}
          </View>
        }
      />
    </View>
  );
}
const styles = StyleSheet.create({
  errorAlert: { marginTop: 12, marginBottom: 8 },
  heroCard: {
    marginTop: 14,
    marginBottom: 9,
    paddingBottom: 12,
    gap: 6,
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
  heroAmount: { fontWeight: "700", fontSize: 17 },
  search: {
    minHeight: MIN_TOUCH_TARGET,
    marginBottom: 8,
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
  },
  tabTrack: {
    flexDirection: "row",
    borderRadius: 16,
    padding: 4,
    gap: 4,
    marginBottom: 6,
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
    flexWrap: "wrap",
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingVertical: 2,
    marginBottom: 4,
  },
  filterPill: {
    flexGrow: 1,
    justifyContent: "center",
    minHeight: MIN_TOUCH_TARGET,
    paddingHorizontal: 10,
    borderRadius: 12,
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
    marginTop: 8,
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
