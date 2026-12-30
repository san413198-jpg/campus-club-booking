# 验收记录 · 第 4 轮（迭代 3：取消预约与名额释放）

| 验收标准 | 判定条件 | 负责人 | 证据（测试文件 / 命令输出） | 判定 | 验收员 |
|---|---|---|---|---|---|
| AC-4.1 | 本人取消返回 200，status=cancelled，bookedCount-1 | 姚文宇 | `tests/cancel-booking.test.ts:32`（`pnpm verify` 通过） | 通过 | 待互验组 |
| AC-4.2 | 越权取消他人预约返回 403，数据不变 | 岳琪翔 | `tests/cancel-booking.test.ts:53`（`pnpm verify` 通过） | 通过 | 待互验组 |
| AC-4.3 | 取消释放后的名额可被重新预约，status 恢复 confirmed | 岳琪翔 | `tests/cancel-booking.test.ts:79`（`pnpm verify` 通过） | 通过 | 待互验组 |
