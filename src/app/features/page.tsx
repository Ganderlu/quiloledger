import Link from "next/link";
import {
  FeatureCta,
  FeatureHero,
  FeatureIcon,
  FeatureMain,
  SectionHeading,
  type FeatureIconName,
} from "./_components/FeaturePage";

const featureLinks: {
  icon: FeatureIconName;
  title: string;
  body: string;
  href: string;
}[] = [
  {
    icon: "trending",
    title: "Markets",
    body: "Follow live prices, build watchlists and act on market movements.",
    href: "/features/markets",
  },
  {
    icon: "shield",
    title: "Security",
    body: "Self-custody, encryption and independent audits at every layer.",
    href: "/features/security",
  },
  {
    icon: "swap",
    title: "Swaps",
    body: "Exchange assets in seconds with live rates and slippage protection.",
    href: "/features/swaps",
  },
  {
    icon: "stack",
    title: "Staking",
    body: "Put supported assets to work with transparent terms and reward tracking.",
    href: "/features/staking",
  },
  {
    icon: "bolt",
    title: "Receive",
    body: "Generate addresses and QR codes to get paid in crypto effortlessly.",
    href: "/features/receive",
  },
  {
    icon: "check",
    title: "Send",
    body: "Move assets anywhere with a clear, reviewable transfer flow.",
    href: "/features/send",
  },
  {
    icon: "layers",
    title: "Wallet Core",
    body: "The modular, self-custody engine behind every QuiloxWallet.",
    href: "/features/wallet-core",
  },
  {
    icon: "globe",
    title: "Submit dApp",
    body: "Bring your product to the QuiloxWallet ecosystem.",
    href: "/features/submit-dapp",
  },
];

export default function FeaturesHubPage() {
  return (
    <FeatureMain>
      <FeatureHero
        eyebrow="Features"
        title="Explore everything QuiloxWallet can do"
        description="From live markets and instant swaps to receiving, sending and staking — discover the tools that make managing crypto simple, safe and genuinely yours."
        primary={{ label: "Get started", href: "/welcome" }}
        secondary={{ label: "Read the docs", href: "/docs" }}
      />

      <section className="mt-16">
        <SectionHeading
          eyebrow="The complete toolkit"
          title="One wallet, every essential"
          description="Pick a feature to learn how it works and jump straight into the app."
        />
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {featureLinks.map((item) => (
            <Link
              key={item.title}
              href={item.href}
              className="group flex flex-col rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm transition-colors hover:border-blue-200 dark:border-zinc-800 dark:bg-zinc-950 dark:hover:border-blue-500/40"
            >
              <span className="grid h-11 w-11 place-items-center rounded-xl bg-blue-50 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300">
                <FeatureIcon name={item.icon} />
              </span>
              <h3 className="mt-4 text-base font-semibold text-zinc-950 dark:text-white">
                {item.title}
              </h3>
              <p className="mt-2 flex-1 text-sm leading-6 text-zinc-600 dark:text-zinc-300">
                {item.body}
              </p>
              <span className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-blue-700 dark:text-blue-300">
                Learn more
                <span
                  aria-hidden="true"
                  className="transition-transform group-hover:translate-x-0.5"
                >
                  →
                </span>
              </span>
            </Link>
          ))}
        </div>
      </section>

      <FeatureCta
        title="Ready to explore QuiloxWallet?"
        description="Create your wallet in minutes and get access to the full suite of tools built for modern crypto."
        primary={{ label: "Create your wallet", href: "/welcome" }}
        secondary={{ label: "Contact us", href: "/contact" }}
      />
    </FeatureMain>
  );
}
