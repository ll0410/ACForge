import type { Theme } from 'vitepress'
import DefaultTheme from 'vitepress/theme'
import AntiPatternCompare from './components/AntiPatternCompare.vue'
import ConstraintMatrix from './components/ConstraintMatrix.vue'
import LayerPyramid from './components/LayerPyramid.vue'
import MermaidDiagram from './components/MermaidDiagram.vue'
import SourceRef from './components/SourceRef.vue'
import UrlStateDemo from './components/UrlStateDemo.vue'
import { setupPwa } from './pwa'
import './custom.css'

export default {
  extends: DefaultTheme,
  enhanceApp({ app }) {
    setupPwa()
    app.component('LayerPyramid', LayerPyramid)
    app.component('AntiPatternCompare', AntiPatternCompare)
    app.component('UrlStateDemo', UrlStateDemo)
    app.component('ConstraintMatrix', ConstraintMatrix)
    app.component('MermaidDiagram', MermaidDiagram)
    app.component('SourceRef', SourceRef)
  },
} satisfies Theme
