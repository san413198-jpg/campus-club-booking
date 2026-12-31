# 社遇 · 高校学生社团预约系统（ClubHub）

面向高校校园场景的一体化**学生社团活动发现、名额实时预约、取消释放与场地冲突审批系统**。遵循课程《软件开发项目实训》TypeORM Code First 固定分层架构与 ATDD 判据规范构建。

## ✨ 核心特性

- **校园美学前端**：暖象牙白与森林松绿配色、定制实拍感校园社团视觉图、余量进度条、响应式桌面/移动端布局、流畅 Toast 提示。
- **活动广场与社团检索**：支持按学术科技/文艺体育/志愿公益分类筛选与关键词搜索，无匹配时返回空状态引导。
- **账号体系与鉴权**：支持学生注册、登录（加盐 `scrypt` 密码哈希 + HMAC-SHA256 签名 Token），保护预约、取消、发布与审批接口。
- **防超卖原子并发控制**：使用 SQLite 单条原子条件更新（`WHERE "bookedCount" < capacity`），杜绝重复预约与并发争抢超卖（`AC-3.4`）。
- **个人预约中心**：查看预约票据、一键取消释放名额并支持随时重新预约（`AC-4.1`–`AC-4.3`）。
- **场地预约与时段冲突审批**：自动检测同场地同日期重叠时段并返回 `409 Conflict`，记录管理员审批人 ID（`AC-5.1`–`AC-5.3`）。

## 🔑 演示账号

| 角色 | 学号 / 账号 | 密码 |
|---|---|---|
| 在校学生 | `20260001` | `123456` |
| 在校学生 | `20260002` | `123456` |
| 社团管理员 | `admin01` | `admin123` |

## 👥 小组成员与 Git 署名对照（第 32 组 · 2 人组）

| 姓名 | 组内分工 | GitHub 账号 | Git 提交显示的名字（`git log` 里看到的） | 提交数（截至 2026-12-31） |
|---|---|---|---|---|
| 岳琪翔 | 仓库主；`iter-03`、`iter-05` 闸门 B 区签字 | `san413198-jpg` | `san413198-jpg`（`san413198-jpg@users.noreply.github.com` / `san413198@gmail.com`） | 33 条 |
| 姚文宇 | 判据岗；`iter-02`、`iter-04`、`iter-06` 闸门 B 区签字；PRD 与整体迭代计划维护 | `qinglang-123` | `姚文宇` 与 `qinglang-123`（同一邮箱 `3162329450@qq.com`） | 30 条 |

> **看前置单时的说明**：`defense-prep.mjs` 生成的前置单会提示"岳琪翔 在 git 里没有匹配到提交"，这是脚本按中文姓名比对 `git log` 作者的**启发式提示**，不是事实——她的全部提交在 GitHub 上显示为账号 `san413198-jpg`；姚文宇本人也有两套本地签名（姓名 + GitHub 账号），均为同一人同一邮箱。两人提交合计 63 条，与 `docs/需求文档.md` 作者栏「第 32 组（岳琪翔、姚文宇）」一致。

## 🚀 快速启动

```bash
pnpm install
pnpm verify          # 类型检查 + 静态检查 + 全部测试（28/28）
pnpm start           # 启动服务：http://localhost:3456
```

## 📁 目录分层（TypeORM Code First）

```text
src/
├─ entities/          # 5 个 TypeORM 实体类（表结构唯一真源，synchronize: true 自动建表）
│  ├─ User.ts
│  ├─ Club.ts
│  ├─ Activity.ts
│  ├─ Booking.ts      # UNIQUE(activityId, userId) 防重复
│  └─ VenueRequest.ts
├─ domain/            # 纯业务规则与 Zod 校验（不依赖 IO）
├─ use-cases/         # 业务用例编排与原子事务
├─ infra/             # DataSource 组装与演示种子数据
├─ app.ts             # Fastify 路由工厂与静态资源托管
└─ server.ts          # 独立启动入口
public/               # 精修原生前端（HTML/CSS/ES Module JS + 定制图片）
tests/                # 验收测试（@ac AC-1.1 ~ AC-5.3）与单元测试
docs/                 # 选题说明、PRD、整体迭代计划、闸门草案、答辩导览
```

## ✅ 课程校验命令

```bash
node tools/plan-check.mjs   # 核对 PRD 与整体迭代计划一致性
pnpm verify                 # tsc --noEmit + lint + vitest run
```

## 📝 待学生本人完成的签字/过程步骤（诚信声明）

按课程规范要求，AI **不代签**学生个人审核与人工记录。请你在本仓库基础上亲自完成：

1. 阅读并审核 `docs/iter-02/gate.md` ~ `docs/iter-05/gate.md` 的 B 区，随后运行 `node tools/approve.mjs <轮次> --by <你的姓名>` 完成本人签字。
2. 如需课程组盘问哈希链记录，请在本地 Pi 环境执行 `/topic` 与 `/needs` 并通过 `/done` 落盘到 `docs/grill/`。
3. 补充个人 `agent-notes.md` 与组间互验记录 `peer-review.md`，以及实训报告 `.docx`。
