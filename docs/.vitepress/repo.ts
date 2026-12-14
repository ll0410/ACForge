/** 文档里指代源码的路径，构建时统一链接到这个仓库的同一分支。 */
export const sourceRepo = {
  url: 'https://github.com/ll0410/ACForge',
  branch: 'main',
} as const

/** 文档默认按示例工程为基准书写相对路径（与 SourceRef 的 ROOT 一致）。 */
export const exampleAppPath = 'apps/vue3-example'
