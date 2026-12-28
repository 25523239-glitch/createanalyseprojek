import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import App from '../App';
import { AuthProvider } from '../context/AuthContext';
import { ToastProvider } from '../context/ToastContext';
import { setStoredToken } from '../lib/apiClient';
import type { EventItem, IzinItem, KerjaSamaItem, OrganizerSummary, PemesanTiketItem, User } from '../types/api';

const ORGANIZER_USER: User = {
  id_pengguna: 3,
  nama: 'Panitia Sekaten',
  email: 'sekaten@kraton.id',
  peran: 'penyelenggara',
};

const EVENT_APPROVED: EventItem = {
  id_event: 3,
  nama_event: 'Sekaten 2026',
  deskripsi: 'Pasar malam tradisi Sekaten di Alun-Alun Utara.',
  lokasi: 'Alun-Alun Utara',
  tanggal_mulai: '2026-08-20',
  tanggal_selesai: '2026-09-05',
  harga_tiket: 10000,
  id_penyelenggara: 3,
  penyelenggara: 'Panitia Sekaten',
  email_penyelenggara: 'sekaten@kraton.id',
  status_izin: 'disetujui',
  catatan_izin: 'Syarat keamanan dipenuhi',
  status_kerja_sama: 'ditolak',
  kuota_tiket: null,
  tiket_terjual: 8,
  sisa_tiket: null,
  jumlah_dampak: 1,
  masih_berlaku: false,
  sedang_berlangsung: false,
  akan_datang: false,
  bisa_dipesan: false,
  status_siklus: 'dievaluasi',
};

const EVENT_REJECTED: EventItem = {
  ...EVENT_APPROVED,
  id_event: 9,
  nama_event: 'Festival Batik Draft',
  lokasi: 'Kotagede',
  tanggal_mulai: '2027-03-10',
  tanggal_selesai: '2027-03-12',
  harga_tiket: 25000,
  status_izin: 'ditolak',
  catatan_izin: 'Proposal rute belum dilampirkan',
  status_kerja_sama: null,
  tiket_terjual: 0,
  jumlah_dampak: 0,
  masih_berlaku: true,
  akan_datang: true,
  status_siklus: 'ditolak',
};

const SUMMARY_MOCK: OrganizerSummary = {
  ringkasan: {
    total_event: 2,
    event_mendatang: 1,
    event_berlangsung: 0,
    event_selesai: 1,
    event_disetujui: 1,
    event_diajukan: 0,
    event_ditolak: 1,
    event_draft: 0,
    total_pengajuan_izin: 2,
    izin_disetujui: 1,
    izin_diajukan: 0,
    izin_ditolak: 1,
    total_kerja_sama: 1,
    kerja_sama_disetujui: 0,
    kerja_sama_diajukan: 0,
    kerja_sama_ditolak: 1,
    total_tiket_terjual: 8,
    total_pesanan: 3,
    nilai_pesanan_total: 80000,
  },
  per_event: [
    {
      id_event: 3,
      nama_event: 'Sekaten 2026',
      lokasi: 'Alun-Alun Utara',
      tanggal_mulai: '2026-08-20',
      tanggal_selesai: '2026-09-05',
      harga_tiket: 10000,
      status_izin: 'disetujui',
      catatan_izin: 'Syarat keamanan dipenuhi',
      status_kerja_sama: 'ditolak',
      kuota_tiket: null,
      tiket_terjual: 8,
      nilai_pesanan: 80000,
      jumlah_pesanan: 3,
      jumlah_dampak: 1,
      masih_berlaku: false,
      sedang_berlangsung: false,
      akan_datang: false,
      status_siklus: 'dievaluasi',
    },
    {
      id_event: 9,
      nama_event: 'Festival Batik Draft',
      lokasi: 'Kotagede',
      tanggal_mulai: '2027-03-10',
      tanggal_selesai: '2027-03-12',
      harga_tiket: 25000,
      status_izin: 'ditolak',
      catatan_izin: 'Proposal rute belum dilampirkan',
      status_kerja_sama: null,
      kuota_tiket: null,
      tiket_terjual: 0,
      nilai_pesanan: 0,
      jumlah_pesanan: 0,
      jumlah_dampak: 0,
      masih_berlaku: true,
      sedang_berlangsung: false,
      akan_datang: true,
      status_siklus: 'ditolak',
    },
  ],
};

