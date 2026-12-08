import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { SocketProvider } from './context/SocketContext';
import App from './App';
import './index.css';

// BrowserRouter — включает маршрутизацию по адресам (/, /explore, /profile/...)
// AuthProvider — даёт всем компонентам доступ к текущему пользователю
// SocketProvider — подключение к серверу в реальном времени; внутри AuthProvider, потому что нужен user
createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <SocketProvider>
          <App />
        </SocketProvider>
      </AuthProvider>
    </BrowserRouter>
  </StrictMode>
);
