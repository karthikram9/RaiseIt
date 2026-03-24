import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.jsx'
import './index.css'
import { AuthProvider } from './context/AuthContext.jsx'
import { Toaster } from 'react-hot-toast'
import axios from 'axios'

const API = import.meta.env.VITE_API_URL;
if (!API) throw new Error('Missing VITE_API_URL');

window.onerror = function () {
  document.body.innerHTML = "<h1 style='padding:40px; color:white; background:#020817; height:100vh; font-family:sans-serif;'>System Error. Please refresh the page to wake up the server.</h1>";
};

axios.interceptors.response.use(undefined, async (err) => {
  const config = err.config;
  if (!config) return Promise.reject(err);
  if (config.retryCount === undefined) {
    config.retryCount = 0;
    config.retryMax = 2;
  }
  if (config.retryCount < config.retryMax && (!err.response || err.response.status >= 500 || err.code === 'ERR_NETWORK')) {
    config.retryCount += 1;
    await new Promise(r => setTimeout(r, 2000));
    return axios(config);
  }
  return Promise.reject(err);
});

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
            error:   { iconTheme: { primary: '#ef4444', secondary: '#fff' } },
          }}
        />
      </>
    </AuthProvider>
  </React.StrictMode>,
)
