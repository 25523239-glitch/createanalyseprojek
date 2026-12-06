const { z } = require('zod');

const tanggal = z
  .string({ error: 'Tanggal wajib diisi' })
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Format tanggal harus YYYY-MM-DD')
  .refine((s) => {
    const d = new Date(`${s}T00:00:00Z`);
    return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s;
  }, 'Tanggal tidak valid');

const idParam = z.object({ id: z.coerce.number().int().positive() });

const paginasi = {
  limit: z.coerce.number().int().min(1).max(100).default(50),
  offset: z.coerce.number().int().min(0).default(0),
};

const statusPersetujuan = z.enum(['diajukan', 'disetujui', 'ditolak']);

module.exports = { tanggal, idParam, paginasi, statusPersetujuan };
