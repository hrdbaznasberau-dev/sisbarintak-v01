/* SISBARINTAK - survei.js: form survei lapangan, laporan, dan pusdata survei. */
'use strict';

const kategoriSkor = x => x > 80 ? ['Perlu perhatian khusus', 'pil-hijau'] : x >= 60 ? ['Layak dibantu', 'pil-hijau'] : x > 40 ? ['Kurang layak', 'pil-emas'] : x > 20 ? ['Tidak layak', 'pil-merah'] : ['Sangat tidak layak', 'pil-merah'];
const angka = n => String(n).replace('.', ',');
const pilSkor = x => x === null || x === undefined ? '<span class="pil pil-abu">Tanpa skor</span>' : `<span class="pil ${kategoriSkor(x)[1]}">${kategoriSkor(x)[0]}</span>`;
/** Cincin skor. Digambar dengan atribut SVG karena CSP melarang style di dalam HTML. */
const cincin = (x, besar) => `<svg class="${besar ? 'h-36 w-36' : 'h-20 w-20'} shrink-0" viewBox="0 0 100 100" role="img" aria-label="Skor ${angka(x)} dari 100"><circle cx="50" cy="50" r="42" fill="none" stroke="#D1E7DF" stroke-width="10"/><circle cx="50" cy="50" r="42" fill="none" stroke="${x >= 60 ? '#059669' : x > 40 ? '#F59E0B' : '#B91C1C'}" stroke-width="10" stroke-linecap="round" stroke-dasharray="${(x * 2.639).toFixed(1)} 264" transform="rotate(-90 50 50)"/><text x="50" y="59" text-anchor="middle" font-size="26" font-weight="700" fill="#0F2A24">${angka(x)}</text></svg>`;
const FOTO = { DEPAN: ['Depan rumah', true], TENGAH: ['Ruang tengah', true], DAPUR: ['Dapur', true], MANDI: ['Kamar mandi', false] };
const PENGELUARAN = [[22, 'Kontrakan'], [16, 'Konsumsi pangan'], [17, 'Rokok'], [18, 'Listrik, air, dan gas'], [19, 'Pakaian dan alat mandi'], [20, 'Komunikasi'], [21, 'Transportasi'], [23, 'Biaya sekolah'], [24, 'Biaya kesehatan'], [25, 'Angsuran kredit']];
const hitungSkor = j => { const p = Object.values(j).filter(x => x.p); return { terjawab: p.length, total: p.reduce((t, x) => t + BOBOT[x.p], 0) }; };
const jumlahKeluar = j => PENGELUARAN.reduce((t, [n]) => t + Number(j[n]?.n || 0), 0);

// ---------- Foto yang belum terkirim disimpan di HP (IndexedDB), aman walau aplikasi tertutup di lokasi tanpa sinyal ----------
const GudangFoto = {
  buka: () => new Promise((ya, gagal) => { const r = indexedDB.open('sisbarintak', 1); r.onupgradeneeded = () => r.result.createObjectStore('foto'); r.onsuccess = () => ya(r.result); r.onerror = () => gagal(r.error); }),
  async jalan(mode, fn) { try { const db = await this.buka(); return await new Promise((ya, gagal) => { const t = db.transaction('foto', mode), r = fn(t.objectStore('foto')); t.oncomplete = () => { db.close(); ya(r.result); }; t.onerror = t.onabort = () => { db.close(); gagal(t.error); }; }); } catch (e) { console.warn('Foto tidak tersimpan di HP:', e?.message); } },
  taruh(k, v) { return this.jalan('readwrite', s => s.put(v, k)); }, ambil(k) { return this.jalan('readonly', s => s.get(k)); }, hapus(k) { return this.jalan('readwrite', s => s.delete(k)); }
};

let SV = null;      // survei yang sedang dibuka
const kunciKerja = id => 'kerja:' + S.boot.akun.id + ':' + id;

function halamanSurvei(el, id) {
  if (!id) { location.replace('#/pusdata'); return; }
  if (SV?.id === id && SV.el === el && el.isConnected && $('[data-survei]', el)) return segarkanSurvei();
  SV = { id, el, edit: false };
  el.innerHTML = `<div class="kerangka mb-5 h-10 w-60"></div>${kerangka(3)}`;
  swr('survei:' + id, 'survei.buka', terimaSurvei(id), p => { if (SV?.id === id) el.innerHTML = `<a class="tombol polos -ml-4 mb-3" href="#/beranda">${ikon('arrow-left')}Kembali</a><section class="kaca">${gagalMuat(p)}</section>`; }, 0, { id });
}
const terimaSurvei = id => d => { if (SV?.id === id && SV.el.isConnected && rute().param === id) gambarSurvei(d); };
function segarkanSurvei() { const id = SV.id; api('survei.buka', { id }).then(r => { if (r.success) { SWR.tulis('survei:' + id, r.data); if (JSON.stringify(r.data) !== JSON.stringify(SV?.d)) terimaSurvei(id)(r.data); } }); }

