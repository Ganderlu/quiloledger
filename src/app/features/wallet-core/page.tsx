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
    icon: "layers",
    title: "Modular architecture",
    body: "Compose the wallet from focused modules — keys, signing, networking and storage.",
  },
  {
    icon: "key",
    title: "Self-custody key management",
    body: "Deterministic wallets and secure key handling built to keep users in control.",
  },
  {
    icon: "globe",
    title: "Multi-chain by default",
    body: "One core for the networks your users care about, with a consistent developer surface.",
  },
  {
    icon: "lock",
    title: "Secure signing",
    body: "Isolated signing flows that reduce the surface area for mistakes and misuse.",
  },
  {
    icon: "stack",
    title: "Open APIs & SDKs",
    body: "Documented interfaces that make it quick to integrate the core into your product.",
  },
  {
    icon: "shield",
    title: "Battle-tested security",
    body: "Written to be reviewed, audited and relied on in production environments.",
  },
];

const modules = [
  "Key & account management",
  "Transaction building and signing",
  "Network and RPC abstraction",
  "Encrypted local storage",
  "Event and status tracking",
  "Typed SDKs and examples",
];

const code = [
  { text: "import { WalletCore } from \"@quiloxwallet/core\";", accent: true },
  { text: "" },
  { text: "const wallet = await WalletCore.create({" },
  { text: "  network: \"ethereum\"," },
  { text: "  custody: \"self\"," },
  { text: "});" },
  { text: "" },
  { text: "await wallet.signTransaction(tx);" },
];

export default function WalletCoreFeaturePage() {
  return (
    <FeatureMain>
      <FeatureHero
        eyebrow="Wallet Core"
        title="The infrastructure behind every wallet"
        description="Wallet Core is the self-custody engine that powers QuiloxWallet — modular, multi-chain and built for developers who care about security and clean APIs."
        primary={{ label: "Read the docs", href: "/docs" }}
        secondary={{ label: "Get started", href: "/welcome" }}
        aside={
          <div className="overflow-hidden rounded-[1.75rem] border border-zinc-800 bg-zinc-950 shadow-[0_16px_45px_rgba(15,23,42,0.35)]">
            <div className="flex items-center gap-1.5 border-b border-zinc-800 px-4 py-3">
              <span className="h-2.5 w-2.5 rounded-full bg-rose-400" />
              <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
              <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
              <span className="ml-3 font-mono text-xs text-zinc-400">
                wallet.ts
              </span>
            </div>
            <pre className="overflow-x-auto px-5 py-5 font-mono text-[12.5px] leading-6 text-zinc-300">
              <code>
                {code.map((line, index) => (
                  <span
                    key={index}
                    className={`block ${
                      line.accent ? "text-emerald-400" : ""
                    }`}
                  >
                    {line.text || "\u00A0"}
                  </span>
                ))}
              </code>
            </pre>
          </div>
        }
      />

      <section className="mt-16">
        <SectionHeading
          eyebrow="Why Wallet Core"
          title="Built for developers and their users"
          description="A dependable foundation that handles the hard parts of crypto so your team can focus on the product."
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
              What&apos;s inside
            </span>
            <h2 className="mt-3 text-3xl font-semibold tracking-tight text-zinc-950 dark:text-white sm:text-4xl">
              One core, every building block
            </h2>
            <p className="mt-4 max-w-xl text-sm leading-6 text-zinc-600 dark:text-zinc-300 sm:text-base sm:leading-7">
              Wallet Core packages the essential pieces of a modern wallet into
              a coherent, well-documented toolkit.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <a
                href="/docs"
                className="inline-flex h-12 items-center justify-center rounded-full bg-blue-700 px-8 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-blue-800 dark:bg-white dark:text-black dark:hover:bg-zinc-200"
              >
                Read the docs
              </a>
              <a
                href="/contact"
                className="inline-flex h-12 items-center justify-center rounded-full border border-zinc-300 px-8 text-sm font-semibold text-zinc-950 transition-colors hover:bg-zinc-100 dark:border-zinc-800 dark:text-white dark:hover:bg-white/10"
              >
                Talk to us
              </a>
            </div>
          </div>

          <div className="rounded-[1.75rem] bg-zinc-50 p-6 dark:bg-black">
            <ul className="space-y-3">
              {modules.map((item) => (
                <li key={item} className="flex items-start gap-3">
                  <span className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full bg-blue-50 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300">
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
        title="Build on Wallet Core"
        description="Explore the documentation to integrate self-custody wallet functionality into your own product."
        primary={{ label: "Read the docs", href: "/docs" }}
        secondary={{ label: "Contact us", href: "/contact" }}
      />
    </FeatureMain>
  );
}
