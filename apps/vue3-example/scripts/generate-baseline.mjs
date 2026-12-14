#!/usr/bin/env node
import { writeFile } from 'node:fs/promises'
import { BASELINE_FILE, countByFile, runEslintJson, totalViolations } from './lib/eslint-report.mjs'

/**
 * 棘轮策略：把「存量违规」冻结进 baseline，只拦新增（见落地方案 §3.3）。
 * 严禁一次性清空存量告警——那会造出一个无人 review 的巨型 PR。
 */
const counts = countByFile(await runEslintJson())
await writeFile(BASELINE_FILE, `${JSON.stringify(counts, null, 2)}\n`, 'utf8')

console.log(
  `baseline 已生成：${String(Object.keys(counts).length)} 类 / ${String(totalViolations(counts))} 处存量违规 → ${BASELINE_FILE}`,
)
console.log('后续：随功能改动顺带清理，清完一类就把它从 baseline 移除，使其对新代码永久生效。')
