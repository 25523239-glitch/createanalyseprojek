import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import App from '../App';
import { ErrorBoundary } from '../components/ui/ErrorBoundary';
import { AuthProvider } from '../context/AuthContext';
import { ToastProvider } from '../context/ToastContext';
import { getStoredToken, setStoredToken } from '../lib/apiClient';
import type { UserRole } from '../types/api';

const MISMATCH_MESSAGE =
  'Akun Anda tidak sesuai dengan portal yang dipilih. Silakan pilih portal yang sesuai dengan peran akun Anda.';

interface Akun {
  id_pengguna: number;
  nama: string;
  email: string;
  peran: UserRole;
}

const AKUN: Record<UserRole, Akun> = {
  wisatawan: { id_pengguna: 7, nama: 'Andi Wisatawan', email: 'andi@mail.id', peran: 'wisatawan' },
  penyelenggara: { id_pengguna: 2, nama: 'Panitia ARTJOG', email: 'panitia@artjog.id', peran: 'penyelenggara' },
  staf: { id_pengguna: 4, nama: 'Rani Staf Dinas', email: 'rani@dinpar.id', peran: 'staf' },
  kepala: { id_pengguna: 6, nama: 'Hartono Kepala Dinas', email: 'hartono@dinpar.id', peran: 'kepala' },
};

const PERAN_ORDER: UserRole[] = ['wisatawan', 'penyelenggara', 'staf', 'kepala'];
const KATA_SANDI = 'password123';

const EXEC_SUMMARY = {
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
};

const ORG_SUMMARY = {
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
};

interface LoginCall {
  email: string;
  kata_sandi: string;
  peran: unknown;
}

// Meniru kontrak backend baru: 400 (peran tidak valid), 401 (kredensial salah), 403 ROLE_MISMATCH, 200 (cocok).
function installBackend(options: { ignoreRole?: boolean; delayMs?: number } = {}) {
  const calls: LoginCall[] = [];
  const fetchMock = vi.fn().mockImplementation(async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input);
    if (url.endsWith('/auth/login')) {
      const body = JSON.parse(String(init?.body ?? '{}')) as LoginCall;
      calls.push(body);
      if (options.delayMs) await new Promise((r) => setTimeout(r, options.delayMs));
      if (!PERAN_ORDER.includes(body.peran as UserRole)) {
        return new Response(JSON.stringify({ error: { kode: 'VALIDASI_GAGAL', pesan: 'Data yang dikirim tidak valid' } }), {
          status: 400,
        });
      }
      const akun = Object.values(AKUN).find((a) => a.email === body.email);
      if (!akun || body.kata_sandi !== KATA_SANDI) {
        return new Response(JSON.stringify({ error: { kode: 'LOGIN_GAGAL', pesan: 'Email atau kata sandi salah' } }), {
          status: 401,
        });
      }
      if (akun.peran !== body.peran && !options.ignoreRole) {
        return new Response(JSON.stringify({ error: { kode: 'ROLE_MISMATCH', pesan: MISMATCH_MESSAGE } }), {
          status: 403,
        });
      }
      return new Response(JSON.stringify({ data: { pengguna: akun, token: `jwt-${akun.peran}` } }), { status: 200 });
    }
    if (url.endsWith('/auth/me')) {
      const token = getStoredToken() ?? '';
      const akun = Object.values(AKUN).find((a) => `jwt-${a.peran}` === token);
      return akun
        ? new Response(JSON.stringify({ data: akun }), { status: 200 })
        : new Response(JSON.stringify({ error: { kode: 'TOKEN_TIDAK_VALID', pesan: 'Token tidak valid' } }), { status: 401 });
    }
    if (url.includes('/dashboard/ringkasan-eksekutif')) {
      return new Response(JSON.stringify({ data: EXEC_SUMMARY }), { status: 200 });
    }
    if (url.includes('/penyelenggara/ringkasan')) {
      return new Response(JSON.stringify({ data: ORG_SUMMARY }), { status: 200 });
    }
    return new Response(JSON.stringify({ data: [], meta: { limit: 8, offset: 0, jumlah: 0, total: 0 } }), { status: 200 });
  });
  vi.stubGlobal('fetch', fetchMock);
  return { calls, fetchMock };
}

function renderLogin(path = '/login') {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <ToastProvider>
        <AuthProvider>
          <ErrorBoundary>
            <App />
          </ErrorBoundary>
        </AuthProvider>
      </ToastProvider>
    </MemoryRouter>,
  );
}

