/**
 * 文档站 PWA 支撑：让窗口标题栏颜色跟随明暗主题，并注册 Service Worker。
 * 注意：dev 期间不注册 SW，避免缓存干扰热更新；用 docs:preview 或线上环境验证。
 */
const THEME_COLOR_META = 'meta[name="theme-color"]'

/** 读取当前主题真正渲染出的背景色，避免在脚本里再抄一份色值。 */
function syncThemeColor() {
  const meta = document.querySelector(THEME_COLOR_META)
  if (!meta) return
  const background = getComputedStyle(document.documentElement).getPropertyValue('--vp-c-bg').trim()
  if (background) meta.setAttribute('content', background)
}

export function setupPwa() {
  if (import.meta.env.SSR) return

  syncThemeColor()
  // VitePress 靠切换 <html> 上的 .dark 类表示主题，监听类变化即可同步标题栏
  new MutationObserver(syncThemeColor).observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['class'],
  })

  if (import.meta.env.PROD && 'serviceWorker' in navigator) {
    navigator.serviceWorker
      .register(`${import.meta.env.BASE_URL}sw.js`, { scope: import.meta.env.BASE_URL })
      .catch((error) => console.warn('[pwa] Service Worker 注册失败', error))
  }
}
