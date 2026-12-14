import { describe, expect, it } from 'vitest'
import { ORDER_STATUSES, isOrderStatus } from '@/entities/order'

/**
 * 不变量：外部字符串（URL / 接口 / 用户输入）必须在边界处收窄，
 * 从而让 `as OrderStatus` 这类滥用不再有存在理由（消除优先于拦截）。
 */
describe('isOrderStatus', () => {
  it('接受全部合法状态', () => {
    for (const status of ORDER_STATUSES) {
      expect(isOrderStatus(status)).toBe(true)
    }
  })

  it('拒绝非法值', () => {
    const invalid: unknown[] = ['', 'unknown', 'PENDING', 1, null, undefined, {}, []]

    for (const value of invalid) {
      expect(isOrderStatus(value)).toBe(false)
    }
  })

  it('收窄后可安全按状态分支（TS 编译期即验证）', () => {
    const raw: unknown = 'paid'

    if (isOrderStatus(raw)) {
      const label: string = raw
      expect(label).toBe('paid')
    } else {
      throw new Error('应当收窄成功')
    }
  })
})
