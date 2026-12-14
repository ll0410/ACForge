<script setup lang="ts">
interface Props {
  loading?: boolean | undefined
  error?: Error | null | undefined
  empty?: boolean | undefined
  emptyText?: string | undefined
}

withDefaults(defineProps<Props>(), {
  loading: false,
  error: null,
  empty: false,
  emptyText: '暂无数据',
})

const emit = defineEmits<{ retry: [] }>()
</script>

<template>
  <div class="async-boundary">
    <div v-if="error" class="async-boundary__state async-boundary__state--error" role="alert">
      <p class="async-boundary__message">{{ error.message }}</p>
      <button type="button" class="async-boundary__retry" @click="emit('retry')">重试</button>
    </div>
    <div v-else-if="loading" class="async-boundary__state" aria-busy="true">加载中…</div>
    <div v-else-if="empty" class="async-boundary__state">{{ emptyText }}</div>
    <slot v-else />
  </div>
</template>

<style scoped>
.async-boundary__state {
  padding: 24px;
  color: #52525b;
  text-align: center;
}

.async-boundary__state--error {
  color: #b91c1c;
}

.async-boundary__retry {
  margin-top: 8px;
  padding: 4px 12px;
  border: 1px solid currentcolor;
  border-radius: 6px;
  background: transparent;
  color: inherit;
  cursor: pointer;
}
</style>
