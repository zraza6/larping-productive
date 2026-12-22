"use client";


export function Bar({ name, value, text, color }: { name: string; value: number; text: string; color: string }) {
  return (
    <div>
      <div className="flex justify-between gap-2 text-[11px] leading-tight font-semibold sm:text-sm"><span className="truncate">{name}</span><span className="tabular-nums">{text}</span></div>
      <div className="mt-0.5 h-2 overflow-hidden rounded-full bg-cream/20 sm:h-3">
        <div className={`h-full rounded-full transition-[width] duration-200 ${color}`} style={{ width: `${value}%` }} />
      </div>
    </div>
  );
}
