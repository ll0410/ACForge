import { createSeedOrders } from './seed'
import type { MockOrder, MockUser } from './types'

export interface MockResult {
  status: number
  body?: unknown
}

export interface MockApi {
  handle: (method: string, pathname: string, search: URLSearchParams) => MockResult
}

const DEMO_USER: MockUser = {
  id: 'u-1',
  name: 'Ada',
  permissions: ['order:read', 'order:cancel'],
}

function listOrders(orders: MockOrder[], search: URLSearchParams): MockResult {
  const page = Math.max(1, Number(search.get('page') ?? '1') || 1)
  const pageSize = Math.max(1, Number(search.get('pageSize') ?? '20') || 20)
  const status = search.get('status')
  const sort = search.get('sort') ?? 'createdAt'
  const direction = search.get('order') === 'asc' ? 1 : -1

  let rows = [...orders]
  if (status !== null && status !== '') {
    rows = rows.filter((order) => order.status === status)
  }
  rows.sort((a, b) => {
    const left = sort === 'amount' ? a.amount : sort === 'customer' ? a.customer : a.createdAt
    const right = sort === 'amount' ? b.amount : sort === 'customer' ? b.customer : b.createdAt
    if (typeof left === 'number' && typeof right === 'number') {
      return (left - right) * direction
    }
    return String(left).localeCompare(String(right)) * direction
  })

  const start = (page - 1) * pageSize
  return { status: 200, body: { rows: rows.slice(start, start + pageSize), total: rows.length } }
}

function cancelOrder(orders: MockOrder[], id: string): MockResult {
  const target: MockOrder | undefined = orders.find((order) => order.id === id)
  if (target === undefined) {
    return { status: 404, body: { message: '订单不存在' } }
  }
  if (target.status !== 'pending' && target.status !== 'paid') {
    return { status: 409, body: { message: '当前状态不可取消' } }
  }
  target.status = 'cancelled'
  return { status: 200, body: target }
}

/**
 * 与运行时无关的 mock 处理器：同一份逻辑既挂在 Vite dev/preview server 上，
 * 也在纯静态托管（GitHub Pages）里由浏览器端 fetch 拦截复用。
 */
export function createMockApi(seed: MockOrder[] = createSeedOrders()): MockApi {
  const orders = seed
  const session = { signedIn: false }

  return {
    handle(method, pathname, search) {
      if (pathname === '/api/me') {
        if (!session.signedIn) {
          return { status: 401, body: { message: '未登录' } }
        }
        return { status: 200, body: DEMO_USER }
      }

      if (pathname === '/api/auth/login' && method === 'POST') {
        session.signedIn = true
        return { status: 200, body: DEMO_USER }
      }

      if (pathname === '/api/auth/logout' && method === 'POST') {
        session.signedIn = false
        return { status: 204 }
      }

      if (pathname === '/api/orders' && method === 'GET') {
        return listOrders(orders, search)
      }

      const cancelMatch = /^\/api\/orders\/([^/]+)\/cancel$/.exec(pathname)
      if (cancelMatch !== null && method === 'POST') {
        return cancelOrder(orders, decodeURIComponent(cancelMatch[1] ?? ''))
      }

      return { status: 404, body: { message: `未实现的接口：${method} ${pathname}` } }
    },
  }
}
