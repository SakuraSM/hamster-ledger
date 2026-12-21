import { accountTone } from "../ui/category-glyphs";
import { type Ledger } from "@hamster-ledger/core";
import { Pressable, StyleSheet, View } from "react-native";
import { List, Text, useTheme } from "react-native-paper";
import { Screen } from "../ui/Screen";
import { AppIcon } from "../ui/Icons";
export const TOOLS = [
  {
    key: "payment-inbox",
    title: "支付消息记账",
    description: "支付宝、微信通知与本机待确认收件箱",
    icon: "message-text-outline",
  },
  {
    key: "ai",
    title: "AI 记账与凭证",
    description: "文本、多图、拍照与待确认草稿",
    icon: "text-box-search-outline",
  },
  {
    key: "planning",
    title: "订阅、借贷与储蓄目标",
    description: "固定开支、部分还款和目标进度",
    icon: "target",
  },
  {
    key: "notifications",
    title: "通知中心",
    description: "预算、订阅、借贷与还款提醒",
    icon: "bell-outline",
  },
  {
    key: "network",
    title: "家庭与联网账本",
    description: "共享、邀请与操作历史",
    icon: "account-group",
  },
  {
    key: "account",
    title: "账号与登录",
    description: "登录、密码与设备管理",
    icon: "account-outline",
  },
  {
    key: "sync",
    title: "云端同步",
    description: "前台自动同步、预览与冲突保留",
    icon: "upload",
  },
  {
    key: "books",
    title: "账本管理",
    description: "切换、创建与归档账本",
    icon: "book-outline",
  },
  {
    key: "import",
    title: "导入账单",
    description: "CSV / Excel 文件与字段核对",
    icon: "file-upload-outline",
  },
  {
    key: "review",
    title: "重复核对",
    description: "确认跨平台交易是否为同一笔",
    icon: "content-duplicate",
  },
  {
    key: "calendar",
    title: "账单日历",
    description: "按天查看和补记收支",
    icon: "calendar",
  },
  {
    key: "budgets",
    title: "预算管理",
    description: "总预算与分类预算",
    icon: "atlas-budget",
  },
  {
    key: "recurring",
    title: "周期记账",
    description: "房租、工资与固定开支",
    icon: "clock-outline",
  },
  {
    key: "categories",
    title: "分类管理",
    description: "重命名、排序与归档",
    icon: "format-list-bulleted",
  },
  {
    key: "backup",
    title: "备份与导出",
    description: "完整备份、恢复与 Excel 分享",
    icon: "share-variant",
  },
  {
    key: "preferences",
    title: "记账偏好",
    description: "账期、主题与系统提醒",
    icon: "cog",
  },
] as const;
export type ToolPage = (typeof TOOLS)[number]["key"];
const SHORTCUT_ICON_SIZE = 24;
const TOOL_ICON_SIZE = 22;
const GROUPS = [
  {
    title: "记录与核对",
    keys: ["import", "ai", "payment-inbox", "review"],
  },
  {
    title: "预算与计划",
    keys: ["recurring", "planning", "notifications"],
  },
  { title: "账本与数据", keys: ["books", "network", "sync", "backup"] },
  { title: "账号与偏好", keys: ["account", "categories", "preferences"] },
] as const;
export function ToolsScreen({
  onSelect,
  ledger,
  bookName,
  storageDescription,
  onAssets,
  onOverview,
  onReports,
}: {
  onSelect: (page: ToolPage) => void;
  ledger: Ledger;
  bookName?: string;
  storageDescription: string;
  onAssets: () => void;
  onOverview: () => void;
  onReports: () => void;
}): React.JSX.Element {
  const theme = useTheme();
  const tones = (index: number) =>
    accountTone(
      (["bank", "invest", "wallet", "savings", "card"] as const)[index % 5],
      theme.dark,
    );
  const shortcuts = [
    { title: "收支总览", icon: "home-outline", onPress: onOverview },
    { title: "收支报表", icon: "chart-pie", onPress: onReports },
    {
      title: "账单日历",
      icon: "calendar",
      onPress: () => onSelect("calendar"),
    },
    {
      title: "预算管理",
      icon: "atlas-budget",
      onPress: () => onSelect("budgets"),
    },
  ];
  return (
    <Screen>
      <Pressable
        accessibilityRole="button"
        onPress={() => onSelect("sync")}
        style={[styles.status, { backgroundColor: theme.colors.surface }]}
      >
        <View
          style={{ padding: 8, backgroundColor: tones(2).bg, borderRadius: 12 }}
        >
          <AppIcon name="shield-check-outline" size={20} color={tones(2).fg} />
        </View>
        <View style={{ flex: 1 }}>
          {bookName && <Text variant="titleMedium">{bookName}</Text>}
          <Text
            variant="bodySmall"
            style={{ color: theme.colors.onSurfaceVariant }}
          >
            {storageDescription}
          </Text>
        </View>
        <Text variant="labelLarge" style={{ color: theme.colors.primary }}>
          同步
        </Text>
        <AppIcon name="chevron-right" size={15} color={theme.colors.primary} />
      </Pressable>
      <View
        style={[styles.shortcuts, { backgroundColor: theme.colors.surface }]}
      >
        {shortcuts.map((item, i) => (
          <Pressable
            key={item.title}
            accessibilityRole="button"
            accessibilityLabel={item.title}
            onPress={item.onPress}
            android_ripple={{ color: theme.colors.surfaceVariant }}
            style={[
              styles.shortcut,
              {
                backgroundColor: theme.colors.surface,
                borderColor: theme.colors.outlineVariant,
              },
            ]}
          >
            <View
              style={[
                styles.shortcutIcon,
                { backgroundColor: tones([1, 2, 0, 4][i]).bg },
              ]}
            >
              <AppIcon
                name={item.icon}
                size={SHORTCUT_ICON_SIZE}
                color={tones([1, 2, 0, 4][i]).fg}
              />
            </View>
            <Text variant="labelMedium" numberOfLines={1}>
              {item.title}
            </Text>
          </Pressable>
        ))}
      </View>
      {!ledger.accounts.length && (
        <List.Item
          title="建立首个账户与余额基准"
          description="设置余额后，资产和净资产会随账单自动更新"
          onPress={onAssets}
          style={[
            styles.group,
            {
              backgroundColor: theme.colors.surface,
              borderColor: theme.colors.outlineVariant,
            },
          ]}
          left={(props) => <List.Icon {...props} icon="wallet-outline" />}
          right={(props) => <List.Icon {...props} icon="chevron-right" />}
        />
      )}
      {GROUPS.map((group) => (
        <View key={group.title} style={styles.section}>
          <Text
            variant="titleMedium"
            accessibilityRole="header"
            style={[styles.groupTitle, { color: theme.colors.onSurface }]}
          >
            {group.title}
          </Text>
          <View
            style={[
              styles.group,
              {
                backgroundColor: theme.colors.surface,
                borderColor: theme.colors.outlineVariant,
              },
            ]}
          >
            {group.keys
              .map((key) => TOOLS.find((item) => item.key === key)!)
              .map((tool, index) => (
                <List.Item
                  key={tool.key}
                  title={tool.title}
                  titleStyle={{ fontWeight: "600", fontSize: 15 }}
                  description={
                    group.title === "记录与核对" ? tool.description : undefined
                  }
                  descriptionStyle={{ fontSize: 12, lineHeight: 18 }}
                  descriptionNumberOfLines={1}
                  onPress={() => onSelect(tool.key)}
                  style={[
                    styles.item,
                    index > 0 && {
                      borderTopWidth: StyleSheet.hairlineWidth,
                      borderTopColor: theme.colors.outlineVariant,
                    },
                  ]}
                  left={() => (
                    <View
                      style={[
                        styles.toolIcon,
                        { backgroundColor: tones(index).bg },
                      ]}
                    >
                      <AppIcon
                        name={tool.icon}
                        size={TOOL_ICON_SIZE}
                        color={tones(index).fg}
                      />
                    </View>
                  )}
                  right={(props) => (
                    <List.Icon {...props} icon="chevron-right" />
                  )}
                />
              ))}
          </View>
        </View>
      ))}
    </Screen>
  );
}
const styles = StyleSheet.create({
  status: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 14,
  },
  shortcuts: { flexDirection: "row", borderRadius: 18, overflow: "hidden" },
  shortcut: {
    flex: 1,
    minWidth: 0,
    alignItems: "center",
    gap: 8,
    paddingVertical: 12,
    paddingHorizontal: 4,

    overflow: "hidden",
  },
  shortcutIcon: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  section: { gap: 6 },
  groupTitle: { marginTop: 1, marginLeft: 4 },
  group: {
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: "hidden",
  },
  item: { minHeight: 56, paddingVertical: 2 },
  toolIcon: {
    width: 34,
    height: 34,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    alignSelf: "center",
    marginLeft: 12,
  },
});
