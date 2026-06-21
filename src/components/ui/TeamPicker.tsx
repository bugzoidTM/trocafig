import { ALL_TEAMS } from "../../data/album";
import { Flag } from "./Flag";
import { Check } from "lucide-react";

export function TeamPicker({
  value,
  onChange,
}: {
  value: string;
  onChange: (code: string) => void;
}) {
  return (
    <div className="grid max-h-52 grid-cols-2 gap-2 overflow-y-auto rounded-input border border-line bg-base p-2">
      {ALL_TEAMS.map((t) => {
        const active = value === t.code;
        return (
          <button
            key={t.code}
            type="button"
            onClick={() => onChange(t.code)}
            className={`flex items-center gap-2 rounded-[8px] border px-2.5 py-2 text-left transition-colors duration-150 ${
              active
                ? "border-lime/60 bg-lime/10"
                : "border-line bg-surface hover:border-faint"
            }`}
          >
            <Flag code={t.flag} size={24} />
            <span className="flex-1 truncate text-xs text-title">{t.name}</span>
            {active ? (
              <Check size={14} className="text-lime" strokeWidth={2.4} />
            ) : (
              <span className="font-display text-[10px] font-500 text-faint">
                {t.code}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
