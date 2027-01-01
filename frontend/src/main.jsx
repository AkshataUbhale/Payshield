import React from 'react'
import ReactDOM from 'react-dom/client'
import { Buffer } from 'buffer'

if (typeof window !== 'undefined') {
  window.global = window.global || window;
  window.Buffer = window.Buffer || Buffer;
}
import App from './App.jsx'
import './index.css'

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)
