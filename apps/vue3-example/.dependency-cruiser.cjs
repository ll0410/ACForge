/**
 * 架构边界即代码：依赖只能 app → pages → features → entities → shared。
 * 反向依赖、跨 feature 内部穿透、循环依赖一律 error。
 */
module.exports = {
  forbidden: [
    {
      name: 'shared-must-not-depend-on-upper-layers',
      severity: 'error',
      comment: 'shared 是无业务的技术底座，反向依赖会让它变成泥球。',
      from: { path: '^src/shared' },
      to: { path: '^src/(app|pages|features|entities)' },
    },
    {
      name: 'entities-must-not-depend-on-upper-layers',
      severity: 'error',
      from: { path: '^src/entities' },
      to: { path: '^src/(app|pages|features)' },
    },
    {
      name: 'features-must-not-depend-on-upper-layers',
      severity: 'error',
      from: { path: '^src/features' },
      to: { path: '^src/(app|pages)' },
    },
    {
      name: 'pages-must-not-depend-on-app',
      severity: 'error',
      from: { path: '^src/pages' },
      to: { path: '^src/app' },
    },
    {
      name: 'no-cross-feature-internals',
      severity: 'error',
      comment: '跨 feature 只能走对方的 index.ts 公共出口，不能穿透内部文件。',
      from: { path: '^src/features/([^/]+)/' },
      to: { path: '^src/features/(?!$1)([^/]+)/(?!index\\.ts)' },
    },
    {
      name: 'no-circular',
      severity: 'error',
      from: {},
      to: { circular: true },
    },
  ],
  options: {
    doNotFollow: { path: 'node_modules' },
    tsConfig: { fileName: 'tsconfig.json' },
    tsPreCompilationDeps: true,
    exclude: { path: '(^|/)(tests|mock)/' },
    reporterOptions: {
      text: { highlightFocused: true },
    },
  },
}
