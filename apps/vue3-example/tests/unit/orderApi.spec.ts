import { afterEach, describe, expect, it, vi } from 'vitest'
import { cancelOrder, fetchOrders } from '@/entities/order'

function mockJson(payload: unknown): ReturnType<typeof vi.fn> {
  const fetchMock = vi.fn(
    async () =>
      new Response(JSON.stringify(payload), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
  )
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}

function lastUrl(fetchMock: ReturnType<typeof vi.fn>): string {
  return String(fetchMock.mock.calls.at(-1)?.[0])
}

afterEach(() => {
  vi.unstubAllGlobals()
})

/**
 * 契约测试：把「前端发出的请求形状」固定下来。
 * 一旦后端契约漂移，这里会先红，而不是等到线上。
 */
describe('orderApi 契约', () => {
  it('列表查询把分页/排序/筛选编码进查询串', async () => {
    const fetchMock = mockJson({ rows: [], total: 0 })

    await fetchOrders(new AbortController().signal, {
      page: 2,
      pageSize: 20,
      status: 'paid',
      sort: 'amount',
      order: 'desc',
    })

    const url = lastUrl(fetchMock)
    expect(url).toContain('/api/orders?')
    expect(url).toContain('page=2')
    expect(url).toContain('pageSize=20')
    expect(url).toContain('status=paid')
    expect(url).toContain('sort=amount')
    expect(url).toContain('order=desc')
  })

  it('可选参数缺省时不写入查询串', async () => {
    const fetchMock = mockJson({ rows: [], total: 0 })

    await fetchOrders(new AbortController().signal, { page: 1, pageSize: 20 })

    const url = lastUrl(fetchMock)
    expect(url).not.toContain('status=')
    expect(url).not.toContain('sort=')
    expect(url).not.toContain('order=')
  })

  it('取消订单对 id 做 URL 编码，避免路径注入', async () => {
    const fetchMock = mockJson({ id: 'x', status: 'cancelled' })

    await cancelOrder(new AbortController().signal, 'ORD/1000?x')

    expect(lastUrl(fetchMock)).toBe('/api/orders/ORD%2F1000%3Fx/cancel')
  })

  it('请求总是携带 Content-Type 与 AbortSignal', async () => {
    const fetchMock = mockJson({ rows: [], total: 0 })
    const controller = new AbortController()

    await fetchOrders(controller.signal, { page: 1, pageSize: 20 })

    const init = fetchMock.mock.calls.at(-1)?.[1]
    expect(init?.signal).toBe(controller.signal)
    expect(init?.headers).toMatchObject({ 'Content-Type': 'application/json' })
  })
})
