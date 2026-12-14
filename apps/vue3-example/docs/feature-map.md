# 功能地图（Feature Map）

> 从**用户视角**描述「有哪些功能、怎么到达、如何证明可用」。
> 目的：让 agent（和人）不必猜「侧边栏那个东西」，而是有一条可执行的验证路径。

## 首页 `/`
- 入口：直接访问 `/`；顶部品牌「ACForge」
- 能力：介绍基线分层，并提供进入订单列表的入口
- 如何证明可用：
  - 截图：`/` 首屏渲染出 `ACForge 前端基线` 标题
  - 行为：点击「进入订单列表 →」跳转到 `/orders`（未登录时被守卫拦到 `/login`）

## 登录 `/login`
- 入口：直接访问 `/login`；或访问受保护路由时被守卫重定向（带 `?redirect=`）
- 能力：一键以演示用户登录；登录后回到 `redirect` 指向的原目标
- 如何证明可用：
  - 行为：见 [auth.spec.ts](../../tests/e2e/auth.spec.ts) —— 未登录重定向、登录后回跳
  - 不变量：`redirect` 查询参数在跳转后完整保留（含其自身的查询串）

## 订单列表 `/orders`
- 入口：顶部导航「订单」；或直接访问 `/orders`
- 能力：分页、按状态筛选、按金额排序、取消订单
- 如何证明可用：
  - 截图：`/orders?status=paid` 首屏渲染出 ≥1 行
  - 行为：点击「取消」后该单离开待处理列表（状态真实变更为 `cancelled`）
  - 不变量：URL 中的 `status` / `page` / `sort` / `order` 与列表结果一致（`useUrlState`）
  - 用例：[orders.spec.ts](../../tests/e2e/orders.spec.ts)

## 权限
- 权限源：`app/App.vue` 通过 `provide(PERMISSION_KEY, ...)` 注入；页面用 `useCan('order:cancel')` 消费
- 能力：无 `order:cancel` 权限时，「取消」按钮不可用
- 如何证明可用：
  - 单元：[usePermission.spec.ts](../../tests/unit/usePermission.spec.ts)（缺少 provide 时快速失败）
  - 行为：登录用户的 `order:cancel` 决定按钮 `disabled`

## 演示数据（mock API）
- 入口：`pnpm run dev` 自动挂载（`mock/plugin.ts`），无需后端
- 能力：`/api/me`、`/api/auth/login`、`/api/auth/logout`、`/api/orders`、`/api/orders/:id/cancel`
- 如何证明可用：
  - 确定性：种子数据恒为 137 条订单，状态按 `pending/paid/shipped/cancelled` 轮转（`mock/seed.ts`）
  - 因此 E2E 可精确断言「共 137 条」「第 1 / 7 页」「第 2 / 2 页」
