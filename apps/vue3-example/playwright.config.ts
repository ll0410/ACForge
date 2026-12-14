import { defineConfig, devices } from '@playwright/test'

const PORT = 4173
// 显式用 127.0.0.1：避免 localhost 先解析到 ::1 而 Vite 只监听 IPv4 导致健康检查超时
const HOST = '127.0.0.1'
const baseURL = `http://${HOST}:${String(PORT)}`

export default defineConfig({
  testDir: './tests/e2e',
  // 鉴权状态保存在 mock server 内存里，串行执行保证确定性
  fullyParallel: false,
  workers: 1,
  forbidOnly: process.env.CI === 'true',
  retries: process.env.CI === 'true' ? 1 : 0,
  reporter: [['html', { open: 'never' }], ['list']],
  use: {
    baseURL,
    // 证据：失败时保留录像与截图，供 PR「看证据」而非只看 diff
    trace: 'on-first-retry',
    video: 'on-first-retry',
    screenshot: 'only-on-failure',
  },
  projects: [
    {
      name: 'chromium',
      use: {
        ...devices['Desktop Chrome'],
        // 必须用完整 Chromium：headless shell 里 requestAnimationFrame 不触发，
        // 而 Playwright 的 click 稳定性检查依赖 rAF，会导致所有 click 卡到超时。
        channel: 'chromium',
      },
    },
  ],
  webServer: {
    command: `pnpm run dev --host ${HOST} --port ${String(PORT)} --strictPort`,
    url: baseURL,
    reuseExistingServer: process.env.CI !== 'true',
    timeout: 60_000,
  },
})
