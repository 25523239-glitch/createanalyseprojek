import { apiRequest } from '../lib/apiClient';
import type { ApiResponse, AuthResponse, User, UserRole } from '../types/api';

export const authService = {
  // `peran` adalah portal yang dipilih pengguna. Backend mencocokkannya dengan peran akun di database
  // dan menjawab 403 ROLE_MISMATCH bila tidak sama. Nilai ini bukan sumber hak akses.
  login(email: string, kata_sandi: string, peran: UserRole) {
    return apiRequest<ApiResponse<AuthResponse>>('/auth/login', {
      method: 'POST',
      body: { email, kata_sandi, peran },
      skipAuth: true,
    });
  },

  register(payload: { nama: string; email: string; kata_sandi: string; peran: 'wisatawan' | 'penyelenggara' }) {
    return apiRequest<ApiResponse<AuthResponse>>('/auth/register', {
      method: 'POST',
      body: payload,
      skipAuth: true,
    });
  },

  me() {
    return apiRequest<ApiResponse<User>>('/auth/me');
  },

  updateProfile(payload: { nama?: string; kata_sandi_lama?: string; kata_sandi_baru?: string }) {
    return apiRequest<ApiResponse<User>>('/auth/me', {
      method: 'PATCH',
      body: payload,
    });
  },
};
