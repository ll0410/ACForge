import { http } from '@/shared/api/http'
import type { SessionUser } from '../model/types'

export function fetchSession(signal: AbortSignal): Promise<SessionUser> {
  return http.get<SessionUser>('/api/me', signal)
}

export function login(signal: AbortSignal): Promise<SessionUser> {
  return http.post<SessionUser>('/api/auth/login', undefined, signal)
}

export function logout(signal: AbortSignal): Promise<void> {
  return http.post<undefined>('/api/auth/logout', undefined, signal)
}
