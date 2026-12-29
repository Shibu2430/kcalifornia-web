"use client";
// The interactive part of a product page: variant buttons, the
// "100 g / typical portion" switch, nutrition table and macro chart.

import { useState, useSyncExternalStore } from "react";
import type { Lang, Nutrient, VariantData } from "@/lib/directus";
import { normFor, setFromTimeZone, SEXES, type NormTable } from "@/lib/norms";
import { formatAmount, gramsToOz, withUnit } from "@/lib/format";
import { LOCALE, T } from "@/lib/i18n";

// US wording for the English site (database names are neutral/British)
const EN_LABEL: Record<string, string> = {
  energy_kcal: "Calories",
  carbohydrate: "Carbohydrates",
  sugars_total: "Sugars",
  fiber: "Fiber",
  fat_total: "Fat",
  fat_saturated: "Saturated fat",
};

// Rows always shown, in this order; the rest sit under "All nutrients"
const MAIN = ["energy_kcal", "protein", "carbohydrate", "sugars_total", "fiber",
              "fat_total", "fat_saturated", "sodium", "potassium"];
const SKIP = new Set(["energy_kj"]);

const MACRO = [
  { code: "carbohydrate", kcalPerGram: 4, color: "#e39d57" },
  { code: "protein", kcalPerGram: 4, color: "#3f5bd8" },
  { code: "fat_total", kcalPerGram: 9, color: "#7a4b24" },
];

type Props = {
  lang: Lang;
  name: string;
  categoryName: string | null;
  variants: VariantData[];
  defaultVariantId: string | null;
  nutrients: Nutrient[];
  norms: NormTable;
};

const WORLD = "WORLD";
const STORE = "kcal-norms"; // the visitor's own choice, kept in this browser only

type Saved = { set?: string; group?: string; avg?: string[] };
const noSubscribe = () => () => {};
// Time zone and saved choice, as one string so React can compare it
function readBrowser(): string {
  let stored = "";
  try { stored = localStorage.getItem(STORE) ?? ""; } catch { /* storage blocked */ }
  return `${Intl.DateTimeFormat().resolvedOptions().timeZone ?? ""}\n${stored}`;
}
function parseSaved(browser: string | null): Saved {
  if (!browser) return {};
  try { return JSON.parse(browser.slice(browser.indexOf("\n") + 1) || "{}") as Saved; } catch { return {}; }
}

