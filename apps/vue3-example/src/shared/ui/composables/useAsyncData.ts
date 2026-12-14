import {
  getCurrentScope,
  onScopeDispose,
  ref,
  shallowRef,
  type Ref,
  type ShallowRef,
} from 'vue'

export interface AsyncDataOptions<T> {
  initialData?: T | undefined
  onError?: ((error: Error) => void) | undefined
}

export interface AsyncDataResult<T, P extends unknown[]> {
  data: ShallowRef<T | undefined>
  error: ShallowRef<Error | undefined>
  loading: Ref<boolean>
  execute: (...args: P) => Promise<T | undefined>
  refresh: () => Promise<T | undefined>
  cancel: () => void
}

/**
 * 消除「手搓 loading/error 三态」「watch+fetch 竞态」「组件卸载后 setState」这三整类错误。
 *
 * - 每次 `execute` 都会中止上一次请求（AbortController），并丢弃过期结果（requestId）。
 * - 作用域销毁时自动 abort，调用方无需写清理逻辑。
 */
export function useAsyncData<T, P extends unknown[] = []>(
  fetcher: (signal: AbortSignal, ...args: P) => Promise<T>,
  options: AsyncDataOptions<T> = {},
): AsyncDataResult<T, P> {
  const data = shallowRef<T | undefined>(options.initialData)
  const error = shallowRef<Error | undefined>(undefined)
  const loading = ref(false)

  let controller: AbortController | undefined
  let requestId = 0

  function cancel(): void {
    controller?.abort()
    controller = undefined
    loading.value = false
  }

  async function execute(...args: P): Promise<T | undefined> {
    cancel()
    requestId += 1
    const currentId = requestId
    const local = new AbortController()
    controller = local
    loading.value = true
    error.value = undefined

    try {
      const result = await fetcher(local.signal, ...args)
      if (currentId !== requestId) {
        return undefined
      }
      data.value = result
      return result
    } catch (cause) {
      if (local.signal.aborted || currentId !== requestId) {
        return undefined
      }
      const failure = cause instanceof Error ? cause : new Error(String(cause))
      error.value = failure
      options.onError?.(failure)
      return undefined
    } finally {
      if (currentId === requestId) {
        loading.value = false
      }
    }
  }

  const refresh = (): Promise<T | undefined> => execute(...([] as unknown as P))

  if (getCurrentScope() !== undefined) {
    onScopeDispose(cancel)
  }

  return { data, error, loading, execute, refresh, cancel }
}
