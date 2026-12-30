import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { EventLocationMap } from '../components/events/EventLocationMap';
import { PublicFooter } from '../components/layout/PublicLayout';
import { geocodeService } from '../services/geocodeService';
import { formatJumlahPengguna } from '../utils/format';

describe('Phase 6B Additional Features & Document Requirements', () => {
  afterEach(() => {
    cleanup();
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
});
