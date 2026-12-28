# retro.md · 第 2 轮复盘

## 第 2 轮（2026-12-27）

- **卡在哪 / 怎么解**：pnpm v12 默认拦截 `better-sqlite3` 与 `esbuild` 原生构建脚本，导致 TypeORM SQLite 初始化失败。解法：执行 `pnpm approve-builds --all` 放行原生编译并移除 `package.json` 弃用的 `pnpm` 配置字段。（证据：`package.json:11-28`、`node -e "require('better-sqlite3')"`）
- **代价**：砍掉校园 CAS/OAuth2 单点登录，采用本地学号+`scrypt` 密码体系；不砍的话无法在离线实训环境跑通注册登录闭环。
- **下轮候选**：活动预约事务与并发防超卖（`AC-3.1`–`AC-3.4`）。
