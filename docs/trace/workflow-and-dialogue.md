# AI 协作对话与工程工作流记录 · 第 32 组

> 本文整理了《社遇 · 高校学生社团预约系统》从零初始化、需求设计、全栈编码、自动化测试、合规检查、本地运行排障到 GitHub 交付的完整人机协作对话脉络与工作流。

---

## 一、人机协作对话脉络

| 阶段 | 用户指令要点 | AI 执行动作与关键产出 |
|---|---|---|
| 1. 项目启动与课程包解析 | 提供课程包 `pi-course-kit-student-2026-12-25-57qk2f.zip`，要求全权完成高校学生社团预约系统并配优美前端 | 解压课程包并阅读 `README.md`、`学生交付物与提交规范.md`、`Rubric` 与 `项目骨架与数据设计指南.md`；初始化仓库并运行 `install-cross-agent.mjs` 安装 `tools/` 与钩子 |
| 2. 确定 GitHub 与组号 | 要求直接在已连接的 GitHub 完成，选定方案 A 并指定第 32 组 | 创建 Antigravity Project 与公开仓库 `san413198-jpg/campus-club-booking`，生成第 32 组答辩前置单 `docs/defense/group-32-packet.md` 并推送 `main` |
| 3. 实训报告撰写 | 要求实训报告避免明显 AI 痕迹，按学校模板直接生成 | 读取简化版 `.docx` 模板结构，编写 `generate_report.py` 生成 5,455 中文字、10 章 + 附录 A–F + 楷体评语栏的《实训报告.docx》，全部过程与事实均对齐仓库实测 |
| 4. 课程包合规全检与本人签字 | 要求用课程包脚本检查合规性，并询问本人签字流程 | 运行 `env-check`、`rubric-check`、`plan-check`、`ac-coverage`；执行 4 轮真实代码变异测试并记录至 `evidence.md`；指导学生在 Windows 终端完成 B1/B2 核对与 `approve.mjs` 签字 |
| 5. 补全 `templates/` 全部产物 | 要求把 `templates/` 下所有需填内容补充完整 | 补齐 `agent-notes.md`、4 轮 `retro.md`、4 轮 `peer-review.md`、完整版 `PRD §0–§12`、`docs/issues/issue-01.md` 与 `docs/边界专项清单.md` |
| 6. 全栈预览与 Windows 排障 | 要求打开前端展示界面与后端，并反馈 Windows 下 `pnpm install` 编译报错与快捷启动需求 | 核验 `http://localhost:3456` 正常运行；定位 Node 24 + Python 3.6.5 导致 `better-sqlite3` 编译失败，升级至 `better-sqlite3@12.11.1`（提供预编译二进制）；新增 `一键启动.bat` 与 `start.sh` |
| 7. 工作流沉淀 | 要求整理对话与工作流程并上传 GitHub | 输出本工作流文档 `docs/trace/workflow-and-dialogue.md` 并推送至 `origin/main` |

---

## 二、全栈工程工作流（Workflow）

```mermaid
flowchart TD
  A["1. 解压课程包与初始化仓库<br/>install-cross-agent.mjs + pnpm"] --> B["2. 需求收敛与计划对齐<br/>选题说明 / PRD(§0-§12) / 迭代计划<br/>plan-check.mjs 校验"]
  B --> C["3. TypeORM Code First 后端<br/>5 实体自动建表 + Zod 校验 + 原子事务防超卖"]
  C --> D["4. 校园美学前端与视觉资产<br/>6 张定制配图 + 5 视图交互 + 同源静态托管"]
  D --> E["5. 自动化测试与真实变异验证<br/>6 文件 20 用例(pnpm verify)<br/>4 轮变异抓红写入 evidence.md"]
  E --> F["6. 全套课程交付物补齐<br/>gate / acceptance / retro / peer-review /<br/>agent-notes / issue / 实训报告.docx"]
  F --> G["7. 本地联调排障与快捷交付<br/>Node 24 预编译适配 + 一键启动.bat + GitHub CI"]
```

### 各阶段核心动作与门禁检查

1. **环境与骨架搭建**：
   - 执行 `install-cross-agent.mjs` 铺设 `tools/` 与 Git hooks；
   - 遵循 `src/entities/` → `src/domain/` → `src/use-cases/` → `src/infra/` → `src/app.ts` 固定分层；
   - 配置 `pnpm check`（`tsc --noEmit`）、`pnpm lint`、`pnpm test`、`pnpm verify`。
2. **需求与闸门对齐**：
   - 在 `docs/需求文档.md` 定义 5 个用户故事（`US-1`～`US-5`）与 15 条可判定验收标准（`AC-1.1`～`AC-5.3`）；
   - 通过 `node tools/plan-check.mjs` 校验 PRD 与 `docs/整体迭代计划.md` 零偏差；
   - 在 `docs/iter-02`～`docs/iter-05/gate.md` 展开细粒度 GWT 判据与变异点，由学生本人审阅 B 区并运行 `node tools/approve.mjs`。
3. **关键技术难点与工程决策**：
   - **并发防超卖（`AC-3.4`）**：在 `src/use-cases/club-service.ts` 使用单条 SQLite 原子条件更新 `WHERE "bookedCount" < capacity`，5 名学生并发抢最后 1 席严格保证仅 1 人 `201`、4 人 `409`。
   - **场地时段冲突（`AC-5.3`）**：在 `src/domain/rules.ts` 使用半开区间 `aStart < bEnd && bStart < aEnd`，拦截重叠时段 `15:00-17:00` 同时放行紧邻时段 `16:00-18:00`。
   - **跨平台依赖兼容**：针对 Windows + Node.js v24.14.0 无本地 Python 3.8+ 编译环境的问题，锁定 `better-sqlite3@12.11.1` 预编译二进制包，并提供 `一键启动.bat` 自动切换国内镜像并拉起浏览器。
4. **质量验证与持续集成**：
   - 本地与 GitHub Actions（`.github/workflows/ci.yml`）均自动执行 `node tools/plan-check.mjs` 与 `pnpm verify`；
   - 4 轮变异测试全部真实跑红并恢复源码，结果记录于 `docs/iter-02`～`05/evidence.md`。
