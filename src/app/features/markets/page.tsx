import {
  FeatureCta,
  FeatureHero,
  FeatureMain,
  HighlightCard,
  SectionHeading,
  StepList,
  type FeatureIconName,
} from "../_components/FeaturePage";

const highlights: { icon: FeatureIconName; title: string; body: string }[] = [
  {
    icon: "trending",
    title: "Live market prices",
    body: "Follow continuously updated prices for thousands of crypto assets so you always work from current data.",
  },
  {
    icon: "star",
    title: "Personal watchlists",
    body: "Pin the assets you care about and keep your most important coins one tap away.",
  },
  {
    icon: "bell",
    title: "Price alerts",
    body: "Get notified the moment an asset makes a meaningful move so you never miss a market shift.",
  },
  {
    icon: "gauge",
    title: "Gainers & losers",
    body: "Spot momentum instantly with filters for top gainers, top losers and the highest volume assets.",
  },
  {
    icon: "globe",
    title: "Multi-currency view",
    body: "See every price in NGN, USD or EUR and switch your display currency whenever you need to.",
  },
  {
    icon: "stack",
    title: "Market insights",
    body: "Sector summaries, news and whale activity add context behind the numbers on every asset page.",
  },
];

const steps = [
  {
    title: "Browse the market",
    body: "Scan global prices, charts and rankings to find the assets that match your strategy.",
  },
  {
    title: "Track what matters",
    body: "Build watchlists and set alerts so the coins you follow stay front and centre.",
  },
  {
    title: "Take action",
    body: "Move straight from a market view to buying, selling or swapping within your wallet.",
  },
];

const watchlist = [
  { symbol: "BTC", name: "Bitcoin", change: "+2.41%", up: true },
  { symbol: "ETH", name: "Ethereum", change: "+1.12%", up: true },
  { symbol: "SOL", name: "Solana", change: "-0.86%", up: false },
];

export default function MarketsFeaturePage() {
  return (
    <FeatureMain>
      <FeatureHero
        eyebrow="Markets"
        title="Read the market with total clarity"
        description="Track live prices, build watchlists and act on market movements — all inside one clean, fast dashboard built for crypto natives and first-time traders alike."
        primary={{ label: "Open Markets", href: "/markets" }}
        secondary={{ label: "Get started", href: "/welcome" }}
        aside={
          <div className="rounded-[1.75rem] border border-zinc-200 bg-white p-5 shadow-[0_16px_45px_rgba(15,23,42,0.10)] dark:border-zinc-800 dark:bg-black">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-[0.18em] text-zinc-500 dark:text-zinc-400">
                Watchlist
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-400">
                <span className="inline-flex h-1.5 w-1.5 rounded-full bg-emerald-500" />
                Live
              </span>
            </div>
            <div className="mt-4 space-y-2">
              {watchlist.map((row) => (
                <div
                  key={row.symbol}
                  className="flex items-center justify-between rounded-2xl bg-zinc-50 px-4 py-3 dark:bg-zinc-900/60"
                >
                  <div className="flex items-center gap-3">
                    <span className="grid h-9 w-9 place-items-center rounded-full bg-blue-700 text-[11px] font-bold text-white">
                      {row.symbol}
                    </span>
                    <span className="text-sm font-semibold text-zinc-900 dark:text-white">
                      {row.name}
                    </span>
                  </div>
                  <span
                    className={`text-sm font-semibold tabular-nums ${
                      row.up
                        ? "text-emerald-600 dark:text-emerald-400"
                        : "text-rose-500 dark:text-rose-400"
                    }`}
                  >
                    {row.change}
                  </span>
                </div>
              ))}
            </div>
          </div>
        }
      />

      <section className="mt-16">
        <SectionHeading
          eyebrow="What you get"
          title="Everything you need to follow the market"
          description="A complete market toolkit that keeps you informed, focused and ready to act on the assets that matter to you."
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
          title="From signal to action in three steps"
        />
        <div className="mt-10">
          <StepList steps={steps} />
        </div>
      </section>

      <FeatureCta
        title="Start exploring the market today"
        description="Open the markets dashboard to follow live prices, build your watchlist and act on the coins you believe in."
        primary={{ label: "Open Markets", href: "/markets" }}
        secondary={{ label: "Create your wallet", href: "/welcome" }}
      />
    </FeatureMain>
  );
}
