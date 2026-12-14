import { watch, type WatchSource } from 'vue'
import { useAsyncData, type AsyncDataResult } from './useAsyncData'

export interface UseRequestOptions<T> {
  /** 默认 true：setup 时自动拉取一次 */
  immediate?: boolean | undefined
  initialData?: T | undefined
  /** 变化时自动重新请求（内部封装 watch，业务代码无需手写） */
  watchSource?: WatchSource<unknown> | WatchSource<unknown>[] | undefined
}

export type UseRequestResult<T> = Omit<AsyncDataResult<T, []>, 'execute' | 'refresh'> & {
  refetch: () => Promise<T | undefined>
}

/** `useAsyncData` 的「声明式拉取」版本：自动执行 + 依赖驱动重取。 */
export function useRequest<T>(
  fetcher: (signal: AbortSignal) => Promise<T>,
  options: UseRequestOptions<T> = {},
): UseRequestResult<T> {
  const { data, error, loading, execute, cancel } = useAsyncData<T>((signal) => fetcher(signal), {
    initialData: options.initialData,
  })

  if (options.immediate !== false) {
    void execute()
  }

  const source = options.watchSource
  if (source !== undefined) {
    const sources: WatchSource<unknown>[] = Array.isArray(source) ? source : [source]
    watch(sources, () => {
      void execute()
    }, { deep: true })
  }

  return { data, error, loading, cancel, refetch: () => execute() }
}
