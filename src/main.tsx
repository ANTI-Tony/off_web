import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './styles/tokens.css'
import './styles/base.css'
import App from './App.tsx'
import { normalizeLocation, watchLegacyAnchors } from './lib/router.ts'

// 旧锚点（#contact 这类）和不认识的地址，在渲染之前先转到对应的页面。
normalizeLocation()
watchLegacyAnchors()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