function gambarSurvei(d) {
  const lama = SV.d;
  SV.d = d;
  if (d.boleh.isi && (d.survei.status === 'Draf' || SV.edit)) {
    if (lama?.survei?.id === d.survei.id && $('#formSurvei', SV.el)) return gambarFoto();           // form sedang diisi: jangan digambar ulang
    const kerja = Simpan.ambil(kunciKerja(d.id)), lokal = kerja?.sid === d.survei.id ? kerja : null;
    SV.isi = lokal?.kotor ? lokal.isi : d.isi; SV.kotor = !!lokal?.kotor;
    for (const k of ['identitas', 'jawaban', 'laporan', 'kifayah']) SV.isi[k] ||= {};
    isiAwal(d); SV.langkah = lokal?.langkah || 1;
    return formSurvei();
  }
  if (d.survei?.status === 'Selesai' && d.isi) return laporanSurvei(d);
  const atas = `<a data-survei class="tombol polos -ml-4 mb-2" href="#/beranda">${ikon('arrow-left')}Kembali</a><h1>Survei ${esc(d.agenda)}</h1><p class="mb-5 mt-1 text-redup">${esc(d.mustahiq.nama)}, ${esc(d.program)}</p>`;
  const info = `<section class="kaca p-5"><h2 class="mb-2">Yang akan disurvei</h2>${barisInfo([['Mustahiq', d.mustahiq.nama], ['Alamat', [d.mustahiq.alamat, d.mustahiq.kelurahan, d.mustahiq.kecamatan].filter(Boolean).join(', ')], ['HP', d.mustahiq.hp || d.pengaju.hp], ['Keperluan', d.perihal], ['Surveyor', d.petugas?.nama]])}${punyaIzin('pengajuan.lihat') ? `<a class="tombol garis mt-4 w-full" href="#/berkas/${esc(d.id)}">${ikon('file-text')}Lihat berkas pengajuan</a>` : ''}</section>`;
  SV.el.innerHTML = atas + `<div class="grid grid-cols-1 items-start gap-5 lg:grid-cols-2">${d.boleh.mulai ? kartuPersetujuan() : `<section class="kaca p-5">${d.survei?.status === 'Menolak' ? `<span class="pil pil-merah">Tidak bersedia disurvei</span><p class="mt-3 break-words font-medium">${esc(d.survei.alasan)}</p><p class="mt-1 text-[13px] text-redup">Dicatat ${esc(d.survei.surveyor)}, ${waktu(d.survei.pada)}</p>` : kosong('clipboard-check', d.petugas ? 'Dipegang ' + d.petugas.nama : 'Belum ada yang memulai', d.tahap === 'Survei' ? 'Hasilnya muncul di sini setelah survei selesai diisi.' : 'Survei ini tidak memiliki hasil.')}</section>`}<div class="space-y-5">${info}${kartuAtur(d)}</div></div>`;
  const f = $('#persetujuan', SV.el);
  if (!f) return;
  f.addEventListener('change', () => { const v = f.elements.sedia.value; $('[data-alasan]', f).hidden = v !== 'tidak'; $('[type=submit]', f).textContent = v === 'tidak' ? 'Simpan dan laporkan' : 'Mulai wawancara'; });
  pasangForm(f, 'Memproses...', x => x.sedia ? api('survei.mulai', { id: d.id, sedia: x.sedia === 'ya', alasan: x.alasan }, { tulis: true }) : { success: false, message: 'Pilih salah satu dulu.' },
    r => { SWR.tulis('survei:' + d.id, r.data); SWR.basi('tugas', 'berkas'); toast(r.message); gambarSurvei(r.data); scrollTo(0, 0); });
}
const kartuPilih = (nama, nilai, judul, ket, pilih) => `<label class="flex min-h-[52px] cursor-pointer items-center gap-3 rounded-kontrol border-2 border-garis bg-white/80 px-4 py-3 transition has-[:checked]:border-zamrud has-[:checked]:bg-mint has-[:focus-visible]:outline has-[:focus-visible]:outline-[3px] has-[:focus-visible]:outline-zamrud"><input type="radio" class="h-5 w-5 shrink-0 accent-emerald-700" name="${nama}" value="${esc(nilai)}" ${pilih ? 'checked' : ''}><span class="flex-1"><span class="font-medium">${judul}</span>${ket ? `<span class="block text-[13px] text-redup">${ket}</span>` : ''}</span></label>`;
const kartuPersetujuan = () => `<form id="persetujuan" class="kaca space-y-4 p-5" novalidate><h2>Bacakan dulu ke mustahiq</h2><p class="rounded-kontrol bg-mint p-4 leading-6">Kami dari BAZNAS Kabupaten Berau sedang mengumpulkan data/informasi terkait keadaan ekonomi keluarga mustahik penerima bantuan zakat seperti pendidikan, kesehatan, pekerjaan dan pengeluaran keluarga. Untuk itu kami akan mewawancarai bapak/ibu beserta anggota keluarga lainnya. Seluruh data yang bapak/ibu berikan kepada kami akan dirahasiakan dan hanya akan digunakan untuk keperluan perencanaan pengelolaan zakat yang lebih baik.<br><br><b>Boleh saya mulai wawancara sekarang?</b></p>${kotakGalat}
  <div class="grid gap-3" role="radiogroup" aria-label="Persetujuan">${kartuPilih('sedia', 'ya', 'Ya, bersedia', 'Mulai wawancara')}${kartuPilih('sedia', 'tidak', 'Tidak bersedia', 'Selesai, lalu dilaporkan ke SPV Bidang 2')}</div>
  <div data-alasan hidden><label class="label" for="alasan">Alasan tidak bersedia</label><textarea class="input min-h-[88px]" id="alasan" name="alasan" maxlength="500"></textarea></div><button class="tombol utama w-full" type="submit">Mulai wawancara</button></form>`;
/** SPV dan Waka Bidang 2: menunjuk surveyor atau menindaklanjuti. */
function kartuAtur(d) {
  if (!d.boleh.atur) return '';
  const st = d.survei?.status;
  return `<section class="kaca space-y-4 p-5 tanpa-cetak"><h2>Atur survei</h2>${!st || st === 'Draf' ? `<div><label class="label" for="petugas">Surveyor</label><select class="input" id="petugas"><option value="">Siapa saja di Bidang 2</option>${d.pelaksana.map(p => `<option value="${esc(p.id)}" ${d.petugas?.id === p.id ? 'selected' : ''}>${esc(p.nama)}</option>`).join('')}</select><p class="bantu">Kalau tidak ditunjuk, surveyor pertama yang memulai memegang survei ini.</p></div><button type="button" class="tombol utama w-full" data-aksi="aturSurvei" data-atur="tugaskan">Tugaskan</button>` : ''}
    ${st === 'Menolak' ? '<button type="button" class="tombol utama w-full" data-aksi="aturSurvei" data-atur="ulang">Jadwalkan survei ulang</button><button type="button" class="tombol garis w-full" data-aksi="aturSurvei" data-atur="pleno">Teruskan ke pleno tanpa survei</button>' : ''}${st === 'Selesai' ? '<button type="button" class="tombol merah w-full" data-aksi="aturSurvei" data-atur="ulang">Minta survei diulang</button>' : ''}</section>`;
}

// ============================================================
// FORM 40 PERTANYAAN
// ============================================================
function isiAwal(d) {
  const i = SV.isi.identitas, m = d.mustahiq, awal = { nama: m.nama, nik: m.nik, hp: m.hp, alamat: m.alamat, kelurahan: m.kelurahan, kecamatan: m.kecamatan, kota: 'Berau', jenisBantuan: d.program, tanggal: hariIni() };
  if (!Object.keys(i).length) Object.assign(i, awal);
}
const it = (k, label, o = {}) => `<div class="${o.kelas || ''}"><label class="label" for="i_${k}">${label}${o.wajib ? ' <span class="text-red-700" aria-hidden="true">*</span>' : ''}</label>${o.pilih ? `<select class="input" id="i_${k}" name="i_${k}"><option value="">Pilih</option>${o.pilih.map(x => `<option ${SV.isi.identitas[k] === x ? 'selected' : ''}>${x}</option>`).join('')}</select>` : `<input class="input" id="i_${k}" name="i_${k}" maxlength="150" autocomplete="off" value="${esc(SV.isi.identitas[k])}" ${o.atr || ''}>`}</div>`;
const langkahIdentitas = () => `<section class="kaca space-y-4 p-5"><h2>Identitas mustahiq</h2>${it('nama', 'Nama mustahiq langsung', { wajib: 1 })}${it('kk', 'Nama kepala keluarga', { wajib: 1 })}
  <div class="grid grid-cols-2 gap-4">${it('jk', 'Jenis kelamin', { wajib: 1, pilih: ['Laki-laki', 'Perempuan'] })}${it('usia', 'Usia (tahun)', { wajib: 1, atr: 'inputmode="numeric"' })}</div>${it('nik', 'No. KTP/KK', { atr: 'inputmode="numeric"' })}${it('alamat', 'Alamat', { wajib: 1 })}
  <div class="grid grid-cols-2 gap-4 sm:grid-cols-4">${it('rt', 'RT', { atr: 'inputmode="numeric"' })}${it('rw', 'RW', { atr: 'inputmode="numeric"' })}${it('kelurahan', 'Kampung/kelurahan', { kelas: 'col-span-2' })}</div><div class="grid gap-4 sm:grid-cols-2">${it('kecamatan', 'Kecamatan')}${it('kota', 'Kabupaten/kota')}${it('hp', 'Telepon/HP', { atr: 'inputmode="tel"' })}${it('pekerjaan', 'Pekerjaan')}${it('agama', 'Agama')}${it('jenisBantuan', 'Jenis bantuan')}</div></section>
  <section class="kaca space-y-4 p-5"><h2>Yang diwawancara</h2>${it('diwawancara', 'Nama', { wajib: 1 })}<div class="grid gap-4 sm:grid-cols-2">${it('hubungan', 'Hubungan', { wajib: 1, pilih: ['Mustahiq sendiri', 'Orang tua', 'Mertua', 'Suami', 'Istri', 'Anak'] })}${it('hpWawancara', 'Telepon/HP', { atr: 'inputmode="tel"' })}${it('tanggal', 'Tanggal survei', { wajib: 1, atr: `type="date" max="${hariIni()}"` })}</div></section>`;
