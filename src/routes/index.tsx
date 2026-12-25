import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ShieldCheck,
  Radio,
  Network,
  Activity,
  FlaskConical,
  BarChart3,
  Clock,
  ArrowRight,
  Star,
  Zap,
  Check,
} from "lucide-react";
import { PublicNav, PublicFooter } from "@/components/PublicNav";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "AI TRED AGENT — Automated Crypto Signal Trading Workstation" },
      {
        name: "description",
        content:
          "AI TRED AGENT auto-trades Telegram signals across Binance, Bybit, OKX and more — with adaptive risk engine, real-time monitoring, and full backtesting. Start free.",
      },
      { property: "og:title", content: "AI TRED AGENT — Automated Crypto Signal Trading" },
      {
        property: "og:description",
        content:
          "Auto-trade Telegram signals across your exchanges with built-in risk controls.",
      },
      { property: "og:type", content: "website" },
    ],
  }),
  component: Landing,
});

const features = [
  {
    i: Radio,
    t: "AI Signal Parsing",
    d: "Hybrid rules-plus-AI parser extracts symbol, side, entry, SL and TP1/2/3 from any Telegram channel — even messy free-text signals.",
    c: "#7214ff",
  },
  {
    i: ShieldCheck,
    t: "Adaptive Risk Engine",
    d: "Per-trade %, daily loss limits, drawdown cooldown, symbol caps — plus streak-aware position sizing that scales down when you're cold.",
    c: "#5865f2",
  },
  {
    i: Activity,
    t: "24/7 Monitoring",
    d: "Server-side TP/SL, trailing stops and timeout exits. Never miss a fill because your laptop was closed.",
    c: "#32cafd",
  },
  {
    i: Network,
    t: "Multi-Exchange",
    d: "Binance, Bybit, OKX, KuCoin, MEXC and MT5/DEX bridge — one unified adapter, one risk engine, one dashboard.",
    c: "#b756fe",
  },
  {
    i: FlaskConical,
    t: "Backtesting",
    d: "Replay any strategy against 90 days of Binance klines. Equity curve, max drawdown, profit factor — before real capital moves.",
    c: "#2d55fb",
  },
  {
    i: BarChart3,
    t: "Analytics & Heat Map",
    d: "Per-channel PnL, symbol exposure heat map and adaptive-multiplier attribution. See which sources actually make money.",
    c: "#7214ff",
  },
];

const steps = [
  {
    n: "01",
    t: "Connect your exchange",
    d: "Add a read/trade-only API key. Withdrawal permission is rejected automatically on validation.",
  },
  {
    n: "02",
    t: "Pick your signal channels",
    d: "Link the Telegram channels you already trade with — or platform sources. Set per-channel risk overrides.",
  },
  {
    n: "03",
    t: "AI TRED AGENT trades for you",
    d: "The risk engine sizes every order, the executor places it, and the monitor manages exits — 24/7.",
  },
];

const exchanges = ["Binance", "Bybit", "OKX", "KuCoin", "MEXC"];

const plans = [
  {
    code: "Free",
    price: "$0",
    d: "Paper trading forever",
    items: ["Paper mode", "1 exchange", "1 channel", "30d backtests"],
  },
  {
    code: "Starter",
    price: "$29",
    d: "Go live with automation",
    items: ["Live + paper", "3 exchanges", "20 trades/day", "Basic signals"],
  },
  {
    code: "Premium",
    price: "$79",
    d: "For active traders",
    items: ["10 exchanges", "50 trades/day", "Premium signals", "Priority support"],
  },
];

const testimonials = [
  {
    name: "Marcus T.",
    role: "Full-time trader",
    text: "The adaptive multiplier alone saved my month. It scaled me down through a losing streak I would've fought manually.",
  },
  {
    name: "Priya S.",
    role: "Signal group operator",
    text: "I run three channels through AI TRED AGENT for my subscribers. The per-channel risk overrides and backtests are exactly what I needed.",
  },
  {
    name: "David L.",
    role: "Small fund manager",
    text: "We route four exchange accounts through one workstation. Kill-switch and audit logs made compliance sign-off trivial.",
  },
];

