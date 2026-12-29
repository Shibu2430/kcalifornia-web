// Nutrient norms for people: one value per guideline set (country),
// site age group, sex and nutrient. Pure functions, used on the server
// (to build the table) and in the browser (for the world average).

export type Sex = "male" | "female";
export const SEXES: Sex[] = ["male", "female"];

export type GuidelineSet = {
  code: string;            // PL, EU, UK, US
  name_en: string;
  name_pl: string;
  publisher: string;
  document_title: string;
  year: number | null;
  url: string | null;
};

export type AgeGroup = {
  code: string;
  label_en: string;
  label_pl: string;
  age_from: number;
  age_to: number | null;
  is_default: boolean;
};

// set -> age group -> sex -> nutrient code -> amount per day
export type NormValues = Record<string, Record<string, Record<Sex, Record<string, number>>>>;

export type NormTable = {
  sets: GuidelineSet[];
  groups: AgeGroup[];
  values: NormValues;
};

// A norm row as stored in the database (as each country publishes it)
export type NormRow = {
  set: string;
  nutrient: string;
  sex: Sex;
  age_from: number;
  age_to: number | null;
  kind: "recommended" | "adequate" | "average" | "upper" | "limit";
  amount: number;
  basis: "per_day" | "per_kg_body_weight" | "pct_energy" | "per_mj_energy";
};

// For nutrients to limit, the % is shown against the limit (as on labels).
const LIMIT_FIRST = new Set(["sodium", "fat_total", "fat_saturated", "sugars_total"]);
const PRIORITY = ["recommended", "adequate", "average", "limit"] as const;
const PRIORITY_LIMIT = ["limit", "recommended", "adequate", "average"] as const;

// Reference body weights, to turn "g per kg body weight" into g per day.
// EU: EFSA DRV summary report, Table 17. PL: middle-height rows of
// Normy żywienia 2024, Tabele 11 and 12 (adults only; children are per day).
const REF_WEIGHT: Record<string, { from: number; to: number; male: number; female: number }[]> = {
  EU: [
    { from: 1, to: 3, male: 12.2, female: 11.5 },
    { from: 4, to: 6, male: 19.2, female: 18.7 },
    { from: 7, to: 10, male: 29.0, female: 28.4 },
    { from: 11, to: 14, male: 44.0, female: 45.1 },
    { from: 15, to: 17, male: 64.1, female: 56.4 },
    { from: 18, to: 200, male: 68.1, female: 58.5 },
  ],
  PL: [
    { from: 19, to: 29, male: 70.5, female: 61.2 },
    { from: 30, to: 59, male: 69.7, female: 59.9 },
    { from: 60, to: 74, male: 68.1, female: 59.9 },
    { from: 75, to: 200, male: 67.0, female: 57.7 },
  ],
};

function refWeight(set: string, sex: Sex, age: number): number | null {
  const band = REF_WEIGHT[set]?.find((b) => age >= b.from && age <= b.to);
  return band ? band[sex] : null;
}

// One value per day for a row, at a given age; null if it can't be converted
// (e.g. EFSA niacin and thiamin, which are set per MJ of energy).
function perDay(row: NormRow, age: number): number | null {
  if (row.basis === "per_day") return row.amount;
  if (row.basis === "per_kg_body_weight") {
    const w = refWeight(row.set, row.sex, age);
    return w === null ? null : Math.round(row.amount * w * 10) / 10;
  }
  return null;
}

const overlaps = (r: NormRow, g: AgeGroup) =>
  r.age_from <= (g.age_to ?? 200) && (r.age_to ?? 200) >= g.age_from;

// Build the table: for each site age group, the HIGHEST value among the
// published age bands that overlap it, so the % never overstates.
export function buildNormValues(rows: NormRow[], groups: AgeGroup[]): NormValues {
  const out: NormValues = {};
  const bySetNutrientSex = new Map<string, NormRow[]>();
  for (const r of rows) {
    const k = `${r.set}|${r.nutrient}|${r.sex}`;
    (bySetNutrientSex.get(k) ?? bySetNutrientSex.set(k, []).get(k)!).push(r);
  }
  for (const [k, list] of bySetNutrientSex) {
    const [set, nutrient, sex] = k.split("|") as [string, string, Sex];
    const order = LIMIT_FIRST.has(nutrient) ? PRIORITY_LIMIT : PRIORITY;
    for (const g of groups) {
      const inGroup = list.filter((r) => overlaps(r, g));
      for (const kind of order) {
        const amounts = inGroup
          .filter((r) => r.kind === kind)
          .map((r) => perDay(r, Math.max(r.age_from, g.age_from)))
          .filter((a): a is number => a !== null && a > 0);
        if (amounts.length) {
          ((out[set] ??= {})[g.code] ??= { male: {}, female: {} })[sex][nutrient] = Math.max(...amounts);
          break;
        }
      }
    }
  }
  return out;
}

// The value used for the % column: one country, or the average of several.
export function normFor(
  values: NormValues, sets: string[], group: string, sex: Sex, nutrient: string,
): number | undefined {
  const found = sets
    .map((s) => values[s]?.[group]?.[sex]?.[nutrient])
    .filter((v): v is number => v !== undefined);
  if (!found.length) return undefined;
  return found.reduce((a, b) => a + b, 0) / found.length;
}

// Default guideline set: the visitor's location if it is one we have,
// otherwise the site's language. Location comes from the browser's time
// zone (no IP lookup, nothing stored on our side).
const US_ZONES = new Set([
  "America/New_York", "America/Chicago", "America/Denver", "America/Los_Angeles",
  "America/Phoenix", "America/Anchorage", "America/Detroit", "America/Boise",
  "America/Juneau", "America/Adak", "America/Menominee", "Pacific/Honolulu",
]);

export function setFromTimeZone(tz: string | undefined): string | null {
  if (!tz) return null;
  if (tz === "Europe/Warsaw") return "PL";
  if (tz === "Europe/London" || tz === "Europe/Belfast") return "UK";
  if (tz.startsWith("Europe/")) return "EU";
  if (US_ZONES.has(tz) || tz.startsWith("US/") || tz.startsWith("America/Indiana/") ||
      tz.startsWith("America/Kentucky/") || tz.startsWith("America/North_Dakota/")) return "US";
  return null;
}
