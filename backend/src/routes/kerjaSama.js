const { z } = require('zod');
const { buatRouterPersetujuan } = require('./persetujuan');

module.exports = buatRouterPersetujuan({
  table: 'kerja_sama_tiket',
  pk: 'id_kerja_sama',
  basePath: 'kerja-sama',
  nestedPath: 'kerja-sama',
  label: 'Kerja sama tiket',
  createSchema: z.object({
    jumlah_tiket_diajukan: z.number().int().min(1).max(4294967295),
    keterangan: z.string().trim().max(65535).nullish(),
  }),
  createColumns: ['jumlah_tiket_diajukan', 'keterangan'],
  processSchema: z.object({ status: z.enum(['disetujui', 'ditolak']) }),
  processColumns: [],
  blockStatuses: ['diajukan', 'disetujui'],
});
