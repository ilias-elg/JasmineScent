import { formatMAD } from '@jasmina/shared';
import { Link } from 'react-router';
import { useData } from '../api.js';
import { Page, Pager, SearchBox, useListQuery } from '../ui.jsx';

export function Products() {
  const [query, setQuery] = useListQuery();
  const { data, error } = useData('/admin/products', query);
  return (
    <Page
      title="Produits"
      error={error}
      actions={
        <Link to="/produits/nouveau" className="btn">
          Nouveau produit
        </Link>
      }
    >
      <div className="mb-4 flex">
        <SearchBox value={query.q ?? ''} onSearch={(q) => setQuery({ q })} placeholder="Nom, marque, note" />
      </div>
      {data && (
        <div className="card overflow-x-auto p-0">
          <table>
            <thead>
              <tr>
                <th>Produit</th>
                <th>À partir de</th>
                <th>Stock</th>
                <th>État</th>
              </tr>
            </thead>
            <tbody>
              {data.items.map((product) => (
                <tr key={product.id}>
                  <td>
                    <Link to={`/produits/${product.id}`} className="flex items-center gap-3">
                      {product.image && <img src={product.image} alt="" className="size-12 object-cover" />}
                      <span>
                        <span className="font-semibold underline">{product.name}</span>
                        <span className="block text-sm">{product.brandName}</span>
                      </span>
                    </Link>
                  </td>
                  <td className="whitespace-nowrap">{formatMAD(product.minPriceCents)}</td>
                  <td>
                    <strong>{product.stock}</strong>
                    {product.placeholder && <span className="block text-sm">provisoire</span>}
                  </td>
                  <td>
                    {product.active ? 'En ligne' : 'Masqué'}
                    {product.featured && <span className="block text-sm">À la une</span>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <Pager page={data?.page} pages={data?.pages} query={query} />
    </Page>
  );
}
