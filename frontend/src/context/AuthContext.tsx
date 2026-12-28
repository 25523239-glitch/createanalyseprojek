import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { ApiError, getStoredToken, onUnauthorized, setStoredToken } from '../lib/apiClient';
import { authService } from '../services/authService';
import type { User, UserRole } from '../types/api';

interface LoginOptions {
  // Dipanggil setelah respons diterima. Bila false (mis. pengguna sudah berpindah portal), sesi tidak dibuat.
  isCurrent?: () => boolean;
}

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  sessionExpired: boolean;
  justLoggedOut: boolean;
  clearSessionExpired: () => void;
  login: (email: string, kataSandi: string, peran: UserRole, options?: LoginOptions) => Promise<User | null>;
  register: (payload: {
    nama: string;
    email: string;
    kata_sandi: string;
    peran: 'wisatawan' | 'penyelenggara';
  }) => Promise<User>;
  refreshUser: () => Promise<void>;
  setUser: (user: User | null) => void;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState<boolean>(Boolean(getStoredToken()));
  const [sessionExpired, setSessionExpired] = useState(false);
  const [justLoggedOut, setJustLoggedOut] = useState(false);

  const loadCurrentUser = useCallback(async () => {
    const token = getStoredToken();
    if (!token) {
      setUser(null);
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const res = await authService.me();
      setUser(res.data);
      setSessionExpired(false);
    } catch {
      setStoredToken(null);
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadCurrentUser();
    const unsub = onUnauthorized(() => {
      setUser(null);
      setSessionExpired(true);
    });
    return unsub;
  }, [loadCurrentUser]);

  useEffect(() => {
    if (!justLoggedOut) return;
    const timer = window.setTimeout(() => setJustLoggedOut(false), 200);
    return () => window.clearTimeout(timer);
  }, [justLoggedOut]);

  const login = useCallback(async (email: string, kataSandi: string, peran: UserRole, options?: LoginOptions) => {
    const res = await authService.login(email, kataSandi, peran);

    // Lapisan pertahanan tambahan: token tidak pernah disimpan bila peran akun berbeda dari portal yang dipilih.
    if (res.data.pengguna.peran !== peran) {
      throw new ApiError(
        403,
        'Akun Anda tidak sesuai dengan portal yang dipilih. Silakan pilih portal yang sesuai dengan peran akun Anda.',
        'ROLE_MISMATCH',
      );
    }
    // Respons usang (portal sudah diganti saat menunggu) tidak boleh membuat sesi atau mengalihkan halaman.
    if (options?.isCurrent && !options.isCurrent()) {
      return null;
    }

    setStoredToken(res.data.token);
    setUser(res.data.pengguna);
    setSessionExpired(false);
    setJustLoggedOut(false);
    return res.data.pengguna;
  }, []);

  const register = useCallback(
    async (payload: { nama: string; email: string; kata_sandi: string; peran: 'wisatawan' | 'penyelenggara' }) => {
      const res = await authService.register(payload);
      setStoredToken(res.data.token);
      setUser(res.data.pengguna);
      setSessionExpired(false);
      setJustLoggedOut(false);
      return res.data.pengguna;
    },
    [],
  );

  const logout = useCallback(() => {
    setStoredToken(null);
    setJustLoggedOut(true);
    setUser(null);
    setSessionExpired(false);
  }, []);

  const clearSessionExpired = useCallback(() => setSessionExpired(false), []);

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        sessionExpired,
        justLoggedOut,
        clearSessionExpired,
        login,
        register,
        refreshUser: loadCurrentUser,
        setUser,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth harus dipanggil di dalam AuthProvider');
  return ctx;
}
