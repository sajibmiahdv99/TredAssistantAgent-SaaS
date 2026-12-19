// One production scheduler uses the app's execution hooks. Do not also run
// execution-worker.ts or another process-orders scheduler against this database.
// The worker_lease table (migration 20261127000000) is the hard guard: only
// the lease holder runs scheduled jobs, extra replicas stay in standby.
import { pollSignalChannelsOnce } from "./channelPoller.ts";
import { confirmPendingCryptoPayments } from "../src/lib/crypto-pay.confirm.server.ts";
import { writeFile } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
// @ts-expect-error plain-JS module, no type declarations
import { validateEnvOrExit } from "../scripts/validate-env.mjs";

validateEnvOrExit("worker");

const base = process.env.APP_INTERNAL_URL ?? "http://app:3000";
const secret = process.env.CRON_SECRET;
if (!secret) throw new Error("CRON_SECRET is required");

// --- Single-worker lease (double-execution guard) ---------------------------
// Exactly one worker may run scheduled jobs against the database. The lease
// row is updated atomically: contenders serialize on the row lock and the
// loser sees 0 matching rows. Standby workers keep polling and take over
// within LEASE_TTL_MS if the active worker dies without releasing.
const LEASE_ID = "production-worker";
const LEASE_TTL_MS = 90_000;
const LEASE_RENEW_MS = 30_000;
const holderId = `worker-${randomUUID()}`;
const leaseClient = createClient(
  process.env.SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
  { auth: { persistSession: false, autoRefreshToken: false } },
);
let isLeader = false;

async function tryAcquireLease(): Promise<boolean> {
  const nowIso = new Date().toISOString();
  const expIso = new Date(Date.now() + LEASE_TTL_MS).toISOString();
  // Take over an expired lease atomically.
  const { data: taken, error } = await leaseClient
    .from("worker_lease")
    .update({ holder: holderId, expires_at: expIso })
    .eq("id", LEASE_ID)
    .lt("expires_at", nowIso)
    .select("id");
  if (error) throw error;
  if (taken && taken.length > 0) return true;
  // First boot: insert wins only when no row exists yet.
  const { data: inserted, error: insErr } = await leaseClient
    .from("worker_lease")
    .insert({ id: LEASE_ID, holder: holderId, expires_at: expIso })
    .select("id");
  if (insErr) {
    if ((insErr as { code?: string }).code === "23505") return false; // lost the race
    throw insErr;
  }
  return (inserted?.length ?? 0) > 0;
}

async function renewLease(): Promise<boolean> {
  const { data, error } = await leaseClient
    .from("worker_lease")
    .update({ expires_at: new Date(Date.now() + LEASE_TTL_MS).toISOString() })
    .eq("id", LEASE_ID)
    .eq("holder", holderId)
    .select("id");
  if (error) throw error;
  return (data?.length ?? 0) > 0;
}

async function releaseLease(): Promise<void> {
  await leaseClient
    .from("worker_lease")
    .delete()
    .eq("id", LEASE_ID)
    .eq("holder", holderId);
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function leaseLoop(): Promise<void> {
  while (!stopping) {
    try {
      if (!isLeader) {
        isLeader = await tryAcquireLease();
        if (isLeader) {
          console.log(`[production-worker] lease acquired (${holderId}) — ACTIVE`);
        } else {
          console.log("[production-worker] lease held by another worker — standby");
          await sleep(15_000);
          continue;
        }
      } else {
        isLeader = await renewLease();
        if (!isLeader) console.error("[production-worker] lease lost — entering standby");
      }
    } catch (e) {
      // Fail closed: never run jobs without a confirmed lease.
      isLeader = false;
      console.error(`[production-worker] lease error: ${e instanceof Error ? e.message : e}`);
    }
    // Liveness for the container healthcheck — independent of leadership.
    await writeFile("/tmp/tred-worker-heartbeat", String(Date.now())).catch(() => undefined);
    await sleep(LEASE_RENEW_MS);
  }
}
let stopping = false;
const timers: ReturnType<typeof setInterval>[] = [];
const active = new Set<Promise<void>>();

async function hook(name: string): Promise<void> {
  const response = await fetch(`${base}/api/public/hooks/${name}`, {
    method: "POST", headers: { "x-cron-secret": secret! }, signal: AbortSignal.timeout(90_000),
  });
  if (!response.ok) throw new Error(`${name}: HTTP ${response.status}`);
  const result = await response.json() as Record<string, unknown>;
  if (typeof result.errors === "number" && result.errors > 0) throw new Error(`${name}: ${result.errors} operation errors`);
  if (Array.isArray(result.errors) && result.errors.length > 0) throw new Error(`${name}: ${result.errors.length} operation errors`);
}

function schedule(name: string, interval: number, task: () => Promise<unknown>): void {
  let running = false;
  const run = () => {
    if (running || stopping || !isLeader) return;
    running = true;
    const promise = (async () => {
      try { await task(); }
      catch (error) { console.error(`[production-worker:${name}] ${error instanceof Error ? error.message : "job failed"}`); }
      finally { running = false; }
    })();
    active.add(promise);
    void promise.finally(() => active.delete(promise));
  };
  timers.push(setInterval(run, interval));
  run();
}

// A readiness check prevents the initial jobs from racing a container restart.
for (let attempt = 0; ; attempt++) {
  try {
    const health = await fetch(`${base}/api/public/health`, { signal: AbortSignal.timeout(5000) });
    if (!health.ok) throw new Error("app unavailable");
    break;
  } catch {
    if (attempt >= 12) throw new Error("Application did not become ready");
    await new Promise(resolve => setTimeout(resolve, 5000));
  }
}

// Start the leader-election loop before any scheduled job can fire.
void leaseLoop();

schedule("orders", 10_000, async () => {
  // Apply the risk kill-switch before taking another batch of orders.
  await hook("monitor-anomalies");
  await hook("process-orders");
  await writeFile("/tmp/tred-worker-heartbeat", String(Date.now()));
});
schedule("positions", 15_000, async () => {
  await hook("monitor-positions");
  await hook("sync-positions");
});
schedule("balances", 300_000, () => hook("sync-balances"));
schedule("notifications", 60_000, () => hook("dispatch-notifications"));
schedule("price-alerts", 60_000, () => hook("check-price-alerts"));
// The hook itself enforces one digest per user per UTC day; the 30-minute
// tick just bounds how late in the day it can arrive.
schedule("daily-summary", 1_800_000, () => hook("daily-summary"));
schedule("backtests", 300_000, () => hook("run-backtests"));
schedule("channels", 30_000, () => pollSignalChannelsOnce());
schedule("payments", 60_000, () => confirmPendingCryptoPayments());
console.log("[production-worker] ready: orders, positions, balances, notifications, price-alerts, daily-summary, backtests, channels, payments");

async function shutdown(): Promise<void> {
  if (stopping) return;
  stopping = true;
  timers.forEach(clearInterval);
  await Promise.allSettled([...active]);
  // Let a standby worker take over immediately instead of waiting out the TTL.
  if (isLeader) await releaseLease().catch(() => undefined);
  process.exit(0);
}
process.on("SIGTERM", () => { void shutdown(); });
process.on("SIGINT", () => { void shutdown(); });
