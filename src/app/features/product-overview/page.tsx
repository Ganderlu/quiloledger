import {
  FeatureCta,
  FeatureHero,
  FeatureIcon,
  FeatureMain,
  HighlightCard,
  SectionHeading,
  type FeatureIconName,
} from "../_components/FeaturePage";

const capabilities: { icon: FeatureIconName; title: string; body: string }[] = [
  {
    icon: "trending",
    title: "Market tracking",
    body: "Live prices, charts, watchlists and alerts so you always know where the market stands.",
  },
  {
    icon: "swap",
    title: "Instant swaps",
    body: "Exchange one asset for another in seconds with transparent rates and slippage protection.",
  },
  {
    icon: "bolt",
    title: "Receive & send",
    body: "Get paid with a QR code and move assets anywhere through a clear, reviewable flow.",
  },
  {
    icon: "stack",
    title: "Staking",
    body: "Put supported assets to work with flexible terms and transparent reward tracking.",
  },
  {
    icon: "layers",
    title: "Virtual card",
    body: "Request a card tied to your wallet for spending, managed right from your dashboard.",
  },
  {
    icon: "shield",
    title: "Security & self-custody",
    body: "Your keys stay yours, protected by encryption, two-factor authentication and audits.",
  },
];

const pillars = [
  "Non-custodial by default — you hold your keys.",
  "One dashboard for markets, swaps, cards and transfers.",
  "Multi-currency pricing in NGN, USD and EUR.",
  "Built on a modular, multi-chain wallet core.",
  "Clear fees and rates shown before you confirm.",
  "Support that is reachable whenever you need it.",
];

export default function ProductOverviewPage() {
  return (
    <FeatureMain>
      <FeatureHero
        eyebrow="Product overview"
        title="One wallet for your entire crypto journey"
        description="QuiloxWallet brings markets, swaps, transfers, staking and cards together in a single, self-custodial app — designed to make digital assets feel simple and safe."
        primary={{ label: "Get started", href: "/welcome" }}
        secondary={{ label: "Explore features", href: "/features" }}
        aside={
          <div className="rounded-[1.75rem] border border-zinc-200 bg-white p-6 shadow-[0_16px_45px_rgba(15,23,42,0.10)] dark:border-zinc-800 dark:bg-black">
            <p className="text-sm font-semibold text-zinc-950 dark:text-white">
              What&apos;s inside
            </p>
            <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
              Everything you would expect, in one place.
            </p>
            <ul className="mt-5 space-y-3">
              {[
                "Markets & watchlists",
                "Instant swaps",
                "Receive & send",
                "Staking positions",
                "Virtual card",
                "Security & self-custody",
              ].map((item) => (
                <li key={item} className="flex items-center gap-3">
                  <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-blue-50 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300">
                    <FeatureIcon name="check" className="h-4 w-4" />
                  </span>
                  <span className="text-sm text-zinc-700 dark:text-zinc-200">
                    {item}
                  </span>
                </li>
              ))}
            </ul>
            <div className="mt-5 rounded-2xl bg-zinc-50 px-4 py-3 text-xs text-zinc-500 dark:bg-zinc-900/60 dark:text-zinc-400">
              The same experience on web, desktop and mobile.
            </div>
          </div>
        }
      />

      <section className="mt-16">
        <SectionHeading
          eyebrow="Capabilities"
          title="Built for every step of the journey"
          description="Each part of QuiloxWallet is designed to work on its own — and even better together."
        />
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {capabilities.map((item) => (
            <HighlightCard key={item.title} {...item} />
          ))}
        </div>
      </section>

      <section className="mt-16">
        <div className="grid items-center gap-10 rounded-[2rem] border border-zinc-200 bg-white px-6 py-10 shadow-sm dark:border-zinc-800 dark:bg-zinc-950 sm:px-10 lg:grid-cols-2">
          <div>
            <span className="text-xs font-semibold uppercase tracking-[0.2em] text-blue-700 dark:text-blue-300">
              How it fits together
            </span>
            <h2 className="mt-3 text-3xl font-semibold tracking-tight text-zinc-950 dark:text-white sm:text-4xl">
              A single, coherent experience
            </h2>
            <p className="mt-4 max-w-xl text-sm leading-7 text-zinc-600 dark:text-zinc-300 sm:text-base">
              Rather than stitching together disconnected tools, QuiloxWallet
              unifies every core activity behind one clean interface and a shared
              wallet core — so moving from a market view to a swap, a transfer or
              a card happens without friction.
            </p>
          </div>

          <div className="rounded-[1.75rem] bg-zinc-50 p-6 dark:bg-black">
            <ul className="space-y-3">
              {pillars.map((item) => (
                <li key={item} className="flex items-start gap-3">
                  <span className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400">
                    <FeatureIcon name="check" className="h-4 w-4" />
                  </span>
                  <span className="text-sm leading-6 text-zinc-700 dark:text-zinc-200">
                    {item}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <FeatureCta
        title="Experience the full product"
        description="Create your wallet and explore the complete QuiloxWallet experience, from markets to cards and everything in between."
        primary={{ label: "Create your wallet", href: "/welcome" }}
        secondary={{ label: "See all features", href: "/features" }}
      />
    </FeatureMain>
  );
}
