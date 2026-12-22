import { createContext, useContext, useEffect, useState } from 'react';

const API = import.meta.env.VITE_API_URL || '/api';
const AuthContext = createContext(null);

async function request(path, options = {}) {
  const formData = options.body instanceof FormData;
  const response = await fetch(`${API}${path}`, { credentials: 'include', ...options, headers: { ...(formData ? {} : { 'Content-Type': 'application/json' }), ...options.headers } });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.message || 'Something went wrong.');
  return data;
}

export function AuthProvider({ children }) {
  const [member, setMember] = useState(null);
  const [loading, setLoading] = useState(true);
  useEffect(() => { request('/auth/me').then(data => setMember(data.member)).catch(() => setMember(null)).finally(() => setLoading(false)); }, []);
  const login = async values => { const data = await request('/auth/login', { method: 'POST', body: JSON.stringify(values) }); setMember(data.member); return data.member; };
  const register = async values => { const data = await request('/auth/register', { method: 'POST', body: JSON.stringify(values) }); setMember(data.member); return data.member; };
  const logout = async () => { await request('/auth/logout', { method: 'POST' }); setMember(null); };
  return <AuthContext.Provider value={{ member, loading, login, register, logout, request }}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
