import { useState } from "react";
import { Button, Text } from "react-native-paper";
import {
  assertRecordUnchanged,
  RecordConflictError,
  money,
  type BillRecord,
  type Ledger,
} from "@hamster-ledger/core";
import { ConfirmSheet } from "../ui/FormSheet";
import { Panel } from "../ui/Panel";

export type ReloadRecord = (current: BillRecord) => void;
export function RecordConflictNotice({
  ledger,
  record,
  onReload,
}: {
  ledger: Ledger;
  record?: BillRecord;
  onReload?: ReloadRecord;
}) {
  const [reviewing, setReviewing] = useState<BillRecord | null>(null);
  if (!record || !onReload) return null;
  const latest = ledger.records.find((item) => item.id === record.id);
  try {
    assertRecordUnchanged({ expected: record, current: latest });
    return null;
  } catch (error) {
    if (!(error instanceof RecordConflictError)) throw error;
  }
  const unavailable = !latest || latest.isDeleted;
  return (
    <Panel style={{ gap: 6 }}>
      <Text variant="titleMedium" accessibilityRole="alert">
        {unavailable ? "原账单已被移除" : "账单已更新"}
      </Text>
      <Text>你的输入仍保留在下方，尚未写入账本。</Text>
      {latest && !unavailable && (
        <>
          {!ledger.preferences?.hideAmounts && (
            <Text>
              最新记录 · {latest.merchant}　¥{money(latest.amount)}
              {"\n"}备注　{latest.description || "无"}
            </Text>
          )}
          <Button
            mode="contained-tonal"
            contentStyle={{ minHeight: 48 }}
            onPress={() => setReviewing(latest)}
          >
            加载最新记录
          </Button>
          {reviewing === latest && (
            <ConfirmSheet
              title="加载最新记录？"
              message="加载后会替换当前未保存的输入。"
              cancelLabel="继续编辑"
              actionLabel="确认加载"
              onCancel={() => setReviewing(null)}
              onConfirm={() => onReload(latest)}
            />
          )}
        </>
      )}
    </Panel>
  );
}
