<script setup lang="ts">
import { ref } from 'vue'

const props = defineProps<{ path: string; absolute?: boolean }>()

const ROOT = '/Users/ryanluo/Desktop/DevSpace/ACForge/apps/vue3-example/'
const copied = ref(false)

async function copyPath(): Promise<void> {
  const value = props.absolute === true ? props.path : `${ROOT}${props.path}`
  try {
    await navigator.clipboard.writeText(value)
    copied.value = true
    window.setTimeout(() => {
      copied.value = false
    }, 1200)
  } catch {
    copied.value = false
  }
}
</script>

<template>
  <span class="source-ref">
    <code>{{ path }}</code>
    <button type="button" class="source-ref__btn" :title="`复制绝对路径：${ROOT}${path}`" @click="copyPath">
      {{ copied ? '已复制' : '复制路径' }}
    </button>
  </span>
</template>
