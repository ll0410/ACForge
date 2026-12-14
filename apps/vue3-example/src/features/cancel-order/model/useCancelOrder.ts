import { ref, type Ref } from 'vue'
import { cancelOrder } from '@/entities/order'

export interface UseCancelOrderResult {
  cancelling: Ref<boolean>
  error: Ref<Error | undefined>
  cancel: (id: string) => Promise<boolean>
}

/** 取消订单：失败可预期、状态可观测、成功后回调由调用方决定（刷新列表）。 */
export function useCancelOrder(onSucceeded?: (id: string) => void): UseCancelOrderResult {
  const cancelling = ref(false)
  const error = ref<Error | undefined>(undefined)

  async function cancel(id: string): Promise<boolean> {
    cancelling.value = true
    error.value = undefined
    const controller = new AbortController()
    try {
      await cancelOrder(controller.signal, id)
      onSucceeded?.(id)
      return true
    } catch (cause) {
      error.value = cause instanceof Error ? cause : new Error(String(cause))
      return false
    } finally {
      cancelling.value = false
    }
  }

  return { cancelling, error, cancel }
}
