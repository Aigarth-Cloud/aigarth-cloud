/**
 * BPP-9000 campaign content.
 *
 * Every protocol fact in this file is documented by Qubic (the qubic.org
 * FAQ, the August 2026 all-hands, or the reference miner repositories)
 * and carries a source link. Nothing here is a live reading: live
 * numbers come from `live.ts`, which fetches them at request time.
 *
 * This module is deliberately free of "use client" so server components
 * and client widgets can both import it.
 */

// ---------------------------------------------------------------------------
// Sources
// ---------------------------------------------------------------------------

export const SOURCES = {
  faq: "https://qubic.org/faq",
  mining: "https://qubic.org/mining",
  academy: "https://qubic.org/academy",
  announcement:
    "https://www.linkedin.com/posts/qubicnetwork_bpp-9000-the-new-qubic-mining-algorithm-activity-7490739259809718272-7xGq",
  qliClient: "https://github.com/qubic-li/client",
  qiner: "https://github.com/qubic/Qiner",
  wallet: "https://wallet.qubic.org",
  qliPool: "https://pool.qubic.li",
  qliSetup: "https://pool.qubic.li/en-US/setup",
  hiveOs: "https://github.com/qubic-li/hiveos",
  explorer: "https://explorer.qubic.org",
  discord: "https://discord.gg/G8qxTddTec",
} as const;

// ---------------------------------------------------------------------------
// The algorithm
// ---------------------------------------------------------------------------

export const ALGORITHM = {
  name: "BPP-9000",
  /** Short label for the campaign badge. */
  badge: "BPP-9000 · live on Qubic mainnet",
  headline: "A network of miners is trying to predict Bitcoin, one hour at a time.",
  subhead:
    "Every CPU and GPU on Qubic trains a recurrent ternary network against a year of Bitcoin prices. Fewer wrong answers wins. Zero wrong answers is the goal.",
  /** One-line answer to "what is this". */
  verdict: "Open. Being worked on now.",
  verdictBody:
    "BPP-9000 is the algorithm Qubic miners are running right now. It scores a network by how many hours of a year of Bitcoin prices it gets wrong. The best score in an epoch becomes a Computor.",
} as const;

/**
 * The task the network is solving. Kept as structured data so the page
 * can render it three ways (hero card, "how it works", contribute page)
 * without repeating the prose.
 */
export const TASK = {
  input: "8,760 hourly candles of Bitcoin price",
  model: "A recurrent ternary neural network with three states",
  output: "The next move: up, down, or unknown",
  scoring: "Each network is scored by how many of the year's hours it gets wrong. Lower is better.",
  /** How far back the network looks. */
  context: "A year of history, one hour at a time",
  steps: [
    {
      label: "Read",
      title: "The network reads a stretch of candles.",
      body: "It takes the last stretch of hourly Bitcoin prices and reads the pattern in it.",
    },
    {
      label: "Predict",
      title: "It commits to a direction.",
      body: "Up, down, or unknown. Unknown is a real answer, not a skip.",
    },
    {
      label: "Score",
      title: "The chain counts the misses.",
      body: "Wrong predictions across the whole year lower the score. Zero misses is the target.",
    },
    {
      label: "Build",
      title: "The next miner starts from yours.",
      body: "Ant colony mining lets each miner pick up from the best result so far instead of from scratch.",
    },
  ],
} as const;

// ---------------------------------------------------------------------------
// Protocol facts (documented, not live)
// ---------------------------------------------------------------------------

export type ChainFact = {
  label: string;
  value: string;
  detail: string;
  source?: string;
};

