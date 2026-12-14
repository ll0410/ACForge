import { fileURLToPath, URL } from 'node:url'
import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vite'
import { acforgeMockApi } from './mock/plugin'

export default defineConfig({
  plugins: [vue(), acforgeMockApi()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
      // 内部 UI Kit：唯一允许业务直引的 UI 依赖（见 AGENTS.md）
      '@acforge/ui': fileURLToPath(new URL('./src/shared/ui', import.meta.url)),
    },
  },
  build: {
    target: 'es2022',
    sourcemap: true,
  },
  server: {
    port: 5173,
  },
})
