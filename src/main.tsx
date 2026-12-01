import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import '@fontsource/inter/latin-400.css';
import '@fontsource/inter/latin-500.css';
import '@fontsource/inter/latin-600.css';
import '@fontsource/inter/latin-700.css';
import '@fontsource/playfair-display/latin-500.css';
import '@fontsource/playfair-display/latin-600.css';
import { StoreProvider } from './store';
import { App } from './App';
import './styles.css';
import './privacy.css';
import './figma-theme.css';
import './improvements.css';
import { initializeNative } from './native';

void initializeNative().catch(() => { /* O aplicativo continua sem integração de compartilhamento. */ });

ReactDOM.createRoot(document.getElementById('root')!).render(<React.StrictMode><BrowserRouter><StoreProvider><App/></StoreProvider></BrowserRouter></React.StrictMode>);
