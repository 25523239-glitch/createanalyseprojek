import { apiRequest } from '../lib/apiClient';
import type { ApiResponse, TiketItem } from '../types/api';

export const ticketService = {
  book(payload: { id_event: number; jumlah: number }, idempotencyKey?: string) {
    return apiRequest<ApiResponse<TiketItem>>('/tiket', {
      method: 'POST',
      body: payload,
      headers: idempotencyKey ? { 'Idempotency-Key': idempotencyKey } : undefined,
    });
  },

  listMine(params: { limit?: number; offset?: number } = {}) {
    return apiRequest<ApiResponse<TiketItem[]>>('/tiket/saya', { query: params });
  },

  getById(id: number | string) {
    return apiRequest<ApiResponse<TiketItem>>(`/tiket/${id}`);
  },
};
