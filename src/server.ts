import { createApp } from './app';

const port = Number(process.env.PORT || 3456);
const host = process.env.HOST || '0.0.0.0';
const dbPath = process.env.DATABASE_PATH || './clubhub.db';

async function main() {
  const app = await createApp(dbPath, { seed: true });
  await app.listen({ port, host });
  console.log(`ClubHub server running at: http://localhost:${port}`);
  console.log(`社遇 · 高校学生社团预约系统已启动：http://localhost:${port}`);
}

main().catch((err) => {
  console.error('启动失败:', err);
  process.exit(1);
});