export const CHAIN_FACTS: ChainFact[] = [
  {
    label: "Live since",
    value: "Epoch 224",
    detail: "August 2026, announced at the 6 August all-hands.",
    source: SOURCES.announcement,
  },
  {
    label: "Framework",
    value: "Ant Colony",
    detail: "Epoch 228. Each miner builds on the best result so far.",
    source: SOURCES.announcement,
  },
  {
    label: "Validators",
    value: "676 Computors",
    detail: "451 of 676 must agree for consensus.",
    source: SOURCES.faq,
  },
  {
    label: "Epoch",
    value: "7 days",
    detail: "Wednesday 12:00 UTC to Wednesday 12:00 UTC.",
    source: SOURCES.faq,
  },
  {
    label: "Emission",
    value: "1T QUBIC",
    detail: "Emitted per epoch, before burns are taken out.",
    source: SOURCES.faq,
  },
  {
    label: "Split",
    value: "50 / 50",
    detail: "Half of miner power trains Aigarth. The other half is available for outsourced work.",
    source: "https://github.com/qubic/outsourced-computing",
  },
];

// ---------------------------------------------------------------------------
// The race (the campaign's progress board)
// ---------------------------------------------------------------------------

export type RungStatus = "done" | "active" | "open";

export type Rung = {
  label: string;
  status: RungStatus;
  note?: string;
};

export type Track = {
  id: string;
  title: string;
  blurb: string;
  rungs: Rung[];
};

/**
 * Four tracks. A rung is only "done" when a public source says it
 * happened. "active" means the network is working on it right now.
 */
export const TRACKS: Track[] = [
  {
    id: "errors",
    title: "Fewest errors",
    blurb: "The main score. One miss across a full year of hourly predictions.",
    rungs: [
      { label: "Algorithm live on mainnet", status: "done", note: "Epoch 224" },
      { label: "Ant colony mining running", status: "done", note: "Epoch 228" },
      { label: "A clean run across a full year", status: "active", note: "Being worked on now" },
      { label: "Zero errors", status: "open" },
    ],
  },
  {
    id: "scale",
    title: "Widest participation",
    blurb: "How much of the world's idle compute is pointed at the same problem.",
    rungs: [
      { label: "One machine", status: "done", note: "A laptop is a valid miner" },
      { label: "500 CPU cores, no GPUs", status: "done", note: "Reported at the August 2026 open science session" },
      { label: "Every idle server on earth", status: "open" },
    ],
  },
  {
    id: "reach",
    title: "From experiment to product",
    blurb: "Getting the trained network out of the chain and into something people can call.",
    rungs: [
      { label: "Scoring published on chain", status: "done", note: "Top 676 by best result each epoch" },
      { label: "Model published as an Aigarth ANN", status: "active", note: "Being worked on now" },
      { label: "Callable through the Aigarth API", status: "open" },
    ],
  },
  {
    id: "openness",
    title: "Anyone can check the work",
    blurb: "The point of useful proof of work is that anyone can redo it and get the same answer.",
    rungs: [
      { label: "Task file published", status: "done", note: "task_bpp9000.bin ships with the reference miner" },
      { label: "A second machine reproduces a result", status: "active", note: "Being worked on now" },
      { label: "Any result is checkable by anyone", status: "open" },
    ],
  },
];

// ---------------------------------------------------------------------------
// Contribute compute
// ---------------------------------------------------------------------------

export type Route = {
  id: string;
  title: string;
  who: string;
  time: string;
  body: string;
  steps: string[];
  href: string;
  hrefLabel: string;
};

/**
 * Three ways to put compute on the task. Ordered by how much setup
 * each one needs.
 */
