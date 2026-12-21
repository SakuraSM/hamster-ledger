import { useMemo } from "react";
import type { LedgerPreferences } from "@hamster-ledger/core";
import type { MD3Theme } from "react-native-paper";
import { ledgerTheme } from "../ui/theme";
export function useAppTheme({
  themeName,
  hasReducedMotion,
}: {
  themeName?: LedgerPreferences["theme"];
  hasReducedMotion: boolean;
}): MD3Theme {
  return useMemo(() => {
    const theme = ledgerTheme(themeName === "night", themeName === "sage");
    theme.animation.scale = hasReducedMotion ? 0 : 1;
    return theme;
  }, [themeName, hasReducedMotion]);
}
