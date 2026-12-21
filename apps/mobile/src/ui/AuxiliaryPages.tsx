import type { BillRecord } from "@hamster-ledger/core";
import type { LedgerController } from "@hamster-ledger/ledger-react";
import type { NativeSyncController } from "../hooks/useNativeSync";
import { OverviewScreen } from "../screens/OverviewScreen";
import { ReportsScreen } from "../screens/ReportsScreen";
import { ToolPage } from "../screens/ToolPage";
import {
  ToolsScreen,
  TOOLS,
  type ToolPage as ToolPageName,
} from "../screens/ToolsScreen";

export type AppTool =
  ToolPageName | "tools-home" | "overview-home" | "reports-home";
interface AuxiliaryPagesProps {
  tool: AppTool;
  controller: LedgerController;
  sync: NativeSyncController;
  month: string;
  onMonth: (month: string) => void;
  onRecord: (record: BillRecord) => void;
  onReimburse?: (record: BillRecord) => void;
  onReview: () => void;
  onAssets: () => void;
  onAdd: (date: string) => void;
  onOpen: (tool: AppTool) => void;
}
export function auxiliaryPageTitle(tool: AppTool): string {
  if (tool === "overview-home") return "收支总览";
  if (tool === "reports-home") return "收支报表";
  if (tool === "tools-home") return "工具";
  return TOOLS.find((item) => item.key === tool)?.title ?? "更多功能";
}
export function AuxiliaryPages({
  tool,
  controller,
  sync,
  month,
  onMonth,
  onRecord,
  onReimburse,
  onReview,
  onAssets,
  onAdd,
  onOpen,
}: AuxiliaryPagesProps): React.JSX.Element {
  if (tool === "tools-home")
    return (
      <ToolsScreen
        bookName={
          controller.books.find((book) => book.id === controller.mode)?.name
        }
        onSelect={onOpen}
        ledger={controller.ledger}
        onAssets={onAssets}
        onOverview={() => onOpen("overview-home")}
        onReports={() => onOpen("reports-home")}
        storageDescription={
          controller.network?.isConnected
            ? "家庭联网账本 · 断网时仅可查看缓存"
            : sync.link
              ? "个人同步账本 · 前台尝试同步"
              : "本机账本 · 未连接同步"
        }
      />
    );
  if (tool === "overview-home")
    return (
      <OverviewScreen
        ledger={controller.ledger}
        month={month}
        onMonth={onMonth}
        isDemo={controller.mode === "demo"}
        onRecord={onRecord}
        onReview={onReview}
        onAssets={onAssets}
      />
    );
  if (tool === "reports-home")
    return (
      <ReportsScreen
        onBudget={() => onOpen("budgets")}
        key={controller.mode}
        ledger={controller.ledger}
        month={month}
        onRecord={onRecord}
        onReimburse={onReimburse}
        bookId={
          controller.books.find((book) => book.id === controller.mode)?.cloud
            ?.id
        }
      />
    );
  return (
    <ToolPage
      month={month}
      key={`${controller.mode}:${tool}`}
      page={tool}
      sync={sync}
      controller={controller}
      onRecord={onRecord}
      onAdd={onAdd}
      onReview={onReview}
    />
  );
}
