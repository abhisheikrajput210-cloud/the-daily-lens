/**
 * NewsAdda Auto-Scheduler
 * Runs GNews batch fetch at 6:00 AM IST (00:30 UTC) and 6:00 PM IST (12:30 UTC)
 * No admin login required. Fully autonomous.
 */
import cron from 'node-cron';
import { fetchBatch50Articles } from './gnews.js';
import { upsertArticles, addSchedulerLog, getSchedulerLogs } from './store.js';

export { getSchedulerLogs };

let isRunning = false;

export async function runScheduledFetch(reason: string): Promise<void> {
  if (isRunning) {
    console.log(`[Scheduler] Skipping ${reason} â€” previous run still in progress`);
    return;
  }
  isRunning = true;
  const startedAt = new Date().toISOString();
  console.log(`[Scheduler:${reason}] Starting auto-fetch at ${startedAt} IST`);

  try {
    const batch = await fetchBatch50Articles(false);
    const stored = await upsertArticles(batch.articles);
    const msg = `Auto-fetch complete: ${stored.addedCount} new articles added, ${stored.duplicateCount} duplicates skipped (${batch.requestsMade} API calls).`;
    console.log(`[Scheduler:${reason}] ${msg}`);
    await addSchedulerLog({
      reason,
      status: 'success',
      addedCount: stored.addedCount,
      duplicateCount: stored.duplicateCount,
      requestsMade: batch.requestsMade,
      message: msg,
      startedAt,
    });
  } catch (err) {
    const msg = (err as Error).message;
    console.error(`[Scheduler:${reason}] FAILED: ${msg}`);
    await addSchedulerLog({
      reason,
      status: 'error',
      addedCount: 0,
      duplicateCount: 0,
      requestsMade: 0,
      message: msg,
      startedAt,
    });
  } finally {
    isRunning = false;
  }
}

export function startScheduler(): void {
  // 6:00 AM IST = 00:30 UTC  â†’ cron: "30 0 * * *"
  cron.schedule('30 0 * * *', () => {
    void runScheduledFetch('06:00-IST');
  }, { timezone: 'UTC' });

  // 6:00 PM IST = 12:30 UTC  â†’ cron: "30 12 * * *"
  cron.schedule('30 12 * * *', () => {
    void runScheduledFetch('18:00-IST');
  }, { timezone: 'UTC' });

  console.log('[Scheduler] Auto-fetch scheduled: 6:00 AM IST and 6:00 PM IST daily');
}
