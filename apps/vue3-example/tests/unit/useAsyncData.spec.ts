import { describe, expect, it, vi } from 'vitest'
import { useAsyncData } from '@acforge/ui'
import { withSetup } from './helpers/withSetup'

/**
 * L3 验证：这些断言锁死的是「竞态 / 卸载后 setState」这类最难靠肉眼发现的缺陷。
 * 它们的存在，正是为了让 agent（和人）不必再靠记忆去避免这些坑。
 */
describe('useAsyncData', () => {
  it('后发请求获胜：过期请求的结果被丢弃', async () => {
    const pending = new Map<string, (value: string) => void>()
    const { result } = withSetup(() =>
      useAsyncData<string, [string]>(
        (_signal, tag) =>
          new Promise<string>((resolve) => {
            pending.set(tag, resolve)
          }),
      ),
    )

    const first = result.execute('first')
    const second = result.execute('second')

    // 先发的请求后返回（典型的慢网络竞态）
    pending.get('second')?.('B')
    pending.get('first')?.('A')
    await Promise.all([first, second])

    expect(result.data.value).toBe('B')
    expect(result.loading.value).toBe(false)
  })

  it('新的 execute 会中止上一次请求', () => {
    const signals: AbortSignal[] = []
    const { result } = withSetup(() =>
      useAsyncData<string>((signal) => {
        signals.push(signal)
        return new Promise<string>(() => {
          /* 永不 settle，模拟挂起请求 */
        })
      }),
    )

    void result.execute()
    void result.execute()

    expect(signals).toHaveLength(2)
    expect(signals[0]?.aborted).toBe(true)
    expect(signals[1]?.aborted).toBe(false)
  })

  it('作用域销毁时自动 abort，组件卸载后不再写入状态', () => {
    const signals: AbortSignal[] = []
    const { result, app } = withSetup(() =>
      useAsyncData<string>((signal) => {
        signals.push(signal)
        return new Promise<string>(() => {
          /* 永不 settle */
        })
      }),
    )

    void result.execute()
    expect(signals.at(-1)?.aborted).toBe(false)

    app.unmount()

    expect(signals.at(-1)?.aborted).toBe(true)
    expect(result.loading.value).toBe(false)
  })

  it('失败时写入 error 并触发 onError', async () => {
    const onError = vi.fn()
    const { result } = withSetup(() =>
      useAsyncData<string>(() => Promise.reject(new Error('boom')), { onError }),
    )

    await result.execute()

    expect(result.error.value?.message).toBe('boom')
    expect(onError).toHaveBeenCalledTimes(1)
    expect(onError.mock.calls[0]?.[0]).toBeInstanceOf(Error)
    expect(result.loading.value).toBe(false)
  })

  it('取消后的失败不写入 error', async () => {
    const { result } = withSetup(() =>
      useAsyncData<string>((signal) => {
        return new Promise<string>((_resolve, reject) => {
          signal.addEventListener('abort', () => {
            reject(new Error('aborted'))
          })
        })
      }),
    )

    const pending = result.execute()
    result.cancel()
    await pending

    expect(result.error.value).toBeUndefined()
  })
})
