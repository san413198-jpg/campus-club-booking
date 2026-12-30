# 第 5 轮 · 红绿与变异证据

> 说明：本轮实现与验收测试同批完成并一次性跑通 `pnpm verify`。按课程诚信规范，不伪造“先红后绿”的假失败记录，未单独留存红灯快照的条目如实标注 `waived` 与原因。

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
