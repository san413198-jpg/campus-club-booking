# retro.md · 第 4 轮复盘

## 第 4 轮（2026-12-27）

- **卡在哪 / 怎么解**：`evidence.md` 的变异标记格式最初未按 `<!-- ev AC-n.m mutation ... -->` 书写，导致 `ac-coverage` 报 C5 缺失。解法：核对 `tools/ac-coverage.mjs:163` 正则后修正标记并实测取消归属校验变异变红。（证据：`docs/iter-04/evidence.md:19`、`src/use-cases/club-service.ts:227`）
- **代价**：砍掉爽约信用分惩罚机制，高频临时取消暂不做自动封禁；聚焦先把取消释放与重约闭环做稳。
- **下轮候选**：管理员发布活动与场地预约时段冲突审批（`AC-5.1`–`AC-5.3`）。
