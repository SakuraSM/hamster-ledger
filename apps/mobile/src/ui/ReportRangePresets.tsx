import {
  reportWeekStart,
  cycleMonthForDate,
  cycleRange,
  addDays,
} from "@hamster-ledger/core";
import { Segments } from "./Panel";

export function ReportRangePresets({
  today,
  start,
  end,
  cycleStartDay = 1,
  onChange,
}: {
  today: string;
  start: string;
  end: string;
  cycleStartDay?: number;
  onChange: (start: string, end: string) => void;
}) {
  const month = cycleMonthForDate(today, cycleStartDay);
  const [year, n] = month.split("-").map(Number);
  const cycle = (count: number) =>
    cycleRange(
      new Date(Date.UTC(year, n - count, 1)).toISOString().slice(0, 7),
      cycleStartDay,
    );
  const last = addDays(cycle(1).end, -1);
  const presets = [
    { label: "本周", start: reportWeekStart(today), end: today },
    { label: "本账期", start: cycle(1).start, end: last },
    { label: "近 3 期", start: cycle(3).start, end: last },
    { label: "近 6 期", start: cycle(6).start, end: last },
    {
      label: "全年",
      start: today.slice(0, 4) + "-01-01",
      end: today.slice(0, 4) + "-12-31",
    },
  ];
  return (
    <Segments
      label="统计范围"
      value={
        presets.find((p) => p.start === start && p.end === end)?.label ?? ""
      }
      items={presets.map(({ label }) => ({ value: label, label }))}
      onChange={(label) => {
        const next = presets.find((p) => p.label === label);
        if (next) onChange(next.start, next.end);
      }}
    />
  );
}
