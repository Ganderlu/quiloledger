import {
  FeatureCta,
  FeatureHero,
  FeatureIcon,
  FeatureMain,
  HighlightCard,
  SectionHeading,
  type FeatureIconName,
} from "../_components/FeaturePage";

const highlights: { icon: FeatureIconName; title: string; body: string }[] = [
  {
    icon: "key",
    title: "Self-custody by design",
    body: "Your keys stay in your control. QuiloxWallet never takes custody of your assets or your recovery phrase.",
  },
  {
    icon: "lock",
    title: "Encrypted end to end",
    body: "Sensitive data is protected in transit and at rest with industry-standard encryption.",
  },
  {
    icon: "shield",
    title: "Two-factor authentication",
    body: "Add a second layer of protection to account access and every sensitive action.",
  },
  {
    icon: "check",
    title: "Independently audited",
    body: "Our infrastructure and smart-contract integrations are reviewed against recognised security standards.",
  },
  {
    icon: "clock",
    title: "Real-time monitoring",
    body: "Unusual activity is flagged quickly so you can review and respond without delay.",
  },
  {
    icon: "bell",
    title: "Transaction confirmations",
    body: "Review every detail before you approve, with clear prompts for each on-chain action.",
  },
];

const practices = [
  "Verify sender addresses before you approve any transfer.",
  "Store your recovery phrase offline and never share it.",
  "Enable two-factor authentication on your account.",
  "Review active sessions and revoke anything unfamiliar.",
];

const badges = ["ISO 27001", "ISO 27701", "Independently audited", "Built on self-custody"];

export default function SecurityFeaturePage() {
  return (
    <FeatureMain>
      <FeatureHero
        eyebrow="Security"
        title="Security built around you, not around us"
        description="Protection at every layer — from self-custody and strong authentication to independent audits — so you can move through Web3 with confidence."
        primary={{ label: "Create your wallet", href: "/welcome" }}
        secondary={{ label: "Read the docs", href: "/docs" }}
        aside={
          <div className="rounded-[1.75rem] border border-zinc-200 bg-white p-6 text-center shadow-[0_16px_45px_rgba(15,23,42,0.10)] dark:border-zinc-800 dark:bg-black">
            <span className="mx-auto grid h-20 w-20 place-items-center rounded-full bg-gradient-to-br from-blue-600 to-emerald-500 text-white shadow-lg">
              <FeatureIcon name="shield" className="h-9 w-9" />
            </span>
            <p className="mt-5 text-base font-semibold text-zinc-950 dark:text-white">
              Self-custody protected
            </p>
            <p className="mt-1 text-sm leading-6 text-zinc-600 dark:text-zinc-300">
              Your assets stay under your control at all times.
            </p>
            <div className="mt-5 grid grid-cols-2 gap-2">
              {["Audited", "Encrypted", "2FA", "Non-custodial"].map((tag) => (
                <span
                  key={tag}
                  className="rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs font-semibold text-zinc-700 dark:border-zinc-800 dark:bg-zinc-900/60 dark:text-zinc-200"
                >
                  {tag}
                </span>
              ))}
            </div>
          </div>
        }
      />

      <section className="mt-16">
        <SectionHeading
          eyebrow="Protection at every layer"
          title="Security that never sleeps"
          description="A defence-in-depth approach that combines strong cryptography, transparent controls and constant monitoring."
        />
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {highlights.map((item) => (
            <HighlightCard key={item.title} {...item} />
          ))}
        </div>
      </section>

      <section className="mt-16">
        <div className="grid items-center gap-10 rounded-[2rem] border border-zinc-200 bg-white px-6 py-10 shadow-sm dark:border-zinc-800 dark:bg-zinc-950 sm:px-10 lg:grid-cols-2">
          <div>
            <span className="text-xs font-semibold uppercase tracking-[0.2em] text-blue-700 dark:text-blue-300">
              Best practices
            </span>
            <h2 className="mt-3 text-3xl font-semibold tracking-tight text-zinc-950 dark:text-white sm:text-4xl">
              Your keys, your crypto
            </h2>
            <p className="mt-4 max-w-xl text-sm leading-6 text-zinc-600 dark:text-zinc-300 sm:text-base sm:leading-7">
              Security is a shared responsibility. QuiloxWallet gives you the
              tools — these habits keep your funds safe.
            </p>
            <ul className="mt-6 space-y-3">
              {practices.map((item) => (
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

          <div className="relative rounded-[1.75rem] bg-zinc-50 p-6 dark:bg-black">
            <p className="text-sm font-semibold text-zinc-950 dark:text-white">
              Standards & assurance
            </p>
            <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-300">
              Independently reviewed and aligned with recognised frameworks.
            </p>
            <div className="mt-5 flex flex-wrap gap-2">
              {badges.map((badge) => (
                <span
                  key={badge}
                  className="inline-flex items-center gap-2 rounded-full border border-zinc-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-zinc-700 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-200"
                >
                  <span className="inline-flex h-1.5 w-1.5 rounded-full bg-emerald-500" />
                  {badge}
                </span>
              ))}
            </div>
            <div className="mt-6 rounded-2xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-950">
              <p className="text-xs leading-5 text-zinc-500 dark:text-zinc-400">
                No system is completely immune to risk. Always keep your recovery
                phrase secure and stay alert to phishing attempts.
              </p>
            </div>
          </div>
        </div>
      </section>

      <FeatureCta
        title="Secure your crypto from day one"
        description="Create a self-custody wallet and get access to the safe, transparent tools that keep your assets in your hands."
        primary={{ label: "Create your wallet", href: "/welcome" }}
        secondary={{ label: "Contact support", href: "/contact" }}
      />
    </FeatureMain>
  );
}
