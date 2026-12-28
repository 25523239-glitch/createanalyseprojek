import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import App from '../App';
import { AuthProvider } from '../context/AuthContext';
import { ToastProvider } from '../context/ToastContext';
import { setStoredToken } from '../lib/apiClient';
import type { EventItem, TiketItem } from '../types/api';

const UPCOMING_EVENT: EventItem = {
  id_event: 10,
  nama_event: 'Festival Lampion Jogja 2027',
  deskripsi: 'Pelepasan lampion budaya di jantung Yogyakarta.',
  lokasi: 'Taman Sari, Yogyakarta',
  tanggal_mulai: '2027-02-14',
  tanggal_selesai: '2027-02-16',
  harga_tiket: 50000,
  id_penyelenggara: 1,
  penyelenggara: 'Panitia ARTJOG',
  email_penyelenggara: 'panitia@artjog.id',
  status_izin: 'disetujui',
  status_kerja_sama: 'disetujui',
  kuota_tiket: 100,
  tiket_terjual: 5,
  sisa_tiket: 95,
  jumlah_dampak: 0,
  masih_berlaku: true,
  sedang_berlangsung: false,
  akan_datang: true,
  bisa_dipesan: true,
  status_siklus: 'dipublikasikan',
};

const FINISHED_EVENT: EventItem = {
  ...UPCOMING_EVENT,
  id_event: 1,
  nama_event: 'ARTJOG 2026',
  tanggal_mulai: '2026-06-01',
  tanggal_selesai: '2026-09-01',
  masih_berlaku: false,
  akan_datang: false,
  bisa_dipesan: false,
  status_siklus: 'dievaluasi',
};

const SAMPLE_TICKET_UPCOMING: TiketItem = {
  id_tiket: 55,
  kode_tiket: 'TKT-AABB1122CC',
  id_event: 10,
  nama_event: 'Festival Lampion Jogja 2027',
  lokasi: 'Taman Sari, Yogyakarta',
  tanggal_mulai: '2027-02-14',
  tanggal_selesai: '2027-02-16',
  penyelenggara: 'Panitia ARTJOG',
  id_pemesan: 7,
  nama_pemesan: 'Andi Wisatawan',
  email_pemesan: 'andi@mail.id',
  jumlah: 2,
  harga_satuan: 50000,
  total: 100000,
  tanggal_pesan: '2026-12-28 10:00:00',
};

const SAMPLE_TICKET_FINISHED: TiketItem = {
  ...SAMPLE_TICKET_UPCOMING,
  id_tiket: 1,
  kode_tiket: 'TKT-0001-ARTJOG',
  id_event: 1,
  nama_event: 'ARTJOG 2026',
  tanggal_mulai: '2026-06-01',
  tanggal_selesai: '2026-09-01',
};

