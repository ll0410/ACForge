#!/usr/bin/env node
import { execFileSync } from 'node:child_process'
import { appendFileSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'

/**
 * 风险分级（落地方案 §6.2）：由变更文件推导风险级，决定可否自动合并。
 * 规则是数据（governance/risk-rules.json），与 .github/CODEOWNERS 一一对应，
 * 避免「口头约定自动合并范围」这种不可执行的治理。
 *
 * 用法：
 *   node scripts/risk-classify.mjs --pr 42            # CI 推荐：按 PR 变更文件
 *   node scripts/risk-classify.mjs --base origin/main # 本地：按 git diff
 *   node scripts/risk-classify.mjs --files src/a.ts,tests/b.spec.ts
 *   node scripts/risk-classify.mjs --stdin            # 从管道读取文件列表
 * 可选：--summary（写 GitHub Step Summary）、--json（机器可读）
 */

const LEVEL_ORDER = ['low', 'medium', 'high']
const args = process.argv.slice(2)
const flags = new Set(args.filter((arg) => arg.startsWith('--')))

function valueOf(name) {
  const index = args.indexOf(name)
  return index === -1 ? undefined : args[index + 1]
}

function run(command, commandArgs) {
  return execFileSync(command, commandArgs, { encoding: 'utf8' })
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line !== '')
}

function changedFiles() {
  const explicit = valueOf('--files')
  if (explicit !== undefined) {
    return explicit.split(',').map((file) => file.trim()).filter((file) => file !== '')
  }

  const pr = valueOf('--pr')
  if (pr !== undefined) {
    return run('gh', ['pr', 'diff', pr, '--name-only'])
  }

  const base = valueOf('--base')
  if (base !== undefined) {
    const mergeBase = run('git', ['merge-base', base, 'HEAD'])[0]
    if (mergeBase === undefined) {
      throw new Error(`找不到与 ${base} 的共同祖先，请用 fetch-depth: 0 检出`)
    }
    return run('git', ['diff', '--name-only', mergeBase, 'HEAD'])
  }

  if (flags.has('--stdin')) {
    return readFileSync(0, 'utf8').split(/\s+/).filter((file) => file !== '')
  }

  throw new Error('需要 --files / --pr / --base / --stdin 之一')
}

/** 把 glob 编译成正则：** 跨目录，* 不跨目录。 */
function globToRegExp(pattern) {
  let source = ''
  for (let index = 0; index < pattern.length; index += 1) {
    const char = pattern[index]
    if (char === '*') {
      if (pattern[index + 1] === '*') {
        const crossesDirectories = pattern[index + 2] === '/'
        source += crossesDirectories ? '(?:.*/)?' : '.*'
        index += crossesDirectories ? 2 : 1
      } else {
        source += '[^/]*'
      }
    } else if (/[.+^${}()|[\]\\]/.test(char)) {
      source += `\\${char}`
    } else {
      source += char
    }
  }
  return new RegExp(`^${source}$`)
}

function higherLevel(left, right) {
  return LEVEL_ORDER.indexOf(right) > LEVEL_ORDER.indexOf(left) ? right : left
}

function setOutput(name, value) {
  const file = process.env.GITHUB_OUTPUT
  if (file !== undefined && file !== '') {
    appendFileSync(file, `${name}=${value}\n`)
  }
}

const rulesPath = resolve(import.meta.dirname, '..', 'governance', 'risk-rules.json')
const rules = JSON.parse(readFileSync(rulesPath, 'utf8'))
const compiled = rules.rules.map((rule) => ({
  level: rule.level,
  reason: rule.reason,
  patterns: rule.match.map(globToRegExp),
}))

const files = changedFiles()
if (files.length === 0) {
  console.error('未检测到变更文件：无法分级。保守起见按 high 处理。')
  setOutput('level', 'high')
  setOutput('autoMerge', 'false')
  process.exit(0)
}

const hits = files.map((file) => {
  const matched = compiled.filter((rule) => rule.patterns.some((pattern) => pattern.test(file)))
  // 只在「没有任何规则命中」时才回退到 default；一旦命中，级别必须由命中规则推导，
  // 否则以 default（high）为种子会让低风险规则永远无法胜出（曾经的缺陷）。
  if (matched.length === 0) {
    return { file, level: rules.default, reason: '未命中规则（按 default 保守处理）' }
  }
  const level = matched.reduce((highest, rule) => higherLevel(highest, rule.level), 'low')
  return { file, level, reason: matched.find((rule) => rule.level === level)?.reason ?? '' }
})

const level = hits.reduce((highest, hit) => higherLevel(highest, hit.level), 'low')
const policy = rules.levels[level]

console.log(`风险级别：${level}（自动合并：${policy.autoMerge ? '允许' : '禁止'}；所需人工评审：${String(policy.requiredReviews)} 名）`)
for (const hit of hits) {
  const marker = LEVEL_ORDER.indexOf(hit.level) >= LEVEL_ORDER.indexOf('medium') ? '!' : ' '
  console.log(`${marker} ${hit.level.padEnd(6)} ${hit.file}  ← ${hit.reason}`)
}

if (flags.has('--json')) {
  console.log(JSON.stringify({ level, policy, hits }, null, 2))
}

setOutput('level', level)
setOutput('autoMerge', String(policy.autoMerge))
setOutput('requiredReviews', String(policy.requiredReviews))

const summary = process.env.GITHUB_STEP_SUMMARY
if (flags.has('--summary') && summary !== undefined && summary !== '') {
  appendFileSync(
    summary,
    [
      `## 风险分级：\`${level}\``,
      '',
      `自动合并：${policy.autoMerge ? '允许' : '禁止'}；所需人工评审：${String(policy.requiredReviews)} 名`,
      '',
      '| 级别 | 文件 | 依据 |',
      '| --- | --- | --- |',
      ...hits.map((hit) => `| ${hit.level} | \`${hit.file}\` | ${hit.reason} |`),
      '',
    ].join('\n'),
  )
}
