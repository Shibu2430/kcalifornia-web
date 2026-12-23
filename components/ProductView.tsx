"use client";
// The interactive part of a product page: variant buttons, the
// "100 g / typical portion" switch, nutrition table and macro chart.

import { useState } from "react";
import type { Nutrient, VariantData } from "@/lib/directus";
import { formatAmount, gramsToOz, withUnit } from "@/lib/format";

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

const RATINGS = ["Nutritional value", "Weight loss", "Health", "Value for money"];

const MACRO = [
  { code: "carbohydrate", label: "Carbs", kcalPerGram: 4, color: "#e39d57" },
  { code: "protein", label: "Protein", kcalPerGram: 4, color: "#3f5bd8" },
  { code: "fat_total", label: "Fat", kcalPerGram: 9, color: "#7a4b24" },
];

type Props = {
  name: string;
  categoryName: string | null;
  variants: VariantData[];
  defaultVariantId: string | null;
  nutrients: Nutrient[];
  dailyValues: Record<string, number>;
};

export function ProductView({ name, categoryName, variants, defaultVariantId, nutrients, dailyValues }: Props) {
  const [variantId, setVariantId] = useState(
    variants.find((v) => v.id === defaultVariantId)?.id ?? variants[0]?.id,
  );
  const [perPortion, setPerPortion] = useState(false);
  const [showAll, setShowAll] = useState(false);

  const variant = variants.find((v) => v.id === variantId);
  if (!variant) return <p className="container">No data for this product yet.</p>;

  const portion = variant.typicalPortion;
  const factor = perPortion && portion ? portion.grams / 100 : 1;
  const kcal100 = variant.values.energy_kcal;
  const kcalShown = kcal100 !== undefined ? kcal100 * factor : undefined;

  const byCode = Object.fromEntries(nutrients.map((n) => [n.code, n]));
  const label = (n: Nutrient) => EN_LABEL[n.code] ?? n.name_en;
  const extra = nutrients.filter((n) => !MAIN.includes(n.code) && !SKIP.has(n.code) && variant.values[n.code] !== undefined);

  // Where the calories come from (Atwater 4/4/9)
  const macroKcal = MACRO.map((m) => ({ ...m, kcal: (variant.values[m.code] ?? 0) * m.kcalPerGram }));
  const macroTotal = macroKcal.reduce((s, m) => s + m.kcal, 0);
  const macroPct = macroKcal.map((m) => ({ ...m, pct: macroTotal ? (m.kcal / macroTotal) * 100 : 0 }));

  const row = (code: string) => {
    const n = byCode[code];
    if (!n) return null;
    const amount = variant.values[code];
    const dv = dailyValues[code];
    return (
      <div className="nf-row" key={code}>
        <span className="nf-name">{label(n)}</span>
        <strong>{amount === undefined ? <span className="muted">no data</span> : withUnit(amount * factor, n.unit)}</strong>
        <span className="nf-dv">
          {amount !== undefined && dv ? `${Math.round(((amount * factor) / dv) * 100)}%` : "—"}
        </span>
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
                <span className="kcal-num">{formatAmount(kcal100, "kcal")}</span>
                <span className="kcal-unit">calories per 100 g ({gramsToOz(100)} oz)</span>
              </div>
            ) : (
              <p className="muted">Calories: no data yet</p>
            )}
            {portion && kcal100 !== undefined && (
              <p className="muted small">
                {portion.label} ({formatAmount(portion.grams, "g")} g) has{" "}
                {formatAmount((kcal100 * portion.grams) / 100, "kcal")} calories
              </p>
            )}
            <div role="group" aria-label="Form" className="chips">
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
            {RATINGS.map((r) => (
              <div className="card rating" key={r}>
                <div className="rating-head">
                  <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">
                    <circle cx="12" cy="12" r="8.5" fill="none" stroke="#b9bbc1" strokeWidth="2.5" strokeDasharray="3 3" />
                  </svg>
                  <span>{r}</span>
                </div>
                <strong>Coming soon</strong>
                <span className="muted small">Rating rules are being finalized</span>
              </div>
            ))}
          </div>
          <div className="legend">
            <span><Star size={14} />Pro</span>
            <span><Ring color="#3aa346" size={14} />Good</span>
            <span><Ring color="#d99a00" size={14} />Fair</span>
            <span><Ring color="#c7365f" size={14} />Poor</span>
            <a href="#">How we rate</a>
          </div>
        </div>
      </section>

      <section className="two-col">
        {/* Nutrition facts */}
        <div className="card nf">
          <div className="nf-head">
            <h2>Nutrition facts</h2>
            {portion && (
              <div className="toggle" role="group" aria-label="Amount">
                <button aria-pressed={!perPortion} className={!perPortion ? "on" : ""} onClick={() => setPerPortion(false)}>
                  100 g
                </button>
                <button aria-pressed={perPortion} className={perPortion ? "on" : ""} onClick={() => setPerPortion(true)}>
                  {portion.label} · {formatAmount(portion.grams, "g")} g
                </button>
              </div>
            )}
          </div>

          {macroTotal > 0 && kcalShown !== undefined && (
            <div className="macro">
              <Donut parts={macroPct} centre={formatAmount(kcalShown, "kcal")} />
              <div className="macro-legend">
                {macroPct.map((m, i) => (
                  <span key={m.code}>
                    <i style={{ background: m.color }} />
                    {m.label} {Math.round(m.pct)}%{i === 0 ? " of calories" : ""}
                  </span>
                ))}
              </div>
            </div>
          )}

          <div className="nf-table">
            <div className="nf-dvhead"><span>% DV</span></div>
            {MAIN.map(row)}
            {showAll && extra.map((n) => row(n.code))}
          </div>
          {extra.length > 0 && (
            <button className="link-btn" onClick={() => setShowAll(!showAll)} aria-expanded={showAll}>
              {showAll ? "Show fewer nutrients" : `All nutrients (${extra.length} more)`}
            </button>
          )}
          <p className="muted small">
            % Daily Value is based on the FDA Daily Values. Calories have no Daily Value.
            Source: USDA FoodData Central (public domain).
          </p>
        </div>

        {/* Health conditions: placeholders until the colour rules are agreed */}
        <div className="card conditions">
          <h2>For health conditions</h2>
          <p className="muted small">General information for anyone with the condition, not medical advice.</p>
          {["Diabetes and insulin resistance", "Hashimoto’s and hypothyroidism", "High blood pressure",
            "IBS and the low-FODMAP diet", "High cholesterol", "Bloating"].map((c) => (
            <div className="condition" key={c}>
              <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">
                <circle cx="12" cy="12" r="8.5" fill="none" stroke="#b9bbc1" strokeWidth="2.5" strokeDasharray="3 3" />
              </svg>
              <strong>{c}</strong>
              <span className="muted small">Coming soon</span>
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

function Donut({ parts, centre }: { parts: { code: string; pct: number; color: string; label: string }[]; centre: string }) {
  const r = 52;
  const c = 2 * Math.PI * r;
  // where each part starts on the ring
  const starts = parts.map((_, i) => parts.slice(0, i).reduce((s, p) => s + (p.pct / 100) * c, 0));
  return (
    <svg width="128" height="128" viewBox="0 0 128 128" role="img"
      aria-label={`Where the calories come from: ${parts.map((p) => `${p.label} ${Math.round(p.pct)}%`).join(", ")}`}>
      <g transform="rotate(-90 64 64)" fill="none" strokeWidth="14">
        {parts.map((p, i) => (
          <circle key={p.code} cx="64" cy="64" r={r} stroke={p.color}
            strokeDasharray={`${Math.max((p.pct / 100) * c - 2, 0)} ${c}`} strokeDashoffset={-starts[i]} />
        ))}
      </g>
      <text x="64" y="62" textAnchor="middle" fontSize="28" fontWeight="900" fill="#1c1d21">{centre}</text>
      <text x="64" y="82" textAnchor="middle" fontSize="13" fill="#5f6168">calories</text>
    </svg>
  );
}