function kartuSoal(q) {
  const j = SV.isi.jawaban[q.n] || {};
  return `<fieldset class="kaca p-5" id="soal${q.n}"><legend class="sr-only">Pertanyaan ${q.n}</legend><p class="mb-1 text-xs font-semibold text-zamrud-tua">Pertanyaan ${q.n}/40</p><p class="mb-3 font-judul text-base font-semibold leading-6">${esc(q.t)}</p>
    <div class="grid gap-2">${Object.entries(q.o).map(([h, t]) => `<label class="flex min-h-[52px] cursor-pointer items-center gap-3 rounded-kontrol border-2 border-garis bg-white/80 px-4 py-2.5 transition has-[:checked]:border-zamrud has-[:checked]:bg-mint has-[:focus-visible]:outline has-[:focus-visible]:outline-[3px] has-[:focus-visible]:outline-zamrud"><input type="radio" class="h-5 w-5 shrink-0 accent-emerald-700" name="q${q.n}" value="${h}" ${j.p === h ? 'checked' : ''}><span class="flex-1 font-medium">${esc(t)}</span><span class="text-xs tabular-nums text-redup">${h}. ${BOBOT[h]}</span></label>`).join('')}</div>
    <div class="mt-3 grid gap-3 ${q.rp ? 'sm:grid-cols-2' : ''}">${q.rp ? `<div><label class="label" for="n${q.n}">Nominal per bulan</label><div class="relative"><span class="pointer-events-none absolute inset-y-0 left-3.5 grid place-items-center text-redup">Rp</span><input class="input pl-11 tabular-nums" id="n${q.n}" name="n${q.n}" inputmode="numeric" data-rupiah autocomplete="off" value="${j.n ? new Intl.NumberFormat('id-ID').format(j.n) : ''}"></div></div>` : ''}<div><label class="label" for="k${q.n}">${q.ket || 'Keterangan'} <span class="font-normal text-redup">(opsional)</span></label><input class="input" id="k${q.n}" name="k${q.n}" maxlength="200" autocomplete="off" value="${esc(j.k)}"></div></div></fieldset>`;
}
const kotakTeks = (k, label, wajib, bantu, tinggi = 'min-h-[96px]') => `<div><label class="label" for="l_${k}">${label}${wajib ? ' <span class="text-red-700" aria-hidden="true">*</span>' : ''}</label><textarea class="input ${tinggi}" id="l_${k}" name="l_${k}" maxlength="2000">${esc(SV.isi.laporan[k])}</textarea>${bantu ? `<p class="bantu">${bantu}</p>` : ''}</div>`;
function langkahSkor() {
  const h = hitungSkor(SV.isi.jawaban), l = SV.isi.laporan, x = h.total / 40, lengkap = h.terjawab === 40;
  const belum = SOAL.filter(q => !SV.isi.jawaban[q.n]?.p).map(q => q.n);
  return `<section class="kaca p-5"><h2 class="mb-4">Foto kondisi rumah</h2><div class="grid grid-cols-2 gap-3 sm:grid-cols-4" id="slotFoto"></div></section>
    <section class="kaca flex flex-col items-center gap-5 p-5 text-center sm:flex-row sm:text-left">${lengkap ? `${cincin(x, true)}<div><p class="text-[13px] text-redup">Total ${h.total} dibagi 40</p><p class="my-1 font-judul text-xl font-bold">${kategoriSkor(x)[0]}</p></div>` : `<div class="w-full"><p class="font-judul text-lg font-semibold">${h.terjawab} dari 40 pertanyaan terjawab</p><p class="mb-3 text-redup">Skor muncul setelah semua terisi. Yang belum:</p><div class="flex flex-wrap justify-center gap-2 sm:justify-start">${belum.map(n => `<button type="button" class="tombol garis min-w-[44px] px-3" data-aksi="keSoal" data-n="${n}">${n}</button>`).join('')}</div></div>`}</section>
    <section class="kaca p-5"><h2>Had kifayah</h2><p class="mb-4 mt-1 text-[13px] text-redup">Hitung di web Puskas Baznas, lalu unggah screenshot hasilnya.</p><div class="grid gap-4 sm:grid-cols-[180px_1fr]"><div id="slotKifayah"></div><div class="space-y-3">${[['had', 'Had kifayah'], ['penghasilan', 'Total penghasilan']].map(([k, t]) => `<div><label class="label" for="h_${k}">${t} <span class="font-normal text-redup">(opsional)</span></label><div class="relative"><span class="pointer-events-none absolute inset-y-0 left-3.5 grid place-items-center text-redup">Rp</span><input class="input pl-11 tabular-nums" id="h_${k}" name="h_${k}" inputmode="numeric" data-rupiah autocomplete="off" value="${Number(SV.isi.kifayah[k]) ? new Intl.NumberFormat('id-ID').format(SV.isi.kifayah[k]) : ''}"></div></div>`).join('')}</div></div></section>
    <section class="kaca space-y-4 p-5"><div class="flex flex-wrap items-center justify-between gap-3"><h2>Isi laporan</h2><div class="flex flex-wrap gap-2"><button type="button" class="tombol garis" data-aksi="isiDariJawaban">${ikon('pencil')}Isi dari jawaban</button>${S.boot.app.ai ? `<button type="button" class="tombol garis" data-aksi="rapikanLaporan">${ikon('sparkles')}Rapikan dengan AI</button>` : ''}</div></div>${kotakTeks('profil', 'Profil keluarga', 1)}${kotakTeks('ekonomi', 'Ekonomi', 1)}
      <div class="rounded-kontrol border border-garis bg-white/70 p-4"><p class="mb-2 font-semibold">Pengeluaran per bulan</p>${tabelKeluar(SV.isi.jawaban)}<p class="bantu">Diambil dari nominal di langkah Pengeluaran.</p></div>${kotakTeks('tempat', 'Tempat tinggal', 1)}${kotakTeks('aset', 'Aset', 0, '', 'min-h-[64px]')}${kotakTeks('lain', 'Uraian lain', 0, '', 'min-h-[64px]')}</section>
    <section class="kaca space-y-4 p-5"><h2>Rekomendasi surveyor</h2><fieldset><legend class="label">Akurasi alamat</legend><div class="grid grid-cols-2 gap-3">${['Ya', 'Tidak'].map(v => kartuPilih('l_akurasi', v, v === 'Ya' ? 'Sesuai' : 'Tidak sesuai', '', l.akurasi === v)).join('')}</div></fieldset><fieldset><legend class="label">Kelayakan mustahiq</legend><div class="grid gap-3 sm:grid-cols-3">${[['Ya', 'Layak'], ['Tidak', 'Tidak layak'], ['Dipertimbangkan', 'Dipertimbangkan']].map(([v, t]) => kartuPilih('l_kelayakan', v, t, '', l.kelayakan === v)).join('')}</div></fieldset>${kotakTeks('rekomendasi', 'Analisa dan rekomendasi', 1, 'Pendapat Anda tentang kelayakan mustahiq dari hasil survei.', 'min-h-[120px]')}</section>`;
}
const tabelKeluar = j => `<dl class="divide-y divide-garis text-[13px]">${PENGELUARAN.map(([n, t]) => `<div class="flex justify-between gap-3 py-1.5"><dt class="min-w-0">${t}${j[n]?.k ? ` <span class="break-words text-redup">(${esc(j[n].k)})</span>` : ''}</dt><dd class="whitespace-nowrap tabular-nums">${Number(j[n]?.n) ? rupiah(j[n].n) : '-'}</dd></div>`).join('')}<div class="flex justify-between gap-3 py-2 font-bold"><dt>Total</dt><dd class="tabular-nums">${rupiah(jumlahKeluar(j))}</dd></div></dl>`;

