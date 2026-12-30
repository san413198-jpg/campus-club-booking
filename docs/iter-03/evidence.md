# 第 3 轮 · 红绿与变异证据

> 说明：本轮实现与验收测试同批完成并一次性跑通 `pnpm verify`。按课程诚信规范，不伪造“先红后绿”的假失败记录，未单独留存红灯快照的条目如实标注 `waived` 与原因。

<!-- ev unit rules.test.ts red waived 单元测试与实现同批编写，未单独留存红快照 -->
<!-- ev unit rules.test.ts green 2026-12-28T00:24:52Z -->

<!-- ev AC-3.1 red waived 验收测试与接口同批完成，未单独留存实现前红灯快照 -->
<!-- ev AC-3.1 green 2026-12-28T00:24:52Z -->
<!-- ev AC-3.2 red waived 验收测试与接口同批完成，未单独留存实现前红灯快照 -->
<!-- ev AC-3.2 green 2026-12-28T00:24:52Z -->
<!-- ev AC-3.3 red waived 验收测试与接口同批完成，未单独留存实现前红灯快照 -->
<!-- ev AC-3.3 green 2026-12-28T00:24:52Z -->
<!-- ev AC-3.4 red waived 验收测试与接口同批完成，未单独留存实现前红灯快照 -->
<!-- ev AC-3.4 green 2026-12-28T00:24:52Z -->

## 绿证据摘要
- `tests/booking.test.ts`（4 tests passed，含 AC-3.4 五人并发争抢最后 1 席仅 1 人 201、4 人 409）

## 反向验证（变异检查点，已实测捕获）
<!-- ev AC-3.3 mutation 2026-12-28T00:44:38Z -->
<!-- ev AC-3.4 mutation 2026-12-28T00:44:38Z -->
- 删去 `src/use-cases/club-service.ts` 中 `AND "bookedCount" < capacity` → **已实测变红**（`FAIL tests/booking.test.ts > AC-3.3, AC-3.4`，2 failed | 2 passed）。

---

### AC-3.1 重跑 · 红（变异 M3-1：bookedCount +1 改 +0）

```
 FAIL  tests/booking.test.ts > 活动预约核心闭环与并发防超卖 > 正常预约有余量活动并使 bookedCount 加 1 @ac AC-3.1
AssertionError: expected 21 to be 22 // Object.is equality

Test Files  1 failed (1)
Tests  3 failed | 1 passed (4)
Start at  17:30:32
```
同一次变异也带红了 AC-3.3/AC-3.4（满员与并发用例依赖 bookedCount 递增），这两条另行单独变异补证。
<!-- ev AC-3.1 red 2026-12-30T17:30:32+08:00 -->

### AC-3.1 重跑 · 绿（还原后）

```
Test Files  1 passed (1)
Tests  4 passed (4)
```
<!-- ev AC-3.1 green 2026-12-30T17:31:09+08:00 -->

---

### AC-3.2 重跑 · 红（变异 M3-2：删除重复预约 409 分支）

```
 FAIL  tests/booking.test.ts > 活动预约核心闭环与并发防超卖 > 同一学生重复预约同一活动返回 409 且名额不重复增加 @ac AC-3.2
AssertionError: expected 201 to be 409 // Object.is equality

Test Files  1 failed (1)
Tests  1 failed | 3 passed (4)
Start at  17:31:18
```
<!-- ev AC-3.2 red 2026-12-30T17:31:18+08:00 -->

### AC-3.2 重跑 · 绿（还原后）

```
Test Files  1 passed (1)
Tests  4 passed (4)
```
<!-- ev AC-3.2 green 2026-12-30T17:32:02+08:00 -->

---

### AC-3.3 / AC-3.4 重跑 · 红（共用变异 M3-3：删去原子条件 bookedCount < capacity）

```
 FAIL  tests/booking.test.ts > 活动预约核心闭环与并发防超卖 > 活动名额已满时拒绝预约返回 409 且不超卖 @ac AC-3.3
AssertionError: expected 201 to be 409 // Object.is equality

- Expected
+ Received

- 409
+ 201

 ❯ tests/booking.test.ts:115:29
    113|       payload: { activityId: actId },
    114|     });
    115|     expect(resB.statusCode).toBe(409);
       |                             ^
    116| 
    117|     const list = (await app.inject({ method: 'GET', url: '/api/activit…

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/2]⎯

 FAIL  tests/booking.test.ts > 活动预约核心闭环与并发防超卖 > 5 名学生并发争抢最后 1 个名额仅 1 人成功且不超卖 @ac AC-3.4
AssertionError: expected 5 to be 1 // Object.is equality

- Expected
+ Received

- 1
+ 5

 ❯ tests/booking.test.ts:162:21
    160|     const okCount = results.filter((r) => r.statusCode === 201).length;
    161|     const conflictCount = results.filter((r) => r.statusCode === 409).…
    162|     expect(okCount).toBe(1);
       |                     ^
    163|     expect(conflictCount).toBe(4);
    164| 

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[2/2]⎯


 Test Files  1 failed (1)
      Tests  2 failed | 2 passed (4)
   Start at  17:32:17
```
<!-- ev AC-3.3 red 2026-12-30T17:32:17+08:00 -->
<!-- ev AC-3.4 red 2026-12-30T17:32:17+08:00 -->

### AC-3.3 / AC-3.4 重跑 · 绿（还原后）

```
Test Files  1 passed (1)
Tests  4 passed (4)
```
<!-- ev AC-3.3 green 2026-12-30T17:32:56+08:00 -->
<!-- ev AC-3.4 green 2026-12-30T17:32:56+08:00 -->
