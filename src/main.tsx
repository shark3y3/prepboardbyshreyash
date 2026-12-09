import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { LazyMotion, domMax } from 'motion/react';
import App from './App';
import { BootScreen } from './components/BootScreen';
import './styles.css';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <BrowserRouter>
      <LazyMotion features={domMax} strict>
        <BootScreen>
          <App />
        </BootScreen>
      </LazyMotion>
    </BrowserRouter>
  </React.StrictMode>,
);

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch((error: unknown) => {
      console.error('Prepboard offline support could not be registered.', error);
    });
  });
}
