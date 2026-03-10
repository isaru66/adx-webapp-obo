import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import { initializeMsal } from './services/authService';
import './index.css';

// Initialize MSAL and render app
initializeMsal().then((msalInstance) => {
  const root = ReactDOM.createRoot(document.getElementById('root'));
  root.render(
    <React.StrictMode>
      <App msalInstance={msalInstance} />
    </React.StrictMode>
  );
}).catch((error) => {
  console.error('Failed to initialize MSAL:', error);
  document.getElementById('root').innerHTML = `
    <div style="padding: 2rem; text-align: center; color: #dc3545;">
      <h2>Initialization Error</h2>
      <p>Failed to initialize authentication. Please check your configuration.</p>
      <pre style="text-align: left; background: #f5f5f5; padding: 1rem; border-radius: 4px;">${error.message}</pre>
    </div>
  `;
});
