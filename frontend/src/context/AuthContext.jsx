import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { TOKEN_STORAGE_KEY } from '../api/client.js';
import { fetchCurrentUser, loginUser, registerUser } from '../api/auth.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [booting, setBooting] = useState(true);

  // On first load, validate any stored token against the API.
  useEffect(() => {
    let cancelled = false;
    const token = localStorage.getItem(TOKEN_STORAGE_KEY);
    if (!token) {
      setBooting(false);
      return undefined;
    }
    fetchCurrentUser()
      .then((profile) => {
        if (!cancelled) setUser(profile);
      })
      .catch(() => {
        localStorage.removeItem(TOKEN_STORAGE_KEY);
      })
      .finally(() => {
        if (!cancelled) setBooting(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const value = useMemo(
    () => ({
      user,
      booting,
      async login(credentials) {
        const { user: profile, token } = await loginUser(credentials);
        localStorage.setItem(TOKEN_STORAGE_KEY, token);
        setUser(profile);
        return profile;
      },
      async register(details) {
        const { user: profile, token } = await registerUser(details);
        localStorage.setItem(TOKEN_STORAGE_KEY, token);
        setUser(profile);
        return profile;
      },
      logout() {
        localStorage.removeItem(TOKEN_STORAGE_KEY);
        setUser(null);
      }
    }),
    [user, booting]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used inside <AuthProvider>');
  }
  return context;
}
