import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { StoreProvider } from './store';
import { App } from './App';
import { initializeNative } from './native';

export function mountApp() {
  void initializeNative().catch(() => { /* Compartilhamento pode ficar indisponível; não afeta o login. */ });
  ReactDOM.createRoot(document.getElementById('root')!).render(<React.StrictMode><BrowserRouter><StoreProvider><App/></StoreProvider></BrowserRouter></React.StrictMode>);
}
