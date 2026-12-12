import Image from "next/image";

export default function Loading() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed inset-0 z-[200] flex flex-col items-center justify-center gap-7 bg-white px-6 dark:bg-black"
    >
      <div className="relative">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-1/2 h-[128px] w-[128px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#2a7fff]/25 blur-[64px] sm:h-[156px] sm:w-[156px]"
        />
        <div className="relative overflow-hidden rounded-[30px] shadow-[0_28px_80px_rgba(9,30,66,0.3)] ring-1 ring-black/5 dark:ring-white/10">
          <Image
            src="/quwl.gif"
            alt=""
            width={439}
            height={390}
            unoptimized
            priority
            className="block h-auto w-[168px] sm:w-[196px]"
          />
        </div>
      </div>

      <div className="flex flex-col items-center gap-3">
        <span className="text-[11px] font-semibold uppercase tracking-[.34em] text-zinc-400 dark:text-zinc-500">
          QuiloxWallet
        </span>
        <span aria-hidden="true" className="flex items-center gap-1.5">
          <span className="h-2 w-2 animate-bounce rounded-full bg-[#18c9c2] [animation-delay:-0.3s] motion-reduce:animate-none" />
          <span className="h-2 w-2 animate-bounce rounded-full bg-[#18c9c2] [animation-delay:-0.15s] motion-reduce:animate-none" />
          <span className="h-2 w-2 animate-bounce rounded-full bg-[#18c9c2] motion-reduce:animate-none" />
        </span>
      </div>

      <span className="sr-only">Loading…</span>
    </div>
  );
}
