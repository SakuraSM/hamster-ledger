import { memo } from "react";
import { StyleSheet, View } from "react-native";
import { List, Text, useTheme } from "react-native-paper";
import {
  DATE_KEY_LENGTH,
  MINUTE_TIMESTAMP_LENGTH,
  MIN_TOUCH_TARGET,
} from "../constants";
import { signedMoney, type BillRecord } from "@hamster-ledger/core";
import { AmountText } from "../ui/AmountText";
import { recordAmountTone } from "../ui/amount-tones";
import { AppIcon } from "../ui/Icons";
import { categoryStyle, recordGlyph } from "../ui/category-glyphs";
interface RecordRowProps {
  record: BillRecord;
  isAmountHidden?: boolean;
  /** Lists grouped by day only need the time; standalone lists keep the date. */
  isTimeOnly?: boolean;
  onPress: (record: BillRecord) => void;
}
const STATUS_LABEL = {
  confirmed: "已入账",
  pending: "待确认",
  duplicate: "重复",
};
const TIME_START = 11;
const MONTH_START = 5;
const BADGE_SIZE = 38;
const BADGE_ICON_SIZE = 22;
export const RecordRow = memo(function RecordRow({
  record,
  isAmountHidden = false,
  isTimeOnly = false,
  onPress,
}: RecordRowProps): React.JSX.Element {
  const theme = useTheme();
  const tone = recordAmountTone(record);
  const statusLabel = record.isDeleted ? "回收站" : STATUS_LABEL[record.status];
  const isSettled = !record.isDeleted && record.status === "confirmed";
  const badgeTone = categoryStyle(record.category, record.kind, theme.dark);
  const isPendingStatus = !record.isDeleted && record.status === "pending";
  const statusColors = isPendingStatus
    ? theme.dark
      ? { bg: "#44371F", fg: "#EAC16F", border: "rgba(234,193,111,0.32)" }
      : { bg: "#FFF4DD", fg: "#A86614", border: "#F0D49B" }
    : {
        bg: theme.colors.surfaceVariant,
        fg: theme.colors.onSurfaceVariant,
        border: theme.colors.outlineVariant,
      };
  const when = isTimeOnly
    ? record.date.slice(TIME_START, MINUTE_TIMESTAMP_LENGTH)
    : `${record.date.slice(MONTH_START, DATE_KEY_LENGTH)} ${record.date.slice(TIME_START, MINUTE_TIMESTAMP_LENGTH)}`;
  const facts = isAmountHidden
    ? [when]
    : [when, record.category].filter(Boolean);
  return (
    <List.Item
      title={isAmountHidden ? "账单" : record.merchant}
      titleNumberOfLines={1}
      titleStyle={styles.title}
      description={facts.join(" · ")}
      descriptionNumberOfLines={1}
      descriptionStyle={{
        fontSize: 12,
        lineHeight: 17,
        color: theme.colors.onSurfaceVariant,
      }}
      onPress={() => onPress(record)}
      accessibilityLabel={
        isAmountHidden
          ? `账单，${record.date.slice(0, MINUTE_TIMESTAMP_LENGTH)}，${record.kind}，金额已隐藏，${statusLabel}`
          : `${record.merchant}，${record.kind}，${signedMoney(record)}，${statusLabel}`
      }
      style={styles.row}
      left={() => (
        <View
          style={[
            styles.badge,
            {
              backgroundColor: isSettled
                ? badgeTone.bg
                : theme.colors.surfaceVariant,
            },
          ]}
        >
          <AppIcon
            name={recordGlyph(record)}
            size={BADGE_ICON_SIZE}
            color={isSettled ? badgeTone.fg : theme.colors.onSurfaceVariant}
          />
        </View>
      )}
      right={() => (
        <View style={styles.trailing}>
          <AmountText
            amount={record.amount}
            tone={tone}
            variant="titleMedium"
            isMuted={isAmountHidden}
          >
            {isAmountHidden ? "••••" : signedMoney(record)}
          </AmountText>
          {isSettled ? null : (
            <Text
              variant="labelSmall"
              style={[
                styles.status,
                {
                  backgroundColor: statusColors.bg,
                  color: statusColors.fg,
                  borderColor: statusColors.border,
                },
              ]}
            >
              {statusLabel}
            </Text>
          )}
        </View>
      )}
    />
  );
});
const styles = StyleSheet.create({
  row: {
    minHeight: MIN_TOUCH_TARGET + 9,
    paddingVertical: 2,
    paddingHorizontal: 6,
  },
  title: { fontWeight: "600", fontSize: 15 },
  badge: {
    width: BADGE_SIZE,
    height: BADGE_SIZE,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    alignSelf: "center",
    marginLeft: 8,
  },
  trailing: { alignItems: "flex-end", justifyContent: "center", gap: 4 },
  status: {
    paddingHorizontal: 7,
    paddingVertical: 1,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 999,
    overflow: "hidden",
    fontWeight: "600",
  },
});
