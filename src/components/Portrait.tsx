"use client";


export function Portrait({ src, children }: { src: string; children: React.ReactNode }) {
  return (
    <div className="grid gap-3 sm:grid-cols-[11rem_1fr] sm:gap-5">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src} alt="" className="mx-auto h-32 rounded-md bg-gold/50 object-cover object-top sm:h-auto sm:w-full sm:self-start" />
      <div>{children}</div>
    </div>
  );
}
