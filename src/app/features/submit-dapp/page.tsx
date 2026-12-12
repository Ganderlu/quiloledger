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
    icon: "check",
    title: "Working product",
    body: "A live dApp that people can actually use — not a mockup or landing page alone.",
  },
  {
    icon: "globe",
    title: "Supported networks",
    body: "Built on one of the networks the QuiloxWallet ecosystem already supports.",
  },
  {
    icon: "shield",
    title: "Security first",
    body: "Clear, audited contracts and no risky patterns that could put users at risk.",
  },
  {
    icon: "stack",
    title: "Good documentation",
    body: "Enough docs for users to understand what your dApp does and how to use it.",
  },
  {
    icon: "star",
    title: "Real utility",
    body: "A genuine use case that adds value to the wallet experience for its users.",
  },
  {
    icon: "lock",
    title: "Respect for privacy",
    body: "A responsible approach to user data and permissions, aligned with our standards.",
  },
];

const steps = [
  {
    title: "Prepare your dApp",
    body: "Make sure your product is live, on a supported network and well documented.",
  },
  {
    title: "Send your submission",
    body: "Share your details, links and a short description of what your dApp does.",
  },
  {
    title: "Review and list",
    body: "Our team reviews each submission and follows up if anything else is needed.",
  },
];

const checklist = [
  "Project name and website",
  "Supported networks",
  "Contract / app links",
  "Short description",
  "Team or contact details",
];

export default function SubmitDappFeaturePage() {
  return (
    <FeatureMain>
      <FeatureHero
        eyebrow="Build"
        title="Submit your dApp to QuiloxWallet"
        description="Bring your product to the QuiloxWallet ecosystem. If you have built something genuinely useful on a supported network, we would love to review it."
        primary={{ label: "Submit via contact", href: "/contact" }}
        secondary={{ label: "Read the docs", href: "/docs" }}
        aside={
          <div className="rounded-[1.75rem] border border-zinc-200 bg-white p-6 shadow-[0_16px_45px_rgba(15,23,42,0.10)] dark:border-zinc-800 dark:bg-black">
            <p className="text-sm font-semibold text-zinc-950 dark:text-white">
              What to include
            </p>
            <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
              A complete submission helps us review faster.
            </p>
            <ul className="mt-5 space-y-3">
              {checklist.map((item) => (
                <li key={item} className="flex items-center gap-3">
                  <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400">
                    <FeatureIcon name="check" className="h-4 w-4" />
                  </span>
                  <span className="text-sm text-zinc-700 dark:text-zinc-200">
                    {item}
                  </span>
                </li>
              ))}
            </ul>
            <div className="mt-5 rounded-2xl bg-zinc-50 px-4 py-3 text-xs text-zinc-500 dark:bg-zinc-900/60 dark:text-zinc-400">
              Submissions are reviewed manually. Listing is not guaranteed.
            </div>
          </div>
        }
      />

      <section className="mt-16">
        <SectionHeading
          eyebrow="Requirements"
          title="What we look for"
          description="We keep the bar high so the ecosystem stays useful and safe for everyone."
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
          title="From submission to listing"
        />
        <div className="mt-10">
          <StepList steps={steps} />
        </div>
      </section>

      <FeatureCta
        title="Ready to submit your dApp?"
        description="Send us the details of your project and our team will review it against the ecosystem requirements."
        primary={{ label: "Contact us", href: "/contact" }}
        secondary={{ label: "Read the docs", href: "/docs" }}
      />
    </FeatureMain>
  );
}
