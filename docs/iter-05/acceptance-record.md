# 验收记录 · 第 5 轮（迭代 4：管理员发布活动与场地审批）

| 验收标准 | 判定条件 | 负责人 | 证据（测试文件 / 命令输出） | 判定 | 验收员 |
|---|---|---|---|---|---|
| AC-5.1 | 管理员发活动 201 且可见，普通学生发活动返回 403 | 姚文宇 | `tests/admin-and-venue.test.ts:23`（`pnpm verify` 通过） | 通过 | 待互验组 |
| AC-5.2 | 场地申请审批后 status=approved 且记录 reviewerId | 岳琪翔 | `tests/admin-and-venue.test.ts:59`（`pnpm verify` 通过） | 通过 | 待互验组 |
| AC-5.3 | 同场地同日期重叠时段返回 409，相接时段返回 201 | 姚文宇 | `tests/admin-and-venue.test.ts:91`（`pnpm verify` 通过） | 通过 | 待互验组 |
