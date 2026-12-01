import React from 'react';
import ReactDOM from 'react-dom/client';
import { Capacitor } from '@capacitor/core';
import '@fontsource/inter/latin-400.css';
import '@fontsource/inter/latin-500.css';
import '@fontsource/inter/latin-600.css';
import '@fontsource/inter/latin-700.css';
import '@fontsource/playfair-display/latin-500.css';
import '@fontsource/playfair-display/latin-600.css';
import './styles.css';
import './privacy.css';
import './figma-theme.css';
import './improvements.css';
import { appRuntimeAllowed } from './runtime';

if (appRuntimeAllowed(Capacitor.getPlatform())) {
  void import('./bootstrap').then(({ mountApp }) => mountApp());
} else {
  // Nem o cliente Auth nem o store são inicializados no navegador em produção.
  ReactDOM.createRoot(document.getElementById('root')!).render(<React.StrictMode><main className="login-page"><section className="auth-card"><h1>Disponível no aplicativo Android</h1><p>Abra o Rosalie pelo APK instalado. Esta versão não oferece acesso pelo navegador.</p></section></main></React.StrictMode>);
}
