# 迭代 4 · 判据闸门（取消预约、名额释放与个人中心）

## A · AI 起草

### A0 本轮取自哪些用户故事
- **US-4（取消预约与名额释放、个人预约中心）** → `AC-4.1`、`AC-4.2`、`AC-4.3`

### A1 判据

#### AC-4.1　本人取消预约并释放名额
- **类型**：正常
- **Given**：学生 A 持有 `confirmed` 预约
- **When**：学生 A 调用 `POST /api/bookings/:id/cancel`
- **Then**：返回 `200`，状态变为 `cancelled`，`bookedCount` 减 `1`
- **级别**：L2
- **测试**：`tests/cancel-booking.test.ts:32`

#### AC-4.2　越权取消他人预约被拒
- **类型**：异常
- **Given**：预约记录归属学生 A
- **When**：学生 B 调用 `POST /api/bookings/:id/cancel`
- **Then**：返回 `403 Forbidden`，状态与 `bookedCount` 不变
- **级别**：L2
- **测试**：`tests/cancel-booking.test.ts:53`

#### AC-4.3　取消后名额可被重新预约
- **类型**：正常
- **Given**：学生 A 已取消对满员活动的预约
- **When**：学生 A 再次预约该活动
- **Then**：返回 `201`，状态恢复 `confirmed`，`bookedCount` 恢复为 `1`
- **级别**：L2
- **测试**：`tests/cancel-booking.test.ts:79`

### A2 本轮不做什么
| 砍掉的 | 谁的什么需求这轮没被满足 |
|---|---|
| 爽约信用分惩罚机制 | 高频临时取消目前无自动限制 |

### A3 反向验证（变异）
- 把 `cancelBooking` 中的归属校验改为仅校验登录态，`AC-4.2` 应变红。

---

## B · 学生审核（请由本人审阅并签字）

### B1 逐条批注
- （待学生本人逐条核对后填写）

### B3 批准
<!-- gate-approval: 请在终端执行 node tools/approve.mjs 4 --by 你的名字 生成批准标记 -->
