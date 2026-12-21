import {
  RecordConflictNotice,
  type ReloadRecord,
} from "./RecordConflictNotice";
import { Segments, Panel } from "../ui/Panel";
import { EntryKeypad } from "./EntryKeypad";
import { ReceiptAction } from "./ReceiptAction";
import type { EntryDraft } from "@hamster-ledger/ledger-react";
import { CENTS_PER_YUAN, MIN_TOUCH_TARGET } from "../constants";
import { useMemo, useState } from "react";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";
import { Button, TextInput, Text, Switch, useTheme } from "react-native-paper";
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
  fontSize: 30,
  fontWeight: "800" as const,
  fontVariant: ["tabular-nums" as const],
};
const KINDS: Kind[] = ["支出", "收入", "转账", "退款"];
export interface EntryEditorProps {
  onAdvanced?: (draft: Partial<EntryDraft>) => void;
  ledger: Ledger;
  record?: BillRecord;
  date?: string;
  onReload?: ReloadRecord;
  onClose: () => void;
  onSave: (input: EntryInput) => Promise<void>;
}
export function SimpleEntryEditor({
  onAdvanced,
  ledger,
  record,
  date,
  onReload,
  onClose,
  onSave,
}: EntryEditorProps): React.JSX.Element {
  const theme = useTheme();
  const [keypad, setKeypad] = useState(false);
  const [moreOpen, setMoreOpen] = useState(Boolean(record));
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
  const defaultName =
    !record && (kind === "支出" || kind === "收入") ? category : "";
  async function save(): Promise<void> {
    const cents = parseAmount(amount);
    if (cents === null || cents <= 0) {
      setError("请填写大于零的金额。");
      return;
    }
    if (!merchant.trim() && !defaultName) {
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
        merchant: merchant.trim() || defaultName,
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
      action={
        onAdvanced && (
          <Button
            compact
            accessibilityLabel="高级，更多交易类型 / 多币种 / AA 分摊"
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
            高级
          </Button>
        )
      }
      footer={
        <>
          {savedMessage && (
            <Text accessibilityLiveRegion="polite">{savedMessage}</Text>
          )}
          <ErrorMessage message={error} />
          <ReceiptAction
            loading={isBusy}
            disabled={isBusy}
            onPress={() => void save()}
          >
            保存账单
          </ReceiptAction>
        </>
      }
      hasUnsavedChanges={JSON.stringify(draft) !== JSON.stringify(initialDraft)}
      title={record ? "编辑账单" : "记一笔"}
      onClose={onClose}
    >
      <RecordConflictNotice
        ledger={ledger}
        record={record}
        onReload={onReload}
      />
      <Segments
        label="收支类型"
        items={KINDS.map((value) => ({ value, label: value }))}
        value={kind}
        onChange={(value) => {
          setKind(value);
          if (!categoryNames(ledger, value).includes(category))
            setCategory(defaultCategory(ledger, { kind: value }));
        }}
      />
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
            style={[styles.currencySymbol, { color: theme.colors.onSurface }]}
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
            dense
            contentStyle={{ paddingHorizontal: 0, paddingLeft: 0 }}
            placeholderTextColor={theme.colors.onSurface}
            placeholder="0.00"
            style={AMOUNT_INPUT_STYLE}
          />
        </View>
      </View>
      {!record && (
        <View
          style={[
            styles.categoryGrid,
            { backgroundColor: theme.colors.surface },
          ]}
        >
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
                        backgroundColor: selected
                          ? theme.colors.primary
                          : tone.bg,
                        borderColor: selected
                          ? theme.colors.onPrimary
                          : "transparent",
                        outlineWidth: selected ? 1.5 : 0,
                        outlineColor: theme.colors.primary,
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
                    {selected && (
                      <View
                        style={{
                          backgroundColor: theme.colors.surface,
                          position: "absolute",
                          right: -6,
                          top: -5,
                          borderRadius: 9,
                          padding: 2,
                        }}
                      >
                        <AppIcon
                          name="check"
                          size={12}
                          color={theme.colors.primary}
                          weight="bold"
                        />
                      </View>
                    )}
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
      <Panel style={{ gap: 0, padding: 5 }}>
        <ChoiceField
          icon="wallet-outline"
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
        <DateField
          label="交易时间"
          value={timestamp}
          onChange={setTimestamp}
          withTime
        />
      </Panel>
      <Panel style={{ gap: 6 }}>
        <Text
          variant="bodySmall"
          style={{ color: theme.colors.onSurfaceVariant }}
        >
          商户 / 交易名称
        </Text>
        <TextInput
          dense
          outlineStyle={{ borderRadius: 12 }}
          style={{ backgroundColor: theme.colors.background }}
          accessibilityLabel="商户 / 交易名称"
          mode="outlined"

          placeholder={
            defaultName ? "留空使用「" + defaultName + "」" : "填写交易名称"
          }
          value={merchant}
          onChangeText={setMerchant}
          maxLength={200}
        />
        {(record || categoryNames(ledger, kind).length > 12) && (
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
        )}
        <Button
          icon={moreOpen ? "chevron-up" : "plus"}
          compact
          contentStyle={{ minHeight: MIN_TOUCH_TARGET }}
          accessibilityState={{ expanded: moreOpen }}
          onPress={() => setMoreOpen(!moreOpen)}
        >
          {moreOpen
            ? "收起备注与标签"
            : description || tags
              ? "已填备注或标签"
              : "添加备注与标签"}
        </Button>
        {moreOpen && (
          <>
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
          </>
        )}
        {!record && (
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
              minHeight: 48,
              borderTopWidth: 1,
              borderColor: theme.colors.outlineVariant,
            }}
          >
            <Text>保存后继续记账</Text>
            <Switch
              accessibilityLabel="保存后继续记账"
              value={keepOpen}
              onValueChange={setKeepOpen}
            />
          </View>
        )}
      </Panel>
      {!record && templates.length > 0 && (
        <View style={styles.templateSection}>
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
                  numberOfLines={1}
                  style={{ color: theme.colors.onSurface }}
                >
                  {item.merchant}{" "}
                  {ledger.preferences?.hideAmounts
                    ? ""
                    : "¥" + (item.amount / CENTS_PER_YUAN).toFixed(2)}
                </Text>
              </Pressable>
            ))}
          </ScrollView>
        </View>
      )}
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
    </FormSheet>
  );
}
const styles = StyleSheet.create({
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
    fontWeight: "600",
    fontSize: 21,
    marginRight: -2,
  },
  categoryGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    rowGap: 6,
    padding: 10,
    borderRadius: 18,
  },
  categoryCell: {
    width: "20%",
    minHeight: 72,
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingHorizontal: 4,
  },
  categoryCircle: {
    width: 44,
    height: 44,
    borderRadius: 15,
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
});
