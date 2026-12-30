# 第 5 轮（迭代 5 · 目录 docs/iter-06）· 红绿与变异证据

> 环境：本机 node v26.15.1，better-sqlite3 ABI 147 预编译二进制已就绪。
> 命令：`node node_modules/vitest/vitest.mjs run tests/integration/e2e.test.ts`（变异时加 `-t <AC>`）。
> 说明：本轮闸门尚未获学生签字；变异仅临时改动 `src/use-cases/club-service.ts` 一处，看到红/绿后当场 `git checkout -- src/use-cases/club-service.ts` 还原，仓库中不保留任何实现改动。

## 绿证据

- 首次全量（变异前）：2026-12-30T11:07:05，`tests/integration/e2e.test.ts` 3 passed。
- 变异全部还原后全量：2026-12-30T11:08:14，`tests/integration/e2e.test.ts` 3 passed（3 tests，1 passed file）。

<!-- ev AC-3.1 green 2026-12-30T11:08:14 -->
<!-- ev AC-4.3 green 2026-12-30T11:08:14 -->
<!-- ev AC-5.3 green 2026-12-30T11:08:14 -->

## 单元测试 TDD 红绿（`tests/unit/rules.test.ts`）

> 命令：`node node_modules/vitest/vitest.mjs run tests/unit/rules.test.ts`（Pi 内实跑）。
> 先红后绿：临时把 `src/domain/rules.ts:66` 的 `aStart < bEnd && bStart < aEnd` 改成闭区间 `aStart <= bEnd && bStart <= aEnd` 制造红，随后用备份还原再跑绿，仓库中不保留任何实现改动（`git diff --stat src/domain/rules.ts` 为空）。

- 红：2026-12-30T15:09:30，`1 failed | 4 passed`，失败用例「领域纯规则单元测试 > 场地时段重叠判定（含边界相接不重叠）」，断言行号 `tests/unit/rules.test.ts:39`，原文 `AssertionError: expected true to be false // Object.is equality`（`hasTimeOverlap('14:00','16:00','16:00','18:00')` 期望 `false`、实得 `true`）。
- 绿：2026-12-30T15:09:32，`5 passed (1 passed file)`。

<!-- ev unit rules.test.ts red 2026-12-30T15:09:30 -->
<!-- ev unit rules.test.ts green 2026-12-30T15:09:32 -->

## 反向验证（变异检查点）

### M1 → AC-4.3

<!-- ev AC-4.3 mutation mut1 -->
<!-- ev AC-4.3 red 2026-12-30T11:07:39 -->

改动（`src/use-cases/club-service.ts`，`cancelBooking` 中取消后的余量回补）：

```diff
-      .set({ bookedCount: () => 'CASE WHEN "bookedCount" > 0 THEN "bookedCount" - 1 ELSE 0 END' })
+      .set({ bookedCount: () => '"bookedCount"' })
```

失败输出原文（摘录）：

```
 FAIL  tests/integration/e2e.test.ts > 端到端整合链路（第 5 轮 · 迭代 5 · docs/iter-06） > AC-4.3 取消已通过预约→余量回补 +1→同一学生重新预约成功 @ac AC-4.3
AssertionError: expected 1 to be +0 // Object.is equality

- Expected
+ Received

- 0
+ 1

 ❯ tests/integration/e2e.test.ts:165:44
    163|     };
    164|     expect(cancelled.booking.status).toBe('cancelled');
    165|     expect(cancelled.activity.bookedCount).toBe(0);
       |                                            ^
    166|     expect(cancelled.activity.remaining).toBe(1);
```

结果：1 failed | 2 skipped，退出码 1。已 `git checkout` 还原。

### M2 → AC-5.3

<!-- ev AC-5.3 mutation mut2 -->
<!-- ev AC-5.3 red 2026-12-30T11:07:47 -->

改动（`src/use-cases/club-service.ts`，`reviewVenueRequest` 审批前冲突判断改为恒不冲突）：

```diff
-          hasTimeOverlap(req.startTime, req.endTime, r.startTime, r.endTime),
+          (false && hasTimeOverlap(req.startTime, req.endTime, r.startTime, r.endTime)),
```

失败输出原文（摘录）：

```
 FAIL  tests/integration/e2e.test.ts > 端到端整合链路（第 5 轮 · 迭代 5 · docs/iter-06） > AC-5.3 同场地重叠时段申请被拒，活动余量与预约记录均不变 @ac AC-5.3
AssertionError: expected 200 to be 409 // Object.is equality

- Expected
+ Received

- 409
+ 200

 ❯ tests/integration/e2e.test.ts:294:38
    292|       payload: { decision: 'approved', reviewNote: '尝试批准与 A 重叠的 B' },
    293|     });
    294|     expect(approveSecond.statusCode).toBe(409);
       |                                 ^
    295|     expect((approveSecond.json() as { reason: string }).reason).toBe('venue_time_conflict');
```

结果：1 failed | 2 skipped，退出码 1。已 `git checkout` 还原。

### M3 → 预约原子条件（如实记录：本轮 AC-3.1 未捕获，存活）

<!-- ev AC-3.1 mutation mut3-survived -->

改动（`src/use-cases/club-service.ts`，`bookActivity` 中原子条件）：

```diff
-      .where('id = :id AND status = :status AND "bookedCount" < capacity', {
+      .where('id = :id AND status = :status', {
```

运行 `... -t AC-3.1` 结果原文：

```
 ✓ 端到端整合链路（第 5 轮 · 迭代 5 · docs/iter-06） > AC-3.1 学生注册登录→预约未满活动→管理员审批场地申请，预约名单与活动余量均不变 @ac AC-3.1 348ms

 Test Files  1 passed (1)
      Tests  1 passed | 2 skipped (3)
   Start at  11:07:54
```

说明：AC-3.1 只对 `capacity = 10` 的活动预约一次，不会触碰容量边界，因此该变异在 AC-3.1 上不可观察（e2e 全套同样未变红）。这是本轮验收用例的覆盖缺口，需要后续在满员/并发场景补测；此处不编造红证据。

### M3b（补充变异）→ AC-3.1

<!-- ev AC-3.1 mutation mut3b -->
<!-- ev AC-3.1 red 2026-12-30T11:08:07 -->

为给 AC-3.1 留下真实红证据，另做一条直接命中其断言的变异（`bookActivity` 预约自增）：

```diff
-      .set({ bookedCount: () => '"bookedCount" + 1' })
+      .set({ bookedCount: () => '"bookedCount" + 2' })
```

失败输出原文（摘录）：

```
 FAIL  tests/integration/e2e.test.ts > 端到端整合链路（第 5 轮 · 迭代 5 · docs/iter-06） > AC-3.1 学生注册登录→预约未满活动→管理员审批场地申请，预约名单与活动余量均不变 @ac AC-3.1
AssertionError: expected 2 to be 1 // Object.is equality

- Expected
+ Received

- 1
+ 2

 ❯ tests/integration/e2e.test.ts:94:41
     92|     };
     93|     expect(booked.booking.status).toBe('confirmed');
     94|     expect(booked.activity.bookedCount).toBe(1);
       |                                         ^
     95|     expect(booked.activity.remaining).toBe(9);
```

结果：1 failed | 2 skipped，退出码 1。已 `git checkout` 还原。
