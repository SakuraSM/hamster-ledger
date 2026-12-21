import { View } from "react-native";
import { Panel } from "../ui/Panel";
import { useRef, useState } from "react";
import { Button, Text, TextInput, useTheme } from "react-native-paper";
import {
  formatCurrency,
  parseMinor,
  saveAdvancedEntry,
  projectAccountBalance,
  type AssetAccount,
  type Ledger,
} from "@hamster-ledger/core";
import {
  buildAdvancedEntry,
  useAdvancedEntry,
} from "@hamster-ledger/ledger-react";
import { useNativeAccount } from "../auth/NativeAccount";
import { localNow, newEntityId } from "../platform/runtime";
import { ChoiceField } from "../ui/ChoiceField";
import { DateField } from "../ui/DateField";
import { FormSheet } from "../ui/FormSheet";
import { ErrorMessage } from "../ui/Screen";
import { assetTransferDraft } from "./asset-actions";
import { repaymentPreview } from "./asset-repayment-preview";

interface AssetTransferProps {
  ledger: Ledger;
  account?: AssetAccount;
  isAmountHidden?: boolean;
  onSave: (ledger: Ledger) => Promise<void>;
  onClose: () => void;
}

function accountLabel({
  account,
  accounts,
  isAmountHidden,
}: {
  account: AssetAccount;
  accounts: AssetAccount[];
  isAmountHidden: boolean;
}): string {
  if (!isAmountHidden) return account.name;
  const index = accounts
    .filter((item) => item.kind === account.kind)
    .findIndex((item) => item.id === account.id);
  return `${account.kind === "asset" ? "资产账户" : "负债账户"} ${index + 1}`;
}

