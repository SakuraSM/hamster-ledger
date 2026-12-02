import { useState } from "react";
import { Button, TextInput } from "@mantine/core";
import { useSavedFilters } from "@hamster-ledger/ledger-react";
import {
  savedTransactionFilterSchema,
  UNASSIGNED_ACCOUNT_FILTER,
  type TransactionFilter,
  type SavedTransactionView,
} from "@hamster-ledger/core";
import { protectedStore } from "../../platform/browser/vault";
import { Icons } from "../Icons";
export function SavedFilters({
  bookId,
  filter,
  position,
  onApply,
  restoreLast,
}: {
  bookId: string;
  filter: TransactionFilter;
  position: number;
  onApply: (view: SavedTransactionView) => void;
  restoreLast: boolean;
}): React.JSX.Element {
  const [name, setName] = useState("");
  const saved = useSavedFilters({
    store: protectedStore,
    bookId,
    filter,
    position,
    onApply,
    restoreLast,
  });
  return (
    <section aria-label="筛选方案" className="saved-filters">
      <div className="saved-filter-chips">
        <span className="saved-filter-title" aria-hidden="true">
          快捷筛选
        </span>
        <Button
          variant="subtle"
          className="filter-chip"
          onClick={() =>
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
          variant="subtle"
          className="filter-chip"
          onClick={() =>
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
        {saved.presets.map((item) => (
          <span key={item.name} className="saved-filter-preset">
            <Button
              variant="subtle"
              className="filter-chip"
              onClick={() => onApply({ filter: item.filter, position: 0 })}
            >
              {item.name}
            </Button>
            <Button
              variant="subtle"
              className="filter-chip-remove"
              aria-label={`删除筛选方案 ${item.name}`}
              title="删除"
              onClick={() => void saved.remove(item.name)}
            >
              <Icons.Close size={14} />
            </Button>
          </span>
        ))}
      </div>
      <div className="saved-filter-save">
        <TextInput
          aria-label="筛选方案名称"
          placeholder="为当前筛选命名，如：家庭日常开支"
          value={name}
          maxLength={40}
          onChange={(event) => setName(event.target.value)}
        />
        <Button
          variant="outline"
          disabled={!saved.ready || !name.trim()}
          onClick={() => void saved.save(name)}
        >
          保存当前筛选
        </Button>
      </div>
      {saved.error && (
        <p role="alert" className="error-message">
          {saved.error}
        </p>
      )}
    </section>
  );
}
