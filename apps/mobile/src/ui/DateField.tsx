import { useContext } from "react";
import { GroupedFields } from "./Panel";
import {
  DATE_PART_WIDTH,
  MINUTE_TIMESTAMP_LENGTH,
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
  compact?: boolean;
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
  compact = false,
}: DateFieldProps): React.JSX.Element {
  const theme = useTheme();
  const grouped = useContext(GroupedFields);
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
  const isToday =
    withTime &&
    value.slice(0, DATE_KEY_LENGTH) === localNow().slice(0, DATE_KEY_LENGTH);
  const timeLabel = isToday
    ? "今天 " + value.slice(DATE_KEY_LENGTH + 1, MINUTE_TIMESTAMP_LENGTH)
    : display;
  if (compact)
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label + "：" + display.slice(0, 7)}
        style={{
          flexDirection: "row",
          minHeight: 48,
          alignItems: "center",
          gap: 4,
        }}
        onPress={pick}
      >
        <Text style={{ color: "#fff" }}>
          {display.slice(0, 7).replace("-", " 年 ")} 月
        </Text>
        <AppIcon name="chevron-down" size={16} color="#fff" />
      </Pressable>
    );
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
          ...(grouped
            ? {
                borderRadius: 0,
                borderWidth: 0,
                borderBottomWidth: StyleSheet.hairlineWidth,
                paddingHorizontal: 8,
              }
            : {}),
          borderColor: theme.colors.outlineVariant,
        },
      ]}
    >
      <View style={styles.leading}>
        {withTime && (
          <View
            style={{
              padding: 8,
              borderRadius: 11,
              backgroundColor: theme.dark
                ? theme.colors.surfaceVariant
                : "#fff0e1",
            }}
          >
            <AppIcon
              name="calendar"
              size={ICON_SIZE}
              color={theme.dark ? theme.colors.primary : "#c86122"}
            />
          </View>
        )}
        <Text
          variant="bodyMedium"
          style={{ color: theme.colors.onSurface, fontWeight: "600" }}
        >
          {label}
        </Text>
      </View>
      <View style={styles.trailing}>
        <Text
          variant="bodyMedium"
          numberOfLines={2}
          adjustsFontSizeToFit
          style={[styles.value, { color: theme.colors.onSurface }]}
        >
          {timeLabel}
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
  leading: { flexDirection: "row", alignItems: "center", gap: 8 },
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
