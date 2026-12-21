import { CategoryIcon } from "./Icons";
import { useEntrySuggestions } from "../hooks/useEntrySuggestions";
import { QuickEntryTemplates } from "./QuickEntryTemplates";
import { EntryFormActions } from "./EntryFormActions";
import type { EntryEditorProps } from "./entry-editor-props";
export type { EntryEditorProps } from "./entry-editor-props";
import {
  SegmentedControl,
  Autocomplete,
  TextInput,
  Button,
  Checkbox,
} from "@mantine/core";
import { Choice } from "../ui/Choice";
import { DateField } from "../ui/DateField";
const CENTS_PER_YUAN = 100;
const MINUTE_TIMESTAMP_LENGTH = 16;
import { useRef, useState } from "react";
import {
  categoryNames,
  defaultCategory,
  RecordConflictError,
  resolveAssetAccount,
  type Kind,
} from "@hamster-ledger/core";
import { parseAmount } from "@hamster-ledger/importers";
import { localNow, newEntityId } from "../platform/browser/runtime";
import { Dialog } from "./Dialog";
export function SimpleEntryEditor({
  onAdvanced,
  ledger,
  record,
  date,
  onSave,
  onClose,
  onReload,
}: EntryEditorProps): React.JSX.Element {
  const amountField = useRef<HTMLInputElement>(null);
  const [baseline] = useState(record);
  const [keepOpen, setKeepOpen] = useState(false);
  const [savedMessage, setSavedMessage] = useState("");
  const [hasConflict, setHasConflict] = useState(false);
  const [kind, setKind] = useState<Kind>(record?.kind ?? "支出");
  const [amount, setAmount] = useState(
    record ? String(record.amount / CENTS_PER_YUAN) : "",
  );
  const [merchant, setMerchant] = useState(record?.merchant ?? "");
  const [timestamp, setTimestamp] = useState(
    (record?.date ?? (date ? date + " 12:00:00" : localNow())).replace(
      " ",
      "T",
    ),
  );
  const [category, setCategory] = useState(
    record?.category ??
      defaultCategory(ledger, { kind: record?.kind ?? "支出" }),
  );
  const [description, setDescription] = useState(record?.description ?? "");
  const [tags, setTags] = useState(record?.tags?.join("，") ?? "");
  const [accountId, setAccountId] = useState(
    record ? (resolveAssetAccount(record, ledger.accounts)?.id ?? "") : "",
  );
  const [destination, setDestination] = useState(
    record?.transferToAccountId ?? "",
  );
  const defaultName =
    !record && (kind === "支出" || kind === "收入") ? category : "";
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const suggestions = useEntrySuggestions(ledger);
  async function submit(
    event: React.SubmitEvent<HTMLFormElement>,
  ): Promise<void> {
    event.preventDefault();
    const cents = parseAmount(amount);
    if (cents === null || cents <= 0) {
      setError("请填写大于零的金额。");
      return;
    }
    const isHistoricalCategory =
      baseline?.category === category && baseline?.kind === kind;
    if (
      !category ||
      (!isHistoricalCategory && !categoryNames(ledger, kind).includes(category))
    ) {
      setError(
        "分类已变更或没有可用分类，请重新选择，或先在更多功能中添加分类。",
      );
      return;
    }
    setBusy(true);
    try {
      let dateValue = timestamp.replace("T", " ");
      if (dateValue.length === MINUTE_TIMESTAMP_LENGTH) dateValue += ":00";
      await onSave({
        id: record?.id ?? newEntityId(),
        expectedRecord: baseline,
        date: dateValue,
        merchant: merchant.trim() || defaultName,
        amount: cents,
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
        amountField.current?.focus();
        setMerchant("");
        setDescription("");
        setTags("");
        setError("");
        setSavedMessage("已保存，可继续记下一笔。");
      } else onClose();
    } catch (cause) {
      setHasConflict(cause instanceof RecordConflictError);
      setError(cause instanceof Error ? cause.message : "保存失败");
    } finally {
      setBusy(false);
    }
  }
  return (
    <Dialog title={record ? "编辑账单" : "记一笔"} onClose={onClose}>
      <form onSubmit={submit}>
        {!record && (
          <QuickEntryTemplates
            ledger={ledger}
            onSelect={(item) => {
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
          />
        )}
        <SegmentedControl
          fullWidth
          aria-label="收支类型"
          value={kind}
          data={["支出", "收入", "转账", "退款"]}
          onChange={(value) => {
            const nextKind = value as Kind;
            setKind(nextKind);
            if (!categoryNames(ledger, nextKind).includes(category))
              setCategory(defaultCategory(ledger, { kind: nextKind }));
          }}
        />
        {!record && (
          <div className="atlas-entry-cats" role="group" aria-label="快捷分类">
            {categoryNames(ledger, kind)
              .slice(0, 12)
              .map((c) => (
                <button
                  type="button"
                  key={c}
                  aria-pressed={category === c}
                  onClick={() => {
                    setCategory(c);
                    amountField.current?.focus();
                    amountField.current?.select();
                  }}
                >
                  <CategoryIcon category={c} />
                  {c}
                </button>
              ))}
          </div>
        )}
        <TextInput
          label={<>金额（元）</>}
          type={ledger.preferences?.hideAmounts ? "password" : "text"}
          className="entry-amount"
          ref={amountField}
          autoFocus
          inputMode="decimal"
          required
          value={amount}
          onChange={(event) => setAmount(event.target.value)}
          placeholder="0.00"
        />
        <div className="form-grid">
          <TextInput
            label={<>商户 / 交易名称</>}
            required={!defaultName}
            value={merchant}
            onChange={(event) => setMerchant(event.target.value)}
            placeholder={
              defaultName ? "留空使用「" + defaultName + "」" : "填写交易名称"
            }
          />
          <Choice
            label={<>分类</>}
            value={category}
            onChange={(value) => setCategory(value)}
          >
            {!category ? <option value="">请先添加分类</option> : null}
            {!categoryNames(ledger, kind).includes(category) &&
            category &&
            !(baseline?.category === category && baseline?.kind === kind) ? (
              <option value={category} disabled>
                {category}（分类已变更，请重新选择）
              </option>
            ) : null}
            {[
              ...new Set([
                ...(baseline?.kind === kind ? [baseline.category] : []),
                ...categoryNames(ledger, kind),
              ]),
            ].map((item) => (
              <option key={item}>{item}</option>
            ))}
          </Choice>
          <DateField
            label={<>交易时间</>}
            className="full-width"
            required
            type="datetime-local"

            value={timestamp}
            onChange={(value) => setTimestamp(value)}
          />
          <Choice
            label={<>收付款账户</>}
            value={accountId}
            onChange={(value) => setAccountId(value)}
          >
            <option value="">不关联资产</option>
            {ledger.accounts
              .filter(
                (item) =>
                  !item.isArchived && (item.currency ?? "CNY") === "CNY",
              )
              .map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
          </Choice>
          {kind === "转账" ? (
            <Choice
              label={<>转入账户</>}
              value={destination}
              onChange={(value) => setDestination(value)}
            >
              <option value="">请选择</option>
              {ledger.accounts
                .filter((item) => !item.isArchived && item.id !== accountId)
                .map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name}
                  </option>
                ))}
            </Choice>
          ) : null}
          <Autocomplete
            className="full-width"
            label="备注"
            data={suggestions}
            value={description}
            onChange={setDescription}
            placeholder="记录用途，或选用历史备注"
          />
          <TextInput
            label={<>标签</>}
            className="full-width"
            value={tags}
            onChange={(event) => setTags(event.target.value)}
            placeholder="旅行，家庭，报销"
          />
        </div>
        {!record && (
          <Checkbox
            label="保存后继续记账"
            checked={keepOpen}
            onChange={(event) => setKeepOpen(event.target.checked)}
          />
        )}
        {savedMessage && <p role="status">{savedMessage}</p>}
        <Button
          variant="subtle"
          type="button"
          onClick={() =>
            onAdvanced?.({
              amount,
              merchant,
              date:
                timestamp.replace("T", " ") +
                (timestamp.length === MINUTE_TIMESTAMP_LENGTH ? ":00" : ""),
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
        <EntryFormActions
          error={error}
          hasConflict={hasConflict}
          onReload={onReload}
          onClose={onClose}
          busy={busy}
        />
      </form>
    </Dialog>
  );
}
