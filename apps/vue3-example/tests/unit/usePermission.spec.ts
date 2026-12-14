import { createApp, h, ref, type App, type ComputedRef, type InjectionKey } from 'vue'
import { describe, expect, it } from 'vitest'
import { PERMISSION_KEY, useCan, type PermissionChecker } from '@acforge/ui'

/**
 * 注意：根组件 inject 不到自己 setup 里 provide 的值（Vue 里根实例读的是 appContext.provides），
 * 所以测试用 app.provide 注入——这与生产里 App.vue provide、子页面 inject 的语义一致。
 */
function mountWithChecker(checker: PermissionChecker | null): { can: ComputedRef<boolean>; app: App } {
  let can!: ComputedRef<boolean>
  const app = createApp({
    setup() {
      can = useCan('order:cancel')
      return () => h('div')
    },
  })
  if (checker !== null) {
    app.provide(PERMISSION_KEY, checker)
  }
  app.mount(document.createElement('div'))
  return { can, app }
}

describe('usePermission', () => {
  it('缺少 provide 时快速失败，而不是静默放行', () => {
    const errors: unknown[] = []
    const app = createApp({
      setup() {
        useCan('order:cancel')
        return () => h('div')
      },
    })
    // 用 errorHandler 捕获，避免 Vue 在 dev 下把错误重新抛出而污染后续测试的实例状态
    app.config.errorHandler = (error) => {
      errors.push(error)
    }
    app.mount(document.createElement('div'))

    expect(errors).toHaveLength(1)
    expect((errors[0] as Error).message).toMatch(/PERMISSION_KEY/)
  })

  it('注入 key 是唯一来源，避免多处 Symbol 漂移', () => {
    const key: InjectionKey<PermissionChecker> = PERMISSION_KEY
    expect(key.toString()).toContain('acforge:permission')
  })

  it('useCan 跟随权限源变化', () => {
    const granted = ref(false)
    const checker: PermissionChecker = {
      has: () => granted.value,
      hasAny: (permissions) => permissions.some(() => granted.value),
    }

    const { can, app } = mountWithChecker(checker)
    expect(can.value).toBe(false)

    granted.value = true
    expect(can.value).toBe(true)

    app.unmount()
  })
})
