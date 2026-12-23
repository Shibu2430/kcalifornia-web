// Number formatting for nutrition values (US style for English pages)

const UNIT_LABEL: Record<string, string> = { kcal: "", kj: "kJ", g: "g", mg: "mg", ug: "µg" };

function trim(n: number, decimals: number, locale: string) {
  return n.toLocaleString(locale, { minimumFractionDigits: 0, maximumFractionDigits: decimals });
}

// 0.88 -> "0.9", 13.7 -> "13.7", 237 -> "237", 2573 -> "2,573"
export function formatAmount(amount: number, unit: string, locale = "en-US"): string {
  if (unit === "kcal" || unit === "kj") return Math.round(amount).toLocaleString(locale);
  if (amount === 0) return "0";
  const decimals = amount < 100 ? 1 : 0;
  const value = trim(amount, decimals, locale);
  return value === "0" ? `<${(0.1).toLocaleString(locale)}` : value;
}

export function withUnit(amount: number, unit: string, locale = "en-US", lang = "en"): string {
  // English pages show "18" next to "Calories"; Polish ones "18 kcal" next to "Energia"
  const u = unit === "kcal" && lang === "pl" ? "kcal" : UNIT_LABEL[unit] ?? unit;
  return u ? `${formatAmount(amount, unit, locale)} ${u}` : formatAmount(amount, unit, locale);
}

export const gramsToOz = (g: number) => Math.round((g / 28.3495) * 10) / 10;
