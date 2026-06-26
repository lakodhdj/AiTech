import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { ThemeProvider } from './contexts/ThemeContext.jsx'
import './index.css'
import App from './App.jsx'

const initialTheme = (() => {
  try {
    return localStorage.getItem('aiCodeCoach.theme') === 'dark' ? 'dark' : 'light'
  } catch {
    return 'light'
  }
})()
document.documentElement.setAttribute('data-theme', initialTheme)

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <ThemeProvider>
      <App />
    </ThemeProvider>
  </StrictMode>,
)