function renderApp(initialPath = '/') {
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

describe('Phase 3 Wisatawan Pages & Flows', () => {
  afterEach(() => {
    cleanup();
    setStoredToken(null);
    vi.restoreAllMocks();
  });

  it('Homepage memuat event aktual dari API dan mendukung pencarian ke /events', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockImplementation(
        async () =>
          new Response(
            JSON.stringify({
              data: [UPCOMING_EVENT],
              meta: { limit: 4, offset: 0, jumlah: 1, total: 1 },
            }),
            { status: 200 },
          ),
      ),
    );

    renderApp('/');
    expect(await screen.findAllByText('Festival Lampion Jogja 2027')).not.toHaveLength(0);
    expect(screen.getByText(/Event Berizin Resmi/i)).toBeInTheDocument();

    const searchInput = screen.getByLabelText(/Cari nama event atau lokasi/i);
    fireEvent.change(searchInput, { target: { value: 'Lampion' } });
    fireEvent.click(screen.getByRole('button', { name: /Cari Event/i }));

    expect(await screen.findByText(/Daftar Event Publik/i)).toBeInTheDocument();
  });

  it('Detail event menampilkan alasan nonaktif untuk event selesai dan 404 untuk event tidak ada/belum berizin', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockImplementation(async (input: RequestInfo | URL) => {
        const url = String(input);
        if (url.includes('/events/1')) {
          return new Response(JSON.stringify({ data: FINISHED_EVENT }), { status: 200 });
        }
        if (url.includes('/events/999')) {
          return new Response(JSON.stringify({ error: { kode: 'TIDAK_DITEMUKAN', pesan: 'Event tidak ditemukan' } }), {
            status: 404,
          });
        }
        return new Response(JSON.stringify({ data: [], meta: { limit: 4, offset: 0, jumlah: 0, total: 0 } }), {
          status: 200,
        });
      }),
    );

    renderApp('/events/1');
    expect(await screen.findByText(/Event Sudah Selesai/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Pemesanan Tidak Tersedia/i })).toBeDisabled();

    cleanup();
    renderApp('/events/999');
    expect(await screen.findByText(/Event Tidak Ditemukan/i)).toBeInTheDocument();
  });

  it('Alur pemesanan tiket: validasi jumlah, tanpa klaim pembayaran berhasil, cegah double submit, tampilkan E-Ticket', async () => {
    setStoredToken('jwt-wisatawan');
    let postTicketCalls = 0;

    vi.stubGlobal(
      'fetch',
      vi.fn().mockImplementation(async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input);
        const method = init?.method || 'GET';
        if (url.endsWith('/auth/me')) {
          return new Response(
            JSON.stringify({
              data: { id_pengguna: 7, nama: 'Andi Wisatawan', email: 'andi@mail.id', peran: 'wisatawan' },
            }),
            { status: 200 },
          );
        }
        if (url.includes('/events/10')) {
          return new Response(JSON.stringify({ data: UPCOMING_EVENT }), { status: 200 });
        }
        if (url.endsWith('/tiket') && method === 'POST') {
          postTicketCalls += 1;
          const headers = init?.headers as Headers | Record<string, string> | undefined;
          const idemKey = headers instanceof Headers ? headers.get('Idempotency-Key') : headers?.['Idempotency-Key'];
          expect(idemKey).toBeTruthy();
          return new Response(JSON.stringify({ data: SAMPLE_TICKET_UPCOMING }), { status: 201 });
        }
        if (url.includes('/tiket/55')) {
          return new Response(JSON.stringify({ data: SAMPLE_TICKET_UPCOMING }), { status: 200 });
        }
        return new Response(JSON.stringify({ data: [], meta: { limit: 4, offset: 0, jumlah: 0, total: 0 } }), {
          status: 200,
        });
      }),
    );

    renderApp('/events/10');
    const bookBtn = await screen.findByRole('button', { name: /Pesan Tiket Sekarang/i });
    fireEvent.click(bookBtn);

    const qtyInput = await screen.findByLabelText(/^Jumlah tiket$/i);
    // Jumlah tidak valid (> 20)
    fireEvent.change(qtyInput, { target: { value: '25' } });
    expect(screen.getByText(/Maksimal 20 tiket per transaksi/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Lanjut ke Konfirmasi/i })).toBeDisabled();

    // Ubah ke jumlah valid = 2
    fireEvent.change(qtyInput, { target: { value: '2' } });
    fireEvent.click(screen.getByRole('button', { name: /Lanjut ke Konfirmasi/i }));

    // Pastikan tidak ada klaim pembayaran lunas/berhasil untuk tiket berbayar
    expect(screen.queryByText(/Pembayaran berhasil/i)).not.toBeInTheDocument();
    expect(screen.getByText(/tanpa integrasi payment gateway/i)).toBeInTheDocument();

    const confirmBtn = screen.getByRole('button', { name: /Konfirmasi Pesanan/i });
    fireEvent.click(confirmBtn);
    fireEvent.click(confirmBtn);

    expect(await screen.findAllByText('TKT-AABB1122CC')).not.toHaveLength(0);
    expect(postTicketCalls).toBe(1);
    expect(screen.getByText(/Pesanan Tercatat/i)).toBeInTheDocument();
  });

  it('Riwayat tiket mengelompokkan event mendatang & selesai serta memblokir akses tiket orang lain (403)', async () => {
    setStoredToken('jwt-wisatawan');
    vi.stubGlobal(
      'fetch',
      vi.fn().mockImplementation(async (input: RequestInfo | URL) => {
        const url = String(input);
        if (url.endsWith('/auth/me')) {
          return new Response(
            JSON.stringify({
              data: { id_pengguna: 7, nama: 'Andi Wisatawan', email: 'andi@mail.id', peran: 'wisatawan' },
            }),
            { status: 200 },
          );
        }
        if (url.includes('/tiket/saya')) {
          return new Response(
            JSON.stringify({
              data: [SAMPLE_TICKET_UPCOMING, SAMPLE_TICKET_FINISHED],
              meta: { limit: 100, offset: 0, jumlah: 2 },
            }),
            { status: 200 },
          );
        }
        if (url.includes('/tiket/99')) {
          return new Response(
            JSON.stringify({ error: { kode: 'DILARANG', pesan: 'Tiket ini bukan milik Anda' } }),
            { status: 403 },
          );
        }
        return new Response(JSON.stringify({ data: [] }), { status: 200 });
      }),
    );

    renderApp('/tiket-saya');
    expect(await screen.findAllByText('TKT-AABB1122CC')).not.toHaveLength(0);
    expect(screen.getByText('TKT-0001-ARTJOG')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('tab', { name: /Event Selesai \(1\)/i }));
    expect(screen.queryByText('TKT-AABB1122CC')).not.toBeInTheDocument();
    expect(screen.getByText('TKT-0001-ARTJOG')).toBeInTheDocument();

    cleanup();
    renderApp('/tiket-saya/99');
    expect(await screen.findByText(/Anda Tidak Memiliki Akses/i)).toBeInTheDocument();
  });
});
