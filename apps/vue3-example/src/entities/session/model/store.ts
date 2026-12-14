import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { fetchSession, login as loginRequest, logout as logoutRequest } from '../api/sessionApi'
import type { SessionUser } from './types'

/**
 * state 只能经 action 修改（见约束矩阵 #7）。
 * 组件里禁止直接写 store state，统一走 load/login/logout。
 */
export const useSessionStore = defineStore('session', () => {
  const user = ref<SessionUser | null>(null)
  const loaded = ref(false)

  const permissions = computed<string[]>(() => user.value?.permissions ?? [])
  const isAuthenticated = computed<boolean>(() => user.value !== null)

  async function load(): Promise<void> {
    const controller = new AbortController()
    try {
      user.value = await fetchSession(controller.signal)
    } catch {
      user.value = null
    } finally {
      loaded.value = true
    }
  }

  async function login(): Promise<void> {
    const controller = new AbortController()
    user.value = await loginRequest(controller.signal)
    loaded.value = true
  }

  async function logout(): Promise<void> {
    const controller = new AbortController()
    await logoutRequest(controller.signal)
    user.value = null
  }

  return { user, loaded, permissions, isAuthenticated, load, login, logout }
})
