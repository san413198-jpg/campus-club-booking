# retro.md · 第 6 轮复盘（迭代 5 整合轮）

> 只写三行。每行都要能对上证据。第 5 轮为整合轮，卡点取自本轮真实记录。

---

## 第 6 轮（2026-12-30）

- **卡在哪 / 怎么解**：本机 Pi 里跑验收用例时环境起不来——`better-sqlite3` 没有当前 Node 版本的预编译二进制，Pi 自行去 `pnpm rebuild` 反而把已装好的二进制删掉，用例一条都跑不出。解法：不换 node、不重装依赖，直接从 npmmirror 取对应 ABI 的预编译包解到 `node_modules/better-sqlite3/build/Release/`，再固定用 `node node_modules/vitest/vitest.mjs run tests/integration/e2e.test.ts` 跑，绿证据两次落地（2026-12-30T11:08:14）。（证据：`docs/iter-06/evidence.md` 首段环境说明）

- **代价**：整合轮只把前四轮的 3 条关键链路（AC-3.1、AC-4.3、AC-5.3）串成端到端，**没有**新做"满员 + 并发抢最后 1 席"的整合用例。不砍的话要多写两条并发场景、还要再配一次 ABI 环境，半天收不了尾；砍的后果是变异 M3（去掉原子条件）在 AC-3.1 上存活，容量边界这层在本轮没有端到端保护。（证据：`docs/iter-06/evidence.md` M3 段落，原文"这是本轮验收用例的覆盖缺口"）

- **下轮候选**：整合轮补"满员 409 + 5 并发抢最后 1 席只成功 1 次"的端到端用例（并发用例在 `tests/booking.test.ts:124` 的 AC-3.4 已有，缺的是端到端层），并给 `rules.test.ts` 补红/绿证据（`ac-coverage --iter 6` 的 W3 警告）；`rules.test.ts` 的 W3 已于 2026-12-30 在 Pi 内补齐（见 `docs/iter-06/evidence.md` 的「单元测试 TDD 红绿」）。已抄进 `docs/整体迭代计划.md` 候选。
