import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import App from '../App';
import { AuthProvider } from '../context/AuthContext';
import { ToastProvider } from '../context/ToastContext';
import { getStoredToken, setStoredToken } from '../lib/apiClient';
import type { UserRole } from '../types/api';

const ROLE_MISMATCH_MSG =
  'Akun Anda tidak sesuai dengan portal yang dipilih. Silakan pilih portal yang sesuai dengan peran akun Anda.';

function renderApp(initialPath = '/login') {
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

describe('Validasi Login Berbasis Peran (Role-Based Login Validation)', () => {
  afterEach(() => {
    cleanup();
    setStoredToken(null);
    vi.restoreAllMocks();
  });

  it('mengirim parameter peran yang tepat dari keempat pilihan tab & subtab portal', async () => {
    const receivedBodies: Array<{ email: string; kata_sandi: string; peran: UserRole }> = [];

    vi.stubGlobal(
      'fetch',
      vi.fn().mockImplementation(async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input);
        if (url.endsWith('/auth/login')) {
          const parsed = JSON.parse(String(init?.body ?? '{}')) as {
            email: string;
            kata_sandi: string;
            peran: UserRole;
          };
          receivedBodies.push(parsed);
          return new Response(
            JSON.stringify({
              error: { kode: 'ROLE_MISMATCH', pesan: ROLE_MISMATCH_MSG },
            }),
            { status: 403, headers: { 'Content-Type': 'application/json' } },
          );
        }
        return new Response(JSON.stringify({ data: { status: 'ok' } }), { status: 200 });
      }),
    );

    renderApp('/login');

    // 1) Default tab Wisatawan -> peran: 'wisatawan'
    fireEvent.change(screen.getByLabelText(/Email/i), { target: { value: 'uji@mail.id' } });
    fireEvent.change(screen.getByLabelText(/Kata sandi/i), { target: { value: 'password123' } });
    fireEvent.click(screen.getByRole('button', { name: /Masuk ke Portal/i }));
    await waitFor(() => expect(receivedBodies).toHaveLength(1));
    expect(receivedBodies[0].peran).toBe('wisatawan');

    // 2) Tab Penyelenggara Event -> peran: 'penyelenggara'
    fireEvent.click(screen.getByRole('tab', { name: /Penyelenggara Event/i }));
    fireEvent.change(screen.getByLabelText(/Kata sandi/i), { target: { value: 'password123' } });
    fireEvent.click(screen.getByRole('button', { name: /Masuk ke Portal/i }));
    await waitFor(() => expect(receivedBodies).toHaveLength(2));
    expect(receivedBodies[1].peran).toBe('penyelenggara');

    // 3) Tab Dinas Pariwisata -> default subtab Staf Dinas -> peran: 'staf'
    fireEvent.click(screen.getByRole('tab', { name: /Dinas Pariwisata/i }));
    fireEvent.change(screen.getByLabelText(/Kata sandi/i), { target: { value: 'password123' } });
    fireEvent.click(screen.getByRole('button', { name: /Masuk ke Portal/i }));
    await waitFor(() => expect(receivedBodies).toHaveLength(3));
    expect(receivedBodies[2].peran).toBe('staf');

    // 4) Subtab Kepala Dinas -> peran: 'kepala'
    fireEvent.click(screen.getByRole('button', { name: /Kepala Dinas/i }));
    fireEvent.change(screen.getByLabelText(/Kata sandi/i), { target: { value: 'password123' } });
    fireEvent.click(screen.getByRole('button', { name: /Masuk ke Portal/i }));
    await waitFor(() => expect(receivedBodies).toHaveLength(4));
    expect(receivedBodies[3].peran).toBe('kepala');
  });

  it('menangani 403 ROLE_MISMATCH: tampilkan alert inline, simpan email, kosongkan sandi, tanpa token/toast/redirect', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockImplementation(async (input: RequestInfo | URL) => {
        const url = String(input);
        if (url.endsWith('/auth/login')) {
          return new Response(
            JSON.stringify({
              error: { kode: 'ROLE_MISMATCH', pesan: ROLE_MISMATCH_MSG },
            }),
            { status: 403, headers: { 'Content-Type': 'application/json' } },
          );
        }
        return new Response(JSON.stringify({ data: { status: 'ok' } }), { status: 200 });
      }),
    );

    renderApp('/login?tab=dinas');

    // Pilih subtab Kepala Dinas tetapi masuk memakai akun Staf Dinas
    fireEvent.click(screen.getByRole('button', { name: /Kepala Dinas/i }));
    const emailInput = screen.getByLabelText(/Email/i) as HTMLInputElement;
    const passwordInput = screen.getByLabelText(/Kata sandi/i) as HTMLInputElement;

    fireEvent.change(emailInput, { target: { value: 'rani@dinpar.id' } });
    fireEvent.change(passwordInput, { target: { value: 'password123' } });
    fireEvent.click(screen.getByRole('button', { name: /Masuk ke Portal/i }));

    const alertBox = await screen.findByRole('alert');
    expect(alertBox).toHaveTextContent('Portal Tidak Sesuai');
    expect(alertBox).toHaveTextContent(ROLE_MISMATCH_MSG);

    // Email dipertahankan, kata sandi dikosongkan, tombol kembali normal, token tidak disimpan, tidak ada toast sukses
    expect(emailInput.value).toBe('rani@dinpar.id');
    expect(passwordInput.value).toBe('');
    expect(screen.getByRole('button', { name: /Masuk ke Portal/i })).not.toBeDisabled();
    expect(getStoredToken()).toBeNull();
    expect(screen.queryByText(/Selamat datang/i)).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /Masuk sebagai Dinas Pariwisata/i })).toBeInTheDocument();
  });

  it('membersihkan pesan error dan mengosongkan kata sandi saat pengguna berpindah tab atau subtab role', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({
            error: { kode: 'ROLE_MISMATCH', pesan: ROLE_MISMATCH_MSG },
          }),
          { status: 403, headers: { 'Content-Type': 'application/json' } },
        ),
      ),
    );

    renderApp('/login?tab=dinas');

    const emailInput = screen.getByLabelText(/Email/i) as HTMLInputElement;
    const passwordInput = screen.getByLabelText(/Kata sandi/i) as HTMLInputElement;

    fireEvent.change(emailInput, { target: { value: 'hartono@dinpar.id' } });
    fireEvent.change(passwordInput, { target: { value: 'password123' } });
    fireEvent.click(screen.getByRole('button', { name: /Masuk ke Portal/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Portal Tidak Sesuai');

    // Ketik ulang kata sandi lalu pindah subtab ke Kepala Dinas -> alert hilang dan kata sandi dikosongkan
    fireEvent.change(passwordInput, { target: { value: 'rahasiabaru' } });
    expect(passwordInput.value).toBe('rahasiabaru');

    fireEvent.click(screen.getByRole('button', { name: /Kepala Dinas/i }));
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(passwordInput.value).toBe('');
    expect(emailInput.value).toBe('hartono@dinpar.id');

    // Ketik lagi kata sandi lalu pindah tab utama ke Wisatawan -> kata sandi kembali dikosongkan
    fireEvent.change(passwordInput, { target: { value: 'sandilagi' } });
    fireEvent.click(screen.getByRole('tab', { name: /Wisatawan/i }));
    expect(passwordInput.value).toBe('');
    expect(emailInput.value).toBe('hartono@dinpar.id');
  });

  it('mengabaikan respons login usang apabila portal diganti sebelum request selesai', async () => {
    let resolveLogin!: (res: Response) => void;

    vi.stubGlobal(
      'fetch',
      vi.fn().mockImplementation((input: RequestInfo | URL) => {
        const url = String(input);
        if (url.endsWith('/auth/login')) {
          return new Promise<Response>((resolve) => {
            resolveLogin = resolve;
          });
        }
        return Promise.resolve(new Response(JSON.stringify({ data: { status: 'ok' } }), { status: 200 }));
      }),
    );

    renderApp('/login');

    fireEvent.change(screen.getByLabelText(/Email/i), { target: { value: 'andi@mail.id' } });
    fireEvent.change(screen.getByLabelText(/Kata sandi/i), { target: { value: 'password123' } });
    fireEvent.click(screen.getByRole('button', { name: /Masuk ke Portal/i }));

    await waitFor(() => expect(typeof resolveLogin).toBe('function'));

    // Saat menunggu jaringan, percobaan dibatalkan bila portal berubah lewat parameter navigasi baru
    // (atau panggilan changePortal); di sini kita picu perpindahan lewat link header Masuk / Portal Dinas & Mitra
    fireEvent.click(screen.getAllByRole('link', { name: /Portal Dinas & Mitra/i })[0]);

    // Respons lama akhirnya selesai tetapi harus diabaikan
    resolveLogin(
      new Response(
        JSON.stringify({
          data: {
            token: 'jwt-stale-should-not-save',
            pengguna: { id_pengguna: 7, nama: 'Andi Wisatawan', email: 'andi@mail.id', peran: 'wisatawan' },
          },
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      ),
    );

    await new Promise((r) => setTimeout(r, 50));
    expect(getStoredToken()).toBeNull();
    expect(screen.getByRole('heading', { name: /Masuk sebagai Penyelenggara/i })).toBeInTheDocument();
  });

  it('tidak mengalihkan ke rute redirect milik role lain jika pengguna berpindah portal sebelum login', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockImplementation(async (input: RequestInfo | URL) => {
        const url = String(input);
        if (url.endsWith('/auth/login')) {
          return new Response(
            JSON.stringify({
              data: {
                token: 'jwt-wisatawan-ok',
                pengguna: { id_pengguna: 7, nama: 'Andi', email: 'andi@mail.id', peran: 'wisatawan' },
              },
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } },
          );
        }
        if (url.includes('/events')) {
          return new Response(JSON.stringify({ data: [], meta: { limit: 12, offset: 0, jumlah: 0, total: 0 } }), {
            status: 200,
          });
        }
        return new Response(JSON.stringify({ data: { status: 'ok' } }), { status: 200 });
      }),
    );

    // Pengguna awalnya diarahkan dari /kepala-dinas ke /login?redirect=%2Fkepala-dinas, lalu login di tab Wisatawan
    renderApp('/login?redirect=%2Fkepala-dinas');

    fireEvent.change(screen.getByLabelText(/Email/i), { target: { value: 'andi@mail.id' } });
    fireEvent.change(screen.getByLabelText(/Kata sandi/i), { target: { value: 'password123' } });
    fireEvent.click(screen.getByRole('button', { name: /Masuk ke Portal/i }));

    // Harus dialihkan ke beranda wisatawan (/events), bukan halaman 403 /kepala-dinas
    await waitFor(() => {
      expect(screen.queryByText(/Anda Tidak Memiliki Akses/i)).not.toBeInTheDocument();
      expect(getStoredToken()).toBe('jwt-wisatawan-ok');
    });
  });
});
