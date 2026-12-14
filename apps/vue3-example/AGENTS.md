# AGENTS.md

> 保持 **< 100 行**。这里只写**无法被工具编码的判断**。
> 凡是 lint / 类型 / 测试能强制的，一律不写在这里（那是双份维护，而且不可强制）。
> 每条规则都要有退场机制：一旦能被工具编码，就删掉它。

## 架构

- 依赖只能 `app → pages → features → entities → shared`，禁止反向与横向穿透。
  - 已由 `dependency-cruiser` 强制（`pnpm run deps:check`），不要靠记忆。
- 跨 feature 复用一律下沉到 `entities` 或 `shared`，不要 `features/A` 直接引 `features/B` 内部文件。
- 每个切片用 `index.ts` 作为唯一公共出口；外部只从出口导入。

## 取舍

- 优先使用 `@acforge/ui` 的组合式 API（`useAsyncData` / `useRequest` / `useTable` / `useUrlState` / `useForm` / `useCan` / `<AsyncBoundary>`）。
- 找不到合适抽象时，**先在 kit 内补一个**，不要在页面里临时造轮子——否则抽象会被复制 N 份。
- 状态优先放 URL（`useUrlState`），其次 store，最后才是组件局部 state。
- 新增依赖前先评估体积（阈值见 `package.json` 的 `size-limit`），并说明为什么不能在 kit 内解决。

## 边界

- 来自 URL / 接口 / 用户输入的字符串，一律在边界处用类型守卫收窄（如 `isOrderStatus`），**不要 `as`**。
- `useEffect` 式的隐式副作用不存在：拉数据用 `useRequest`/`useTable`，派生状态用 `computed`。
- 危险能力不给业务层：不直查 DOM、不 `v-html`、组件内不 `$patch` store。

## 纠错

- **每次纠正都要落成检查**：如果你（或我）重复犯了同一个错误，不要只改这一次——
  给出可落地的 lint 规则 / 架构边界 / 测试，并更新 baseline（见 skills 里的 `/ratchet`）。
- **先问能不能消除**：加检查之前，先问"能不能用更好的 API 设计让这个错误根本写不出来"。
  能消除就不拦截，能拦截就不写文档。

## 验证

- 交付前跑 `pnpm run verify`（lint 棘轮 + 类型 + 架构边界 + 单测 + 构建 + 体积）。
- 涉及用户可见行为时，另跑 `pnpm run test:evidence`，把录像/截图作为证据附在 PR 上。
- 评审看**证据**，不看 diff：`docs/feature-map.md` 说明怎么证明功能可用，
  `docs/statecharts/` 说明状态流与允许的迁移。

## 不要做的事

- 不要为了让检查通过而加 `eslint-disable`、`@ts-ignore`、`as any`；要改就改到根因。
- 不要新增辩护型注释（解释"为什么这样写是安全的"），死代码直接删。
- 不要把 lint 能做的事写进本文档，也不要把 PR 数量 / 代码行数当作产出来汇报。
