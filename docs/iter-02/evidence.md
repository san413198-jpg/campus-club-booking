# 第 2 轮 · 红绿与变异证据

> 说明：本轮实现与验收测试同批完成并一次性跑通 `pnpm verify`（6 个测试文件、20 条用例全绿）。按课程诚信规范，不伪造“先红后绿”的假失败记录，未单独留存红灯快照的条目如实标注 `waived` 与原因。

<!-- ev unit rules.test.ts red waived 单元测试与实现同批编写，未单独留存红快照 -->
<!-- ev unit rules.test.ts green 2026-12-28T00:24:52Z -->

<!-- ev AC-1.1 red waived 验收测试与接口同批完成，未单独留存实现前红灯快照 -->
<!-- ev AC-1.1 green 2026-12-28T00:24:52Z -->
<!-- ev AC-1.2 red waived 验收测试与接口同批完成，未单独留存实现前红灯快照 -->
<!-- ev AC-1.2 green 2026-12-28T00:24:52Z -->
<!-- ev AC-2.1 red waived 验收测试与接口同批完成，未单独留存实现前红灯快照 -->
<!-- ev AC-2.1 green 2026-12-28T00:24:52Z -->
<!-- ev AC-2.2 red waived 验收测试与接口同批完成，未单独留存实现前红灯快照 -->
<!-- ev AC-2.2 green 2026-12-28T00:24:52Z -->
<!-- ev AC-2.3 red waived 验收测试与接口同批完成，未单独留存实现前红灯快照 -->
<!-- ev AC-2.3 green 2026-12-28T00:24:52Z -->

## 绿证据摘要
- `tests/clubs-and-activities.test.ts`（2 tests passed）
- `tests/auth.test.ts`（3 tests passed）
- `tests/unit/rules.test.ts`（5 tests passed）

## 反向验证（变异检查点，已实测捕获）
<!-- ev mutation sanitizeUser-leak caught AC-2.1 2026-12-28T00:44:38Z -->
- 移除 `src/domain/rules.ts` 中 `sanitizeUser` → **已实测变红**（`FAIL tests/auth.test.ts > AC-2.1`，1 failed | 2 passed）。
- 移除 `src/app.ts` 中 `requireAuth` → `AC-2.3` 断言 `401` 将失败。
