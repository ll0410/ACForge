# AGENTS.md（仓库级）

> 只写**无法被工具编码**的仓库级约定，且保持简短。
> 单个应用内部的架构与取舍，写在各自的 `AGENTS.md` 里，不要在这里重复。

## 包边界

- `apps/*` 之间**禁止**互相依赖；可复用能力一律下沉到 `packages/*`。
- `packages/*` 之间不互相依赖，公共基础由根级依赖统一提供。
- 依赖方向：`apps → packages → 三方依赖`，反向依赖一律视为错误。

## 命名

- 发布包统一使用 `@acforge/*` scope（如 `@acforge/cli`、`@acforge/ui`）。
- `apps/vue3-example` 与 `docs` 使用非 scope 包名（`acforge-vue3-example`、`acforge-docs`），避免与可发布包混淆。
- 品牌统一写作 **ACForge**，不要出现 `Acme` / `acme` 字样。

## 改动

- 改 `apps/vue3-example` 之前，先读它自带的 `AGENTS.md`；那里才是分层、状态、验证的判断依据。
- 新增可复用脚本或配置时，先问「是否应放进 `packages/`」，不要在应用内再复制一份。
- 提交信息遵循 Conventional Commits（`feat:` / `fix:` / `refactor:` / `docs:` / `chore:`）。

## 验证

- 改动示例工程后跑 `pnpm run verify`；改动文档站后跑 `pnpm run docs:build`；两者都动跑 `pnpm run check:all`。
- 不为了让检查通过而加 `eslint-disable`、`@ts-ignore`、`as any`。
