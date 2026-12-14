import { computed, watch, type ComputedRef, type Ref, type WritableComputedRef } from 'vue'
import { useAsyncData, type AsyncDataResult } from './useAsyncData'
import { useUrlState } from './useUrlState'

export interface TableQuery {
  page: number
  pageSize: number
  sort?: string | undefined
  order?: 'asc' | 'desc' | undefined
  filters?: Record<string, string> | undefined
}

export interface TablePage<T> {
  rows: T[]
  total: number
}

export type TableFilters = Record<string, WritableComputedRef<string | undefined>>

export interface UseTableOptions {
  pageSize?: number | undefined
  defaultSort?: string | undefined
  defaultOrder?: 'asc' | 'desc' | undefined
  /** 由调用方用 useUrlState 创建的筛选状态，统一进 URL */
  filters?: TableFilters | undefined
}

export interface UseTableResult<T> {
  rows: ComputedRef<T[]>
  total: ComputedRef<number>
  page: Ref<number>
  sort: WritableComputedRef<string | undefined>
  order: WritableComputedRef<'asc' | 'desc' | undefined>
  loading: Ref<boolean>
  error: AsyncDataResult<TablePage<T>, [TableQuery]>['error']
  reload: () => Promise<TablePage<T> | undefined>
}

/**
 * 分页 / 排序 / 筛选的一致性由 API 保证：调用方不再手写 query 拼装与重取逻辑，
 * 且分页与筛选天然进 URL（可刷新、可分享）。
 */
export function useTable<T>(
  fetcher: (signal: AbortSignal, query: TableQuery) => Promise<TablePage<T>>,
  options: UseTableOptions = {},
): UseTableResult<T> {
  const page = useUrlState<number>('page', 1)
  const sort = useUrlState<string | undefined>('sort', options.defaultSort)
  const order = useUrlState<'asc' | 'desc' | undefined>('order', options.defaultOrder)
  const filters = options.filters ?? {}

  const query = computed<TableQuery>(() => {
    const active: Record<string, string> = {}
    for (const [key, state] of Object.entries(filters)) {
      const value = state.value
      if (value !== undefined && value !== '') {
        active[key] = value
      }
    }
    return {
      page: page.value,
      pageSize: options.pageSize ?? 20,
      sort: sort.value,
      order: order.value,
      filters: Object.keys(active).length > 0 ? active : undefined,
    }
  })

  const { data, error, loading, execute } = useAsyncData<TablePage<T>, [TableQuery]>((signal, current) =>
    fetcher(signal, current),
  )

  watch(
    query,
    (current) => {
      void execute(current)
    },
    { immediate: true },
  )

  return {
    rows: computed(() => data.value?.rows ?? []),
    total: computed(() => data.value?.total ?? 0),
    page,
    sort,
    order,
    loading,
    error,
    reload: () => execute(query.value),
  }
}
