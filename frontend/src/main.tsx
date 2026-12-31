import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './app/App'
import './integrations/produckWidget'
import './styles/tokens.css'
import './styles/global.css'
import './styles/shell.css'
import './styles/workbench.css'
import './styles/decision.css'
import './styles/atelier.css'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
