import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import type { User } from 'firebase/auth';
import { App } from './App';
import { AppShell } from './components/AppShell';
import { registerServiceWorker } from './pwa/registerServiceWorker';
import { Crash } from './eco/Crash';
import { watchFaults } from './eco/faults';
import './styles.css';
import './look.css';

const container = document.getElementById('root');

if (!container) {
  throw new Error('No #root element found in index.html.');
}

/**
 * `npm run dev` then `/?preview` draws the screens without signing in, for a look at the layout. The pretend user can read
 * and write nothing (the rules refuse it). `DEV` is a compile-time constant, so a production build has none of this.
 */
const previewing = import.meta.env.DEV && window.location.search === '?preview';

watchFaults('guitar');
createRoot(container).render(
  <StrictMode>
    <Crash>
    {previewing ? <AppShell user={{ uid: 'preview', displayName: 'Preview', email: null, photoURL: null } as User} /> : <App />}
    </Crash>
  </StrictMode>,
);

registerServiceWorker();
