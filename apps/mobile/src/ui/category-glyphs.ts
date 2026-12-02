import type { AccountIconKey, BillRecord } from "@hamster-ledger/core";
import type { MD3Theme } from "react-native-paper";
import tokens from "@hamster-ledger/design-tokens/tokens.json";

/** Icon keys registered in `AppIcon` for built-in categories and kinds. */
export const CATEGORY_GLYPHS: Record<string, string> = {
  餐饮: "atlas-food",
  交通: "atlas-transit",
  居住: "home-outline",
  购物: "atlas-cart",
  日用: "atlas-daily",
  工资: "atlas-work",
  娱乐: "atlas-fun",
  医疗: "atlas-health",
  其他: "atlas-other",
  待分类: "atlas-unknown",
};

export function categoryGlyph(category: string): string {
  return CATEGORY_GLYPHS[category] ?? "atlas-tag";
}

export function recordGlyph(
  record: Pick<BillRecord, "kind" | "category">,
): string {
  if (record.kind === "转账") return "swap-horizontal";
  if (record.kind === "退款") return "atlas-refund";
  if (record.kind === "收入" && !CATEGORY_GLYPHS[record.category])
    return "atlas-income";
  return categoryGlyph(record.category);
}

export interface TonePair {
  bg: string;
  fg: string;
}

const LIGHT_CATEGORY_TONES: Record<string, TonePair> = {
  餐饮: { bg: "#FFF0E1", fg: "#C86122" },
  购物: { bg: "#FDEBF0", fg: "#C24A68" },
  交通: { bg: "#E8F1FB", fg: "#3B6FA6" },
  居住: { bg: "#EAF3E6", fg: "#49773F" },
  日用: { bg: "#FCF3DC", fg: "#B07419" },
  工资: { bg: "#E5F5ED", fg: "#227452" },
  娱乐: { bg: "#F1EAFA", fg: "#734CA4" },
  医疗: { bg: "#FDECEB", fg: "#C44840" },
  其他: { bg: "#EFEBE6", fg: "#6F6258" },
  待分类: { bg: "#EEEAE4", fg: "#7A6D62" },
};

const DARK_CATEGORY_TONES: Record<string, TonePair> = {
  餐饮: { bg: "#4A3122", fg: "#F4B082" },
  购物: { bg: "#492935", fg: "#F19BB1" },
  交通: { bg: "#27374A", fg: "#8DBEF2" },
  居住: { bg: "#2B3C29", fg: "#9FD193" },
  日用: { bg: "#44371F", fg: "#EAC16F" },
  工资: { bg: "#223D31", fg: "#8AD7B3" },
  娱乐: { bg: "#372B47", fg: "#C9ADF2" },
  医疗: { bg: "#4A2A28", fg: "#F29892" },
  其他: { bg: "#3A332D", fg: "#CBB7A7" },
  待分类: { bg: "#38312B", fg: "#CBB7A7" },
};

const KIND_TONES_LIGHT: Record<string, TonePair> = {
  转账: { bg: "#E6F4F3", fg: "#2B7A78" },
  退款: { bg: "#E5F5ED", fg: "#227452" },
};

const KIND_TONES_DARK: Record<string, TonePair> = {
  转账: { bg: "#223D3D", fg: "#86D2CE" },
  退款: { bg: "#223D31", fg: "#8AD7B3" },
};

export function categoryStyle(
  category: string,
  kind?: string,
  isDark = false,
): TonePair {
  if (kind && (kind === "转账" || kind === "退款")) {
    return isDark ? KIND_TONES_DARK[kind] : KIND_TONES_LIGHT[kind];
  }
  const map = isDark ? DARK_CATEGORY_TONES : LIGHT_CATEGORY_TONES;
  if (map[category]) return map[category];
  if (kind === "收入") {
    return isDark
      ? { bg: "#223D31", fg: "#8AD7B3" }
      : { bg: "#E5F5ED", fg: "#227452" };
  }
  return isDark
    ? { bg: "#3A313D", fg: "#D8BFD8" }
    : { bg: "#EFE8F2", fg: "#65476C" };
}

const ACCOUNT_TONES_LIGHT: Partial<Record<AccountIconKey, TonePair>> = {
  bank: { bg: "#E8F1FB", fg: "#3B6FA6" },
  wallet: { bg: "#E5F5ED", fg: "#227452" },
  card: { bg: "#FDECEB", fg: "#C44840" },
  invest: { bg: "#FCF3DC", fg: "#B07419" },
  cash: { bg: "#EAF3E6", fg: "#49773F" },
  savings: { bg: "#FFF0E1", fg: "#C86122" },
};

const ACCOUNT_TONES_DARK: Partial<Record<AccountIconKey, TonePair>> = {
  bank: { bg: "#27374A", fg: "#8DBEF2" },
  wallet: { bg: "#223D31", fg: "#8AD7B3" },
  card: { bg: "#4A2A28", fg: "#F29892" },
  invest: { bg: "#44371F", fg: "#EAC16F" },
  cash: { bg: "#2B3C29", fg: "#9FD193" },
  savings: { bg: "#4A3122", fg: "#F4B082" },
};

export function accountTone(iconKey: AccountIconKey, isDark = false): TonePair {
  const map = isDark ? ACCOUNT_TONES_DARK : ACCOUNT_TONES_LIGHT;
  return (
    map[iconKey] ??
    (isDark
      ? { bg: "#3A313D", fg: "#D8BFD8" }
      : { bg: "#EFE8F2", fg: "#65476C" })
  );
}

export interface HeroCardColors {
  bg: string;
  ink: string;
  muted: string;
  divider: string;
  accent: string;
  income: string;
}

export function heroCardColors(theme: MD3Theme): HeroCardColors {
  if (theme.dark) {
    return {
      bg: "#32283C",
      ink: "#F7EAE0",
      muted: "rgba(247,234,224,0.68)",
      divider: "rgba(255,255,255,0.12)",
      accent: "#F0B38E",
      income: "#94D1AD",
    };
  }
  if (theme.colors?.primary !== tokens.color.primary) {
    return {
      bg: "#2D4A38",
      ink: "#FFFFFF",
      muted: "rgba(255,255,255,0.74)",
      divider: "rgba(255,255,255,0.16)",
      accent: "#B8E0C4",
      income: "#9EE3BD",
    };
  }
  return {
    bg: "#3B2D44",
    ink: "#FFFFFF",
    muted: "rgba(255,255,255,0.72)",
    divider: "rgba(255,255,255,0.14)",
    accent: "#F2B892",
    income: "#9EE3BD",
  };
}
