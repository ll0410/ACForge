---
layout: home

hero:
  name: ACForge
  text: 让坏代码写不出来
  tagline: 以一个可运行的 Vue 3 示例，逐层拆解 Agent Coding 的前端落地方案：约束即代码、证据驱动评审、先内循环后外循环。
  image:
    src: /logo.svg
    alt: ACForge
  actions:
    - theme: brand
      text: 开始阅读
      link: /guide/overview
    - theme: alt
      text: 约束矩阵速查
      link: /reference/constraint-matrix

features:
  - title: L1 代码库与架构设计
    details: FSD 五层、公共出口、@acforge/ui 组合式 API。用 API 设计让整类错误无法表达，而不是靠评审去发现。
    link: /guide/l1-architecture
  - title: L2 约束即代码
    details: 严格 tsconfig、ESLint 分层规则、dependency-cruiser 架构边界、棘轮 baseline 只拦新增。
    link: /guide/l2-types-lint
  - title: L3 验证与证据
    details: 单测锁死竞态与不变量，Playwright 产出录像 / trace，状态图说清允许的迁移。
    link: /guide/l3-unit
  - title: L4 散文治理
    details: AGENTS.md 少于 100 行，只写无法编码的判断；7 个 skill 把人机共用的工作流沉淀下来。
    link: /guide/l4-agents
  - title: L5 外循环自动化
    details: CI 门禁、风险分级、指标熔断、确定性发布冒烟。先让内循环可靠，再打开自动化。
    link: /guide/l5-ci
  - title: 可动手的示例
    details: 7 个实验：加一条约束、把筛选放进 URL、新增订单状态、给改动做风险分级、故意触发棘轮。
    link: /guide/exercises
---

## 这个站怎么用

本站不是 API 文档，而是**一条从设计到自动化的学习路径**。每一章都对应 `apps/vue3-example/` 里的真实文件，代码片段可以直接复制路径到编辑器里对照。

<div class="learning-paths">
  <div class="learning-path">
    <h3>先建立全局模型</h3>
    <p>理解信任倒金字塔、两条铁律，以及这个示例为什么这样分层。</p>
    <a href="/guide/overview">如何读这个示例 →</a>
  </div>
  <div class="learning-path">
    <h3>再逐层深入</h3>
    <p>从 L1 的架构与 UI Kit 开始，经过约束与验证，最后到外循环。</p>
    <a href="/guide/l1-architecture">分层与依赖方向 →</a>
  </div>
  <div class="learning-path">
    <h3>最后动手改</h3>
    <p>7 个带验收标准的实验，每个都对应一类真实工作场景。</p>
    <a href="/guide/exercises">进入动手实验 →</a>
  </div>
</div>

## 10 分钟跑起来

```bash
cd ACForge
pnpm install      # 根目录一次安装，apps 与 docs 都会被链接
pnpm run dev:app  # 示例工程 http://127.0.0.1:5173
pnpm run verify   # 门禁：lint 棘轮 + 类型 + 边界 + 单测 + 构建 + 体积
```

- 首页是五层概览；`/orders` 需要登录，`/login` 一键登录。
- mock API 自带 **137 条确定性订单**，E2E 可以精确断言 `第 1 / 7 页`。
- 想看证据：`pnpm run test:evidence`，然后 `pnpm exec playwright show-report`。

::: tip 两条铁律
**纠正即检查**：每次纠错都转成一条确定性检查。**消除优先于拦截**：能靠 API 设计让错误写不出来，就不要只加 lint。
:::

## 一个诚实的说明

示例工程覆盖了 L1–L5 的主要机制，但**没有**包含 TLA+、Bombadil 属性测试、视觉回归基线，也没有真实生产指标数据。站点会明确标注这些边界——把「没做」说清楚，本身就是可信任的一部分。详见 [常见坑与反模式](/guide/pitfalls#一个诚实的边界-这个示例-没有-做什么)。
