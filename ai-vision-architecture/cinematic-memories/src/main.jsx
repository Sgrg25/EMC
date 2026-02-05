import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import CinematicMemory from './CinematicMemory.jsx'
import './index.css'


createRoot(document.getElementById('root')).render(
  <StrictMode>
    <CinematicMemory />
  </StrictMode>,
)