export const CONTRIBUTE_ROUTES: Route[] = [
  {
    id: "pool-cpu",
    title: "Pool mining on your CPU",
    who: "Anyone with a desktop or laptop.",
    time: "About 15 minutes to set up.",
    body: "You point an official mining client at a pool, give it your Qubic address, and pick how many CPU threads to use. The pool handles payouts. Your machine contributes training work while it sits there.",
    steps: [
      "Create a Qubic wallet at wallet.qubic.org and keep the seed offline.",
      "Create a pool account at pool.qubic.li.",
      "Download the client and set your address and thread count.",
      "Run it for ten minutes and confirm shares are being accepted.",
    ],
    href: "https://pool.qubic.li/en-US/setup",
    hrefLabel: "Pool setup configurator",
  },
  {
    id: "pool-gpu",
    title: "Pool mining on CPU and GPU",
    who: "Anyone with an NVIDIA card.",
    time: "About 20 minutes to set up.",
    body: "Same client, CUDA image. With BPP-9000 a CPU is slightly more efficient than an NVIDIA GPU, and the two run side by side. Most rigs use both.",
    steps: [
      "Create a Qubic wallet at wallet.qubic.org.",
      "Create a pool account at pool.qubic.li.",
      "Run the CUDA image and set your address, threads and GPU count.",
      "Check the pool dashboard for accepted shares and iterations per second.",
    ],
    href: "https://github.com/qubic-li/client",
    hrefLabel: "Client downloads",
  },
  {
    id: "solo",
    title: "Solo mining against a node",
    who: "Operators running their own Qubic node.",
    time: "A few hours, and you run the node.",
    body: "You run your own node and submit solutions straight to it. No pool takes a cut. You keep every solution you find, which on a single machine is a long shot for the top score. Most people should use a pool.",
    steps: [
      "Run a Qubic node and open the required ports.",
      "Build or download the Qiner reference miner.",
      "Point it at your node with the BPP-9000 task file.",
      "Watch for accepted solutions on your node.",
    ],
    href: "https://github.com/qubic/Qiner",
    hrefLabel: "Qiner reference miner",
  },
];

export type HardwareRow = {
  spec: string;
  minimum: string;
  comfortable: string;
  note: string;
};

export const HARDWARE: HardwareRow[] = [
  {
    spec: "CPU",
    minimum: "Any x86-64 CPU, 2 threads",
    comfortable: "8 threads or more",
    note: "CPU mining is native. It needs no special hardware.",
  },
  {
    spec: "GPU",
    minimum: "Not required",
    comfortable: "NVIDIA card, CUDA 12 and recent drivers",
    note: "A CPU is slightly more efficient under BPP-9000. Run both.",
  },
  {
    spec: "Memory",
    minimum: "4 GB",
    comfortable: "16 GB",
    note: "Higher memory frequency helps CPU throughput.",
  },
  {
    spec: "Disk",
    minimum: "1 GB free",
    comfortable: "2 GB free",
    note: "Room for the client and the task file.",
  },
  {
    spec: "Network",
    minimum: "Broadband, stable",
    comfortable: "Low latency to your pool",
    note: "Shares are small. A dropped connection loses work, not money.",
  },
  {
    spec: "Power",
    minimum: "Whatever your desk draws",
    comfortable: "Cap your threads, cap your power",
    note: "CPU mining is efficient. Leave headroom for the rest of your machine.",
  },
];

export type Pool = {
  name: string;
  mode: string;
  note: string;
  href: string;
};

export const POOLS: Pool[] = [
  {
    name: "QLI",
    mode: "PPS or solo",
    note: "The official pool. Ships the client and a setup configurator.",
    href: "https://pool.qubic.li",
  },
  {
    name: "MinerLab",
    mode: "PPS",
    note: "Long running community pool with flexible payout options.",
    href: "https://minerlab.io",
  },
  {
    name: "JetSki",
    mode: "PPLNS or solo",
    note: "Community pool. Apple Silicon support depends on their build.",
    href: "https://jetskipool.ai",
  },
  {
    name: "Apool",
    mode: "Community pool",
    note: "Community pool listed in the Qubic Academy mining guide.",
    href: "https://qubic.org/academy/mining/module-1/lesson-3",
  },
];

// ---------------------------------------------------------------------------
// Commands
// ---------------------------------------------------------------------------

export type Command = {
  id: string;
  label: string;
  command: string;
  language?: string;
};

