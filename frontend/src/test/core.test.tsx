import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import App from '../App';
import { Button } from '../components/ui/Button';
import { DataTable } from '../components/ui/DataTable';
import { Dropdown } from '../components/ui/Dropdown';
import { StateAlert } from '../components/ui/FeedbackStates';
import { FilterBar } from '../components/ui/FilterBar';
import { Modal } from '../components/ui/Modal';
import { Pagination } from '../components/ui/NavigationWidgets';
import { ApprovalBadge, LifecycleBadge } from '../components/ui/StatusBadge';
import { AuthProvider } from '../context/AuthContext';
import { ToastProvider } from '../context/ToastContext';
import { setStoredToken } from '../lib/apiClient';
import { formatRentangTanggal, formatRupiah, getHomePathForRole, getRoleLabel } from '../utils/format';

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

describe('Phase 2 Core Frontend Utilities, Components, Auth & RBAC', () => {
  afterEach(() => {
    cleanup();
    setStoredToken(null);
    vi.restoreAllMocks();
  });

  it('memformat rupiah dan rentang tanggal Indonesia dengan benar', () => {
    expect(formatRupiah(0)).toBe('Gratis');
    expect(formatRupiah(50000)).toContain('50.000');
    expect(formatRentangTanggal('2027-01-10', '2027-01-12')).toBe('10–12 Jan 2027');
    expect(formatRentangTanggal('2027-01-15', '2027-01-15')).toBe('15 Jan 2027');
  });

  it('memetakan role ke rute beranda dan label sesuai kontrak API', () => {
    expect(getHomePathForRole('wisatawan')).toBe('/events');
    expect(getHomePathForRole('penyelenggara')).toBe('/penyelenggara');
    expect(getHomePathForRole('staf')).toBe('/staf');
    expect(getHomePathForRole('kepala')).toBe('/kepala-dinas');
    expect(getRoleLabel('kepala')).toBe('Kepala Dinas');
  });

  it('merender reusable UI components: Button, Badges, FilterBar, Dropdown, DataTable, Pagination, Modal, StateAlert', () => {
    const onSearch = vi.fn();
    const onAction = vi.fn();
    const onPage = vi.fn();
    const onClose = vi.fn();

    render(
      <>
        <Button loading>Simpan</Button>
        <ApprovalBadge status="disetujui" />
        <LifecycleBadge status="berlangsung" />
        <FilterBar searchValue="jogja" onSearchChange={onSearch} hasActiveFilters onReset={() => {}} />
        <Dropdown
          label="Opsi Aksi"
          options={[{ id: 'edit', label: 'Ubah Data', onClick: onAction }]}
        />
        <DataTable
          columns={[
            { key: 'nama', header: 'Nama Event', render: (r: { id: number; nama: string }) => r.nama },
          ]}
          data={[{ id: 1, nama: 'ARTJOG 2026' }]}
          rowKey={(r) => r.id}
        />
        <Pagination limit={10} offset={0} total={25} onPageChange={onPage} />
        <StateAlert variant="warning" title="Izin Ditolak" message="Lengkapi berkas pengajuan." />
        <Modal open onClose={onClose} title="Detail Pengajuan">
          <p>Isi modal</p>
        </Modal>
      </>,
    );

    expect(screen.getByRole('button', { name: /Simpan/i })).toBeDisabled();
    expect(screen.getByText('Disetujui')).toBeInTheDocument();
    expect(screen.getByText('Berlangsung')).toBeInTheDocument();
    expect(screen.getByText('ARTJOG 2026')).toBeInTheDocument();
    expect(screen.getByText('Izin Ditolak')).toBeInTheDocument();
    expect(screen.getByText('Isi modal')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Opsi Aksi/i }));
    fireEvent.click(screen.getByRole('menuitem', { name: 'Ubah Data' }));
    expect(onAction).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole('button', { name: /Berikutnya/i }));
    expect(onPage).toHaveBeenCalledWith(10);
  });

  it('mengarahkan pengguna anonim dari rute terproteksi ke halaman login', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(new Response(JSON.stringify({ data: { status: 'ok' } }), { status: 200 })),
    );
    renderApp('/penyelenggara');
    expect(await screen.findByText(/Masuk sebagai Wisatawan/i)).toBeInTheDocument();
  });

  it('menampilkan 403 Forbidden bila role wisatawan membuka portal kepala dinas', async () => {
    setStoredToken('token-wisatawan');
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
        return new Response(JSON.stringify({ data: { status: 'ok' } }), { status: 200 });
      }),
    );

    renderApp('/kepala-dinas');
    expect(await screen.findByText(/Anda Tidak Memiliki Akses/i)).toBeInTheDocument();
  });

  it('berhasil login sebagai staf dinas dan redirect ke DashboardLayout Staf dengan sidebar peran', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockImplementation(async (input: RequestInfo | URL) => {
        const url = String(input);
        if (url.endsWith('/auth/login')) {
          return new Response(
            JSON.stringify({
              data: {
                token: 'jwt-staf-123',
                pengguna: { id_pengguna: 4, nama: 'Rani Staf Dinas', email: 'rani@dinpar.id', peran: 'staf' },
              },
            }),
            { status: 200 },
          );
        }
        if (url.includes('/dashboard/ringkasan-eksekutif')) {
          return new Response(
            JSON.stringify({
              data: {
                event: {
                  total_event: 0,
                  total_penyelenggara: 0,
                  berizin_disetujui: 0,
                  belum_berizin: 0,
                  akan_datang: 0,
                  sedang_berlangsung: 0,
                  sudah_selesai: 0,
                  sudah_dievaluasi: 0,
                  belum_dievaluasi: 0,
                },
                perizinan: { total: 0, diajukan: 0, disetujui: 0, ditolak: 0 },
                kerja_sama: { total: 0, diajukan: 0, disetujui: 0, ditolak: 0, total_kuota_disetujui: 0 },
                pemesanan_tiket: { total_transaksi: 0, total_tiket_dipesan: 0, nilai_pesanan_bruto: 0 },
                dampak_pariwisata: {
                  jumlah_laporan_dampak: 0,
                  total_event_terevaluasi: 0,
                  jumlah_event_multi_evaluasi: 0,
                  total_pengunjung_terbaru_per_event: 0,
                  total_pengunjung_tercatat: 0,
                  rata_lama_tinggal_hari: null,
                  rata_pengeluaran_rupiah: null,
                  rata_persepsi_warga_persen: null,
                  jumlah_survei_persepsi: 0,
                },
                perbandingan_event: [],
                tren_dampak: [],
                tren_pemesanan: [],
              },
            }),
            { status: 200 },
          );
        }
        if (url.includes('/izin') || url.includes('/kerja-sama') || url.includes('/dampak/event-tanpa-data')) {
          return new Response(JSON.stringify({ data: [], meta: { limit: 8, offset: 0, jumlah: 0, total: 0 } }), {
            status: 200,
          });
        }
        return new Response(JSON.stringify({ data: { status: 'ok' } }), { status: 200 });
      }),
    );

    renderApp('/login?tab=dinas');
    fireEvent.change(screen.getByLabelText(/Email/i), { target: { value: 'rani@dinpar.id' } });
    fireEvent.change(screen.getByLabelText(/Kata sandi/i), { target: { value: 'password123' } });
    fireEvent.click(screen.getByRole('button', { name: /Masuk ke Portal/i }));

    await waitFor(() => {
      expect(screen.getByText(/PORTAL STAF DINAS PARIWISATA/i)).toBeInTheDocument();
    });
    expect(screen.getByRole('link', { name: /Manajemen Perizinan/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Data Dampak Pariwisata/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Event Belum Dievaluasi/i })).toBeInTheDocument();
  });

  it('berhasil registrasi sebagai penyelenggara dan diarahkan ke portal penyelenggara', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockImplementation(async (input: RequestInfo | URL) => {
        const url = String(input);
        if (url.endsWith('/auth/register')) {
          return new Response(
            JSON.stringify({
              data: {
                token: 'jwt-org-456',
                pengguna: {
                  id_pengguna: 15,
                  nama: 'Komunitas Budaya',
                  email: 'komunitas@mail.id',
                  peran: 'penyelenggara',
                },
              },
            }),
            { status: 201 },
          );
        }
        if (url.includes('/penyelenggara/ringkasan')) {
          return new Response(
            JSON.stringify({
              data: {
                ringkasan: {
                  total_event: 0,
                  event_mendatang: 0,
                  event_berlangsung: 0,
                  event_selesai: 0,
                  event_disetujui: 0,
                  event_diajukan: 0,
                  event_ditolak: 0,
                  event_draft: 0,
                  total_pengajuan_izin: 0,
                  izin_disetujui: 0,
                  izin_diajukan: 0,
                  izin_ditolak: 0,
                  total_tiket_terjual: 0,
                  total_pesanan: 0,
                  nilai_pesanan_total: 0,
                },
                per_event: [],
              },
            }),
            { status: 200 },
          );
        }
        if (url.includes('/izin') || url.includes('/kerja-sama')) {
          return new Response(JSON.stringify({ data: [], meta: { limit: 8, offset: 0, jumlah: 0, total: 0 } }), {
            status: 200,
          });
        }
        return new Response(JSON.stringify({ data: { status: 'ok' } }), { status: 200 });
      }),
    );

    renderApp('/register?peran=penyelenggara');
    fireEvent.change(screen.getByLabelText(/Nama Lengkap/i), { target: { value: 'Komunitas Budaya' } });
    fireEvent.change(screen.getByLabelText(/Email/i), { target: { value: 'komunitas@mail.id' } });
    fireEvent.change(screen.getByLabelText(/Kata Sandi/i), { target: { value: 'password123' } });
    fireEvent.click(screen.getByRole('button', { name: /Buat Akun Sekarang/i }));

    await waitFor(() => {
      expect(screen.getByText(/PORTAL PENYELENGGARA EVENT/i)).toBeInTheDocument();
    });
    expect(screen.getByRole('link', { name: /Event Saya/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Pengajuan Izin/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Kerja Sama Tiket/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Data Pemesan/i })).toBeInTheDocument();
  });

  it('tombol Masuk Akun pada hero homepage memiliki kontras default, hover, focus, active tanpa konflik class Tailwind', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockImplementation(
        async () =>
          new Response(JSON.stringify({ data: [], meta: { limit: 4, offset: 0, jumlah: 0, total: 0 } }), {
            status: 200,
          }),
      ),
    );

    renderApp('/');
    const masukBtn = await screen.findByRole('button', { name: /Masuk Akun/i });
    const classes = masukBtn.className.split(/\s+/);

    expect(classes).toContain('bg-white');
    expect(classes).toContain('text-[#183B2B]');
    expect(classes).toContain('hover:bg-[#183B2B]');
    expect(classes).toContain('hover:text-white');
    expect(classes).toContain('duration-200');
    expect(classes).toContain('focus-visible:ring-2');
    expect(classes).toContain('active:bg-[#122C20]');

    // Pastikan tidak ada duplikasi class warna default yang saling menimpa di Tailwind
    const defaultBgClasses = classes.filter((c) => c.startsWith('bg-'));
    const defaultTextColorClasses = classes.filter((c) => /^text-(\[|white$|black$)/.test(c));
    expect(defaultBgClasses).toHaveLength(1);
    expect(defaultTextColorClasses).toHaveLength(1);

    // Pastikan tombol Masuk Penyelenggara di banner juga bebas konflik class default
    const orgBtn = screen.getByRole('button', { name: /Masuk Penyelenggara/i });
    const orgClasses = orgBtn.className.split(/\s+/);
    expect(orgClasses.filter((c) => c.startsWith('bg-'))).toHaveLength(1);
    expect(orgClasses.filter((c) => /^text-(\[|white$|black$)/.test(c))).toHaveLength(1);
  });
});
