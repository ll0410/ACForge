import { flushPromises } from '@vue/test-utils'
import { createMemoryHistory, createRouter, type Router } from 'vue-router'
import { describe, expect, it, vi } from 'vitest'
import { useTable, useUrlState, type TableQuery } from '@acforge/ui'
import { withSetup } from './helpers/withSetup'

function createTestRouter(): Router {
  return createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/', component: { template: '<div />' } },
      { path: '/orders', component: { template: '<div />' } },
    ],
  })
}

async function prepare(initialPath: string, withStatusFilter: boolean) {
  const router = createTestRouter()
  await router.push(initialPath)
  await router.isReady()

  const fetcher = vi.fn(
    (_signal: AbortSignal, _query: TableQuery): Promise<{ rows: string[]; total: number }> =>
      Promise.resolve({ rows: [], total: 0 }),
  )

  const { result } = withSetup(() => {
    const status = useUrlState<string | undefined>('status', undefined)
    const table = useTable(fetcher, {
      pageSize: 20,
      filters: withStatusFilter ? { status } : undefined,
    })
    return { status, table }
  }, [router])

  await flushPromises()
  return { result, fetcher, router }
}

describe('useTable', () => {
  it('挂载时立即按默认查询取数', async () => {
    const { fetcher } = await prepare('/orders', false)

    expect(fetcher).toHaveBeenCalledTimes(1)
    expect(fetcher.mock.calls[0]?.[1]).toMatchObject({ page: 1, pageSize: 20 })
  })

  it('分页写入 URL 并驱动重取（URL 即状态，可刷新可分享）', async () => {
    const { result, fetcher, router } = await prepare('/orders', false)

    result.table.page.value = 2
    await flushPromises()

    expect(router.currentRoute.value.query.page).toBe('2')
    expect(fetcher).toHaveBeenCalledTimes(2)
    expect(fetcher.mock.calls[1]?.[1]).toMatchObject({ page: 2, pageSize: 20 })
  })

  it('URL 里的既有查询参数会被消费为初始状态', async () => {
    const { fetcher, router } = await prepare('/orders?page=3&sort=amount&order=asc', false)

    expect(router.currentRoute.value.query.page).toBe('3')
    expect(fetcher.mock.calls[0]?.[1]).toMatchObject({
      page: 3,
      sort: 'amount',
      order: 'asc',
    })
  })

  it('筛选变化写入 URL，并作为 filters 进入查询条件', async () => {
    const { result, fetcher, router } = await prepare('/orders', true)

    result.status.value = 'paid'
    await flushPromises()

    expect(router.currentRoute.value.query.status).toBe('paid')
    expect(fetcher).toHaveBeenCalledTimes(2)
    expect(fetcher.mock.calls[1]?.[1]?.filters).toEqual({ status: 'paid' })
  })

  it('清空筛选时不把空串写回 URL', async () => {
    const { result, fetcher, router } = await prepare('/orders?status=paid', true)

    result.status.value = undefined
    await flushPromises()

    expect(router.currentRoute.value.query.status).toBeUndefined()
    expect(fetcher.mock.calls.at(-1)?.[1]?.filters).toBeUndefined()
  })

  it('同一 tick 内的多次写入会合并成一次导航，后写不覆盖先写', async () => {
    const { result, router } = await prepare('/orders', false)

    // 一次交互改多个状态（如点表头排序同时写 sort / order）时，两次写入都必须落到 URL 上
    result.table.sort.value = 'amount'
    result.table.order.value = 'asc'
    await flushPromises()

    expect(router.currentRoute.value.query).toMatchObject({ sort: 'amount', order: 'asc' })
  })
})
