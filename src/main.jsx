import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from './App'
import { AuthProvider } from './context/AuthContext'
import { PreviewProvider } from './context/PreviewContext'
import { setPreviewActive } from './lib/preview'
import './index.css'

// 主站不再承载预览态；清掉旧标记或预览快照残留，预览统一走 /preview/index.html
setPreviewActive(false)

// GitHub Pages 部署在 /zanzanyuanqi/ 子路径，路由 basename 必须跟着 base 走
const basename = import.meta.env.BASE_URL.replace(/\/$/, '') || '/'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter basename={basename}>
      <PreviewProvider>
        <AuthProvider>
          <App />
        </AuthProvider>
      </PreviewProvider>
    </BrowserRouter>
  </StrictMode>,
)
