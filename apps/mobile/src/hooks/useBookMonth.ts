import { useEffect, useState } from "react";
import { cycleMonthForDate, type LedgerMode } from "@hamster-ledger/core";
import { localNow } from "../platform/runtime";
export function useBookMonth(mode: LedgerMode, startDay: number) {
  const current = cycleMonthForDate(localNow(), startDay);
  const [month, setMonth] = useState(current);
  useEffect(() => {
    setMonth(current);
  }, [mode, current]);
  return [month, setMonth] as const;
}