export const JOIN_COMMAND: Command = {
  id: "join",
  label: "Start mining with the official client",
  language: "bash",
  command: [
    "# 1. Get your Qubic address from https://wallet.qubic.org",
    "# 2. Download the client for your platform:",
    "#    https://github.com/qubic-li/client",
    "",
    "./qli-Client --ClientSettings:QubicAddress=<YOUR_QUBIC_ID> \\",
    "                --ClientSettings:Trainer:CpuThreads=<THREADS>",
  ].join("\n"),
};

export const COMMANDS: Command[] = [
  {
    id: "docker-cpu",
    label: "Docker, CPU only",
    language: "bash",
    command: [
      "docker run --name qli-client \\",
      "  -e ClientSettings__QubicAddress=<YOUR_QUBIC_ID> \\",
      "  -e ClientSettings__Alias= \\",
      "  -e ClientSettings__Trainer__CpuThreads=<THREADS> \\",
      "  qubicli/client:latest",
    ].join("\n"),
  },
  {
    id: "docker-gpu",
    label: "Docker, CPU and NVIDIA GPU",
    language: "bash",
    command: [
      "docker run --name qli-client \\",
      "  -e ClientSettings__QubicAddress=<YOUR_QUBIC_ID> \\",
      "  -e ClientSettings__Alias= \\",
      "  -e ClientSettings__Trainer__CpuThreads=<THREADS> \\",
      "  qubicli/client:cuda",
    ].join("\n"),
  },
  {
    id: "qiner-solo",
    label: "Qiner, solo against your own node",
    language: "bash",
    command:
      "./Qiner <NODE_IP> 31841 <MINING_ID> <SIGNING_SEED> <MINING_SEED_HEX> <THREADS> task_bpp9000.bin",
  },
  {
    id: "hiveos",
    label: "HiveOS flight sheet",
    language: "text",
    command: [
      "Installation URL:",
      "https://github.com/qubic-li/hiveos/releases/download/latest/qubminer-latest.tar.gz",
      "",
      "Pool URL: wss://wps.qubic.li/ws",
      "Worker template: your worker name",
      "Extra config: \"cpuOnly\":true",
    ].join("\n"),
  },
];

/** Config file shape for the official client. */
export const CLIENT_CONFIG: Command = {
  id: "appsettings",
  label: "appsettings.json",
  language: "json",
  command: [
    "{",
    '  "ClientSettings": {',
    '    "poolAddress": "wss://wps.qubic.li/ws",',
    '    "accessToken": "YOUR_POOL_TOKEN",',
    '    "qubicAddress": "YOUR_QUBIC_ID",',
    '    "alias": "MyRig1",',
    '    "pps": true,',
    '    "trainer": {',
    '      "cpu": true,',
    '      "cpuThreads": 10',
    "    }",
    "  }",
    "}",
  ].join("\n"),
};

// ---------------------------------------------------------------------------
// How the rewards work
// ---------------------------------------------------------------------------

export const REWARD_STEPS = [
  {
    label: "Mine",
    title: "You submit training results",
    body: "Every solution your machine finds is scored by how many hours of the year it got wrong.",
  },
  {
    label: "Rank",
    title: "The network takes your best result",
    body: "At the end of the epoch the network ranks miners by their single best result. Not their average.",
  },
  {
    label: "Earn",
    title: "A share of the epoch emissions",
    body: "Miners are paid through pools and Computor arrangements. Miners never receive emissions directly from the protocol.",
  },
  {
    label: "Promote",
    title: "Top 676 become Computors",
    body: "Your best result decides your rank. The top 676 miners validate the next epoch and share their emissions with the miners backing them.",
  },
];

// ---------------------------------------------------------------------------
// Honesty section
// ---------------------------------------------------------------------------

