import { useEffect, useState } from 'react';
import { NavLink, Outlet } from 'react-router';
import { api } from './api.js';

const LINKS = [
  ['/', 'Tableau de bord'],
  ['/commandes', 'Commandes'],
  ['/produits', 'Produits'],
  ['/clients', 'Clients'],
  ['/contenu', 'Contenu'],
  ['/codes-promo', 'Codes promo'],
  ['/messages', 'Messages'],
  ['/reglages', 'Réglages'],
];

function SignIn({ user, onSignOut }) {
  const [providers, setProviders] = useState({ google: false, github: false });
  useEffect(() => {
    api
      .get('/auth/providers')
      .then(({ data }) => setProviders(data))
      .catch(() => {});
  }, []);
  return (
    <main className="mx-auto max-w-md px-6 py-24 text-center">
      <h1 className="text-5xl">Administration</h1>
      {user ? (
        <>
          <p className="mt-6">Le compte {user.email} n’a pas accès à l’administration.</p>
          <button type="button" className="btn mt-6" onClick={onSignOut}>
            Se déconnecter
          </button>
        </>
      ) : providers.google || providers.github ? (
        <div className="mt-8 flex flex-col items-center gap-3">
          {providers.google && (
            <a href="/api/auth/google?app=admin" className="btn">
              Continuer avec Google
            </a>
          )}
          {providers.github && (
            <a href="/api/auth/github?app=admin" className="btn">
              Continuer avec GitHub
            </a>
          )}
        </div>
      ) : (
        <p className="mt-6 font-semibold">La connexion n’est pas encore configurée sur le serveur.</p>
      )}
    </main>
  );
}

export function Layout() {
  const [session, setSession] = useState({ loading: true, user: null });
  useEffect(() => {
    api
      .get('/auth/me')
      .then(({ data }) => setSession({ loading: false, user: data.user }))
      .catch(() => setSession({ loading: false, user: null }));
  }, []);

  async function signOut() {
    await api.post('/auth/logout').catch(() => {});
    setSession({ loading: false, user: null });
  }

  if (session.loading) return null;
  // The server refuses every admin request on its own; this only chooses what to show.
  if (session.user?.role !== 'admin') return <SignIn user={session.user} onSignOut={signOut} />;

  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[15rem_1fr]">
      <aside className="bg-charcoal text-ivory lg:min-h-dvh">
        <p className="px-5 py-4 font-display text-3xl italic">Ilamine Scent</p>
        <nav aria-label="Administration">
          <ul className="flex overflow-x-auto lg:block">
            {LINKS.map(([to, label]) => (
              <li key={to}>
                <NavLink
                  to={to}
                  end={to === '/'}
                  className={({ isActive }) =>
                    `block px-5 py-3 font-medium whitespace-nowrap ${isActive ? 'bg-ivory text-charcoal' : 'hover:text-champagne'}`
                  }
                >
                  {label}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
        <div className="border-t border-ivory/30 px-5 py-4">
          <p className="text-sm break-all">{session.user.email}</p>
          <button type="button" className="mt-2 cursor-pointer font-semibold underline" onClick={signOut}>
            Se déconnecter
          </button>
        </div>
      </aside>
      <main className="min-w-0 p-5 lg:p-8">
        <Outlet />
      </main>
    </div>
  );
}
