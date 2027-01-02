import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
// Subsetted fonts only: Latin for Mona Sans/Playfair/Inter (prices),
// Arabic+Latin for IBM Plex Sans Arabic. The default imports would also
// ship Cyrillic/Greek/Vietnamese subsets the site never uses.
import '@fontsource/mona-sans/latin-400.css'
import '@fontsource/mona-sans/latin-500.css'
import '@fontsource/mona-sans/latin-600.css'
import '@fontsource/mona-sans/latin-700.css'
import '@fontsource/inter/latin-400.css'
import '@fontsource/inter/latin-500.css'
import '@fontsource/inter/latin-600.css'
import '@fontsource/inter/latin-700.css'
import '@fontsource/playfair-display/latin-500.css'
import '@fontsource/playfair-display/latin-600.css'
import '@fontsource/playfair-display/latin-700.css'
import '@fontsource/ibm-plex-sans-arabic/arabic-400.css'
import '@fontsource/ibm-plex-sans-arabic/arabic-500.css'
import '@fontsource/ibm-plex-sans-arabic/arabic-600.css'
import '@fontsource/ibm-plex-sans-arabic/arabic-700.css'
import '@fontsource/ibm-plex-sans-arabic/latin-400.css'
import '@fontsource/ibm-plex-sans-arabic/latin-500.css'
import '@fontsource/ibm-plex-sans-arabic/latin-600.css'
import '@fontsource/ibm-plex-sans-arabic/latin-700.css'
import './index.css'
import App from './App.jsx'

const githubPagesRoute = new URLSearchParams(window.location.search).get('p')
// Only restore same-site absolute paths from the GitHub Pages 404 redirect;
// reject protocol-relative/backslash values so ?p= cannot bounce off-site.
if (
  githubPagesRoute &&
  githubPagesRoute.startsWith('/') &&
  !githubPagesRoute.startsWith('//') &&
  !githubPagesRoute.includes('\\')
) {
  window.history.replaceState(
    null,
    '',
    `${import.meta.env.BASE_URL.replace(/\/$/, '')}${githubPagesRoute}`,
  )
}

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter basename={import.meta.env.BASE_URL}>
      <App />
    </BrowserRouter>
  </React.StrictMode>,
)

// PWA offline shell (production only). BASE_URL carries the GitHub Pages
// sub-path (/agus-resturant/) so the worker scope matches the deployment.
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register(`${import.meta.env.BASE_URL}sw.js`, { scope: import.meta.env.BASE_URL })
      .catch(() => {
        /* offline shell is an enhancement; the app works without it */
      })
  })
}
