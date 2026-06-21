import { ReactNode } from "react";

type Tone = "lime" | "coral" | "muted";

const toneClass: Record<Tone, string> = {
  lime: "text-lime",
  coral: "text-coral",
  muted: "text-muted",
};

export function Stamp({
  children,
  tone = "muted",
  className = "",
  rotate,
}: {
  children: ReactNode;
  tone?: Tone;
  className?: string;
  rotate?: number;
}) {
  return (
    <span
      className={`stamp ${toneClass[tone]} ${className}`}
      style={rotate !== undefined ? { transform: `rotate(${rotate}deg)` } : undefined}
    >
      {children}
    </span>
  );
}
