import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App'
import { locale } from './i18n'

document.documentElement.lang = locale

const appleStandalone = 'standalone' in navigator && navigator.standalone === true
const standalone = appleStandalone || window.matchMedia('(display-mode: standalone)').matches

if (appleStandalone) document.documentElement.setAttribute('data-apple-standalone', '')

if (standalone) {
  document.documentElement.setAttribute('data-standalone', '')
  const viewport = document.querySelector<HTMLMetaElement>('meta[name="viewport"]')
  if (viewport) viewport.content += ', minimum-scale=1, maximum-scale=1, user-scalable=no'

  window.addEventListener('wheel', event => {
    if (event.ctrlKey) event.preventDefault()
  }, { passive: false })

  window.addEventListener('keydown', event => {
    if ((event.ctrlKey || event.metaKey) && ['+', '=', '-', '0'].includes(event.key)) {
      event.preventDefault()
    }
  })
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
