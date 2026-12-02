import { useMemo } from "react";
import type { LedgerPreferences } from "@hamster-ledger/core";
import type { MD3Theme } from "react-native-paper";
import tokens from "@hamster-ledger/design-tokens/tokens.json";
import { ledgerTheme } from "../ui/theme";
const SAGE = tokens.sage;
export function useAppTheme({
  themeName,
  hasReducedMotion,
}: {
  themeName?: LedgerPreferences["theme"];
  hasReducedMotion: boolean;
}): MD3Theme {
  return useMemo(() => {
    const theme = ledgerTheme(themeName === "night");
    if (themeName === "sage")
      // Mirrors the Web sage palette so the whole surface changes, not only accents.
      theme.colors = {
        ...theme.colors,
        primary: SAGE.primary,
        primaryContainer: SAGE.selected,
        onPrimaryContainer: SAGE.text,
        secondary: SAGE.muted,
        secondaryContainer: SAGE.selected,
        onSecondaryContainer: SAGE.text,
        background: SAGE.canvas,
        surfaceVariant: SAGE.sidebar,
        onSurface: SAGE.text,
        onSurfaceVariant: SAGE.muted,
        outlineVariant: SAGE.divider,
        tertiary: tokens.color.positive,
        elevation: {
          ...theme.colors.elevation,
          level2: SAGE.sidebar,
          level3: SAGE.selected,
        },
      };
    theme.animation.scale = hasReducedMotion ? 0 : 1;
    return theme;
  }, [themeName, hasReducedMotion]);
}
