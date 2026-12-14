<script setup lang="ts">
import { ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useSessionStore } from '@/entities/session'

const session = useSessionStore()
const route = useRoute()
const router = useRouter()

const submitting = ref(false)
const error = ref<string | undefined>(undefined)

async function signIn(): Promise<void> {
  submitting.value = true
  error.value = undefined
  try {
    await session.login()
    const redirect = route.query.redirect
    const target = typeof redirect === 'string' ? redirect : '/orders'
    await router.replace(target)
  } catch {
    error.value = '登录失败，请重试'
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <section class="login">
    <h2>登录</h2>
    <p class="login__hint">演示环境：点击下方按钮即可获得 <code>order:read</code> / <code>order:cancel</code> 权限。</p>
    <button type="button" :disabled="submitting" data-testid="login-button" @click="signIn">
      {{ submitting ? '登录中…' : '登录' }}
    </button>
    <p v-if="error" class="login__error" role="alert">{{ error }}</p>
  </section>
</template>

<style scoped>
.login {
  max-width: 420px;
}

.login__hint {
  color: #52525b;
  font-size: 14px;
}

.login__error {
  color: #b91c1c;
}
</style>
