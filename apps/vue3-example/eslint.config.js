// @ts-check
import js from '@eslint/js'
import pluginVue from 'eslint-plugin-vue'
import tseslint from 'typescript-eslint'

/**
 * 约束矩阵（见落地方案 §3.1）。每条规则都来自一次真实纠错，
 * 「纠正即检查」：新增规则前先问「能否用 API 设计消除」。
 */
const baseRestrictedSyntax = [
  {
    selector: "CallExpression[callee.name='watchEffect']",
    message: '业务代码禁用 watchEffect：副作用隐式。改用 useAsyncData/computed，或封装进 @acforge/ui。',
  },
  {
    selector: "MemberExpression[object.name='document']",
    message: '禁止直接查询 DOM：改用 template ref 或 @acforge/ui。',
  },
  {
    selector: "CallExpression[callee.property.name='$patch']",
    message: '禁止在组件中直接 $patch store：请在 store 内定义 action。',
  },
  {
    selector: "ImportDeclaration[source.value=/^@\\/pages/]",
    message: 'pages 必须懒加载：请写 () => import("@/pages/...") 而不是顶层 import。',
  },
]

// 「需要分寸感的 API」：业务层限用，kit 内部是唯一白名单
const layerRestrictedSyntax = [
  {
    selector: "CallExpression[callee.name='watch']",
    message:
      '业务层禁用 watch：派生状态用 computed，拉取数据用 useRequest/useTable（watch 只在 @acforge/ui 内部白名单）。',
  },
]

export default tseslint.config(
  {
    ignores: [
      'dist/**',
      'node_modules/**',
      'coverage/**',
      'playwright-report/**',
      'test-results/**',
      '.eslint-baseline.json',
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.strictTypeChecked,
  ...pluginVue.configs['flat/recommended'],
  {
    languageOptions: {
      globals: { process: 'readonly', console: 'readonly', URL: 'readonly' },
      parserOptions: {
        projectService: {
          // 工具配置文件不在 tsconfig program 内，显式放行避免解析报错
          allowDefaultProject: ['.dependency-cruiser.cjs'],
        },
        tsconfigRootDir: import.meta.dirname,
        extraFileExtensions: ['.vue'],
      },
    },
  },
  {
    files: ['**/*.vue'],
    languageOptions: { parserOptions: { parser: tseslint.parser } },
  },
  {
    // flat/recommended 自带的两条纯排版规则：本项目不接 Prettier，
    // 它们不对应任何「反模式 → 约束」条目，交给编辑器 / 格式化器即可。
    rules: {
      'vue/max-attributes-per-line': 'off',
      'vue/singleline-html-element-content-newline': 'off',
    },
  },
  {
    files: ['**/*.ts', '**/*.vue'],
    rules: {
      // TS 自行处理这些作用域/声明问题，关闭基础规则避免双报
      'no-undef': 'off',
      'no-unused-vars': 'off',
      'no-redeclare': 'off',
    },
  },
  {
    files: ['**/*.ts', '**/*.vue'],
    rules: {
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/consistent-type-imports': ['error', { prefer: 'type-imports' }],
      // 无响应体的接口用 void 作为泛型参数是合法用法
      '@typescript-eslint/no-invalid-void-type': ['error', { allowInGenericTypeArguments: true }],

      'vue/no-mutating-props': 'error',
      'vue/require-explicit-emits': 'error',
      'vue/no-v-html': 'error',
      'vue/component-api-style': ['error', ['script-setup']],
      'vue/enforce-style-attribute': ['error', { allow: ['scoped'] }],
      'vue/multi-word-component-names': 'off',
    },
  },
  {
    // 「需要分寸感的 API」只约束产品代码，不约束测试脚手架
    files: ['src/**/*.{ts,vue}'],
    rules: {
      'no-restricted-syntax': ['error', ...baseRestrictedSyntax],
      'no-restricted-globals': [
        'error',
        { name: 'setTimeout', message: '不要用 setTimeout 打补丁流程：改用 useRequest/AbortController。' },
        { name: 'setInterval', message: '不要用 setInterval 轮询：改用事件驱动或 useRequest。' },
      ],
    },
  },
  {
    files: ['src/features/**/*.{ts,vue}', 'src/pages/**/*.{ts,vue}', 'src/entities/**/*.{ts,vue}'],
    rules: {
      'no-restricted-syntax': ['error', ...baseRestrictedSyntax, ...layerRestrictedSyntax],
    },
  },
  {
    // 不在 tsconfig program 内的配置文件：关闭类型感知规则
    files: ['eslint.config.js', 'scripts/**/*.mjs'],
    ...tseslint.configs.disableTypeChecked,
  },
  {
    // 测试替身天然是松散类型的，只在测试范围内放宽，不污染产品代码
    files: ['tests/**/*.ts'],
    rules: {
      '@typescript-eslint/no-unsafe-assignment': 'off',
      '@typescript-eslint/no-unsafe-member-access': 'off',
      '@typescript-eslint/no-unsafe-call': 'off',
      '@typescript-eslint/no-unsafe-argument': 'off',
      '@typescript-eslint/no-non-null-assertion': 'off',
      '@typescript-eslint/require-await': 'off',
      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_' },
      ],
      // 测试里用 createApp 手工挂载多个最小组件，属正常用法
      'vue/one-component-per-file': 'off',
    },
  },
  {
    // CJS 工具配置：补上 CommonJS 全局变量
    files: ['**/*.cjs'],
    ...tseslint.configs.disableTypeChecked,
    languageOptions: {
      globals: { module: 'readonly', require: 'readonly', __dirname: 'readonly' },
    },
  },
)
