import { execFile } from 'node:child_process'
import { createRequire } from 'node:module'
import { dirname, join } from 'node:path'
import { promisify } from 'node:util'

const execFileAsync = promisify(execFile)
const require = createRequire(import.meta.url)

export const BASELINE_FILE = '.eslint-baseline.json'

/** 以 JSON 格式运行 ESLint。ESLint 有发现时退出码为 1，但 stdout 仍是完整 JSON。 */
export async function runEslintJson() {
  // 用模块解析而不是拼 ../../node_modules：workspaces 会把依赖提升到仓库根。
  // eslint 的 exports 未暴露 bin，因此从包入口反推 bin 目录。
  const bin = join(dirname(require.resolve('eslint')), '..', 'bin', 'eslint.js')
  try {
    const { stdout } = await execFileAsync(process.execPath, [bin, '.', '--format', 'json'], {
      maxBuffer: 64 * 1024 * 1024,
    })
    return JSON.parse(stdout)
  } catch (error) {
    if (typeof error.stdout === 'string' && error.stdout.length > 0) {
      return JSON.parse(error.stdout)
    }
    throw error
  }
}

/** 违规指纹：文件 + 规则 + 消息，忽略行号（改代码行号会漂移）。 */
function fingerprint(message) {
  return [message.ruleId ?? 'unknown', message.messageId ?? '-', message.message].join('|')
}

/** 统计每类违规的出现次数，用于棘轮（ratchet）比对。 */
export function countByFile(results) {
  const counts = {}
  const root = `${process.cwd()}/`
  for (const result of results) {
    const relativePath = result.filePath.startsWith(root)
      ? result.filePath.slice(root.length)
      : result.filePath
    for (const message of result.messages) {
      if (message.severity === 0) {
        continue
      }
      const key = `${relativePath}|${fingerprint(message)}`
      counts[key] = (counts[key] ?? 0) + 1
    }
  }
  return counts
}

export function totalViolations(counts) {
  return Object.values(counts).reduce((sum, count) => sum + count, 0)
}
