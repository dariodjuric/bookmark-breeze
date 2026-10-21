import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import './index.css';

async function start() {
  // Demo mode: open the dev server with "?demo" to show sample bookmarks
  // instead of your real bookmarks. The production build does not include it.
  if (import.meta.env.DEV && new URLSearchParams(location.search).has('demo')) {
    const { installFakeChrome } = await import('./demo/fake-chrome');
    installFakeChrome();
  }

  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <App />
    </StrictMode>
  );
}

start();
