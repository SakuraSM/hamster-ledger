import { EntryKeypad } from "./EntryKeypad";
import { ReceiptAction } from "./ReceiptAction";
import type { EntryDraft } from "@hamster-ledger/ledger-react";
import { CENTS_PER_YUAN, MIN_TOUCH_TARGET } from "../constants";
import { useMemo, useState } from "react";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";
import {
  Button,
  TextInput,
  Text,
  Checkbox,
  useTheme,
} from "react-native-paper";
import {
  categoryNames,
  quickEntryTemplates,
  defaultCategory,
  resolveAssetAccount,
  type Ledger,
  type BillRecord,
  type Kind,
  type EntryInput,
} from "@hamster-ledger/core";
import { parseAmount } from "@hamster-ledger/importers";
import { localNow, newEntityId } from "../platform/runtime";
import { FormSheet } from "../ui/FormSheet";
import { ChoiceField } from "../ui/ChoiceField";
import { DateField } from "../ui/DateField";
import { ErrorMessage } from "../ui/Screen";
import { AppIcon } from "../ui/Icons";
import { categoryGlyph, categoryStyle } from "../ui/category-glyphs";
const AMOUNT_INPUT_STYLE = {
  flex: 1,
  backgroundColor: "transparent",
  fontSize: 32,
  fontWeight: "800" as const,
  fontVariant: ["tabular-nums" as const],
};
const KINDS: Kind[] = ["支出", "收入", "转账", "退款"];
export interface EntryEditorProps {
  onAdvanced?: (draft: Partial<EntryDraft>) => void;
  ledger: Ledger;
  record?: BillRecord;
  date?: string;
  onClose: () => void;
  onSave: (input: EntryInput) => Promise<void>;
}
export function SimpleEntryEditor({
  onAdvanced,
  ledger,
  record,
  date,
  onClose,
  onSave,
}: EntryEditorProps): React.JSX.Element {
  const theme = useTheme();
  const [keypad, setKeypad] = useState(false);
  const [baseline] = useState(record);
  const [keepOpen, setKeepOpen] = useState(false);
  const [savedMessage, setSavedMessage] = useState("");
  const templates = useMemo(() => quickEntryTemplates(ledger), [ledger]);
  const [kind, setKind] = useState<Kind>(record?.kind ?? "支出");
  const [amount, setAmount] = useState(
    record ? String(record.amount / CENTS_PER_YUAN) : "",
  );
  const [merchant, setMerchant] = useState(record?.merchant ?? "");
  const [timestamp, setTimestamp] = useState(
    record?.date ?? (date ? date + " 12:00:00" : localNow()),
  );
  const [category, setCategory] = useState(
    record?.category ?? defaultCategory(ledger, { kind }),
  );
  const [accountId, setAccountId] = useState(
    record ? (resolveAssetAccount(record, ledger.accounts)?.id ?? "") : "",
  );
  const [destination, setDestination] = useState(
    record?.transferToAccountId ?? "",
  );
  const [description, setDescription] = useState(record?.description ?? "");
  const [tags, setTags] = useState(record?.tags?.join("，") ?? "");
  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState("");
  const draft = {
    amount,
    merchant,
    kind,
    timestamp,
    category,
    accountId,
    destination,
    description,
    tags,
  };
  const [initialDraft] = useState(draft);
  const accounts = ledger.accounts
    .filter(
      (account) => !account.isArchived && (account.currency ?? "CNY") === "CNY",
    )
    .map((account) => ({ value: account.id, label: account.name }));
  async function save(): Promise<void> {
    const cents = parseAmount(amount);
    if (cents === null || cents <= 0) {
      setError("请填写大于零的金额。");
      return;
    }
    if (!merchant.trim()) {
      setError("请填写商户或交易名称。");
      return;
    }
    if (
      !categoryNames(ledger, kind).includes(category) &&
      !(baseline?.category === category && baseline.kind === kind)
    ) {
      setError("分类已变更，请重新选择。");
      return;
    }
    setIsBusy(true);
    try {
      await onSave({
        id: baseline?.id ?? newEntityId(),
        expectedRecord: baseline,
        amount: cents,
        merchant,
        date: timestamp,
        kind,
        category,
        description,
        tags: tags
          .split(/[，,]/)
          .map((tag) => tag.trim())
          .filter(Boolean),
        accountId: accountId || null,
        transferToAccountId: destination || null,
      });
      if (keepOpen && !record) {
        setAmount("");
        setMerchant("");
        setDescription("");
        setTags("");
        setError("");
        setSavedMessage("已保存，可继续记下一笔。");
      } else onClose();
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "保存失败，草稿已保留。",
      );
    } finally {
      setIsBusy(false);
    }
  }
  const activeTone = categoryStyle(category, kind, theme.dark);
  return (
    <FormSheet
      hasUnsavedChanges={JSON.stringify(draft) !== JSON.stringify(initialDraft)}
      title={record ? "编辑账单" : "记一笔"}
      onClose={onClose}
    >
      <View
        style={[
          styles.kindTrack,
          { backgroundColor: theme.colors.surfaceVariant },
        ]}
      >
        {KINDS.map((value) => {
          const active = kind === value;
          return (
            <Pressable
              key={value}
              accessibilityRole="tab"
              accessibilityState={{ selected: active }}
              onPress={() => {
                setKind(value);
                if (!categoryNames(ledger, value).includes(category))
                  setCategory(defaultCategory(ledger, { kind: value }));
              }}
              style={[
                styles.kindPill,
                active && {
                  backgroundColor: theme.colors.surface,
                  borderColor: theme.colors.outlineVariant,
                },
              ]}
            >
              <Text
                variant="labelLarge"
                style={{
                  color: active
                    ? theme.colors.primary
                    : theme.colors.onSurfaceVariant,
                  fontWeight: active ? "700" : "500",
                }}
              >
                {value}
              </Text>
            </Pressable>
          );
        })}
      </View>
      <Button
        compact
        icon="tune"
        contentStyle={{ minHeight: MIN_TOUCH_TARGET }}
        onPress={() =>
          onAdvanced?.({
            amount,
            merchant,
            date:
              timestamp.replace("T", " ") +
              (timestamp.length === 16 ? ":00" : ""),
            category,
            description,
            tags,
            accountId,
            destinationId: destination,
            type:
              kind === "收入"
                ? "income"
                : kind === "退款"
                  ? "refund"
                  : kind === "转账"
                    ? "transfer"
                    : "expense",
          })
        }
      >
        更多交易类型 / 多币种 / AA 分摊
      </Button>
      <View
        style={[
          styles.amountHero,
          {
            backgroundColor: theme.colors.surface,
            borderColor: theme.colors.outlineVariant,
          },
        ]}
      >
        <View style={styles.amountHeroTop}>
          <Text
            variant="labelLarge"
            style={{ color: theme.colors.onSurfaceVariant }}
          >
            {kind}金额
          </Text>
          <View
            style={[styles.categoryTag, { backgroundColor: activeTone.bg }]}
          >
            <AppIcon
              name={categoryGlyph(category)}
              size={14}
              color={activeTone.fg}
            />
            <Text
              variant="labelMedium"
              style={{ color: activeTone.fg, fontWeight: "700" }}
            >
              {category}
            </Text>
          </View>
        </View>
        <View style={styles.amountInputRow}>
          <Text
            variant="headlineMedium"
            style={[styles.currencySymbol, { color: theme.colors.primary }]}
          >
            ¥
          </Text>
          <TextInput
            accessibilityLabel="金额（元）"
            mode="flat"
            underlineColor="transparent"
            activeUnderlineColor="transparent"
            keyboardType="decimal-pad"
            value={amount}
            onChangeText={setAmount}
            autoFocus={Boolean(record)}
            selectTextOnFocus
            placeholder="0.00"
            style={AMOUNT_INPUT_STYLE}
          />
        </View>
      </View>
      {!record && (
        <View style={styles.categoryGrid}>
          {categoryNames(ledger, kind)
            .slice(0, 12)
            .map((c) => {
              const selected = c === category;
              const tone = categoryStyle(c, kind, theme.dark);
              return (
                <Pressable
                  key={c}
                  accessibilityRole="button"
                  accessibilityLabel={c}
                  accessibilityState={{ selected }}
                  onPress={() => {
                    setCategory(c);
                    setKeypad(true);
                  }}
                  style={styles.categoryCell}
                >
                  <View
                    style={[
                      styles.categoryCircle,
                      {
                        backgroundColor: selected ? tone.fg : tone.bg,
                        borderColor: selected ? tone.fg : "transparent",
                      },
                    ]}
                  >
                    <AppIcon
                      name={categoryGlyph(c)}
                      size={22}
                      color={
                        selected
                          ? theme.dark
                            ? "#1E1813"
                            : "#FFFFFF"
                          : tone.fg
                      }
                    />
                  </View>
                  <Text
                    variant="labelMedium"
                    numberOfLines={1}
                    style={{
                      color: selected
                        ? theme.colors.primary
                        : theme.colors.onSurface,
                      fontWeight: selected ? "700" : "500",
                    }}
                  >
                    {c}
                  </Text>
                </Pressable>
              );
            })}
        </View>
      )}
      {!record && templates.length > 0 && (
        <View style={styles.templateSection}>
          <Text
            variant="labelLarge"
            style={{ color: theme.colors.onSurfaceVariant }}
          >
            常用交易
          </Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ gap: 8 }}
          >
            {templates.map((item) => (
              <Pressable
                key={item.id}
                accessibilityRole="button"
                onPress={() => {
                  setAmount(String(item.amount / CENTS_PER_YUAN));
                  setMerchant(item.merchant);
                  setKind(item.kind);
                  setCategory(item.category);
                  setAccountId(
                    resolveAssetAccount(item, ledger.accounts)?.id ?? "",
                  );
                  setDescription(item.description);
                  setTags(item.tags?.join("，") ?? "");
                }}
                style={[
                  styles.templateChip,
                  {
                    backgroundColor: theme.colors.surface,
                    borderColor: theme.colors.outlineVariant,
                  },
                ]}
              >
                <Text
                  variant="labelLarge"
                  style={{ color: theme.colors.onSurface }}
                >
                  {item.merchant}
                </Text>
              </Pressable>
            ))}
          </ScrollView>
        </View>
      )}
      <View
        style={[
          styles.formCard,
          {
            backgroundColor: theme.colors.surface,
            borderColor: theme.colors.outlineVariant,
          },
        ]}
      >
        <TextInput
          accessibilityLabel="商户 / 交易名称"
          mode="outlined"
          label="商户 / 交易名称"
          value={merchant}
          onChangeText={setMerchant}
          maxLength={200}
        />
        <ChoiceField
          label="分类"
          value={category}
          options={[
            ...new Set([
              ...(baseline?.kind === kind ? [baseline.category] : []),
              ...categoryNames(ledger, kind),
            ]),
          ].map((value) => ({ value, label: value }))}
          onChange={setCategory}
        />
        <DateField
          label="交易时间"
          value={timestamp}
          onChange={setTimestamp}
          withTime
        />
        <ChoiceField
          label="收付款账户"
          value={accountId}
          options={[{ value: "", label: "不关联资产" }, ...accounts]}
          onChange={setAccountId}
        />
        {kind === "转账" ? (
          <ChoiceField
            label="转入账户"
            value={destination}
            options={[
              { value: "", label: "请选择" },
              ...accounts.filter((account) => account.value !== accountId),
            ]}
            onChange={setDestination}
          />
        ) : null}
        <TextInput
          accessibilityLabel="备注"
          mode="outlined"
          label="备注"
          value={description}
          onChangeText={setDescription}
          multiline
        />
        <TextInput
          accessibilityLabel="标签（逗号分隔）"
          mode="outlined"
          label="标签（逗号分隔）"
          value={tags}
          onChangeText={setTags}
        />
        {!record && (
          <Checkbox.Item
            label="保存后继续记账"
            status={keepOpen ? "checked" : "unchecked"}
            onPress={() => setKeepOpen(!keepOpen)}
          />
        )}
      </View>
      {savedMessage && (
        <Text accessibilityLiveRegion="polite">{savedMessage}</Text>
      )}
      <ErrorMessage message={error} />
      {record?.status === "pending" ? (
        <Text>这笔账单仍需重复核对，保存不会自动计入收支。</Text>
      ) : null}
      {keypad && (
        <EntryKeypad
          category={category}
          initial={amount}
          onClose={() => setKeypad(false)}
          onApply={(v) => {
            setAmount(v);
            setKeypad(false);
          }}
        />
      )}
      <ReceiptAction
        loading={isBusy}
        disabled={isBusy}
        onPress={() => void save()}
      >
        保存账单
      </ReceiptAction>
    </FormSheet>
  );
}
const styles = StyleSheet.create({
  kindTrack: {
    flexDirection: "row",
    borderRadius: 16,
    padding: 4,
    gap: 4,
  },
  kindPill: {
    flex: 1,
    minHeight: MIN_TOUCH_TARGET,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: "transparent",
  },
  amountHero: {
    borderRadius: 18,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 6,
    gap: 4,
  },
  amountHeroTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  categoryTag: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  amountInputRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  currencySymbol: {
    fontWeight: "800",
  },
  categoryGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    rowGap: 10,
  },
  categoryCell: {
    width: "25%",
    minHeight: 72,
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingHorizontal: 4,
  },
  categoryCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  templateSection: {
    gap: 6,
  },
  templateChip: {
    minHeight: MIN_TOUCH_TARGET,
    paddingHorizontal: 14,
    borderRadius: 24,
    borderWidth: StyleSheet.hairlineWidth,
    justifyContent: "center",
  },
  formCard: {
    borderRadius: 18,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 12,
    gap: 10,
  },
});