function formSurvei() {
  const d = SV.d, [, a, b] = LANGKAH_SURVEI[SV.langkah], h = hitungSkor(SV.isi.jawaban), akhir = SV.langkah === 8;
  SV.el.innerHTML = `<a data-survei class="tombol polos -ml-4 mb-1" href="#/beranda">${ikon('arrow-left')}Kembali</a><div class="mb-4"><p class="text-[13px] font-semibold text-zamrud-tua">${esc(d.agenda)}</p><h1 class="break-words">${esc(d.mustahiq.nama)}</h1></div>
    <div class="mb-4"><div class="mb-2 flex justify-between text-[13px] text-redup"><span id="terjawab">${h.terjawab} dari 40 pertanyaan</span><span id="simpanan" role="status"></span></div><progress class="maju" max="40" value="${h.terjawab}" aria-label="Kemajuan survei"></progress></div>
    <nav class="-mx-4 mb-5 flex gap-2 overflow-x-auto px-4 pb-1 md:mx-0 md:flex-wrap md:px-0" aria-label="Langkah survei">${LANGKAH_SURVEI.map((l, i) => i ? `<button type="button" class="min-h-[44px] whitespace-nowrap rounded-full border px-4 text-[13px] font-semibold transition ${i === SV.langkah ? 'border-zamrud-tua bg-zamrud-tua text-white' : 'border-garis bg-white/80 text-redup hover:bg-mint'}" data-aksi="keLangkah" data-ke="${i}" ${i === SV.langkah ? 'aria-current="step"' : ''}>${i} ${l[0]}</button>` : '').join('')}</nav>
    <form id="formSurvei" class="space-y-4 lg:max-w-3xl" novalidate>${SV.langkah === 1 ? langkahIdentitas() : akhir ? langkahSkor() : SOAL.slice(a - 1, b).map(kartuSoal).join('')}
      <div class="sticky bottom-[calc(88px+env(safe-area-inset-bottom))] z-10 rounded-kartu border border-white/70 bg-white/95 p-3 shadow-angkat backdrop-blur-lg md:bottom-4">${kotakGalat}<div class="flex gap-2"><button type="button" class="tombol garis flex-1 px-2" data-aksi="keLangkah" data-ke="${SV.langkah - 1}" ${SV.langkah === 1 ? 'disabled' : ''}>Sebelumnya</button><button type="button" class="tombol garis flex-1 px-2" data-aksi="simpanDrafSurvei">Simpan draf</button>${akhir ? '<button type="submit" class="tombol utama flex-1 px-2">Selesai</button>' : `<button type="button" class="tombol utama flex-1 px-2" data-aksi="keLangkah" data-ke="${SV.langkah + 1}">Berikutnya</button>`}</div></div></form>`;
  const f = $('#formSurvei', SV.el);
  f.addEventListener('input', bacaSurvei);
  f.addEventListener('submit', e => { e.preventDefault(); selesaikanSurvei($('[type=submit]', f)); });
  $('nav [aria-current]', SV.el).scrollIntoView({ block: 'nearest', inline: 'center' });
  tandaSimpan();
  if (akhir) { gambarFoto(); kirimFotoTertunda(); }
}
function bacaSurvei() {
  const f = $('#formSurvei', SV.el), x = SV.isi;
  for (const [k, v] of new FormData(f)) {
    const t = String(v), n = k.slice(1);
    if (k.startsWith('i_')) x.identitas[k.slice(2)] = t; else if (k.startsWith('l_')) x.laporan[k.slice(2)] = t; else if (k.startsWith('h_')) x.kifayah[k.slice(2)] = t.replace(/\D/g, '');
    else if (/^[qkn]\d+$/.test(k)) { const j = x.jawaban[n] ||= {}; if (k[0] === 'q') j.p = t; else if (k[0] === 'k') j.k = t; else j.n = Number(t.replace(/\D/g, '')) || 0; }
  }
  SV.kotor = true; SV.ubah = (SV.ubah || 0) + 1;
  taruhKerja();
  const h = hitungSkor(x.jawaban);
  $('#terjawab', SV.el).textContent = h.terjawab + ' dari 40 pertanyaan'; $('progress', SV.el).value = h.terjawab;
  tandaSimpan();
}
const taruhKerja = () => Simpan.taruh(kunciKerja(SV.id), { sid: SV.d.survei.id, isi: SV.isi, langkah: SV.langkah, kotor: SV.kotor });
function tandaSimpan(teks) { const t = SV && $('#simpanan', SV.el); if (t) t.textContent = teks || (SV.kotor ? 'Tersimpan di HP' : 'Tersimpan'); }
/** Satu pengiriman pada satu waktu. Kalau gagal, isian tetap aman di HP dan dicoba lagi saat pindah langkah atau sinyal kembali. */
async function simpanSurvei(selesai) {
  const s = SV;
  if (s.kirim) await s.kirim.catch(() => {});
  if (!selesai && !s.kotor) return { success: true };
  const ubah = s.ubah;
  if (s === SV) tandaSimpan('Menyimpan...');
  s.kirim = api('survei.simpan', { id: s.id, ...s.isi, selesai }, { tulis: true });
  const r = await s.kirim; s.kirim = null;
  if (r.success && s.ubah === ubah) { s.kotor = false; if (S.boot) Simpan.taruh(kunciKerja(s.id), { sid: s.d.survei.id, isi: s.isi, langkah: s.langkah, kotor: false }); }
  if (s === SV) tandaSimpan(r.success || r.jaringan ? '' : 'Belum tersimpan di server');
  return r;
}
async function selesaikanSurvei(tombol) {
  const s = SV, f = $('#formSurvei', s.el), g = $('[data-galat]', f), salah = t => { g.textContent = t; g.hidden = false; };
  g.hidden = true;
  const belum = SOAL.find(q => !s.isi.jawaban[q.n]?.p);
  if (belum) return salah('Pertanyaan nomor ' + belum.n + ' belum dijawab.');
  await sibuk(tombol, 'Menyimpan...', async () => {
    if (!await kirimFotoTertunda()) return salah('Masih ada foto yang belum terkirim. Isian dan foto aman di HP, tekan lagi saat sinyal ada.');
    const r = await simpanSurvei(true);
    if (!r.success) return salah(r.message);
    Simpan.hapus(kunciKerja(s.id)); SWR.tulis('survei:' + s.id, r.data); SWR.basi('tugas', 'pusdataSurvei'); toast(r.message);
    if (s !== SV || rute().param !== s.id) return;
    s.edit = false; gambarSurvei(r.data); scrollTo(0, 0);
  });
}
const JENIS_FOTO = ['DEPAN', 'TENGAH', 'DAPUR', 'MANDI', 'KIFAYAH'];
const kunciFoto = j => kunciKerja(SV.id) + ':' + SV.d.survei.id + ':' + j;
async function gambarFoto() {
  const s = SV, a = $('#slotFoto', s.el), k = $('#slotKifayah', s.el);
  if (!a) return;
  s.tunda ||= {};
  for (const j of JENIS_FOTO) if (!(j in s.tunda)) { const v = await GudangFoto.ambil(kunciFoto(j)); s.tunda[j] = v ? { ...v, url: URL.createObjectURL(v.blob) } : null; }
  if (s !== SV || !a.isConnected) return;
  const slot = (j, label, wajib) => {
    const t = s.tunda[j], ada = s.d.foto.find(x => x.jenis === 'FOTO_' + j);
    return `<label class="relative flex aspect-square cursor-pointer flex-col items-center justify-center gap-1 overflow-hidden rounded-kontrol border-2 border-dashed ${t || ada ? 'border-zamrud' : 'border-zamrud/50'} bg-white/60 p-2 text-center text-[13px] font-semibold text-zamrud-hutan focus-within:outline focus-within:outline-[3px] focus-within:outline-zamrud">${t || ada ? `<img class="absolute inset-0 h-full w-full object-cover" alt="${label}" ${t ? `src="${t.url}"` : `data-foto="${esc(ada.id)}"`}><span class="absolute inset-x-0 bottom-0 bg-white/90 px-2 py-1.5">${label}<span class="block text-xs font-medium ${t ? 'text-amber-800' : 'text-redup'}">${t ? 'Menunggu dikirim' : 'Ketuk untuk ganti'}</span></span>` : `${ikon(j === 'KIFAYAH' ? 'upload' : 'camera', 'h-7 w-7')}${label}<span class="text-xs font-medium text-redup">${wajib ? 'Wajib' : 'Opsional'}</span>`}<input type="file" class="sr-only" data-foto-survei="${j}" accept="image/*" ${j === 'KIFAYAH' ? '' : 'capture="environment"'} aria-label="${label}"></label>`;
  };
  a.innerHTML = Object.entries(FOTO).map(([j, [t, w]]) => slot(j, t, w)).join('');
  k.innerHTML = slot('KIFAYAH', 'Screenshot had kifayah');
  muatFoto(s.el);
}
document.addEventListener('change', async e => {
  const j = e.target.dataset?.fotoSurvei, f = e.target.files?.[0];
  if (!j || !f || !SV) return;
  const s = SV;
  try {
    const { blob } = await siapkanFile(f, 1280, 0.76), v = { blob, kunci: crypto.randomUUID() };
    await GudangFoto.taruh(kunciFoto(j), v);
    s.tunda[j] = { ...v, url: URL.createObjectURL(blob) };
  } catch (x) { return toast(x.message, 'gagal'); }
  if (s !== SV) return;
  await gambarFoto(); kirimFotoTertunda();
});
/** Mengembalikan true bila tidak ada lagi foto yang tertinggal. */
function kirimFotoTertunda() {
  const s = SV;
  if (s.kirimFoto) { s.fotoSusulan = true; return s.kirimFoto; }   // diambil saat foto lain dikirim: disusulkan di bawah
  return s.kirimFoto = (async () => {
    await gambarFoto();
    let beres = true;
    for (const j of JENIS_FOTO) {
      const t = s.tunda?.[j];
      if (!t) continue;
      const r = await api('survei.foto', { id: s.id, jenis: j, kunci: t.kunci, isi: await keBase64(t.blob) }, { tulis: true });
      if (!r.success) { beres = false; if (!r.jaringan && r.code !== 'AUTH') toast(r.message, 'gagal'); break; }
      s.d.foto = s.d.foto.filter(x => x.jenis !== 'FOTO_' + j).concat(r.data);
      berkasTerbuka.set(r.data.id, { ...r.data, url: t.url });
      if (s.tunda[j] === t) { s.tunda[j] = null; await GudangFoto.hapus(kunciKerja(s.id) + ':' + s.d.survei.id + ':' + j); } else beres = false;   // sudah diganti foto lain saat dikirim
      if (s === SV) await gambarFoto();
    }
    return beres && !Object.values(s.tunda || {}).some(Boolean);
  })().then(beres => { s.kirimFoto = null; const lagi = s.fotoSusulan && s === SV; s.fotoSusulan = false; return lagi && !beres && navigator.onLine !== false ? kirimFotoTertunda() : beres; }, z => { s.kirimFoto = null; s.fotoSusulan = false; throw z; });
}
addEventListener('online', () => { if (SV?.d && $('#formSurvei', SV.el)) { simpanSurvei(); if (SV.langkah === 8) kirimFotoTertunda(); } });
/** Mengisi <img data-foto> satu per satu, dari memori bila sudah pernah dibuka. */
async function muatFoto(el) {
  for (const g of el.querySelectorAll('img[data-foto]:not([src])')) {
    try { const b = await ambilBerkas(g.dataset.foto, g.dataset.sumber); if (g.isConnected) g.src = b.url; } catch { g.alt += ' (belum bisa dimuat)'; }
  }
}
function rangkaiLaporan(x) {
  const j = x.jawaban, i = x.identitas, t = n => (SOAL[n - 1].o[j[n]?.p] || '').toLowerCase(), k = n => j[n]?.k ? ` (${j[n].k})` : '', rp = n => Number(j[n]?.n) ? ' sekitar ' + rupiah(j[n].n) + '/bulan' : '', ada = n => j[n]?.p === 'b';
  const kalimat = a => a.filter(Boolean).join(' ');
  return {
    profil: kalimat([`Kepala keluarga ${i.kk || i.nama || ''}, status ${t(1) || '-'}${k(1)}, usia ${t(3) || '-'}.`, j[2]?.p && `Tanggungan dalam satu rumah: ${t(2)}${k(2)}.`, j[5]?.p && `Anak usia sekolah: ${t(5)}${k(5)}.`, ada(4) && `Ada yang hamil atau balita${k(4)}.`, ada(6) && `Ada orang tua lanjut usia${k(6)}.`, ada(7) && `Ada anggota keluarga dengan penyakit berat${k(7)}.`, ada(8) && `Ada anggota keluarga disabilitas${k(8)}.`]),
    ekonomi: kalimat([`Penghasilan utama: ${t(9) || '-'}${k(9)}${rp(9)}.`, j[10]?.p !== 'a' && j[10]?.p && `Penghasilan ibu: ${t(10)}${k(10)}${rp(10)}.`, j[11]?.p !== 'b' && j[11]?.p && `Anggota keluarga lain: ${t(11)}${k(11)}${rp(11)}.`, j[15]?.p && `Total penghasilan ${SOAL[14].o[j[15].p]} per bulan.`]),
    tempat: kalimat([`Rumah ${t(31) || '-'}${k(31)}, bangunan ${t(32) || '-'}, ${t(33) || '-'}.`, j[34]?.p && `Lokasi ${t(34)}${k(34)}, lingkungan ${t(35) || '-'}, akses ${t(36) || '-'}.`]),
    aset: kalimat([`Kendaraan: ${t(37) || '-'}${k(37)}.`, j[38]?.p && j[38].p !== 'b' && `Usaha: ${t(38)}${k(38)}.`, j[27]?.p === 'd' && `Punya tabungan${k(27)}.`])
  };
}

