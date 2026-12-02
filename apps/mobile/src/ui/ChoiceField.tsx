import { useState } from "react";
import { FlatList, Keyboard, Pressable, StyleSheet, View } from "react-native";
import { RadioButton, Searchbar, Text, useTheme } from "react-native-paper";
import { MIN_TOUCH_TARGET } from "../constants";
import { FormSheet } from "./FormSheet";
import { AppIcon } from "./Icons";
interface ChoiceOption {
  value: string;
  label: string;
  disabled?: boolean;
}
interface ChoiceFieldProps {
  label: string;
  value: string;
  options: ChoiceOption[];
  onChange: (value: string) => void;
  disabled?: boolean;
  compact?: boolean;
}
const ICON_SIZE = 18;
export function ChoiceField({
  label,
  value,
  options,
  onChange,
  disabled,
  compact = false,
}: ChoiceFieldProps): React.JSX.Element {
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState("");
  const theme = useTheme();
  const current = options.find((option) => option.value === value);
  const display = current?.label ?? "请选择";
  return (
    <>
      <Pressable
        disabled={disabled}
        accessibilityRole="button"
        accessibilityLabel={`${label}：${display}`}
        android_ripple={{ color: theme.colors.surfaceVariant }}
        onPress={() => {
          Keyboard.dismiss();
          setQuery("");
          setIsOpen(true);
        }}
        style={[
          compact ? styles.pill : styles.row,
          {
            backgroundColor: theme.colors.surface,
            borderColor: theme.colors.outlineVariant,
            opacity: disabled ? 0.45 : 1,
          },
        ]}
      >
        {compact ? (
          <View style={styles.pillInner}>
            <Text
              variant="labelLarge"
              numberOfLines={1}
              style={{ color: theme.colors.onSurface, flexShrink: 1 }}
            >
              {display}
            </Text>
            <AppIcon
              name="chevron-down"
              size={ICON_SIZE}
              color={theme.colors.onSurfaceVariant}
            />
          </View>
        ) : (
          <>
            <Text
              variant="bodyMedium"
              style={{ color: theme.colors.onSurfaceVariant }}
            >
              {label}
            </Text>
            <View style={styles.trailing}>
              <Text
                variant="bodyMedium"
                numberOfLines={1}
                style={[styles.value, { color: theme.colors.onSurface }]}
              >
                {display}
              </Text>
              <AppIcon
                name="chevron-right"
                size={ICON_SIZE}
                color={theme.colors.onSurfaceVariant}
              />
            </View>
          </>
        )}
      </Pressable>
      {isOpen ? (
        <FormSheet title={label} onClose={() => setIsOpen(false)}>
          <Searchbar
            icon="magnify"
            clearIcon="close"
            searchAccessibilityLabel="搜索"
            clearAccessibilityLabel="清空搜索"
            placeholder="搜索选项"
            accessibilityLabel="搜索选项"
            value={query}
            onChangeText={setQuery}
          />
          <FlatList
            scrollEnabled={false}
            data={options.filter((option) =>
              option.label.toLowerCase().includes(query.toLowerCase()),
            )}
            keyExtractor={(option) => option.value}
            renderItem={({ item }) => (
              <RadioButton.Item
                label={item.label}
                value={item.value}
                disabled={item.disabled}
                status={item.value === value ? "checked" : "unchecked"}
                onPress={() => {
                  onChange(item.value);
                  setIsOpen(false);
                }}
              />
            )}
          />
        </FormSheet>
      ) : null}
    </>
  );
}
const styles = StyleSheet.create({
  row: {
    minHeight: MIN_TOUCH_TARGET + 4,
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 14,
    paddingVertical: 10,
    marginBottom: 10,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
    overflow: "hidden",
  },
  pill: {
    minHeight: MIN_TOUCH_TARGET,
    borderRadius: 24,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 14,
    justifyContent: "center",
    overflow: "hidden",
  },
  pillInner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  trailing: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "flex-end",
    gap: 6,
    minWidth: 0,
  },
  value: { fontWeight: "600", flexShrink: 1, textAlign: "right" },
});
