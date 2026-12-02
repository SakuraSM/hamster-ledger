import { MONTH_KEY_LENGTH, CENTS_PER_YUAN } from "../constants";
import { useState } from "react";
import {
  Button,
  Card,
  ProgressBar,
  Text,
  TextInput,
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
import { Screen, ErrorMessage, Section } from "../ui/Screen";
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
  const totalBudget = budgets.find((budget) => budget.category === null);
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
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "删除失败");
    }
  }
  return (
    <Screen>
      <Text variant="headlineSmall" accessibilityRole="header">
        花得有余量
      </Text>
      <DateField
        label="预算月份"
        value={month + "-01"}
        onChange={(value) => setMonth(value.slice(0, MONTH_KEY_LENGTH))}
      />
      {totalBudget ? (
        <>
          <Text>本期{totalBudget.remaining >= 0 ? "还可支出" : "已超出"}</Text>
          <Text variant="displaySmall" style={{ fontWeight: "700" }}>
            {amountText(Math.abs(totalBudget.remaining))}
          </Text>
        </>
      ) : null}
      {budgets.map((budget) => (
        <Card key={budget.id} mode="outlined">
          <Card.Content style={{ gap: 10 }}>
            <Text variant="titleMedium">
              {BUDGET_PERIODS[budget.period ?? "monthly"]} ·{" "}
              {isAmountHidden ? "预算" : (budget.category ?? "总预算")} ·{" "}
              {amountText(budget.available)}
            </Text>
            <Text>
              {budget.start} 至 {budget.end}（不含结束日） · 结转{" "}
              {amountText(budget.carried)}
            </Text>
            <Text>
              本期预算 {amountText(budget.amount)} + 上期结转{" "}
              {amountText(budget.carried)} = 可用预算{" "}
              {amountText(budget.available)}
            </Text>
            {!isAmountHidden ? (
              <ProgressBar
                progress={Math.min(1, budget.ratio)}
                color={budget.remaining < 0 ? "#a43222" : undefined}
              />
            ) : null}
            <Text>
              已用 {amountText(budget.spent)} ·{" "}
              {budget.remaining >= 0 ? "剩余" : "超出"}{" "}
              {amountText(Math.abs(budget.remaining))}
            </Text>
            <Button
              onPress={() => {
                setCategory(budget.category ?? "");
                setAmount(String(budget.amount / CENTS_PER_YUAN));
                setPeriod(budget.period ?? "monthly");
                setRollover(budget.rollover ?? false);
                setThreshold(String(budget.alertPercent ?? 80));
              }}
            >
              调整金额
            </Button>
            <Button
              disabled={controller.isSaving}
              onPress={() => void remove(budget.id)}
            >
              删除预算
            </Button>
          </Card.Content>
        </Card>
      ))}
      <Section title="设置预算">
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
        <TextInput
          accessibilityLabel="预算金额（元）"
          mode="outlined"
          label="预算金额（元）"
          keyboardType="decimal-pad"
          value={amount}
          onChangeText={setAmount}
        />
        <TextInput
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
        <ErrorMessage message={error} />
        <ReceiptAction
          loading={controller.isSaving}
          disabled={controller.isSaving}
          onPress={() => void save()}
        >
          保存预算
        </ReceiptAction>
      </Section>
    </Screen>
  );
}
