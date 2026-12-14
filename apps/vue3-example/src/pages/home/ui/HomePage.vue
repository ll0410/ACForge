<script setup lang="ts">
import { RouterLink } from 'vue-router'
</script>

<template>
  <section class="home">
    <h2>ACForge 前端基线</h2>
    <p>信任不来自更好的 <code>AGENTS.md</code>，而来自一个「在设计上就拒绝坏代码」的代码库。</p>
    <ul>
      <li>L1 代码库设计：FSD 分层 + 内部 <code>@acforge/ui</code></li>
      <li>L2 约束即代码：ESLint / vue-tsc / dependency-cruiser / size-limit</li>
      <li>L3 验证：Vitest / Playwright / 不变量 / 状态图</li>
      <li>L4 散文：AGENTS.md + skills</li>
      <li>L5 外循环：CI 门禁 / 自动修复 / 风险分级合并</li>
    </ul>
    <RouterLink class="home__cta" to="/orders">进入订单列表 →</RouterLink>
  </section>
</template>

<style scoped>
.home {
  line-height: 1.8;
}

.home__cta {
  display: inline-block;
  margin-top: 16px;
  font-weight: 600;
}
</style>
