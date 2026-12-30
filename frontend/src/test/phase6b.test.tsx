import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import App from '../App';
import { EventLocationMap } from '../components/events/EventLocationMap';
import { PublicFooter } from '../components/layout/PublicLayout';
import { AuthProvider } from '../context/AuthContext';
import { ToastProvider } from '../context/ToastContext';
import { setStoredToken } from '../lib/apiClient';
import { geocodeService } from '../services/geocodeService';
import type { IzinItem, User } from '../types/api';
import { formatJumlahPengguna } from '../utils/format';

const KEPALA_DINAS_USER: User = {
  id_pengguna: 6,
  nama: 'Hartono Kepala Dinas',
  email: 'hartono@dinpar.id',
  peran: 'kepala',
};

const APPROVED_PERMIT: IzinItem = {
  id_izin: 1,
  id_event: 1,
  id_pemroses: 4,
  tanggal_pengajuan: '2026-04-10',
  status: 'disetujui',
  catatan: 'Dokumen rencana pelaksanaan acara dan tata tertib pengunjung dinyatakan lengkap.',
  tanggal_diproses: '2026-04-15',
  nama_event: 'ARTJOG 2026',
  deskripsi: 'Pameran seni rupa kontemporer tahunan di Yogyakarta.',
  lokasi: 'Museum Nasional Jogja',
  tanggal_mulai: '2026-06-01',
  tanggal_selesai: '2026-09-01',
  harga_tiket: 50000,
  id_penyelenggara: 2,
  penyelenggara: 'Panitia ARTJOG',
  email_penyelenggara: 'panitia@artjog.id',
  diproses_oleh: 'Rani Staf Dinas',
};

