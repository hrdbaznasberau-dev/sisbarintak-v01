/* SISBARINTAK - soal.js: 40 pertanyaan "Form Asesmen dan Wawancara Kelayakan Mustahik Perorangan" BAZNAS Berau.
   Pilihan yang kosong di formulir kertas sengaja tidak ada di sini. rp: ada kolom nominal. Bobot dihitung ulang di server. */
'use strict';

const BOBOT = { a: 100, b: 80, c: 60, d: 40, e: 20 };
const KERJA = { a: 'Tidak ada', b: 'Buruh, tani serabutan, tenaga kontrak', c: 'Dagang, tani, ternak, produksi, jasa kecil', d: 'Karyawan, pegawai, honor, industri', e: 'PNS, pengusaha, industri' };
const LANGKAH_SURVEI = [['Persetujuan'], ['Identitas'], ['Keluarga', 1, 8], ['Penghasilan', 9, 15], ['Pengeluaran', 16, 26], ['Tabungan', 27, 30], ['Tempat tinggal', 31, 36], ['Kepemilikan', 37, 40], ['Foto & skor']];
const SOAL = [
  { n: 1, t: 'Status pernikahan kepala keluarga', o: { a: 'Janda', b: 'Duda', c: 'Menikah', d: 'Bujang' } },
  { n: 2, t: 'Jumlah anggota atau tanggungan keluarga dalam 1 rumah', o: { a: 'Lebih dari 6', b: '4 sampai 6', c: '1 sampai 3', d: 'Tidak ada' } },
  { n: 3, t: 'Usia kepala keluarga', o: { a: 'Di atas 55 tahun', b: '51 sampai 55 tahun', c: '40 sampai 50 tahun', d: '30 sampai 40 tahun', e: 'Di bawah 30 tahun' } },
  { n: 4, t: 'Ada anggota keluarga yang hamil atau memiliki balita/batita', o: { b: 'Ya', c: 'Tidak' } },
  { n: 5, t: 'Jumlah anak usia sekolah atau kuliah', o: { a: 'Lebih dari 3', b: '1 sampai 3', c: 'Tidak ada' } },
  { n: 6, t: 'Ada orang tua selain kepala keluarga yang sudah uzur (di atas 55 tahun)', o: { b: 'Ya', c: 'Tidak' } },
  { n: 7, t: 'Ada anggota keluarga dengan penyakit berat (TBC, stroke, diabetes)', o: { b: 'Ya', c: 'Tidak' } },
  { n: 8, t: 'Ada anggota keluarga dengan cacat fisik, psikis, atau disabilitas', o: { b: 'Ya', c: 'Tidak' } },
  { n: 9, t: 'Penghasilan utama kepala keluarga', rp: 1, ket: 'Nama tempat kerja', o: KERJA },
  { n: 10, t: 'Penghasilan anggota keluarga (ibu)', rp: 1, ket: 'Nama tempat kerja', o: KERJA },
  { n: 11, t: 'Penghasilan anggota keluarga lain', rp: 1, o: { b: 'Tidak ada', c: 'Buruh, tani serabutan, tenaga kontrak', d: 'Dagang, tani, ternak, produksi, jasa kecil', e: 'Karyawan, pegawai, PNS' } },
  { n: 12, t: 'Pendapatan dari aset yang disewakan', rp: 1, o: { b: 'Tidak ada', d: 'Alat produksi atau kendaraan', e: 'Tanah, rumah, kios, atau kontrakan' } },
  { n: 13, t: 'Bantuan pendidikan dari pemerintah atau pihak lain', o: { b: 'Tidak ada', d: 'KIP, PIP, atau lainnya', e: 'Program beasiswa' } },
  { n: 14, t: 'Pendapatan bulanan lain di luar usaha pokok', o: { c: 'Tidak ada', d: 'Ada' } },
  { n: 15, t: 'Kategori penghasilan per bulan', o: { a: 'Kurang dari Rp 1.000.000', b: 'Rp 1.000.000 - Rp 2.500.000', c: 'Rp 2.500.000 - Rp 5.000.000', d: 'Rp 5.000.000 - Rp 7.000.000', e: 'Lebih dari Rp 7.000.000' } },
  { n: 16, t: 'Konsumsi pangan (makanan pokok, sayur, daging atau ikan, susu, telur, dan lainnya)', rp: 1, o: { a: 'Kurang dari Rp 1.000.000', b: 'Rp 1.000.000 - Rp 2.000.000', c: 'Rp 2.000.000 - Rp 3.000.000', d: 'Rp 3.000.000 - Rp 3.500.000', e: 'Lebih dari Rp 3.500.000' } },
  { n: 17, t: 'Rokok atau tembakau dalam 1 bulan', rp: 1, o: { c: 'Tidak ada', d: '2 hari 1 bungkus (sekitar Rp 300.000)', e: '1 hari 1 bungkus atau lebih' } },
  { n: 18, t: 'Listrik, air, gas, dan bahan bakar lain', rp: 1, o: { a: 'Kurang dari Rp 200.000', b: 'Rp 200.000 - Rp 500.000', c: 'Rp 500.000 - Rp 700.000', d: 'Rp 700.000 - Rp 1.000.000', e: 'Lebih dari Rp 1.000.000' } },
  { n: 19, t: 'Pakaian (termasuk baju lebaran) dan perawatan kebersihan tubuh (sabun, kosmetik, dan lainnya)', rp: 1, o: { a: 'Kurang dari Rp 200.000', b: 'Rp 200.000 - Rp 500.000', c: 'Rp 500.000 - Rp 700.000', d: 'Rp 700.000 - Rp 1.000.000', e: 'Lebih dari Rp 1.000.000' } },
  { n: 20, t: 'Komunikasi (rekening telepon, pulsa, paket data)', rp: 1, o: { a: 'Tidak ada', b: 'Kurang dari Rp 100.000', c: 'Rp 100.000 - Rp 250.000', d: 'Rp 250.000 - Rp 400.000', e: 'Lebih dari Rp 400.000' } },
  { n: 21, t: 'Transportasi (ongkos, bahan bakar, dan perbaikan kendaraan)', rp: 1, o: { a: 'Tidak ada', b: 'Kurang dari Rp 100.000', c: 'Rp 100.000 - Rp 250.000', d: 'Rp 250.000 - Rp 400.000', e: 'Lebih dari Rp 400.000' } },
  { n: 22, t: 'Biaya sewa rumah atau kontrakan', rp: 1, o: { b: 'Tidak ada', c: 'Rp 500.000 - Rp 1.000.000', d: 'Rp 1.000.000 - Rp 2.000.000', e: 'Lebih dari Rp 2.000.000' } },
  { n: 23, t: 'Biaya sekolah (SPP, uang saku, buku, seragam)', rp: 1, o: { a: 'Tidak ada', b: 'Rp 200.000 - Rp 500.000', c: 'Rp 500.000 - Rp 1.000.000', d: 'Rp 1.000.000 - Rp 2.500.000', e: 'Lebih dari Rp 2.500.000' } },
  { n: 24, t: 'Biaya kesehatan (rumah sakit, puskesmas, dokter, obat, dan lainnya)', rp: 1, o: { a: 'Lebih dari Rp 2.500.000', b: 'Rp 1.000.000 - Rp 2.500.000', c: 'Rp 500.000 - Rp 1.000.000', d: 'Tidak ada' } },
  { n: 25, t: 'Angsuran kredit atau cicilan', rp: 1, o: { a: 'Tidak ada', b: 'Kurang dari Rp 1.000.000', c: 'Rp 1.000.000 - Rp 2.500.000', d: 'Lebih dari Rp 2.500.000' } },
  { n: 26, t: 'Kategori pengeluaran per bulan', o: { a: 'Kurang dari Rp 2.000.000', b: 'Rp 2.000.000 - Rp 3.000.000', c: 'Rp 3.000.000 - Rp 5.000.000', d: 'Rp 5.000.000 - Rp 7.000.000', e: 'Lebih dari Rp 7.000.000' } },
  { n: 27, t: 'Tabungan di bank atau koperasi', o: { c: 'Tidak ada', d: 'Ada' } },
  { n: 28, t: 'BPJS atau asuransi kesehatan lain', o: { b: 'Tidak ada', d: 'Ada' } },
  { n: 29, t: 'Asuransi pendidikan', o: { b: 'Tidak ada', d: 'Ada' } },
  { n: 30, t: 'Deposito dan tabungan hari tua', o: { b: 'Tidak ada', d: 'Ada' } },
  { n: 31, t: 'Kepemilikan tempat tinggal', o: { a: 'Numpang atau tidak jelas', b: 'Kontrak', c: 'Bersama keluarga', d: 'Sendiri atau warisan' } },
  { n: 32, t: 'Bentuk bangunan', o: { b: 'Tidak permanen', c: 'Semi permanen', d: 'Permanen' } },
  { n: 33, t: 'Desain bangunan', o: { c: '1 lantai', d: '2 lantai', e: 'Lebih dari 2 lantai' } },
  { n: 34, t: 'Lokasi rumah', o: { a: 'Bantaran kali', b: 'Kampung kumuh', c: 'Kampung biasa', d: 'Komplek', e: 'Klaster' } },
  { n: 35, t: 'Tata letak lingkungan pada umumnya', o: { a: 'Kumuh dan padat', b: 'Kurang teratur', c: 'Teratur', d: 'Sangat teratur' } },
  { n: 36, t: 'Akses rumah ke jalan', o: { a: 'Gang sangat kecil', b: 'Gang kecil, muat 2 motor', c: 'Pinggir jalan, muat 1 mobil', d: 'Pinggir jalan, muat 2 mobil' } },
  { n: 37, t: 'Kendaraan atau transportasi', o: { a: 'Tidak ada', b: 'Hanya sepeda', c: 'Motor', d: 'Motor lebih dari 1', e: 'Mobil' } },
  { n: 38, t: 'Usaha dagang atau produksi di luar usaha pokok', o: { b: 'Tidak ada', c: 'Warung kecil', d: 'Toko, tani, ternak, home industri kecil', e: 'Ruko, industri menengah' } },
  { n: 39, t: 'Usaha sampingan jasa', o: { b: 'Tidak ada atau serabutan', c: 'Ojek online', d: 'Usaha tetap atau bulanan' } },
  { n: 40, t: 'Usaha dari pendapatan sewa aktiva', o: { c: 'Tidak ada', d: 'Alat produksi atau kendaraan', e: 'Tanah, rumah, kios, atau kontrakan' } }
];
