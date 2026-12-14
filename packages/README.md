# packages/：生态预留

本目录现在**没有可运行的包**，只固定边界与命名，避免将来抽包时再动仓库结构。

## 规划中的包

| 包 | 作用 | 来源 |
|---|---|---|
| `@acforge/cli` | `create-acforge` 脚手架：初始化项目、注入门禁、生成 slice 骨架 | 模板取自 `apps/vue3-example` |
| `@acforge/ui` | 组合式 API 与 `AsyncBoundary` 等公共契约 | 从 `apps/vue3-example/src/shared/ui` 抽取 |
| `@acforge/eslint-config` | 分层规则、`no-restricted-syntax`、可选型 lint 规则 | 从示例的 `eslint.config.js` 抽取 |
| `@acforge/tsconfig` | 严格 tsconfig 基线 + 路径别名约定 | 从示例的 `tsconfig.json` 抽取 |
| `@acforge/ci-templates` | workflow、`scripts/`（棘轮 / 风险分级 / 熔断 / 发布冒烟）模板 | 从示例的 `.github/` 与 `scripts/` 抽取 |

## 边界约定

- `apps/*` 只能依赖 `packages/*`；apps 之间禁止互相依赖。
- `packages/*` 之间不互相依赖，避免形成隐式耦合。
- 发布包统一 `@acforge/*`；`apps/vue3-example` 与 `docs` 保持非 scope 名。
- 任何包被两个以上 app 使用时才允许抽取，避免过早抽象。

## 升级路径（本期不实现）

1. **抽 `@acforge/ui`**：把 `src/shared/ui` 移入 `packages/ui`，示例的路径别名改为 workspace 依赖；`PERMISSION_KEY` 等公共契约一并在包内定稿，并同步更新 `usePermission.spec.ts` 的断言。
2. **抽配置包**：`eslint.config.js` 与 `tsconfig.json` 中的通用部分下沉，示例只保留增量配置。
3. **抽 `@acforge/cli`**：以 `apps/vue3-example` 为模板（`templates/vue3/`），提供 `acforge init`；模板与示例共享同一份门禁配置，避免「脚手架生成的项目和示例不一致」。
4. **根级 CI**：在仓库根建立 workflow，用 `working-directory: apps/vue3-example` 复用现有脚本；届时 `apps/vue3-example/.github/` 可退化为教学示例。
