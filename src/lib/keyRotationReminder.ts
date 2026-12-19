// Exchange API-key rotation reminder: pure helpers. The daily-summary hook
// does the I/O. Keys older than the threshold trigger a security reminder,
// throttled so a user gets at most one per cooldown window.

export const KEY_ROTATION_AFTER_DAYS = 90;
export const KEY_REMINDER_COOLDOWN_DAYS = 30;
export const KEY_REMINDER_EVENT = "security_reminder";

const DAY_MS = 86_400_000;

/**
 * Age in whole days of the oldest active key, or null when no usable
 * timestamp exists. Uses updated_at: rotating a key means editing the
 * account row, which bumps it.
 */
export function oldestKeyAgeDays(accounts: { updated_at: string }[], now: Date): number | null {
  let oldest: number | null = null;
  for (const a of accounts) {
    const t = new Date(a.updated_at).getTime();
    if (Number.isNaN(t)) continue;
    const age = Math.floor((now.getTime() - t) / DAY_MS);
    if (oldest === null || age > oldest) oldest = age;
  }
  return oldest;
}

export function needsRotation(
  ageDays: number | null,
  thresholdDays: number = KEY_ROTATION_AFTER_DAYS,
): boolean {
  return ageDays !== null && ageDays >= thresholdDays;
}

/**
 * Rolling cooldown: due when no reminder exists, the stored timestamp is
 * unreadable (recover instead of going silent), or the cooldown elapsed.
 */
export function isReminderDue(
  now: Date,
  lastReminderAt: string | null,
  cooldownDays: number = KEY_REMINDER_COOLDOWN_DAYS,
): boolean {
  if (!lastReminderAt) return true;
  const t = new Date(lastReminderAt).getTime();
  if (Number.isNaN(t)) return true;
  return now.getTime() - t >= cooldownDays * DAY_MS;
}

export function buildKeyReminderMessage(input: {
  ageDays: number;
  accounts: number;
}): { title: string; body: string } {
  const title = "Security: rotate your exchange API keys";
  const body =
    `Your oldest active exchange key is ${input.ageDays} days old ` +
    `(recommended rotation: every ${KEY_ROTATION_AFTER_DAYS} days). ` +
    `Rotating keys limits the damage from an unnoticed leak. ` +
    `Update ${input.accounts === 1 ? "it" : "your keys"} in Connections → Exchanges, ` +
    `and keep withdrawal permission off.`;
  return { title, body };
}
