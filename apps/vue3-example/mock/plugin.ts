import type { IncomingMessage, ServerResponse } from 'node:http'
import type { Plugin } from 'vite'
import { createSeedOrders } from './seed'
import type { MockOrder, MockUser } from './types'

const DEMO_USER: MockUser = {
  id: 'u-1',
  name: 'Ada',
  permissions: ['order:read', 'order:cancel'],
}

/**
 * 本地 mock API：挂在 Vite dev / preview server 上。
 * 让 agent 与人都能「一键起、不依赖后端」地跑起来（见落地方案 §4.2）。
 */
export function acforgeMockApi(): Plugin {
  const orders = createSeedOrders()
  const session = { signedIn: false }

  function json(res: ServerResponse, status: number, payload: unknown): void {
    res.statusCode = status
    res.setHeader('Content-Type', 'application/json; charset=utf-8')
    res.end(JSON.stringify(payload))
  }

  function noContent(res: ServerResponse): void {
    res.statusCode = 204
    res.end()
  }

  function listOrders(res: ServerResponse, url: URL): void {
    const page = Math.max(1, Number(url.searchParams.get('page') ?? '1') || 1)
    const pageSize = Math.max(1, Number(url.searchParams.get('pageSize') ?? '20') || 20)
    const status = url.searchParams.get('status')
    const sort = url.searchParams.get('sort') ?? 'createdAt'
    const direction = url.searchParams.get('order') === 'asc' ? 1 : -1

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
    json(res, 200, { rows: rows.slice(start, start + pageSize), total: rows.length })
  }

  function cancelOrder(res: ServerResponse, id: string): void {
    const target: MockOrder | undefined = orders.find((order) => order.id === id)
    if (target === undefined) {
      json(res, 404, { message: '订单不存在' })
      return
    }
    if (target.status !== 'pending' && target.status !== 'paid') {
      json(res, 409, { message: '当前状态不可取消' })
      return
    }
    target.status = 'cancelled'
    json(res, 200, target)
  }

  function handle(req: IncomingMessage, res: ServerResponse, next: () => void): void {
    const url = new URL(req.url ?? '/', 'http://localhost')
    const { pathname } = url
    const method = req.method ?? 'GET'

    // 只接管 /api：其余路径交还 Vite（否则会吞掉 HTML 回退，页面直接 404）
    if (!pathname.startsWith('/api/')) {
      next()
      return
    }

    if (pathname === '/api/me') {
      if (!session.signedIn) {
        json(res, 401, { message: '未登录' })
        return
      }
      json(res, 200, DEMO_USER)
      return
    }

    if (pathname === '/api/auth/login' && method === 'POST') {
      session.signedIn = true
      json(res, 200, DEMO_USER)
      return
    }

    if (pathname === '/api/auth/logout' && method === 'POST') {
      session.signedIn = false
      noContent(res)
      return
    }

    if (pathname === '/api/orders' && method === 'GET') {
      listOrders(res, url)
      return
    }

    const cancelMatch = /^\/api\/orders\/([^/]+)\/cancel$/.exec(pathname)
    if (cancelMatch !== null && method === 'POST') {
      cancelOrder(res, decodeURIComponent(cancelMatch[1] ?? ''))
      return
    }

    json(res, 404, { message: `未实现的接口：${method} ${pathname}` })
  }

  return {
    name: 'acforge-mock-api',
    configureServer(server) {
      server.middlewares.use(handle)
    },
    configurePreviewServer(server) {
      server.middlewares.use(handle)
    },
  }
}
