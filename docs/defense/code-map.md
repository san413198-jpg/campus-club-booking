# 代码导览图（docs/defense/code-map.md）

## 1. 分层目录结构

```text
campus-club-booking/
├─ src/
│  ├─ entities/
│  │  ├─ User.ts            # 用户表 users（studentId 唯一、role 区分 student/admin）
│  │  ├─ Club.ts            # 社团表 clubs（name 唯一、category、memberCount/maxCapacity）
│  │  ├─ Activity.ts        # 活动表 activities（capacity、bookedCount、status）
│  │  ├─ Booking.ts         # 预约表 bookings（UNIQUE(activityId, userId)）
│  │  └─ VenueRequest.ts    # 场地申请表 venue_requests（status、reviewerId）
│  ├─ domain/
│  │  ├─ errors.ts          # AppError（携带 HTTP 状态码与 reason）
│  │  ├─ schemas.ts         # Zod 入参校验 schema
│  │  └─ rules.ts           # scrypt 哈希、HMAC Token、余量计算、时段重叠检测
│  ├─ use-cases/
│  │  └─ club-service.ts    # 全部用例入口与 SQLite 原子防超卖事务
│  ├─ infra/
│  │  ├─ data-source.ts     # TypeORM DataSource（better-sqlite3, synchronize: true）
│  │  └─ seed.ts            # 演示数据初始化（3 账号、6 社团、6 活动、2 场地申请）
│  ├─ app.ts                # createApp()：Fastify REST API + @fastify/static
│  └─ server.ts             # 服务启动入口（默认端口 3456）
├─ public/
│  ├─ index.html            # 5 视图语义化页面 + 登录/预约弹窗
│  ├─ styles.css            # 暖象牙白 + 森林松绿校园美学设计系统
│  ├─ app.js                # ES Module 交互逻辑（对接真实 REST API）
│  └─ images/               # 6 张定制校园社团视觉摄影图
└─ tests/
   ├─ clubs-and-activities.test.ts  # AC-1.1, AC-1.2
   ├─ auth.test.ts                  # AC-2.1, AC-2.2, AC-2.3
   ├─ booking.test.ts               # AC-3.1, AC-3.2, AC-3.3, AC-3.4（含并发压测）
   ├─ cancel-booking.test.ts        # AC-4.1, AC-4.2, AC-4.3
   ├─ admin-and-venue.test.ts       # AC-5.1, AC-5.2, AC-5.3
   └─ unit/rules.test.ts            # 纯领域规则单元测试
```

## 2. 关键答辩指认点

| 提问方向 | 文件与关键位置 | 核心说明 |
|---|---|---|
| 表结构唯一真源 | `src/infra/data-source.ts` + `src/entities/*.ts` | TypeORM `synchronize: true` 自动建表，无手写 DDL |
| 并发防超卖 | `src/use-cases/club-service.ts` (`bookActivity`) | 单条 SQLite 原子条件 `UPDATE ... WHERE "bookedCount" < capacity`，受影响行数为 0 即抛 `409` |
| 防越权取消 | `src/use-cases/club-service.ts` (`cancelBooking`) | 校验 `booking.userId !== user.sub && user.role !== 'admin'`，返回 `403` |
| 场地时段冲突检测 | `src/domain/rules.ts` (`hasTimeOverlap`) | 半开区间重叠公式 `aStart < bEnd && bStart < aEnd`，相接时段不误报 |
| 密码安全与脱敏 | `src/domain/rules.ts` (`hashPassword`, `sanitizeUser`) | 随机盐 `scrypt` 存储，响应体剥离 `passwordHash` |
