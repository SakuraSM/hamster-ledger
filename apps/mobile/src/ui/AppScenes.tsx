import type { BillRecord } from "@hamster-ledger/core";
import type { LedgerController } from "@hamster-ledger/ledger-react";
import { AssetsScreen } from "../screens/AssetsScreen";
import { PendingScreen } from "../screens/PendingScreen";
import { TransactionsScreen } from "../screens/TransactionsScreen";
import type { AppTool } from "./AuxiliaryPages";

export function AppScenes({
  route,
  month,
  onMonth,
  onBills,
  billRequest,
  controller,
  onRecord,
  onReview,
  onBudget,
  onOpen,
}: {
  route: { key: string };
  month: string;
  onMonth: (value: string) => void;
  onBills: () => void;
  billRequest: number;
  onBudget: (month: string) => void;
  controller: LedgerController;
  onRecord: (record: BillRecord) => void;
  onReview: () => void;
  onOpen: (tool: AppTool) => void;
}): React.JSX.Element {
  const pages: Record<string, React.JSX.Element> = {
    overview: (
      <PendingScreen
        ledger={controller.ledger}
        onReview={onReview}
        onAi={() => onOpen("ai")}
        onPayment={() => onOpen("payment-inbox")}
        onImport={() => onOpen("import")}
        onLater={() => onOpen("overview-home")}
        dashboard={{ month, onMonth, onBills, onRecord, onOpen }}
      />
    ),
    records: (
      <TransactionsScreen
        activeMonth={month}
        startInPeriod={billRequest > 0}
        key={`${controller.mode}:${billRequest}`}
        controller={controller}
        onRecord={onRecord}
      />
    ),
    assets: (
      <AssetsScreen
        onBudget={onBudget}
        key={controller.mode}
        controller={controller}
        onRecord={onRecord}
      />
    ),
  };
  return pages[route.key];
}
