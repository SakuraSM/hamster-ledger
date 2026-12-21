import { MD3LightTheme, MD3DarkTheme, type MD3Theme } from "react-native-paper";
export function ledgerTheme(isDark: boolean, sage = false): MD3Theme {
  const base = isDark ? MD3DarkTheme : MD3LightTheme;
  const primary = isDark ? "#ffc497" : sage ? "#30674e" : "#674671";
  const ink = isDark ? "#faf3f4" : sage ? "#22392e" : "#2c2435";
  const muted = isDark ? "#beb3c1" : sage ? "#607365" : "#706777";
  const surface = isDark ? "#27242e" : "#ffffff";
  const background = isDark ? "#18161d" : sage ? "#f2f5f0" : "#f6f5f3";
  const soft = isDark ? "#342e3c" : sage ? "#eaf1ea" : "#f1eef3";
  const selected = isDark ? "#4f3932" : sage ? "#e2f0e8" : "#eee6f2";
  const line = isDark ? "#3d3644" : sage ? "#dee8df" : "#ebe8ed";
  return {
    ...base,
    roundness: 6,
    animation: { ...base.animation },
    fonts: {
      ...base.fonts,
      titleLarge: {
        ...base.fonts.titleLarge,
        fontSize: 18,
        lineHeight: 26,
        fontWeight: "700",
      },
      titleMedium: {
        ...base.fonts.titleMedium,
        fontSize: 16,
        lineHeight: 22,
        fontWeight: "700",
      },
      bodyLarge: {
        ...base.fonts.bodyLarge,
        fontSize: 15,
        lineHeight: 22,
        letterSpacing: 0,
      },
      bodyMedium: { ...base.fonts.bodyMedium, letterSpacing: 0 },
      labelLarge: {
        ...base.fonts.labelLarge,
        fontWeight: "600",
        letterSpacing: 0,
      },
    },
    colors: {
      ...base.colors,
      primary,
      onPrimary: isDark ? "#39291f" : "#fff",
      primaryContainer: selected,
      onPrimaryContainer: primary,
      secondary: muted,
      secondaryContainer: selected,
      onSecondaryContainer: primary,
      background,
      onBackground: ink,
      surface,
      surfaceVariant: soft,
      onSurface: ink,
      onSurfaceVariant: muted,
      outline: line,
      outlineVariant: line,
      error: isDark ? "#ffb09c" : "#bd4a34",
      errorContainer: isDark ? "#4a2a28" : "#ffede8",
      onErrorContainer: isDark ? "#ffb09c" : "#ac3924",
      tertiary: isDark ? "#9ce6c0" : "#147956",
      tertiaryContainer: isDark ? "#213d34" : "#e2f5ec",
      onTertiaryContainer: isDark ? "#9ce6c0" : "#126745",
      inverseSurface: isDark ? "#faf3f4" : "#302636",
      inverseOnSurface: isDark ? "#27242e" : "#fff",
      inversePrimary: isDark ? "#674671" : "#ffbc8c",
      elevation: {
        level0: "transparent",
        level1: surface,
        level2: surface,
        level3: soft,
        level4: soft,
        level5: selected,
      },
    },
  };
}
