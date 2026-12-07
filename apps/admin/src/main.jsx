import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { RouterProvider } from 'react-router/dom';
import { createBrowserRouter } from 'react-router';
import { Layout } from './Layout.jsx';
import { Content } from './pages/Content.jsx';
import { ContentEdit } from './pages/ContentEdit.jsx';
import { Coupons } from './pages/Coupons.jsx';
import { Customers } from './pages/Customers.jsx';
import { Dashboard } from './pages/Dashboard.jsx';
import { Messages } from './pages/Messages.jsx';
import { Order } from './pages/Order.jsx';
import { Orders } from './pages/Orders.jsx';
import { ProductEdit } from './pages/ProductEdit.jsx';
import { Products } from './pages/Products.jsx';
import { Settings } from './pages/Settings.jsx';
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
      { path: 'contenu', Component: Content },
      { path: 'contenu/:key', Component: ContentEdit },
      { path: 'codes-promo', Component: Coupons },
      { path: 'messages', Component: Messages },
      { path: 'reglages', Component: Settings },
    ],
  },
]);

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>,
);
