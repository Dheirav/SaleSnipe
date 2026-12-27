import React, { createContext, useContext, useEffect, useState } from 'react';
import { api, token, User } from './api';

interface Auth {
  user: User | null;
  ready: boolean;
  signIn: (path: 'login' | 'register', body: object) => Promise<void>;
  signOut: () => void;
}
const Context = createContext<Auth>(null as unknown as Auth);
export const useAuth = () => useContext(Context);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [ready, setReady] = useState(!token.get());

  useEffect(() => {
    if (!token.get()) return;
    api<{ user: User }>('/auth/me')
      .then((r) => setUser(r.user))
      .catch(() => token.clear())
      .finally(() => setReady(true));
  }, []);

  const signIn: Auth['signIn'] = async (path, body) => {
    const r = await api<{ token: string; user: User }>(`/auth/${path}`, 'POST', body);
    token.set(r.token);
    setUser(r.user);
  };
  const signOut = () => { token.clear(); setUser(null); };

  return <Context.Provider value={{ user, ready, signIn, signOut }}>{children}</Context.Provider>;
}
