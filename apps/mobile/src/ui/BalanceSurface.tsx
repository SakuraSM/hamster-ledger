import type { ReactNode } from "react";
import { StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import { Text, useTheme } from "react-native-paper";
import { heroCardColors } from "./category-glyphs";

export function BalanceSurface({
  children,
  style,
}: {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  const colors = heroCardColors(useTheme());
  return (
    <View
      style={[
        styles.surface,
        {
          backgroundColor: colors.bg,
          experimental_backgroundImage:
            "linear-gradient(118deg, " +
            colors.bg +
            " 18%, " +
            colors.end +
            " 100%)",
        },
        style,
      ]}
    >
      <View
        pointerEvents="none"
        accessible={false}
        style={[styles.halo, { borderColor: colors.accent }]}
      />
      <View
        pointerEvents="none"
        accessible={false}
        style={[styles.halo, styles.inner, { borderColor: colors.accent }]}
      />
      {children}
    </View>
  );
}
export function MoneyHeadline({
  value,
  color,
}: {
  value: string;
  color: string;
}) {
  const parts = /^(¥)(-?[0-9,]+)(\.\d{2})$/.exec(value);
  return (
    <Text
      accessibilityLabel={value}
      numberOfLines={1}
      adjustsFontSizeToFit
      style={{
        color,
        fontWeight: "800",
        fontSize: 35,
        letterSpacing: -0.9,
        fontVariant: ["tabular-nums"],
        lineHeight: 44,
      }}
    >
      {parts ? (
        <>
          <Text style={{ color, fontSize: 22, fontWeight: "600" }}>
            {parts[1]}
          </Text>
          {parts[2]}
          <Text style={{ color, fontWeight: "700", fontSize: 25 }}>
            {parts[3]}
          </Text>
        </>
      ) : (
        value
      )}
    </Text>
  );
}
const styles = StyleSheet.create({
  surface: {
    borderRadius: 21,
    overflow: "hidden",
    paddingHorizontal: 18,
    paddingBottom: 16,
  },
  halo: {
    position: "absolute",
    width: 286,
    height: 286,
    borderRadius: 143,
    borderWidth: 30,
    opacity: 0.08,
    top: -154,
    right: -96,
  },
  inner: {
    width: 188,
    height: 188,
    borderRadius: 94,
    top: -105,
    right: -47,
    borderWidth: 1.5,
    opacity: 0.32,
  },
});