const PERMITS_MOCK: IzinItem[] = [
  {
    id_izin: 12,
    id_event: 9,
    id_pemroses: 4,
    tanggal_pengajuan: '2026-12-01',
    status: 'ditolak',
    catatan: 'Proposal rute belum dilampirkan',
    tanggal_diproses: '2026-12-03',
    nama_event: 'Festival Batik Draft',
    id_penyelenggara: 3,
    diproses_oleh: 'Rani Staf Dinas',
  },
  {
    id_izin: 3,
    id_event: 3,
    id_pemroses: 5,
    tanggal_pengajuan: '2026-05-02',
    status: 'disetujui',
    catatan: 'Syarat keamanan dipenuhi',
    tanggal_diproses: '2026-05-12',
    nama_event: 'Sekaten 2026',
    id_penyelenggara: 3,
    diproses_oleh: 'Bima Staf Dinas',
  },
];

const COOPS_MOCK: KerjaSamaItem[] = [
  {
    id_kerja_sama: 3,
    id_event: 3,
    id_pemroses: 4,
    jumlah_tiket_diajukan: 1000,
    keterangan: 'Kuota untuk warga',
    tanggal_pengajuan: '2026-06-10',
    status: 'ditolak',
    tanggal_diproses: '2026-06-15',
    nama_event: 'Sekaten 2026',
    id_penyelenggara: 3,
    diproses_oleh: 'Rani Staf Dinas',
  },
];

const ORDERS_MOCK: PemesanTiketItem[] = [
  {
    id_tiket: 6,
    kode_tiket: 'TKT-0006-SEKATEN',
    id_event: 3,
    nama_event: 'Sekaten 2026',
    jumlah: 5,
    harga_satuan: 10000,
    total: 50000,
    tanggal_pesan: '2026-08-22 19:05:00',
    id_pemesan: 8,
    nama_pemesan: 'Dewi Wisatawan',
    email_pemesan: 'dewi@mail.id',
  },
];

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

