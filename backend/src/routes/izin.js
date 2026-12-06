const { z } = require('zod');
const { buatRouterPersetujuan } = require('./persetujuan');

const prosesIzin = z
  .object({
    status: z.enum(['disetujui', 'ditolak']),
    catatan: z.string().trim().max(65535).nullish(),
  })
  .refine((d) => d.status !== 'ditolak' || (d.catatan && d.catatan.length > 0), {
    message: 'catatan wajib diisi saat izin ditolak',
    path: ['catatan'],
  });

module.exports = buatRouterPersetujuan({
  table: 'izin_event',
  pk: 'id_izin',
  basePath: 'izin',
  nestedPath: 'izin',
  label: 'Izin event',
  createSchema: z.object({}),
  createColumns: [],
  processSchema: prosesIzin,
  processColumns: ['catatan'],
  // Satu event boleh punya riwayat izin (mis. ditolak lalu diajukan ulang), tapi tidak dua yang aktif.
  blockStatuses: ['diajukan', 'disetujui'],
});
