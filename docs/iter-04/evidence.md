# 第 4 轮 · 红绿与变异证据

> 说明：本轮实现与验收测试同批完成并一次性跑通 `pnpm verify`。按课程诚信规范，不伪造“先红后绿”的假失败记录，未单独留存红灯快照的条目如实标注 `waived` 与原因。

<!-- ev unit rules.test.ts red waived 单元测试与实现同批编写，未单独留存红快照 -->
<!-- ev unit rules.test.ts green 2026-12-28T00:24:52Z -->

<!-- ev AC-4.1 red waived 验收测试与接口同批完成，未单独留存实现前红灯快照 -->
<!-- ev AC-4.1 green 2026-12-28T00:24:52Z -->
<!-- ev AC-4.2 red waived 验收测试与接口同批完成，未单独留存实现前红灯快照 -->
<!-- ev AC-4.2 green 2026-12-28T00:24:52Z -->
<!-- ev AC-4.3 red waived 验收测试与接口同批完成，未单独留存实现前红灯快照 -->
<!-- ev AC-4.3 green 2026-12-28T00:24:52Z -->

> 补记（2026-12-30）：AC-4.2 的**真红**在本轮之后补跑（Pi 内实跑），见下方「补真红（AC-4.2）」。上面的 `waived` 行保留不改写，不覆盖历史。

<!-- ev AC-4.2 red 2026-12-30T15:27:15 -->
<!-- ev AC-4.2 green 2026-12-30T15:28:18 -->

## 绿证据摘要
- `tests/cancel-booking.test.ts`（3 tests passed）

## 反向验证（变异检查点，已实测捕获）
<!-- ev AC-4.2 mutation 2026-12-28T00:44:38Z -->
- 移除 `cancelBooking` 中的 `booking.userId !== user.sub && user.role !== 'admin'` 校验 → **已实测变红**（`FAIL tests/cancel-booking.test.ts > AC-4.2`，1 failed | 2 passed）。

## 补真红（AC-4.2，2026-12-30 在 Pi 内实跑）

> 命令：`node node_modules/vitest/vitest.mjs run tests/cancel-booking.test.ts`
> 变异：只改 `src/use-cases/club-service.ts:269` 一处，把 `&& user.role !== 'admin'` 改为 `&& user.role === 'admin'`（越权拦截方向反转；328/437 两行未动）。跑完用 `/tmp/svc.bak` 还原，`git diff --stat src/use-cases/club-service.ts` 输出为空。

- 红：2026-12-30T15:27:15，`1 failed | 2 passed`，失败用例「取消预约、名额释放与越权拦截 > 越权取消他人预约返回 403 且数据不变 @ac AC-4.2」，断言在 `tests/cancel-booking.test.ts:72`，原文 `AssertionError: expected 200 to be 403 // Object.is equality`（期望 403、实得 200）。
- 绿：2026-12-30T15:28:18，`3 passed (1 passed file)`。


---

### AC-4.1 重跑 · 红（变异 M4-1：删去取消时回补 bookedCount 的 UPDATE）

```
 FAIL  tests/cancel-booking.test.ts > 取消预约、名额释放与越权拦截 > 本人取消预约后状态变为 cancelled 并释放名额 @ac AC-4.1
AssertionError: expected 17 to be 16 // Object.is equality
```
<!-- ev AC-4.1 red 2026-12-30T17:33:55+08:00 -->

### AC-4.3 重跑 · 红（同一变异 M4-1）

```
 FAIL  tests/cancel-booking.test.ts > 取消预约、名额释放与越权拦截 > 取消预约释放的名额可被重新预约 @ac AC-4.3
AssertionError: expected 409 to be 201 // Object.is equality
```
<!-- ev AC-4.3 red 2026-12-30T17:33:55+08:00 -->
名额未回补导致重约被判满员，AC-4.3 与 AC-4.1 同源。

### AC-4.1 / AC-4.3 重跑 · 绿（还原后）

```
Test Files  1 passed (1)
Tests  3 passed (3)
```
<!-- ev AC-4.1 green 2026-12-30T17:34:36+08:00 -->
<!-- ev AC-4.3 green 2026-12-30T17:34:36+08:00 -->
