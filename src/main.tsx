import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import { registerSW } from './registerServiceWorker';
import { DeletePermissionModalHost } from './components/DeletePermissionModal';
import { AppUpdateBanner } from './components/AppUpdateBanner';

registerSW();

if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e: Event) => {
    e.preventDefault();
    (window as any).__deferredPWAInstallPrompt = e;
    window.dispatchEvent(new Event('pwa-installable'));
  });
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
    <DeletePermissionModalHost />
    <AppUpdateBanner />
  </StrictMode>,
);

