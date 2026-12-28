import { apiRequest } from '../lib/apiClient';
import type { ApiResponse, ExecutiveSummary } from '../types/api';

export interface DashboardFilter {
  dari?: string;
  sampai?: string;
  id_event?: number;
}

export const dashboardService = {
  getExecutiveSummary(filter: DashboardFilter = {}) {
    return apiRequest<ApiResponse<ExecutiveSummary>>('/dashboard/ringkasan-eksekutif', {
      query: { ...filter },
    });
  },

  getEventSummary(filter: DashboardFilter = {}) {
    return apiRequest<
      ApiResponse<
        Array<{
          id_event: number;
          nama_event: string;
          lokasi: string;
          tanggal_mulai: string;
          tanggal_selesai: string;
          tiket_terjual: number;
          pendapatan: number;
        }>
      >
    >('/dashboard/ringkasan-event', { query: { ...filter } });
  },

  getTopEvents(min = 5, filter: DashboardFilter = {}) {
    return apiRequest<ApiResponse<Array<{ id_event: number; nama_event: string; tiket_terjual: number }>>>(
      '/dashboard/event-laris',
      { query: { min, ...filter } },
    );
  },

  getAboveAverageStay(filter: DashboardFilter = {}) {
    return apiRequest<ApiResponse<Array<{ id_event: number; nama_event: string; rata_lama_tinggal: number }>>>(
      '/dashboard/lama-tinggal-di-atas-rata-rata',
      { query: { ...filter } },
    );
  },

  getUnbookedTourists() {
    return apiRequest<ApiResponse<Array<{ id_pengguna: number; nama: string; email: string }>>>(
      '/dashboard/wisatawan-belum-memesan',
    );
  },

  getOrganizerRanking(filter: DashboardFilter = {}) {
    return apiRequest<
      ApiResponse<
        Array<{
          id_pengguna: number;
          penyelenggara: string;
          jumlah_event: number;
          tiket_terjual: number;
          nilai_pesanan: number;
        }>
      >
    >('/dashboard/peringkat-penyelenggara', { query: { ...filter } });
  },
};