// ============================================================
// LAPORAN
// ============================================================
function kopLaporan(logo = S.logo) {
  const teks = '<p class="font-judul text-xl font-extrabold text-zamrud-hutan">BAZNAS</p><p class="text-xs">Badan Amil Zakat Nasional</p><p class="text-xs font-bold">KABUPATEN BERAU</p>';
  return `<div class="border-b-[3px] border-zamrud-hutan pb-2" data-kop>${!logo ? teks : `<div class="flex flex-wrap items-center gap-x-4 gap-y-2"><img class="${logo.nama ? 'h-20' : 'h-16'} w-auto max-w-full object-contain object-left" src="${esc(logo.gambar)}" alt="Logo lembaga">${logo.nama ? '' : `<div>${teks}</div>`}</div>`}</div>`;
}
const barisLaporan = (h, t, isi) => `<div class="baris-laporan grid gap-1 border-b border-garis py-3 sm:grid-cols-[170px_1fr] sm:gap-4"><p class="font-semibold">${h}. ${t}</p><div class="min-w-0 whitespace-pre-line break-words">${isi || '-'}</div></div>`;
function isiLaporan(d) {
  const l = d.isi.laporan, i = d.isi.identitas, k = d.isi.kifayah, foto = j => d.foto.find(x => x.jenis === 'FOTO_' + j), had = foto('KIFAYAH');
  return `${kopLaporan()}<h2 class="my-4 text-center">Laporan hasil survei mustahik</h2>${barisInfo([['Nama surveyor', d.survei.surveyor], ['Nama mustahik', i.nama || d.mustahiq.nama], ['No. agenda', d.agenda], ['Tanggal survei', tanggal(i.tanggal)]])}
    <div class="my-4 grid grid-cols-2 gap-3">${Object.entries(FOTO).map(([j, [t]]) => `<figure class="overflow-hidden rounded-kontrol border border-garis bg-white">${foto(j) ? `<button type="button" class="block w-full" data-aksi="bukaBerkas" data-id="${esc(foto(j).id)}"><img class="aspect-[4/3] w-full bg-mint object-cover" data-foto="${esc(foto(j).id)}" alt="${t}"></button>` : '<div class="grid aspect-[4/3] place-items-center bg-mint/60 text-[13px] text-redup">Tidak ada foto</div>'}<figcaption class="p-2 text-center text-xs font-medium">${t}</figcaption></figure>`).join('')}</div>
    ${barisLaporan('a', 'Jenis permohonan', esc(d.perihal + (d.program ? ` (${d.program})` : '')))}${barisLaporan('b', 'Profil keluarga', esc(l.profil))}${barisLaporan('c', 'Ekonomi', esc(l.ekonomi))}${barisLaporan('d', 'Pengeluaran', tabelKeluar(d.isi.jawaban))}${barisLaporan('e', 'Tempat tinggal', esc(l.tempat))}${barisLaporan('f', 'Aset', esc(l.aset))}${barisLaporan('g', 'Uraian lain', esc(l.lain))}
    ${barisLaporan('h', 'Had kifayah (Puskas Baznas)', `${had ? `<button type="button" class="block" data-aksi="bukaBerkas" data-id="${esc(had.id)}"><img class="max-h-72 rounded-kontrol border border-garis" data-foto="${esc(had.id)}" alt="Screenshot had kifayah"></button>` : 'Screenshot belum dilampirkan.'}${Number(k.had) ? `<p class="mt-2">Had kifayah <b>${rupiah(k.had)}</b>${Number(k.penghasilan) ? `, penghasilan <b>${rupiah(k.penghasilan)}</b>` : ''}</p>` : ''}`)}${barisLaporan('i', 'Rekomendasi', `${esc(l.rekomendasi)}<p class="mt-2 text-[13px]">Akurasi alamat: <b>${esc(l.akurasi)}</b>. Kelayakan menurut surveyor: <b>${esc(l.kelayakan)}</b>.</p>`)}`;
}
const kartuSkor = d => `<section class="kaca flex items-center gap-4 p-5">${cincin(d.survei.skor)}<div><p class="text-[13px] text-redup">Skor survei, total ${d.survei.total} / 40</p><p class="my-1 font-judul text-lg font-bold">${kategoriSkor(d.survei.skor)[0]}</p></div></section>`;
const kartuJawaban = d => `<details class="kaca p-5 tanpa-cetak"><summary class="cursor-pointer font-judul text-base font-semibold">Lihat 40 jawaban</summary><ol class="mt-3 divide-y divide-garis text-[13px]">${SOAL.map(q => { const j = d.isi.jawaban[q.n] || {}; return `<li class="py-2"><p class="text-redup">${q.n}. ${esc(q.t)}</p><p class="font-medium">${j.p ? `${j.p}. ${esc(q.o[j.p])}` : '-'}${j.n ? ', ' + rupiah(j.n) : ''}${j.k ? ` (${esc(j.k)})` : ''}</p></li>`; }).join('')}</ol></details>`;
function laporanSurvei(d) {
  const kembali = d.boleh.isi || !punyaIzin('survei.lihat') ? '#/beranda' : '#/pusdata/survei';
  SV.el.innerHTML = `<div class="tanpa-cetak"><a data-survei class="tombol polos -ml-4 mb-2" href="${kembali}">${ikon('arrow-left')}Kembali</a><div class="mb-5 flex flex-wrap items-center gap-3"><h1>Laporan survei</h1>${pilStatus({ tahap: d.tahap })}</div></div>
    <div class="grid grid-cols-1 items-start gap-5 lg:grid-cols-[1fr_340px]"><section class="kaca lembar bg-white/90 p-5 md:p-8">${isiLaporan(d)}</section><div class="space-y-5">${kartuSkor(d)}
      <section class="kaca grid gap-2 p-5 tanpa-cetak">${d.boleh.kirim ? `<button type="button" class="tombol utama" data-aksi="kirimPleno">${ikon('send')}Kirim ke pleno</button><button type="button" class="tombol garis" data-aksi="perbaikiSurvei">${ikon('pencil')}Perbaiki isian</button>` : ''}<button type="button" class="tombol garis" data-aksi="pdfSurvei" data-id="${esc(d.id)}">${ikon('download')}Unduh PDF</button><button type="button" class="tombol garis" data-aksi="cetak">${ikon('printer')}Cetak</button>${d.boleh.kirim ? '<p class="bantu">Setelah dikirim ke pleno, isian terkunci.</p>' : ''}</section>${kartuJawaban(d)}${kartuAtur(d)}</div></div>`;
  muatFoto(SV.el);
}

