<script setup lang="ts">
import { provide } from 'vue'
import { RouterLink, RouterView } from 'vue-router'
import { PERMISSION_KEY } from '@acforge/ui'
import { useSessionStore } from '@/entities/session'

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

.app-shell__main {
  padding: 24px;
}
</style>
