import { computed, type WritableComputedRef } from 'vue'
import { useRoute, useRouter, type LocationQueryRaw, type Router } from 'vue-router'

/**
 * URL 即状态：筛选 / 分页 / 排序的唯一来源。
 * 消除「筛选状态散落在组件里、刷新即丢、无法分享链接」这类问题。
 *
 * 同一个 tick 内的多次写入必须合并成一次导航：否则后一次写入会读到尚未更新的
 * route.query，把前一次写入覆盖掉（例如点表头排序时同时写 sort 与 order）。
 */
const queuedByRouter = new WeakMap<Router, LocationQueryRaw>()
const flushing = new WeakSet<Router>()

function queueWrite(router: Router, key: string, rawValue: string | undefined): void {
  const base = queuedByRouter.get(router) ?? { ...router.currentRoute.value.query }
  const merged: LocationQueryRaw = Object.fromEntries(
    Object.entries(base).filter(([currentKey]) => currentKey !== key),
  )
  if (rawValue !== undefined) {
    merged[key] = rawValue
  }
  queuedByRouter.set(router, merged)

  if (flushing.has(router)) {
    return
  }
  flushing.add(router)
  void Promise.resolve().then(() => {
    flushing.delete(router)
    const next = queuedByRouter.get(router)
    queuedByRouter.delete(router)
    if (next !== undefined) {
      void router.replace({ query: next })
    }
  })
}

export function useUrlState<T extends string | number | undefined>(
  key: string,
  defaultValue: T,
): WritableComputedRef<T> {
  const route = useRoute()
  const router = useRouter()

  return computed<T>({
    get() {
      const raw = route.query[key]
      const value = Array.isArray(raw) ? raw[0] : raw
      if (value === undefined || value === null || value === '') {
        return defaultValue
      }
      return (typeof defaultValue === 'number' ? Number(value) : value) as unknown as T
    },
    set(next) {
      queueWrite(router, key, next === undefined || next === '' || next === defaultValue ? undefined : String(next))
    },
  })
}
