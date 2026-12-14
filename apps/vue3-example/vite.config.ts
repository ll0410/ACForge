import { fileURLToPath, URL } from 'node:url'
import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vite'
import { acforgeMockApi } from './mock/plugin'

export default defineConfig({
  // 部署到 GitHub Pages 项目站点时位于子路径（如 /ACForge/app/），由构建时间环境变量注入
  base: process.env.VITE_BASE_PATH ?? '/',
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
