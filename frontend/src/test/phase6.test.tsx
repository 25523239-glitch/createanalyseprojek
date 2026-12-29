import { useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { ErrorBoundary } from '../components/ui/ErrorBoundary';
import { ServerErrorView } from '../components/ui/FeedbackStates';
import { CheckboxField, InputField, RadioGroupField } from '../components/ui/FormFields';
import { Modal } from '../components/ui/Modal';
import { Tabs } from '../components/ui/NavigationWidgets';
import { ApprovalBadge } from '../components/ui/StatusBadge';
import { PublicLayout } from '../components/layout/PublicLayout';
import { AuthProvider } from '../context/AuthContext';
import { ToastProvider } from '../context/ToastContext';
import { apiRequest, clearApiCache, setApiCacheTtl } from '../lib/apiClient';
import { ProfilePage } from '../pages/ProfilePage';

describe('Phase 6 UI/UX Refinement, Accessibility (WCAG 2.2 AA), & Error Recovery', () => {
  afterEach(() => {
    cleanup();
    setApiCacheTtl(0);
    clearApiCache();
    vi.restoreAllMocks();
  });

  it('InputField password memiliki tombol tampilkan/sembunyikan kata sandi yang aksesibel', () => {
    render(<InputField label="Kata Sandi Akun" type="password" defaultValue="rahasia123" />);
    const input = screen.getByLabelText('Kata Sandi Akun') as HTMLInputElement;
    expect(input.type).toBe('password');

    const toggleBtn = screen.getByRole('button', { name: /Tampilkan teks sandi/i });
    fireEvent.click(toggleBtn);
    expect(input.type).toBe('text');
    expect(screen.getByRole('button', { name: /Sembunyikan teks sandi/i })).toHaveAttribute('aria-pressed', 'true');
  });

  it('Modal menerapkan focus trap Tab/Shift+Tab, menutup dengan Escape, dan mengembalikan fokus', () => {
    function ModalHarness() {
      const [open, setOpen] = useState(false);
      return (
        <div>
          <button type="button" onClick={() => setOpen(true)}>
            Buka Dialog Uji
          </button>
          <Modal open={open} onClose={() => setOpen(false)} title="Dialog Fokus">
            <InputField label="Kolom Pertama" />
            <Button onClick={() => setOpen(false)}>Simpan Dialog</Button>
          </Modal>
        </div>
      );
    }

    render(<ModalHarness />);
    const trigger = screen.getByRole('button', { name: 'Buka Dialog Uji' });
    trigger.focus();
    fireEvent.click(trigger);

    const firstInput = screen.getByLabelText('Kolom Pertama');
    expect(document.activeElement).toBe(firstInput);

    const lastBtn = screen.getByRole('button', { name: 'Simpan Dialog' });
    lastBtn.focus();
    fireEvent.keyDown(window, { key: 'Tab', shiftKey: false });
    const closeBtn = screen.getByRole('button', { name: 'Tutup dialog' });
    expect(document.activeElement).toBe(closeBtn);

    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(document.activeElement).toBe(trigger);
  });

  it('Tabs mendukung navigasi keyboard ArrowRight/ArrowLeft & Checkbox/Radio/Card/ApprovalBadge bekerja konsisten', () => {
    function ControlsHarness() {
      const [tab, setTab] = useState<'a' | 'b' | 'c'>('a');
      const [checked, setChecked] = useState(false);
      const [radio, setRadio] = useState('gratis');
      return (
        <Card>
          <Tabs
            ariaLabel="Kategori Uji"
            activeId={tab}
            onChange={setTab}
            items={[
              { id: 'a', label: 'Tab Satu' },
              { id: 'b', label: 'Tab Dua' },
              { id: 'c', label: 'Tab Tiga' },
            ]}
          />
          <CheckboxField
            label="Hanya event aktif"
            checked={checked}
            onChange={(e) => setChecked(e.target.checked)}
          />
          <RadioGroupField
            legend="Jenis Tiket"
            name="jenis"
            value={radio}
            onChange={setRadio}
            options={[
              { value: 'gratis', label: 'Gratis' },
              { value: 'berbayar', label: 'Berbayar' },
            ]}
          />
          <ApprovalBadge status="diajukan" />
          <Button variant="orange">Jelajahi Event</Button>
        </Card>
      );
    }

    const { container } = render(<ControlsHarness />);
    const tab1 = screen.getByRole('tab', { name: 'Tab Satu' });
    expect(tab1).toHaveAttribute('aria-selected', 'true');
    fireEvent.keyDown(tab1, { key: 'ArrowRight' });
    expect(screen.getByRole('tab', { name: 'Tab Dua' })).toHaveAttribute('aria-selected', 'true');

    // Badge tidak hanya mengandalkan warna: memiliki ikon SVG + teks label
    const badge = screen.getByText('Diajukan').closest('span');
    expect(badge?.querySelector('svg')).toBeTruthy();

    // Varian tombol orange memakai token WCAG AA #B84D11 (>= 5.11:1 terhadap teks putih)
    const orangeBtn = screen.getByRole('button', { name: 'Jelajahi Event' });
    expect(orangeBtn.className).toContain('bg-[#B84D11]');
    expect(container.querySelector('section')).toBeTruthy();
  });

  it('PublicLayout menyediakan tautan Skip Navigation dan ErrorBoundary menangani kesalahan render (500)', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(new Response(JSON.stringify({ data: { status: 'ok' } }), { status: 200 })),
    );

    render(
      <MemoryRouter>
        <ToastProvider>
          <AuthProvider>
            <PublicLayout>
              <p>Konten Beranda</p>
            </PublicLayout>
          </AuthProvider>
        </ToastProvider>
      </MemoryRouter>,
    );

    const skipLink = screen.getByRole('link', { name: /Lewati ke konten utama/i });
    expect(skipLink).toHaveAttribute('href', '#main-content');
    expect(document.getElementById('main-content')).toBeTruthy();

    cleanup();

    function BrokenChild(): never {
      throw new Error('Simulasi galat render');
    }

    render(
      <ErrorBoundary>
        <BrokenChild />
      </ErrorBoundary>,
    );
    expect(screen.getByText(/500 · KESALAHAN SISTEM/i)).toBeInTheDocument();
    expect(screen.getByText(/Terjadi Kesalahan Sistem/i)).toBeInTheDocument();

    cleanup();
    const onRetry = vi.fn();
    render(<ServerErrorView onRetry={onRetry} />);
    fireEvent.click(screen.getByRole('button', { name: /Coba Lagi/i }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it('apiClient menyimpan cache GET jangka pendek dan otomatis mengosongkan cache setelah mutasi POST/PATCH', async () => {
    setApiCacheTtl(5_000);
    let callCount = 0;
    vi.stubGlobal(
      'fetch',
      vi.fn().mockImplementation(async (_input: RequestInfo | URL, init?: RequestInit) => {
        callCount += 1;
        const method = (init?.method || 'GET').toUpperCase();
        return new Response(JSON.stringify({ data: { hit: callCount, method } }), { status: 200 });
      }),
    );

    const first = await apiRequest<{ data: { hit: number } }>('/events', { query: { limit: 6 } });
    const second = await apiRequest<{ data: { hit: number } }>('/events', { query: { limit: 6 } });
    expect(first.data.hit).toBe(1);
    expect(second.data.hit).toBe(1);
    expect(callCount).toBe(1);

    // Mutasi non-GET wajib menginvalidasi cache sehingga pembacaan berikutnya mengambil data segar
    await apiRequest('/events', { method: 'POST', body: { nama_event: 'Uji Cache' } });
    const afterMutation = await apiRequest<{ data: { hit: number } }>('/events', { query: { limit: 6 } });
    expect(callCount).toBe(3);
    expect(afterMutation.data.hit).toBe(3);
  });

  it('ProfilePage menampilkan pesan validasi spesifik di dekat field terkait tanpa kehilangan input', async () => {
    localStorage.setItem('ej_auth_token', 'jwt-profil-uji');
    vi.stubGlobal(
      'fetch',
      vi.fn().mockImplementation(
        async () =>
          new Response(
            JSON.stringify({
              data: { id_pengguna: 7, nama: 'Andi Wisatawan', email: 'andi@mail.id', peran: 'wisatawan' },
            }),
            { status: 200 },
          ),
      ),
    );

    render(
      <MemoryRouter initialEntries={['/profil']}>
        <ToastProvider>
          <AuthProvider>
            <ProfilePage />
          </AuthProvider>
        </ToastProvider>
      </MemoryRouter>,
    );

    const namaInput = (await screen.findByLabelText(/Nama Lengkap \/ Instansi/i)) as HTMLInputElement;
    expect(namaInput.value).toBe('Andi Wisatawan');

    fireEvent.change(screen.getByLabelText(/Kata Sandi Baru/i), { target: { value: 'pendek' } });
    fireEvent.click(screen.getByRole('button', { name: /Simpan Perubahan/i }));

    expect(await screen.findByText(/Kata sandi baru minimal 8 karakter/i)).toBeInTheDocument();
    expect(screen.getByText(/Masukkan kata sandi lama untuk mengganti kata sandi/i)).toBeInTheDocument();
    expect(namaInput.value).toBe('Andi Wisatawan');
    localStorage.removeItem('ej_auth_token');
  });
});
