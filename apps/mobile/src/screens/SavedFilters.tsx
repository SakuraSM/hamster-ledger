import { GroupedFields } from "../ui/Panel";
import { type ReactNode, useState } from "react";
import { View } from "react-native";
import { MIN_TOUCH_TARGET } from "../constants";
import { FormSheet } from "../ui/FormSheet";
import { Button, TextInput, Text, List } from "react-native-paper";
import { useSavedFilters } from "@hamster-ledger/ledger-react";
import {
  KINDS,
  savedTransactionFilterSchema,
  UNASSIGNED_ACCOUNT_FILTER,
  type TransactionFilter,
  type SavedTransactionView,
} from "@hamster-ledger/core";
import { nativeStore } from "../platform/storage";
export function SavedFilters({
  open,
  restoreLast = true,
  onClose,
  onReset,
  count,
  error,
  children,
  onKind,
  bookId,
  filter,
  position,
  isAmountHidden = false,
  onApply,
}: {
  open: boolean;
  restoreLast?: boolean;
  onClose: () => void;
  onReset: () => void;
  count: number;
  error: string;
  children: ReactNode;
  onKind: (value: TransactionFilter["kind"]) => void;
  bookId: string;
  filter: TransactionFilter;
  position: number;
  isAmountHidden?: boolean;
  onApply: (view: SavedTransactionView) => void;
}): React.JSX.Element | null {
  const [name, setName] = useState("");
  const saved = useSavedFilters({
    store: nativeStore,
    restoreLast,
    bookId,
    filter,
    position,
    onApply,
  });
  // Keep restoring and persisting the last view even while the sheet is closed.
  if (!open) return null;
  return (
    <FormSheet
      bottomSheet
      title="筛选账单"
      onClose={onClose}
      footer={
        <View style={{ flexDirection: "row", gap: 10, alignItems: "center" }}>
          <Button
            mode="contained-tonal"
            style={{ flex: 0.7, borderRadius: 14 }}
            onPress={onReset}
            contentStyle={{ minHeight: MIN_TOUCH_TARGET }}
          >
            重置
          </Button>
          <Button
            mode="contained"
            style={{ flex: 1, borderRadius: 14 }}
            onPress={onClose}
            disabled={Boolean(error)}
            contentStyle={{ minHeight: MIN_TOUCH_TARGET }}
          >
            查看 {count} 笔{filter.kind || "账单"}
          </Button>
        </View>
      }
    >
      <List.Accordion
        style={{ backgroundColor: "transparent", paddingVertical: 0 }}
        titleStyle={{ fontSize: 14 }}
        title="常用与保存的筛选"
        left={(props) => <List.Icon {...props} icon="filter-outline" />}
      >
        <Button
          onPress={() =>
            onApply({
              filter: savedTransactionFilterSchema.parse({
                reimbursement: "pending",
              }),
              position: 0,
            })
          }
        >
          待报销
        </Button>
        <Button
          onPress={() =>
            onApply({
              filter: savedTransactionFilterSchema.parse({
                accountId: UNASSIGNED_ACCOUNT_FILTER,
              }),
              position: 0,
            })
          }
        >
          未关联账户
        </Button>
        <TextInput
          label="筛选方案名称"
          accessibilityLabel="筛选方案名称"
          value={name}
          maxLength={40}
          onChangeText={setName}
        />
        <Button
          disabled={!saved.ready || !name.trim()}
          onPress={() => void saved.save(name)}
        >
          保存当前筛选
        </Button>
        {saved.presets.map((item, index) => (
          <Button
            key={item.name}
            onPress={() => onApply({ filter: item.filter, position: 0 })}
            onLongPress={() => void saved.remove(item.name)}
            accessibilityHint="点击应用，长按删除筛选方案"
          >
            {isAmountHidden ? `筛选方案 ${index + 1}` : item.name}
          </Button>
        ))}
        {saved.error && <Text accessibilityRole="alert">{saved.error}</Text>}
      </List.Accordion>
      {error && <Text accessibilityRole="alert">{error}</Text>}
      <Text variant="titleMedium">收支类型</Text>
      <View style={{ flexDirection: "row", gap: 5, flexWrap: "wrap" }}>
        {(["", ...KINDS] as const).map((value) => (
          <Button
            key={value}
            compact
            accessibilityState={{ selected: filter.kind === value }}
            mode={filter.kind === value ? "contained-tonal" : "outlined"}
            contentStyle={{ minHeight: MIN_TOUCH_TARGET }}
            onPress={() => onKind(value)}
          >
            {value || "全部"}
          </Button>
        ))}
      </View>
      <View>
        <GroupedFields.Provider value>{children}</GroupedFields.Provider>
      </View>
    </FormSheet>
  );
}
