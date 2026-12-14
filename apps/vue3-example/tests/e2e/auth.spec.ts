import { expect, test } from '@playwright/test'

test.describe('鉴权与深链', () => {
  test.beforeEach(async ({ request }) => {
    // mock server 的会话在内存里，显式登出保证用例从确定状态开始
    await request.post('/api/auth/logout')
  })

  test('未登录访问受保护路由时重定向到登录页并保留 redirect', async ({ page }) => {
    await page.goto('/orders?status=pending')

    await expect(page).toHaveURL(/\/login\?redirect=/)
    await expect(page.getByTestId('login-button')).toBeVisible()
  })

  test('登录后回到原目标，查询参数完整保留（链接可分享）', async ({ page }) => {
    await page.goto('/orders?status=paid')
    await expect(page).toHaveURL(/\/login/)

    await page.getByTestId('login-button').click()

    await expect(page).toHaveURL(/\/orders\?status=paid/)
    await expect(page.getByTestId('status-filter')).toHaveValue('paid')
    await expect(page.getByTestId('orders-table')).toBeVisible()
  })
})
