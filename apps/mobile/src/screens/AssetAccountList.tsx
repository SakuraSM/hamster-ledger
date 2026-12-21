import { FormSheet } from "../ui/FormSheet";
import { MIN_TOUCH_TARGET } from "../constants";
import { accountIcon } from "@hamster-ledger/core";
import { accountGlyphs } from "./account-glyphs";
import { accountTone } from "../ui/category-glyphs";
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import {
  Button,
  Checkbox,
  List,
  Text,
  TextInput,
  useTheme,
} from "react-native-paper";
import {
  accountActiveAt,
  projectAccountBalance,
  formatCurrency,
  type Ledger,
  type AssetAccount,
} from "@hamster-ledger/core";

const BADGE_SIZE = 34;
const BADGE_ICON_SIZE = 20;
interface AssetAccountListProps {
  ledger: Ledger;
  through: string;
  changes: Record<string, number | null>;
  isAmountHidden: boolean;
  onSelect: (id: string) => void;
  onAdd?: () => void;
  onRepay?: (item: AssetAccount) => void;
  onTransfer?: () => void;
}
export function AssetAccountList({
  ledger,
  through,
  changes,
  isAmountHidden,
  onSelect,
  onAdd,
  onRepay,
  onTransfer,
}: AssetAccountListProps): React.JSX.Element {
  const theme = useTheme();
  const [choosingDebt, setChoosingDebt] = useState(false);
  const [search, setSearch] = useState("");
  const [showArchived, setShowArchived] = useState(false);
  const accounts = ledger.accounts.filter(
    (account) =>
      (showArchived || accountActiveAt(account, through)) &&
      [account.name, account.type, ...account.aliases].some((value) =>
        value.toLowerCase().includes(search.trim().toLowerCase()),
      ),
  );
  const debts = accounts.filter(
    (item) => item.kind === "liability" && !item.isArchived,
  );
  return (
    <View style={styles.groups}>
      {choosingDebt && (
        <FormSheet
          bottomSheet
          title="选择还款账户"
          onClose={() => setChoosingDebt(false)}
        >
          {debts.map((item, i) => (
            <List.Item
              key={item.id}
              title={isAmountHidden ? "负债账户 " + (i + 1) : item.name}
              description={item.type}
              onPress={() => {
                setChoosingDebt(false);
                onRepay?.(item);
              }}
            />
          ))}
        </FormSheet>
      )}
      <View style={styles.toolbar}>
        <TextInput
          style={{
            flex: 1,
            minHeight: MIN_TOUCH_TARGET,
            backgroundColor: theme.colors.surface,
          }}
          outlineStyle={{ borderRadius: 14 }}
          mode="outlined"
          dense
          outlineColor={theme.colors.outlineVariant}
          placeholder="搜索账户"
          left={<TextInput.Icon icon="magnify" size={18} />}
          accessibilityLabel="查找账户"
          value={search}
          onChangeText={setSearch}
        />
        {onTransfer && ledger.accounts.length > 0 && (
          <Button
            compact
            icon="swap-horizontal"
            mode="contained-tonal"
            style={{ borderRadius: 12 }}
            accessibilityLabel="账户间转账"
            contentStyle={{ minHeight: MIN_TOUCH_TARGET }}
            onPress={onTransfer}
          >
            转账
          </Button>
        )}
      </View>
      {(["asset", "liability"] as const).map((kind) => {
        const group = accounts.filter((account) => account.kind === kind);
        if (search.trim() && !group.length) return null;
        return (
          <View key={kind} style={styles.group}>
            <View style={styles.groupHeader}>
              <Text
                variant="titleMedium"
                accessibilityRole="header"
                style={styles.strong}
              >
                {kind === "asset" ? "资产账户" : "负债账户"}
              </Text>
              <Text
                variant="bodySmall"
                style={{ flex: 1, color: theme.colors.onSurfaceVariant }}
              >
                {group.length} 个
              </Text>
              {kind === "asset" && onAdd && (
                <Button
                  compact
                  contentStyle={{ minHeight: MIN_TOUCH_TARGET }}
                  onPress={onAdd}
                >
                  添加账户
                </Button>
              )}
              {kind === "liability" && debts.length > 0 && onRepay && (
                <Button
                  compact
                  contentStyle={{ minHeight: MIN_TOUCH_TARGET }}
                  onPress={() =>
                    debts.length === 1
                      ? onRepay(debts[0])
                      : setChoosingDebt(true)
                  }
                >
                  还款
                </Button>
              )}
            </View>
            <View
              style={[
                styles.card,
                {
                  backgroundColor: theme.colors.surface,
                  borderColor: theme.colors.outlineVariant,
                },
              ]}
            >
              {group.map((account, index) => {
                const accountLabel = isAmountHidden
                  ? `${kind === "asset" ? "资产账户" : "负债账户"} ${index + 1}`
                  : account.name;
                const projection = projectAccountBalance({
                  ledger,
                  account,
                  through,
                });
                const change = changes[account.id];
                const amount = (minor: number): string =>
                  isAmountHidden
                    ? "••••"
                    : formatCurrency({
                        minor,
                        currency: account.currency ?? "CNY",
                      });
                const value = projection.baseline
                  ? isAmountHidden
                    ? "••••"
                    : account.kind === "liability" && projection.balance < 0
                      ? `预存 ${amount(Math.abs(projection.balance))}`
                      : amount(projection.balance)
                  : "尚无余额基准";
                const subtitle = `${account.type}${account.currency && account.currency !== "CNY" ? " · " + account.currency : ""}${account.isArchived ? " · 已归档" : ""}`;
                const description = `${subtitle} · ${change == null ? "暂无月初基准" : `本月 ${!isAmountHidden && change >= 0 ? "+" : ""}${amount(change)}`}`;
                return (
                  <List.Item
                    key={account.id}
                    title={accountLabel}
                    titleStyle={styles.strong}
                    titleNumberOfLines={2}
                    description={subtitle}
                    descriptionNumberOfLines={2}
                    descriptionStyle={{
                      fontSize: 12,
                      lineHeight: 16,
                      color: theme.colors.onSurfaceVariant,
                    }}
                    onPress={() => onSelect(account.id)}
                    accessibilityLabel={`${accountLabel}，${description.replace("\n", "，")}，${value}`}
                    style={[
                      styles.item,
                      index > 0 && {
                        borderTopWidth: StyleSheet.hairlineWidth,
                        borderColor: theme.colors.outlineVariant,
                      },
                    ]}
                    left={() => {
                      const iconKey = accountIcon(account);
                      const Glyph = accountGlyphs[iconKey];
                      const badgeTone = accountTone(iconKey, theme.dark);
                      return (
                        <View
                          style={[
                            styles.badge,
                            {
                              backgroundColor: badgeTone.bg,
                            },
                          ]}
                        >
                          <Glyph
                            size={BADGE_ICON_SIZE}
                            color={badgeTone.fg}
                            weight="duotone"
                          />
                        </View>
                      );
                    }}
                    right={() => (
                      <View style={styles.value}>
                        <Text variant="titleMedium" style={styles.strong}>
                          {value}
                        </Text>
                        <List.Icon
                          icon="chevron-right"
                          color={theme.colors.onSurfaceVariant}
                          style={{ width: 18, margin: 0 }}
                        />
                      </View>
                    )}
                  />
                );
              })}
              {!group.length ? (
                <Text style={styles.empty}>暂无账户。</Text>
              ) : null}
            </View>
          </View>
        );
      })}
      {search.trim() && !accounts.length ? (
        <View style={styles.toolbar}>
          <Text style={{ flex: 1 }}>没有匹配的账户。</Text>
          <Button
            onPress={() => setSearch("")}
            contentStyle={{ minHeight: MIN_TOUCH_TARGET }}
          >
            清空搜索
          </Button>
        </View>
      ) : null}
      <Checkbox.Item
        label="显示已归档账户"
        status={showArchived ? "checked" : "unchecked"}
        onPress={() => setShowArchived(!showArchived)}
      />
    </View>
  );
}
const styles = StyleSheet.create({
  toolbar: { flexDirection: "row", alignItems: "center", gap: 10 },
  groups: { gap: 0 },
  group: { gap: 0 },
  groupHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 8,
  },
  card: {
    borderRadius: 18,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: "hidden",
  },
  item: {
    paddingLeft: 12,
    paddingRight: 10,
    paddingVertical: 0,
    minHeight: 49,
  },
  badge: {
    width: BADGE_SIZE,
    height: BADGE_SIZE,
    borderRadius: 11,
    alignItems: "center",
    justifyContent: "center",
    alignSelf: "center",
  },
  empty: { padding: 16 },
  value: { flexDirection: "row", alignItems: "center", flexShrink: 1 },
  strong: {
    fontSize: 15,
    lineHeight: 20,
    fontWeight: "700",
    fontVariant: ["tabular-nums"],
  },
});
