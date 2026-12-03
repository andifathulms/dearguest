import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.jsx'
import { startErrorTracking } from './observability.js'
import { startEarly } from './utils/earlyInvitation.js'
import './fonts/legacy.css'
import './ui.css'
import './index.css'
// The brand system loads with the entry, so it always comes before a page's
// own CSS. Imported only from lazy pages, the production build split it into
// a chunk that loaded after the page's file and won every equal-specificity
// tie (the landing hero's phones went full width).
import './brand/brand.css'

// A guest opening an invitation: ask for it, and fetch the page's code and the
// shared theme code, all at once, instead of one after another (a phone on 4G
// waits a round trip for each). React.lazy reuses these same imports.
// (The API base is read here, not from api/client.js, to keep axios out of
// the entry chunk.)
if (startEarly(import.meta.env.VITE_API_URL || '/api')) {
  import('./pages/InvitationPage.jsx')
  import('./themes/packs/_system/PackTheme.jsx')
}

startErrorTracking()

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)
