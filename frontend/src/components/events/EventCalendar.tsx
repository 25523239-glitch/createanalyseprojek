import { useEffect, useMemo, useRef, useState } from 'react';
import { CalendarDays, ChevronLeft, ChevronRight, MapPin, Ticket } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { EventItem } from '../../types/api';
import { formatRentangTanggal, formatRupiah, formatTanggalPanjang } from '../../utils/format';
import { Button } from '../ui/Button';
import { EmptyState } from '../ui/FeedbackStates';
import { LifecycleBadge, StatusBadge } from '../ui/StatusBadge';

const NAMA_BULAN = [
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

const NAMA_HARI = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];

function toIsoDate(year: number, monthIndex: number, day: number): string {
  const m = String(monthIndex + 1).padStart(2, '0');
  const d = String(day).padStart(2, '0');
  return `${year}-${m}-${d}`;
}

function getTodayIso(): string {
  const now = new Date();
  return toIsoDate(now.getFullYear(), now.getMonth(), now.getDate());
}

function eventCoversDate(ev: EventItem, isoDate: string): boolean {
  const start = ev.tanggal_mulai.slice(0, 10);
  const end = ev.tanggal_selesai.slice(0, 10);
  return isoDate >= start && isoDate <= end;
}

function eventOverlapsMonth(ev: EventItem, year: number, monthIndex: number): boolean {
  const firstDay = toIsoDate(year, monthIndex, 1);
  const lastDayNum = new Date(year, monthIndex + 1, 0).getDate();
  const lastDay = toIsoDate(year, monthIndex, lastDayNum);
  const start = ev.tanggal_mulai.slice(0, 10);
  const end = ev.tanggal_selesai.slice(0, 10);
  return start <= lastDay && end >= firstDay;
}

interface EventCalendarProps {
  events: EventItem[];
  loading?: boolean;
}

