import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { appConfig } from './config/appConfig';
import App from './App';
import './index.css';

// Sync browser tab title with central configuration
document.title = appConfig.appName;

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