export const IS_NOT = {
  title: "What this is, and what it is not",
  is: [
    "A live training task on Qubic mainnet, running since epoch 224.",
    "Real compute, on real machines, producing a real scored result.",
    "Open to anyone. A laptop counts the same as a datacentre.",
  ],
  isNot: [
    "Not a trading product. Nobody is selling you a Bitcoin prediction.",
    "Not a claim that the network can predict the market. It is a benchmark, scored on how often it is wrong.",
    "Not a promise of income. QUBIC is volatile and rewards depend on your share of the epoch.",
  ],
};

// ---------------------------------------------------------------------------
// FAQ
// ---------------------------------------------------------------------------

export type FaqItem = { q: string; a: string };

export const FAQ: FaqItem[] = [
  {
    q: "What is BPP-9000?",
    a: "It is the algorithm Qubic miners are running. It trains a recurrent ternary neural network on one year of Bitcoin hourly price data and asks it to classify each next move as up, down or unknown. Fewer mistakes across the year means a higher score.",
  },
  {
    q: "Do I need a special miner?",
    a: "No. There is no ASIC for this. A standard CPU can mine it, and an NVIDIA GPU can join in. Qubic ships an official client and there is an open-source reference miner.",
  },
  {
    q: "Do I get paid in QUBIC?",
    a: "Miners earn a share of epoch emissions through pools or Computor arrangements. The protocol does not pay miners directly. Payout cadence and method depend on the pool you pick.",
  },
  {
    q: "What is an epoch?",
    a: "One week, from Wednesday 12:00 UTC to Wednesday 12:00 UTC. At the close, the network ranks miners by their single best result and keeps the top 676 as Computors for the next epoch.",
  },
  {
    q: "What is ant colony mining?",
    a: "It is the framework BPP-9000 runs inside, live since epoch 228. Instead of every miner starting from scratch, each one can pick up from the best result found so far and build on it.",
  },
  {
    q: "How much of my compute goes to Aigarth?",
    a: "About half. The other half of miner power is available for outsourced computation, where individuals or companies direct their share at work they care about.",
  },
  {
    q: "How long before I know it is working?",
    a: "Run it for ten minutes and confirm that shares are being accepted. Longer samples are more honest. A short burst tells you the client works, not how well it performs.",
  },
  {
    q: "Do I need to keep my wallet seed online?",
    a: "No. Create the wallet at wallet.qubic.org, keep the seed offline, and use the public address in your miner config. A pool account needs the public address only.",
  },
  {
    q: "Is this the same as Aigarth Cloud?",
    a: "Aigarth Cloud is the platform where trained networks become products you can call and earn on. BPP-9000 is one of the training tasks the Qubic network runs to build those networks.",
  },
  {
    q: "Is anything here investment advice?",
    a: "No. Qubic is experimental technology, QUBIC is volatile, and participating in mining involves risk. Do your own research and follow local regulations.",
  },
];

// ---------------------------------------------------------------------------
// Troubleshooting
// ---------------------------------------------------------------------------

export const TROUBLESHOOTING: FaqItem[] = [
  {
    q: "My shares are being rejected.",
    a: "Usually thread count. Leave two or three threads free so the machine stays responsive, then restart the client and watch for accepted shares.",
  },
  {
    q: "The client reports no iterations.",
    a: "Check that the trainer is enabled and that the pool address is reachable. With Docker, confirm the container has the address and thread count set as environment variables.",
  },
  {
    q: "My CPU is at 100% and everything else is slow.",
    a: "That is the point of mining, but you do not have to live like that. Lower the thread count, and give the machine a rest when you need it.",
  },
  {
    q: "I have an Apple Silicon Mac.",
    a: "The QLI client works through Docker with a QEMU or Rosetta layer. JetSki support for arm64 is published by their team. Check their site for the current state before you start.",
  },
  {
    q: "Do I need to run a node?",
    a: "Not if you mine through a pool. You only need your own node for solo mining, where you submit solutions directly and no pool takes a cut.",
  },
];
