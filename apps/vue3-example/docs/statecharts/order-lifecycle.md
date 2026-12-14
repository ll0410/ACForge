# 订单生命周期（statechart）

> 对关键流程产出 Mermaid 状态图，作为人机共读的评审证据。
> 一次「成功的截图」无法说明「有哪些状态、允许哪些迁移」，状态图可以。

```mermaid
stateDiagram-v2
  direction LR

  [*] --> pending: 下单
  pending --> paid: 支付成功
  paid --> shipped: 发货

  pending --> cancelled: 取消
  paid --> cancelled: 取消
  shipped --> [*]
  cancelled --> [*]
```

## 迁移规则（与 `mock/plugin.ts` 的 `cancelOrder` 对齐）

| 当前状态 | 事件 | 结果 | 说明 |
|---|---|---|---|
| `pending` | 取消 | `cancelled` | 允许 |
| `paid` | 取消 | `cancelled` | 允许 |
| `shipped` | 取消 | 409 冲突 | 已发货不可取消 |
| `cancelled` | 取消 | 409 冲突 | 幂等拒答，避免重复副作用 |

## 前端侧的可执行证据

| 不变量 | 落地 | 证据 |
|---|---|---|
| 只有 `pending` / `paid` 的行可点「取消」 | `OrdersPage.vue` 的 `isCancellable` + 按钮 `disabled` | [orders.spec.ts](../../tests/e2e/orders.spec.ts) |
| 取消成功后列表真实重取，该单离开待处理列表 | `useCancelOrder(onSucceeded = reload)` | 同上「取消订单后该单真实离开待处理列表」 |
| 无 `order:cancel` 权限时一律不可取消 | `useCan('order:cancel')` | [usePermission.spec.ts](../../tests/unit/usePermission.spec.ts) |

## 边界处的收窄

`cancelled` 等状态来自 URL / 接口，一律经 `isOrderStatus()` 收窄后才使用，
不使用 `as OrderStatus`（见 [order-status.spec.ts](../../tests/unit/order-status.spec.ts)）。
