import { http } from '@/shared/api/http'
import type { Order, OrderListPage, OrderListQuery } from '../model/types'

export function fetchOrders(signal: AbortSignal, query: OrderListQuery): Promise<OrderListPage> {
  const params = new URLSearchParams()
  params.set('page', String(query.page))
  params.set('pageSize', String(query.pageSize))
  if (query.status !== undefined) {
    params.set('status', query.status)
  }
  if (query.sort !== undefined) {
    params.set('sort', query.sort)
  }
  if (query.order !== undefined) {
    params.set('order', query.order)
  }
  return http.get<OrderListPage>(`/api/orders?${params.toString()}`, signal)
}

export function cancelOrder(signal: AbortSignal, id: string): Promise<Order> {
  return http.post<Order>(`/api/orders/${encodeURIComponent(id)}/cancel`, undefined, signal)
}