// ============================================================
// PUSDATA SURVEI
// ============================================================
const PS = { q: '', dari: '', sampai: '', surveyor: '', kategori: '', hal: 1, arsip: null };
function pusdataSurvei(el) {
  el.innerHTML = `<section class="kaca p-4 md:p-5"><div class="mb-3 flex flex-wrap items-center justify-between gap-3 tanpa-cetak"><span class="pil pil-langit">Terlihat oleh Bidang 2 dan pimpinan</span><div class="flex gap-2"><button type="button" class="tombol garis px-3" data-aksi="csvSurvei">${ikon('download')}Unduh Excel</button><button type="button" class="tombol garis px-3" data-aksi="cetak">${ikon('printer')}Cetak</button></div></div>
    <form id="saringSurvei" class="grid grid-cols-2 gap-3 lg:grid-cols-5 tanpa-cetak"><div class="col-span-2 lg:col-span-1"><label class="label" for="q">Cari</label><input class="input" id="q" name="q" type="search" placeholder="Nama atau agenda" value="${esc(PS.q)}"></div><div><label class="label" for="dari">Dari</label><input class="input" id="dari" name="dari" type="date" value="${PS.dari}"></div><div><label class="label" for="sampai">Sampai</label><input class="input" id="sampai" name="sampai" type="date" value="${PS.sampai}"></div>
      <div><label class="label" for="surveyor">Surveyor</label><select class="input" id="surveyor" name="surveyor"><option value="">Semua</option></select></div><div><label class="label" for="kategori">Kategori</label><select class="input" id="kategori" name="kategori"><option value="">Semua</option>${[90, 70, 50, 30, 10].map(x => `<option ${PS.kategori === kategoriSkor(x)[0] ? 'selected' : ''}>${kategoriSkor(x)[0]}</option>`).join('')}</select></div></form><div id="daftar" class="mt-3">${kerangka(3)}</div></section>`;
  const f = $('#saringSurvei', el), lukis = () => { const d = PS.arsip || SWR.baca('pusdataSurvei'); if (d && $('#saringSurvei')) gambarPusdataSurvei(d); };
  let tunda;
  f.addEventListener('input', e => {
    Object.assign(PS, Object.fromEntries(new FormData(f)), { hal: 1 }); lukis();
    if (!['dari', 'sampai'].includes(e.target.name) || !SWR.baca('pusdataSurvei')?.arsip) return;
    clearTimeout(tunda); tunda = setTimeout(async () => { PS.arsip = null; if (PS.dari || PS.sampai) { const r = await api('survei.daftar', { dari: PS.dari, sampai: PS.sampai }); if (r.success) PS.arsip = r.data; } lukis(); }, 400);
  });
  f.addEventListener('submit', e => e.preventDefault());
  swr('pusdataSurvei', 'survei.daftar', d => {
    if (!f.isConnected) return;
    const orang = [...new Map(d.baris.map(b => [b.surveyorId, b.surveyor]))];
    $('#surveyor', f).innerHTML = '<option value="">Semua</option>' + orang.map(([k, n]) => `<option value="${esc(k)}" ${PS.surveyor === k ? 'selected' : ''}>${esc(n)}</option>`).join('');
    lukis();
  }, p => { $('#daftar', el).innerHTML = gagalMuat(p); });
}
const hariWita = iso => new Intl.DateTimeFormat('en-CA', WITA).format(new Date(iso));
function saringPusdata(d) {
  const q = PS.q.trim().toLowerCase();
  return d.baris.filter(b => { const t = hariWita(b.pada); return (!PS.dari || t >= PS.dari) && (!PS.sampai || t <= PS.sampai) && (!PS.surveyor || b.surveyorId === PS.surveyor) && (!PS.kategori || b.kategori === PS.kategori) && (!q || (b.agenda + ' ' + b.mustahiq + ' ' + b.surveyor).toLowerCase().includes(q)); });
}
function gambarPusdataSurvei(d) {
  const hasil = saringPusdata(d), hal = Math.max(1, Math.ceil(hasil.length / 20));
  PS.hal = Math.min(PS.hal, hal);
  $('#daftar').innerHTML = hasil.length ? `<p class="px-2 text-[13px] text-redup">${hasil.length} survei</p>${tabelSurvei(hasil.slice((PS.hal - 1) * 20, PS.hal * 20), true)}${hal > 1 ? `<nav class="mt-4 flex items-center justify-center gap-3 tanpa-cetak" aria-label="Halaman"><button type="button" class="tombol garis" data-aksi="halSurvei" data-hal="${PS.hal - 1}" ${PS.hal === 1 ? 'disabled' : ''}>Sebelumnya</button><span class="text-[13px] tabular-nums text-redup">${PS.hal} dari ${hal}</span><button type="button" class="tombol garis" data-aksi="halSurvei" data-hal="${PS.hal + 1}" ${PS.hal === hal ? 'disabled' : ''}>Berikutnya</button></nav>` : ''}` : d.baris.length ? kosong('search', 'Tidak ada yang cocok', 'Coba ubah tanggal atau saringannya.') : kosong('clipboard-check', 'Belum ada hasil survei', 'Survei yang selesai akan terkumpul di sini.');
}
const tabelSurvei = (baris, lengkap) => `<ul class="divide-y divide-garis">${baris.map(b => `<li><a href="#/survei/${esc(b.id)}" class="grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-1 rounded-kontrol px-2 py-3 transition hover:bg-white/80 ${lengkap ? 'lg:grid-cols-[130px_1.4fr_1fr_70px_130px_170px]' : 'sm:grid-cols-[1.4fr_70px_170px_110px]'}">
  ${lengkap ? `<span class="order-3 text-[13px] text-redup lg:order-none">${tanggal(hariWita(b.pada))}</span>` : ''}<span class="min-w-0"><b class="block break-words font-semibold">${esc(b.mustahiq)}</b><span class="text-[13px] text-redup">${esc(b.agenda)}</span></span>${lengkap ? `<span class="order-4 text-right text-[13px] lg:order-none lg:text-left">${esc(b.surveyor)}</span>` : ''}
  <b class="text-right font-judul text-lg tabular-nums sm:text-left">${angka(b.skor)}</b>${lengkap ? `<span class="hidden text-[13px] tabular-nums lg:block">${b.kifayah ? rupiah(b.kifayah) : '-'}</span>` : ''}<span class="${lengkap ? 'order-5 lg:order-none' : ''}">${pilSkor(b.skor)}</span>${lengkap ? '' : `<span class="text-right text-[13px] text-redup sm:text-left">${waktu(b.pada).split(', ').pop()}</span>`}</a></li>`).join('')}</ul>`;

