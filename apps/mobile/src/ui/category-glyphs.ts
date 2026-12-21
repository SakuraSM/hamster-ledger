import type { AccountIconKey, BillRecord } from "@hamster-ledger/core";
import type { MD3Theme } from "react-native-paper";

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
  学习: "atlas-learning",
  旅行: "atlas-travel",
  旅游: "atlas-travel",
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

export const CHART_PALETTE = [
  "#956fbd",
  "#54a18f",
  "#f7b06a",
  "#719fe0",
  "#d8819c",
  "#86a48c",
];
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
  学习: { bg: "#e8f1fb", fg: "#3b6fa6" },
  旅行: { bg: "#dcf1f4", fg: "#127987" },
  旅游: { bg: "#dcf1f4", fg: "#127987" },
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
  invest: { bg: "#efe7fc", fg: "#794bb5" },
  cash: { bg: "#fff2d6", fg: "#a76710" },
  savings: { bg: "#FFF0E1", fg: "#C86122" },
  salary: { bg: "#e2f3ec", fg: "#1b7955" },
  currency: { bg: "#e0f1fa", fg: "#20709f" },
  reserve: { bg: "#e5edfb", fg: "#4160a8" },
  travel: { bg: "#dcf1f4", fg: "#127987" },
  home: { bg: "#e5f4ea", fg: "#237653" },
  other: { bg: "#eeeaf2", fg: "#6d6278" },
};

const ACCOUNT_TONES_DARK: Partial<Record<AccountIconKey, TonePair>> = {
  bank: { bg: "#27374A", fg: "#8DBEF2" },
  wallet: { bg: "#223D31", fg: "#8AD7B3" },
  card: { bg: "#4A2A28", fg: "#F29892" },
  invest: { bg: "#44371F", fg: "#EAC16F" },
  cash: { bg: "#2B3C29", fg: "#9FD193" },
  savings: { bg: "#4A3122", fg: "#F4B082" },
  salary: { bg: "#224237", fg: "#8ad7b3" },
  currency: { bg: "#243745", fg: "#80c8ee" },
  reserve: { bg: "#23354c", fg: "#91b4f4" },
  travel: { bg: "#1f3b42", fg: "#80d3df" },
  home: { bg: "#233d33", fg: "#8dd6ac" },
  other: { bg: "#3a313d", fg: "#d8bfd8" },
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
  end: string;
  bg: string;
  ink: string;
  muted: string;
  divider: string;
  accent: string;
  income: string;
}

export function heroCardColors(theme: MD3Theme): HeroCardColors {
  const sage = theme.colors?.primary === "#30674e";
  return {
    bg: theme.dark ? "#322a40" : sage ? "#1d4038" : "#392b45",
    end: theme.dark ? "#56405a" : sage ? "#406655" : "#5b3b59",
    ink: "#ffffff",
    muted: "rgba(255,255,255,0.75)",
    divider: "rgba(255,255,255,0.14)",
    accent: sage ? "#d1ecc9" : "#ffbc8c",
    income: "#9ce6c0",
  };
}
