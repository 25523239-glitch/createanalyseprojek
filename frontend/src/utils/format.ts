import type { ApprovalStatus, EventLifecycleStatus, UserRole } from '../types/api';

const BULAN_PENDEK = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
const BULAN_PANJANG = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];

export function formatRupiah(nominal: number | null | undefined): string {
  if (nominal === null || nominal === undefined || Number.isNaN(nominal)) return '—';
  if (nominal === 0) return 'Gratis';
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(nominal);
}

export function formatRupiahAngka(nominal: number | null | undefined): string {
  if (nominal === null || nominal === undefined || Number.isNaN(nominal)) return '—';
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(nominal);
}

export function formatAngka(n: number | null | undefined): string {
  if (n === null || n === undefined || Number.isNaN(n)) return '—';
  return new Intl.NumberFormat('id-ID').format(n);
}

export function formatJumlahPengguna(jumlah: number | null | undefined): string {
  const aman = jumlah === null || jumlah === undefined || Number.isNaN(jumlah) ? 0 : Math.max(0, Math.trunc(jumlah));
  return `${new Intl.NumberFormat('id-ID').format(aman)} pengguna`;
}

export function formatDesimal(n: number | null | undefined, digits = 2): string {
  if (n === null || n === undefined || Number.isNaN(n)) return '—';
  return new Intl.NumberFormat('id-ID', {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(n);
}

export function parseIsoDateParts(dateStr: string) {
  const clean = dateStr.slice(0, 10);
  const [y, m, d] = clean.split('-').map(Number);
  return { y, m, d, valid: Boolean(y && m && d) };
}

export function formatTanggal(dateStr: string | null | undefined): string {
  if (!dateStr) return '—';
  const { y, m, d, valid } = parseIsoDateParts(dateStr);
  if (!valid) return dateStr;
  return `${d} ${BULAN_PENDEK[m - 1]} ${y}`;
}

export function formatTanggalPanjang(dateStr: string | null | undefined): string {
  if (!dateStr) return '—';
  const { y, m, d, valid } = parseIsoDateParts(dateStr);
  if (!valid) return dateStr;
  return `${d} ${BULAN_PANJANG[m - 1]} ${y}`;
}

export function formatRentangTanggal(mulai: string, selesai: string): string {
  if (!mulai) return '—';
  if (!selesai || mulai.slice(0, 10) === selesai.slice(0, 10)) {
    return formatTanggal(mulai);
  }
  const a = parseIsoDateParts(mulai);
  const b = parseIsoDateParts(selesai);
  if (!a.valid || !b.valid) return `${mulai} – ${selesai}`;
  if (a.y === b.y && a.m === b.m) {
    return `${a.d}–${b.d} ${BULAN_PENDEK[a.m - 1]} ${a.y}`;
  }
  if (a.y === b.y) {
    return `${a.d} ${BULAN_PENDEK[a.m - 1]} – ${b.d} ${BULAN_PENDEK[b.m - 1]} ${a.y}`;
  }
  return `${formatTanggal(mulai)} – ${formatTanggal(selesai)}`;
}

export function getPillTanggal(dateStr: string): { hari: string; bulan: string } {
  const { m, d, valid } = parseIsoDateParts(dateStr);
  if (!valid) return { hari: '--', bulan: '---' };
  return { hari: String(d).padStart(2, '0'), bulan: BULAN_PENDEK[m - 1] ?? '' };
}

export function formatDateTime(dtStr: string | null | undefined): string {
  if (!dtStr) return '—';
  const normalized = dtStr.replace(' ', 'T');
  const dt = new Date(normalized);
  if (Number.isNaN(dt.getTime())) return dtStr;
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(dt);
}

// Memetakan visual poster statis dari aset resmi Figma berdasarkan kata kunci event (hanya ilustrasi visual, data tetap 100% dari API).
const FIGMA_IMAGES = [
  { match: /lampion|tamansari|taman sari/i, src: '/images/figma/lampion.jpg' },
  { match: /artjog|seni|pameran|galeri/i, src: '/images/figma/artjog.jpg' },
  { match: /layang|pantai|parangtritis|parangkusumo/i, src: '/images/figma/layang-layang.jpg' },
  { match: /ramayana|prambanan|sendratari|tari/i, src: '/images/figma/ramayana.jpg' },
  { match: /kangen|kuliner|pasar|taman budaya/i, src: '/images/figma/pasar-kangen.jpg' },
  { match: /jazz|musik|konser|gamelan/i, src: '/images/figma/prambanan-jazz.jpg' },
  { match: /batik|heritage|kotagede|cagar/i, src: '/images/figma/batik.jpg' },
  { match: /malioboro|sekaten|alun|keraton|kraton/i, src: '/images/figma/malioboro.jpg' },
];

export function getEventIllustration(namaEvent: string, lokasi: string, idEvent: number): string {
  const gabungan = `${namaEvent} ${lokasi}`;
  const found = FIGMA_IMAGES.find((item) => item.match.test(gabungan));
  if (found) return found.src;
  const fallbackPool = FIGMA_IMAGES.map((i) => i.src);
  return fallbackPool[Math.abs(idEvent) % fallbackPool.length];
}

export function getRoleLabel(peran: UserRole): string {
  switch (peran) {
    case 'wisatawan':
      return 'Wisatawan';
    case 'penyelenggara':
      return 'Penyelenggara Event';
    case 'staf':
      return 'Staf Dinas';
    case 'kepala':
      return 'Kepala Dinas';
  }
}

export function getHomePathForRole(peran: UserRole): string {
  switch (peran) {
    case 'wisatawan':
      return '/events';
    case 'penyelenggara':
      return '/penyelenggara';
    case 'staf':
      return '/staf';
    case 'kepala':
      return '/kepala-dinas';
  }
}

export function getApprovalLabel(status: ApprovalStatus | null): string {
  if (!status) return 'Belum Diajukan';
  switch (status) {
    case 'diajukan':
      return 'Diajukan';
    case 'disetujui':
      return 'Disetujui';
    case 'ditolak':
      return 'Ditolak';
  }
}

export function getLifecycleLabel(siklus: EventLifecycleStatus): string {
  switch (siklus) {
    case 'draft':
      return 'Draft';
    case 'diajukan':
      return 'Menunggu Verifikasi';
    case 'ditolak':
      return 'Izin Ditolak';
    case 'dipublikasikan':
      return 'Dipublikasikan';
    case 'berlangsung':
      return 'Berlangsung';
    case 'selesai':
      return 'Selesai (Belum Evaluasi)';
    case 'dievaluasi':
      return 'Selesai & Dievaluasi';
  }
}
