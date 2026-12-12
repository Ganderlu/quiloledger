import Image from "next/image";
import {
  FeatureCta,
  FeatureHero,
  FeatureIcon,
  FeatureMain,
  HighlightCard,
  SectionHeading,
  type FeatureIconName,
} from "../features/_components/FeaturePage";

const values: { icon: FeatureIconName; title: string; body: string }[] = [
  {
    icon: "shield",
    title: "Security by design",
    body: "Protection is engineered into every layer of the product, never bolted on as an afterthought.",
  },
  {
    icon: "key",
    title: "Self-custody first",
    body: "Your keys stay in your hands. We build tools that keep you in full control of your assets.",
  },
  {
    icon: "check",
    title: "Radical transparency",
    body: "Every fee, rate and step is shown clearly before you confirm — no hidden surprises.",
  },
  {
    icon: "star",
    title: "User obsessed",
    body: "We obsess over the details so managing crypto feels calm, clear and genuinely simple.",
  },
  {
    icon: "globe",
    title: "Borderless access",
    body: "Crypto should work for everyone, everywhere — across networks, regions and currencies.",
  },
  {
    icon: "layers",
    title: "Built to scale",
    body: "A modular foundation that grows with the ecosystem and the people who use it.",
  },
];

const principles = [
  "We never take custody of your keys or funds.",
  "We show every fee and rate before you confirm.",
  "We choose clarity over clutter in every screen.",
  "We protect your data and respect your privacy.",
  "We ship improvements continuously and honestly.",
];

const atAGlance = [
  "Non-custodial",
  "Multi-chain",
  "24/7 support",
  "Self-serve",
];

export default function AboutPage() {
  return (
    <FeatureMain>
      <FeatureHero
        eyebrow="About us"
        title="Building the future of self-custody finance"
        description="QuiloxWallet is a self-custodial crypto wallet built to make digital assets simple, safe and accessible — for first-time users and seasoned traders alike."
        primary={{ label: "Create your wallet", href: "/welcome" }}
        secondary={{ label: "Contact us", href: "/contact" }}
        aside={
          <div className="rounded-[1.75rem] border border-zinc-200 bg-white p-8 text-center shadow-[0_16px_45px_rgba(15,23,42,0.10)] dark:border-zinc-800 dark:bg-black">
            <span className="mx-auto grid h-20 w-20 place-items-center rounded-3xl bg-zinc-50 dark:bg-zinc-900">
              <Image
                src="/quilox.png"
                alt="QuiloxWallet"
                width={56}
                height={56}
                className="h-14 w-14 rounded-2xl object-contain"
              />
            </span>
            <p className="mt-5 text-xl font-semibold tracking-tight text-zinc-950 dark:text-white">
              QuiloxWallet
            </p>
            <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
              Trade smarter
            </p>
            <div className="mt-6 grid grid-cols-2 gap-2">
              {atAGlance.map((tag) => (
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
        <div className="grid items-center gap-10 rounded-[2rem] border border-zinc-200 bg-white px-6 py-10 shadow-sm dark:border-zinc-800 dark:bg-zinc-950 sm:px-10 lg:grid-cols-2">
          <div>
            <span className="text-xs font-semibold uppercase tracking-[0.2em] text-blue-700 dark:text-blue-300">
              Our mission
            </span>
            <h2 className="mt-3 text-3xl font-semibold tracking-tight text-zinc-950 dark:text-white sm:text-4xl">
              Making crypto simple and safe for everyone
            </h2>
          </div>
          <div className="space-y-4 text-sm leading-7 text-zinc-600 dark:text-zinc-300 sm:text-base">
            <p>
              QuiloxWallet exists to remove the friction and fear from digital
              assets. We believe managing crypto should feel as effortless as any
              modern app — while keeping you in complete control of your funds.
            </p>
            <p>
              From live markets and instant swaps to receiving, sending and
              staking, every feature is designed around clarity, security and a
              deep respect for the people who depend on it.
            </p>
          </div>
        </div>
      </section>

      <section className="mt-16">
        <SectionHeading
          eyebrow="What we stand for"
          title="The principles behind the product"
          description="A few commitments that shape every decision we make and every screen we ship."
        />
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {values.map((item) => (
            <HighlightCard key={item.title} {...item} />
          ))}
        </div>
      </section>

      <section className="mt-16">
        <div className="grid items-center gap-10 rounded-[2rem] border border-zinc-200 bg-white px-6 py-10 shadow-sm dark:border-zinc-800 dark:bg-zinc-950 sm:px-10 lg:grid-cols-2">
          <div className="order-2 lg:order-1">
            <div className="relative rounded-[1.75rem] bg-zinc-50 p-6 dark:bg-black">
              <p className="text-sm font-semibold text-zinc-950 dark:text-white">
                Our commitments
              </p>
              <ul className="mt-4 space-y-3">
                {principles.map((item) => (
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

          <div className="order-1 lg:order-2">
            <span className="text-xs font-semibold uppercase tracking-[0.2em] text-blue-700 dark:text-blue-300">
              How we build
            </span>
            <h2 className="mt-3 text-3xl font-semibold tracking-tight text-zinc-950 dark:text-white sm:text-4xl">
              Trust, earned line by line
            </h2>
            <p className="mt-4 max-w-xl text-sm leading-7 text-zinc-600 dark:text-zinc-300 sm:text-base">
              Great products are built on trust. We earn it by being honest about
              what our software does, by shipping carefully, and by putting your
              security and control ahead of everything else.
            </p>
          </div>
        </div>
      </section>

      <FeatureCta
        title="Join us in shaping self-custody finance"
        description="Create your wallet in minutes and experience crypto that feels simple, secure and genuinely yours."
        primary={{ label: "Create your wallet", href: "/welcome" }}
        secondary={{ label: "Contact us", href: "/contact" }}
      />
    </FeatureMain>
  );
}
