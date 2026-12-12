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
    icon: "bolt",
    title: "Instant addresses",
    body: "Generate a fresh receive address for any supported asset in a single tap.",
  },
  {
    icon: "globe",
    title: "Multi-network support",
    body: "Receive across the networks you use — every address is clearly labelled to avoid mix-ups.",
  },
  {
    icon: "star",
    title: "Scan or share",
    body: "Show a QR code or copy your address to share it safely with anyone, anywhere.",
  },
  {
    icon: "check",
    title: "Clear confirmations",
    body: "Incoming transfers are detected automatically and confirmed on-chain in real time.",
  },
  {
    icon: "lock",
    title: "No fees to receive",
    body: "QuiloxWallet never charges you to receive funds into your own wallet.",
  },
  {
    icon: "stack",
    title: "Track every payment",
    body: "See the full history of incoming transfers so nothing is ever missed.",
  },
];

const steps = [
  {
    title: "Choose an asset",
    body: "Pick the coin or token you want to receive and select the right network.",
  },
  {
    title: "Share your details",
    body: "Present your QR code or copy your address and send it to the payer.",
  },
  {
    title: "Funds arrive",
    body: "The transfer is detected and confirmed automatically, then added to your balance.",
  },
];

const networks = ["Bitcoin", "Ethereum", "Solana", "Tron", "BNB Chain"];

function QrGraphic() {
  const finders = [
    { x: 0, y: 0 },
    { x: 18, y: 0 },
    { x: 0, y: 18 },
  ];
  const modules = [
    [9, 0],
    [11, 1],
    [13, 3],
    [15, 2],
    [10, 4],
    [12, 6],
    [9, 7],
    [16, 8],
    [14, 10],
    [11, 12],
    [9, 10],
    [12, 14],
    [16, 13],
    [18, 15],
    [20, 11],
    [22, 9],
    [21, 13],
    [23, 17],
    [19, 20],
    [15, 18],
    [10, 17],
    [23, 23],
    [13, 20],
    [21, 20],
  ];
  return (
    <svg
      viewBox="0 0 25 25"
      className="h-full w-full"
      aria-hidden="true"
      shapeRendering="crispEdges"
    >
      {finders.map((f) => (
        <g key={`${f.x}-${f.y}`}>
          <rect x={f.x} y={f.y} width="7" height="7" fill="#0f172a" />
          <rect x={f.x + 1} y={f.y + 1} width="5" height="5" fill="#ffffff" />
          <rect x={f.x + 2} y={f.y + 2} width="3" height="3" fill="#0f172a" />
        </g>
      ))}
      {modules.map(([x, y]) => (
        <rect
          key={`${x}-${y}`}
          x={x}
          y={y}
          width="1"
          height="1"
          fill="#0f172a"
        />
      ))}
    </svg>
  );
}

export default function ReceiveFeaturePage() {
  return (
    <FeatureMain>
      <FeatureHero
        eyebrow="Receive"
        title="Get paid in crypto, simply"
        description="Generate a receive address, share a QR code and let funds land straight in your wallet — across the networks you already use."
        primary={{ label: "Open Receive", href: "/receive" }}
        secondary={{ label: "Get started", href: "/welcome" }}
        aside={
          <div className="rounded-[1.75rem] border border-zinc-200 bg-white p-6 shadow-[0_16px_45px_rgba(15,23,42,0.10)] dark:border-zinc-800 dark:bg-black">
            <div className="mx-auto grid h-40 w-40 place-items-center rounded-2xl bg-white p-3 ring-1 ring-zinc-200 dark:ring-zinc-700">
              <QrGraphic />
            </div>
            <div className="mt-5 rounded-2xl bg-zinc-50 px-4 py-3 text-center dark:bg-zinc-900/60">
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-zinc-500 dark:text-zinc-400">
                Your address
              </p>
              <p className="mt-1 truncate font-mono text-sm font-semibold text-zinc-900 dark:text-white">
                0x7f3c…a91b
              </p>
            </div>
            <div className="mt-4 flex flex-wrap justify-center gap-2">
              {networks.slice(0, 3).map((network) => (
                <span
                  key={network}
                  className="inline-flex items-center gap-1.5 rounded-full border border-zinc-200 bg-white px-3 py-1 text-[11px] font-semibold text-zinc-600 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-300"
                >
                  <span className="inline-flex h-1.5 w-1.5 rounded-full bg-emerald-500" />
                  {network}
                </span>
              ))}
            </div>
          </div>
        }
      />

      <section className="mt-16">
        <SectionHeading
          eyebrow="What you get"
          title="Receiving made effortless"
          description="Everything you need to accept crypto payments cleanly and safely, with no surprises along the way."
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
          title="Three steps to get paid"
        />
        <div className="mt-10">
          <StepList steps={steps} />
        </div>
      </section>

      <FeatureCta
        title="Start receiving crypto today"
        description="Open your receive screen to generate an address and share it with whoever needs to pay you."
        primary={{ label: "Open Receive", href: "/receive" }}
        secondary={{ label: "Create your wallet", href: "/welcome" }}
      />
    </FeatureMain>
  );
}
