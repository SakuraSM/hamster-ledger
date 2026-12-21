import { Fragment, type ReactNode } from "react";
import { Pressable, StyleSheet, View, type PressableProps } from "react-native";
import { BottomNavigation, Text, useTheme } from "react-native-paper";
import { useSystemFontScale } from "../hooks/useSystemFontScale";
import { AppIcon } from "./Icons";
export const NAVIGATION_BAR_HEIGHT = 66;
const NAVIGATION_ICON_SIZE = 22;
const MAX_LABEL_FONT_SCALE = 1.3;
import { NATIVE_SCENE_EASING } from "./motion";
export const APP_ROUTES = [
  {
    key: "overview",
    title: "首页",
    header: "仓鼠记账",
    focusedIcon: "home",
  },
  {
    key: "records",
    title: "账单",
    header: "全部账单",
    focusedIcon: "format-list-bulleted",
  },
  {
    key: "assets",
    title: "资产",
    header: "资产管理",
    focusedIcon: "wallet-outline",
  },
];
export type AppRoute = (typeof APP_ROUTES)[number];
interface AppNavigationProps {
  index: number;
  onAdd: () => void;
  onTools: () => void;
  onIndexChange: (index: number) => void;
  renderScene: (input: { route: AppRoute }) => ReactNode;
  hasReducedMotion: boolean;
  bottomInset: number;
}
interface NavigationItemProps {
  label: string;
  icon: string;
  onPress: PressableProps["onPress"];
  selected?: boolean;
  primary?: boolean;
}
function NavigationItem({
  label,
  icon,
  onPress,
  selected,
  primary,
}: NavigationItemProps) {
  const theme = useTheme();
  const fontScale = useSystemFontScale();
  const color =
    selected || primary ? theme.colors.primary : theme.colors.onSurfaceVariant;
  return (
    <Pressable
      accessibilityRole={selected === undefined ? "button" : "tab"}
      accessibilityState={selected === undefined ? undefined : { selected }}
      accessibilityLabel={label}
      onPress={onPress}
      android_ripple={{ color: theme.colors.surfaceVariant }}
      style={styles.item}
    >
      <View
        style={[
          styles.icon,
          primary && {
            backgroundColor: theme.colors.primary,
            borderRadius: 18,
            width: 48,
            height: 32,
          },
        ]}
      >
        <AppIcon
          name={icon}
          size={primary ? 28 : NAVIGATION_ICON_SIZE}
          weight={selected ? "fill" : primary ? "bold" : "regular"}
          color={primary ? theme.colors.onPrimary : color}
        />
      </View>
      <Text
        key={fontScale}
        variant="labelMedium"
        numberOfLines={1}
        adjustsFontSizeToFit
        maxFontSizeMultiplier={MAX_LABEL_FONT_SCALE}
        style={{
          width: "100%",
          textAlign: "center",
          color,
          fontWeight: selected || primary ? "700" : "500",
        }}
      >
        {label}
      </Text>
    </Pressable>
  );
}
const styles = StyleSheet.create({
  item: {
    flex: 1,
    height: NAVIGATION_BAR_HEIGHT,
    alignItems: "center",
    justifyContent: "center",
    gap: 2,
  },
  icon: { height: 32, alignItems: "center", justifyContent: "center" },
});
export function ToolsNavigation({
  bottomInset,
  onAdd,
  onSelect,
}: {
  bottomInset: number;
  onAdd: () => void;
  onSelect: (index: number) => void;
}) {
  const { colors } = useTheme();
  return (
    <View
      style={{
        flexDirection: "row",
        paddingBottom: bottomInset,
        backgroundColor: colors.surface,
        borderTopWidth: StyleSheet.hairlineWidth,
        borderColor: colors.outlineVariant,
      }}
    >
      {APP_ROUTES.map((route, index) => (
        <Fragment key={route.key}>
          <NavigationItem
            label={route.title}
            icon={route.focusedIcon}
            selected={false}
            onPress={() => onSelect(index)}
          />
          {route.key === "records" && (
            <NavigationItem
              label="记一笔"
              icon="plus"
              primary
              onPress={onAdd}
            />
          )}
        </Fragment>
      ))}
      <NavigationItem
        label="工具"
        icon="tune"
        selected
        onPress={() => onSelect(-1)}
      />
    </View>
  );
}
export function AppNavigation({
  index,
  onAdd,
  onTools,
  onIndexChange,
  renderScene,
  hasReducedMotion,
  bottomInset,
}: AppNavigationProps): React.JSX.Element {
  const theme = useTheme();
  return (
    <BottomNavigation
      navigationState={{ index, routes: APP_ROUTES }}
      onIndexChange={onIndexChange}
      renderScene={renderScene}
      renderTouchable={({ route, onPress, accessibilityState }) => (
        <Fragment key={route.key}>
          <NavigationItem
            label={route.title}
            icon={route.focusedIcon}
            selected={Boolean(accessibilityState?.selected)}
            onPress={onPress}
          />
          {route.key === "records" && (
            <NavigationItem
              label="记一笔"
              icon="plus"
              primary
              onPress={onAdd}
            />
          )}
          {route.key === "assets" && (
            <NavigationItem label="工具" icon="tune" onPress={onTools} />
          )}
        </Fragment>
      )}
      sceneAnimationEnabled={!hasReducedMotion}
      sceneAnimationEasing={NATIVE_SCENE_EASING}
      barStyle={{
        backgroundColor: theme.colors.surface,
        borderTopColor: theme.colors.outlineVariant,
        borderTopWidth: StyleSheet.hairlineWidth,
      }}
      safeAreaInsets={{ left: 0, right: 0, bottom: bottomInset }}
      shifting={false}
      keyboardHidesNavigationBar
    />
  );
}
