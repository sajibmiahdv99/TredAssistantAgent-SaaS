// Setup checklist logic for the dashboard onboarding card.
// Pure and framework-free so it is trivially testable.

export type SetupInput = {
  exchanges: number; // connected exchange accounts
  telegramActive: boolean; // at least one active Telegram account
  signalSources: number; // channels toggled on as signal source
  hasRiskSettings: boolean; // a risk-settings row exists
  backtests: number; // backtest runs (any status)
};

export type SetupStep = {
  id: "exchange" | "telegram" | "source" | "risk" | "verify";
  label: string;
  hint: string;
  href: string;
  done: boolean;
};

export type SetupResult = {
  steps: SetupStep[];
  done: number;
  total: number;
  allDone: boolean;
};

export function computeSetupSteps(input: SetupInput): SetupResult {
  const steps: SetupStep[] = [
    {
      id: "exchange",
      label: "Connect an exchange",
      hint: "Add trade-only API keys for Binance, Bybit, OKX, KuCoin or MEXC.",
      href: "/app/exchanges",
      done: input.exchanges > 0,
    },
    {
      id: "telegram",
      label: "Connect Telegram",
      hint: "Approve the QR login so AI TRED AGENT can listen to your channels.",
      href: "/app/sources",
      done: input.telegramActive,
    },
    {
      id: "source",
      label: "Enable a signal source",
      hint: "Flip the Source switch on a channel, or create a webhook source.",
      href: "/app/sources",
      done: input.signalSources > 0,
    },
    {
      id: "risk",
      label: "Review risk settings",
      hint: "Set per-trade risk, daily loss limit and drawdown cap before going live.",
      href: "/app/risk",
      done: input.hasRiskSettings,
    },
    {
      id: "verify",
      label: "Verify with a backtest",
      hint: "Run a backtest or a pre-trade odds check before risking a dollar.",
      href: "/app/backtest",
      done: input.backtests > 0,
    },
  ];
  const done = steps.filter((s) => s.done).length;
  return { steps, done, total: steps.length, allDone: done === steps.length };
}