function Sparkline() {
  return (
    <svg viewBox="0 0 300 90" className="h-20 w-full" preserveAspectRatio="none">
      <defs>
        <linearGradient id="sg" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#32cafd" stopOpacity="0.45" />
          <stop offset="100%" stopColor="#32cafd" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path
        d="M0 70 L30 62 L55 66 L80 50 L105 55 L130 40 L160 44 L185 30 L215 36 L245 22 L270 26 L300 12 L300 90 L0 90 Z"
        fill="url(#sg)"
      />
      <path
        d="M0 70 L30 62 L55 66 L80 50 L105 55 L130 40 L160 44 L185 30 L215 36 L245 22 L270 26 L300 12"
        fill="none"
        stroke="#32cafd"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

function DashboardMock() {
  return (
    <div className="relative">
      <div className="absolute -inset-4 -z-10 rounded-3xl bg-brand-gradient opacity-35 blur-2xl" />
      <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-2xl">
        <div className="flex items-center gap-2 border-b border-border px-4 py-3">
          <span className="h-2.5 w-2.5 rounded-full bg-destructive/70" />
          <span className="h-2.5 w-2.5 rounded-full bg-warning/70" />
          <span className="h-2.5 w-2.5 rounded-full bg-success/70" />
          <span className="ml-3 text-xs font-medium text-muted-foreground">
            AI TRED AGENT — Live
          </span>
          <span className="ml-auto inline-flex items-center gap-1.5 rounded-full bg-success/10 px-2 py-0.5 text-[11px] font-semibold text-success">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-success" /> RUNNING
          </span>
        </div>
        <div className="p-5">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-xs text-muted-foreground">Today's PnL</div>
              <div className="mt-0.5 bg-gradient-to-r from-[#b756fe] via-[#7214ff] to-[#2d55fb] bg-clip-text text-2xl font-black text-transparent">+$1,240.50</div>
            </div>
            <div className="text-right">
              <div className="text-xs text-muted-foreground">Open positions</div>
              <div className="mt-0.5 text-2xl font-bold text-foreground">7</div>
            </div>
          </div>
          <Sparkline />
          <div className="mt-3 grid grid-cols-3 gap-2 text-center">
            {[
              { l: "Win rate", v: "68%" },
              { l: "Signals", v: "24" },
              { l: "Max DD", v: "3.1%" },
            ].map((s) => (
              <div key={s.l} className="rounded-xl border border-border bg-secondary px-2 py-2.5">
                <div className="text-sm font-bold text-foreground">{s.v}</div>
                <div className="text-[10px] uppercase tracking-wide text-muted-foreground">
                  {s.l}
                </div>
              </div>
            ))}
          </div>
          <div className="mt-3 space-y-2">
            {[
              { s: "BTC/USDT", side: "LONG", p: "+2.4%" },
              { s: "ETH/USDT", side: "LONG", p: "+1.1%" },
              { s: "SOL/USDT", side: "SHORT", p: "+0.8%" },
            ].map((r) => (
              <div
                key={r.s}
                className="flex items-center gap-3 rounded-xl border border-border bg-secondary/60 px-3 py-2 text-xs"
              >
                <span className="font-semibold text-foreground">{r.s}</span>
                <span className="text-muted-foreground">{r.side}</span>
                <span className="ml-auto font-semibold text-success">{r.p}</span>
                <Check className="h-3.5 w-3.5 text-success" />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function Landing() {
  return (
    <div className="theme-cornix min-h-screen bg-background text-foreground">
      <PublicNav />

      {/* Hero — Figma design: left text, right dashboard mockup, purple radial glow */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_60%_55%_at_70%_20%,rgba(114,20,255,0.30),transparent_60%),radial-gradient(ellipse_40%_40%_at_15%_65%,rgba(45,85,251,0.18),transparent_60%)]" />
        <div className="mx-auto grid max-w-7xl items-center gap-14 px-6 pb-20 pt-16 md:pt-24 lg:grid-cols-2">
          <div className="text-center lg:text-left">
            <span className="inline-flex items-center gap-2 rounded-full border border-primary/40 bg-primary/10 px-3.5 py-1.5 text-xs font-medium text-[#b756fe]">
              <Zap className="h-3 w-3" /> 14-day Premium trial · no credit card required
            </span>
            <h1 className="mx-auto mt-6 max-w-xl text-4xl font-black leading-[1.05] tracking-tight md:text-6xl lg:mx-0">
              A crypto trading <span className="text-brand-gradient">workstation</span> for signal
              traders.
            </h1>
            <p className="mx-auto mt-5 max-w-lg text-base leading-relaxed text-muted-foreground md:text-lg lg:mx-0">
              AI TRED AGENT parses your Telegram signals, enforces your risk rules, and executes
              across your exchange accounts — around the clock.
            </p>
            <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row lg:justify-start">
              <Link
                to="/auth"
                search={{ mode: "signup" } as never}
                className="inline-flex h-12 items-center gap-2 rounded-full bg-brand-gradient px-8 text-base font-semibold text-white shadow-xl shadow-primary/50 transition hover:opacity-90"
              >
                Start free trial <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/pricing"
                className="inline-flex h-12 items-center rounded-full border border-border bg-card/60 px-8 text-base font-medium backdrop-blur transition hover:border-primary/50"
              >
                View pricing
              </Link>
            </div>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs text-muted-foreground lg:justify-start">
              <span className="inline-flex items-center gap-1.5">
                <Check className="h-3.5 w-3.5 text-success" /> Paper trading free
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Check className="h-3.5 w-3.5 text-success" /> Keys encrypted at rest
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Check className="h-3.5 w-3.5 text-success" /> Cancel anytime
              </span>
            </div>
          </div>
          <DashboardMock />
        </div>
      </section>

      {/* Exchanges strip */}
      <section className="mx-auto max-w-7xl px-6 pb-16">
        <div className="rounded-2xl border border-border bg-card/40 px-8 py-6 backdrop-blur">
          <p className="text-center text-xs font-semibold uppercase tracking-widest text-muted-foreground">
            Trade on the top crypto exchanges — in one place
          </p>
          <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
            {exchanges.map((e) => (
              <div
                key={e}
                className="rounded-full border border-border bg-card px-6 py-2.5 text-sm font-semibold text-foreground/80 transition hover:border-primary/50 hover:text-foreground"
              >
                {e}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features — Figma design: 3-col cards with colored icon chips */}
      <section className="mx-auto max-w-7xl px-6 py-16">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-brand-gradient">
            Everything automated
          </p>
          <h2 className="mt-3 text-3xl font-bold tracking-tight md:text-5xl">
            Eight systems. One workstation.
          </h2>
          <p className="mt-4 text-muted-foreground">
            Signal parsing, risk, execution, monitoring, backtests and analytics — engineered to
            work together.
          </p>
        </div>
        <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {features.map((f) => (
            <div
              key={f.t}
              className="group rounded-2xl border border-border bg-card p-7 transition hover:-translate-y-0.5 hover:border-primary/50"
            >
              <div
                className="grid h-12 w-12 place-items-center rounded-xl"
                style={{ backgroundColor: `${f.c}22`, color: f.c }}
              >
                <f.i className="h-6 w-6" />
              </div>
              <h3 className="mt-5 text-lg font-bold">{f.t}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{f.d}</p>
            </div>
          ))}
        </div>
      </section>

      {/* How it works */}
      <section className="mx-auto max-w-7xl px-6 py-16">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="text-3xl font-bold tracking-tight md:text-5xl">How it works</h2>
          <p className="mt-4 text-muted-foreground">
            Three steps from sign-up to your first automated trade.
          </p>
        </div>
        <div className="mt-12 grid gap-5 md:grid-cols-3">
          {steps.map((s) => (
            <div key={s.n} className="relative rounded-2xl border border-border bg-card p-8">
              <div className="inline-grid h-10 w-10 place-items-center rounded-full bg-brand-gradient text-sm font-bold text-white">
                {s.n}
              </div>
              <h3 className="mt-5 text-lg font-bold">{s.t}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{s.d}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Pricing preview — Figma design: pricing row, popular card highlighted */}
      <section className="mx-auto max-w-7xl px-6 py-16">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-brand-gradient">
            Pricing
          </p>
          <h2 className="mt-3 text-3xl font-bold tracking-tight md:text-5xl">
            Simple, transparent pricing.
          </h2>
        </div>
        <div className="mt-12 grid gap-5 md:grid-cols-3">
          {plans.map((p, i) => (
            <div
              key={p.code}
              className={
                "rounded-2xl border p-8 " +
                (i === 2
                  ? "border-primary/60 bg-card shadow-lg shadow-primary/15"
                  : "border-border bg-card")
              }
            >
              {i === 2 && (
                <span className="mb-3 inline-block rounded-full bg-brand-gradient px-3 py-0.5 text-[11px] font-bold text-white">
                  MOST POPULAR
                </span>
              )}
              <h3 className="text-lg font-bold">{p.code}</h3>
              <div className="mt-2 text-4xl font-black">
                {p.price}
                <span className="text-sm font-medium text-muted-foreground"> /mo</span>
              </div>
              <p className="mt-2 text-sm text-muted-foreground">{p.d}</p>
              <ul className="mt-5 space-y-2 text-sm">
                {p.items.map((it) => (
                  <li key={it} className="flex items-center gap-2 text-muted-foreground">
                    <Check className="h-4 w-4 text-success" /> {it}
                  </li>
                ))}
              </ul>
              <Link
                to="/pricing"
                className={
                  "mt-6 inline-flex h-11 w-full items-center justify-center rounded-full text-sm font-semibold transition " +
                  (i === 2
                    ? "bg-brand-gradient text-white hover:opacity-90"
                    : "border border-border bg-secondary hover:border-primary/50")
                }
              >
                {p.code === "Free" ? "Start free" : "Get started"}
              </Link>
            </div>
          ))}
        </div>
      </section>

      {/* Testimonials */}
      <section className="mx-auto max-w-7xl px-6 py-16">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="text-3xl font-bold tracking-tight md:text-5xl">
            Trusted by traders who ship.
          </h2>
        </div>
        <div className="mt-12 grid gap-5 md:grid-cols-3">
          {testimonials.map((t) => (
            <div key={t.name} className="rounded-2xl border border-border bg-card p-6">
              <div className="flex gap-1 text-[#f5bf4f]">
                {Array.from({ length: 5 }).map((_, i) => (
                  <Star key={i} className="h-4 w-4 fill-current" />
                ))}
              </div>
              <p className="mt-4 text-sm leading-relaxed text-foreground/80">"{t.text}"</p>
              <div className="mt-6 flex items-center gap-3">
                <div className="grid h-9 w-9 place-items-center rounded-full bg-brand-gradient text-sm font-bold text-white">
                  {t.name[0]}
                </div>
                <div>
                  <div className="text-sm font-medium">{t.name}</div>
                  <div className="text-xs text-muted-foreground">{t.role}</div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* CTA — Figma design: radial purple glow panel */}
      <section className="mx-auto max-w-5xl px-6 pb-24">
        <div className="relative overflow-hidden rounded-3xl border border-primary/30 bg-card p-10 text-center md:p-16">
          <div className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_center,rgba(114,20,255,0.25),transparent_65%)]" />
          <Clock className="mx-auto h-10 w-10 text-[#b756fe]" />
          <h2 className="mt-4 text-3xl font-bold tracking-tight md:text-5xl">
            Automate your edge today.
          </h2>
          <p className="mx-auto mt-4 max-w-xl text-muted-foreground">
            14-day Premium trial, no card required. Paper trading free forever. Cancel anytime.
          </p>
          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link
              to="/auth"
              search={{ mode: "signup" } as never}
              className="inline-flex h-12 items-center gap-2 rounded-full bg-brand-gradient px-8 text-base font-semibold text-white shadow-lg shadow-primary/30 transition hover:opacity-90"
            >
              Start free trial <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              to="/pricing"
              className="inline-flex h-12 items-center rounded-full border border-border bg-secondary/60 px-8 text-base font-medium transition hover:border-primary/50"
            >
              View pricing
            </Link>
          </div>
        </div>
      </section>

      <PublicFooter />
    </div>
  );
}
