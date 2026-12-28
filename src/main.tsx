import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { installErrorLog } from '@/services/errorLog'
import { registerSW } from 'virtual:pwa-register'
import { Root } from './Root.tsx'
import './index.css'

installErrorLog()
registerSW({ immediate: true })

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Root />
  </StrictMode>,
)