export function AssetTransfer({
  ledger,
  account,
  isAmountHidden = false,
  onSave,
  onClose,
}: AssetTransferProps): React.JSX.Element {
  const isRepayment = account?.kind === "liability";
  const form = useAdvancedEntry({
    ledger,
    initialDraft: assetTransferDraft(account),
    now: localNow(),
    newId: newEntityId,
    client: useNativeAccount().client,
    onSave,
    onClose,
  });
  const { colors } = useTheme();
  const { draft, currency, destinationCurrency } = form;
  const [review, setReview] = useState<{
    amount: string;
    before: Ledger;
    after: Ledger;
  } | null>(null);
  const [reviewError, setReviewError] = useState("");
  const change: typeof form.change = (key, value) => {
    setReviewError("");
    form.change(key, value);
  };
  function previewTransfer() {
    try {
      if (form.needsRateConfirmation)
        throw new Error("请先确认缓存参考汇率，或手动修正。");
      const after = saveAdvancedEntry(
        ledger,
        buildAdvancedEntry(ledger, draft),
      );
      setReviewError("");
      setReview({
        before: ledger,
        after,
        amount: formatCurrency({
          minor: parseMinor({ value: draft.amount, currency }),
          currency,
        }),
      });
    } catch (cause) {
      setReviewError(
        cause instanceof Error ? cause.message : "请核对金额和账户。",
      );
    }
  }
  const initialDraft = useRef(draft);
  const hasUnsavedChanges =
    JSON.stringify(draft) !== JSON.stringify(initialDraft.current);
  const sources = ledger.accounts.filter(
    (item) => !item.isArchived && (!isRepayment || item.kind === "asset"),
  );
  const destinations = ledger.accounts.filter(
    (item) => !item.isArchived && item.id !== draft.accountId,
  );
  const currentAccount = ledger.accounts.find(
    (item) => item.id === account?.id,
  );
  const balance = currentAccount
    ? projectAccountBalance({
        ledger,
        account: currentAccount,
        through: draft.date,
      })
    : null;
  const balanceText =
    currentAccount && balance?.baseline
      ? isAmountHidden
        ? "••••"
        : formatCurrency({
            minor: Math.abs(balance.balance),
            currency: currentAccount.currency ?? "CNY",
          })
      : "尚无余额基准";
  const preview = repaymentPreview({
    ledger,
    account,
    draft,
    needsRateConfirmation: form.needsRateConfirmation,
  });
  const previewAmount = (minor: number): string =>
    isAmountHidden ? "••••" : formatCurrency({ minor, currency });
  const amountLabel =
    (isRepayment ? "还款金额" : "转出金额") + "（" + currency + "）";
  const action = isRepayment ? "确认记录还款" : "确认转账";
  const accounts = [draft.accountId, draft.destinationId]
    .map((id) => ledger.accounts.find((a) => a.id === id))
    .filter((a): a is AssetAccount => Boolean(a));
  const labelFor = (item: AssetAccount) =>
    accountLabel({ account: item, accounts: ledger.accounts, isAmountHidden });
  return (
    <FormSheet
      footer={
        <>
          <ErrorMessage message={reviewError || form.error} />
          <Button
            mode="contained"
            contentStyle={{ minHeight: 48 }}
            disabled={form.isBusy}
            onPress={previewTransfer}
          >
            {isRepayment ? "预览还款" : "预览转账"}
          </Button>
        </>
      }
      title={isRepayment ? "记录还款" : "账户间转账"}
      onClose={onClose}
      hasUnsavedChanges={hasUnsavedChanges}
    >
      <Panel>
        {isRepayment ? (
          <Text>
            {isAmountHidden
              ? "当前账户余额"
              : balance?.balance !== undefined && balance.balance < 0
                ? "当前预存余额"
                : "当前剩余负债"}{" "}
            {balanceText}
          </Text>
        ) : null}
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <Text style={{ color: colors.onSurfaceVariant }}>
            {isRepayment ? "还款金额" : "转账金额"}
          </Text>
          <Text
            variant="labelMedium"
            style={{
              padding: 5,
              borderRadius: 8,
              backgroundColor: colors.primaryContainer,
              color: colors.primary,
            }}
          >
            {currency === "CNY" ? "人民币" : currency}
          </Text>
        </View>
        <View style={{ flexDirection: "row", alignItems: "center" }}>
          {!isAmountHidden && currency === "CNY" && (
            <Text variant="titleLarge">¥</Text>
          )}
          <TextInput
            mode="flat"
            dense
            underlineColor="transparent"
            activeUnderlineColor="transparent"
            placeholderTextColor={colors.onSurface}
            accessibilityLabel={amountLabel}
            contentStyle={{ paddingLeft: 2 }}
            style={{
              flex: 1,
              backgroundColor: "transparent",
              fontSize: 30,
              fontWeight: "700",
            }}
            placeholder="0.00"
            value={draft.amount}
            keyboardType="decimal-pad"
            onChangeText={(value) => change("amount", value)}
          />
        </View>
      </Panel>
      <Panel style={{ padding: 6, gap: 0 }}>
        <ChoiceField
          icon="wallet-outline"
          label={isRepayment ? "付款资产账户" : "转出账户"}
          value={draft.accountId}
          options={[
            { value: "", label: "请选择" },
            ...sources.map((item) => ({
              value: item.id,
              label: `${accountLabel({ account: item, accounts: ledger.accounts, isAmountHidden })} · ${item.currency ?? "CNY"}`,
            })),
          ]}
          onChange={(value) => change("accountId", value)}
        />
        {!sources.length ? (
          <Text>
            {isRepayment ? "请先添加付款资产账户。" : "请先添加转出账户。"}
          </Text>
        ) : null}
        {isRepayment ? (
          <Text>
            还款负债账户：
            {accountLabel({
              account: currentAccount ?? account,
              accounts: ledger.accounts,
              isAmountHidden,
            })}
          </Text>
        ) : (
          <ChoiceField
            icon="wallet-outline"
            label="转入账户"
            value={draft.destinationId}
            options={[
              { value: "", label: "请选择" },
              ...destinations.map((item) => ({
                value: item.id,
                label: `${accountLabel({ account: item, accounts: ledger.accounts, isAmountHidden })} · ${item.currency ?? "CNY"}`,
              })),
            ]}
            onChange={(value) => change("destinationId", value)}
          />
        )}
      </Panel>
      <DateField
        label={isRepayment ? "还款时间" : "转账时间"}
        value={draft.date}
        withTime
        onChange={(value) => change("date", value)}
      />
      {currency !== "CNY" ? (
        <>
          <TextInput
            mode="outlined"
            label={`1 ${currency} 折合人民币`}
            value={draft.rate}
            keyboardType="decimal-pad"
            onChangeText={(value) => change("rate", value)}
          />
          <DateField
            label="实际汇率日期"
            value={draft.rateDate}
            onChange={(value) => change("rateDate", value)}
          />
          <Button
            contentStyle={{ minHeight: 48 }}
            loading={form.isBusy}
            onPress={() => void form.fetchRate()}
          >
            查询交易日参考汇率
          </Button>
          {form.quote ? (
            <Text>
              {form.quote.isCached ? "缓存参考汇率" : "Frankfurter 参考汇率"} ·{" "}
              {form.quote.date}
            </Text>
          ) : null}
          {form.needsRateConfirmation ? (
            <Button contentStyle={{ minHeight: 48 }} onPress={form.confirmRate}>
              确认使用此缓存汇率
            </Button>
          ) : null}
        </>
      ) : null}
      {destinationCurrency !== currency ? (
        <>
          <TextInput
            mode="outlined"
            label={`实际转入金额（${destinationCurrency}）`}
            value={draft.destinationAmount}
            keyboardType="decimal-pad"
            onChangeText={(value) => change("destinationAmount", value)}
          />
          {destinationCurrency !== "CNY" ? (
            <TextInput
              mode="outlined"
              label={`转入汇率：1 ${destinationCurrency} 折合人民币`}
              value={draft.destinationRate}
              keyboardType="decimal-pad"
              onChangeText={(value) => change("destinationRate", value)}
            />
          ) : null}
        </>
      ) : null}
      {preview && "message" in preview ? <Text>{preview.message}</Text> : null}
      {preview && "sourceBefore" in preview ? (
        <Panel>
          <Text accessibilityRole="header">还款前后</Text>
          <Text>{`付款账户 · 还款前 ${previewAmount(preview.sourceBefore)} · 还款后 ${previewAmount(preview.sourceAfter)}`}</Text>
          <Text>{`负债账户 · 还款前 ${previewAmount(preview.targetBefore)} · 还款后 ${previewAmount(preview.targetAfter)}`}</Text>
          {!isAmountHidden ? (
            <Text>
              {currency === "CNY"
                ? "同币种还款，净资产不变。"
                : "同币种还款的原币净额不变，人民币估值可能受汇率和舍入影响。"}
            </Text>
          ) : null}
        </Panel>
      ) : null}
      <Text variant="bodySmall" style={{ color: colors.onSurfaceVariant }}>
        选择实际付款账户后，转账和还款只影响关联账户余额，不计作收入或支出。
      </Text>
      {review && (
        <FormSheet
          bottomSheet
          title={isRepayment ? "确认还款" : "确认转账"}
          onClose={() => {
            if (!form.isBusy) setReview(null);
          }}
        >
          <Text
            variant="headlineSmall"
            style={{ fontWeight: "700", textAlign: "center" }}
          >
            {isAmountHidden ? "••••" : review.amount}
          </Text>
          <Text style={{ textAlign: "center", color: colors.onSurfaceVariant }}>
            {accounts.map(labelFor).join(" → ")}
          </Text>
          {review.before !== ledger ? (
            <ErrorMessage message="账本已更新，请返回重新核对账户余额。" />
          ) : (
            <>
              <View style={{ flexDirection: "row" }}>
                {["账户", "操作前", "操作后"].map((v, i) => (
                  <Text
                    key={v}
                    variant="bodySmall"
                    style={{
                      flex: 1,
                      textAlign: i ? "right" : "left",
                      color: colors.onSurfaceVariant,
                    }}
                  >
                    {v}
                  </Text>
                ))}
              </View>
              {accounts.map((item) => {
                const project = (book: Ledger) =>
                  projectAccountBalance({
                    ledger: book,
                    account: item,
                    through: draft.date,
                  });
                const before = project(ledger),
                  after = project(review.after);
                const show = (p: typeof before) =>
                  isAmountHidden
                    ? "••••"
                    : p.baseline
                      ? formatCurrency({
                          minor: p.balance,
                          currency: item.currency ?? "CNY",
                        })
                      : "尚无基准";
                return (
                  <View
                    key={item.id}
                    style={{
                      flexDirection: "row",
                      borderTopWidth: 1,
                      borderColor: colors.outlineVariant,
                      minHeight: 48,
                      alignItems: "center",
                    }}
                  >
                    <Text style={{ flex: 1 }}>{labelFor(item)}</Text>
                    <Text
                      style={{
                        flex: 1,
                        textAlign: "right",
                        fontVariant: ["tabular-nums"],
                        color: colors.onSurfaceVariant,
                      }}
                    >
                      {show(before)}
                    </Text>
                    <Text
                      style={{
                        flex: 1,
                        textAlign: "right",
                        fontVariant: ["tabular-nums"],
                        fontWeight: "700",
                      }}
                    >
                      {show(after)}
                    </Text>
                  </View>
                );
              })}
              {destinationCurrency !== currency && (
                <Text>
                  实际转入{" "}
                  {isAmountHidden
                    ? "••••"
                    : destinationCurrency + " " + draft.destinationAmount}
                </Text>
              )}
              <Text
                style={{
                  padding: 12,
                  borderRadius: 12,
                  backgroundColor: colors.tertiaryContainer,
                  color: colors.onTertiaryContainer,
                }}
              >
                按交易时间计算余额，本笔不计入收支。
              </Text>
              <ErrorMessage message={form.error} />
              <Button
                contentStyle={{ minHeight: 48 }}
                mode="contained"
                loading={form.isBusy}
                disabled={form.isBusy}
                onPress={() => void form.save()}
              >
                {action}
              </Button>
            </>
          )}
        </FormSheet>
      )}
    </FormSheet>
  );
}
