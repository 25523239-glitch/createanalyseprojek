class HttpError extends Error {
  constructor(status, pesan, kode, detail) {
    super(pesan);
    this.status = status;
    this.kode = kode || `HTTP_${status}`;
    this.detail = detail;
  }
}

const notFound = (pesan = 'Data tidak ditemukan') => new HttpError(404, pesan, 'TIDAK_DITEMUKAN');
const forbidden = (pesan = 'Anda tidak berhak mengakses data ini') => new HttpError(403, pesan, 'DILARANG');
const conflict = (pesan) => new HttpError(409, pesan, 'KONFLIK');

module.exports = { HttpError, notFound, forbidden, conflict };
