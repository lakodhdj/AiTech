import { createContext, useContext, useEffect, useState } from 'react';
import {
  getCurrentUser,
  login as authLogin,
  logout as authLogout,
  register as authRegister,
} from '../services/authService';

const AuthContext = createContext();

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let isActive = true;

    (async () => {
      const currentUser = await getCurrentUser();
      if (!isActive) {
        return;
      }

      setUser(currentUser);
      setLoading(false);
    })();

    return () => {
      isActive = false;
    };
  }, []);

  const login = async (username, password) => {
    const result = await authLogin(username, password);
    if (result.user) {
      setUser(result.user);
    }
    return result;
  };

  const register = async (username, password) => {
    const result = await authRegister(username, password);
    if (result.user) {
      setUser(result.user);
    }
    return result;
  };

  const logout = async () => {
    await authLogout();
    setUser(null);
  };

  const refreshUser = async () => {
    const currentUser = await getCurrentUser();
    setUser(currentUser);
    return currentUser;
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout, refreshUser }}>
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
