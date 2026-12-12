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
    icon: "stack",
    title: "Stake your holdings",
    body: "Put supported assets to work and track your position from a single, clear dashboard.",
  },
  {
    icon: "clock",
    title: "Flexible and locked options",
    body: "Choose the staking term that matches your plans, from flexible to fixed periods.",
  },
  {
    icon: "gauge",
    title: "Transparent rewards",
    body: "See projected rewards and current rates before you commit — no surprises.",
  },
  {
    icon: "layers",
    title: "Validator selection",
    body: "Delegate to trusted validators and understand who is securing the network for you.",
  },
  {
    icon: "swap",
    title: "Unstake when you need",
    body: "Manage your positions with clear timelines for when funds become available again.",
  },
  {
    icon: "check",
    title: "Reward tracking",
    body: "Follow accrued rewards over time so your staking performance is always visible.",
  },
];

const steps = [
  {
    title: "Choose an asset",
    body: "Pick from the supported proof-of-stake assets available in your wallet.",
  },
  {
    title: "Select a term",
    body: "Compare flexible and fixed staking options and review the projected rewards.",
  },
  {
    title: "Start earning",
    body: "Confirm your stake and track rewards as they accrue over time.",
  },
];

export default function StakingFeaturePage() {
  return (
    <FeatureMain>
      <FeatureHero
        eyebrow="Staking"
        title="Put your crypto to work"
        description="Stake supported assets, follow transparent reward rates and manage your positions with clear timelines — all from inside your QuiloxWallet dashboard."
        primary={{ label: "Start staking", href: "/welcome" }}
        secondary={{ label: "Explore markets", href: "/features/markets" }}
        aside={
          <div className="rounded-[1.75rem] border border-zinc-200 bg-white p-6 shadow-[0_16px_45px_rgba(15,23,42,0.10)] dark:border-zinc-800 dark:bg-black">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <span className="grid h-11 w-11 place-items-center rounded-full bg-gradient-to-br from-blue-600 to-emerald-500 text-white">
                  <FeatureIcon name="stack" className="h-5 w-5" />
                </span>
                <div>
                  <p className="text-sm font-semibold text-zinc-950 dark:text-white">
                    Staking position
                  </p>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400">
                    Flexible term
                  </p>
                </div>
              </div>
              <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-400">
                Active
              </span>
            </div>

            <div className="mt-5 grid grid-cols-2 gap-3">
              <div className="rounded-2xl bg-zinc-50 p-4 dark:bg-zinc-900/60">
                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                  Staked
                </p>
                <p className="mt-1 text-lg font-semibold text-zinc-950 dark:text-white">
                  42.5 SOL
                </p>
              </div>
              <div className="rounded-2xl bg-zinc-50 p-4 dark:bg-zinc-900/60">
                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                  Rewards accrued
                </p>
                <p className="mt-1 text-lg font-semibold text-emerald-600 dark:text-emerald-400">
                  +0.86 SOL
                </p>
              </div>
            </div>

            <p className="mt-4 text-[11px] leading-5 text-zinc-500 dark:text-zinc-400">
              Reward rates vary by asset and network conditions and are not
              guaranteed. Figures shown are illustrative.
            </p>
          </div>
        }
      />

      <section className="mt-16">
        <SectionHeading
          eyebrow="What you get"
          title="Staking without the guesswork"
          description="Clear terms, visible rewards and straightforward controls so you always know where your stake stands."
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
          title="Start staking in three simple steps"
        />
        <div className="mt-10">
          <StepList steps={steps} />
        </div>
        <div className="mt-6 rounded-2xl border border-amber-200 bg-amber-50 p-4 dark:border-amber-500/30 dark:bg-amber-500/10">
          <p className="text-xs leading-5 text-amber-800 dark:text-amber-200">
            Staking involves risk, including the possibility of losing access to
            rewards or assets during the staking period. Rates are variable and
            not guaranteed. Only stake what you understand.
          </p>
        </div>
      </section>

      <FeatureCta
        title="Explore staking with QuiloxWallet"
        description="Create your wallet and review available staking options with transparent terms and clear reward tracking."
        primary={{ label: "Create your wallet", href: "/welcome" }}
        secondary={{ label: "Contact support", href: "/contact" }}
      />
    </FeatureMain>
  );
}
