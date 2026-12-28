# retro.md · 第 3 轮复盘

## 第 3 轮（2026-12-27）

- **卡在哪 / 怎么解**：并发预约若采用“先 `findOne` 再 `save`”会产生竞态超卖，且 SQLite 驼峰字段名需双引号包裹。解法：在 `bookActivity` 中使用单条原子条件 `UPDATE`（`WHERE "bookedCount" < capacity`）并配合 `UNIQUE(activityId, userId)` 约束。（证据：`src/use-cases/club-service.ts:152-162`、`tests/booking.test.ts:121`）
- **代价**：砍掉满员候补自动排队队列，名额释放后需学生手动重约；不砍会增加到期自动转正状态机，超出本轮时间盒。
- **下轮候选**：取消预约释放名额、越权取消拦截与重约（`AC-4.1`–`AC-4.3`）。
