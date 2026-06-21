export function Skeleton({ className = "" }: { className?: string }) {
  return (
    <div
      className={`relative overflow-hidden rounded-[10px] bg-[#161616] ${className}`}
    >
      <div
        className="absolute inset-0 -translate-x-full"
        style={{
          background:
            "linear-gradient(90deg, transparent, rgba(255,255,255,0.04), transparent)",
          animation: "shimmer 1.4s infinite",
        }}
      />
    </div>
  );
}

export function StickerGridSkeleton() {
  return (
    <div className="grid grid-cols-5 gap-2">
      {Array.from({ length: 20 }).map((_, i) => (
        <Skeleton key={i} className="aspect-[3/4]" />
      ))}
    </div>
  );
}
