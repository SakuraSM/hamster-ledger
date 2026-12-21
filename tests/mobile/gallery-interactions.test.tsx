// @vitest-environment jsdom
import type { ReactNode } from "react";
import { cleanup, render, screen, fireEvent } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { createDemoLedger } from "@hamster-ledger/fixtures";
import { DEFAULT_PREFERENCES } from "@hamster-ledger/core";
import { RecordConflictNotice } from "../../apps/mobile/src/screens/RecordConflictNotice";
import { ReportRangePresets } from "../../apps/mobile/src/ui/ReportRangePresets";

const components = vi.hoisted(() => ({
  Button: ({
    children,
    onPress,
  }: {
    children: ReactNode;
    onPress: () => void;
  }) => <button onClick={onPress}>{children}</button>,
  Container: ({ children }: { children: ReactNode }) => <div>{children}</div>,
}));
vi.mock("react-native", () => ({
  View: components.Container,
  Pressable: components.Button,
}));
vi.mock("react-native-paper", () => ({
  useTheme: () => ({ colors: {} }),
  Text: components.Container,
  Button: components.Button,
}));
vi.mock("../../apps/mobile/src/ui/FormSheet", () => ({
  ConfirmSheet: ({
    onConfirm,
    onCancel,
  }: {
    onConfirm: () => void;
    onCancel: () => void;
  }) => (
    <div role="dialog">
      <button onClick={onConfirm}>确认加载</button>
      <button onClick={onCancel}>继续编辑</button>
    </div>
  ),
}));
afterEach(cleanup);

it("preserves edits unless the user explicitly confirms loading the reviewed snapshot", () => {
  const ledger = createDemoLedger();
  const record = ledger.records[0];
  const latest = {
    ...record,
    merchant: "新版商户",
    description: "新版备注",
    amount: 3222,
  };
  const reload = vi.fn();
  const form = (current: typeof latest, hidden = false) => (
    <RecordConflictNotice
      record={record}
      onReload={reload}
      ledger={{
        ...ledger,
        records: [current],
        preferences: { ...DEFAULT_PREFERENCES, hideAmounts: hidden },
      }}
    />
  );
  const view = render(form(record));
  expect(view.container.textContent).toBe("");
  view.rerender(form(latest));
  expect(view.container.textContent).toContain("新版商户");
  fireEvent.click(screen.getByText("加载最新记录"));
  fireEvent.click(screen.getByText("继续编辑"));
  expect(reload).not.toHaveBeenCalled();
  fireEvent.click(screen.getByText("加载最新记录"));
  const newer = { ...latest, amount: 8812 };
  view.rerender(form(newer, true));
  expect(screen.queryByRole("dialog")).toBeNull();
  expect(view.container.textContent).not.toMatch(/新版商户|新版备注|88.12/);
  fireEvent.click(screen.getByText("加载最新记录"));
  fireEvent.click(screen.getByText("确认加载"));
  expect(reload).toHaveBeenCalledExactlyOnceWith(newer);
});

it("keeps period presets aligned to the book's start day across the year boundary", () => {
  const change = vi.fn();
  render(
    <ReportRangePresets
      today="2026-01-15"
      start="2025-12-20"
      end="2026-01-19"
      cycleStartDay={20}
      onChange={change}
    />,
  );
  for (const [key, first, last] of [
    ["本账期", "2025-12-20", "2026-01-19"],
    ["近 3 期", "2025-10-20", "2026-01-19"],
    ["近 6 期", "2025-07-20", "2026-01-19"],
    ["全年", "2026-01-01", "2026-12-31"],
  ]) {
    fireEvent.click(screen.getByText(key));
    expect(change).toHaveBeenLastCalledWith(first, last);
  }
});
