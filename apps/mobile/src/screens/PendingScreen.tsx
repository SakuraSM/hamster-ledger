import { ImageBackground, StyleSheet, View } from "react-native";
import { Button, Text, useTheme } from "react-native-paper";
import tokens from "@hamster-ledger/design-tokens/tokens.json";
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
import { useSystemFontScale } from "../hooks/useSystemFontScale";
import paper from "../../assets/receipt-paper.png";
const PENDING_CONTENT_BOTTOM_PADDING = 16;

export interface PendingScreenProps {
  ledger: Ledger;
  onReview: () => void;
  onAi: () => void;
  onPayment: () => void;
  onImport: () => void;
  onLater: () => void;
}
export function PendingScreen({
  ledger,
  onReview,
  onAi,
  onPayment,
  onImport,
  onLater,
}: PendingScreenProps): React.JSX.Element {
  const theme = useTheme();
  const fontScale = useSystemFontScale();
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
  const receiptIcon = record
    ? recordGlyph(record)
    : recordGlyph({
        kind: (receiptKind ?? "支出") as "支出" | "收入" | "转账" | "退款",
        category: category || "待分类",
      });
  const isWarmLight =
    !theme.dark && theme.colors.primary === tokens.color.primary;
  return (
    <View style={styles.fill}>
      <Screen bottomPadding={PENDING_CONTENT_BOTTOM_PADDING}>
        <View style={styles.heading}>
          <View>
            <Text variant="headlineMedium" accessibilityRole="header">
              待处理
            </Text>
            <Text
              variant="bodySmall"
              style={{ color: theme.colors.onSurfaceVariant }}
            >
              账单与草稿 · 核对后入账
            </Text>
          </View>
          <View
            style={[
              styles.countBadge,
              {
                backgroundColor: theme.colors.secondaryContainer,
                borderColor: theme.colors.outlineVariant,
              },
            ]}
          >
            <Text
              variant="titleLarge"
              accessibilityLabel={`${drafts.length + reviews} 项账单和草稿待处理`}
              style={[styles.countNumber, { color: theme.colors.primary }]}
            >
              {String(drafts.length + reviews).padStart(2, "0")}
            </Text>
          </View>
        </View>
        <View style={styles.filters}>
          <Button
            mode="contained-tonal"
            buttonColor={theme.colors.surface}
            textColor={theme.colors.onSurface}
            style={[
              styles.filterChip,
              { borderColor: theme.colors.outlineVariant },
            ]}
            contentStyle={styles.touch}
            onPress={onAi}
          >
            AI 草稿 {drafts.length}
          </Button>
          <Button
            mode="contained-tonal"
            buttonColor={theme.colors.surface}
            textColor={theme.colors.onSurface}
            style={[
              styles.filterChip,
              { borderColor: theme.colors.outlineVariant },
            ]}
            contentStyle={styles.touch}
            onPress={onReview}
          >
            账单核对 {reviews}
          </Button>
          <Button
            mode="contained-tonal"
            buttonColor={theme.colors.surface}
            textColor={theme.colors.onSurface}
            style={[
              styles.filterChip,
              { borderColor: theme.colors.outlineVariant },
            ]}
            contentStyle={styles.touch}
            onPress={onPayment}
          >
            支付通知
          </Button>
        </View>
        {hasPending ? (
          <ImageBackground
            source={theme.dark ? undefined : paper}
            resizeMode="stretch"
            style={[
              styles.paper,
              theme.dark && { backgroundColor: theme.colors.surfaceVariant },
            ]}
          >
            <Text
              variant="bodySmall"
              style={{ color: theme.colors.onSurfaceVariant }}
            >
              {draft
                ? `AI 草稿 · ${TRANSACTION_LABELS[draft.candidate.type]}`
                : "账单核对"}{" "}
              · 未入账
            </Text>
            <View style={styles.merchantRow}>
              {!isHidden && (draft || record) ? (
                <View
                  style={[
                    styles.receiptBadge,
                    { backgroundColor: receiptBadge.bg },
                  ]}
                >
                  <AppIcon
                    name={receiptIcon}
                    size={20}
                    color={receiptBadge.fg}
                  />
                </View>
              ) : null}
              <Text
                variant="headlineSmall"
                accessibilityRole="header"
                style={styles.merchantName}
              >
                {name}
              </Text>
            </View>
            {amount ? (
              <Text variant="displaySmall" style={styles.amount}>
                {amount}
              </Text>
            ) : (
              <Text>存在待核对的账单</Text>
            )}
            {!isHidden && date ? (
              <Text style={{ color: theme.colors.onSurfaceVariant }}>
                {date}
              </Text>
            ) : null}
            {!isHidden && (draft || record) ? (
              <View style={styles.metaList}>
                <View
                  style={[
                    styles.metaRow,
                    { borderTopColor: theme.colors.outlineVariant },
                  ]}
                >
                  <Text style={{ color: theme.colors.onSurfaceVariant }}>
                    分类
                  </Text>
                  <Text style={styles.metaValue} numberOfLines={1}>
                    {category || "待选择"}
                  </Text>
                </View>
                <View
                  style={[
                    styles.metaRow,
                    { borderTopColor: theme.colors.outlineVariant },
                  ]}
                >
                  <Text style={{ color: theme.colors.onSurfaceVariant }}>
                    账户
                  </Text>
                  <Text style={styles.metaValue} numberOfLines={1}>
                    {account || "待选择"}
                  </Text>
                </View>
              </View>
            ) : null}
          </ImageBackground>
        ) : (
          <View style={styles.empty}>
            <Text variant="titleLarge">暂无账单和草稿待核对</Text>
            <Text style={{ color: theme.colors.onSurfaceVariant }}>
              导入账单或添加凭证后，可以在这里查看。
            </Text>
          </View>
        )}
      </Screen>
      <View
        key={fontScale}
        style={[styles.actions, { backgroundColor: theme.colors.background }]}
      >
        <Button
          mode="contained"
          contentStyle={styles.touch}
          buttonColor={isWarmLight ? tokens.color.action : theme.colors.primary}
          textColor={
            isWarmLight ? tokens.color.actionText : theme.colors.onPrimary
          }
          onPress={hasPending ? (draft ? onAi : onReview) : onImport}
        >
          {hasPending ? (draft ? "核对并入账" : "核对这笔账单") : "导入账单"}
        </Button>
        {hasPending ? (
          <Button contentStyle={styles.touch} onPress={onLater}>
            查看总览
          </Button>
        ) : null}
      </View>
    </View>
  );
}
const styles = StyleSheet.create({
  fill: { flex: 1 },
  actions: { paddingHorizontal: 20, paddingBottom: 8 },
  touch: { minHeight: MIN_TOUCH_TARGET },
  heading: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 12,
  },
  countBadge: {
    minWidth: 52,
    height: 44,
    paddingHorizontal: 14,
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: "center",
    justifyContent: "center",
  },
  countNumber: {
    fontWeight: "800",
    fontVariant: ["tabular-nums"],
  },
  filters: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  filterChip: {
    borderRadius: 24,
    borderWidth: StyleSheet.hairlineWidth,
  },
  merchantRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  receiptBadge: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  merchantName: { flex: 1, fontWeight: "700" },
  paper: {
    minHeight: 270,
    paddingHorizontal: 26,
    paddingTop: 26,
    paddingBottom: 42,
    gap: 10,
    borderRadius: 10,
  },
  amount: { fontVariant: ["tabular-nums"] },
  metaList: { marginTop: 6 },
  metaRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 12,
    paddingTop: 10,
    marginTop: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  metaValue: { fontWeight: "600", flexShrink: 1, textAlign: "right" },
  empty: {
    minHeight: 240,
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
  },
});
