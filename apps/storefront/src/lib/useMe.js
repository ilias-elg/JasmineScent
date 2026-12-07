// Who is signed in. Asked from the browser only, so server-rendered pages stay the same for everyone.
import { useEffect, useState } from 'react';
import { api } from './api.js';

export function useMe() {
  const [state, setState] = useState({ loading: true, user: null });
  useEffect(() => {
    let current = true;
    api
      .get('/auth/me')
      .then(({ data }) => current && setState({ loading: false, user: data.user }))
      .catch(() => current && setState({ loading: false, user: null }));
    return () => {
      current = false;
    };
  }, []);
  return { ...state, setUser: (user) => setState({ loading: false, user }) };
}
