# 第 5 轮 · 红绿与变异证据

> 说明：本轮实现与验收测试同批完成并一次性跑通 `pnpm verify`。按课程诚信规范，不伪造“先红后绿”的假失败记录，未单独留存红灯快照的条目如实标注 `waived` 与原因。

> **记录分段（2026-12-31 标注）**：本文件由三段组成，来源不同，请分开看，原始记录未删除、未改写。
> - **① 12-28 原始段**：本轮实现与测试同批完成时，由 `ac-coverage` 等脚本自动写入的校验行（`who: "system"`），**非 Pi 会话执行**；当时未留红快照的条目标为 `waived` 并写明原因。
> - **② 12-30 补证段**：在 Pi 内用变异法真跑红/绿补齐（见下方各 `重跑` 小节）。
> - **③ 12-31 复演段**：在 Pi 内把本轮实现临时撤空后重跑红/绿（见下方各 `复演` 小节）。

<!-- ev unit rules.test.ts red waived 单元测试与实现同批编写，未单独留存红快照 -->
<!-- ev unit rules.test.ts green 2026-12-28T00:24:52Z -->

<!-- ev AC-5.1 red waived 验收测试与接口同批完成，未单独留存实现前红灯快照 -->
<!-- ev AC-5.1 green 2026-12-28T00:24:52Z -->
<!-- ev AC-5.2 red waived 验收测试与接口同批完成，未单独留存实现前红灯快照 -->
<!-- ev AC-5.2 green 2026-12-28T00:24:52Z -->
<!-- ev AC-5.3 red waived 验收测试与接口同批完成，未单独留存实现前红灯快照 -->
<!-- ev AC-5.3 green 2026-12-28T00:24:52Z -->

## 绿证据摘要
- `tests/admin-and-venue.test.ts`（3 tests passed）

## 反向验证（变异检查点，已实测捕获）
<!-- ev AC-5.3 mutation 2026-12-28T00:44:38Z -->
- 将 `src/domain/rules.ts` 中 `hasTimeOverlap` 的 `<` 改为 `<=` → **已实测变红**（`FAIL tests/admin-and-venue.test.ts > AC-5.3`，1 failed | 2 passed）。

---

### AC-5.1 重跑 · 红（变异 M5-1：删除 createActivity 管理员角色拦截）

```
 FAIL  tests/admin-and-venue.test.ts > 管理员发布活动与场地预约审批 > 管理员发布新活动学生端立即可见，非管理员返回 403 @ac AC-5.1
AssertionError: expected 201 to be 403 // Object.is equality

Test Files  1 failed (1)
Tests  1 failed | 2 passed (3)
Start at  17:35:34
```
<!-- ev AC-5.1 red 2026-12-30T17:35:34+08:00 -->

### AC-5.1 重跑 · 绿（还原后）

```
Test Files  1 passed (1)
Tests  3 passed (3)
```
<!-- ev AC-5.1 green 2026-12-30T17:36:13+08:00 -->

---

### AC-5.2 重跑 · 红（变异 M5-2：审批人不落库 reviewerId 置 null）

```
 FAIL  tests/admin-and-venue.test.ts > 管理员发布活动与场地预约审批 > 场地申请提交与管理员审批记录 reviewerId @ac AC-5.2
AssertionError: expected null to be 1 // Object.is equality

Test Files  1 failed (1)
Tests  1 failed | 2 passed (3)
Start at  17:36:19
```
<!-- ev AC-5.2 red 2026-12-30T17:36:19+08:00 -->

### AC-5.2 重跑 · 绿（还原后）

```
Test Files  1 passed (1)
Tests  3 passed (3)
```
<!-- ev AC-5.2 green 2026-12-30T17:37:09+08:00 -->

---

### AC-5.3 重跑 · 红（变异 M5-3：删除 createVenueRequest 冲突拦截）

```
 FAIL  tests/admin-and-venue.test.ts > 管理员发布活动与场地预约审批 > 同场地同日期时段重叠的申请返回 409 冲突 @ac AC-5.3
AssertionError: expected 201 to be 409 // Object.is equality

Test Files  1 failed (1)
Tests  1 failed | 2 passed (3)
Start at  17:37:16
```
<!-- ev AC-5.3 red 2026-12-30T17:37:16+08:00 -->

### AC-5.3 重跑 · 绿（还原后）

```
Test Files  1 passed (1)
Tests  3 passed (3)
```
<!-- ev AC-5.3 green 2026-12-30T17:38:12+08:00 -->

---

## 12-31 复演（Pi 内实跑）

> 做法：把 `createActivity` / `createVenueRequest` / `reviewVenueRequest` 三个实现临时替换成「直接抛 `AppError(500, replay_stub)`」的空壳 → 跑本轮验收测试 3 条全红 → `git checkout -- src` 还原（`git diff --stat src` 为空）→ 重跑全绿。
> 执行位置：本机 Pi（`π - 31623`）内的 Git Bash，命令以 `!` 前缀发出。

### 复演 · 红（三个审批相关实现撤空）

```text
$ date -Iseconds
2026-12-31T08:51:07+08:00
$ node node_modules/vitest/vitest.mjs run tests/admin-and-venue.test.ts
 ❯ tests/admin-and-venue.test.ts:111:39
    111|   expect(conflictRes.statusCode).toBe(409);
Test Files  1 failed (1)
     Tests  3 failed (3)
  Start at  08:51:08
```

<!-- ev AC-5.1 red 2026-12-31T08:51:08+08:00 -->
<!-- ev AC-5.2 red 2026-12-31T08:51:08+08:00 -->
<!-- ev AC-5.3 red 2026-12-31T08:51:08+08:00 -->

### 复演 · 绿（还原后）

```text
$ git checkout -- src && git diff --stat src
（空输出，src 已还原）
$ node node_modules/vitest/vitest.mjs run tests/admin-and-venue.test.ts
Test Files  1 passed (1)
     Tests  3 passed (3)
  Start at  08:51:22
```

<!-- ev AC-5.1 green 2026-12-31T08:51:22+08:00 -->
<!-- ev AC-5.2 green 2026-12-31T08:51:22+08:00 -->
<!-- ev AC-5.3 green 2026-12-31T08:51:22+08:00 -->
