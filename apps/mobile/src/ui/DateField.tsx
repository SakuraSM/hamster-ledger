import {
  DATE_PART_WIDTH,
  DATE_KEY_LENGTH,
  MIN_TOUCH_TARGET,
} from "../constants";
import { DateTimePickerAndroid } from "@react-native-community/datetimepicker";
import { Keyboard, Pressable, StyleSheet, View } from "react-native";
import { Text, useTheme } from "react-native-paper";
import { localNow } from "../platform/runtime";
import { AppIcon } from "./Icons";
interface DateFieldProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  withTime?: boolean;
}
const ICON_SIZE = 18;
function formatDate(date: Date): string {
  const pad = (part: number): string =>
    String(part).padStart(DATE_PART_WIDTH, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
}
export function DateField({
  label,
  value,
  onChange,
  withTime = false,
}: DateFieldProps): React.JSX.Element {
  const theme = useTheme();
  function pick(): void {
    Keyboard.dismiss();
    const parsed = new Date((value || localNow()).replace(" ", "T"));
    DateTimePickerAndroid.open({
      value: parsed,
      mode: "date",
      onChange: (event, date) => {
        if (event.type !== "set" || !date) return;
        if (!withTime) {
          onChange(formatDate(date).slice(0, DATE_KEY_LENGTH));
          return;
        }
        DateTimePickerAndroid.open({
          value: date,
          mode: "time",
          is24Hour: true,
          onChange: (timeEvent, time) => {
            if (timeEvent.type === "set" && time) onChange(formatDate(time));
          },
        });
      },
    });
  }
  const display = value || "请选择";
  return (
    <Pressable
      onPress={pick}
      accessibilityRole="button"
      accessibilityLabel={`${label}：${display}`}
      android_ripple={{ color: theme.colors.surfaceVariant }}
      style={[
        styles.row,
        {
          backgroundColor: theme.colors.surface,
          borderColor: theme.colors.outlineVariant,
        },
      ]}
    >
      <View style={styles.leading}>
        <AppIcon
          name="calendar"
          size={ICON_SIZE}
          color={theme.colors.onSurfaceVariant}
        />
        <Text
          variant="bodyMedium"
          style={{ color: theme.colors.onSurfaceVariant }}
        >
          {label}
        </Text>
      </View>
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
    </Pressable>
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
  leading: { flexDirection: "row", alignItems: "center", gap: 8 },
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
