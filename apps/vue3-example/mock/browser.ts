import { createMockApi } from './handlers'

const API_PREFIX = '/api/'

/**
 * 静态托管（如 GitHub Pages）下没有 Node 服务，只能把 mock 搬到浏览器里：
 * 拦截指向 /api 的 fetch，交给与 dev server 相同的处理器。
 * 仅当构建时显式开启 `VITE_DEMO_MOCK=1` 才会被安装。
 */
export function installDemoMock(): void {
  const api = createMockApi()
  const nativeFetch = globalThis.fetch.bind(globalThis)

  globalThis.fetch = async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
    const rawUrl =
      typeof input === 'string' ? input : input instanceof URL ? input.href : input.url
    const url = new URL(rawUrl, location.href)
    if (!url.pathname.includes(API_PREFIX)) {
      return nativeFetch(input, init)
    }

    if (init?.signal?.aborted === true) {
      throw new DOMException('请求已取消', 'AbortError')
    }

    const { status, body } = api.handle(init?.method ?? 'GET', url.pathname, url.searchParams)
    const payload = status === 204 ? null : JSON.stringify(body)
    return new Response(payload, {
      status,
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
    })
  }
}
