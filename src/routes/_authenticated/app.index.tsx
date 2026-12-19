import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery, useQuery, useMutation, useQueryClient, queryOptions } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { toast } from "sonner";
import { PageHeader, Card } from "@/components/PageHeader";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  getOverview,
  getAnalytics,
  listMyExchangeAccountsLite,
  listTelegramAccounts,
  listPersonalSignalChannels,
  getMyRiskSettings,
} from "@/lib/user.functions";
import { listBacktests } from "@/lib/backtest.functions";
import {
  listMyPriceAlerts,
  createPriceAlert,
  deletePriceAlert,
  rearmPriceAlert,
} from "@/lib/priceAlerts.functions";
import { computeSetupSteps } from "@/lib/setupChecklist";
import { DashboardCharts } from "@/components/DashboardCharts";
import {
  Activity,
  ArrowDown,
  ArrowUp,
  Bell,
  CheckCircle2,
  Circle,
  CreditCard,
  Network,
  RotateCcw,
  Trash2,
  Wallet,
  X,
} from "lucide-react";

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

const priceAlertsOpts = queryOptions({
  queryKey: ["my-price-alerts"],
  queryFn: () => listMyPriceAlerts(),
  refetchInterval: 30_000,
});

function PriceAlertsCard() {
  const qc = useQueryClient();
  const { data: alerts = [] } = useQuery(priceAlertsOpts);
  const createFn = useServerFn(createPriceAlert);
  const deleteFn = useServerFn(deletePriceAlert);
  const [symbol, setSymbol] = useState("BTCUSDT");
  const [direction, setDirection] = useState<"above" | "below">("above");
  const [price, setPrice] = useState("");

  const create = useMutation({
    mutationFn: () => createFn({ data: { symbol, direction, price: Number(price) } }),
    onSuccess: () => {
      toast.success("Alert created — you'll be notified when it triggers");
      setPrice("");
      qc.invalidateQueries({ queryKey: ["my-price-alerts"] });
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Failed to create alert"),
  });

  const del = useMutation({
    mutationFn: (id: string) => deleteFn({ data: { id } }),
    onSuccess: () => {
      toast.success("Alert removed");
      qc.invalidateQueries({ queryKey: ["my-price-alerts"] });
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Failed to remove"),
  });

  const rearmFn = useServerFn(rearmPriceAlert);
  const rearm = useMutation({
    mutationFn: (id: string) => rearmFn({ data: { id } }),
    onSuccess: () => {
      toast.success("Alert re-armed — it will fire again");
      qc.invalidateQueries({ queryKey: ["my-price-alerts"] });
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Failed to re-arm"),
  });

  return (
    <Card className="mb-4">
      <div className="flex items-center gap-2">
        <Bell className="h-4 w-4 text-primary" />
        <h2 className="text-sm font-semibold">Price alerts</h2>
        <span className="text-xs text-muted-foreground">
          checked every minute against Binance marks
        </span>
      </div>

      <div className="mt-3 flex flex-wrap items-end gap-2">
        <div className="w-32">
          <Label htmlFor="pa_symbol" className="text-xs">Symbol</Label>
          <Input
            id="pa_symbol"
            value={symbol}
            onChange={(e) => setSymbol(e.target.value.toUpperCase())}
            placeholder="BTCUSDT"
            className="h-9"
          />
        </div>
        <div className="w-28">
          <Label htmlFor="pa_dir" className="text-xs">Direction</Label>
          <Select value={direction} onValueChange={(v) => setDirection(v as "above" | "below")}>
            <SelectTrigger id="pa_dir" className="h-9">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="above">Above</SelectItem>
              <SelectItem value="below">Below</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="w-36">
          <Label htmlFor="pa_price" className="text-xs">Price</Label>
          <Input
            id="pa_price"
            type="number"
            step="any"
            min="0"
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            placeholder="70000"
            className="h-9"
          />
        </div>
        <Button
          size="sm"
          onClick={() => create.mutate()}
          disabled={create.isPending || !price || !symbol.trim()}
        >
          {create.isPending ? "Adding…" : "Add alert"}
        </Button>
      </div>

      {alerts.length > 0 && (
        <ul className="mt-3 divide-y divide-border">
          {alerts.slice(0, 8).map((a) => {
            const dir = a.direction === "below" ? "below" : "above";
            const DirIcon = dir === "above" ? ArrowUp : ArrowDown;
            return (
              <li key={a.id} className="flex items-center gap-2 py-2 text-sm">
                <DirIcon
                  className={`h-3.5 w-3.5 ${dir === "above" ? "text-emerald-400" : "text-rose-400"}`}
                />
                <span className="font-medium">{a.symbol}</span>
                <span className="text-muted-foreground">
                  {dir} {Number(a.price).toLocaleString()}
                </span>
                {a.status === "triggered" ? (
                  <>
                    <Badge variant="secondary" className="ml-auto">
                      Triggered{a.triggered_price != null && ` @ ${Number(a.triggered_price).toLocaleString()}`}
                    </Badge>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7 text-muted-foreground hover:text-primary"
                      onClick={() => rearm.mutate(a.id)}
                      disabled={rearm.isPending}
                      aria-label="Re-arm alert"
                      title="Re-arm — fire again on the next cross"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                    </Button>
                  </>
                ) : (
                  <Badge variant="outline" className="ml-auto">Active</Badge>
                )}
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-7 w-7 text-muted-foreground hover:text-destructive"
                  onClick={() => del.mutate(a.id)}
                  disabled={del.isPending}
                  aria-label="Delete alert"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
}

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
      <PriceAlertsCard />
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
