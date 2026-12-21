import { StyleSheet, View } from "react-native";
import { Button, Text, useTheme } from "react-native-paper";
import {
  pendingReviewCount,
  pendingPreviewRecord,
  resolveAssetAccount,
  signedMoney,
  TRANSACTION_LABELS,
  type Ledger,
} from "@hamster-ledger/core";
import { HIDDEN_AMOUNT, MIN_TOUCH_TARGET } from "../constants";
import { Screen } from "../ui/Screen";
import { AppIcon } from "../ui/Icons";
import { categoryStyle, recordGlyph } from "../ui/category-glyphs";
import { DailySummary, RecentBills, type DailyActions } from "./DailySummary";
const PENDING_CONTENT_BOTTOM_PADDING = 16;

export interface PendingScreenProps {
  ledger: Ledger;
  onReview: () => void;
  onAi: () => void;
  onPayment: () => void;
  onImport: () => void;
  onLater: () => void;
  dashboard?: DailyActions;
}
export function PendingScreen({
  ledger,
  onReview,
  onAi,
  onPayment,
  onImport,
  onLater,
  dashboard,
}: PendingScreenProps): React.JSX.Element {
  const theme = useTheme();
  const drafts = (ledger.aiDrafts ?? []).filter(
    (draft) => draft.state === "pending",
  );
  const reviews = pendingReviewCount(ledger);
  const draft = drafts[0];
  const record = pendingPreviewRecord(ledger);
  const isHidden = Boolean(ledger.preferences?.hideAmounts);
  const name = isHidden
    ? "待核对账单"
    : draft
      ? draft.candidate.merchant || "交易对象待确认"
      : record?.merchant || "待核对账单";
  const date = draft ? draft.candidate.date : record?.date;
  const category = draft ? draft.candidate.category : record?.category;
  const amount = isHidden
    ? HIDDEN_AMOUNT
    : draft
      ? `${draft.candidate.currency} ${draft.candidate.amount || "金额待填写"}`
      : record
        ? signedMoney(record)
        : "";
  const account = draft
    ? ledger.accounts.find((item) => item.id === draft.candidate.accountId)
        ?.name
    : record
      ? resolveAssetAccount(record, ledger.accounts)?.name
      : undefined;
  const hasPending = Boolean(draft || record || reviews);
  const receiptKind = draft
    ? TRANSACTION_LABELS[draft.candidate.type]
    : record?.kind;
  const receiptBadge = categoryStyle(
    category || "待分类",
    receiptKind,
    theme.dark,
  );
  const receiptIcon =
    !draft && record
      ? recordGlyph(record)
      : recordGlyph({
          kind: (receiptKind ?? "支出") as "支出" | "收入" | "转账" | "退款",
          category: category || "待分类",
        });
  const pendingCount = drafts.length + reviews;
  return (
    <Screen bottomPadding={PENDING_CONTENT_BOTTOM_PADDING}>
      {dashboard && (
        <DailySummary
          ledger={ledger}
          {...dashboard}
          onOverview={onLater}
          onImport={onImport}
        />
      )}
      <View style={[styles.queue, { backgroundColor: theme.colors.surface }]}>
        <View style={styles.row}>
          <View style={styles.heading}>
            <Text
              variant="titleMedium"
              accessibilityRole="header"
              style={styles.bold}
            >
              待处理
            </Text>
            {pendingCount > 0 && (
              <Text
                variant="labelMedium"
                accessibilityLabel={`${pendingCount} 项账单和草稿待处理`}
                style={[
                  styles.count,
                  {
                    backgroundColor: theme.colors.secondaryContainer,
                    color: theme.colors.primary,
                  },
                ]}
              >
                {pendingCount}
              </Text>
            )}
          </View>
          <Button
            compact
            icon="bell-outline"
            contentStyle={styles.touch}
            onPress={onPayment}
          >
            支付通知
          </Button>
        </View>
        {hasPending ? (
          <View
            style={[
              styles.invoice,
              { borderColor: theme.colors.outlineVariant },
            ]}
          >
            <View style={styles.row}>
              {!isHidden && (draft || record) && (
                <View
                  style={[styles.badge, { backgroundColor: receiptBadge.bg }]}
                >
                  <AppIcon
                    name={receiptIcon}
                    size={21}
                    color={receiptBadge.fg}
                  />
                </View>
              )}
              <View style={styles.name}>
                <Text
                  variant="titleMedium"
                  numberOfLines={2}
                  style={styles.bold}
                >
                  {name}
                </Text>
                <Text
                  variant="bodySmall"
                  style={{ color: theme.colors.onSurfaceVariant }}
                >
                  {draft
                    ? `AI 草稿 · ${TRANSACTION_LABELS[draft.candidate.type]}`
                    : "账单核对"}{" "}
                  · 未入账
                </Text>
              </View>
              <Text
                variant="titleLarge"
                numberOfLines={1}
                adjustsFontSizeToFit
                style={styles.amount}
              >
                {amount || "待核对"}
              </Text>
            </View>
            {!isHidden && (draft || record) && (
              <Text
                variant="bodySmall"
                numberOfLines={2}
                style={{ color: theme.colors.onSurfaceVariant }}
              >
                {[date?.slice(0, 16), category, account || "未选账户"]
                  .filter(Boolean)
                  .join("  ·  ")}
              </Text>
            )}
          </View>
        ) : (
          <View style={styles.empty}>
            <AppIcon name="check" size={18} color={theme.colors.primary} />
            <Text style={{ color: theme.colors.onSurfaceVariant }}>
              暂无账单和草稿待核对
            </Text>
          </View>
        )}
        <View style={styles.actions}>
          {!draft && (
            <Button
              compact
              icon="text-box-search-outline"
              onPress={onAi}
              contentStyle={styles.touch}
            >
              AI 草稿
            </Button>
          )}
          {(draft || !hasPending) && (
            <Button
              compact
              icon="receipt"
              onPress={onReview}
              contentStyle={styles.touch}
            >
              账单核对{reviews ? " · " + reviews : ""}
            </Button>
          )}
          {hasPending && (
            <Button
              mode="contained"
              compact
              contentStyle={styles.review}
              onPress={draft ? onAi : onReview}
            >
              {draft ? "核对并入账" : "核对这笔账单"}
            </Button>
          )}
          {!dashboard && (
            <Button contentStyle={styles.touch} onPress={onLater}>
              查看总览
            </Button>
          )}
        </View>
      </View>
      {dashboard && (
        <RecentBills
          ledger={ledger}
          month={dashboard.month}
          onRecord={dashboard.onRecord}
          onBills={dashboard.onBills}
        />
      )}
    </Screen>
  );
}
const styles = StyleSheet.create({
  queue: { borderRadius: 18, paddingHorizontal: 16, paddingBottom: 6 },
  heading: { flexDirection: "row", alignItems: "center", gap: 8 },
  bold: { fontWeight: "700" },
  count: {
    minWidth: 24,
    textAlign: "center",
    borderRadius: 9,
    paddingHorizontal: 6,
    paddingVertical: 2,
    overflow: "hidden",
    fontWeight: "700",
  },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 10,
  },
  invoice: {
    gap: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderBottomWidth: StyleSheet.hairlineWidth,
    paddingVertical: 12,
  },
  badge: {
    width: 40,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 14,
  },
  name: { flex: 1, gap: 3 },
  amount: { maxWidth: "49%", fontWeight: "700", fontVariant: ["tabular-nums"] },
  actions: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    justifyContent: "space-between",
    columnGap: 4,
    marginTop: 4,
  },
  touch: { minHeight: MIN_TOUCH_TARGET },
  review: { minHeight: MIN_TOUCH_TARGET, paddingHorizontal: 8 },
  empty: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingVertical: 10,
  },
});
