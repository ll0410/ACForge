# ACForge

> AC = **A**gent **C**oding；Forge = 锻造、工坊、脚手架。
> 一个 Agent Coding 前端落地实践解决方案：用可运行的示例 + 可执行的约束，把「让 AI 写不出坏代码」讲清楚。

- 文档站：<https://ll0410.github.io/ACForge/>
- 示例工程：<https://ll0410.github.io/ACForge/app/>
- 深链（刷新可用）：<https://ll0410.github.io/ACForge/app/orders>
- 源码仓库：<https://github.com/ll0410/ACForge>

## 这个仓库是什么

ACForge 不是一份 PPT 式的方案文档，而是一个**单仓多包**的实践载体：

| 目录                   | 内容                                                                        | 作用       |
| -------------------- | ------------------------------------------------------------------------- | -------- |
| `apps/vue3-example/` | Vue 3 + TypeScript 示例工程（FSD 五层、`@acforge/ui` 组合式 API、mock API、Playwright） | 方案的可运行证据 |
| `docs/`              | VitePress 学习站（18 篇，按信任倒金字塔 L1→L5 组织）                                      | 方案的可阅读路径 |
| `packages/`          | 生态预留目录（CLI、共享配置、UI 包）                                                     | 方案的可复制载体 |
| `.github/workflows/` | GitHub Pages 部署流水线（文档站挂根路径、示例工程挂 `/app/`）                                   | 方案的线上出口  |

示例工程自带完整门禁：`lint` 棘轮、`vue-tsc`、`dependency-cruiser`、Vitest、Playwright、`size-limit`、风险分级与熔断脚本。

## 快速开始

```bash
# 在仓库根目录
pnpm install

pnpm run dev:app       # 示例工程 → http://127.0.0.1:5173
pnpm run docs:dev      # 学习站   → VitePress 本地地址
pnpm run verify        # 门禁：lint 棘轮 + 类型 + 边界 + 单测 + 构建 + 体积
pnpm run docs:build    # 构建学习站（会检查内部死链）
pnpm run check:all     # verify + docs:build
```

示例应用：首页 `/` 是五层概览；`/orders` 需要登录，`/login` 一键登录；mock API 自带 137 条确定性订单，E2E 可精确断言分页。

## 部署

推送 `main` 分支即触发 [deploy-pages.yml](.github/workflows/deploy-pages.yml)，也可在 Actions 页面手动 `workflow_dispatch`。流水线会：

1. `pnpm run docs:build` 构建学习站，`base` 固定为 `/ACForge/`；
2. 以 `VITE_BASE_PATH=/ACForge/app/`、`VITE_DEMO_MOCK=1` 构建示例工程；
3. 把两份产物合并到同一个 Pages 站点：文档站在根路径，示例工程在 `/app/`；
4. 通过 `upload-pages-artifact` + `deploy-pages` 发布。

两个产物共用根级 `404.html`：文档站 404 页面会把 `/app/**` 的深链路径写入 `sessionStorage`，示例入口再还原为真实路由。想本地复现线上行为时，用相同的环境变量构建后同时预览两份 `dist`。

> 该工作流只负责构建与发布，不跑门禁；`verify` / `check:all` 仍需在提交前本地执行。

## 生态路线

- **P1（当前）**：单仓多包，`@acforge/ui` 仍是 `apps/vue3-example/src/shared/ui` 的路径别名。
- **P2**：把 `shared/ui` 抽成真实 workspace 包 `@acforge/ui`，示例改为依赖包；`usePermission` 的 Symbol 等公共契约随之迁入。
- **P3**：`@acforge/cli` 以模板方式复用 `apps/vue3-example`，提供 `create-acforge` 脚手架；`@acforge/eslint-config`、`@acforge/tsconfig`、`@acforge/ci-templates` 提供共享门禁。

包边界与命名约定见 [packages/README.md](packages/README.md) 与 [AGENTS.md](AGENTS.md)。

## 诚实边界

- 根级只有 Pages 部署流水线，**没有**跑门禁的 CI：`apps/vue3-example/.github/` 是随示例迁入的教学资产，GitHub 不会在子目录执行它；要自动化门禁，需在根级重建 workflow 并设置 `working-directory`。
- 示例覆盖 L1–L5 的主要机制，但**不含** TLA+、属性测试、视觉回归基线，也没有真实生产指标数据。
- 不追求「工具链越重越好」：当前只用 pnpm workspaces + pnpm scripts，没有引入 turbo / changesets。

## 文档

学习站按以下顺序组织，建议从「如何读这个示例」开始：

1. **L1 代码库与架构设计**：分层、依赖方向、内部 UI Kit
2. **L2 约束即代码**：类型、ESLint、架构边界、棘轮
3. **L3 验证与证据**：单测、E2E、状态机与不变量
4. **L4 散文治理**：AGENTS.md 与 skills
5. **L5 外循环自动化**：CI、风险分级、熔断、发布冒烟
