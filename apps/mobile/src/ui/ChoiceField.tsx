import { useContext, useState } from "react";
import { GroupedFields } from "./Panel";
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
  onDark?: boolean;
  icon?: string;
}
const ICON_SIZE = 18;
export function ChoiceField({
  label,
  value,
  options,
  onChange,
  disabled,
  compact = false,
  onDark = false,
  icon,
}: ChoiceFieldProps): React.JSX.Element {
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState("");
  const theme = useTheme();
  const grouped = useContext(GroupedFields);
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
            backgroundColor: onDark ? "transparent" : theme.colors.surface,
            ...(grouped
              ? {
                  borderRadius: 0,
                  borderWidth: 0,
                  borderBottomWidth: StyleSheet.hairlineWidth,
                  paddingHorizontal: 8,
                }
              : {}),
            borderColor: onDark ? "transparent" : theme.colors.outlineVariant,
            ...(onDark ? { paddingHorizontal: 0 } : {}),
            opacity: disabled ? 0.45 : 1,
          },
        ]}
      >
        {compact ? (
          <View style={styles.pillInner}>
            <Text
              variant="labelLarge"
              numberOfLines={1}
              style={{
                color: onDark ? "#ffffff" : theme.colors.onSurface,
                flexShrink: 1,
              }}
            >
              {display}
            </Text>
            <AppIcon
              name="chevron-down"
              size={ICON_SIZE}
              color={onDark ? "#ffffff" : theme.colors.onSurfaceVariant}
            />
          </View>
        ) : (
          <>
            {icon && (
              <View
                style={{
                  padding: 8,
                  borderRadius: 11,
                  backgroundColor: theme.dark
                    ? theme.colors.surfaceVariant
                    : "#e8f1fb",
                }}
              >
                <AppIcon
                  name={icon}
                  size={18}
                  color={theme.dark ? theme.colors.primary : "#3b6fa6"}
                />
              </View>
            )}
            <Text
              variant="bodyMedium"
              style={{ color: theme.colors.onSurface, fontWeight: "600" }}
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
        <FormSheet bottomSheet title={label} onClose={() => setIsOpen(false)}>
          {(!compact || options.length > 6) && (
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
          )}
          <FlatList
            ListEmptyComponent={
              <Text
                style={{
                  textAlign: "center",
                  color: theme.colors.onSurfaceVariant,
                  padding: 16,
                }}
              >
                没有匹配项，请更换关键词
              </Text>
            }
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
    minHeight: MIN_TOUCH_TARGET,
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 14,
    paddingVertical: 10,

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
  value: { fontWeight: "400", flexShrink: 1, textAlign: "right" },
});
