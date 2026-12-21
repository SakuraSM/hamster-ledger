import { AtlasGlass } from "./AtlasGlass";
import { Image, Pressable, StyleSheet, View } from "react-native";
import { Appbar, Text, useTheme } from "react-native-paper";
import { MIN_TOUCH_TARGET } from "../constants";
import { AppIcon } from "./Icons";
import hamsterLogo from "../../assets/hamster-logo.png";
interface AppHeaderProps {
  title: string;
  bookName?: string;
  canUndo: boolean;
  onUndo: () => void;
  onBooks?: () => void;
  onBack?: () => void;
}
const CHEVRON_SIZE = 13;
export function AppHeader({
  title,
  bookName,
  canUndo,
  onUndo,
  onBooks,
  onBack,
}: AppHeaderProps): React.JSX.Element {
  const theme = useTheme();
  return (
    <AtlasGlass>
      <Appbar.Header
        mode="small"
        style={{ backgroundColor: "transparent", height: 56 }}
      >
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
          title={title}
          titleStyle={
            onBack
              ? { textAlign: "center", fontWeight: "700", fontSize: 18 }
              : styles.brandTitle
          }
        />
        {onBack && !canUndo && <View style={{ width: 56 }} />}
        {canUndo ? (
          <Appbar.Action
            style={styles.action}
            icon="undo"
            accessibilityLabel="撤销上一次修改"
            onPress={onUndo}
          />
        ) : null}
        {onBooks && !onBack && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`切换账本：${bookName ?? "当前账本"}`}
            style={styles.bookHit}
            onPress={onBooks}
          >
            <View
              style={[
                styles.bookRow,
                { backgroundColor: theme.colors.surfaceVariant },
              ]}
            >
              <AppIcon
                name="book-outline"
                size={17}
                color={theme.colors.primary}
              />
              <Text
                numberOfLines={1}
                style={{ flexShrink: 1, color: theme.colors.onSurface }}
                variant="labelLarge"
              >
                {bookName ?? "当前账本"}
              </Text>
              <AppIcon
                name="chevron-down"
                size={CHEVRON_SIZE}
                color={theme.colors.onSurfaceVariant}
              />
            </View>
          </Pressable>
        )}
      </Appbar.Header>
    </AtlasGlass>
  );
}
const LOGO_SIZE = 32;
const HEADER_GUTTER = 16;
const BRAND_GAP = 8;
const styles = StyleSheet.create({
  logo: {
    width: LOGO_SIZE,
    height: LOGO_SIZE,
    marginLeft: HEADER_GUTTER,
    marginRight: BRAND_GAP,
  },
  brandTitle: { fontWeight: "700", fontSize: 21 },
  bookHit: {
    maxWidth: "41%",
    minHeight: MIN_TOUCH_TARGET,
    justifyContent: "center",
    marginRight: 12,
  },
  bookRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 20,
  },
  action: { width: MIN_TOUCH_TARGET, height: MIN_TOUCH_TARGET },
});
