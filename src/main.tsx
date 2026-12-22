import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import { initDistrictSrc } from './lib/district'
import './index.css'

// District challenge links (?src=taipo / ?src=tst): remember src for this session and,
// on the initial landing only, skip the gate and open 30秒小修煉 directly.
const landingSrc = initDistrictSrc()
if (landingSrc) {
  const path = (window.location.hash.replace(/^#/, '').split('?')[0] || '/').replace(/\/+$/, '')
  if (path === '') window.location.replace(`${window.location.pathname}${window.location.search}#/drill`)
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
