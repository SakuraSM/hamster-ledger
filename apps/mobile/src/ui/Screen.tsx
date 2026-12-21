import type { ReactNode } from "react";
import {
  ScrollView,
  StyleSheet,
  View,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { Text, useTheme } from "react-native-paper";
import { useSystemFontScale } from "../hooks/useSystemFontScale";
export function Screen({
  children,
  bottomPadding,
  compact = false,
}: {
  children: ReactNode;
  bottomPadding?: number;
  compact?: boolean;
}): React.JSX.Element {
  const fontScale = useSystemFontScale();
  return (
    <KeyboardAvoidingView
      style={styles.fill}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      <ScrollView
        key={fontScale}
        contentContainerStyle={[
          styles.content,
          compact
            ? { paddingHorizontal: 14, paddingTop: 14, gap: 9 }
            : undefined,
          bottomPadding === undefined
            ? undefined
            : { paddingBottom: bottomPadding },
        ]}
        keyboardShouldPersistTaps="handled"
      >
        {children}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
export function Section({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}): React.JSX.Element {
  const theme = useTheme();
  return (
    <View style={[styles.section, { backgroundColor: theme.colors.surface }]}>
      <Text variant="titleLarge" accessibilityRole="header">
        {title}
      </Text>
      {children}
    </View>
  );
}
export function ErrorMessage({
  message,
}: {
  message: string;
}): React.JSX.Element | null {
  const { colors } = useTheme();
  return message ? (
    <Text
      accessibilityRole="alert"
      accessibilityLiveRegion="assertive"
      style={{
        color: colors.onErrorContainer,
        backgroundColor: colors.errorContainer,
        borderRadius: 12,
        padding: 12,
        fontSize: 13,
        lineHeight: 20,
      }}
    >
      {message}
    </Text>
  ) : null;
}
export const styles = StyleSheet.create({
  fill: { flex: 1 },
  content: { padding: 14, paddingBottom: 32, gap: 12 },
  section: { gap: 10, padding: 15, borderRadius: 18 },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    flexWrap: "wrap",
  },
  field: { marginBottom: 12 },
  card: { padding: 16, gap: 10 },
  amount: { fontVariant: ["tabular-nums"] },
});
