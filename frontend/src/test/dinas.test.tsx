import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import App from '../App';
import { AuthProvider } from '../context/AuthContext';
import { ToastProvider } from '../context/ToastContext';
import { setStoredToken } from '../lib/apiClient';
import type { DataDampakItem, EventItem, ExecutiveSummary, IzinItem, User } from '../types/api';
import { buildCsvContent } from '../utils/csv';

const STAF_USER: User = {
  id_pengguna: 4,
  nama: 'Rani Staf Dinas',
  email: 'rani@dinpar.id',
  peran: 'staf',
};

const KEPALA_USER: User = {
  id_pengguna: 6,
  nama: 'Hartono Kepala Dinas',
  email: 'hartono@dinpar.id',
  peran: 'kepala',
};

const PERMIT_PENDING: IzinItem = {
  id_izin: 6,
  id_event: 5,
  id_pemroses: null,
  tanggal_pengajuan: '2026-11-05',
  status: 'diajukan',
  catatan: null,
  tanggal_diproses: null,
  nama_event: 'Pasar Kangen Jogja',
  deskripsi: 'Kuliner nostalgia Yogyakarta.',
  lokasi: 'Taman Budaya Yogyakarta',
  tanggal_mulai: '2026-12-18',
  tanggal_selesai: '2026-12-20',
  harga_tiket: 0,
  id_penyelenggara: 3,
  penyelenggara: 'Panitia Sekaten',
  email_penyelenggara: 'sekaten@kraton.id',
  diproses_oleh: null,
};

const IMPACT_ITEM: DataDampakItem = {
  id_dampak: 1,
  id_event: 1,
  id_pencatat: 4,
  tanggal_catat: '2026-09-10',
  jumlah_pengunjung: 390000,
  lama_tinggal_hari: 4.08,
  pengeluaran_rata_rata: 9520000,
  persepsi_warga_persen: 55,
  sumber_data: 'brief MPTI',
  nama_event: 'ARTJOG 2026',
  lokasi: 'Jogja National Museum',
  tanggal_mulai: '2026-06-01',
  tanggal_selesai: '2026-09-01',
  penyelenggara: 'Panitia ARTJOG',
  pencatat: 'Rani Staf Dinas',
};

const EXEC_SUMMARY: ExecutiveSummary = {
  event: {
    total_event: 5,
    total_penyelenggara: 3,
    penyelenggara_aktif: 3,
    berizin_disetujui: 4,
    belum_berizin: 1,
    akan_datang: 0,
    sedang_berlangsung: 0,
    sudah_selesai: 5,
    sudah_dievaluasi: 4,
    belum_dievaluasi: 1,
  },
  perizinan: { total: 6, diajukan: 1, disetujui: 4, ditolak: 1 },
  kerja_sama: { total: 5, diajukan: 2, disetujui: 2, ditolak: 1, total_kuota_disetujui: 2500 },
  pemesanan_tiket: { total_transaksi: 10, total_tiket_dipesan: 25, nilai_pesanan_bruto: 705000 },
  dampak_pariwisata: {
    jumlah_laporan_dampak: 5,
    total_event_terevaluasi: 4,
    jumlah_event_multi_evaluasi: 1,
    total_pengunjung_terbaru_per_event: 558500,
    total_pengunjung_tercatat: 708500,
    rata_lama_tinggal_hari: 2.6,
    rata_pengeluaran_rupiah: 4104000,
    rata_persepsi_warga_persen: 59.5,
    jumlah_survei_persepsi: 2,
  },
  perbandingan_event: [
    {
      id_event: 1,
      nama_event: 'ARTJOG 2026',
      lokasi: 'Jogja National Museum',
      tanggal_mulai: '2026-06-01',
      tanggal_selesai: '2026-09-01',
      harga_tiket: 50000,
      penyelenggara: 'Panitia ARTJOG',
      status_izin: 'disetujui',
      status_kerja_sama: 'disetujui',
      kuota_tiket: 2000,
      tiket_terjual: 10,
      nilai_pesanan: 500000,
      pengunjung_terbaru: 390000,
      total_pengunjung: 540000,
      rata_lama_tinggal: 3.99,
      rata_pengeluaran: 9310000,
      rata_persepsi_warga: 55,
      jumlah_laporan_dampak: 2,
    },
  ],
  tren_dampak: [
    {
      id_dampak: 1,
      id_event: 1,
      nama_event: 'ARTJOG 2026',
      tanggal_catat: '2026-09-10',
      jumlah_pengunjung: 390000,
      lama_tinggal_hari: 4.08,
      pengeluaran_rata_rata: 9520000,
      persepsi_warga_persen: 55,
      sumber_data: 'brief MPTI',
    },
  ],
  tren_pemesanan: [{ tanggal: '2026-06-05', jumlah_transaksi: 1, tiket_dipesan: 2, nilai_pesanan: 100000 }],
};

