import type { ComponentProps } from "react";
import { View } from "react-native";
import { Text, TextInput, useTheme } from "react-native-paper";

type FieldProps = Omit<ComponentProps<typeof TextInput>, "label" | "ref"> & {
  label: string;
};
export function LabeledField({
  label,
  accessibilityLabel,
  style,
  ...props
}: FieldProps) {
  const { colors } = useTheme();
  return (
    <View style={{ gap: 6 }}>
      <Text
        variant="bodySmall"
        style={{ color: props.error ? colors.error : colors.onSurfaceVariant }}
      >
        {label}
      </Text>
      <TextInput
        dense
        mode="outlined"
        outlineStyle={{ borderRadius: 12 }}
        outlineColor={colors.outlineVariant}
        {...props}
        accessibilityLabel={accessibilityLabel ?? label}
        style={[
          {
            minHeight: 48,
            fontSize: 15,
            backgroundColor: props.error
              ? colors.errorContainer
              : colors.background,
          },
          style,
        ]}
      />
    </View>
  );
}
