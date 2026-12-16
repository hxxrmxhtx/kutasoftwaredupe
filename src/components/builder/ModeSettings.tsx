"use client";

import { MODE_LABEL, splitCounts, type ModeConfig, type WorksheetMode } from "@/engine/worksheet";
import { DIFFICULTIES, DIFFICULTY_LABEL, KTCA_CATEGORIES, KTCA_LABEL } from "@/lib/types";

interface Props {
  config: ModeConfig;
  onChange: (c: ModeConfig) => void;
}

const MODE_HELP: Record<WorksheetMode, string> = {
  daily: "50% Mild (K), 35% Medium (K/A), 15% Spicy (T/C). Routine practice, no forced KTCA spread.",
  tiered: "Three labelled sections for differentiated instruction.",
  ktca: "Knowledge, Thinking, Communication and Application sections with editable marks.",
  custom: "Pick how many of each difficulty and which KTCA categories are allowed.",
};

const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, Number.isFinite(n) ? n : lo));

function NumberField({ label, value, onChange, max = 30, min = 0 }: { label: string; value: number; onChange: (n: number) => void; max?: number; min?: number }) {
  return (
    <label className="flex items-center justify-between gap-2 text-sm">
      <span>{label}</span>
      <input
        type="number"
        min={min}
        max={max}
        value={value}
        onChange={(e) => onChange(clamp(parseInt(e.target.value, 10), min, max))}
        className="w-16 rounded border border-slate-300 px-2 py-1 text-right"
      />
    </label>
  );
}

export function ModeSettings({ config, onChange }: Props) {
  const set = (patch: Partial<ModeConfig>) => onChange({ ...config, ...patch });
  const [m, me, s] = splitCounts(config.dailyTotal, [0.5, 0.35, 0.15]);

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-1" role="radiogroup" aria-label="Worksheet mode">
        {(Object.keys(MODE_LABEL) as WorksheetMode[]).map((mode) => (
          <button
            key={mode}
            type="button"
            role="radio"
            aria-checked={config.mode === mode}
            onClick={() => set({ mode })}
            className={`rounded-md border px-2 py-1.5 text-xs font-medium ${config.mode === mode ? "border-indigo-600 bg-indigo-50 text-indigo-700" : "border-slate-200 hover:bg-slate-50"}`}
          >
            {MODE_LABEL[mode]}
          </button>
        ))}
      </div>
      <p className="text-xs text-slate-500">{MODE_HELP[config.mode]}</p>

      {config.mode === "daily" && (
        <div className="space-y-1">
          <NumberField label="Questions" value={config.dailyTotal} min={1} max={40} onChange={(n) => set({ dailyTotal: n })} />
          <p className="text-xs text-slate-500">
            {m} mild · {me} medium · {s} spicy
          </p>
        </div>
      )}

      {config.mode === "tiered" &&
        DIFFICULTIES.map((d) => (
          <NumberField
            key={d}
            label={DIFFICULTY_LABEL[d]}
            value={config.tieredCounts[d]}
            onChange={(n) => set({ tieredCounts: { ...config.tieredCounts, [d]: n } })}
          />
        ))}

      {config.mode === "ktca" && (
        <table className="w-full text-sm">
          <thead>
            <tr className="text-xs text-slate-500">
              <th className="text-left font-medium">Category</th>
              <th className="font-medium">Qs</th>
              <th className="font-medium">Marks each</th>
            </tr>
          </thead>
          <tbody>
            {KTCA_CATEGORIES.map((k) => (
              <tr key={k}>
                <td title={KTCA_LABEL[k]}>{k} <span className="text-xs text-slate-500">{KTCA_LABEL[k].split(" ")[0]}</span></td>
                <td>
                  <input
                    type="number"
                    min={0}
                    max={20}
                    aria-label={`${KTCA_LABEL[k]} question count`}
                    value={config.ktcaCounts[k]}
                    onChange={(e) => set({ ktcaCounts: { ...config.ktcaCounts, [k]: clamp(parseInt(e.target.value, 10), 0, 20) } })}
                    className="w-14 rounded border border-slate-300 px-1 py-0.5 text-right"
                  />
                </td>
                <td>
                  <input
                    type="number"
                    min={1}
                    max={20}
                    aria-label={`${KTCA_LABEL[k]} marks per question`}
                    value={config.ktcaMarks[k]}
                    onChange={(e) => set({ ktcaMarks: { ...config.ktcaMarks, [k]: clamp(parseInt(e.target.value, 10), 1, 20) } })}
                    className="w-14 rounded border border-slate-300 px-1 py-0.5 text-right"
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      {config.mode === "custom" && (
        <div className="space-y-2">
          {DIFFICULTIES.map((d) => (
            <label key={d} className="block text-sm">
              <span className="flex justify-between">
                <span>{DIFFICULTY_LABEL[d]}</span>
                <span className="tabular-nums text-slate-600">{config.customCounts[d]}</span>
              </span>
              <input
                type="range"
                min={0}
                max={15}
                value={config.customCounts[d]}
                onChange={(e) => set({ customCounts: { ...config.customCounts, [d]: Number(e.target.value) } })}
                className="w-full accent-indigo-600"
              />
            </label>
          ))}
          <div className="flex flex-wrap gap-1">
            {KTCA_CATEGORIES.map((k) => (
              <button
                key={k}
                type="button"
                aria-pressed={config.customKtca[k]}
                title={KTCA_LABEL[k]}
                onClick={() => set({ customKtca: { ...config.customKtca, [k]: !config.customKtca[k] } })}
                className={`rounded-full border px-3 py-0.5 text-xs font-semibold ${config.customKtca[k] ? "border-indigo-600 bg-indigo-600 text-white" : "border-slate-300 text-slate-500"}`}
              >
                {k}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
