# 验收记录 · 第 3 轮（迭代 2：活动预约与并发防超卖）

| 验收标准 | 判定条件 | 负责人 | 证据（测试文件 / 命令输出） | 判定 | 验收员 |
|---|---|---|---|---|---|
| AC-3.1 | 正常预约返回 201，status=confirmed，bookedCount+1 | 姚文宇 | `tests/booking.test.ts:32`（`pnpm verify` 通过） | 通过 | 待互验组 |
| AC-3.2 | 重复预约同一活动返回 409，bookedCount 不变 | 岳琪翔 | `tests/booking.test.ts:52`（`pnpm verify` 通过） | 通过 | 待互验组 |
| AC-3.3 | 活动已满时预约返回 409，bookedCount 保持为 1 | 岳琪翔 | `tests/booking.test.ts:78`（`pnpm verify` 通过） | 通过 | 待互验组 |
| AC-3.4 | 5 人并发争抢最后 1 席仅 1 人 201、4 人 409 | 姚文宇 | `tests/booking.test.ts:121`（`pnpm verify` 通过） | 通过 | 待互验组 |
