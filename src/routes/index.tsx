import { createFileRoute, Link } from "@tanstack/react-router";
import {
  TrendingUp,
  ShieldCheck,
  Zap,
  Activity,
  ArrowRight,
  ArrowDown,
  Star,
  Eye,
  LineChart,
  Lock,
  Wallet,
  Bot,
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

const stats = [
  { v: "6", l: "Top exchanges, one place" },
  { v: "24/7", l: "Server-side automation" },
  { v: "Free", l: "Paper trading, no card" },
  { v: "AES", l: "Encrypted API keys" },
];

const workflows = [
  {
    n: "01",
    t: "Signals Automation",
    d: "Link Telegram signal channels or TradingView webhooks. Every signal is parsed, risk-checked, and executed — entries, SL, and TP1/2/3 — without you watching a screen.",
    badge: "RUNNING",
    badgeSub: "BTC/USDT · live",
  },
  {
    n: "02",
    t: "Paper Trading",
    d: "Test the exact same execution stack risk-free. Paper mode fills simulated orders so you can validate settings before real capital moves.",
    badge: "SIMULATED",
    badgeSub: "no real funds",
  },
  {
    n: "03",
    t: "Backtesting",
    d: "Replay any strategy against 90 days of Binance klines. Equity curve, max drawdown, and profit factor — before you commit a single order.",
    badge: "90d",
    badgeSub: "historical klines",
  },
  {
    n: "04",
    t: "Analytics & Heat Map",
    d: "Per-channel PnL, symbol exposure heat map, and adaptive-multiplier attribution. See which sources actually make you money.",
    badge: "LIVE",
    badgeSub: "PnL by source",
  },
];

const features = [
  {
    i: Bot,
    t: "Hybrid AI Signal Parser",
    d: "Rules-plus-AI parsing extracts symbol, side, entry, SL and TP levels from any channel format — even messy free-text signals.",
  },
  {
    i: TrendingUp,
    t: "Complex Entries",
    d: "Scale-in entries, partial take-profits, and concurrent SL/TP on the same balance — like a pro terminal, automated.",
  },
  {
    i: Activity,
    t: "Trailing Features",
    d: "Server-side trailing stops and timeout exits follow the market for you. Your laptop can stay closed.",
  },
  {
    i: Wallet,
    t: "Multi-Exchange",
    d: "Binance, Bybit, OKX, KuCoin, MEXC and MT5/DEX bridge — one unified adapter, one risk engine, one dashboard.",
  },
  {
    i: Lock,
    t: "Safe & Secure",
    d: "Keys encrypted at rest, withdrawal permissions rejected on validation, full audit log. Funds never leave your exchange.",
  },
  {
    i: Eye,
    t: "Track Performance",
    d: "Real-time fills via WebSocket, balance sync, anomaly detection, and kill-switch. Complete visibility, around the clock.",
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
    d: "The risk engine sizes every order, the executor places it, and the monitor manages your exits. 24/7.",
  },
];

const exchanges = ["Binance", "Bybit", "OKX", "KuCoin", "MEXC"];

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

function Landing() {
  return (
    <div className="theme-cornix min-h-screen bg-background text-foreground">
      <PublicNav />

      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 -z-10 bg-gradient-to-b from-accent via-background to-background" />
        <div className="absolute inset-x-0 top-0 -z-10 h-72 bg-[radial-gradient(ellipse_at_top,hsl(var(--primary)/0.12),transparent_70%)]" />
        <div className="mx-auto max-w-7xl px-6 pt-16 pb-12 text-center md:pt-24">
          <span className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/10 px-3.5 py-1.5 text-xs font-medium text-primary">
            <Zap className="h-3 w-3" /> 14-day Premium trial · no credit card required
          </span>
          <h1 className="mx-auto mt-6 max-w-3xl text-4xl font-semibold leading-[1.1] tracking-tight md:text-6xl">
            Automated crypto signal trading for{" "}
            <span className="text-primary">everyone</span>.
          </h1>
          <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-muted-foreground md:text-lg">
            Build and monitor automated trading from your Telegram signal channels — with
            adaptive risk controls, backtesting, and 24/7 execution across your own exchange
            accounts.
          </p>
          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link
              to="/auth"
              search={{ mode: "signup" } as never}
              className="inline-flex h-12 items-center gap-2 rounded-full bg-primary px-8 text-base font-semibold text-primary-foreground shadow-lg shadow-primary/25 transition hover:opacity-90"
            >
              Start free trial <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              to="/pricing"
              className="inline-flex h-12 items-center rounded-full border border-border bg-card px-8 text-base font-medium text-foreground shadow-sm transition hover:border-primary/40"
            >
              See pricing
            </Link>
          </div>
          <p className="mt-4 text-xs text-muted-foreground">
            Paper trading free forever · cancel anytime
          </p>
        </div>

        {/* Trust stats */}
        <div className="mx-auto max-w-5xl px-6 pb-16">
          <div className="grid grid-cols-2 gap-4 rounded-2xl border border-border bg-card p-8 shadow-sm md:grid-cols-4">
            {stats.map((s) => (
              <div key={s.l} className="text-center">
                <div className="text-3xl font-semibold text-primary">{s.v}</div>
                <div className="mt-1 text-xs text-muted-foreground">{s.l}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Exchanges strip */}
      <section className="mx-auto max-w-7xl px-6 pb-20">
        <p className="text-center text-xs font-semibold uppercase tracking-widest text-muted-foreground">
          Trade on the top crypto exchanges — in one place
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          {exchanges.map((e) => (
            <div
              key={e}
              className="rounded-full border border-border bg-card px-6 py-2.5 text-sm font-semibold text-foreground/80 shadow-sm transition hover:border-primary/40 hover:text-primary"
            >
              {e}
            </div>
          ))}
        </div>
      </section>

      {/* Choose your workflow */}
      <section className="border-y border-border bg-card/50 py-20">
        <div className="mx-auto max-w-7xl px-6">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-xs font-semibold uppercase tracking-widest text-primary">
              Choose your workflow
            </p>
            <h2 className="mt-3 text-3xl font-semibold tracking-tight md:text-4xl">
              Automate the parts of trading that fit your strategy.
            </h2>
            <p className="mt-3 text-muted-foreground">
              Four automation workflows in one platform. Start with paper trading, go live
              when you're ready — on your schedule.
            </p>
          </div>
          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {workflows.map((w) => (
              <div
                key={w.n}
                className="rounded-2xl border border-border bg-card p-6 shadow-sm transition hover:border-primary/40 hover:shadow-md"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold tracking-widest text-muted-foreground">
                    {w.n}
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-success/10 px-2.5 py-1 text-[11px] font-medium text-success">
                    <span className="h-1.5 w-1.5 rounded-full bg-success" />
                    {w.badge}
                  </span>
                </div>
                <h3 className="mt-4 text-lg font-semibold">{w.t}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{w.d}</p>
                <div className="mt-4 flex items-center gap-2 text-[11px] font-medium text-muted-foreground">
                  <LineChart className="h-3 w-3" /> {w.badgeSub}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Signals flow */}
      <section id="how-it-works" className="mx-auto max-w-7xl px-6 py-20">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-xs font-semibold uppercase tracking-widest text-primary">
            Signals automation
          </p>
          <h2 className="mt-3 text-3xl font-semibold tracking-tight md:text-4xl">
            Automatically trade expert signals.
          </h2>
          <p className="mt-3 text-muted-foreground">
            Follow the channels you trust and automate execution with settings you control.
          </p>
        </div>

        <div className="mx-auto mt-12 grid max-w-5xl gap-5 md:grid-cols-3">
          {steps.map((s) => (
            <div
              key={s.n}
              className="rounded-2xl border border-border bg-card p-7 shadow-sm transition hover:border-primary/40 hover:shadow-md"
            >
              <div className="grid h-10 w-10 place-items-center rounded-xl bg-primary/10 text-sm font-bold text-primary">
                {s.n}
              </div>
              <h3 className="mt-4 text-lg font-semibold">{s.t}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{s.d}</p>
            </div>
          ))}
        </div>

        {/* Flow diagram */}
        <div className="mx-auto mt-12 flex max-w-xl flex-col items-center gap-1 text-sm">
          <div className="w-full rounded-xl border border-border bg-card px-6 py-3 text-center font-medium shadow-sm">
            Signal channels (Telegram / TradingView)
          </div>
          <ArrowDown className="my-1 h-4 w-4 text-muted-foreground" />
          <div className="w-full rounded-xl border border-primary/40 bg-primary/10 px-6 py-3 text-center font-semibold text-primary shadow-sm">
            AI TRED AGENT — parse → risk-check → execute
          </div>
          <ArrowDown className="my-1 h-4 w-4 text-muted-foreground" />
          <div className="w-full rounded-xl border border-border bg-card px-6 py-3 text-center font-medium shadow-sm">
            Your exchange accounts — funds never leave your venue
          </div>
        </div>
      </section>

      {/* Feature suite */}
      <section className="border-y border-border bg-card/50 py-20">
        <div className="mx-auto max-w-7xl px-6">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-xs font-semibold uppercase tracking-widest text-primary">
              Simplified complexity
            </p>
            <h2 className="mt-3 text-3xl font-semibold tracking-tight md:text-4xl">
              A suite of features that trades so you don't have to.
            </h2>
          </div>
          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {features.map((f) => (
              <div
                key={f.t}
                className="rounded-2xl border border-border bg-card p-6 shadow-sm transition hover:border-primary/40 hover:shadow-md"
              >
                <div className="grid h-11 w-11 place-items-center rounded-xl bg-primary/10">
                  <f.i className="h-5 w-5 text-primary" />
                </div>
                <h3 className="mt-4 text-lg font-semibold">{f.t}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{f.d}</p>
              </div>
            ))}
          </div>
          <div className="mt-10 text-center">
            <Link
              to="/faq"
              className="inline-flex h-11 items-center gap-2 rounded-full border border-border bg-card px-7 text-sm font-medium shadow-sm transition hover:border-primary/40"
            >
              Explore the FAQ <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section className="mx-auto max-w-7xl px-6 py-20">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="text-3xl font-semibold tracking-tight md:text-4xl">
            Trusted by traders who ship.
          </h2>
        </div>
        <div className="mt-12 grid gap-6 md:grid-cols-3">
          {testimonials.map((t) => (
            <div
              key={t.name}
              className="rounded-2xl border border-border bg-card p-6 shadow-sm"
            >
              <div className="flex gap-1 text-warning">
                {Array.from({ length: 5 }).map((_, i) => (
                  <Star key={i} className="h-4 w-4 fill-current" />
                ))}
              </div>
              <p className="mt-4 text-sm leading-relaxed text-foreground/80">"{t.text}"</p>
              <div className="mt-6 flex items-center gap-3">
                <div className="grid h-9 w-9 place-items-center rounded-full bg-primary/10 text-sm font-semibold text-primary">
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

      {/* CTA */}
      <section className="mx-auto max-w-4xl px-6 pb-24">
        <div className="rounded-3xl border border-primary/20 bg-gradient-to-b from-primary/10 via-accent to-card p-10 text-center shadow-sm md:p-14">
          <ShieldCheck className="mx-auto h-10 w-10 text-primary" />
          <h2 className="mt-4 text-3xl font-semibold tracking-tight md:text-4xl">
            Automate your edge today.
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-muted-foreground">
            14-day Premium trial, no card required. Paper trading free forever. Cancel
            anytime.
          </p>
          <div className="mt-7 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link
              to="/auth"
              search={{ mode: "signup" } as never}
              className="inline-flex h-12 items-center gap-2 rounded-full bg-primary px-8 text-base font-semibold text-primary-foreground shadow-lg shadow-primary/25 transition hover:opacity-90"
            >
              Start free trial <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              to="/pricing"
              className="inline-flex h-12 items-center rounded-full border border-border bg-card px-8 text-base font-medium shadow-sm transition hover:border-primary/40"
            >
              See pricing
            </Link>
          </div>
        </div>
      </section>

      <PublicFooter />
    </div>
  );
}