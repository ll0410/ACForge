import { expect, test } from '@playwright/test'

/**
 * 这些用例是 PR 里要附的「证据」：不是"我觉得能跑"，而是可回放的确定性断言。
 * 种子数据固定为 137 条订单（状态按 pending/paid/shipped/cancelled 轮转），
 * 因此分页、条数、排序都可精确断言。
 */
test.describe('订单列表', () => {
  test.beforeEach(async ({ page, request }) => {
    await request.post('/api/auth/login')
    await page.goto('/orders')
    await expect(page.getByTestId('orders-table')).toBeVisible()
  })

  test('默认按创建时间倒序展示第一页 20 条', async ({ page }) => {
    await expect(page.getByTestId('order-row')).toHaveCount(20)
    await expect(page.getByTestId('pager')).toContainText('第 1 / 7 页')
    await expect(page.getByTestId('pager')).toContainText('共 137 条')
  })

  test('状态筛选写入 URL，且只返回该状态', async ({ page }) => {
    await page.getByTestId('status-filter').selectOption('pending')

    await expect(page).toHaveURL(/status=pending/)

    // URL 更新与数据到达是两个时刻：轮询等待筛选结果落地，避免读到加载中的空表
    await expect
      .poll(async () => {
        const statuses = await page.getByTestId('order-status').allTextContents()
        return statuses.length > 0 && statuses.every((status) => status.trim() === 'pending')
      })
      .toBe(true)
  })

  test('按金额排序写入 URL，且金额严格递减', async ({ page }) => {
    await page.getByTestId('sort-amount').click()

    // 只写非默认状态：order=desc 是默认值，不进 URL；链接 /orders?sort=amount 同样可复现该视图
    await expect(page).toHaveURL(/sort=amount/)
    await expect(page).not.toHaveURL(/order=asc/)

    // 先等重取完成（行数回到 20）再取样，否则会读到排序请求返回前的空表
    await expect(page.getByTestId('order-row')).toHaveCount(20)
    const amounts = (await page.getByTestId('order-amount').allTextContents()).map((text) =>
      Number(text.trim()),
    )

    const descending = [...amounts].sort((left, right) => right - left)
    expect(amounts).toEqual(descending)
  })

  test('翻页写入 URL 且内容随之更新', async ({ page }) => {
    const firstIdBefore = await page.getByTestId('order-row').first().getAttribute('data-order-id')

    await page.getByRole('button', { name: '下一页' }).click()

    await expect(page).toHaveURL(/page=2/)
    await expect(page.getByTestId('pager')).toContainText('第 2 / 7 页')

    const firstIdAfter = await page.getByTestId('order-row').first().getAttribute('data-order-id')
    expect(firstIdAfter).not.toBe(firstIdBefore)
  })

  test('取消订单后该单真实离开待处理列表（状态变更 + 重取）', async ({ page }) => {
    await page.getByTestId('status-filter').selectOption('pending')
    await expect(page).toHaveURL(/status=pending/)

    const orderId = await page.getByTestId('order-row').first().getAttribute('data-order-id')
    expect(orderId).not.toBeNull()

    await page.getByTestId(`cancel-${String(orderId)}`).click()

    await expect(page.locator(`[data-order-id="${String(orderId)}"]`)).toHaveCount(0)
  })

  test('带查询参数的链接可直接复现同一视图', async ({ page }) => {
    await page.goto('/orders?status=paid&page=2')

    await expect(page.getByTestId('status-filter')).toHaveValue('paid')
    await expect(page.getByTestId('pager')).toContainText('第 2 / 2 页')

    const statuses = await page.getByTestId('order-status').allTextContents()
    expect(statuses.length).toBeGreaterThan(0)
    expect(statuses.every((status) => status.trim() === 'paid')).toBe(true)
  })
})
