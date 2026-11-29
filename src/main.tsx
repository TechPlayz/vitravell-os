import { createRoot } from 'react-dom/client'
import { Desktop } from './desktop/Desktop'
import './design/tokens.css'
import './design/materials.css'

createRoot(document.getElementById('root')!).render(<Desktop />)
