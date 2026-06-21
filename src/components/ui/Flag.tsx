import { flagUrl } from "../../data/album";

export function Flag({
  code,
  className = "",
  size = 28,
}: {
  code: string;
  className?: string;
  size?: number;
}) {
  return (
    <img
      src={flagUrl(code)}
      alt=""
      width={size}
      height={Math.round(size * 0.66)}
      loading="lazy"
      className={`object-cover rounded-[4px] border border-line ${className}`}
      style={{
        width: size,
        height: Math.round(size * 0.66),
        filter: "saturate(0.82) brightness(0.95)",
      }}
    />
  );
}
