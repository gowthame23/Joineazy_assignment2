import React, { createContext, useContext, useState, useEffect } from 'react';
import { api } from '../api/client';
import {
  getToken,
  getSavedUser,
  saveSession,
  updateSavedUser,
  clearSession,
} from '../utils/session';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(getSavedUser);
  const [token, setToken] = useState(getToken);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function verifyAuth() {
      if (token) {
        try {
          const res = await api.get('/api/auth/me');
          setUser(res.user);
          updateSavedUser(res.user);
        } catch (err) {
          console.error('Session verification failed:', err);
          // Only a rejected token ends the session. A network error or a server
          // that is still waking up keeps the user logged in with the saved profile.
          if (err.status === 401) {
            logout();
          }
        }
      }
      setLoading(false);
    }
    verifyAuth();
  }, [token]);

  // remember = false keeps the login only until the browser is closed
  const login = (newToken, newUser, remember = true) => {
    saveSession(newToken, newUser, remember);
    setToken(newToken);
    setUser(newUser);
  };

  const register = (newToken, newUser) => {
    login(newToken, newUser, true);
  };

  const logout = () => {
    clearSession();
    setToken(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, token, loading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
