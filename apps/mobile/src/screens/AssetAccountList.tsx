import { MIN_TOUCH_TARGET } from "../constants";
import { accountIcon } from "@hamster-ledger/core";
import { accountGlyphs } from "./account-glyphs";
import { accountTone } from "../ui/category-glyphs";
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { Checkbox, List, Text, TextInput, useTheme } from "react-native-paper";
import {
  accountActiveAt,
  projectAccountBalance,
  formatCurrency,
  type Ledger,
} from "@hamster-ledger/core";

const BADGE_SIZE = 40;
const BADGE_ICON_SIZE = 22;
interface AssetAccountListProps {
  ledger: Ledger;
  through: string;
  changes: Record<string, number | null>;
  isAmountHidden: boolean;
  onSelect: (id: string) => void;
}
export function AssetAccountList({
  ledger,
  through,
  changes,
  isAmountHidden,
  onSelect,
}: AssetAccountListProps): React.JSX.Element {
  const theme = useTheme();
  const [search, setSearch] = useState("");
  const [showArchived, setShowArchived] = useState(false);
  const accounts = ledger.accounts.filter(
    (account) =>
      (showArchived || accountActiveAt(account, through)) &&
      [account.name, account.type, ...account.aliases].some((value) =>
        value.toLowerCase().includes(search.trim().toLowerCase()),
      ),
  );
  return (
    <View style={styles.groups}>
      <TextInput
        style={{
          minHeight: MIN_TOUCH_TARGET,
          backgroundColor: theme.colors.surface,
        }}
        outlineStyle={{ borderRadius: 14 }}
        mode="outlined"
        label="查找账户"
        accessibilityLabel="查找账户"
        value={search}
        onChangeText={setSearch}
      />
      {(["asset", "liability"] as const).map((kind) => {
        const group = accounts.filter((account) => account.kind === kind);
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
              <Text style={{ color: theme.colors.onSurfaceVariant }}>
                {group.length} 个
              </Text>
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
                const description = `${account.type} · ${account.currency ?? "CNY"}${account.isArchived ? " · 已归档" : ""} · ${change == null ? "暂无月初基准" : `本月 ${!isAmountHidden && change >= 0 ? "+" : ""}${amount(change)}`}`;
                return (
                  <List.Item
                    key={account.id}
                    title={accountLabel}
                    titleStyle={styles.strong}
                    titleNumberOfLines={2}
                    description={description}
                    descriptionNumberOfLines={2}
                    descriptionStyle={{ fontSize: 12 }}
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
                        <List.Icon icon="chevron-right" />
                      </View>
                    )}
                  />
                );
              })}
              {!group.length ? (
                <Text style={styles.empty}>
                  {search ? "没有匹配的账户。" : "暂无账户。"}
                </Text>
              ) : null}
            </View>
          </View>
        );
      })}
      <Checkbox.Item
        label="显示已归档账户"
        status={showArchived ? "checked" : "unchecked"}
        onPress={() => setShowArchived(!showArchived)}
      />
    </View>
  );
}
const styles = StyleSheet.create({
  groups: { gap: 6 },
  group: { gap: 4 },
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
    paddingRight: 0,
    paddingVertical: 4,
    minHeight: 60,
  },
  badge: {
    width: BADGE_SIZE,
    height: BADGE_SIZE,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    alignSelf: "center",
  },
  empty: { padding: 16 },
  value: { flexDirection: "row", alignItems: "center", flexShrink: 1 },
  strong: { fontWeight: "700" },
});
