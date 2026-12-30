import { createApp } from './app';

const port = Number(process.env.PORT || 3456);
const host = process.env.HOST || '0.0.0.0';
const dbPath = process.env.DATABASE_PATH || './clubhub.db';

async function main() {
  const app = await createApp(dbPath, { seed: true });
  await app.listen({ port, host });
  console.log(`ClubHub server running at: http://localhost:${port}`);
  console.log('Press Ctrl+C to stop the server.');
}

main().catch((err: NodeJS.ErrnoException) => {
  if (err && err.code === 'EADDRINUSE') {
    console.error(`[ERROR] Port ${port} is already in use.`);
    console.error(`ClubHub may already be running at: http://localhost:${port}`);
    process.exit(1);
  }
  console.error('[ERROR] Failed to start server:', err);
  process.exit(1);
});
