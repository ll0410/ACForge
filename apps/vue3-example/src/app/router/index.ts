import { createRouter, createWebHistory, type RouteRecordRaw } from 'vue-router'
import { useSessionStore } from '@/entities/session'

const routes: RouteRecordRaw[] = [
  { path: '/', name: 'home', component: () => import('@/pages/home') },
  { path: '/login', name: 'login', component: () => import('@/pages/login') },
  {
    path: '/orders',
    name: 'orders',
    component: () => import('@/pages/orders'),
    meta: { requiresAuth: true },
  },
  { path: '/:pathMatch(.*)*', redirect: { name: 'home' } },
]

/** 鉴权守卫：路由懒加载 + meta.requiresAuth 收口，避免每个页面各写一份权限逻辑。 */
export function createAppRouter() {
  const router = createRouter({ history: createWebHistory(import.meta.env.BASE_URL), routes })

  router.beforeEach(async (to) => {
    const session = useSessionStore()
    if (!session.loaded) {
      await session.load()
    }
    if (to.meta.requiresAuth === true && !session.isAuthenticated) {
      return { name: 'login', query: { redirect: to.fullPath } }
    }
    return true
  })

  return router
}
