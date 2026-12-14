#!/usr/bin/env node
import { mkdirSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { chromium } from '@playwright/test'

/**
 * 发布冒烟例程（落地方案 §6.3）：像真实用户一样走关键旅程 + 随机探索，
 * 用不变量断言代替「我觉得能跑」，并归档证据包（截图 + report.json）。
 *
 * 用法（需先起服务，见 pnpm run dev）：
 *   node scripts/release-smoke.mjs --base-url http://127.0.0.1:4173
 *   node scripts/release-smoke.mjs --seed 42 --out artifacts/smoke
 *
 * 退出码：0 = 全部旅程通过；1 = 有失败（CI 里据此自动开修复 issue 并归档证据）。
 */

const args = process.argv.slice(2)
function valueOf(name, fallback) {
  const index = args.indexOf(name)
  return index === -1 ? fallback : args[index + 1]
}

const BASE_URL = valueOf('--base-url', process.env.SMOKE_BASE_URL ?? 'http://127.0.0.1:4173')
const SEED = Number(valueOf('--seed', '20261116'))
const OUT_DIR = resolve(valueOf('--out', 'artifacts/smoke'), new Date().toISOString().replace(/[:.]/g, '-'))
const PAGE_SIZE = 20
const STATUSES = ['pending', 'paid', 'shipped', 'cancelled']

/** 确定性伪随机：同一次发版冒烟可复现（行李里不要有「随机到就查不出来」的 bug）。 */
function createRandom(seed) {
  let state = seed >>> 0
  return () => {
    state = (state + 0x6d2b79f5) >>> 0
    let t = state
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const failures = []
function check(condition, message) {
  if (!condition) {
    throw new Error(message)
  }
}

mkdirSync(OUT_DIR, { recursive: true })

const browser = await chromium.launch({ channel: 'chromium' })
const context = await browser.newContext()
const page = await context.newPage()

const consoleErrors = []
const serverErrors = []

// 「未登录深链」旅程会故意触发一次 401，浏览器把它记成控制台错误。
// 这是预期噪声，不参与健康判定；其余控制台错误（尤其 JS 异常）一律算故障。
const EXPECTED_CONSOLE_NOISE = [
  /Failed to load resource: the server responded with a status of 40[13]/,
]
function recordConsoleError(text) {
  if (!EXPECTED_CONSOLE_NOISE.some((pattern) => pattern.test(text))) {
    consoleErrors.push(text)
  }
}

page.on('console', (message) => {
  if (message.type() === 'error') {
    recordConsoleError(message.text())
  }
})
page.on('pageerror', (error) => {
  recordConsoleError(`pageerror: ${error.message}`)
})
page.on('response', (response) => {
  // 401 是未登录旅程的预期结果，只把 5xx 视为故障
  if (response.status() >= 500) {
    serverErrors.push(`${String(response.status())} ${response.url()}`)
  }
})

async function rowData() {
  return page.$$eval('[data-testid="order-row"]', (rows) =>
    rows.map((row) => ({
      id: row.getAttribute('data-order-id') ?? '',
      amount: Number(row.querySelector('[data-testid="order-amount"]')?.textContent?.trim() ?? 'NaN'),
      status: row.querySelector('[data-testid="order-status"]')?.textContent?.trim() ?? '',
    })),
  )
}

async function openOrders(path = '/orders') {
  await page.goto(`${BASE_URL}${path}`)
  await page.getByTestId('orders-table').waitFor({ timeout: 15_000 })
  await waitForRows()
}

/**
 * 「表容器可见」不等于「数据已到达」：重取期间 tbody 是空的。
 * 取样前必须等第一行落地，否则断言会读到加载中的空表（曾导致冒烟误报）。
 */
async function waitForRows() {
  await page.getByTestId('order-row').first().waitFor({ state: 'visible', timeout: 15_000 })
}

const journeys = [
  {
    name: '未登录深链重定向到登录页并保留 redirect',
    async run() {
      await context.request.post(`${BASE_URL}/api/auth/logout`)
      await page.goto(`${BASE_URL}/orders?status=pending`)
      await page.waitForURL(/\/login\?redirect=/)
      await page.getByTestId('login-button').waitFor()
    },
  },
  {
    name: '登录后回到原目标，查询参数完整保留',
    async run() {
      await page.getByTestId('login-button').click()
      await page.waitForURL(/\/orders\?status=pending/)
      await page.getByTestId('orders-table').waitFor()
      check(
        (await page.getByTestId('orders-table').textContent()) !== null,
        '订单表格未渲染',
      )
    },
  },
  {
    name: '默认视图不变量：每页不超过 pageSize 行',
    async run() {
      await openOrders()
      const rows = await rowData()
      check(rows.length > 0 && rows.length <= PAGE_SIZE, `首页行数异常：${String(rows.length)}`)
      const pager = (await page.getByTestId('pager').textContent()) ?? ''
      check(/第 1 \/ \d+ 页/.test(pager), `分页文案异常：${pager}`)
    },
  },
  {
    name: '随机探索：筛选 × 翻页后视图与 URL 一致（不变量）',
    async run() {
      const random = createRandom(SEED)
      for (let round = 0; round < 6; round += 1) {
        const status = STATUSES[Math.floor(random() * STATUSES.length)] ?? 'pending'
        const pageNumber = 1 + Math.floor(random() * 2)
        const path = `/orders?status=${status}&page=${String(pageNumber)}`
        await openOrders(path)

        const rows = await rowData()
        check(rows.length <= PAGE_SIZE, `${path}：单页行数超过 ${String(PAGE_SIZE)}`)
        check(
          rows.every((row) => row.status === status),
          `${path}：返回了非 ${status} 的订单（筛选未生效）`,
        )
        check(page.url().includes(`status=${status}`), `${path}：URL 未保留筛选状态（链接不可分享）`)
      }
    },
  },
  {
    name: '按金额排序后金额单调递减',
    async run() {
      await openOrders()
      await page.getByTestId('sort-amount').click()
      await page.waitForURL(/sort=amount/)
      await waitForRows()
      const amounts = (await rowData()).map((row) => row.amount)
      check(amounts.length > 0, '排序后没有数据行')
      check(
        amounts.every((amount, index) => index === 0 || (amounts[index - 1] ?? 0) >= amount),
        `金额未按递减排列：${amounts.slice(0, 5).join(', ')}…`,
      )
    },
  },
  {
    name: '取消待处理订单后该单离开列表',
    async run() {
      await openOrders('/orders?status=pending')
      const first = (await rowData())[0]
      check(first !== undefined, '待处理列表为空，无法验证取消流程')

      await page.getByTestId(`cancel-${first.id}`).click()
      // 回调在浏览器上下文执行，用 globalThis.document 拿 DOM（脚本本身是 Node 环境）
      await page.waitForFunction(
        (id) => globalThis.document.querySelector(`[data-order-id="${id}"]`) === null,
        first.id,
        { timeout: 15_000 },
      )
    },
  },
]

for (const [index, journey] of journeys.entries()) {
  const started = Date.now()
  try {
    await journey.run()
    const shot = `${String(index + 1).padStart(2, '0')}-pass.png`
    await page.screenshot({ path: resolve(OUT_DIR, shot), fullPage: true })
    console.log(`✔ ${journey.name}（${String(Date.now() - started)}ms）`)
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)
    const shot = `${String(index + 1).padStart(2, '0')}-fail.png`
    await page.screenshot({ path: resolve(OUT_DIR, shot), fullPage: true }).catch(() => undefined)
    failures.push({ journey: journey.name, message, screenshot: shot, url: page.url() })
    console.error(`✘ ${journey.name}：${message}`)
  }
}

const report = {
  baseUrl: BASE_URL,
  seed: SEED,
  passed: journeys.length - failures.length,
  total: journeys.length,
  failures,
  consoleErrors,
  serverErrors,
  finishedAt: new Date().toISOString(),
}
writeFileSync(resolve(OUT_DIR, 'report.json'), `${JSON.stringify(report, null, 2)}\n`, 'utf8')

await browser.close()

console.log(`\n证据包：${OUT_DIR}/report.json（截图与报告已归档，供复盘）`)
if (consoleErrors.length > 0) {
  console.error(`控制台报错 ${String(consoleErrors.length)} 条：${consoleErrors.slice(0, 3).join(' / ')}`)
}
if (serverErrors.length > 0) {
  console.error(`接口 5xx 共 ${String(serverErrors.length)} 次：${serverErrors.slice(0, 3).join(' / ')}`)
}

const healthy = failures.length === 0 && consoleErrors.length === 0 && serverErrors.length === 0
if (!healthy) {
  console.error('冒烟未通过：CI 会据此自动开修复 issue（见 .github/workflows/nightly.yml），禁止带病发版。')
  process.exit(1)
}
console.log('冒烟通过：关键旅程与随机探索均满足不变量。')
