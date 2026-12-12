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
    title: "Fast transfers",
    body: "Send crypto to any wallet address in seconds, with live confirmation status.",
  },
  {
    icon: "check",
    title: "Review before you send",
    body: "A clear summary shows the recipient, amount and fee before anything is broadcast.",
  },
  {
    icon: "gauge",
    title: "Fee control",
    body: "Choose the network speed that suits you and see the cost up front, every time.",
  },
  {
    icon: "star",
    title: "Saved recipients",
    body: "Keep frequently used addresses on hand so you never have to paste them twice.",
  },
  {
    icon: "globe",
    title: "Multi-network support",
    body: "Send across the networks you use, with the correct chain always clearly labelled.",
  },
  {
    icon: "stack",
    title: "Full history",
    body: "Every outgoing transfer is recorded with its status so you can track it to completion.",
  },
];

const steps = [
  {
    title: "Enter the recipient",
    body: "Paste a wallet address or pick a saved one, then choose the asset and network.",
  },
  {
    title: "Review the details",
    body: "Check the amount, network fee and total before you confirm the transfer.",
  },
  {
    title: "Confirm and send",
    body: "Approve the transaction and follow its progress until it is confirmed on-chain.",
  },
];

const transfer = [
  { label: "Recipient", value: "0x9a2e…4f07", mono: true },
  { label: "Amount", value: "0.5 ETH", mono: false },
  { label: "Network", value: "Ethereum", mono: false },
  { label: "Est. fee", value: "0.0008 ETH", mono: true },
];

export default function SendFeaturePage() {
  return (
    <FeatureMain>
      <FeatureHero
        eyebrow="Send"
        title="Send crypto anywhere, in seconds"
        description="Move assets to any wallet with a clear, reviewable flow — confirm the recipient, amount and fee before a single coin leaves your wallet."
        primary={{ label: "Open Send", href: "/send" }}
        secondary={{ label: "Get started", href: "/welcome" }}
        aside={
          <div className="rounded-[1.75rem] border border-zinc-200 bg-white p-6 shadow-[0_16px_45px_rgba(15,23,42,0.10)] dark:border-zinc-800 dark:bg-black">
            <div className="flex items-center gap-3">
              <span className="grid h-11 w-11 place-items-center rounded-full bg-gradient-to-br from-blue-600 to-emerald-500 text-white">
                <FeatureIcon name="swap" className="h-5 w-5" />
              </span>
              <div>
                <p className="text-sm font-semibold text-zinc-950 dark:text-white">
                  New transfer
                </p>
                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                  Review before sending
                </p>
              </div>
            </div>

            <dl className="mt-5 space-y-2">
              {transfer.map((row) => (
                <div
                  key={row.label}
                  className="flex items-center justify-between rounded-2xl bg-zinc-50 px-4 py-3 dark:bg-zinc-900/60"
                >
                  <dt className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                    {row.label}
                  </dt>
                  <dd
                    className={`text-sm font-semibold text-zinc-900 dark:text-white ${
                      row.mono ? "font-mono" : ""
                    }`}
                  >
                    {row.value}
                  </dd>
                </div>
              ))}
            </dl>

            <div className="mt-4 flex items-center justify-between rounded-2xl bg-blue-700 px-4 py-3 text-white">
              <span className="text-sm font-semibold">Confirm &amp; send</span>
              <FeatureIcon name="check" className="h-4 w-4" />
            </div>
          </div>
        }
      />

      <section className="mt-16">
        <SectionHeading
          eyebrow="What you get"
          title="Sending that feels safe and simple"
          description="A guided transfer flow with the checks that matter, so you always know exactly what you are approving."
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
          title="Send in three clear steps"
        />
        <div className="mt-10">
          <StepList steps={steps} />
        </div>
        <div className="mt-6 rounded-2xl border border-zinc-200 bg-zinc-50 p-4 dark:border-zinc-800 dark:bg-black">
          <p className="text-xs leading-5 text-zinc-500 dark:text-zinc-400">
            Crypto transfers are irreversible. Always double-check the recipient
            address and the selected network before you confirm.
          </p>
        </div>
      </section>

      <FeatureCta
        title="Send your first transfer today"
        description="Open the send screen to move assets with a clear preview of every detail before you confirm."
        primary={{ label: "Open Send", href: "/send" }}
        secondary={{ label: "Create your wallet", href: "/welcome" }}
      />
    </FeatureMain>
  );
}
