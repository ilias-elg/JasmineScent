import { StrictMode } from 'react';
import { hydrateRoot } from 'react-dom/client';
import { UNSAFE_ErrorResponseImpl as ErrorResponse, createBrowserRouter } from 'react-router';
import { RouterProvider } from 'react-router/dom';
import { App } from './App.jsx';
import { localeFromPath } from './i18n/index.js';
import { routes } from './routes/index.jsx';
import './styles/index.css';

const data = window.__DATA__ ?? {};
const errors = data.errors
  ? Object.fromEntries(
      Object.entries(data.errors).map(([id, e]) => [id, new ErrorResponse(e.status, '', null)]),
    )
  : undefined;
const router = createBrowserRouter(routes, {
  hydrationData: { loaderData: data.loaderData, errors },
});

hydrateRoot(
  document.getElementById('root'),
  <StrictMode>
    <App lang={localeFromPath(window.location.pathname)}>
      <RouterProvider router={router} />
    </App>
  </StrictMode>,
);
