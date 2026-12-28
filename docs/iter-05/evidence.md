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
<!-- ev mutation overlap-boundary-lte caught AC-5.3 2026-12-28T00:44:38Z -->
- 将 `src/domain/rules.ts` 中 `hasTimeOverlap` 的 `<` 改为 `<=` → **已实测变红**（`FAIL tests/admin-and-venue.test.ts > AC-5.3`，1 failed | 2 passed）。
