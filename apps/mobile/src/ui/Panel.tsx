import { createContext, type ReactNode } from "react";
import { View, Pressable, type StyleProp, type ViewStyle } from "react-native";
import { Text, useTheme } from "react-native-paper";
import { MIN_TOUCH_TARGET } from "../constants";

export const GroupedFields = createContext(false);
export function Panel({
  title,
  children,
  style,
}: {
  title?: string;
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  const { colors } = useTheme();
  return (
    <View
      style={[
        {
          backgroundColor: colors.surface,
          borderRadius: 18,
          padding: 15,
          gap: 10,
        },
        style,
      ]}
    >
      {title && (
        <Text accessibilityRole="header" variant="titleMedium">
          {title}
        </Text>
      )}
      <GroupedFields.Provider value>{children}</GroupedFields.Provider>
    </View>
  );
}

export function Segments<T extends string>({
  value,
  items,
  onChange,
  disabled = false,
  label,
}: {
  value: T;
  items: readonly { value: T; label: string }[];
  onChange: (next: T) => void;
  disabled?: boolean;
  label: string;
}) {
  const { colors } = useTheme();
  return (
    <View
      accessibilityRole="tablist"
      accessibilityLabel={label}
      style={{
        flexDirection: "row",
        gap: 4,
        padding: 4,
        backgroundColor: colors.surfaceVariant,
        borderRadius: 14,
      }}
    >
      {items.map((item) => {
        const active = item.value === value;
        return (
          <Pressable
            key={item.value}
            accessibilityRole="tab"
            accessibilityState={{ selected: active, disabled }}
            disabled={disabled}
            onPress={() => onChange(item.value)}
            hitSlop={{ top: 4, bottom: 4 }}
            style={{
              flex: 1,
              minHeight: MIN_TOUCH_TARGET - 8,
              borderRadius: 11,
              alignItems: "center",
              justifyContent: "center",
              backgroundColor: active ? colors.surface : "transparent",
              elevation: active ? 1 : 0,
            }}
          >
            <Text
              variant="labelLarge"
              style={{
                textAlign: "center",
                fontWeight: active ? "700" : "500",
                color: active ? colors.primary : colors.onSurfaceVariant,
              }}
            >
              {item.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
