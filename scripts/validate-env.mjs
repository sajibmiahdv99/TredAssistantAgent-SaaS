// Startup environment validation — shared by the app server (serve.mjs)
// and the worker daemons (worker/*.ts, run via tsx which imports .mjs fine).
//
// Policy: anything REQUIRED here is fail-fast at process boot with an
// explicit, actionable error list. A missing/invalid var must never boot
// into a half-configured process that fails silently later.
//
// Keep the required/optional status aligned with .env.example and
// docs/PRE_RELEASE_CHECKLIST.md §3.

const URL_VARS = ["SUPABASE_URL", "VITE_SUPABASE_URL", "VITE_APP_URL", "APP_INTERNAL_URL"];

// Secrets that guard cross-service auth or encrypt stored credentials.
// Short values make brute-force / downgrade attacks realistic — floor them.
const SECRET_MIN_LENGTH = 16;

const APP_REQUIRED = [
  // Supabase — server client + auth middleware throw without these
  "SUPABASE_URL",
  "SUPABASE_SERVICE_ROLE_KEY",
  "SUPABASE_PUBLISHABLE_KEY",
  "VITE_SUPABASE_URL",
  "VITE_SUPABASE_PUBLISHABLE_KEY",
  // Cross-service hook auth (process-orders, monitors, notifications)
  "CRON_SECRET",
  "PRICE_RELAY_SECRET",
  // At-rest encryption of exchange API keys and Telegram sessions.
  // Rotating EXCHANGE_ENCRYPTION_KEY strands existing credentials — the
  // checklist calls this out; absence must stop the boot, not a request.
  "EXCHANGE_ENCRYPTION_KEY",
  "TELEGRAM_SESSION_ENC_KEY",
  // MTProto login (bot-less Telegram) needs the account's own api creds
  "TELEGRAM_API_ID",
  "TELEGRAM_API_HASH",
  // Absolute URLs: sitemap, billing redirects, invoice callbacks
  "VITE_APP_URL",
];

const WORKER_REQUIRED = [
  // The worker reaches the app's internal hooks and talks to Supabase
  // directly (channel poller, crypto payment confirmer).
  "CRON_SECRET",
  "APP_INTERNAL_URL",
  "SUPABASE_URL",
  "SUPABASE_SERVICE_ROLE_KEY",
  "TELEGRAM_SESSION_ENC_KEY",
];

const SECRET_VARS = [
  "CRON_SECRET",
  "PRICE_RELAY_SECRET",
  "EXCHANGE_ENCRYPTION_KEY",
  "TELEGRAM_SESSION_ENC_KEY",
];

function validateUrl(name, value) {
  try {
    const u = new URL(value);
    return u.protocol === "http:" || u.protocol === "https:";
  } catch {
    return false;
  }
}

/**
 * Validate the environment for a given boot context.
 * @param {"app"|"worker"} context
 * @returns {{errors: string[], warnings: string[]}}
 */
export function validateEnv(context) {
  const required = context === "worker" ? WORKER_REQUIRED : APP_REQUIRED;
  const errors = [];
  const warnings = [];

  for (const name of required) {
    if (!process.env[name] || !process.env[name].trim()) {
      errors.push(`${name} is required but not set`);
    }
  }

  for (const name of URL_VARS) {
    const value = process.env[name];
    if (value && !validateUrl(name, value)) {
      errors.push(`${name} must be a valid http(s) URL, got: ${JSON.stringify(value.slice(0, 40))}`);
    }
  }

  for (const name of SECRET_VARS) {
    const value = process.env[name];
    if (value && value.trim().length < SECRET_MIN_LENGTH) {
      errors.push(`${name} looks too short (< ${SECRET_MIN_LENGTH} chars) — use a long random value`);
    }
  }

  const apiId = process.env.TELEGRAM_API_ID;
  if (apiId && !/^\d+$/.test(apiId.trim())) {
    errors.push("TELEGRAM_API_ID must be numeric (from https://my.telegram.org)");
  }

  const sbUrl = process.env.SUPABASE_URL;
  const viteSbUrl = process.env.VITE_SUPABASE_URL;
  if (sbUrl && viteSbUrl && sbUrl.replace(/\/+$/, "") !== viteSbUrl.replace(/\/+$/, "")) {
    warnings.push("SUPABASE_URL and VITE_SUPABASE_URL differ — server and browser would talk to different projects");
  }

  if (context === "app") {
    const stripe = process.env.STRIPE_SECRET_KEY && process.env.STRIPE_WEBHOOK_SECRET;
    const crypto = process.env.USDT_TRON_ADDRESS || process.env.BSC_USDT_ADDRESS;
    if (!stripe && !crypto) {
      warnings.push(
        "no billing path configured: set Stripe keys OR USDT_TRON_ADDRESS / BSC_USDT_ADDRESS (checklist §3)",
      );
    }
    if (process.env.USDT_TRON_ADDRESS && !/^T[1-9A-HJ-NP-Za-km-z]{33}$/.test(process.env.USDT_TRON_ADDRESS)) {
      errors.push("USDT_TRON_ADDRESS is set but is not a valid TRC-20 address (starts with T, 34 chars)");
    }
  }

  return { errors, warnings };
}

/**
 * Validate and terminate the process with an explicit report on failure.
 * @param {"app"|"worker"} context
 */
export function validateEnvOrExit(context) {
  const { errors, warnings } = validateEnv(context);
  for (const w of warnings) console.warn(`[env] WARNING: ${w}`);
  if (errors.length === 0) {
    console.log(`[env] ${context} environment validation passed (${context === "worker" ? WORKER_REQUIRED.length : APP_REQUIRED.length} required vars present)`);
    return;
  }
  console.error(`[env] ${context} startup aborted — ${errors.length} environment problem(s):`);
  for (const e of errors) console.error(`[env]   - ${e}`);
  console.error("[env] fix the variables above (see .env.example) and restart");
  process.exit(1);
}
