import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery, useQuery, queryOptions } from "@tanstack/react-query";
import { useState } from "react";
import { PageHeader, Card } from "@/components/PageHeader";
import { Progress } from "@/components/ui/progress";
import {
  getOverview,
  getAnalytics,
  listMyExchangeAccountsLite,
  listTelegramAccounts,
  listPersonalSignalChannels,
  getMyRiskSettings,
} from "@/lib/user.functions";
import { listBacktests } from "@/lib/backtest.functions";
import { computeSetupSteps } from "@/lib/setupChecklist";
import { DashboardCharts } from "@/components/DashboardCharts";
import { Activity, CheckCircle2, Circle, CreditCard, Network, Wallet, X } from "lucide-react";

const opts = queryOptions({ queryKey: ["overview"], queryFn: () => getOverview() });
const analyticsOpts = queryOptions({ queryKey: ["analytics"], queryFn: () => getAnalytics() });
const exchangesOpts = queryOptions({
  queryKey: ["my-exchanges-lite"],
  queryFn: () => listMyExchangeAccountsLite(),
});
const tgAcctOpts = queryOptions({
  queryKey: ["telegram-accounts"],
  queryFn: () => listTelegramAccounts(),
});
const channelsOpts = queryOptions({
  queryKey: ["personal-signal-channels"],
  queryFn: () => listPersonalSignalChannels(),
});
const riskOpts = queryOptions({
  queryKey: ["my-risk-settings"],
  queryFn: () => getMyRiskSettings(),
});
const backtestsOpts = queryOptions({ queryKey: ["backtests"], queryFn: () => listBacktests() });

const DISMISS_KEY = "setup-checklist:dismissed";

function SetupChecklist() {
  const { data: exchanges = [] } = useQuery(exchangesOpts);
  const { data: tgAccounts = [] } = useQuery(tgAcctOpts);
  const { data: channels = [] } = useQuery(channelsOpts);
  const { data: riskRow } = useQuery(riskOpts);
  const { data: backtests = [] } = useQuery(backtestsOpts);
  const [dismissed, setDismissed] = useState(
    () =>
      typeof window !== "undefined" &&
      (() => {
        try {
          return localStorage.getItem(DISMISS_KEY) === "1";
        } catch {
          return false;
        }
      })(),
  );

  const result = computeSetupSteps({
    exchanges: exchanges.length,
    telegramActive: tgAccounts.some((a) => a.status === "active"),
    signalSources: channels.filter((c) => c.is_signal_source).length,
    hasRiskSettings: riskRow != null,
    backtests: backtests.length,
  });

  if (dismissed || result.allDone) return null;

  return (
    <Card className="mb-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-sm font-semibold">Finish setting up</h2>
            <span className="text-xs text-muted-foreground">
              {result.done}/{result.total}
            </span>
          </div>
          <Progress value={(100 * result.done) / result.total} className="mt-2 h-2" />
          <ul className="mt-3 space-y-2">
            {result.steps.map((s) => (
              <li key={s.id} className="flex items-start gap-2 text-sm">
                {s.done ? (
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                ) : (
                  <Circle className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
                )}
                <div className="min-w-0">
                  {s.done ? (
                    <span className="text-muted-foreground line-through">{s.label}</span>
                  ) : (
                    <Link to={s.href} className="font-medium text-primary hover:underline">
                      {s.label} →
                    </Link>
                  )}
                  {!s.done && (
                    <p className="text-xs text-muted-foreground">{s.hint}</p>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </div>
        <button
          type="button"
          aria-label="Hide checklist"
          className="text-muted-foreground hover:text-foreground"
          onClick={() => {
            try {
              localStorage.setItem(DISMISS_KEY, "1");
            } catch {
              // ignore localStorage write failures
            }
            setDismissed(true);
          }}
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </Card>
  );
}

export const Route = createFileRoute("/_authenticated/app/")({
  loader: ({ context }) => {
    context.queryClient.ensureQueryData(opts);
    context.queryClient.ensureQueryData(analyticsOpts);
  },
  component: Page,
  errorComponent: ({ error }) => (
    <p className="text-sm text-destructive">
      {error instanceof Error ? error.message : String(error)}
    </p>
  ),
  notFoundComponent: () => <p>Not found.</p>,
});

function Stat({
  icon: Icon,
  label,
  value,
  hint,
}: {
  icon: React.ElementType;
  label: string;
  value: string;
  hint?: string;
}) {
  return (
    <Card>
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs uppercase tracking-wide text-muted-foreground">{label}</p>
          <p className="mt-2 text-2xl font-semibold">{value}</p>
          {hint && <p className="mt-1 text-xs text-muted-foreground">{hint}</p>}
        </div>
        <Icon className="h-5 w-5 text-primary" />
      </div>
    </Card>
  );
}

function Page() {
  const { data } = useSuspenseQuery(opts);
  const { data: analytics } = useSuspenseQuery(analyticsOpts);
  const sub = data.subscription;
  return (
    <>
      <PageHeader title="Overview" subtitle="Account snapshot, P&L, and connection status." />
      <SetupChecklist />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat
          icon={Network}
          label="Exchanges"
          value={String(data.exchangeCount)}
          hint="Connected accounts"
        />
        <Stat
          icon={Activity}
          label="Active trades"
          value={String(data.activeTradesCount)}
          hint={`Open P&L ${data.openPnl.toFixed(2)}`}
        />
        <Stat
          icon={Wallet}
          label="Balance"
          value={`$${Number(data.balance?.available_balance ?? 0).toLocaleString()}`}
          hint="Available"
        />
        <Stat
          icon={CreditCard}
          label="Plan"
          value={sub?.plan_code ?? "Free"}
          hint={sub?.status ?? "No subscription"}
        />
      </div>
      {analytics.balanceSeries.length > 0 && (
        <DashboardCharts
          balanceSeries={analytics.balanceSeries}
          pnlDistribution={analytics.pnlDistribution}
          wins={analytics.wins}
          losses={analytics.losses}
          winRate={analytics.winRate}
        />
      )}
    </>
  );
}
