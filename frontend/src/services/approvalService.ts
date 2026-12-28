import { apiRequest } from '../lib/apiClient';
import type { ApiResponse, ApprovalStatus, IzinItem, KerjaSamaItem } from '../types/api';

export interface ApprovalListFilters {
  status?: ApprovalStatus;
  id_event?: number;
  q?: string;
  dari?: string;
  sampai?: string;
  sort?: 'terbaru' | 'terlama';
  limit?: number;
  offset?: number;
}

export const approvalService = {
  submitPermit(eventId: number) {
    return apiRequest<ApiResponse<IzinItem>>(`/events/${eventId}/izin`, {
      method: 'POST',
      body: {},
    });
  },

  listPermits(filters: ApprovalListFilters = {}) {
    return apiRequest<ApiResponse<IzinItem[]>>('/izin', { query: { ...filters } });
  },

  getPermit(id: number) {
    return apiRequest<ApiResponse<IzinItem>>(`/izin/${id}`);
  },

  processPermit(id: number, payload: { status: 'disetujui' | 'ditolak'; catatan?: string }) {
    return apiRequest<ApiResponse<IzinItem>>(`/izin/${id}/proses`, {
      method: 'PATCH',
      body: payload,
    });
  },

  submitCooperation(eventId: number, payload: { jumlah_tiket_diajukan: number; keterangan?: string }) {
    return apiRequest<ApiResponse<KerjaSamaItem>>(`/events/${eventId}/kerja-sama`, {
      method: 'POST',
      body: payload,
    });
  },

  listCooperations(filters: ApprovalListFilters = {}) {
    return apiRequest<ApiResponse<KerjaSamaItem[]>>('/kerja-sama', { query: { ...filters } });
  },

  getCooperation(id: number) {
    return apiRequest<ApiResponse<KerjaSamaItem>>(`/kerja-sama/${id}`);
  },

  processCooperation(id: number, payload: { status: 'disetujui' | 'ditolak' }) {
    return apiRequest<ApiResponse<KerjaSamaItem>>(`/kerja-sama/${id}/proses`, {
      method: 'PATCH',
      body: payload,
    });
  },
};
