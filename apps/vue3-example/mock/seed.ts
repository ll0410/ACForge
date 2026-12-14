import type { MockOrder, MockOrderStatus } from './types'

const CUSTOMERS: readonly string[] = ['云栖', '星野', 'Lumen', 'Aster', 'Remote']
const STATUSES: readonly MockOrderStatus[] = ['pending', 'paid', 'shipped', 'cancelled']

/** 确定性种子数据：同样的输入永远产出同样的订单，便于 E2E 断言。 */
export function createSeedOrders(count = 137): MockOrder[] {
  const base = Date.UTC(2026, 0, 1)
  const orders: MockOrder[] = []
  for (let i = 0; i < count; i += 1) {
    orders.push({
      id: `ORD-${String(1000 + i)}`,
      customer: CUSTOMERS[i % CUSTOMERS.length] ?? 'unknown',
      amount: Math.round(((i * 137) % 900 + 100) * 100) / 100,
      status: STATUSES[i % STATUSES.length] ?? 'pending',
      createdAt: new Date(base + i * 3_600_000).toISOString(),
    })
  }
  return orders
}
