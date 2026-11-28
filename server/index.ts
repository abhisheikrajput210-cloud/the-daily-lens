import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import { createApp } from './app.js';
import { startScheduler, runScheduledFetch } from './scheduler.js';
import { listStoredArticles } from './store.js';

const PORT = Number(process.env.PORT) || 5000;
const app = createApp();

// Serve built frontend in production if dist/ exists
const distDir = path.resolve(process.cwd(), 'dist');
if (process.env.NODE_ENV === 'production' && fs.existsSync(distDir)) {
  app.use(express.static(distDir));
  app.get('/{*splat}', (_req, res) => {
    res.sendFile(path.join(distDir, 'index.html'));
  });
}

app.listen(PORT, async () => {
  console.log(`NewsAdda API server running at http://localhost:${PORT}`);

  // Start the cron scheduler (6 AM + 6 PM IST, no admin login needed)
  startScheduler();

  // On startup: if fewer than 30 articles, run a fetch immediately
  try {
    const existing = await listStoredArticles({});
    if (existing.length < 30) {
      console.log('[Startup] Article count low â€” running initial fetch...');
      await runScheduledFetch('startup');
    }
  } catch (err) {
    console.warn('[Startup] Initial fetch failed:', (err as Error).message);
  }
});
