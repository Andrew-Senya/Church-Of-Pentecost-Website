import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App';
import { AuthProvider } from './context/AuthContext';
import { GooeyToaster } from 'goey-toast';
import 'goey-toast/styles.css';
import './styles.css';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <AuthProvider><App /><GooeyToaster position="top-right" preset="subtle" showProgress closeButton /></AuthProvider>
    </BrowserRouter>
  </React.StrictMode>,
);
