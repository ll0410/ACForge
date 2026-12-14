<script setup lang="ts">
import { provide } from 'vue'
import { RouterLink, RouterView } from 'vue-router'
import { PERMISSION_KEY } from '@acforge/ui'
import { useSessionStore } from '@/entities/session'

/** 与文档站指向同一个仓库；apps 不能反向依赖 docs，地址在这里各持一份。 */
const repoUrl = 'https://github.com/ll0410/ACForge'

const session = useSessionStore()

// shared 层不依赖 entities，权限源由 app 层注入（见 usePermission）
provide(PERMISSION_KEY, {
  has: (permission: string) => session.permissions.includes(permission),
  hasAny: (permissions: string[]) =>
    permissions.some((permission) => session.permissions.includes(permission)),
})
</script>

<template>
  <div class="app-shell">
    <header class="app-shell__header">
      <RouterLink class="app-shell__brand" to="/">ACForge</RouterLink>
      <nav class="app-shell__nav">
        <RouterLink to="/orders">订单</RouterLink>
      </nav>
      <a
        class="app-shell__repo"
        :href="repoUrl"
        target="_blank"
        rel="noreferrer"
        aria-label="GitHub 仓库"
        title="GitHub 仓库"
      >
        <svg viewBox="0 0 16 16" width="20" height="20" aria-hidden="true" fill="currentColor">
          <path
            d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27s1.36.09 2 .27c1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0 0 16 8c0-4.42-3.58-8-8-8Z"
          />
        </svg>
      </a>
    </header>
    <main class="app-shell__main">
      <RouterView />
    </main>
  </div>
</template>

<style scoped>
.app-shell__header {
  display: flex;
  align-items: center;
  gap: 24px;
  padding: 16px 24px;
  border-bottom: 1px solid #e4e4e7;
}

.app-shell__brand {
  font-weight: 700;
  text-decoration: none;
}

.app-shell__nav {
  display: flex;
  gap: 16px;
  font-size: 14px;
}

.app-shell__repo {
  display: inline-flex;
  margin-left: auto;
  color: #52525b;
  transition: color 0.2s;
}

.app-shell__repo:hover {
  color: #18181b;
}

.app-shell__main {
  padding: 24px;
}
</style>