/** File CSV yang langsung terbuka rapi di Excel berbahasa Indonesia. Teks berawalan rumus dinetralkan. */
function unduhCsv(nama, kepala, baris) {
  const sel = v => { let s = String(v ?? ''); if (/^[=+\-@\t]/.test(s) && !/^-?\d/.test(s)) s = "'" + s; return '"' + s.replace(/"/g, '""') + '"'; };
  unduhBlob(new Blob(['\ufeff' + [kepala, ...baris].map(r => r.map(sel).join(';')).join('\r\n')], { type: 'text/csv;charset=utf-8' }), nama + '.csv');
}
function unduhBlob(blob, nama) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nama; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); }

const AKSI_SURVEI = {
  keLangkah(b) { const ke = Number(b.dataset.ke); if (ke < 1 || ke > 8) return; SV.langkah = ke; taruhKerja(); formSurvei(); scrollTo(0, 0); simpanSurvei(); },
  keSoal(b) { const n = Number(b.dataset.n); SV.langkah = LANGKAH_SURVEI.findIndex(l => n >= l[1] && n <= l[2]); taruhKerja(); formSurvei(); $('#soal' + n).scrollIntoView({ block: 'center' }); },
  async simpanDrafSurvei(b) { const r = await sibuk(b, 'Menyimpan', () => simpanSurvei()); if (r) toast(r.success ? 'Draf tersimpan.' : r.jaringan ? 'Belum ada sinyal. Isian aman di HP ini.' : r.message, r.success ? 'sukses' : r.jaringan ? 'info' : 'gagal'); },
  isiDariJawaban() { const x = rangkaiLaporan(SV.isi); let n = 0; for (const [k, v] of Object.entries(x)) { const t = $('#l_' + k); if (t && !t.value.trim()) { t.value = v; n++; } } bacaSurvei(); toast(n ? 'Terisi. Silakan rapikan kalimatnya.' : 'Semua kolom sudah terisi, tidak ada yang ditimpa.', n ? 'sukses' : 'info'); },
  perbaikiSurvei() { SV.edit = true; Simpan.hapus(kunciKerja(SV.id)); const d = SV.d; SV.d = null; gambarSurvei(d); scrollTo(0, 0); },
  async kirimPleno(b) {
    if (!await tanya('Kirim ke pleno?', 'Isian survei terkunci dan langsung terlihat Ketua, Waka, dan SPV.', 'Kirim')) return;
    const r = await sibuk(b, 'Mengirim...', () => api('survei.kirim', { id: SV.id }, { tulis: true }));
    if (!r.success) return toast(r.message, 'gagal');
    SWR.tulis('survei:' + SV.id, r.data); SWR.basi('tugas', 'berkas', 'pusdataSurvei'); toast(r.message); gambarSurvei(r.data); segarkanBoot(true);
  },
  async aturSurvei(b) {
    const aksi = b.dataset.atur, akun = $('#petugas')?.value;
    if (aksi === 'tugaskan' && !akun) return toast('Pilih surveyornya dulu.', 'gagal');
    if (aksi !== 'tugaskan' && !await tanya(aksi === 'ulang' ? 'Survei diulang?' : 'Teruskan tanpa survei?', aksi === 'ulang' ? 'Survei sebelumnya tidak dipakai lagi dan Bidang 2 mendapat tugas survei baru.' : 'Ketua akan memutuskan tanpa skor dan laporan survei.', aksi === 'ulang' ? 'Ulangi survei' : 'Teruskan')) return;
    const r = await sibuk(b, 'Memproses...', () => api('survei.atur', { id: SV.id, aksi, akun }, { tulis: true }));
    if (!r.success) return toast(r.message, 'gagal');
    SWR.tulis('survei:' + SV.id, r.data); SWR.basi('berkas'); toast(r.message); gambarSurvei(r.data);
  },
  async pdfSurvei(b) {
    const r = await sibuk(b, 'Menyiapkan PDF...', () => api('survei.pdf', { id: b.dataset.id }));
    if (!r) return; if (!r.success) return toast(r.message, 'gagal');
    unduhBlob(new Blob([Uint8Array.from(atob(r.data.isi), c => c.charCodeAt(0))], { type: r.data.mime }), r.data.nama);
  },
  cetak: () => print(),
  halSurvei(b) { PS.hal = Number(b.dataset.hal); gambarPusdataSurvei(PS.arsip || SWR.baca('pusdataSurvei')); scrollTo(0, 0); },
  csvSurvei() { const d = PS.arsip || SWR.baca('pusdataSurvei'); if (!d) return; unduhCsv('Pusdata Survei ' + hariIni(), ['Tanggal', 'No Agenda', 'Mustahiq', 'Surveyor', 'Skor', 'Kategori', 'Had Kifayah'], saringPusdata(d).map(b => [hariWita(b.pada), b.agenda, b.mustahiq, b.surveyor, angka(b.skor), b.kategori, b.kifayah || ''])); }
};
