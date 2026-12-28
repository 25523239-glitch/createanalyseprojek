import { apiRequest } from '../lib/apiClient';
import type { ApiResponse, ApprovalStatus, EventItem, OrganizerSummary, PemesanTiketItem } from '../types/api';

export interface EventListFilters {
  q?: string;
  lokasi?: string;
  id_penyelenggara?: number;
  dari?: string;
  sampai?: string;
  harga_min?: number;
  harga_maks?: number;
  status_waktu?: 'akan_datang' | 'berlangsung' | 'selesai';
  status_izin?: ApprovalStatus | 'draft';
  status_kerja_sama?: ApprovalStatus | 'belum';
  status_evaluasi?: 'belum' | 'sudah';
  hanya_bisa_dipesan?: 'true' | 'false';
  scope?: 'publik' | 'saya' | 'semua';
  sort?: 'tanggal_asc' | 'tanggal_desc' | 'harga_asc' | 'harga_desc' | 'populer' | 'terbaru';
  limit?: number;
  offset?: number;
}

export interface EventFormPayload {
  nama_event: string;
  deskripsi?: string | null;
  lokasi: string;
  tanggal_mulai: string;
  tanggal_selesai: string;
  harga_tiket: number;
}

export const eventService = {
  list(filters: EventListFilters = {}) {
    return apiRequest<ApiResponse<EventItem[]>>('/events', {
      query: { ...filters },
    });
  },

  getById(id: number | string) {
    return apiRequest<ApiResponse<EventItem>>(`/events/${id}`);
  },

  create(payload: EventFormPayload) {
    return apiRequest<ApiResponse<EventItem>>('/events', {
      method: 'POST',
      body: payload,
    });
  },

  update(id: number, payload: Partial<EventFormPayload>) {
    return apiRequest<ApiResponse<EventItem>>(`/events/${id}`, {
      method: 'PATCH',
      body: payload,
    });
  },

  remove(id: number) {
    return apiRequest<void>(`/events/${id}`, {
      method: 'DELETE',
    });
  },

  getOrders(
    eventId: number,
    params: {
      q?: string;
      dari?: string;
      sampai?: string;
      sort?: 'tanggal_desc' | 'tanggal_asc' | 'jumlah_desc' | 'total_desc';
      limit?: number;
      offset?: number;
    } = {},
  ) {
    return apiRequest<ApiResponse<PemesanTiketItem[]>>(`/events/${eventId}/tiket`, {
      query: params,
    });
  },

  getOrganizerOrders(
    params: {
      id_event?: number;
      q?: string;
      dari?: string;
      sampai?: string;
      sort?: 'tanggal_desc' | 'tanggal_asc' | 'jumlah_desc' | 'total_desc';
      limit?: number;
      offset?: number;
    } = {},
  ) {
    return apiRequest<ApiResponse<PemesanTiketItem[]>>('/penyelenggara/tiket', {
      query: params,
    });
  },

  getOrganizerSummary() {
    return apiRequest<ApiResponse<OrganizerSummary>>('/penyelenggara/ringkasan');
  },
};
