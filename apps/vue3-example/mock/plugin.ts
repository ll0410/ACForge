import type { IncomingMessage, ServerResponse } from 'node:http'
import type { Plugin } from 'vite'
import { createMockApi } from './handlers'

/**
 * 本地 mock API：挂在 Vite dev / preview server 上。
 * 让 agent 与人都能「一键起、不依赖后端」地跑起来（见落地方案 §4.2）。
 * 纯静态托管场景由 `mock/browser.ts` 复用同一套处理器。
 */
export function acforgeMockApi(): Plugin {
  const api = createMockApi()

  function json(res: ServerResponse, status: number, payload: unknown): void {
    res.statusCode = status
    res.setHeader('Content-Type', 'application/json; charset=utf-8')
    res.end(JSON.stringify(payload))
  }

  function handle(req: IncomingMessage, res: ServerResponse, next: () => void): void {
    const url = new URL(req.url ?? '/', 'http://localhost')

    // 只接管 /api：其余路径交还 Vite（否则会吞掉 HTML 回退，页面直接 404）
    if (!url.pathname.startsWith('/api/')) {
      next()
      return
    }

    const { status, body } = api.handle(req.method ?? 'GET', url.pathname, url.searchParams)
    if (status === 204) {
      res.statusCode = status
      res.end()
      return
    }
    json(res, status, body)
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
