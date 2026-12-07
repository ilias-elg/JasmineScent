import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { RouterProvider } from 'react-router/dom';
import { createBrowserRouter } from 'react-router';
import { Layout } from './Layout.jsx';
import { Customers } from './pages/Customers.jsx';
import { Dashboard } from './pages/Dashboard.jsx';
import { Order } from './pages/Order.jsx';
import { Orders } from './pages/Orders.jsx';
import { ProductEdit } from './pages/ProductEdit.jsx';
import { Products } from './pages/Products.jsx';
import './styles.css';

const router = createBrowserRouter([
  {
    path: '/',
    Component: Layout,
    children: [
      { index: true, Component: Dashboard },
      { path: 'commandes', Component: Orders },
      { path: 'commandes/:id', Component: Order },
      { path: 'produits', Component: Products },
      { path: 'produits/:id', Component: ProductEdit },
      { path: 'clients', Component: Customers },
    ],
  },
]);

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>,
);