describe('Phase 6B Additional Features & Document Requirements', () => {
  afterEach(() => {
    cleanup();
    setStoredToken(null);
    geocodeService.clearClientCache();
    window.sessionStorage.clear();
    vi.restoreAllMocks();
  });

  it('Minor-01: Footer publik menampilkan domain resmi jogjakota.go.id dan nama Pemerintah Kota Yogyakarta', () => {
    render(
      <MemoryRouter>
        <PublicFooter />
      </MemoryRouter>,
    );

    expect(screen.getAllByText(/Pemerintah Kota Yogyakarta/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/Dinas Pariwisata Kota Yogyakarta/i).length).toBeGreaterThan(0);
    expect(screen.getByText(/dispar@jogjakota\.go\.id/i)).toBeInTheDocument();
    expect(screen.queryByText(/jogjaprov\.go\.id/i)).not.toBeInTheDocument();
  });

  it('Minor-02: formatJumlahPengguna menghasilkan label jumlah pengguna dinamis tanpa typo pengguana', () => {
    expect(formatJumlahPengguna(0)).toBe('0 pengguna');
    expect(formatJumlahPengguna(4)).toBe('4 pengguna');
    expect(formatJumlahPengguna(12)).toBe('12 pengguna');
    expect(formatJumlahPengguna(1250)).toBe('1.250 pengguna');
    expect(formatJumlahPengguna(null)).toBe('0 pengguna');
  });

  it('F-06: EventLocationMap menampilkan peta Leaflet interaktif, popup, kontrol zoom, atribusi OSM, dan tombol Google Maps saat koordinat ditemukan', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({
            data: {
              found: true,
              lokasi: 'Taman Budaya Yogyakarta',
              latitude: -7.800145,
              longitude: 110.367652,
              display_name: 'Taman Budaya Yogyakarta, Gondomanan, Kota Yogyakarta, Daerah Istimewa Yogyakarta',
              reason: null,
              provider: 'OpenStreetMap Nominatim',
              attribution: '© OpenStreetMap contributors',
              cached: false,
            },
          }),
          { status: 200 },
        ),
      ),
    );

    render(<EventLocationMap namaEvent="Pasar Kangen Jogja" lokasi="Taman Budaya Yogyakarta" />);

    const mapRegion = await screen.findByRole('region', {
      name: /Peta lokasi Pasar Kangen Jogja di Taman Budaya Yogyakarta/i,
    });
    expect(mapRegion).toBeInTheDocument();

    // Marker & Popup Leaflet merender nama event dan lokasi
    expect(screen.getByText('Pasar Kangen Jogja')).toBeInTheDocument();
    expect(screen.getAllByText(/Taman Budaya Yogyakarta/i).length).toBeGreaterThan(0);

    // Kontrol zoom aksesibel
    const zoomInBtn = screen.getByRole('button', { name: /Perbesar peta lokasi/i });
    const zoomOutBtn = screen.getByRole('button', { name: /Perkecil peta lokasi/i });
    expect(zoomInBtn).toBeInTheDocument();
    expect(zoomOutBtn).toBeInTheDocument();
    fireEvent.click(zoomInBtn);
    fireEvent.click(zoomOutBtn);

    // Tautan Buka di Google Maps & Petunjuk Arah memakai koordinat aktual
    const openGmaps = screen.getByRole('link', { name: /Buka di Google Maps/i });
    const directions = screen.getByRole('link', { name: /Petunjuk Arah/i });
    expect(openGmaps).toHaveAttribute('href', expect.stringContaining('-7.800145,110.367652'));
    expect(directions).toHaveAttribute('href', expect.stringContaining('-7.800145,110.367652'));

    // Atribusi OpenStreetMap
    expect(screen.getAllByText(/OpenStreetMap/i).length).toBeGreaterThan(0);
  });

  it('F-06: EventLocationMap tidak memakai koordinat fiktif saat lokasi tidak ditemukan dan menampilkan tombol pencarian Google Maps', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({
            data: {
              found: false,
              lokasi: 'Aula Komunitas Belum Terpetakan',
              latitude: null,
              longitude: null,
              display_name: null,
              reason: 'NOT_FOUND',
              provider: 'OpenStreetMap Nominatim',
              attribution: '© OpenStreetMap contributors',
              cached: false,
            },
          }),
          { status: 200 },
        ),
      ),
    );

    render(<EventLocationMap namaEvent="Workshop Komunitas" lokasi="Aula Komunitas Belum Terpetakan" />);

    expect(await screen.findByText(/Titik Koordinat Spesifik Belum Terpetakan Otomatis/i)).toBeInTheDocument();
    expect(screen.queryByRole('region', { name: /Peta lokasi/i })).not.toBeInTheDocument();

    const searchLink = screen.getByRole('link', { name: /Cari di Google Maps/i });
    expect(searchLink).toHaveAttribute('href', expect.stringContaining('Aula%20Komunitas%20Belum%20Terpetakan'));
    expect(screen.getByRole('link', { name: /Petunjuk Arah/i })).toBeInTheDocument();
  });

  it('F-06: EventLocationMap menangani error jaringan geocoding dan menyediakan tombol Muat Ulang Peta', async () => {
    let attempt = 0;
    vi.stubGlobal(
      'fetch',
      vi.fn().mockImplementation(async () => {
        attempt += 1;
        if (attempt === 1) {
          return new Response(
            JSON.stringify({
              data: {
                found: false,
                lokasi: 'Alun-Alun Utara',
                latitude: null,
                longitude: null,
                display_name: null,
                reason: 'PROVIDER_UNAVAILABLE',
                provider: 'OpenStreetMap Nominatim',
                attribution: '© OpenStreetMap contributors',
                cached: false,
              },
            }),
            { status: 200 },
          );
        }
        return new Response(
          JSON.stringify({
            data: {
              found: true,
              lokasi: 'Alun-Alun Utara',
              latitude: -7.80389,
              longitude: 110.36442,
              display_name: 'Alun-Alun Utara, Kota Yogyakarta, Daerah Istimewa Yogyakarta',
              reason: null,
              provider: 'OpenStreetMap Nominatim',
              attribution: '© OpenStreetMap contributors',
              cached: false,
            },
          }),
          { status: 200 },
        );
      }),
    );

    render(<EventLocationMap namaEvent="Sekaten 2026" lokasi="Alun-Alun Utara" />);

    expect(await screen.findByText(/Peta Interaktif Belum Dapat Dimuat/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Muat Ulang Peta/i }));

    await waitFor(() => {
      expect(screen.getByRole('region', { name: /Peta lokasi Sekaten 2026/i })).toBeInTheDocument();
    });
  });

  it('F-12: Klik Surat Izin Terbit pada Portal Kepala Dinas membuka pratinjau A4 ber-watermark simulasi tanpa hak mutasi (Read-Only)', async () => {
    setStoredToken('jwt-kepala-6');
    const printSpy = vi.spyOn(window, 'print').mockImplementation(() => {});

    vi.stubGlobal(
      'fetch',
      vi.fn().mockImplementation(async (input: RequestInfo | URL) => {
        const url = String(input);
        if (url.endsWith('/auth/me')) {
          return new Response(JSON.stringify({ data: KEPALA_DINAS_USER }), { status: 200 });
        }
        if (url.includes('/izin')) {
          return new Response(
            JSON.stringify({
              data: [APPROVED_PERMIT],
              meta: { limit: 8, offset: 0, jumlah: 1, total: 1 },
            }),
            { status: 200 },
          );
        }
        return new Response(JSON.stringify({ data: [] }), { status: 200 });
      }),
    );

    render(
      <MemoryRouter initialEntries={['/kepala-dinas/perizinan']}>
        <ToastProvider>
          <AuthProvider>
            <App />
          </AuthProvider>
        </ToastProvider>
      </MemoryRouter>,
    );

    // Pastikan Kepala Dinas tetap Read-Only (tanpa tombol Setujui atau Tolak)
    const suratBtn = await screen.findByRole('button', { name: /Surat Izin Terbit/i });
    expect(screen.queryByRole('button', { name: /^Setujui$/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^Tolak$/i })).not.toBeInTheDocument();

    fireEvent.click(suratBtn);

    // Verifikasi dokumen format A4, kop resmi, watermark wajib, dan data aktual database
    const sheet = await screen.findByRole('article', {
      name: /Lembar dokumen pratinjau surat izin format A4/i,
    });
    expect(sheet).toBeInTheDocument();
    expect(screen.getAllByText('SIMULASI AKADEMIK — TIDAK BERLAKU SEBAGAI IZIN').length).toBeGreaterThanOrEqual(2);
    expect(within(sheet).getByText('PEMERINTAH KOTA YOGYAKARTA')).toBeInTheDocument();
    expect(within(sheet).getAllByText('DINAS PARIWISATA KOTA YOGYAKARTA').length).toBeGreaterThan(0);
    expect(within(sheet).getByText(/SURAT IZIN PENYELENGGARAAN EVENT PARIWISATA/i)).toBeInTheDocument();
    expect(within(sheet).getByText(/Belum Ada Penerbitan Nomor Resmi/i)).toBeInTheDocument();
    expect(within(sheet).getAllByText(/IZN-0001/i).length).toBeGreaterThan(0);
    expect(within(sheet).getByText('ARTJOG 2026')).toBeInTheDocument();
    expect(within(sheet).getByText('Panitia ARTJOG')).toBeInTheDocument();
    expect(within(sheet).getByText('Museum Nasional Jogja')).toBeInTheDocument();
    expect(within(sheet).getByText('Rani Staf Dinas')).toBeInTheDocument();

    // Uji tombol Cetak & Simpan PDF
    fireEvent.click(screen.getByRole('button', { name: /^Cetak$/i }));
    expect(printSpy).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole('button', { name: /Simpan PDF/i }));
    expect(await screen.findByText(/Panduan Menyimpan Berkas PDF A4/i)).toBeInTheDocument();

    // Uji tombol Tutup
    fireEvent.click(screen.getByRole('button', { name: /Tutup pratinjau surat izin/i }));
    await waitFor(() => {
      expect(
        screen.queryByRole('article', { name: /Lembar dokumen pratinjau surat izin format A4/i }),
      ).not.toBeInTheDocument();
    });
  });
});
