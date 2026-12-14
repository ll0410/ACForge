import { installDemoMock } from '../../mock/browser'

const DEEP_LINK_KEY = 'acforge:spa-deep-link'

/**
 * 纯静态托管（GitHub Pages）下的演示模式，必须在创建路由与挂载之前调用：
 * - 还原根级 404 页面转存的深链，刷新 /orders 仍落在同一条路由；
 * - 装浏览器端 mock，替代静态托管上不存在的 Node 服务。
 */
export function enableStaticDemo(baseUrl: string): void {
  const pending = sessionStorage.getItem(DEEP_LINK_KEY)
  if (pending !== null) {
    sessionStorage.removeItem(DEEP_LINK_KEY)
    history.replaceState(null, '', `${baseUrl.replace(/\/$/, '')}${pending}`)
  }
  installDemoMock()
}
