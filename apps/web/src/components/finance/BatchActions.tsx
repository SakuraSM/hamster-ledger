import { useState } from "react";
import { Button } from "@mantine/core";
import { categoryDefinitions, type Ledger } from "@hamster-ledger/core";
import type { BatchController } from "@hamster-ledger/ledger-react";
import { Choice } from "../../ui/Choice";
export function BatchActions({
  ledger,
  batch,
  onSelectAll,
}: {
  ledger: Ledger;
  batch: BatchController;
  onSelectAll: () => void;
}): React.JSX.Element {
  const [category, setCategory] = useState(""),
    [confirmDelete, setConfirmDelete] = useState(false);
  return (
    <div
      className="batch-actions"
      role="group"
      aria-label="批量整理账单"
      data-active={batch.selected.length ? "true" : undefined}
    >
      <div className="batch-toolbar">
        <div className="batch-selection">
          <Button
            variant="subtle"
            onClick={onSelectAll}
            disabled={batch.isBusy}
          >
            选择当前筛选结果
          </Button>
          <span className="batch-count" aria-live="polite">
            已选 <b>{batch.selected.length}</b> 笔
          </span>
          <Button
            variant="subtle"
            onClick={() => {
              batch.clear();
              setConfirmDelete(false);
            }}
            disabled={!batch.selected.length || batch.isBusy}
          >
            清空选择
          </Button>
        </div>
        <div className="batch-operations">
          <Choice
            aria-label="批量修改分类"
            placeholder="批量修改分类"
            value={category}
            onChange={setCategory}
          >
            <option value="">批量修改分类</option>
            {[
              ...new Set(
                categoryDefinitions(ledger)
                  .filter((item) => !item.isArchived)
                  .map((item) => item.name),
              ),
            ].map((name) => (
              <option key={name}>{name}</option>
            ))}
          </Choice>
          <Button
            variant="outline"
            disabled={!category || !batch.selected.length || batch.isBusy}
            onClick={() => void batch.apply("category", category)}
          >
            应用分类
          </Button>
          <Button
            color="red"
            variant="subtle"
            disabled={!batch.selected.length || batch.isBusy}
            onClick={() => setConfirmDelete(true)}
          >
            批量删除
          </Button>
        </div>
      </div>
      {batch.hiddenCount ? (
        <p role="status">
          有 {batch.hiddenCount}{" "}
          笔已选账单不在当前筛选结果中，批量操作仍会包含它们。
          <Button
            variant="subtle"
            disabled={batch.isBusy}
            onClick={() => {
              batch.retainVisible();
              setConfirmDelete(false);
            }}
          >
            仅保留当前结果中的选择
          </Button>
        </p>
      ) : null}
      {confirmDelete && batch.selected.length ? (
        <p role="alert">
          将把已选 {batch.selected.length}{" "}
          笔及其关联原始流水移入回收站，可撤销或恢复。
          <Button
            color="red"
            disabled={batch.isBusy}
            onClick={() => {
              setConfirmDelete(false);
              void batch.apply("delete");
            }}
          >
            确认删除所选
          </Button>
          <Button variant="subtle" onClick={() => setConfirmDelete(false)}>
            取消
          </Button>
        </p>
      ) : null}
      {batch.error ? (
        <p role="alert" className="error-message">
          {batch.error}
        </p>
      ) : null}
    </div>
  );
}
