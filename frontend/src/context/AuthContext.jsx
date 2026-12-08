import { createContext, useContext, useState } from 'react';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [auth, setAuth] = useState(() => {
    const saved = localStorage.getItem('swiftparcel_auth');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch {
        return { customer: null, token: null, role: null };
      }
    }
    return { customer: null, token: null, role: null };
  });

  const login = ({ customer, token, role }) => {
    const nextAuth = { customer, token, role: role || customer?.role || 'customer' };
    setAuth(nextAuth);
    localStorage.setItem('swiftparcel_auth', JSON.stringify(nextAuth));
  };

  const logout = () => {
    const emptyAuth = { customer: null, token: null, role: null };
    setAuth(emptyAuth);
    localStorage.removeItem('swiftparcel_auth');
  };

  return (
    <AuthContext.Provider value={{ ...auth, login, logout }}>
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
