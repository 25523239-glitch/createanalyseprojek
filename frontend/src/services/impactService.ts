import { apiRequest } from '../lib/apiClient';
import type { ApiResponse, DataDampakItem } from '../types/api';

export interface ImpactCreatePayload {
  id_event: number;
  tanggal_catat: string;
  jumlah_pengunjung: number;
  lama_tinggal_hari: number;
  pengeluaran_rata_rata: number;
  persepsi_warga_persen?: number | null;
  sumber_data?: string;
}

export const impactService = {
  listEventsWithoutData() {
    return apiRequest<ApiResponse<Array<{ id_event: number; nama_event: string }>>>('/dampak/event-tanpa-data');
  },

  list(filters: { id_event?: number; limit?: number; offset?: number } = {}) {
    return apiRequest<ApiResponse<DataDampakItem[]>>('/dampak', { query: filters });
  },

  getById(id: number) {
    return apiRequest<ApiResponse<DataDampakItem>>(`/dampak/${id}`);
  },

  create(payload: ImpactCreatePayload) {
    return apiRequest<ApiResponse<DataDampakItem>>('/dampak', {
      method: 'POST',
      body: payload,
    });
  },

  update(id: number, payload: Partial<Omit<ImpactCreatePayload, 'id_event'>>) {
    return apiRequest<ApiResponse<DataDampakItem>>(`/dampak/${id}`, {
      method: 'PATCH',
      body: payload,
    });
  },

  remove(id: number) {
    return apiRequest<void>(`/dampak/${id}`, { method: 'DELETE' });
  },
};
