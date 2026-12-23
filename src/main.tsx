import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from '@/app/App'
import { reloadOnNewRelease } from '@/app/reloadOnNewRelease'
import '@/styles/tokens.css'
import '@/styles/global.css'

reloadOnNewRelease()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
