export type OrderStatus = 'pending' | 'paid' | 'shipped' | 'cancelled'

export interface Order {
  id: string
  customer: string
  amount: number
  status: OrderStatus
  createdAt: string
}

export interface OrderListQuery {
  page: number
  pageSize: number
  status?: OrderStatus | undefined
  sort?: string | undefined
  order?: 'asc' | 'desc' | undefined
}

export interface OrderListPage {
  rows: Order[]
  total: number
}

export const ORDER_STATUSES: readonly OrderStatus[] = ['pending', 'paid', 'shipped', 'cancelled']

/** 消除 `as OrderStatus` 这类滥用：外部字符串必须在边界处显式收窄。 */
export function isOrderStatus(value: unknown): value is OrderStatus {
  return typeof value === 'string' && (ORDER_STATUSES as readonly string[]).includes(value)
}
