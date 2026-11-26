import React from 'react';
import { BrowserRouter } from 'react-router-dom';
import AppRouter from './router/AppRouter';
import OfflineProvider from './components/common/OfflineProvider';
import { ConnectivityProvider } from './context/ConnectivityContext';

function App() {
  return (
    <OfflineProvider>
      <ConnectivityProvider>
        <BrowserRouter>
          <AppRouter />
        </BrowserRouter>
      </ConnectivityProvider>
    </OfflineProvider>
  );
}

export default App;
