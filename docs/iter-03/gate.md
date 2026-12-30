# 迭代 3 · 判据闸门（活动预约核心闭环与并发防超卖）

## A · AI 起草

### A0 本轮取自哪些用户故事
- **US-3（社团活动预约与防超卖/防重复）** → `AC-3.1`、`AC-3.2`、`AC-3.3`、`AC-3.4`

### A1 判据

#### AC-3.1　正常预约有余量活动
- **类型**：正常
- **Given**：学生已登录；活动状态为 `published` 且 `bookedCount < capacity`
- **When**：调用 `POST /api/bookings`
- **Then**：返回 `201`，预约状态 `confirmed`，`bookedCount` 加 `1`
- **级别**：L2
- **测试**：`tests/booking.test.ts:32`

#### AC-3.2　重复预约同一活动被拒
- **类型**：异常
- **Given**：学生已预约某活动（状态 `confirmed`）
- **When**：再次调用 `POST /api/bookings` 预约同一活动
- **Then**：返回 `409 Conflict`，`bookedCount` 不重复增加
- **级别**：L2
- **测试**：`tests/booking.test.ts:52`

#### AC-3.3　名额已满时拒绝预约
- **类型**：边界
- **Given**：活动 `capacity = 1` 且已被学生 A 占满
- **When**：学生 B 调用 `POST /api/bookings`
- **Then**：返回 `409 Conflict`，`bookedCount` 仍为 `1`
- **级别**：L3
- **测试**：`tests/booking.test.ts:78`

#### AC-3.4　并发争抢最后 1 个名额不超卖
- **类型**：边界
- **Given**：活动 `capacity = 1`、`bookedCount = 0`，5 名不同学生已登录
- **When**：5 人并发调用 `POST /api/bookings`
- **Then**：恰好 1 个请求返回 `201`，其余 4 个返回 `409`，最终 `bookedCount === 1`
- **级别**：L3
- **测试**：`tests/booking.test.ts:121`

### A2 本轮不做什么
| 砍掉的 | 谁的什么需求这轮没被满足 |
|---|---|
| 候补排队队列 | 满员后学生需在他人取消时手动重约 |

### A3 反向验证（变异）
- 把 `src/use-cases/club-service.ts` 中原子更新条件 `AND "bookedCount" < capacity` 删去，`AC-3.3` 与 `AC-3.4` 应变红。

---

## B · 学生审核（请由本人审阅并签字）

### B1 逐条批注

- B-AC-3.1 已核对，无改动（14:52）
- B-AC-3.2 已核对，无改动（14:53）
- B-AC-3.3 已核对，无改动（14:54）

#### B-AC-3.4　并发争抢最后 1 个名额不超卖

- **判断**：采纳
- **为什么**：A1 要求 5 个并发请求里"恰好 1 个 201、其余 4 个 409、最终 bookedCount 等于 1"，这只有原子条件更新才做得到；我核对实现用的是 bookedCount < capacity 的原子更新，不是先查再写。
- **我改了什么**：无

### B2 本轮我的判断

- AI 最可能脑补的一处是：AC-3.3 满员时给 409，我确认没有把超卖悄悄吞掉、也没改成静默排队。
- 我特意加严的一条是：AC-3.4 并发下宁可多给 409，也不允许 bookedCount 超过 capacity。
- 逐条核对后的结论：逐条核对确认 AI 未脑补，4 条判据与 PRD 的活动容量规则一致。

<!-- gate-approval v1 h:14085a6a06300c68 t:2026-12-30 11:57 by:岳琪翔 -->
