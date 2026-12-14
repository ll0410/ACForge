import { createPinia } from 'pinia'
import { createApp } from 'vue'
import App from './app/App.vue'
import { createAppRouter } from './app/router'
import './app/styles/main.css'

// 纯静态托管（GitHub Pages）没有 Node 服务，用浏览器端拦截复用同一套 mock 处理器。
// 必须在挂载前完成安装，否则首屏的鉴权守卫会先打到真实网络。
if (import.meta.env.VITE_DEMO_MOCK === '1') {
  const { enableStaticDemo } = await import('./app/static-demo')
  enableStaticDemo(import.meta.env.BASE_URL)
}

const app = createApp(App)

app.use(createPinia())
app.use(createAppRouter())
app.mount('#app')