export function ProductView({ lang, name, categoryName, variants, defaultVariantId, nutrients, norms }: Props) {
  const [variantId, setVariantId] = useState(
    variants.find((v) => v.id === defaultVariantId)?.id ?? variants[0]?.id,
  );
  const [perPortion, setPerPortion] = useState(false);
  const [showAll, setShowAll] = useState(false);

  // Which norms the % columns use. The server renders the language's
  // country (what search engines see); in the browser the visitor's
  // earlier choice wins, then their location (time zone), then language.
  const setCodes = norms.sets.map((s) => s.code);
  const langSet = lang === "pl" ? "PL" : "US";
  const browser = useSyncExternalStore(noSubscribe, readBrowser, () => null);
  const saved = parseSaved(browser);
  const fromLocation = browser ? setFromTimeZone(browser.split("\n")[0]) : null;
  const valid = (c: string | null | undefined): c is string => !!c && (c === WORLD || setCodes.includes(c));

  const [chosenSet, setChosenSet] = useState<string | null>(null);
  const [chosenGroup, setChosenGroup] = useState<string | null>(null);
  const [chosenAvg, setChosenAvg] = useState<string[] | null>(null);

  const normSet = [chosenSet, saved.set, fromLocation, langSet, setCodes[0]].find(valid) ?? WORLD;
  const group =
    [chosenGroup, saved.group].find((g) => !!g && norms.groups.some((x) => x.code === g)) ??
    norms.groups.find((g) => g.is_default)?.code ?? norms.groups[0]?.code ?? "";
  const savedAvg = saved.avg?.filter((c) => setCodes.includes(c));
  const avgSets = chosenAvg ?? (savedAvg?.length ? savedAvg : setCodes);

  const remember = (next: Saved) => {
    try {
      localStorage.setItem(STORE, JSON.stringify({ ...saved, ...next }));
    } catch { /* storage blocked: the choice lasts for this page only */ }
  };
  const setNormSet = (c: string) => { setChosenSet(c); remember({ set: c }); };
  const setGroup = (g: string) => { setChosenGroup(g); remember({ group: g }); };
  const setAvgSets = (a: string[]) => { setChosenAvg(a); remember({ avg: a }); };

  const t = T[lang];
  const loc = LOCALE[lang];
  const variant = variants.find((v) => v.id === variantId);
  if (!variant) return <p className="container">{t.noProductData}</p>;

  const portion = variant.typicalPortion;
  const factor = perPortion && portion ? portion.grams / 100 : 1;
  const kcal100 = variant.values.energy_kcal;
  const kcalShown = kcal100 !== undefined ? kcal100 * factor : undefined;

  const byCode = Object.fromEntries(nutrients.map((n) => [n.code, n]));
  const label = (n: Nutrient) => (lang === "en" ? EN_LABEL[n.code] ?? n.name_en : n.name_pl);
  const extra = nutrients.filter((n) => !MAIN.includes(n.code) && !SKIP.has(n.code) && variant.values[n.code] !== undefined);

  // Where the calories come from (Atwater 4/4/9)
  const macroKcal = MACRO.map((m) => ({ ...m, label: t.macro[m.code], kcal: (variant.values[m.code] ?? 0) * m.kcalPerGram }));
  const macroTotal = macroKcal.reduce((s, m) => s + m.kcal, 0);
  const macroPct = macroKcal.map((m) => ({ ...m, pct: macroTotal ? (m.kcal / macroTotal) * 100 : 0 }));

  const activeSets = normSet === WORLD ? avgSets : [normSet];
  const setName = (c: string) => {
    const gs = norms.sets.find((x) => x.code === c);
    return gs ? (lang === "pl" ? gs.name_pl : gs.name_en) : c;
  };
  // Children and teenagers: "Boys / Girls" instead of "Men / Women"
  const young = (norms.groups.find((x) => x.code === group)?.age_from ?? 99) < 19;
  const groupLabel = (() => {
    const g = norms.groups.find((x) => x.code === group);
    return g ? (lang === "pl" ? g.label_pl : g.label_en) : "";
  })();
  const sourceText = activeSets
    .map((c) => norms.sets.find((x) => x.code === c))
    .filter(Boolean)
    .map((gs) => `${gs!.publisher}${gs!.year ? ` (${gs!.year})` : ""}`)
    .join("; ");

  const row = (code: string) => {
    const n = byCode[code];
    if (!n) return null;
    const amount = variant.values[code];
    return (
      <div className="nf-row" key={code}>
        <span className="nf-name">{label(n)}</span>
        <strong>{amount === undefined ? <span className="muted">{t.noData}</span> : withUnit(amount * factor, n.unit, loc, lang)}</strong>
        {SEXES.map((sex) => {
          const norm = normFor(norms.values, activeSets, group, sex, code);
          return (
            <span className="nf-dv" key={sex}>
              {amount !== undefined && norm ? `${Math.round(((amount * factor) / norm) * 100)}%` : "—"}
            </span>
          );
        })}
      </div>
    );
  };

  return (
    <>
      <section className="two-col">
        {/* Name, calories, variants */}
        <div className="card hero">
          <div className="hero-img" aria-hidden="true">
            <span>{name.charAt(0)}</span>
          </div>
          <div className="hero-text">
            <h1>{name}</h1>
            <p className="muted">
              {[variant.label, categoryName?.toLowerCase()].filter(Boolean).join(" · ")}
            </p>
            {kcal100 !== undefined ? (
              <div className="kcal-big">
                <span className="kcal-num">{formatAmount(kcal100, "kcal", loc)}</span>
                <span className="kcal-unit">{t.per100.replace("{oz}", gramsToOz(100).toLocaleString(loc))}</span>
              </div>
            ) : (
              <p className="muted">{t.noKcal}</p>
            )}
            {portion && kcal100 !== undefined && (
              <p className="muted small">
                {t.portionLine(portion.label, formatAmount(portion.grams, "g", loc), formatAmount((kcal100 * portion.grams) / 100, "kcal", loc))}
              </p>
            )}
            <div role="group" aria-label={t.form} className="chips">
              {variants.map((v) => (
                <button
                  key={v.id}
                  className={`chip ${v.id === variant.id ? "chip-on" : ""}`}
                  aria-pressed={v.id === variant.id}
                  onClick={() => setVariantId(v.id)}
                >
                  {v.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Ratings: placeholders until the rules are agreed */}
        <div className="ratings">
          <div className="rating-grid">
            {t.ratings.map((r) => (
              <div className="card rating" key={r}>
                <div className="rating-head">
                  <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">
                    <circle cx="12" cy="12" r="8.5" fill="none" stroke="#b9bbc1" strokeWidth="2.5" strokeDasharray="3 3" />
                  </svg>
                  <span>{r}</span>
                </div>
                <strong>{t.comingSoon}</strong>
                <span className="muted small">{t.rulesPending}</span>
              </div>
            ))}
          </div>
          <div className="legend">
            <span><Star size={14} />{t.legend[0]}</span>
            <span><Ring color="#3aa346" size={14} />{t.legend[1]}</span>
            <span><Ring color="#d99a00" size={14} />{t.legend[2]}</span>
            <span><Ring color="#c7365f" size={14} />{t.legend[3]}</span>
            <a href="#">{t.howWeRate}</a>
          </div>
        </div>
      </section>

      <section className="two-col">
        {/* Nutrition facts */}
        <div className="card nf">
          <div className="nf-head">
            <h2>{t.nutritionFacts}</h2>
            {portion && (
              <div className="toggle" role="group" aria-label={t.amount}>
                <button aria-pressed={!perPortion} className={!perPortion ? "on" : ""} onClick={() => setPerPortion(false)}>
                  100 g
                </button>
                <button aria-pressed={perPortion} className={perPortion ? "on" : ""} onClick={() => setPerPortion(true)}>
                  {portion.label} · {formatAmount(portion.grams, "g", loc)} g
                </button>
              </div>
            )}
          </div>

          {macroTotal > 0 && kcalShown !== undefined && (
            <div className="macro">
              <Donut parts={macroPct} centre={formatAmount(kcalShown, "kcal", loc)} unit={t.ringUnit} aria={t.ringAria} />
              <div className="macro-legend">
                {macroPct.map((m, i) => (
                  <span key={m.code}>
                    <i style={{ background: m.color }} />
                    {m.label} {Math.round(m.pct)}%{i === 0 ? t.ofCalories : ""}
                  </span>
                ))}
              </div>
            </div>
          )}

          {norms.sets.length > 0 && (
            <div className="norms">
              <label>
                {t.normsCountry}
                <select value={normSet} onChange={(e) => setNormSet(e.target.value)}>
                  {norms.sets.map((gs) => (
                    <option key={gs.code} value={gs.code}>{setName(gs.code)}</option>
                  ))}
                  <option value={WORLD}>{t.worldAverage}</option>
                </select>
              </label>
              <label>
                {t.normsAge}
                <select value={group} onChange={(e) => setGroup(e.target.value)}>
                  {norms.groups.map((g) => (
                    <option key={g.code} value={g.code}>{lang === "pl" ? g.label_pl : g.label_en}</option>
                  ))}
                </select>
              </label>
              {normSet === WORLD && (
                <div className="avg" role="group" aria-label={t.averageOf}>
                  <span>{t.averageOf}</span>
                  {norms.sets.map((gs) => {
                    const on = avgSets.includes(gs.code);
                    return (
                      <button
                        key={gs.code}
                        className={`chip ${on ? "chip-on" : ""}`}
                        aria-pressed={on}
                        onClick={() => {
                          // keep at least one country in the average
                          const next = on ? avgSets.filter((c) => c !== gs.code) : [...avgSets, gs.code];
                          if (next.length) setAvgSets(next);
                        }}
                      >
                        {on && (
                          <svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true">
                            <path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
                          </svg>
                        )}
                        {setName(gs.code)}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          <div className="nf-table">
            <div className="nf-dvhead" aria-label={t.pctOf}><span>{young ? t.boys : t.men}</span><span>{young ? t.girls : t.women}</span></div>
            {MAIN.map(row)}
            {showAll && extra.map((n) => row(n.code))}
          </div>
          {extra.length > 0 && (
            <button className="link-btn" onClick={() => setShowAll(!showAll)} aria-expanded={showAll}>
              {showAll ? t.showFewer : t.showAll(extra.length)}
            </button>
          )}
          <p className="muted small">{t.normNote(groupLabel, sourceText || "—")}</p>
        </div>

        {/* Health conditions: placeholders until the colour rules are agreed */}
        <div className="card conditions">
          <h2>{t.conditionsTitle}</h2>
          <p className="muted small">{t.conditionsNote}</p>
          {t.conditions.map((c) => (
            <div className="condition" key={c}>
              <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">
                <circle cx="12" cy="12" r="8.5" fill="none" stroke="#b9bbc1" strokeWidth="2.5" strokeDasharray="3 3" />
              </svg>
              <strong>{c}</strong>
              <span className="muted small">{t.comingSoon}</span>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}

function Ring({ color, size = 22 }: { color: string; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="12" r="8" fill="none" stroke={color} strokeWidth="3" />
    </svg>
  );
}

function Star({ size = 22 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12 2.5l2.9 6 6.6.8-4.9 4.5 1.3 6.5L12 17l-5.9 3.3 1.3-6.5L2.5 9.3l6.6-.8z" fill="#e39d57" />
    </svg>
  );
}

function Donut({ parts, centre, unit, aria }: { parts: { code: string; pct: number; color: string; label: string }[]; centre: string; unit: string; aria: string }) {
  const r = 52;
  const c = 2 * Math.PI * r;
  // where each part starts on the ring
  const starts = parts.map((_, i) => parts.slice(0, i).reduce((s, p) => s + (p.pct / 100) * c, 0));
  return (
    <svg width="128" height="128" viewBox="0 0 128 128" role="img"
      aria-label={`${aria}: ${parts.map((p) => `${p.label} ${Math.round(p.pct)}%`).join(", ")}`}>
      <g transform="rotate(-90 64 64)" fill="none" strokeWidth="14">
        {parts.map((p, i) => (
          <circle key={p.code} cx="64" cy="64" r={r} stroke={p.color}
            strokeDasharray={`${Math.max((p.pct / 100) * c - 2, 0)} ${c}`} strokeDashoffset={-starts[i]} />
        ))}
      </g>
      <text x="64" y="62" textAnchor="middle" fontSize="28" fontWeight="900" fill="#1c1d21">{centre}</text>
      <text x="64" y="82" textAnchor="middle" fontSize="13" fill="#5f6168">{unit}</text>
    </svg>
  );
}
