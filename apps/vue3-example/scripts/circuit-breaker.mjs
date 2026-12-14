#!/usr/bin/env node
import { appendFileSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'

/**
 * 熔断护栏（落地方案 §6.4）：自动合并前检查指标是否越线。
 * 治的是「自动化一个坏循环」——回滚率/错误率一涨就停手，转人工。
 *
 * 用法：
 *   node scripts/circuit-breaker.mjs --level low
 *   node scripts/circuit-breaker.mjs --level low --metrics governance/metrics.json --summary
 *
 * 退出码：0 = 允许自动合并；1 = 熔断或指标缺失（保守起见一律转人工）。
 * 指标由外循环按日写入 governance/metrics.json，缺失即视为熔断。
 */

const args = process.argv.slice(2)
const flags = new Set(args.filter((arg) => arg.startsWith('--')))

function valueOf(name, fallback) {
  const index = args.indexOf(name)
  if (index === -1) {
    return fallback
  }
  return args[index + 1]
}

function readJson(path, fallback) {
  try {
    return JSON.parse(readFileSync(path, 'utf8'))
  } catch {
    return fallback
  }
}

function setOutput(name, value) {
  const file = process.env.GITHUB_OUTPUT
  if (file !== undefined && file !== '') {
    appendFileSync(file, `${name}=${value}\n`)
  }
}

const root = resolve(import.meta.dirname, '..')
const thresholds = readJson(resolve(root, 'governance', 'thresholds.json'), {})
const riskRules = readJson(resolve(root, 'governance', 'risk-rules.json'), { levels: {} })

const level = valueOf('--level', 'high')
const metricsPath = valueOf('--metrics', resolve(root, 'governance', 'metrics.json'))
const metrics = readJson(metricsPath, null)

const reasons = []
const policy = riskRules.levels?.[level]

if (policy === undefined) {
  reasons.push(`未知风险级 ${level}，按最保守处理`)
} else if (policy.autoMerge !== true) {
  reasons.push(`风险级 ${level} 不在自动合并范围内（需 ${String(policy.requiredReviews)} 名人工评审）`)
}

if (metrics === null) {
  reasons.push(`缺少指标文件 ${metricsPath}：无证据不自动合并`)
} else {
  for (const [name, rule] of Object.entries(thresholds.circuitBreaker ?? {})) {
    const value = metrics[name]
    if (typeof value !== 'number') {
      reasons.push(`${rule.label}（${name}）指标缺失`)
      continue
    }
    if (value > rule.max) {
      reasons.push(`${rule.label}（${name}）= ${String(value)} 超过阈值 ${String(rule.max)}（${rule.window}）`)
    }
  }

  const budget = thresholds.autofixBudget ?? {}
  const budgetChecks = [
    ['openFixPRs', budget.maxOpenFixPRs, '在飞的修复 PR'],
    ['prsToday', budget.maxPRsPerDay, '当日修复 PR'],
    ['tokensToday', budget.maxTokensPerDay, '当日 token 消耗'],
  ]
  for (const [key, max, label] of budgetChecks) {
    const value = metrics[key]
    if (typeof value === 'number' && typeof max === 'number' && value > max) {
      reasons.push(`${label} ${String(value)} 超过预算 ${String(max)}`)
    }
  }
}

const allowed = reasons.length === 0
console.log(allowed ? `熔断检查通过：风险级 ${level} 可自动合并。` : `熔断：${String(reasons.length)} 项不满足，转人工。`)
for (const reason of reasons) {
  console.log(`  - ${reason}`)
}

setOutput('allowed', String(allowed))
setOutput('reason', reasons.join('；'))

const summary = process.env.GITHUB_STEP_SUMMARY
if (flags.has('--summary') && summary !== undefined && summary !== '') {
  appendFileSync(
    summary,
    [
      `## 自动合并熔断检查：${allowed ? '通过' : '熔断'}`,
      '',
      ...(reasons.length === 0 ? ['- 风险级与全部指标均未越线'] : reasons.map((reason) => `- ${reason}`)),
      '',
    ].join('\n'),
  )
}

process.exit(allowed ? 0 : 1)
