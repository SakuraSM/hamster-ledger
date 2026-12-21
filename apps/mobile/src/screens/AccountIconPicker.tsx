import { useState } from "react";
import { accountTone } from "../ui/category-glyphs";
import { AppIcon } from "../ui/Icons";
import { View, Pressable } from "react-native";
import { Button, TextInput, Text, useTheme } from "react-native-paper";
import {
  accountIconLabels,
  type AccountIconKey,
  type AssetAccount,
} from "@hamster-ledger/core";
import { FormSheet } from "../ui/FormSheet";
import { accountGlyphs } from "./account-glyphs";
export function AccountIconPicker({
  type,
  value,
  onChange,
}: {
  type: AssetAccount["type"];
  value?: AccountIconKey;
  onChange: (key: AccountIconKey | undefined) => void;
}) {
  const { colors, dark } = useTheme();
  const automatic: AccountIconKey =
    type === "银行卡"
      ? "bank"
      : type === "信用卡"
        ? "card"
        : type === "现金"
          ? "cash"
          : type === "投资"
            ? "invest"
            : "wallet";
  const CurrentIcon = accountGlyphs[value ?? automatic];
  const tone = accountTone(value ?? automatic, dark);
  const [open, setOpen] = useState(false),
    [query, setQuery] = useState("");
  const [pending, setPending] = useState<AccountIconKey | undefined>(value);
  const opts = (Object.keys(accountIconLabels) as AccountIconKey[]).filter(
    (k) => accountIconLabels[k].includes(query.trim()),
  );
  return (
    <>
      <Pressable
        accessibilityRole="button"
        style={{
          flexDirection: "row",
          alignItems: "center",
          gap: 10,
          minHeight: 48,
        }}
        onPress={() => {
          setPending(value);
          setQuery("");
          setOpen(true);
        }}
      >
        <View
          style={{
            backgroundColor: tone.bg,
            padding: 9,
            borderRadius: 11,
          }}
        >
          <CurrentIcon color={tone.fg} size={20} />
        </View>
        <Text style={{ flex: 1 }}>
          {value ? accountIconLabels[value] : "账户图标"}
        </Text>
        <Text style={{ color: colors.primary }}>更换图标</Text>
      </Pressable>
      {open && (
        <FormSheet
          bottomSheet
          title="选择账户图标"
          footer={
            <Button
              mode="contained"
              contentStyle={{ minHeight: 48 }}
              onPress={() => {
                onChange(pending);
                setOpen(false);
              }}
            >
              完成
            </Button>
          }
          onClose={() => setOpen(false)}
        >
          <TextInput
            mode="outlined"
            outlineStyle={{ borderRadius: 12 }}
            dense
            accessibilityLabel="搜索图标"
            placeholder="搜索图标或用途"
            value={query}
            onChangeText={setQuery}
          />
          <Button
            accessibilityState={{ selected: pending === undefined }}
            icon={pending === undefined ? "check" : undefined}
            contentStyle={{ minHeight: 48 }}
            onPress={() => setPending(undefined)}
          >
            跟随账户类型
          </Button>
          <View style={{ flexDirection: "row", flexWrap: "wrap", rowGap: 10 }}>
            {opts.map((k) => {
              const Icon = accountGlyphs[k];
              const tone = accountTone(k, dark),
                selected = k === (pending ?? automatic);
              return (
                <Pressable
                  key={k}
                  accessibilityRole="button"
                  accessibilityState={{ selected }}
                  style={{
                    alignItems: "center",
                    gap: 6,
                    width: "25%",
                    padding: 4,
                  }}
                  onPress={() => setPending(k)}
                >
                  <View
                    style={{
                      backgroundColor: selected ? colors.primary : tone.bg,
                      padding: 11,
                      borderRadius: 15,
                      borderWidth: 1,
                      borderColor: selected ? colors.onPrimary : "transparent",
                      outlineColor: colors.primary,
                      outlineWidth: selected ? 1 : 0,
                    }}
                  >
                    <Icon
                      size={24}
                      color={selected ? colors.onPrimary : tone.fg}
                    />
                    {selected && (
                      <View
                        style={{
                          position: "absolute",
                          right: -3,
                          top: -4,
                          borderRadius: 10,
                          padding: 2,
                          backgroundColor: colors.surface,
                        }}
                      >
                        <AppIcon
                          color={colors.primary}
                          size={13}
                          name="check"
                        />
                      </View>
                    )}
                  </View>
                  <Text
                    variant="labelMedium"
                    style={{
                      color: selected ? colors.primary : colors.onSurface,
                    }}
                  >
                    {accountIconLabels[k]}
                  </Text>
                </Pressable>
              );
            })}
          </View>
          {!opts.length && <Text>没有匹配图标</Text>}
        </FormSheet>
      )}
    </>
  );
}
