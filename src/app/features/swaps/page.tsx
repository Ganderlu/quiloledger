import {
  FeatureCta,
  FeatureHero,
  FeatureIcon,
  FeatureMain,
  HighlightCard,
  SectionHeading,
  StepList,
  type FeatureIconName,
} from "../_components/FeaturePage";

const highlights: { icon: FeatureIconName; title: string; body: string }[] = [
  {
    icon: "bolt",
    title: "Instant swaps",
    body: "Exchange one asset for another in seconds with a streamlined, single-screen flow.",
  },
  {
    icon: "gauge",
    title: "Rate previews",
    body: "See the rate, network fee and expected output before you confirm anything.",
  },
  {
    icon: "shield",
    title: "Slippage protection",
    body: "Set your tolerance and let the wallet guard your swap against sudden price moves.",
  },
  {
    icon: "layers",
    title: "Cross-chain ready",
    body: "Swap across supported networks without leaving the app or juggling multiple tools.",
  },
  {
    icon: "swap",
    title: "Any-to-any trading",
    body: "Move between the assets you hold and the ones you want in just a few taps.",
  },
  {
    icon: "check",
    title: "Transparent pricing",
    body: "No hidden markups — every cost is shown up front so you know exactly what you pay.",
  },
];

const steps = [
  {
    title: "Choose your assets",
    body: "Select the asset you are swapping from and the one you want to receive.",
  },
  {
    title: "Preview the rate",
    body: "Review the live rate, fees and expected output before committing.",
  },
  {
    title: "Confirm the swap",
    body: "Approve the transaction and your new asset arrives in your wallet.",
  },
];

export default function SwapsFeaturePage() {
  return (
    <FeatureMain>
      <FeatureHero
        eyebrow="Swaps"
        title="Swap assets in seconds, not steps"
        description="Exchange crypto across supported networks with live rate previews, slippage protection and clear, upfront pricing — all from a single screen."
        primary={{ label: "Open Swap", href: "/swap" }}
        secondary={{ label: "Get started", href: "/welcome" }}
        aside={
          <div className="rounded-[1.75rem] border border-zinc-200 bg-white p-5 shadow-[0_16px_45px_rgba(15,23,42,0.10)] dark:border-zinc-800 dark:bg-black">
            <div className="rounded-2xl bg-zinc-50 p-4 dark:bg-zinc-900/60">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-zinc-500 dark:text-zinc-400">
                You pay
              </p>
              <div className="mt-2 flex items-center justify-between">
                <span className="text-2xl font-semibold text-zinc-950 dark:text-white">
                  1.00
                </span>
                <span className="inline-flex items-center gap-2 rounded-full bg-white px-3 py-1.5 text-sm font-semibold text-zinc-900 shadow-sm dark:bg-zinc-800 dark:text-white">
                  <span className="inline-flex h-5 w-5 rounded-full bg-blue-700" />
                  ETH
                </span>
              </div>
            </div>

            <div className="relative my-2 flex justify-center">
              <span className="grid h-9 w-9 place-items-center rounded-full border border-zinc-200 bg-white text-blue-700 shadow-sm dark:border-zinc-800 dark:bg-zinc-900 dark:text-blue-300">
                <FeatureIcon name="swap" className="h-4 w-4" />
              </span>
            </div>

            <div className="rounded-2xl bg-zinc-50 p-4 dark:bg-zinc-900/60">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-zinc-500 dark:text-zinc-400">
                You receive
              </p>
              <div className="mt-2 flex items-center justify-between">
                <span className="text-2xl font-semibold text-zinc-950 dark:text-white">
                  3,240.18
                </span>
                <span className="inline-flex items-center gap-2 rounded-full bg-white px-3 py-1.5 text-sm font-semibold text-zinc-900 shadow-sm dark:bg-zinc-800 dark:text-white">
                  <span className="inline-flex h-5 w-5 rounded-full bg-emerald-500" />
                  USDC
                </span>
              </div>
            </div>

            <div className="mt-4 flex items-center justify-between text-xs text-zinc-500 dark:text-zinc-400">
              <span>Live rate preview</span>
              <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                Slippage protected
              </span>
            </div>
          </div>
        }
      />

      <section className="mt-16">
        <SectionHeading
          eyebrow="What you get"
          title="Swapping that respects your time and your funds"
          description="Every swap shows you exactly what happens before it happens — with the guardrails that keep your trades predictable."
        />
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {highlights.map((item) => (
            <HighlightCard key={item.title} {...item} />
          ))}
        </div>
      </section>

      <section className="mt-16">
        <SectionHeading
          eyebrow="How it works"
          title="Three steps from one asset to another"
        />
        <div className="mt-10">
          <StepList steps={steps} />
        </div>
      </section>

      <FeatureCta
        title="Ready to make your first swap?"
        description="Open the swap screen to preview a live rate and exchange assets in seconds, safely and transparently."
        primary={{ label: "Open Swap", href: "/swap" }}
        secondary={{ label: "Create your wallet", href: "/welcome" }}
      />
    </FeatureMain>
  );
}
