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
