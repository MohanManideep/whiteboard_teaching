import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource/caveat/500.css'
import '@fontsource/caveat/700.css'
import '@fontsource/inter/400.css'
import '@fontsource/inter/600.css'
import 'katex/dist/katex.min.css'
import './index.css'
import App from './App.tsx'

// Keeps the app working without internet once it has been opened.
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', async () => {
    try {
      await navigator.serviceWorker.register('./sw.js')
      const { active } = await navigator.serviceWorker.ready
      // The PDF reader comes later, so it never slows the first visit down; not at all when the learner saves data.
      const saving = (navigator as { connection?: { saveData?: boolean } }).connection?.saveData
      if (!saving) setTimeout(() => active?.postMessage('store-the-rest'), 4000)
    } catch {
      // Without it the app simply needs the internet.
    }
  })
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
