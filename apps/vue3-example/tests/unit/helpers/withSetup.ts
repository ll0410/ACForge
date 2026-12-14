import { createApp, h, type App, type Plugin } from 'vue'

export interface SetupHandle<T> {
  result: T
  app: App
}

/**
 * 在真实组件作用域内运行组合式函数，使 onMounted/onScopeDispose/watch 等
 * 依赖生命周期的行为与生产一致（这是「组合式 API 单测」的前提）。
 */
export function withSetup<T>(composable: () => T, plugins: Plugin[] = []): SetupHandle<T> {
  let result!: T
  const app = createApp({
    setup() {
      result = composable()
      return () => h('div')
    },
  })
  for (const plugin of plugins) {
    app.use(plugin)
  }
  app.mount(document.createElement('div'))
  return { result, app }
}