const SAMPLE_EVENT: EventItem = {
  id_event: 5,
  nama_event: 'Pasar Kangen Jogja',
  deskripsi: null,
  lokasi: 'Taman Budaya Yogyakarta',
  tanggal_mulai: '2026-12-18',
  tanggal_selesai: '2026-12-20',
  harga_tiket: 0,
  id_penyelenggara: 3,
  penyelenggara: 'Panitia Sekaten',
  status_izin: 'diajukan',
  status_kerja_sama: 'diajukan',
  kuota_tiket: null,
  tiket_terjual: 0,
  sisa_tiket: null,
  jumlah_dampak: 0,
  masih_berlaku: false,
  sedang_berlangsung: false,
  akan_datang: false,
  bisa_dipesan: false,
  status_siklus: 'diajukan',
};

function renderApp(initialPath: string) {
  return render(
    <MemoryRouter initialEntries={[initialPath]}>
      <ToastProvider>
        <AuthProvider>
          <App />
        </AuthProvider>
      </ToastProvider>
    </MemoryRouter>,
  );
}

describe('Phase 5 Staff & Executive Portal Pages', () => {
  afterEach(() => {
    cleanup();
    setStoredToken(null);
    vi.restoreAllMocks();
  });

  it('Staf Manajemen Perizinan mewajibkan alasan saat menolak pengajuan izin', async () => {
    setStoredToken('jwt-staf-4');
    let rejectPayload: Record<string, unknown> | null = null;
    vi.stubGlobal(
      'fetch',
      vi.fn().mockImplementation(async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input);
        if (url.endsWith('/auth/me')) return new Response(JSON.stringify({ data: STAF_USER }), { status: 200 });
        if (init?.method === 'PATCH' && url.includes('/izin/6/proses')) {
          rejectPayload = JSON.parse(String(init.body));
          return new Response(
            JSON.stringify({ data: { ...PERMIT_PENDING, status: 'ditolak', catatan: rejectPayload?.catatan } }),
            { status: 200 },
          );
        }
        if (url.includes('/izin')) {
          return new Response(
            JSON.stringify({ data: [PERMIT_PENDING], meta: { limit: 8, offset: 0, jumlah: 1, total: 1 } }),
            { status: 200 },
          );
        }
        return new Response(JSON.stringify({ data: [] }), { status: 200 });
      }),
    );

    renderApp('/staf/izin');
    expect(await screen.findByText('Pasar Kangen Jogja')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /^Tolak$/i }));
    fireEvent.click(screen.getByRole('button', { name: /Lanjut ke Konfirmasi/i }));
    expect(await screen.findByText(/Alasan penolakan wajib diisi/i)).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/Alasan Penolakan/i), {
      target: { value: 'Denah jalur evakuasi belum lengkap' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Lanjut ke Konfirmasi/i }));
    fireEvent.click(screen.getByRole('button', { name: /Ya, Tolak Izin/i }));

    await waitFor(() => {
      expect(rejectPayload).toEqual({ status: 'ditolak', catatan: 'Denah jalur evakuasi belum lengkap' });
    });
  });

  it('Staf Data Dampak memvalidasi persepsi 0-100 dan nilai negatif sebelum mengirim POST /api/dampak', async () => {
    setStoredToken('jwt-staf-4');
    const fetchMock = vi.fn().mockImplementation(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.endsWith('/auth/me')) return new Response(JSON.stringify({ data: STAF_USER }), { status: 200 });
      if (url.includes('/events')) {
        return new Response(JSON.stringify({ data: [SAMPLE_EVENT], meta: { limit: 100, offset: 0, jumlah: 1, total: 1 } }), {
          status: 200,
        });
      }
      if (url.includes('/dampak')) {
        return new Response(JSON.stringify({ data: [IMPACT_ITEM], meta: { limit: 8, offset: 0, jumlah: 1, total: 1 } }), {
          status: 200,
        });
      }
      return new Response(JSON.stringify({ data: [] }), { status: 200 });
    });
    vi.stubGlobal('fetch', fetchMock);

    renderApp('/staf/dampak');
    expect(await screen.findByText('ARTJOG 2026')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Catat Data Dampak/i }));
    fireEvent.change(screen.getByLabelText(/Pilih Event/i), { target: { value: '5' } });
    fireEvent.change(screen.getByLabelText(/Jumlah Pengunjung/i), { target: { value: '-10' } });
    fireEvent.change(screen.getByLabelText(/Rata-rata Lama Tinggal/i), { target: { value: '1.5' } });
    fireEvent.change(screen.getByLabelText(/Rata-rata Pengeluaran/i), { target: { value: '500000' } });
    fireEvent.change(screen.getByLabelText(/Persepsi Masyarakat/i), { target: { value: '120' } });
    fireEvent.click(screen.getByRole('button', { name: /Simpan Data Dampak/i }));

    expect(await screen.findByText(/Jumlah pengunjung harus bilangan bulat tidak negatif/i)).toBeInTheDocument();
    expect(screen.getByText(/rentang 0–100%/i)).toBeInTheDocument();
    const postCalls = fetchMock.mock.calls.filter(([, init]) => (init as RequestInit | undefined)?.method === 'POST');
    expect(postCalls.length).toBe(0);
  });

  it('Dashboard Kepala Dinas bersifat Read-Only, menampilkan KPI anti double-counting dan tanpa tombol mutasi', async () => {
    setStoredToken('jwt-kepala-6');
    vi.stubGlobal(
      'fetch',
      vi.fn().mockImplementation(async (input: RequestInfo | URL) => {
        const url = String(input);
        if (url.endsWith('/auth/me')) return new Response(JSON.stringify({ data: KEPALA_USER }), { status: 200 });
        if (url.includes('/dashboard/ringkasan-eksekutif')) {
          return new Response(JSON.stringify({ data: EXEC_SUMMARY }), { status: 200 });
        }
        if (url.includes('/dashboard/')) {
          return new Response(JSON.stringify({ data: [] }), { status: 200 });
        }
        if (url.includes('/events')) {
          return new Response(JSON.stringify({ data: [SAMPLE_EVENT], meta: { limit: 100, offset: 0, jumlah: 1, total: 1 } }), {
            status: 200,
          });
        }
        return new Response(JSON.stringify({ data: [] }), { status: 200 });
      }),
    );

    renderApp('/kepala-dinas');
    expect(await screen.findByText(/Akses Eksekutif Read-Only/i)).toBeInTheDocument();
    expect(await screen.findByText('558.500')).toBeInTheDocument();
    expect(screen.getByText(/Anti Double-Counting Pengunjung/i)).toBeInTheDocument();
    expect(screen.getAllByText(/tanpa dikalikan lama tinggal/i).length).toBeGreaterThan(0);
    expect(screen.queryByRole('button', { name: /Setujui/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Catat Data Dampak/i })).not.toBeInTheDocument();
  });

  it('Utilitas CSV menyaring potensi formula injection dan mempertahankan UTF-8 BOM', () => {
    const csv = buildCsvContent(['Event', 'Catatan'], [['=SUM(A1:A2)', 'Aman, "berkutip"']]);
    expect(csv.startsWith('\uFEFF')).toBe(true);
    expect(csv).toContain("'=SUM(A1:A2)");
    expect(csv).toContain('"Aman, ""berkutip"""');
  });
});
