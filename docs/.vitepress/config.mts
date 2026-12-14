import { existsSync, readdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { defineConfig } from 'vitepress'
import { sourceRepo } from './repo'

/** GitHub Pages 项目站点固定部署在子路径下，head 里的绝对路径需手动带上。 */
const base = '/ACForge/'

/** 示例工程与文档站同域不同路径；它没有自己的 404.html，深链由根级 404 页面转存后再还原。 */
const appPath = `${base}app`
const deepLinkBridge =
  `if(location.pathname.startsWith(${JSON.stringify(`${appPath}/`)})){` +
  `sessionStorage.setItem('acforge:spa-deep-link',location.pathname.slice(${appPath.length})+location.search);` +
  `location.replace(${JSON.stringify(`${appPath}/`)})}`

/** 构建产物与工具目录不算「可引用的源码」，也避免产物里的同名文件制造歧义。 */
const NOT_SOURCE_DIRS = new Set([
  'node_modules',
  '.git',
  'dist',
  'cache',
  'test-results',
  'playwright-report',
  '.screenshots',
  '.trae',
])

function findRepoRoot(): string {
  let dir = process.cwd()
  while (!existsSync(join(dir, 'pnpm-workspace.yaml'))) {
    const parent = dirname(dir)
    if (parent === dir) break
    dir = parent
  }
  return dir
}

function collectRepoEntries(root: string): { files: Set<string>; dirs: Set<string> } {
  const files = new Set<string>()
  const dirs = new Set<string>()

  const walk = (abs: string, rel: string): void => {
    for (const entry of readdirSync(abs, { withFileTypes: true })) {
      if (NOT_SOURCE_DIRS.has(entry.name)) continue
      const childRel = rel ? `${rel}/${entry.name}` : entry.name
      if (entry.isDirectory()) {
        dirs.add(childRel)
        walk(join(abs, entry.name), childRel)
      } else if (entry.isFile()) {
        files.add(childRel)
      }
    }
  }

  walk(root, '')
  return { files, dirs }
}

const repoEntries = collectRepoEntries(findRepoRoot())

/**
 * 把文档里的代码路径解析成仓库内的文件或目录，规则按优先级：
 * 1. 路径在仓库根精确存在（`package.json`、`AGENTS.md`）→ 指向根级那份；
 * 2. 否则按路径尾段匹配（文档多数按示例工程写相对路径，如 `mock/plugin.ts`），且要求唯一；
 * 3. 仍不唯一（如 `index.ts` 有多处切片出口）就保持纯代码，不猜。
 */
function resolveSourceHref(raw: string): string | null {
  const token = raw.trim().replace(/^\.\//, '')
  if (token.length < 2 || !/^[A-Za-z0-9._\-/]+$/.test(token)) return null
  // 站内路由（`/orders`）与包名/别名（`@acforge/ui`、`@/entities/order`）不是仓库路径
  if (token.startsWith('/') || token.startsWith('@')) return null

  const isDir = token.endsWith('/')
  const target = token.replace(/\/+$/, '')
  // 既没有扩展名也没有目录分隔符的短名字（`shared`、`order`）太宽泛，不当作路径
  if (!target || (!isDir && !target.includes('/') && !/\.[A-Za-z0-9]+$/.test(target))) return null

  const toHref = (path: string, kind: 'blob' | 'tree') =>
    `${sourceRepo.url}/${kind}/${sourceRepo.branch}/${path}`
  const unique = (pool: Set<string>): string | undefined => {
    const hits = [...pool].filter((p) => p === target || p.endsWith(`/${target}`))
    return hits.length === 1 ? hits[0] : undefined
  }

  if (!isDir) {
    if (repoEntries.files.has(target)) return toHref(target, 'blob')
    const file = unique(repoEntries.files)
    if (file) return toHref(file, 'blob')
  }
  const dir = unique(repoEntries.dirs)
  return dir ? toHref(dir, 'tree') : null
}

export default defineConfig({
  base,
  lang: 'zh-CN',
  title: 'ACForge',
  description: 'ACForge：Agent Coding 前端落地实践方案。以一个可运行的 Vue 3 示例，逐层解读约束即代码与证据驱动评审。',
  cleanUrls: true,
  lastUpdated: false,

  head: [
    ['link', { rel: 'icon', type: 'image/svg+xml', href: `${base}favicon.svg` }],
    ['link', { rel: 'manifest', href: `${base}manifest.webmanifest` }],
    ['link', { rel: 'apple-touch-icon', sizes: '180x180', href: `${base}icons/apple-touch-icon-180.png` }],
    // 初始值给亮色背景，客户端启动后由 theme/pwa.ts 按当前主题改写
    ['meta', { name: 'theme-color', content: '#ffffff' }],
    ['meta', { name: 'mobile-web-app-capable', content: 'yes' }],
    ['meta', { name: 'apple-mobile-web-app-capable', content: 'yes' }],
    ['meta', { name: 'apple-mobile-web-app-title', content: 'ACForge' }],
    ['script', {}, deepLinkBridge],
  ],

  markdown: {
    lineNumbers: true,
    theme: { light: 'github-light', dark: 'github-dark' },

    /**
     * VitePress 只给 Markdown 链接注入 base，Markdown 里手写的原生 HTML 不会被处理。
     * 首页卡片这类 `<a href="/guide/...">` 部署到子路径后会指向站点根目录而 404，
     * 这里统一补上 base；已经带 base 或协议相对（`//host`）的写法保持原样。
     */
    config(md) {
      const rootHrefRE = new RegExp(`href="/(?!${base.slice(1)}|/)`, 'g')

      for (const rule of ['html_block', 'html_inline'] as const) {
        const render = md.renderer.rules[rule]
        if (!render) continue
        md.renderer.rules[rule] = (tokens, idx, options, env, self) =>
          render(tokens, idx, options, env, self).replace(rootHrefRE, `href="${base}`)
      }

      /**
       * 文档用行内代码指代仓库文件（`eslint.config.js`、`src/app/router/index.ts`）。
       * 构建时按仓库真实文件表解析，能唯一确定就包成 GitHub 链接，指不到的保持纯代码。
       */
      md.renderer.rules.code_inline = (tokens, idx, options, env, self) => {
        const token = tokens[idx]
        const code = `<code${self.renderAttrs(token)}>${md.utils.escapeHtml(token.content)}</code>`
        const href = resolveSourceHref(token.content)
        return href
          ? `<a class="source-link" href="${href}" target="_blank" rel="noreferrer">${code}</a>`
          : code
      }
    },
  },

  themeConfig: {
    logo: '/logo.svg',

    // 顶栏右侧的仓库入口图标，地址与文档内源码链接共用同一份配置
    socialLinks: [
      { icon: 'github', link: sourceRepo.url, ariaLabel: 'GitHub 仓库' },
    ],

    nav: [
      { text: '学习路径', link: '/guide/overview', activeMatch: '/guide/' },
      { text: '动手实验', link: '/guide/exercises' },
      { text: '参考', link: '/reference/constraint-matrix', activeMatch: '/reference/' },
    ],

    sidebar: [
      {
        text: '开始',
        items: [
          { text: '如何读这个示例', link: '/guide/overview' },
        ],
      },
      {
        text: 'L1 · 代码库与架构设计',
        items: [
          { text: '分层与依赖方向', link: '/guide/l1-architecture' },
          { text: '内部 UI Kit 与组合式 API', link: '/guide/l1-ui-kit' },
        ],
      },
      {
        text: 'L2 · 约束即代码',
        items: [
          { text: '类型与 ESLint 约束', link: '/guide/l2-types-lint' },
          { text: '架构边界', link: '/guide/l2-boundaries' },
          { text: '棘轮：只拦新增', link: '/guide/l2-ratchet' },
        ],
      },
      {
        text: 'L3 · 验证与证据',
        items: [
          { text: '单元测试', link: '/guide/l3-unit' },
          { text: 'E2E 与证据', link: '/guide/l3-e2e' },
          { text: '状态机与不变量', link: '/guide/l3-statechart' },
        ],
      },
      {
        text: 'L4 · 散文治理',
        items: [{ text: 'AGENTS.md 与 skills', link: '/guide/l4-agents' }],
      },
      {
        text: 'L5 · 外循环自动化',
        items: [{ text: 'CI、风险分级与熔断', link: '/guide/l5-ci' }],
      },
      {
        text: '工程治理',
        items: [
          { text: '度量与规则生命周期', link: '/guide/metrics' },
          { text: '常见坑与反模式', link: '/guide/pitfalls' },
          { text: '落地路线', link: '/guide/roadmap' },
        ],
      },
      {
        text: '练习',
        items: [{ text: '动手实验（7 个）', link: '/guide/exercises' }],
      },
      {
        text: '参考',
        items: [
          { text: '约束矩阵', link: '/reference/constraint-matrix' },
          { text: '命令速查', link: '/reference/commands' },
          { text: '文件地图', link: '/reference/file-map' },
        ],
      },
    ],

    outline: { level: [2, 3], label: '本页目录' },
    search: { provider: 'local' },
    docFooter: { prev: '上一篇', next: '下一篇' },
    footer: {
      message: '基于 apps/vue3-example 示例工程与《Agent Coding 前端落地方案（Vue 3）》',
      copyright: '仅用于学习与内部参考',
    },
  },
})
