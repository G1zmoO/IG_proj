import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { Provider } from 'react-redux';
import { store } from './store';
import { SocketProvider } from './context/SocketContext';
import App from './App';
import './index.css';

// Provider — даёт всем компонентам доступ к Redux store (useSelector / useDispatch)
// BrowserRouter — включает страницы по адресам (/, /explore, /profile/...)
// SocketProvider — связь с сервером в реальном времени; внутри Provider, потому что ему нужен user
createRoot(document.getElementById('root')).render(
  <StrictMode>
    <Provider store={store}>
      <BrowserRouter>
        <SocketProvider>
          <App />
        </SocketProvider>
      </BrowserRouter>
    </Provider>
  </StrictMode>
);
