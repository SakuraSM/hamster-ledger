import { AtlasGlass } from "./AtlasGlass";
import { Image, Pressable, StyleSheet, View } from "react-native";
import { Appbar, Text, useTheme } from "react-native-paper";
import tokens from "@hamster-ledger/design-tokens/tokens.json";
import { MIN_TOUCH_TARGET } from "../constants";
import { AppIcon } from "./Icons";
import hamsterLogo from "../../assets/hamster-logo.png";
interface AppHeaderProps {
  title: string;
  bookName?: string;
  canUndo: boolean;
  onUndo: () => void;
  onBooks?: () => void;
  onTools?: () => void;
  onBack?: () => void;
  onAdd?: () => void;
}
const CHEVRON_SIZE = 13;
const ADD_ICON_SIZE = 15;
export function AppHeader({
  title,
  bookName,
  canUndo,
  onUndo,
  onBooks,
  onTools,
  onBack,
  onAdd,
}: AppHeaderProps): React.JSX.Element {
  const theme = useTheme();
  const isWarmLight =
    !theme.dark && theme.colors.primary === tokens.color.primary;
  const pillBg = isWarmLight ? tokens.color.action : theme.colors.primary;
  const pillFg = isWarmLight ? tokens.color.actionText : theme.colors.onPrimary;
  return (
    <AtlasGlass>
      <Appbar.Header mode="small" style={{ backgroundColor: "transparent" }}>
        {onBack ? (
          <Appbar.BackAction
            style={styles.action}
            onPress={onBack}
            accessibilityLabel="返回"
          />
        ) : (
          <Image source={hamsterLogo} style={styles.logo} accessible={false} />
        )}
        <Appbar.Content
          title={
            onBooks && !onBack ? (
              <Pressable
                onPress={onBooks}
                accessibilityRole="button"
                accessibilityLabel={`切换账本：${bookName ?? "当前账本"}`}
                style={styles.title}
              >
                <Text
                  variant="titleLarge"
                  numberOfLines={1}
                  accessibilityRole="header"
                  style={styles.brandTitle}
                >
                  仓鼠记账
                </Text>
                <View style={styles.bookRow}>
                  <Text
                    variant="labelMedium"
                    numberOfLines={1}
                    style={{ color: theme.colors.onSurfaceVariant }}
                  >
                    {bookName}
                  </Text>
                  <AppIcon
                    name="chevron-down"
                    size={CHEVRON_SIZE}
                    color={theme.colors.onSurfaceVariant}
                  />
                </View>
              </Pressable>
            ) : (
              <View style={styles.title}>
                <Text
                  variant="titleLarge"
                  numberOfLines={1}
                  accessibilityRole="header"
                >
                  {title}
                </Text>
                <Text
                  variant="labelMedium"
                  numberOfLines={1}
                  style={{ color: theme.colors.onSurfaceVariant }}
                >
                  {bookName}
                </Text>
              </View>
            )
          }
        />
        {canUndo ? (
          <Appbar.Action
            style={styles.action}
            icon="undo"
            accessibilityLabel="撤销上一次修改"
            onPress={onUndo}
          />
        ) : null}
        {onAdd ? (
          <Pressable
            onPress={onAdd}
            accessibilityRole="button"
            accessibilityLabel="记一笔"
            style={styles.addHit}
          >
            <View style={[styles.addPill, { backgroundColor: pillBg }]}>
              <AppIcon name="plus" size={ADD_ICON_SIZE} color={pillFg} />
              <Text
                variant="labelLarge"
                style={[styles.addText, { color: pillFg }]}
              >
                记一笔
              </Text>
            </View>
          </Pressable>
        ) : null}
        {onTools ? (
          <Appbar.Action
            style={styles.action}
            icon="tune"
            accessibilityLabel="工具与设置"
            onPress={onTools}
          />
        ) : null}
      </Appbar.Header>
    </AtlasGlass>
  );
}
const LOGO_SIZE = 32;
const HEADER_GUTTER = 16;
const BRAND_GAP = 10;
const TITLE_GAP = 1;
const styles = StyleSheet.create({
  logo: {
    width: LOGO_SIZE,
    height: LOGO_SIZE,
    marginLeft: HEADER_GUTTER,
    marginRight: BRAND_GAP,
  },
  title: {
    gap: TITLE_GAP,
    minHeight: MIN_TOUCH_TARGET,
    justifyContent: "center",
  },
  brandTitle: { fontWeight: "700" },
  bookRow: { flexDirection: "row", alignItems: "center", gap: 2 },
  action: { width: MIN_TOUCH_TARGET, height: MIN_TOUCH_TARGET },
  addHit: {
    minHeight: MIN_TOUCH_TARGET,
    justifyContent: "center",
    paddingHorizontal: 4,
  },
  addPill: {
    height: 36,
    paddingHorizontal: 12,
    borderRadius: 999,
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  addText: { fontWeight: "600" },
});