describe('Phase 4 Organizer Portal Pages & Flows', () => {
  afterEach(() => {
    cleanup();
    setStoredToken(null);
    vi.restoreAllMocks();
  });

  it('Dashboard Penyelenggara menampilkan KPI aktual, catatan nilai bruto, dan event non-publik', async () => {
    setStoredToken('jwt-org-3');
    vi.stubGlobal(
      'fetch',
      vi.fn().mockImplementation(async (input: RequestInfo | URL) => {
        const url = String(input);
        if (url.endsWith('/auth/me')) {
          return new Response(JSON.stringify({ data: ORGANIZER_USER }), { status: 200 });
        }
        if (url.includes('/penyelenggara/ringkasan')) {
          return new Response(JSON.stringify({ data: SUMMARY_MOCK }), { status: 200 });
        }
        if (url.includes('/izin')) {
          return new Response(JSON.stringify({ data: PERMITS_MOCK, meta: { limit: 8, offset: 0, jumlah: 2, total: 2 } }), {
            status: 200,
          });
        }
        if (url.includes('/kerja-sama')) {
          return new Response(JSON.stringify({ data: COOPS_MOCK, meta: { limit: 8, offset: 0, jumlah: 1, total: 1 } }), {
            status: 200,
          });
        }
        return new Response(JSON.stringify({ data: [] }), { status: 200 });
      }),
    );

    renderApp('/penyelenggara');

    expect(await screen.findByText(/Halo, Panitia Sekaten/i)).toBeInTheDocument();
    expect(await screen.findByText(/Nilai Pemesanan Tiket \(Bruto\)/i)).toBeInTheDocument();
    expect(screen.getByText(/bukan pendapatan terverifikasi pembayaran/i)).toBeInTheDocument();
    expect(screen.getAllByText('Festival Batik Draft').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Sekaten 2026').length).toBeGreaterThan(0);
  });

  it('Form Tambah Event memvalidasi input kosong, harga negatif, dan urutan tanggal sebelum mengirim API', async () => {
    setStoredToken('jwt-org-3');
    const fetchMock = vi.fn().mockImplementation(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.endsWith('/auth/me')) {
        return new Response(JSON.stringify({ data: ORGANIZER_USER }), { status: 200 });
      }
      return new Response(JSON.stringify({ data: EVENT_REJECTED }), { status: 201 });
    });
    vi.stubGlobal('fetch', fetchMock);

    renderApp('/penyelenggara/event/baru');
    await screen.findByLabelText(/Nama Event/i);

    // Submit form kosong
    fireEvent.click(screen.getByRole('button', { name: /Simpan Event Baru/i }));
    expect(await screen.findByText(/Nama event wajib diisi/i)).toBeInTheDocument();
    expect(screen.getByText(/Lokasi event wajib diisi/i)).toBeInTheDocument();

    // Isi harga negatif dan tanggal selesai < tanggal mulai
    fireEvent.change(screen.getByLabelText(/Nama Event/i), { target: { value: 'Festival Uji' } });
    fireEvent.change(screen.getByLabelText(/Lokasi Event/i), { target: { value: 'Taman Budaya' } });
    fireEvent.change(screen.getByLabelText(/Tanggal Mulai/i), { target: { value: '2027-05-10' } });
    fireEvent.change(screen.getByLabelText(/Tanggal Selesai/i), { target: { value: '2027-05-05' } });
    fireEvent.change(screen.getByLabelText(/Harga Tiket/i), { target: { value: '-5000' } });
    fireEvent.click(screen.getByRole('button', { name: /Simpan Event Baru/i }));

    expect(await screen.findByText(/Tanggal selesai tidak boleh mendahului tanggal mulai/i)).toBeInTheDocument();
    expect(screen.getByText(/Harga tiket tidak boleh bernilai negatif/i)).toBeInTheDocument();

    const postCalls = fetchMock.mock.calls.filter(([, init]) => (init as RequestInit | undefined)?.method === 'POST');
    expect(postCalls.length).toBe(0);
  });

  it('Daftar Event Saya menampilkan modal alasan penolakan saat hapus event mengembalikan HTTP 409', async () => {
    setStoredToken('jwt-org-3');
    vi.stubGlobal(
      'fetch',
      vi.fn().mockImplementation(async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input);
        if (url.endsWith('/auth/me')) {
          return new Response(JSON.stringify({ data: ORGANIZER_USER }), { status: 200 });
        }
        if (init?.method === 'DELETE' && url.includes('/events/3')) {
          return new Response(
            JSON.stringify({
              error: { kode: 'MASIH_DIRUJUK', pesan: 'Event masih memiliki pengajuan izin dan pemesanan tiket.' },
            }),
            { status: 409 },
          );
        }
        if (url.includes('/events')) {
          return new Response(
            JSON.stringify({
              data: [EVENT_APPROVED, EVENT_REJECTED],
              meta: { limit: 8, offset: 0, jumlah: 2, total: 2 },
            }),
            { status: 200 },
          );
        }
        return new Response(JSON.stringify({ data: [] }), { status: 200 });
      }),
    );

    renderApp('/penyelenggara/event');
    expect(await screen.findByText('Sekaten 2026')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Hapus Sekaten 2026/i }));
    expect(await screen.findByText(/Anda akan menghapus event "Sekaten 2026"/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Ya, Hapus Event/i }));

    expect(await screen.findByText(/Event Tidak Dapat Dihapus/i)).toBeInTheDocument();
    expect(screen.getByText(/Event masih memiliki pengajuan izin dan pemesanan tiket/i)).toBeInTheDocument();
  });

  it('Pengajuan Izin memblokir event disetujui dan mengizinkan pengajuan ulang untuk event ditolak', async () => {
    setStoredToken('jwt-org-3');
    let postTriggered = false;
    vi.stubGlobal(
      'fetch',
      vi.fn().mockImplementation(async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input);
        if (url.endsWith('/auth/me')) {
          return new Response(JSON.stringify({ data: ORGANIZER_USER }), { status: 200 });
        }
        if (init?.method === 'POST' && url.includes('/events/9/izin')) {
          postTriggered = true;
          return new Response(JSON.stringify({ data: { ...PERMITS_MOCK[0], id_izin: 15, status: 'diajukan' } }), {
            status: 201,
          });
        }
        if (url.includes('/events')) {
          return new Response(
            JSON.stringify({
              data: [EVENT_APPROVED, EVENT_REJECTED],
              meta: { limit: 100, offset: 0, jumlah: 2, total: 2 },
            }),
            { status: 200 },
          );
        }
        if (url.includes('/izin')) {
          return new Response(JSON.stringify({ data: PERMITS_MOCK, meta: { limit: 8, offset: 0, jumlah: 2, total: 2 } }), {
            status: 200,
          });
        }
        return new Response(JSON.stringify({ data: [] }), { status: 200 });
      }),
    );

    renderApp('/penyelenggara/izin');
    const select = await screen.findByLabelText(/Pilih Event Milik Anda/i);

    // Event sudah disetujui -> tombol submit harus disabled
    fireEvent.change(select, { target: { value: '3' } });
    expect(await screen.findByText(/Izin event sudah disetujui/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Kirim Pengajuan Izin/i })).toBeDisabled();

    // Event ditolak -> catatan penolakan muncul & dapat diajukan ulang
    fireEvent.change(select, { target: { value: '9' } });
    expect(await screen.findByText(/Alasan penolakan sebelumnya/i)).toBeInTheDocument();
    expect(screen.getAllByText(/Proposal rute belum dilampirkan/i).length).toBeGreaterThan(0);
    const resubmitBtn = screen.getByRole('button', { name: /Ajukan Ulang Izin/i });
    expect(resubmitBtn).not.toBeDisabled();
    fireEvent.click(resubmitBtn);

    await waitFor(() => {
      expect(postTriggered).toBe(true);
    });
  });

  it('Kerja Sama Tiket memvalidasi jumlah tiket > 0 dan Data Pemesan menampilkan data tanpa status pembayaran palsu', async () => {
    setStoredToken('jwt-org-3');
    vi.stubGlobal(
      'fetch',
      vi.fn().mockImplementation(async (input: RequestInfo | URL) => {
        const url = String(input);
        if (url.endsWith('/auth/me')) {
          return new Response(JSON.stringify({ data: ORGANIZER_USER }), { status: 200 });
        }
        if (url.includes('/events')) {
          return new Response(
            JSON.stringify({
              data: [EVENT_APPROVED, EVENT_REJECTED],
              meta: { limit: 100, offset: 0, jumlah: 2, total: 2 },
            }),
            { status: 200 },
          );
        }
        if (url.includes('/kerja-sama')) {
          return new Response(JSON.stringify({ data: COOPS_MOCK, meta: { limit: 8, offset: 0, jumlah: 1, total: 1 } }), {
            status: 200,
          });
        }
        if (url.includes('/penyelenggara/tiket')) {
          return new Response(
            JSON.stringify({
              data: ORDERS_MOCK,
              meta: { limit: 10, offset: 0, jumlah: 1, total: 1, total_tiket: 5, nilai_pesanan: 50000 },
            }),
            { status: 200 },
          );
        }
        return new Response(JSON.stringify({ data: [] }), { status: 200 });
      }),
    );

    const { unmount } = renderApp('/penyelenggara/kerja-sama');
    const select = await screen.findByLabelText(/Pilih Event Milik Anda/i);
    fireEvent.change(select, { target: { value: '3' } });
    fireEvent.change(screen.getByLabelText(/Jumlah Tiket yang Diajukan/i), { target: { value: '0' } });
    fireEvent.click(screen.getByRole('button', { name: /Kirim Pengajuan Kerja Sama/i }));
    expect(await screen.findByText(/Jumlah tiket harus berupa angka bulat lebih dari 0/i)).toBeInTheDocument();

    unmount();

    renderApp('/penyelenggara/pemesan');
    expect(await screen.findByText('TKT-0006-SEKATEN')).toBeInTheDocument();
    expect(screen.getByText('Dewi Wisatawan')).toBeInTheDocument();
    expect(screen.getByText('dewi@mail.id')).toBeInTheDocument();
    expect(screen.getByText(/belum menyimpan status verifikasi pembayaran/i)).toBeInTheDocument();
  });
});
