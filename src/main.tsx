import { createRoot } from 'react-dom/client'
import App from './App.tsx'
import './styles.css'
import './ui/reading.css'
import './ui/sheets.css'
import './ui/workspace.css'
import './ui/present.css'
import './scene/atlas.css'

createRoot(document.getElementById('root')!).render(<App />)
