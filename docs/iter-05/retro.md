# retro.md · 第 5 轮复盘

## 第 5 轮（2026-12-27）

- **卡在哪 / 怎么解**：同场地时段冲突校验容易把紧邻时段（如 `14:00-16:00` 与 `16:00-18:00`）误判为撞期，且浏览器沙箱内 POST 登录触发沙箱 403。解法：在 `hasTimeOverlap` 使用半开区间 `aStart < bEnd && bStart < aEnd`，并用 `curl` 直连后端验证登录返回 `200 OK`。（证据：`src/domain/rules.ts:62-69`、`tests/admin-and-venue.test.ts:91`）
- **代价**：砍掉微信/短信审批结果主动推送，申请人在场地预约页刷新查看审批状态。
- **下轮候选**：补充 `bookings.status = 'checked_in'` 现场扫码签到核销（后续扩展版本）。
