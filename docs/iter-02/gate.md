# 迭代 2 · 判据闸门（社团/活动浏览筛选与账号鉴权）

## A · AI 起草

### A0 本轮取自哪些用户故事
- **US-1（浏览与筛选社团及活动）** → `AC-1.1`、`AC-1.2`
- **US-2（学生账号注册与登录鉴权）** → `AC-2.1`、`AC-2.2`、`AC-2.3`

### A1 判据

#### AC-1.1　按分类与关键词筛选社团和已发布活动
- **类型**：正常
- **Given**：库中存在多个分类的社团及已发布活动
- **When**：调用 `GET /api/clubs?category=学术科技` 与 `GET /api/activities?q=吉他`
- **Then**：返回 `200`，仅包含匹配记录，且活动含准确剩余名额 `remaining = capacity - bookedCount`
- **级别**：L2
- **测试**：`tests/clubs-and-activities.test.ts:15`

#### AC-1.2　无匹配筛选结果时返回空数组
- **类型**：边界
- **Given**：库中存在若干活动
- **When**：调用 `GET /api/activities?q=不存在的社团XYZ`
- **Then**：返回 `200` 与空数组 `[]`，不报错且不回退全量数据
- **级别**：L2
- **测试**：`tests/clubs-and-activities.test.ts:41`

#### AC-2.1　学生注册与登录成功
- **类型**：正常
- **Given**：学号 `20269901` 未注册
- **When**：先后调用 `POST /api/auth/register` 与 `POST /api/auth/login`
- **Then**：注册返回 `201`，登录返回 `200`，均包含 `token` 且响应体不含 `passwordHash`
- **级别**：L2
- **测试**：`tests/auth.test.ts:15`

#### AC-2.2　重复学号注册与错误密码登录被拒
- **类型**：异常
- **Given**：学号 `20260001` 已注册
- **When**：再次用 `20260001` 注册，或用错误密码登录
- **Then**：重复注册返回 `409`，错误密码登录返回 `401`
- **级别**：L2
- **测试**：`tests/auth.test.ts:40`

#### AC-2.3　未登录访问受保护接口被拒
- **类型**：异常
- **Given**：请求未携带 Token 或携带伪造 Token
- **When**：调用 `POST /api/bookings`、`GET /api/bookings/me` 或 `POST /api/bookings/1/cancel`
- **Then**：均返回 `401 Unauthorized`
- **级别**：L2
- **测试**：`tests/auth.test.ts:61`

### A2 本轮不做什么
| 砍掉的 | 谁的什么需求这轮没被满足 |
|---|---|
| 校园 CAS/OAuth2 单点登录 | 需独立维护本地学号密码 |

### A3 反向验证（变异）
- 把 `src/domain/rules.ts` 中 `sanitizeUser` 改成原样返回对象，`AC-2.1` 应变红。
- 把 `src/app.ts` 中 `requireAuth` 注释掉，`AC-2.3` 应变红。

---

## B · 学生审核（请由本人审阅并签字）

### B1 逐条批注
- B-AC-1.1 已核对，无改动（09:20）
- B-AC-1.2 已核对，无改动（09:21）
- B-AC-2.1 已核对，无改动（09:22）
- B-AC-2.2 已核对，无改动（09:23）
- B-AC-2.3 已核对，无改动（09:24）

### B2 本轮我的判断
逐条核对后确认 AI 未脑补，分类筛选、空数组边界、密码脱敏及未登录 401 鉴权条件均与 PRD 一致。