function pilihPortal(peran: UserRole) {
  if (peran === 'wisatawan') fireEvent.click(screen.getByRole('tab', { name: 'Wisatawan' }));
  if (peran === 'penyelenggara') fireEvent.click(screen.getByRole('tab', { name: 'Penyelenggara Event' }));
  if (peran === 'staf' || peran === 'kepala') {
    fireEvent.click(screen.getByRole('tab', { name: 'Dinas Pariwisata' }));
    fireEvent.click(screen.getByRole('button', { name: peran === 'staf' ? 'Staf Dinas' : 'Kepala Dinas' }));
  }
}

function isiForm(email: string, kataSandi: string) {
  fireEvent.change(screen.getByLabelText(/^Email/i), { target: { value: email } });
  fireEvent.change(screen.getByLabelText(/^Kata sandi/i), { target: { value: kataSandi } });
}

describe('Validasi peran saat login (portal harus cocok dengan peran akun)', () => {
  afterEach(() => {
    cleanup();
    setStoredToken(null);
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('16 kombinasi akun x portal: 4 berhasil dan 12 ditolak ROLE_MISMATCH, peran portal selalu dikirim ke backend', async () => {
    let berhasil = 0;
    let ditolak = 0;

    for (const peranAkun of PERAN_ORDER) {
      for (const peranPortal of PERAN_ORDER) {
        const { calls } = installBackend();
        renderLogin('/login');
        pilihPortal(peranPortal);
        isiForm(AKUN[peranAkun].email, KATA_SANDI);
        fireEvent.click(screen.getByRole('button', { name: /Masuk ke Portal/i }));

        const label = `akun ${peranAkun} + portal ${peranPortal}`;
        if (peranAkun === peranPortal) {
          await waitFor(() => expect(getStoredToken(), label).toBe(`jwt-${peranAkun}`), { timeout: 4000 });
          berhasil += 1;
        } else {
          expect(await screen.findByText(MISMATCH_MESSAGE), label).toBeInTheDocument();
          expect(getStoredToken(), `${label}: token tidak boleh tersimpan`).toBeNull();
          expect(screen.queryByText(/Selamat datang/i), `${label}: tanpa notifikasi sukses`).not.toBeInTheDocument();
          ditolak += 1;
        }
        expect(calls, label).toHaveLength(1);
        expect(calls[0].peran, label).toBe(peranPortal);

        cleanup();
        setStoredToken(null);
        vi.unstubAllGlobals();
      }
    }

    expect(berhasil).toBe(4);
    expect(ditolak).toBe(12);
  }, 90000);

  it('ROLE_MISMATCH: alert inline tampil, email dipertahankan, kata sandi dikosongkan, tombol kembali normal, tanpa redirect/token', async () => {
    installBackend();
    renderLogin('/login?tab=dinas');
    pilihPortal('kepala');
    isiForm(AKUN.staf.email, KATA_SANDI);
    fireEvent.click(screen.getByRole('button', { name: /Masuk ke Portal/i }));

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('Portal Tidak Sesuai');
    expect(alert).toHaveTextContent(MISMATCH_MESSAGE);

    expect(screen.getByLabelText(/^Email/i)).toHaveValue(AKUN.staf.email);
    expect(screen.getByLabelText(/^Kata sandi/i)).toHaveValue('');
    const tombol = screen.getByRole('button', { name: /Masuk ke Portal/i });
    expect(tombol).toBeEnabled();
    expect(getStoredToken()).toBeNull();
    expect(screen.getByRole('heading', { name: /Masuk sebagai Dinas Pariwisata/i })).toBeInTheDocument();
    expect(screen.queryByText(/Selamat datang/i)).not.toBeInTheDocument();
  });

  it('berpindah tab portal atau sub-peran membersihkan pesan galat dan mengosongkan kata sandi', async () => {
    installBackend();
    renderLogin('/login');
    pilihPortal('penyelenggara');
    isiForm(AKUN.staf.email, KATA_SANDI);
    fireEvent.click(screen.getByRole('button', { name: /Masuk ke Portal/i }));
    expect(await screen.findByText(MISMATCH_MESSAGE)).toBeInTheDocument();

    // Pindah ke portal lain: galat hilang, kata sandi kosong, email tetap.
    isiForm(AKUN.staf.email, KATA_SANDI);
    fireEvent.click(screen.getByRole('tab', { name: 'Dinas Pariwisata' }));
    expect(screen.queryByText(MISMATCH_MESSAGE)).not.toBeInTheDocument();
    expect(screen.getByLabelText(/^Kata sandi/i)).toHaveValue('');
    expect(screen.getByLabelText(/^Email/i)).toHaveValue(AKUN.staf.email);

    // Sub-peran Kepala Dinas ditolak untuk akun staf, lalu pindah ke Staf Dinas membersihkan galat.
    fireEvent.click(screen.getByRole('button', { name: 'Kepala Dinas' }));
    isiForm(AKUN.staf.email, KATA_SANDI);
    fireEvent.click(screen.getByRole('button', { name: /Masuk ke Portal/i }));
    expect(await screen.findByText(MISMATCH_MESSAGE)).toBeInTheDocument();
    isiForm(AKUN.staf.email, KATA_SANDI);
    fireEvent.click(screen.getByRole('button', { name: 'Staf Dinas' }));
    expect(screen.queryByText(MISMATCH_MESSAGE)).not.toBeInTheDocument();
    expect(screen.getByLabelText(/^Kata sandi/i)).toHaveValue('');

    // Setelah portal dipilih dengan benar, login akun staf berhasil.
    isiForm(AKUN.staf.email, KATA_SANDI);
    fireEvent.click(screen.getByRole('button', { name: /Masuk ke Portal/i }));
    await waitFor(() => expect(getStoredToken()).toBe('jwt-staf'), { timeout: 4000 });
  });

  it('email atau kata sandi salah tetap 401 generik tanpa mengungkap peran akun', async () => {
    const { calls } = installBackend();
    renderLogin('/login');
    pilihPortal('kepala');

    isiForm('tidak-ada@dinpar.id', KATA_SANDI);
    fireEvent.click(screen.getByRole('button', { name: /Masuk ke Portal/i }));
    expect(await screen.findByText('Email atau kata sandi salah')).toBeInTheDocument();

    isiForm(AKUN.staf.email, 'sandi-salah-123');
    fireEvent.click(screen.getByRole('button', { name: /Masuk ke Portal/i }));
    await waitFor(() => expect(calls).toHaveLength(2));
    expect(await screen.findByText('Email atau kata sandi salah')).toBeInTheDocument();
    expect(screen.queryByText(MISMATCH_MESSAGE)).not.toBeInTheDocument();
    expect(getStoredToken()).toBeNull();
  });

  it('lapisan pertahanan frontend: respons 200 dengan peran berbeda dari portal tidak membuat sesi', async () => {
    installBackend({ ignoreRole: true });
    renderLogin('/login');
    pilihPortal('kepala');
    isiForm(AKUN.staf.email, KATA_SANDI);
    fireEvent.click(screen.getByRole('button', { name: /Masuk ke Portal/i }));

    expect(await screen.findByText(MISMATCH_MESSAGE)).toBeInTheDocument();
    expect(getStoredToken()).toBeNull();
    expect(screen.queryByText(/Selamat datang/i)).not.toBeInTheDocument();
  });

  it('pilihan portal dikunci selama login berlangsung sehingga respons lama tidak dapat mengalihkan halaman', async () => {
    installBackend({ delayMs: 120 });
    renderLogin('/login');
    pilihPortal('wisatawan');
    isiForm(AKUN.wisatawan.email, KATA_SANDI);
    fireEvent.click(screen.getByRole('button', { name: /Masuk ke Portal/i }));

    await waitFor(() => expect(screen.getByRole('tab', { name: 'Penyelenggara Event' })).toBeDisabled());
    expect(screen.getByRole('tab', { name: 'Dinas Pariwisata' })).toBeDisabled();
    await waitFor(() => expect(getStoredToken()).toBe('jwt-wisatawan'), { timeout: 4000 });
  });

  it('logout lalu login dengan akun lain memakai portal masing-masing', async () => {
    installBackend();
    renderLogin('/login');
    pilihPortal('wisatawan');
    isiForm(AKUN.wisatawan.email, KATA_SANDI);
    fireEvent.click(screen.getByRole('button', { name: /Masuk ke Portal/i }));
    await waitFor(() => expect(getStoredToken()).toBe('jwt-wisatawan'), { timeout: 4000 });

    const keluar = await screen.findAllByRole('button', { name: /Keluar/i });
    fireEvent.click(keluar[0]);
    await waitFor(() => expect(getStoredToken()).toBeNull());

    cleanup();
    installBackend();
    renderLogin('/login');
    pilihPortal('kepala');
    isiForm(AKUN.kepala.email, KATA_SANDI);
    fireEvent.click(screen.getByRole('button', { name: /Masuk ke Portal/i }));
    await waitFor(() => expect(getStoredToken()).toBe('jwt-kepala'), { timeout: 4000 });
  });
});
