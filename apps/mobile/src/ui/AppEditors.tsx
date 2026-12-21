import { useState } from "react";
import {
  cycleMonthForDate,
  saveEntry,
  money,
  type BillRecord,
} from "@hamster-ledger/core";
import type {
  EntryDraft,
  LedgerController,
} from "@hamster-ledger/ledger-react";
import { EntryEditor } from "../screens/EntryEditor";
import { RecordDetail } from "../screens/RecordDetail";
import { RecordMetadataEditor } from "../screens/RecordMetadataEditor";

export interface MobileEditorState {
  record?: BillRecord;
  date?: string;
  initialDraft?: Partial<EntryDraft>;
}
interface AppEditorsProps {
  controller: LedgerController;
  detail: BillRecord | null;
  editor: MobileEditorState | null;
  metadata: BillRecord | null;
  onCloseDetail: () => void;
  onEdit: (record: BillRecord) => void;
  onCloseEditor: () => void;
  onCloseMetadata: () => void;
  onMonth: (month: string) => void;
}
export function AppEditors({
  controller,
  detail,
  editor,
  metadata,
  onCloseDetail,
  onEdit,
  onCloseEditor,
  onCloseMetadata,
  onMonth,
}: AppEditorsProps): React.JSX.Element {
  const [revision, setRevision] = useState(0);
  function reload(current: BillRecord) {
    onCloseEditor();
    onCloseMetadata();
    setRevision((value) => value + 1);
    onEdit(current);
  }
  return (
    <>
      {detail ? (
        <RecordDetail
          controller={controller}
          record={detail}
          onClose={onCloseDetail}
          onEdit={onEdit}
        />
      ) : null}
      {editor ? (
        <EntryEditor
          key={"edit-" + revision}
          onReload={reload}
          bookId={
            controller.books.find((book) => book.id === controller.mode)?.cloud
              ?.id
          }
          onCommit={async (next, date) => {
            await controller.commit(next);
            onMonth(
              cycleMonthForDate(date, next.preferences?.cycleStartDay ?? 1),
            );
            controller.notify("账单已保存。");
          }}
          ledger={controller.ledger}
          record={editor.record}
          initialDraft={editor.initialDraft}
          date={editor.date}
          onClose={onCloseEditor}
          onSave={async (input) => {
            await controller.commit(saveEntry(controller.ledger, input));
            onMonth(
              cycleMonthForDate(
                input.date,
                controller.ledger.preferences?.cycleStartDay ?? 1,
              ),
            );
            controller.notify(
              controller.ledger.preferences?.hideAmounts
                ? "账单已保存"
                : (input.expectedRecord ? "已更新" : "已记") +
                    input.kind +
                    " ¥" +
                    money(input.amount),
            );
          }}
        />
      ) : null}
      {metadata ? (
        <RecordMetadataEditor
          key={"metadata-" + revision}
          onReload={reload}
          record={metadata}
          controller={controller}
          onClose={onCloseMetadata}
        />
      ) : null}
    </>
  );
}
