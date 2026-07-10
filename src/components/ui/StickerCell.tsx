import { useEffect, useRef, useState } from "react";
import { Sparkles, Shield, Users } from "lucide-react";
import { Sticker } from "../../data/album";
import { displayId } from "../../data/catalog";
import { StickerState } from "../../lib/types";

export function StickerCell({
  sticker,
  state,
  onActivate,
}: {
  sticker: Sticker;
  state: StickerState | undefined;
  onActivate: () => void;
}) {
  const [pop, setPop] = useState(false);
  const mounted = useRef(false);

  useEffect(() => {
    if (!mounted.current) {
      mounted.current = true;
      return;
    }
    setPop(true);
    const t = setTimeout(() => setPop(false), 160);
    return () => clearTimeout(t);
  }, [state]);

  const isHave = state === "have";
  const isNeed = state === "need";

  let bg = "bg-[#161616]";
  let numColor = "text-faint";
  let borderColor = "border-line";
  if (isHave) {
    bg = "bg-[#9AE60014]";
    numColor = "text-lime";
    borderColor = "border-lime/60";
  } else if (isNeed) {
    bg = "bg-transparent";
    numColor = "text-coral";
    borderColor = "border-coral/70";
  }

  return (
    <button
      type="button"
      onClick={() => onActivate()}
      aria-label={`${sticker.kind === "card" ? "Card" : "Figurinha"} ${displayId(
        sticker.id
      )}`}
      className={`relative aspect-[3/4] rounded-[10px] border ${borderColor} ${bg} ${
        sticker.metallic ? "metallic" : ""
      } overflow-hidden flex flex-col items-center justify-center select-none transition-transform duration-150 ease-smooth active:scale-[0.97] ${
        pop ? "animate-pop" : ""
      }`}
    >
      {/* inner printed border */}
      <span
        className="pointer-events-none absolute inset-[3px] rounded-[7px] border-2"
        style={{ borderColor: "#1F1F1F" }}
      />

      {/* "peeled corner" tag when owned */}
      {isHave && (
        <span
          className="pointer-events-none absolute -top-px -right-px h-0 w-0"
          style={{
            borderTop: "14px solid #9AE600",
            borderLeft: "14px solid transparent",
            opacity: 0.85,
          }}
        />
      )}

      {sticker.metallic && (
        <Sparkles
          size={11}
          className="absolute top-1.5 left-1.5 text-title/40"
          strokeWidth={1.5}
        />
      )}

      {/* icon hint for special cells */}
      {sticker.kind === "crest" && (
        <Shield
          size={16}
          className={`mb-1 ${numColor} opacity-70`}
          strokeWidth={1.5}
        />
      )}
      {sticker.kind === "team-photo" && (
        <Users
          size={16}
          className={`mb-1 ${numColor} opacity-70`}
          strokeWidth={1.5}
        />
      )}

      <span
        className={`font-display font-700 leading-none tabular ${numColor} ${
          sticker.label.length > 2 ? "text-lg" : "text-2xl"
        }`}
      >
        {sticker.label}
      </span>
      {sticker.code && (
        <span className="mt-1 text-[9px] font-600 tracking-wider text-faint/80 uppercase">
          {sticker.code}
        </span>
      )}
    </button>
  );
}
