import { createContext, useContext, useEffect, useState } from 'react';
import * as api from '../services/api';

const Ctx = createContext(null);
export const useAuth = () => useContext(Ctx);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('hr_user'));
    } catch {
      return null;
    }
  });
  const [loading, setLoading] = useState(() => Boolean(localStorage.getItem('hr_token')) && !api.USE_MOCK);

  useEffect(() => {
    const token = localStorage.getItem('hr_token');
    if (!token || api.USE_MOCK) {
      setLoading(false);
      return;
    }
    let active = true;
    api
      .getMe()
      .then((me) => {
        if (!active || !me) return;
        localStorage.setItem('hr_user', JSON.stringify(me));
        setUser(me);
      })
      .catch((err) => {
        if (!active) return;
        if (err?.status === 401) {
          localStorage.removeItem('hr_token');
          localStorage.removeItem('hr_user');
          setUser(null);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const save = ({ token, user: nextUser }) => {
    localStorage.setItem('hr_token', token);
    localStorage.setItem('hr_user', JSON.stringify(nextUser));
    setUser(nextUser);
  };

  const login = async (creds) => save(await api.login(creds));
  const register = async (creds) => save(await api.register(creds));

  const updateUser = (nextUser) => {
    localStorage.setItem('hr_user', JSON.stringify(nextUser));
    setUser(nextUser);
  };

  const logout = () => {
    localStorage.removeItem('hr_token');
    localStorage.removeItem('hr_user');
    setUser(null);
  };

  return (
    <Ctx.Provider value={{ user, loading, login, register, logout, updateUser }}>
      {children}
    </Ctx.Provider>
  );
}
