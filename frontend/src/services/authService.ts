import { apiRequest } from '../lib/apiClient';
import type { ApiResponse, AuthResponse, User } from '../types/api';

export const authService = {
  login(email: string, kata_sandi: string) {
    return apiRequest<ApiResponse<AuthResponse>>('/auth/login', {
      method: 'POST',
      body: { email, kata_sandi },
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
