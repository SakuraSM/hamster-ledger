import { AmountText } from "../ui/AmountText";
import { recordAmountTone } from "../ui/amount-tones";
import { RecordAttachments } from "./RecordAttachments";
import { TransactionFacts } from "./TransactionFacts";
import { ReceiptAction } from "./ReceiptAction";
import { useState } from "react";
import { Button, Text, Chip, useTheme } from "react-native-paper";
import { StyleSheet, View } from "react-native";
import {
  deleteEntry,
  restoreEntry,
  signedMoney,
  type BillRecord,
} from "@hamster-ledger/core";
import type { LedgerController } from "@hamster-ledger/ledger-react";
import { FormSheet, ConfirmSheet } from "../ui/FormSheet";
import { ErrorMessage, styles } from "../ui/Screen";
import { MIN_TOUCH_TARGET } from "../constants";
interface RecordDetailProps {
  controller: LedgerController;
  record: BillRecord;
  onClose: () => void;
  onEdit: (record: BillRecord) => void;
}
export function RecordDetail({
  controller,
  record,
  onClose,
  onEdit,
}: RecordDetailProps): React.JSX.Element {
  const [pendingRemoval, setPendingRemoval] = useState<BillRecord | null>(null);
  const [showOriginal, setShowOriginal] = useState(false);
  const [error, setError] = useState("");
  const theme = useTheme();
  const current =
    controller.ledger.records.find((item) => item.id === record.id) ?? record;
  const isAmountHidden = Boolean(controller.ledger.preferences?.hideAmounts);
  async function applyRemoval(): Promise<void> {
    setPendingRemoval(null);
    try {
      if (
        pendingRemoval !==
        controller.ledger.records.find((item) => item.id === current.id)
      )
        throw new Error("账单已更新，请核对后重试。");
      await controller.commit(
        current.isDeleted
          ? restoreEntry(controller.ledger, current.id)
          : deleteEntry(controller.ledger, current.id),
      );
      onClose();
      controller.notify(
        current.isDeleted ? "已恢复账单" : "已移入回收站，关联流水一并保留",
      );
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "操作失败");
    }
  }
  const accountLabel =
    controller.ledger.accounts.find(
      (account) => account.id === current.accountId,
    )?.name ||
    current.account ||
    "未关联";
  const transferTargetLabel = current.transferToAccountId
    ? (controller.ledger.accounts.find(
        (account) => account.id === current.transferToAccountId,
      )?.name ?? "已归档账户")
    : null;
  const detailRows = isAmountHidden
    ? [{ label: "交易时间", value: current.date }]
    : [
        { label: "交易时间", value: current.date },
        { label: "分类", value: current.category },
        { label: "收付款账户", value: accountLabel },
        ...(transferTargetLabel
          ? [{ label: "转入账户", value: transferTargetLabel }]
          : []),
        { label: "备注", value: current.description || "无" },
        { label: "标签", value: current.tags?.join("、") || "无" },
      ];
  return (
    <FormSheet
      footer={
        <>
          <ErrorMessage message={error} />
          <View
            style={{
              flexDirection: "row-reverse",
              alignItems: "center",
              gap: 8,
            }}
          >
            {!current.isDeleted ? (
              <View style={{ flex: 1 }}>
                <ReceiptAction onPress={() => onEdit(current)}>
                  编辑账单
                </ReceiptAction>
              </View>
            ) : null}
            <Button
              style={{ flex: current.isDeleted ? 1 : undefined }}
              textColor={
                current.isDeleted ? theme.colors.primary : theme.colors.error
              }
              mode="outlined"
              contentStyle={{ minHeight: MIN_TOUCH_TARGET }}
              disabled={controller.isSaving}
              onPress={() => setPendingRemoval(current)}
            >
              {current.isDeleted ? "恢复账单" : "移入回收站"}
            </Button>
          </View>
        </>
      }
      title="账单详情"
      onClose={onClose}
    >
      {pendingRemoval && (
        <ConfirmSheet
          title={pendingRemoval.isDeleted ? "恢复账单？" : "移入回收站？"}
          message={
            pendingRemoval.isDeleted
              ? "恢复后，这笔账单会按原来的入账状态参与统计。"
              : "同一笔交易的关联流水也会移入回收站，之后可以恢复。"
          }
          actionLabel={pendingRemoval.isDeleted ? "确认恢复" : "移入回收站"}
          destructive={!pendingRemoval.isDeleted}
          onCancel={() => setPendingRemoval(null)}
          busy={controller.isSaving}
          onConfirm={() => void applyRemoval()}
        />
      )}
      <View
        style={[
          detailStyles.card,
          {
            backgroundColor: theme.colors.surface,
            borderColor: theme.colors.outlineVariant,
          },
        ]}
      >
        <Text
          variant="bodySmall"
          style={{ color: theme.colors.onSurfaceVariant }}
        >
          {current.status === "confirmed"
            ? "已入账"
            : current.status === "pending"
              ? "待确认"
              : "重复记录"}{" "}
          · {current.source}
        </Text>
        <Text variant="titleLarge" style={detailStyles.merchant}>
          {isAmountHidden ? "金额已隐藏" : current.merchant}
        </Text>
        <AmountText
          variant="displaySmall"
          amount={current.amount}
          tone={recordAmountTone(current)}
          isMuted={isAmountHidden}
        >
          {isAmountHidden ? "••••" : signedMoney(current)}
        </AmountText>
        <View style={styles.row}>
          <Chip>{current.kind}</Chip>
          {!isAmountHidden ? <Chip>{current.category}</Chip> : null}
        </View>
      </View>
      <View
        style={[
          detailStyles.card,
          detailStyles.rowsCard,
          {
            backgroundColor: theme.colors.surface,
            borderColor: theme.colors.outlineVariant,
          },
        ]}
      >
        {detailRows.map((row, index) => (
          <View
            key={row.label}
            style={[
              detailStyles.row,
              index > 0 && {
                borderTopWidth: StyleSheet.hairlineWidth,
                borderTopColor: theme.colors.outlineVariant,
              },
            ]}
          >
            <Text style={{ color: theme.colors.onSurfaceVariant }}>
              {row.label}
            </Text>
            <Text style={detailStyles.value}>{row.value}</Text>
          </View>
        ))}
      </View>
      {!isAmountHidden ? (
        <>
          <RecordAttachments controller={controller} recordId={current.id} />
          <TransactionFacts
            record={current}
            ledger={controller.ledger}
            bookId={
              controller.books.find((book) => book.id === controller.mode)
                ?.cloud?.id
            }
          />
          {Object.keys(current.raw).length ? (
            <>
              <Button
                icon="receipt"
                contentStyle={{ minHeight: 48 }}
                mode="contained-tonal"
                onPress={() => setShowOriginal(true)}
              >
                查看原始流水
              </Button>
              {showOriginal && (
                <FormSheet
                  title="原始流水"
                  onClose={() => setShowOriginal(false)}
                >
                  <View
                    style={[
                      detailStyles.rawCard,
                      { backgroundColor: theme.colors.surfaceVariant },
                    ]}
                  >
                    {Object.entries(current.raw).map(([name, value]) => (
                      <View key={name} style={detailStyles.rawRow}>
                        <Text
                          variant="bodySmall"
                          style={{ color: theme.colors.onSurfaceVariant }}
                        >
                          {name}
                        </Text>
                        <Text
                          variant="bodySmall"
                          selectable
                          style={detailStyles.value}
                        >
                          {value}
                        </Text>
                      </View>
                    ))}
                  </View>
                </FormSheet>
              )}
            </>
          ) : null}
        </>
      ) : (
        <Text style={{ color: theme.colors.onSurfaceVariant }}>
          金额、原始流水与凭证已隐藏；编辑时可核对完整信息。
        </Text>
      )}
    </FormSheet>
  );
}
const detailStyles = StyleSheet.create({
  card: {
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 16,
    gap: 8,
  },
  rowsCard: { paddingVertical: 6, gap: 0 },
  merchant: { fontWeight: "700" },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    gap: 12,
    minHeight: 48,
    paddingVertical: 12,
  },
  value: { flexShrink: 1, textAlign: "right" },
  rawCard: { borderRadius: 12, padding: 12, gap: 6 },

  rawRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    gap: 12,
  },
});
