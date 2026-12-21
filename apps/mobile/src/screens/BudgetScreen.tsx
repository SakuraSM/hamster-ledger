import { LabeledField } from "../ui/LabeledField";
import { View } from "react-native";
import { BalanceSurface, MoneyHeadline } from "../ui/BalanceSurface";
import { FormSheet } from "../ui/FormSheet";
import { AppIcon } from "../ui/Icons";
import {
  categoryGlyph,
  categoryStyle,
  heroCardColors,
} from "../ui/category-glyphs";
import { Panel } from "../ui/Panel";
import { MONTH_KEY_LENGTH, CENTS_PER_YUAN } from "../constants";
import { useState } from "react";
import {
  Button,
  useTheme,
  ProgressBar,
  Text,
  Checkbox,
} from "react-native-paper";
import {
  BUDGET_PERIODS,
  type Budget,
  budgetProgress,
  categoryNames,
  money,
  saveBudget,
} from "@hamster-ledger/core";
import { parseAmount } from "@hamster-ledger/importers";
import type { LedgerController } from "@hamster-ledger/ledger-react";
import { Screen, ErrorMessage } from "../ui/Screen";
import { ChoiceField } from "../ui/ChoiceField";
import { DateField } from "../ui/DateField";
import { localNow, newEntityId } from "../platform/runtime";
import { ReceiptAction } from "./ReceiptAction";
interface BudgetScreenProps {
  initialMonth?: string;
  controller: LedgerController;
}
export function BudgetScreen({
  controller,
  initialMonth,
}: BudgetScreenProps): React.JSX.Element {
  const theme = useTheme(),
    hero = heroCardColors(theme);
  const [showEditor, setShowEditor] = useState(false);
  const [month, setMonth] = useState(
    initialMonth ?? localNow().slice(0, MONTH_KEY_LENGTH),
  );
  const [category, setCategory] = useState("");
  const [amount, setAmount] = useState("");
  const [period, setPeriod] =
    useState<NonNullable<Budget["period"]>>("monthly");
  const [rollover, setRollover] = useState(false);
  const [threshold, setThreshold] = useState("80");
  const [error, setError] = useState("");
  const isAmountHidden = Boolean(controller.ledger.preferences?.hideAmounts);
  const amountText = (minor: number): string =>
    isAmountHidden ? "••••" : `¥${money(minor)}`;
  const budgets = budgetProgress(controller.ledger, month);
  const totalBudget = budgets.find(
    (budget) =>
      budget.category === null && (budget.period ?? "monthly") === "monthly",
  );
  function editBudget(budget?: (typeof budgets)[number]) {
    setCategory(budget?.category ?? "");
    setAmount(budget ? String(budget.amount / CENTS_PER_YUAN) : "");
    setPeriod(budget?.period ?? "monthly");
    setRollover(budget?.rollover ?? false);
    setThreshold(String(budget?.alertPercent ?? 80));
    setError("");
    setShowEditor(true);
  }
  async function save(): Promise<void> {
    const cents = parseAmount(amount);
    if (cents === null || cents <= 0) {
      setError("预算金额需大于零，最多两位小数。");
      return;
    }
    try {
      await controller.commit(
        saveBudget(controller.ledger, {
          id: newEntityId(),
          month,
          category: category || null,
          amount: cents,
          period,
          rollover,
          alertPercent: Number(threshold),
        }),
      );
      setShowEditor(false);
      setAmount("");
      setError("");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "保存预算失败");
    }
  }
  async function remove(id: string): Promise<void> {
    try {
      await controller.commit({
        ...controller.ledger,
        budgets: controller.ledger.budgets?.filter(
          (budget) => budget.id !== id,
        ),
      });
      controller.notify("预算已删除，可撤销本次修改。");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "删除失败");
    }
  }
  return (
    <View style={{ flex: 1 }}>
      <Screen>
        <BalanceSurface style={{ gap: 8, paddingTop: 8 }}>
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            <Text style={{ color: hero.muted }}>
              {!totalBudget
                ? "本月总预算"
                : totalBudget.remaining >= 0
                  ? "本月还可支出"
                  : "本月已超出"}
            </Text>
            <DateField
              compact
              label="预算月份"
              value={month + "-01"}
              onChange={(date) => {
                setMonth(date.slice(0, MONTH_KEY_LENGTH));
                setError("");
              }}
            />
          </View>
          {totalBudget ? (
            <>
              <MoneyHeadline
                color={hero.ink}
                value={amountText(Math.abs(totalBudget.remaining))}
              />
              {!isAmountHidden && (
                <ProgressBar
                  style={{
                    height: 8,
                    borderRadius: 4,
                    backgroundColor: hero.divider,
                  }}
                  color={hero.accent}
                  progress={Math.max(0, Math.min(1, totalBudget.ratio))}
                />
              )}
              <View
                style={{
                  flexDirection: "row",
                  justifyContent: "space-between",
                  flexWrap: "wrap",
                  gap: 6,
                }}
              >
                <Text variant="bodySmall" style={{ color: hero.muted }}>
                  已用 {amountText(totalBudget.spent)}
                </Text>
                <Text variant="bodySmall" style={{ color: hero.muted }}>
                  可用预算 {amountText(totalBudget.available)}
                </Text>
              </View>
            </>
          ) : (
            <Text variant="titleLarge" style={{ color: hero.ink }}>
              尚未设置
            </Text>
          )}
        </BalanceSurface>
        {!showEditor && <ErrorMessage message={error} />}
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <Text variant="titleMedium">预算明细</Text>
          {totalBudget && (
            <Button compact onPress={() => editBudget(totalBudget)}>
              调整金额
            </Button>
          )}
        </View>
        <Panel style={{ gap: 0, paddingVertical: 0 }}>
          {budgets.map((budget) => {
            const name = isAmountHidden
              ? "预算"
              : (budget.category ?? "总预算");
            const tone = categoryStyle(name, "支出", theme.dark);
            return (
              <View
                key={budget.id}
                style={{
                  gap: 8,
                  paddingVertical: 10,
                  borderBottomWidth: 1,
                  borderColor: theme.colors.outlineVariant,
                }}
              >
                <View
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    gap: 10,
                  }}
                >
                  <View
                    style={{
                      borderRadius: 11,
                      padding: 8,
                      backgroundColor: tone.bg,
                    }}
                  >
                    <AppIcon
                      name={
                        budget.category && !isAmountHidden
                          ? categoryGlyph(name)
                          : "atlas-budget"
                      }
                      size={20}
                      color={tone.fg}
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text variant="titleMedium">{name}</Text>
                    <Text
                      variant="bodySmall"
                      style={{ color: theme.colors.onSurfaceVariant }}
                    >
                      {BUDGET_PERIODS[budget.period ?? "monthly"]}
                    </Text>
                  </View>
                  <Text
                    variant="titleMedium"
                    style={{ fontVariant: ["tabular-nums"] }}
                  >
                    {amountText(budget.spent)}
                  </Text>
                </View>
                {!isAmountHidden && (
                  <ProgressBar
                    style={{
                      height: 7,
                      borderRadius: 4,
                      backgroundColor: theme.colors.surfaceVariant,
                    }}
                    progress={Math.max(0, Math.min(1, budget.ratio))}
                    color={
                      budget.remaining < 0
                        ? theme.colors.error
                        : budget.ratio >= (budget.alertPercent ?? 80) / 100
                          ? "#e9a25d"
                          : "#54a18f"
                    }
                  />
                )}
                <View
                  style={{
                    flexDirection: "row",
                    justifyContent: "space-between",
                    gap: 6,
                    flexWrap: "wrap",
                  }}
                >
                  <Text variant="bodySmall">
                    预算 {amountText(budget.available)}
                  </Text>
                  <Text variant="bodySmall">
                    {budget.remaining >= 0 ? "剩余" : "超出"}{" "}
                    {amountText(Math.abs(budget.remaining))}
                  </Text>
                </View>
                {!!budget.carried && !isAmountHidden && (
                  <Text variant="bodySmall">
                    含上期结转 {amountText(budget.carried)}
                  </Text>
                )}
                <View
                  style={{ flexDirection: "row", justifyContent: "flex-end" }}
                >
                  {budget !== totalBudget && (
                    <Button compact onPress={() => editBudget(budget)}>
                      调整金额
                    </Button>
                  )}
                  <Button
                    compact
                    textColor={theme.colors.error}
                    disabled={controller.isSaving}
                    onPress={() => void remove(budget.id)}
                  >
                    删除预算
                  </Button>
                </View>
              </View>
            );
          })}
          {!budgets.length && (
            <Text
              style={{
                paddingVertical: 24,
                textAlign: "center",
                color: theme.colors.onSurfaceVariant,
              }}
            >
              设置总预算或分类预算后，可在这里查看进度。
            </Text>
          )}
        </Panel>
      </Screen>
      <View style={{ padding: 14, backgroundColor: theme.colors.surface }}>
        <ReceiptAction icon="plus" onPress={() => editBudget()}>
          设置预算
        </ReceiptAction>
      </View>
      {showEditor && (
        <FormSheet
          bottomSheet
          title="设置预算"
          onClose={() => setShowEditor(false)}
          footer={
            <>
              <ErrorMessage message={error} />
              <ReceiptAction
                loading={controller.isSaving}
                disabled={controller.isSaving}
                onPress={() => void save()}
              >
                保存预算
              </ReceiptAction>
            </>
          }
        >
          <ChoiceField
            label="预算范围"
            value={category}
            options={[
              { value: "", label: "总预算" },
              ...categoryNames(controller.ledger, "支出").map((value) => ({
                value,
                label: value,
              })),
            ]}
            onChange={setCategory}
          />
          <ChoiceField
            label="预算周期"
            value={period}
            options={Object.entries(BUDGET_PERIODS).map(([value, label]) => ({
              value,
              label,
            }))}
            onChange={(value) => setPeriod(value as typeof period)}
          />
          <LabeledField
            accessibilityLabel="预算金额（元）"
            mode="outlined"
            label="预算金额（元）"
            keyboardType="decimal-pad"
            value={amount}
            onChangeText={setAmount}
          />
          <LabeledField
            accessibilityLabel="提醒阈值（1–100%）"
            mode="outlined"
            label="提醒阈值（1–100%）"
            value={threshold}
            onChangeText={setThreshold}
            keyboardType="number-pad"
          />
          <Checkbox.Item
            label="结转上期未使用预算"
            status={rollover ? "checked" : "unchecked"}
            onPress={() => setRollover(!rollover)}
          />
        </FormSheet>
      )}
    </View>
  );
}
