import { computed, inject, type ComputedRef, type InjectionKey } from 'vue'

export interface PermissionChecker {
  has: (permission: string) => boolean
  hasAny: (permissions: string[]) => boolean
}

/**
 * shared 层不依赖 entities，因此权限源由 app 层通过此 key provide。
 * 依赖方向：app → shared（合法），避免 shared → entities（违规）。
 */
export const PERMISSION_KEY: InjectionKey<PermissionChecker> = Symbol('acforge:permission')

export function usePermission(): PermissionChecker {
  const checker = inject(PERMISSION_KEY, null)
  if (checker === null) {
    throw new Error('usePermission 需由 app 层 provide(PERMISSION_KEY, ...) 提供权限源')
  }
  return checker
}

export function useCan(permission: string): ComputedRef<boolean> {
  const checker = usePermission()
  return computed(() => checker.has(permission))
}
