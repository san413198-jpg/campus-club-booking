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
- B-AC-3.1 已核对，无改动（09:25）
- B-AC-3.2 已核对，无改动（09:26）
- B-AC-3.3 已核对，无改动（09:27）
- B-AC-3.4 已核对，无改动（09:28）

### B2 本轮我的判断
逐条核对后确认 AI 未脑补，正常占座、重复预约 409、满员拦截以及 5 人并发抢 1 席的判定阈值都明确可测。
