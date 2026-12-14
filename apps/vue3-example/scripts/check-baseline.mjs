#!/usr/bin/env node
import { readFile } from 'node:fs/promises'
import { BASELINE_FILE, countByFile, runEslintJson } from './lib/eslint-report.mjs'

/** 只拦新增：当前违规数不得超过 baseline 中冻结的数量。 */
async function readBaseline() {
  try {
    return JSON.parse(await readFile(BASELINE_FILE, 'utf8'))
  } catch {
    return {}
  }
}

const baseline = await readBaseline()
const current = countByFile(await runEslintJson())

const regressions = Object.entries(current)
  .map(([key, count]) => ({ key, count, allowed: baseline[key] ?? 0 }))
  .filter((entry) => entry.count > entry.allowed)

if (regressions.length === 0) {
  console.log('棘轮检查通过：本次改动未新增任何违规。')
  process.exit(0)
}

console.error(`棘轮检查失败：${String(regressions.length)} 类违规新增。`)
for (const { key, count, allowed } of regressions) {
  console.error(`  +${String(count - allowed)}  ${key}  (baseline ${String(allowed)}, now ${String(count)})`)
}
console.error('')
console.error('修复方式：改代码，而不是加 eslint-disable。')
console.error('若确属存量且本轮不处理，运行 pnpm run baseline 冻结，并在 PR 里说明原因。')
process.exit(1)
