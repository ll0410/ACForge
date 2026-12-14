/// <reference types="vite/client" />

/**
 * 供非 Volar 的 TypeScript 程序（如 typescript-eslint 的类型感知检查）回退解析 .vue。
 * Volar（vue-tsc）能直接解析真实 SFC，优先级更高，因此不会损失 props 精度。
 */
declare module '*.vue' {
  import type { DefineComponent } from 'vue'

  const component: DefineComponent<Record<string, unknown>, Record<string, unknown>, unknown>
  export default component
}