export function EventCalendar({ events, loading = false }: EventCalendarProps) {
  const todayIso = getTodayIso();

  const now = new Date();
  const [viewYear, setViewYear] = useState<number>(now.getFullYear());
  const [viewMonth, setViewMonth] = useState<number>(now.getMonth());
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const autoPositionedRef = useRef(false);

  // Begitu data event selesai dimuat pertama kali, bila bulan ini kosong namun ada event mendatang, arahkan kalender ke bulan event mendatang terdekat.
  useEffect(() => {
    if (autoPositionedRef.current || events.length === 0) return;
    autoPositionedRef.current = true;
    const curYear = new Date().getFullYear();
    const curMonth = new Date().getMonth();
    if (events.some((ev) => eventOverlapsMonth(ev, curYear, curMonth))) return;
    const upcoming = events
      .filter((ev) => ev.tanggal_selesai.slice(0, 10) >= todayIso)
      .sort((a, b) => a.tanggal_mulai.localeCompare(b.tanggal_mulai))[0];
    if (upcoming) {
      const [y, m] = upcoming.tanggal_mulai.slice(0, 10).split('-').map(Number);
      if (y && m) {
        setViewYear(y);
        setViewMonth(m - 1);
      }
    }
  }, [events, todayIso]);

  const monthEvents = useMemo(
    () => events.filter((ev) => eventOverlapsMonth(ev, viewYear, viewMonth)),
    [events, viewYear, viewMonth],
  );

  const activeEvents = useMemo(() => {
    if (!selectedDate) return monthEvents;
    return events.filter((ev) => eventCoversDate(ev, selectedDate));
  }, [events, monthEvents, selectedDate]);

  const calendarCells = useMemo(() => {
    const firstOfMonth = new Date(viewYear, viewMonth, 1);
    const totalDays = new Date(viewYear, viewMonth + 1, 0).getDate();
    // Senin = 0, Minggu = 6
    const startOffset = (firstOfMonth.getDay() + 6) % 7;
    const cells: Array<{ day: number | null; iso: string | null; count: number; isMultiDay: boolean }> = [];

    for (let i = 0; i < startOffset; i++) {
      cells.push({ day: null, iso: null, count: 0, isMultiDay: false });
    }
    for (let day = 1; day <= totalDays; day++) {
      const iso = toIsoDate(viewYear, viewMonth, day);
      const dayEvents = monthEvents.filter((ev) => eventCoversDate(ev, iso));
      const hasMulti = dayEvents.some((ev) => ev.tanggal_mulai.slice(0, 10) !== ev.tanggal_selesai.slice(0, 10));
      cells.push({ day, iso, count: dayEvents.length, isMultiDay: hasMulti });
    }
    return cells;
  }, [viewYear, viewMonth, monthEvents]);

  function handlePrevMonth() {
    setSelectedDate(null);
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  }

  function handleNextMonth() {
    setSelectedDate(null);
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  }

  function handleGoToday() {
    const now = new Date();
    setViewYear(now.getFullYear());
    setViewMonth(now.getMonth());
    setSelectedDate(todayIso);
  }

  const yearOptions = useMemo(() => {
    const years = new Set<number>([new Date().getFullYear(), viewYear]);
    for (const ev of events) {
      const y1 = Number(ev.tanggal_mulai.slice(0, 4));
      const y2 = Number(ev.tanggal_selesai.slice(0, 4));
      if (y1) years.add(y1);
      if (y2) years.add(y2);
    }
    years.add(new Date().getFullYear() + 1);
    return Array.from(years).sort((a, b) => a - b);
  }, [events, viewYear]);

  return (
    <section
      aria-label="Kalender Event Pariwisata"
      className="rounded-[24px] border border-[#DCE5D6] bg-white p-5 shadow-[0_8px_24px_rgba(22,38,31,0.04)] sm:p-8"
    >
      <div className="grid gap-8 lg:grid-cols-12">
        {/* Kolom Kiri: Kalender Bulanan Interaktif */}
        <div className="lg:col-span-5 lg:border-r lg:border-[#E1E7DF] lg:pr-8">
          <div className="mb-5">
            <p className="text-[11px] font-bold tracking-widest text-[#8B672D] uppercase">KALENDER EVENT</p>
            <h2 className="font-display-jogja mt-1 text-2xl text-[#2D5241] sm:text-3xl">
              Jelajahi Tanggal Pastinya.
            </h2>
          </div>

          <div className="rounded-[18px] border border-[#E1E7DF] bg-[#FAF7F2]/60 p-4">
            {/* Navigasi Bulan & Tahun */}
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={handlePrevMonth}
                  aria-label="Bulan sebelumnya"
                  className="flex h-10 w-10 items-center justify-center rounded-full border border-[#E1E7DF] bg-white text-[#16261F] transition-colors duration-200 hover:bg-[#183B2B] hover:text-white"
                >
                  <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={handleNextMonth}
                  aria-label="Bulan berikutnya"
                  className="flex h-10 w-10 items-center justify-center rounded-full border border-[#E1E7DF] bg-white text-[#16261F] transition-colors duration-200 hover:bg-[#183B2B] hover:text-white"
                >
                  <ChevronRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>

              <div className="flex items-center gap-1.5">
                <select
                  aria-label="Pilih bulan kalender"
                  value={viewMonth}
                  onChange={(e) => {
                    setSelectedDate(null);
                    setViewMonth(Number(e.target.value));
                  }}
                  className="min-h-[38px] rounded-lg border border-[#E1E7DF] bg-white px-2.5 py-1.5 text-xs font-bold text-[#16261F] focus:border-[#2D5241] focus:outline-none"
                >
                  {NAMA_BULAN.map((nama, idx) => (
                    <option key={nama} value={idx}>
                      {nama}
                    </option>
                  ))}
                </select>
                <select
                  aria-label="Pilih tahun kalender"
                  value={viewYear}
                  onChange={(e) => {
                    setSelectedDate(null);
                    setViewYear(Number(e.target.value));
                  }}
                  className="min-h-[38px] rounded-lg border border-[#E1E7DF] bg-white px-2 py-1.5 text-xs font-bold text-[#16261F] focus:border-[#2D5241] focus:outline-none"
                >
                  {yearOptions.map((yr) => (
                    <option key={yr} value={yr}>
                      {yr}
                    </option>
                  ))}
                </select>
              </div>

              <button
                type="button"
                onClick={handleGoToday}
                className="min-h-[38px] rounded-full border border-[#E1E7DF] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#183B2B] transition-colors duration-200 hover:bg-[#183B2B] hover:text-white"
              >
                Hari Ini
              </button>
            </div>

            {/* Header Hari */}
            <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-bold text-[#5A6860]">
              {NAMA_HARI.map((h, i) => (
                <div key={h} className={`py-1 ${i >= 5 ? 'text-[#8B672D]' : ''}`}>
                  {h}
                </div>
              ))}
            </div>

            {/* Grid Tanggal */}
            <div className="mt-1 grid grid-cols-7 gap-1">
              {calendarCells.map((cell, idx) => {
                if (!cell.day || !cell.iso) {
                  return <div key={`empty-${idx}`} className="h-10" aria-hidden="true" />;
                }
                const isSelected = selectedDate === cell.iso;
                const isToday = cell.iso === todayIso;
                const hasEvents = cell.count > 0;
                return (
                  <button
                    key={cell.iso}
                    type="button"
                    onClick={() => setSelectedDate(isSelected ? null : cell.iso)}
                    aria-pressed={isSelected}
                    aria-label={`${formatTanggalPanjang(cell.iso)}${hasEvents ? `, ${cell.count} event` : ', tidak ada event'}`}
                    className={`relative flex h-10 cursor-pointer flex-col items-center justify-center rounded-xl text-xs font-semibold transition-colors duration-200 ${
                      isSelected
                        ? 'bg-[#183B2B] text-white shadow-xs'
                        : hasEvents
                          ? 'bg-[#DCE5D6]/85 text-[#16261F] hover:bg-[#2D5241] hover:text-white'
                          : 'bg-white text-[#16261F] hover:bg-[#EAE0D3]/60'
                    } ${isToday && !isSelected ? 'ring-1 ring-[#C49A5A]' : ''}`}
                  >
                    <span>{cell.day}</span>
                    {hasEvents && (
                      <span
                        aria-hidden="true"
                        className={`mt-0.5 h-1.5 w-1.5 rounded-full ${
                          isSelected ? 'bg-[#C49A5A]' : cell.isMultiDay ? 'bg-[#8B672D]' : 'bg-[#2D5241]'
                        }`}
                      />
                    )}
                  </button>
                );
              })}
            </div>

            {/* Legenda */}
            <div className="mt-4 flex flex-wrap items-center gap-4 border-t border-[#E1E7DF] pt-3 text-[11px] text-[#5A6860]">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-[#2D5241]" />
                Tanggal dengan event
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-[#8B672D]" />
                Event multi-hari
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm border border-[#C49A5A]" />
                Hari ini
              </span>
            </div>
          </div>
        </div>

        {/* Kolom Kanan: Daftar Event pada Bulan / Tanggal Terpilih */}
        <div className="flex flex-col justify-between lg:col-span-7">
          <div>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-xs font-semibold text-[#5A6860]">
                  {selectedDate
                    ? `Jadwal tanggal ${formatTanggalPanjang(selectedDate)}`
                    : `Jadwal bulan ${NAMA_BULAN[viewMonth]} ${viewYear}`}
                </p>
                <div className="mt-1 flex flex-wrap items-center gap-2">
                  <StatusBadge tone={activeEvents.length > 0 ? 'success' : 'neutral'}>
                    {activeEvents.length} event ditemukan
                  </StatusBadge>
                  {selectedDate && (
                    <button
                      type="button"
                      onClick={() => setSelectedDate(null)}
                      className="cursor-pointer text-xs font-semibold text-[#2D5241] hover:underline"
                    >
                      Tampilkan seluruh bulan
                    </button>
                  )}
                </div>
              </div>
              <StatusBadge tone="gold">Tiket terintegrasi dengan E-Ticket resmi</StatusBadge>
            </div>

            {loading ? (
              <div className="space-y-3" aria-busy="true">
                <div className="h-28 animate-pulse rounded-2xl bg-[#EAE0D3]/60" />
                <div className="h-28 animate-pulse rounded-2xl bg-[#EAE0D3]/60" />
              </div>
            ) : activeEvents.length === 0 ? (
              <EmptyState
                title={selectedDate ? 'Tidak ada event pada tanggal ini' : `Belum ada event di ${NAMA_BULAN[viewMonth]} ${viewYear}`}
                description="Pilih tanggal bertanda hijau atau berpindah ke bulan lain untuk melihat jadwal event terverifikasi."
              />
            ) : (
              <div className="max-h-[420px] space-y-3 overflow-y-auto pr-1">
                {activeEvents.map((ev) => {
                  const isMulti = ev.tanggal_mulai.slice(0, 10) !== ev.tanggal_selesai.slice(0, 10);
                  return (
                    <div
                      key={ev.id_event}
                      className="rounded-[16px] border border-[#E1E7DF] bg-[#FAF7F2]/50 p-4 transition-colors hover:border-[#2D5241]/40 hover:bg-white"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <Link
                            to={`/events/${ev.id_event}`}
                            className="text-base font-bold text-[#12161F] hover:text-[#2D5241] hover:underline"
                          >
                            {ev.nama_event}
                          </Link>
                          <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#16261F]">
                            <span className="inline-flex items-center gap-1.5">
                              <MapPin className="h-3.5 w-3.5 text-[#8B672D]" aria-hidden="true" />
                              {ev.lokasi}
                            </span>
                            <span className="inline-flex items-center gap-1.5">
                              <CalendarDays className="h-3.5 w-3.5 text-[#8B672D]" aria-hidden="true" />
                              {formatRentangTanggal(ev.tanggal_mulai, ev.tanggal_selesai)}
                              {isMulti && <span className="font-semibold text-[#8B672D]">(Multi-hari)</span>}
                            </span>
                          </div>
                        </div>
                        <LifecycleBadge status={ev.status_siklus} />
                      </div>

                      <div className="mt-3.5 flex flex-wrap items-center justify-between gap-3 border-t border-[#E1E7DF] pt-3">
                        <div className="flex items-center gap-3">
                          <div>
                            <p className="text-[11px] text-[#5A6860]">Harga tiket</p>
                            <p className="text-sm font-bold text-[#16261F]">{formatRupiah(ev.harga_tiket)}</p>
                          </div>
                          {ev.bisa_dipesan && ev.sisa_tiket !== null && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-[#F2F6F1] px-2.5 py-0.5 text-[11px] font-semibold text-[#23563B]">
                              <Ticket className="h-3 w-3" aria-hidden="true" />
                              Sisa {ev.sisa_tiket}
                            </span>
                          )}
                        </div>
                        <Link to={ev.bisa_dipesan ? `/events/${ev.id_event}?pesan=1` : `/events/${ev.id_event}`}>
                          <Button variant={ev.bisa_dipesan ? 'secondary' : 'outline'} size="sm">
                            {ev.bisa_dipesan ? 'Pesan Tiket' : 'Lihat Detail'}
                          </Button>
                        </Link>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
