import React from 'react'
import ReactDOM from 'react-dom/client'
import { App } from '@/App.jsx'
import { AppProviders } from '@/app/providers.jsx'
import '@/styles/globals.css'
import '@/styles/solar-horizon.css'
import '@/styles/marketplace.css'
import '@/styles/auth.css'
import '@/styles/dashboard.css'

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <AppProviders>
      <App />
    </AppProviders>
  </React.StrictMode>,
)
