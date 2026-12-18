import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { HashRouter } from 'react-router-dom'
import App from './App'
import { AuthProvider } from './context/AuthContext'
import { PreviewProvider } from './context/PreviewContext'
import { setPreviewActive } from './lib/preview'
import './index.css'

// 独立只读预览快照入口：固定当前版本页面与演示内容，单独打包后作为静态文件发布。
// 主站后续版本更新不会改动 public/preview/ 里已冻结的快照。
setPreviewActive(true)

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <HashRouter>
      <PreviewProvider>
        <AuthProvider>
          <App />
        </AuthProvider>
      </PreviewProvider>
    </HashRouter>
  </StrictMode>,
)
