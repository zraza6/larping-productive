"use client";


export function Progress({ value }: { value: number }) {
  return (
    <div className="pointer-events-none absolute inset-x-[12%] bottom-[3%] h-3 overflow-hidden rounded-full border-2 border-ink bg-cream/70">
      <div className="h-full bg-legit" style={{ width: `${Math.min(1, value) * 100}%` }} />
    </div>
  );
}
