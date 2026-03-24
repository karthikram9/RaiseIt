import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.jsx'
import './index.css'
import { AuthProvider } from './context/AuthContext.jsx'
import { Toaster } from 'react-hot-toast'
import axios from 'axios'

// ✅ Environment variable (safe check)
const API = import.meta.env.VITE_API_URL;
if (!API) {
  console.warn('⚠️ VITE_API_URL is not set');
}

// ✅ Global error logging (DO NOT crash UI)
window.onerror = function (msg, url, line) {
  console.error('Global Error:', msg, url, line);
};

// ✅ Axios retry interceptor (handles server wake-up & network issues)
axios.interceptors.response.use(
  response => response,
  async (err) => {
    const config = err.config;

    if (!config) return Promise.reject(err);

    if (config.retryCount === undefined) {
      config.retryCount = 0;
      config.retryMax = 2;
    }

    if (
      config.retryCount < config.retryMax &&
      (err.code === 'ERR_NETWORK' || (err.response && err.response.status >= 500))
    ) {
      config.retryCount += 1;
      await new Promise(resolve => setTimeout(resolve, 2000));
      return axios(config);
    }

    return Promise.reject(err);
  }
);

// ✅ Render App
ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <AuthProvider>
      <>
        <App />
        <Toaster
          position="top-right"
          toastOptions={{
            duration: 4000,
            style: {
              background: '#1e293b',
              color: '#f1f5f9',
              border: '1px solid #334155',
              borderRadius: '12px',
              fontSize: '14px',
            },
            success: { iconTheme: { primary: '#22c55e', secondary: '#fff' } },
            error: { iconTheme: { primary: '#ef4444', secondary: '#fff' } },
          }}
        />
      </>
    </AuthProvider>
  </React.StrictMode>
);