import { FormSheet } from "./FormSheet";
import { BalanceSurface } from "./BalanceSurface";
import { useState, type ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import { Button, Text } from "react-native-paper";
import { DateField } from "./DateField";
import { ReportRangePresets } from "./ReportRangePresets";

interface ReportDateControlsProps {
  today: string;
  cycleStartDay?: number;
  summary?: ReactNode;
  start: string;
  end: string;
  onChange: (start: string, end: string) => void;
}
export function ReportDateControls({
  today,
  cycleStartDay,
  summary,
  start,
  end,
  onChange,
}: ReportDateControlsProps): React.JSX.Element {
  const [isOpen, setOpen] = useState(false);
  return (
    <>
      <ReportRangePresets
        today={today}
        cycleStartDay={cycleStartDay}
        start={start}
        end={end}
        onChange={onChange}
      />
      <BalanceSurface style={{ gap: 4 }}>
        <View style={styles.row}>
          <Text variant="bodySmall" style={{ color: "#fff" }}>
            {start} 至 {end}
          </Text>
          <Button
            compact
            textColor="#fff"
            contentStyle={{ minHeight: 48 }}
            accessibilityState={{ expanded: isOpen }}
            onPress={() => setOpen(!isOpen)}
          >
            {isOpen ? "收起日期" : "自定义日期"}
          </Button>
        </View>
        {summary}
      </BalanceSurface>
      {isOpen ? (
        <FormSheet
          bottomSheet
          title="自定义日期"
          onClose={() => setOpen(false)}
          footer={
            <Button
              mode="contained"
              contentStyle={{ minHeight: 48 }}
              onPress={() => setOpen(false)}
              disabled={start > end}
            >
              查看报表
            </Button>
          }
        >
          <DateField
            label="开始日期"
            value={start}
            onChange={(value) => onChange(value, end)}
          />
          <DateField
            label="结束日期"
            value={end}
            onChange={(value) => onChange(start, value)}
          />
          {start > end && (
            <Text accessibilityRole="alert">结束日期不能早于开始日期。</Text>
          )}
        </FormSheet>
      ) : null}
    </>
  );
}
const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    flexWrap: "wrap",
  },
});
