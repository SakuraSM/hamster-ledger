import { useState } from "react";
import { View } from "react-native";
import { Button, Text, useTheme } from "react-native-paper";
import { money, parseMinor, addMinor } from "@hamster-ledger/core";
import { FormSheet } from "../ui/FormSheet";
export function EntryKeypad({
  initial,
  category,
  onApply,
  onClose,
}: {
  initial: string;
  category: string;
  onApply: (v: string) => void;
  onClose: () => void;
}) {
  const { colors } = useTheme();
  const [digits, setDigits] = useState(initial),
    [operation, setOperation] = useState<{
      left: number;
      subtract: boolean;
    } | null>(null),
    [error, setError] = useState("");
  function press(key: string) {
    setError("");
    if (key === "删除") {
      setDigits(digits.slice(0, -1));
      return;
    }
    if (key === "完成" || key === "＋" || key === "−") {
      try {
        const right = parseMinor({
            currency: "CNY",
            value: digits.replace(/\.$/, "") || "0",
          }),
          result = operation
            ? addMinor(operation.left, operation.subtract ? -right : right)
            : right;
        if (key === "完成") {
          if (result <= 0 || !digits) throw new Error("请填写大于零的金额。");
          onApply(money(result).replaceAll(",", ""));
          return;
        }
        setOperation({ left: result, subtract: key === "−" });
        setDigits("");
        return;
      } catch (cause) {
        setError(cause instanceof Error ? cause.message : "金额无效");
        return;
      }
    }
    const next =
      key === "." && !digits
        ? "0."
        : digits === "0" && key !== "."
          ? key
          : digits + key;
    if (/^\d{1,12}(\.\d{0,2})?$/.test(next)) setDigits(next);
    else
      setError(
        next.split(".")[0].length > 12
          ? "金额整数部分最多 12 位。"
          : "最多保留两位小数。",
      );
  }
  const display = digits
    ? digits.includes(".")
      ? digits
      : digits + ".00"
    : "0.00";
  return (
    <FormSheet
      bottomSheet
      closeLabel="关闭数字键盘"
      title={category + " · 金额"}
      onClose={onClose}
    >
      {!operation && (
        <Text variant="bodySmall" style={{ color: colors.onSurfaceVariant }}>
          人民币 CNY
        </Text>
      )}
      {operation && (
        <Text>
          {money(operation.left)} {operation.subtract ? "−" : "＋"}
        </Text>
      )}
      <Text
        variant="displaySmall"
        numberOfLines={1}
        adjustsFontSizeToFit
        style={{
          textAlign: "right",
          fontWeight: "700",
          fontVariant: ["tabular-nums"],
        }}
        accessibilityLiveRegion="polite"
      >
        ¥ {display}
      </Text>
      {error && (
        <Text
          accessibilityRole="alert"
          accessibilityLiveRegion="assertive"
          style={{
            color: colors.onErrorContainer,
            backgroundColor: colors.errorContainer,
            borderRadius: 12,
            padding: 12,
          }}
        >
          {error}
        </Text>
      )}
      <View style={{ gap: 8 }}>
        {[
          ["7", "8", "9", "删除"],
          ["4", "5", "6", "＋"],
          ["1", "2", "3", "−"],
          [".", "0", "00", "完成"],
        ].map((row) => (
          <View key={row[0]} style={{ flexDirection: "row", gap: 6 }}>
            {row.map((key) => (
              <Button
                key={key}
                compact
                buttonColor={
                  key === "完成"
                    ? colors.primary
                    : key === "删除" || key === "＋" || key === "−"
                      ? colors.primaryContainer
                      : colors.surfaceVariant
                }
                textColor={
                  key === "完成"
                    ? colors.onPrimary
                    : key === "删除" || key === "＋" || key === "−"
                      ? colors.primary
                      : colors.onSurface
                }
                labelStyle={{
                  fontWeight: "600",
                  fontSize: key === "完成" || key === "删除" ? 16 : 22,
                  lineHeight: 28,
                }}
                style={{ flex: 1, minWidth: 0, borderRadius: 12 }}
                mode={key === "完成" ? "contained" : "contained-tonal"}
                contentStyle={{ minHeight: 56 }}
                onPress={() => press(key)}
              >
                {key}
              </Button>
            ))}
          </View>
        ))}
      </View>
    </FormSheet>
  );
}
