import { memo } from 'react';
import { Calendar, MapPin, Ticket } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { EventItem } from '../../types/api';
import { formatRentangTanggal, formatRupiah, getEventIllustration, getPillTanggal } from '../../utils/format';
import { Button } from './Button';
import { LifecycleBadge } from './StatusBadge';

interface EventCardProps {
  event: EventItem;
  onBookClick?: (event: EventItem) => void;
  compact?: boolean;
}

function getAvailabilityLabel(event: EventItem): string {
  if (!event.masih_berlaku) return 'Periode pemesanan berakhir';
  if (event.status_izin !== 'disetujui') return 'Menunggu persetujuan izin';
  if (event.status_kerja_sama !== 'disetujui' || event.sisa_tiket === null) return 'Tiket daring belum aktif';
  if (event.sisa_tiket <= 0) return 'Kuota tiket habis';
  return `Tersisa ${event.sisa_tiket} dari ${event.kuota_tiket} tiket`;
}

export const EventCard = memo(function EventCard({ event, onBookClick, compact = false }: EventCardProps) {
  const pill = getPillTanggal(event.tanggal_mulai);
  const imgSrc = getEventIllustration(event.nama_event, event.lokasi, event.id_event);

  return (
    <article className="group flex flex-col overflow-hidden rounded-[28px] border border-[#E1E7DF] bg-white shadow-[0_8px_24px_rgba(22,38,31,0.04)] transition-transform duration-200 hover:-translate-y-0.5 hover:shadow-[0_12px_30px_rgba(22,38,31,0.08)]">
      <Link to={`/events/${event.id_event}`} className="relative block aspect-[4/3] overflow-hidden bg-[#EAE0D3]">
        <img
          src={imgSrc}
          alt={`Ilustrasi acara ${event.nama_event} di ${event.lokasi}`}
          width={640}
          height={480}
          loading="lazy"
          decoding="async"
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
        />
        <div
          aria-hidden="true"
          className="absolute top-3.5 left-3.5 flex min-w-[48px] flex-col items-center rounded-[18px] bg-white/95 px-2.5 py-1.5 text-center shadow-sm backdrop-blur-xs"
        >
          <span className="text-lg font-bold leading-none text-[#16261F]">{pill.hari}</span>
          <span className="mt-0.5 text-[11px] font-semibold uppercase text-[#2D5241]">{pill.bulan}</span>
        </div>
        <div className="absolute top-3.5 right-3.5">
          <LifecycleBadge status={event.status_siklus} />
        </div>
      </Link>

      <div className="flex flex-1 flex-col justify-between gap-4 p-5">
        <div>
          <Link to={`/events/${event.id_event}`} className="block">
            <h3 className="text-lg font-bold leading-snug text-[#12161F] transition-colors group-hover:text-[#2D5241]">
              {event.nama_event}
            </h3>
          </Link>
          {!compact && (
            <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-[#5A6860]">
              {event.deskripsi || `Diselenggarakan oleh ${event.penyelenggara}.`}
            </p>
          )}
          <ul className="mt-3 space-y-1.5 text-xs text-[#16261F]">
            <li className="flex items-start gap-2">
              <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#8B672D]" aria-hidden="true" />
              <span className="line-clamp-1">{event.lokasi}</span>
            </li>
            <li className="flex items-center gap-2">
              <Calendar className="h-3.5 w-3.5 shrink-0 text-[#8B672D]" aria-hidden="true" />
              <span>{formatRentangTanggal(event.tanggal_mulai, event.tanggal_selesai)}</span>
            </li>
            <li className="flex items-center gap-2">
              <Ticket className="h-3.5 w-3.5 shrink-0 text-[#8B672D]" aria-hidden="true" />
              <span>{getAvailabilityLabel(event)}</span>
            </li>
          </ul>
        </div>

        <div className="flex items-end justify-between gap-3 border-t border-[#E1E7DF] pt-3.5">
          <div>
            <p className="text-[11px] font-medium text-[#5A6860]">Harga tiket</p>
            <p className="text-lg font-bold text-[#16261F]">{formatRupiah(event.harga_tiket)}</p>
          </div>
          {onBookClick && event.bisa_dipesan ? (
            <Button variant="secondary" size="sm" onClick={() => onBookClick(event)}>
              Pesan Tiket
            </Button>
          ) : (
            <Link to={`/events/${event.id_event}`}>
              <Button variant="outline" size="sm">
                Lihat Detail
              </Button>
            </Link>
          )}
        </div>
      </div>
    </article>
  );
});
