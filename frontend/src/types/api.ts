export type UserRole = 'wisatawan' | 'penyelenggara' | 'staf' | 'kepala';

export type ApprovalStatus = 'diajukan' | 'disetujui' | 'ditolak';

export type EventLifecycleStatus =
  | 'draft'
  | 'diajukan'
  | 'ditolak'
  | 'dipublikasikan'
  | 'berlangsung'
  | 'selesai'
  | 'dievaluasi';

export interface User {
  id_pengguna: number;
  nama: string;
  email: string;
  peran: UserRole;
}

export interface AuthResponse {
  pengguna: User;
  token: string;
}

export interface ApiMeta {
  limit: number;
  offset: number;
  jumlah: number;
  total?: number;
  total_tiket?: number;
  nilai_pesanan?: number;
}

export interface ApiResponse<T> {
  data: T;
  meta?: ApiMeta;
}

export interface ApiErrorDetail {
  bagian: string;
  field: string | null;
  pesan: string;
}

export interface ApiErrorBody {
  error: {
    kode: string;
    pesan: string;
    detail?: ApiErrorDetail[];
  };
}

export interface EventItem {
  id_event: number;
  nama_event: string;
  deskripsi: string | null;
  lokasi: string;
  tanggal_mulai: string;
  tanggal_selesai: string;
  harga_tiket: number;
  id_penyelenggara: number;
  penyelenggara: string;
  email_penyelenggara?: string;
  status_izin: ApprovalStatus | null;
  catatan_izin?: string | null;
  status_kerja_sama: ApprovalStatus | null;
  kuota_tiket: number | null;
  tiket_terjual: number;
  sisa_tiket: number | null;
  jumlah_dampak: number;
  masih_berlaku: boolean;
  sedang_berlangsung: boolean;
  akan_datang: boolean;
  bisa_dipesan: boolean;
  status_siklus: EventLifecycleStatus;
}

export interface IzinItem {
  id_izin: number;
  id_event: number;
  id_pemroses: number | null;
  tanggal_pengajuan: string;
  status: ApprovalStatus;
  catatan: string | null;
  tanggal_diproses: string | null;
  nama_event: string;
  id_penyelenggara: number;
  diproses_oleh: string | null;
}

export interface KerjaSamaItem {
  id_kerja_sama: number;
  id_event: number;
  id_pemroses: number | null;
  jumlah_tiket_diajukan: number;
  keterangan: string | null;
  tanggal_pengajuan: string;
  status: ApprovalStatus;
  tanggal_diproses: string | null;
  nama_event: string;
  id_penyelenggara: number;
  diproses_oleh: string | null;
}

export interface TiketItem {
  id_tiket: number;
  kode_tiket: string;
  id_event: number;
  nama_event: string;
  lokasi: string;
  tanggal_mulai: string;
  tanggal_selesai: string;
  penyelenggara?: string;
  id_pemesan: number;
  nama_pemesan?: string;
  email_pemesan?: string;
  jumlah: number;
  harga_satuan: number;
  total: number;
  tanggal_pesan: string;
}

export interface PemesanTiketItem {
  id_tiket: number;
  kode_tiket: string;
  id_event?: number;
  nama_event?: string;
  lokasi?: string;
  tanggal_mulai?: string;
  tanggal_selesai?: string;
  jumlah: number;
  harga_satuan: number;
  total: number;
  tanggal_pesan: string;
  id_pemesan: number;
  nama_pemesan: string;
  email_pemesan: string;
}

export interface DataDampakItem {
  id_dampak: number;
  id_event: number;
  id_pencatat: number;
  tanggal_catat: string;
  jumlah_pengunjung: number;
  lama_tinggal_hari: number;
  pengeluaran_rata_rata: number;
  persepsi_warga_persen: number | null;
  sumber_data: string;
  nama_event: string;
  pencatat: string;
}

export interface OrganizerSummary {
  ringkasan: {
    total_event: number;
    event_mendatang?: number;
    event_berlangsung?: number;
    event_selesai?: number;
    event_disetujui: number;
    event_diajukan: number;
    event_ditolak: number;
    event_draft: number;
    total_pengajuan_izin?: number;
    izin_disetujui?: number;
    izin_diajukan?: number;
    izin_ditolak?: number;
    total_kerja_sama?: number;
    kerja_sama_disetujui?: number;
    kerja_sama_diajukan?: number;
    kerja_sama_ditolak?: number;
    total_tiket_terjual: number;
    total_pesanan: number;
    nilai_pesanan_total: number;
  };
  per_event: Array<{
    id_event: number;
    nama_event: string;
    lokasi: string;
    tanggal_mulai: string;
    tanggal_selesai: string;
    harga_tiket: number;
    status_izin: ApprovalStatus | null;
    catatan_izin: string | null;
    status_kerja_sama: ApprovalStatus | null;
    kuota_tiket: number | null;
    tiket_terjual: number;
    nilai_pesanan: number;
    jumlah_pesanan: number;
    jumlah_dampak: number;
    masih_berlaku?: boolean;
    sedang_berlangsung?: boolean;
    akan_datang?: boolean;
    status_siklus?: EventLifecycleStatus;
  }>;
}

export interface ExecutiveSummary {
  event: {
    total_event: number;
    berizin_disetujui: number;
    sedang_berlangsung: number;
    sudah_selesai: number;
    belum_dievaluasi: number;
  };
  perizinan: {
    diajukan: number;
    disetujui: number;
    ditolak: number;
  };
  kerja_sama: {
    diajukan: number;
    disetujui: number;
    ditolak: number;
    total_kuota_disetujui: number;
  };
  pemesanan_tiket: {
    total_transaksi: number;
    total_tiket_dipesan: number;
    nilai_pesanan_bruto: number;
  };
  dampak_pariwisata: {
    jumlah_laporan_dampak: number;
    total_event_terevaluasi: number;
    total_pengunjung_tercatat: number;
    rata_lama_tinggal_hari: number | null;
    rata_pengeluaran_rupiah: number | null;
    rata_persepsi_warga_persen: number | null;
    jumlah_survei_persepsi: number;
  };
  perbandingan_event: Array<{
    id_event: number;
    nama_event: string;
    lokasi: string;
    tanggal_mulai: string;
    tanggal_selesai: string;
    harga_tiket: number;
    penyelenggara: string;
    status_izin: ApprovalStatus | null;
    kuota_tiket: number | null;
    tiket_terjual: number;
    nilai_pesanan: number;
    total_pengunjung: number;
    rata_lama_tinggal: number | null;
    rata_pengeluaran: number | null;
    rata_persepsi_warga: number | null;
    jumlah_laporan_dampak: number;
  }>;
  tren_dampak: Array<{
    id_dampak: number;
    id_event: number;
    nama_event: string;
    tanggal_catat: string;
    jumlah_pengunjung: number;
    lama_tinggal_hari: number;
    pengeluaran_rata_rata: number;
    persepsi_warga_persen: number | null;
    sumber_data: string;
  }>;
}
