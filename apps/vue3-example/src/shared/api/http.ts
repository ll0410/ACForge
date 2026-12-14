export class HttpError extends Error {
  readonly status: number

  constructor(status: number, message: string) {
    super(message)
    this.name = 'HttpError'
    this.status = status
  }
}

async function request<T>(url: string, init: RequestInit, signal: AbortSignal): Promise<T> {
  const response = await fetch(url, {
    ...init,
    signal,
    headers: { 'Content-Type': 'application/json' },
  })

  if (!response.ok) {
    throw new HttpError(response.status, `请求失败：${String(response.status)} ${response.statusText}`)
  }
  if (response.status === 204) {
    return undefined as unknown as T
  }
  return (await response.json()) as T
}

/**
 * 唯一 HTTP 出口：所有请求都必须携带 AbortSignal，
 * 让「竞态 / 内存泄漏」在类型层面就无法被忽略。
 */
export const http = {
  get<T>(url: string, signal: AbortSignal): Promise<T> {
    return request<T>(url, { method: 'GET' }, signal)
  },
  post<T>(url: string, body: unknown, signal: AbortSignal): Promise<T> {
    return request<T>(url, { method: 'POST', body: JSON.stringify(body) }, signal)
  },
}
