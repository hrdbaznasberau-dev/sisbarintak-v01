/* SISBARINTAK - berkas.js: input pengajuan, daftar berkas, detail, dan disposisi. */
'use strict';

const rupiah = n => 'Rp ' + new Intl.NumberFormat('id-ID').format(n);
const fmtTanggal = new Intl.DateTimeFormat('id-ID', { timeZone: 'UTC', day: 'numeric', month: 'short', year: 'numeric' });
const tanggal = t => t ? fmtTanggal.format(new Date(t + 'T00:00:00Z')) : '-';
const hariIni = () => new Intl.DateTimeFormat('en-CA', WITA).format(new Date());
const hariSejak = iso => iso ? Math.floor((Date.now() - new Date(iso)) / 864e5) : 0;
const HARI_TELAT = 4;
const ALUR = ['KETUA', 'WAKA1', 'WAKA2', 'WAKA3', 'WAKA4'];
const JENIS_SURAT = { Permohonan: true, Proposal: true, Undangan: false, Magang: false, Laporan: false, Lainnya: false };   // true = bantuan untuk mustahiq
const NAMA_BERKAS = { SURAT: 'Surat permohonan', KTP: 'KTP', KK: 'Kartu Keluarga', SKTM: 'SKTM' };
const HUBUNGAN = ['Mustahiq sendiri', 'Keluarga', 'Ketua RT/RW', 'Aparat kampung/kelurahan', 'Instansi/lembaga', 'Lainnya'];

const STATUS = { Draf: ['Draf', 'pil-abu'], masuk: ['Baru masuk', 'pil-langit'], Disposisi: ['Disposisi', 'pil-emas'], Survei: ['Survei', 'pil-nila'], Pleno: ['Siap pleno', 'pil-tosca'], PPD: ['Buat PPD', 'pil-jingga'], Pencairan: ['Pencairan', 'pil-jingga'], Penyaluran: ['Penyaluran', 'pil-langit'], Selesai: ['Selesai', 'pil-hijau'], Ditolak: ['Ditolak', 'pil-merah'] };
const statusBerkas = b => STATUS[b.tahap === 'Disposisi' && b.posisi === ALUR[0] ? 'masuk' : b.tahap] || [b.tahap, 'pil-abu'];
const pilStatus = b => { const s = statusBerkas(b); return `<span class="pil ${s[1]}">${esc(s[0])}</span>`; };
const tertahan = b => b.tahap === 'Disposisi' && hariSejak(b.sejak) >= HARI_TELAT;
const teksMenunggu = b => { if (!b.posisi || b.tahap === 'Draf') return ''; const h = hariSejak(b.sejak); return h ? h + ' hari' : 'Hari ini'; };

// ============================================================
// DAFTAR BERKAS
// ============================================================
const SARING = { tab: '', q: '', status: '', program: '', dari: '', sampai: '', hal: 1, arsip: null };
const PER_HALAMAN = 15;

const barisBerkas = b => `<li><a href="#/${b.tahap === 'Draf' ? 'input' : 'berkas'}/${esc(b.id)}" class="grid gap-x-4 gap-y-1.5 rounded-kontrol px-2 py-4 transition hover:bg-white/80 lg:grid-cols-[150px_1fr_160px_130px_110px_16px] lg:items-center">
  <div class="flex items-center justify-between gap-2 lg:block"><b class="font-semibold">${esc(b.agenda)}</b><span class="text-xs text-redup lg:block">${tanggal(b.tanggal)}</span></div>
  <div class="min-w-0"><p class="break-words font-medium">${esc(b.mustahiq || b.pengaju)}</p><p class="break-words text-[13px] text-redup">${b.mustahiq && b.mustahiq !== b.pengaju ? 'Pengaju: ' + esc(b.pengaju) : esc(b.instansi || b.perihal)}</p></div>
  <p class="text-[13px]">${esc(b.program || b.jenis)}</p>
  <p class="text-[13px] text-redup">${b.posisi ? `<span class="lg:hidden">Posisi: </span>${esc(namaPeran(b.posisi))}` : ''}</p>
  <div class="flex items-center gap-2 lg:block">${pilStatus(b)}${teksMenunggu(b) ? `<span class="text-xs ${tertahan(b) ? 'font-bold text-red-700' : 'text-redup'} lg:mt-1 lg:block">${tertahan(b) ? 'Tertahan ' : ''}${teksMenunggu(b)}</span>` : ''}</div>
  <span class="hidden text-redup lg:block">${ikon('chevron-right', 'h-4 w-4')}</span></a></li>`;

/** Baris untuk kartu setengah lebar di Beranda. */
const barisBerkasRingkas = b => `<li><a href="#/${b.tahap === 'Draf' ? 'input' : 'berkas'}/${esc(b.id)}" class="block space-y-1.5 rounded-kontrol px-2 py-4 transition hover:bg-white/80">
  <div class="flex items-start justify-between gap-3"><p class="min-w-0 break-words font-semibold">${esc(b.mustahiq || b.pengaju)}</p><span class="shrink-0 text-xs text-redup">${tanggal(b.tanggal)}</span></div>
  <p class="break-words text-[13px] text-redup">${esc(b.agenda)}, ${esc(b.program || b.jenis)}</p>
  <div class="flex flex-wrap items-center gap-2">${pilStatus(b)}${b.posisi ? `<span class="text-[13px]">di ${esc(namaPeran(b.posisi))}</span>` : ''}${teksMenunggu(b) ? `<span class="text-xs ${tertahan(b) ? 'font-bold text-red-700' : 'text-redup'}">${tertahan(b) ? 'Tertahan ' : ''}${teksMenunggu(b)}</span>` : ''}</div></a></li>`;

function halamanBerkas(el, id) {
  if (id) return halamanDetail(el, id);
  const giliran = S.boot.dasbor.berkas?.giliran, t = SARING;
  t.tab ||= giliran ? 'giliran' : 'semua';
  if (giliran === undefined) t.tab = 'semua';
  el.innerHTML = `<div class="mb-5 flex flex-wrap items-center justify-between gap-3"><div><h1>Berkas</h1><p class="mt-1 text-redup">Posisi setiap pengajuan, dari front office sampai selesai.</p></div>${punyaIzin('pengajuan.input') ? `<a class="tombol utama" href="#/input">${ikon('plus')}Pengajuan baru</a>` : ''}</div>
    ${giliran === undefined ? '' : `<div class="mb-4 inline-flex rounded-2xl border border-white/70 bg-white/50 p-1" role="tablist"><button type="button" class="tab" role="tab" data-aksi="tabBerkas" data-tab="giliran" aria-selected="${t.tab === 'giliran'}">Giliran Anda${giliran ? ` (${giliran})` : ''}</button><button type="button" class="tab" role="tab" data-aksi="tabBerkas" data-tab="semua" aria-selected="${t.tab === 'semua'}">Semua berkas</button></div>`}
    <section class="kaca p-4 md:p-5"><form id="saringan" class="grid grid-cols-2 gap-3 lg:grid-cols-[2fr_1fr_1fr_1fr_1fr]" role="search">
      <div class="col-span-2 lg:col-span-1"><label class="label" for="q">Cari</label><input class="input" id="q" name="q" type="search" placeholder="Nama atau nomor agenda" value="${esc(t.q)}"></div>
      <div><label class="label" for="status">Status</label><select class="input" id="status" name="status"><option value="">Semua</option>${Object.values(STATUS).filter(s => s[0] !== 'Draf' || punyaIzin('pengajuan.input')).map(s => `<option ${t.status === s[0] ? 'selected' : ''}>${s[0]}</option>`).join('')}<option ${t.status === 'Tertahan' ? 'selected' : ''}>Tertahan</option></select></div>
      <div><label class="label" for="program">Program</label><select class="input" id="program" name="program"><option value="">Semua</option></select></div>
      <div><label class="label" for="dari">Dari</label><input class="input" id="dari" name="dari" type="date" value="${esc(t.dari)}"></div><div><label class="label" for="sampai">Sampai</label><input class="input" id="sampai" name="sampai" type="date" value="${esc(t.sampai)}"></div></form>
      <div id="daftar" class="mt-3">${kerangka(4)}</div></section>`;
  const daftar = $('#daftar', el), form = $('#saringan', el);
  const lukis = () => { if (!daftar.isConnected) return; const d = SWR.baca('berkas'); if (d) gambarBerkas(daftar, d); };
  const ubah = () => { Object.assign(t, Object.fromEntries(new FormData(form)), { hal: 1, arsip: null }); lukis(); };
  form.addEventListener('input', ubah);
  form.addEventListener('submit', e => e.preventDefault());
  muatProgram(p => { const s = $('#program', el); if (s) s.innerHTML = '<option value="">Semua</option>' + p.map(x => `<option value="${esc(x.id)}" ${t.program === x.id ? 'selected' : ''}>${esc(x.nama)}</option>`).join(''); });
  swr('berkas', 'pengajuan.daftarBerkas', lukis, p => { daftar.innerHTML = gagalMuat(p); });
}
function saringBerkas(baris) {
  const t = SARING, q = t.q.trim().toLowerCase();
  return baris.filter(b => (t.tab !== 'giliran' || (b.tahap === 'Disposisi' && b.posisi === S.boot.akun.peran))
    && (!t.status || (t.status === 'Tertahan' ? tertahan(b) : statusBerkas(b)[0] === t.status)) && (!t.program || b.programId === t.program)
    && (!t.dari || b.tanggal >= t.dari) && (!t.sampai || b.tanggal <= t.sampai)
    && (!q || [b.agenda, b.pengaju, b.mustahiq, b.instansi, b.perihal].join(' ').toLowerCase().includes(q)));
}
function gambarBerkas(el, d) {
  const t = SARING, hasil = saringBerkas(t.arsip || d.baris), hal = Math.max(1, Math.ceil(hasil.length / PER_HALAMAN));
  t.hal = Math.min(t.hal, hal);
  // Berkas giliran diurutkan dari yang paling lama menunggu.
  if (t.tab === 'giliran') hasil.sort((a, b) => a.sejak < b.sejak ? -1 : 1);
  const cariArsip = t.q.trim() && !t.arsip && d.arsip ? `<div class="mt-3 text-center"><button type="button" class="tombol garis" data-aksi="cariArsip">${ikon('search')}Cari juga di ${d.arsip} berkas lama</button></div>` : '';
  el.innerHTML = hasil.length ? `<p class="px-2 text-[13px] text-redup">${hasil.length} berkas</p><ul class="divide-y divide-garis">${hasil.slice((t.hal - 1) * PER_HALAMAN, t.hal * PER_HALAMAN).map(barisBerkas).join('')}</ul>
    ${hal > 1 ? `<nav class="mt-4 flex items-center justify-center gap-3" aria-label="Halaman"><button type="button" class="tombol garis" data-aksi="halBerkas" data-hal="${t.hal - 1}" ${t.hal === 1 ? 'disabled' : ''}>Sebelumnya</button><span class="text-[13px] tabular-nums text-redup">${t.hal} dari ${hal}</span><button type="button" class="tombol garis" data-aksi="halBerkas" data-hal="${t.hal + 1}" ${t.hal === hal ? 'disabled' : ''}>Berikutnya</button></nav>` : ''}${cariArsip}`
    : (t.tab === 'giliran' && !t.q && !t.status && !t.program && !t.dari && !t.sampai ? kosong('circle-check', 'Tidak ada yang menunggu Anda', 'Berkas baru akan muncul di sini begitu sampai di giliran Anda.')
      : t.q || t.status || t.program || t.dari || t.sampai ? kosong('search', 'Tidak ada yang cocok', 'Coba kata lain atau kurangi saringannya.') : kosong('folder', 'Belum ada berkas', 'Pengajuan yang dikirim front office akan muncul di sini.')) + cariArsip;
}
function muatProgram(fn) { return swr('program', 'program.daftar', fn, () => fn([]), 300000); }

// ============================================================
// DETAIL & DISPOSISI
// ============================================================
let detailKini = null;
function halamanDetail(el, id) {
  // Berkas ini sudah tampil: segarkan di tempat, tanpa mengosongkan layar atau ketikan.
  if (detailKini?.id === id && $('[data-detail]', el)) {
    api('pengajuan.detail', { id }).then(r => {
      if (!r.success || rute().param !== id || !$('[data-detail]', el)) return;
      SWR.tulis('detail:' + id, r.data);
      if (JSON.stringify(r.data) !== JSON.stringify(detailKini)) gambarDetail(el, r.data);
    });
    return;
  }
  const lama = SWR.baca('detail:' + id);
  el.innerHTML = lama ? '' : `<div class="kerangka mb-5 h-10 w-60"></div>${kerangka(4)}`;
  swr('detail:' + id, 'pengajuan.detail', d => { if (el.isConnected && rute().param === id) gambarDetail(el, d); },
    p => { el.innerHTML = `<a class="tombol polos -ml-4 mb-3" href="#/berkas">${ikon('arrow-left')}Kembali</a><section class="kaca">${gagalMuat(p)}</section>`; }, 0, { id });
}
const barisInfo = isi => `<dl class="divide-y divide-garis">${isi.filter(x => x[1]).map(x => `<div class="grid grid-cols-[110px_1fr] gap-3 py-2.5 sm:grid-cols-[150px_1fr]"><dt class="text-[13px] text-redup">${x[0]}</dt><dd class="break-words font-medium">${x[2] ? x[1] : esc(x[1])}</dd></div>`).join('')}</dl>`;

function langkahDisposisi(d) {
  const baris = [];
  const titik = (jenis, judul, isi) => `<li class="relative flex gap-3 pb-6 last:pb-0"><span class="relative z-10 grid h-8 w-8 shrink-0 place-items-center rounded-full ${{ selesai: 'bg-zamrud-tua text-white', kini: 'bg-emas text-tinta ring-4 ring-emas/25', nanti: 'border-2 border-garis bg-white text-redup', tolak: 'bg-red-700 text-white' }[jenis]}">${ikon({ selesai: 'check', kini: 'clock', nanti: 'circle', tolak: 'x' }[jenis], 'h-4 w-4')}</span><div class="min-w-0 flex-1 pt-1"><p class="font-semibold ${jenis === 'nanti' ? 'text-redup' : ''}">${judul}</p>${isi}</div></li>`;
  baris.push(titik('selesai', 'Diterima front office', `<p class="text-xs text-redup">${esc(d.dibuatOleh)}, ${waktu(d.dikirimPada)}</p>`));
  d.disposisi.forEach(x => baris.push(titik(x.keputusan === 'Tolak' ? 'tolak' : 'selesai', esc(namaPeran(x.peran)) + (x.keputusan === 'Tolak' ? ' menolak' : ''),
    `<p class="text-xs text-redup">${esc(x.nama)}, ${waktu(x.waktu)}</p>${x.nominal ? `<p class="mt-1 font-semibold text-zamrud-hutan">Usulan ${rupiah(x.nominal)}</p>` : ''}${x.catatan ? `<p class="mt-1.5 break-words rounded-kontrol bg-mint px-3 py-2 text-[13px]">${esc(x.catatan)}</p>` : ''}<p class="mt-1 text-[11px] text-redup">Kode persetujuan ${esc(x.kode)}</p>`)));
  if (d.tahap === 'Disposisi') ALUR.slice(ALUR.indexOf(d.posisi)).forEach((p, i) => baris.push(titik(i ? 'nanti' : 'kini', esc(namaPeran(p)), i ? '' : `<p class="text-xs ${tertahan(d) ? 'font-bold text-red-700' : 'text-redup'}">${d.boleh.disposisi ? 'Giliran Anda' : 'Menunggu disposisi'}, ${teksMenunggu(d).toLowerCase()}</p>`)));
  // Langkah setelah disposisi memakai daftar yang sama dengan halaman Pelacakan.
  if (d.bantuan && (d.lanjut || d.tahap === 'Disposisi')) {
    const sisa = langkahLacak(d).slice(2), kini = d.tahap === 'Disposisi' ? -1 : sisa.findIndex(x => x.jenis === 'nanti');
    sisa.filter(x => x.jenis !== 'mati').forEach((x, i) => baris.push(titik(i === kini ? 'kini' : x.jenis, esc(x.judul), `${x.ket || x.pada ? `<p class="break-words text-xs text-redup">${esc([x.ket, x.pada && waktu(x.pada)].filter(Boolean).join(', '))}</p>` : ''}${x.judul === 'Pleno' && d.lanjut?.pleno?.catatan ? `<p class="mt-1.5 break-words rounded-kontrol bg-mint px-3 py-2 text-[13px]">${esc(d.lanjut.pleno.catatan)}</p>` : ''}`)));
  }
  return `<ol class="relative before:absolute before:bottom-6 before:left-[15px] before:top-3 before:w-0.5 before:bg-garis">${baris.join('')}</ol>`;
}
function gambarDetail(el, d) {
  // Jangan menimpa catatan yang sedang diketik saat data disegarkan di latar.
  const lama = $('#disposisi', el), ketik = lama && Object.fromEntries(new FormData(lama)), fokus = lama?.contains(document.activeElement) && document.activeElement.name;
  detailKini = d;
  const hpKabar = d.pengaju.hp || d.mustahiq?.hp, m = d.mustahiq, i = ALUR.indexOf(d.posisi), berikut = ALUR[i + 1];
  el.innerHTML = `<a data-detail class="tombol polos -ml-4 mb-2" href="#/berkas">${ikon('arrow-left')}Kembali</a>
    <div class="mb-5 flex flex-wrap items-center gap-3"><h1>${esc(d.agenda)}</h1>${pilStatus(d)}${tertahan(d) ? '<span class="pil pil-merah">Tertahan ' + teksMenunggu(d) + '</span>' : ''}${d.boleh.ubah ? `<a class="tombol garis ml-auto" href="#/input/${esc(d.id)}">${ikon('pencil')}Ubah</a>` : ''}</div>
    <div class="grid grid-cols-1 items-start gap-5 lg:grid-cols-[1fr_400px]"><div class="space-y-5">
      <section class="kaca p-5"><h2 class="mb-2">${esc(d.perihal)}</h2>${barisInfo([['Program', d.program?.nama], ['Jenis surat', d.jenis + ', sifat ' + d.sifat.toLowerCase()], ['Diterima', tanggal(d.tanggal)], ['No. surat', [d.noSurat, d.tanggalSurat && tanggal(d.tanggalSurat)].filter(Boolean).join(', ')],
        ['Pengaju', [d.pengaju.nama, d.pengaju.hubungan && `(${d.pengaju.hubungan})`].filter(Boolean).join(' ')], ['Instansi', d.pengaju.instansi], ['HP pengaju', d.pengaju.hp], [d.lanjut?.pleno?.nominal ? 'Nominal disetujui' : 'Usulan nominal', d.nominal ? `<b class="text-zamrud-hutan">${rupiah(d.lanjut?.pleno?.nominal || d.nominal)}</b>` : '', true]])}</section>
      ${m ? `<section class="kaca p-5"><h2 class="mb-2">Mustahiq</h2>${barisInfo([['Nama', m.nama], ['NIK', m.nik], ['HP', m.hp], ['Alamat', [m.alamat, m.kelurahan, m.kecamatan].filter(Boolean).join(', ')], ['Rujukan', [d.asalRujukan, d.namaFaskes].filter(Boolean).join(', ')]])}</section>` : ''}
      <section class="kaca p-5"><div class="mb-3 flex items-center justify-between gap-3"><h2>Berkas (${d.berkas.length})</h2>${d.boleh.unggah && !d.boleh.ubah ? `<label class="tombol garis cursor-pointer focus-within:outline focus-within:outline-[3px] focus-within:outline-offset-2 focus-within:outline-zamrud">${ikon('upload')}Tambah<input type="file" class="sr-only" id="susulan" accept="image/*,application/pdf" multiple></label>` : ''}</div>
        ${d.berkas.length ? `<ul class="grid gap-3 sm:grid-cols-2">${d.berkas.map(b => `<li><button type="button" data-aksi="bukaBerkas" data-id="${esc(b.id)}" class="flex min-h-[64px] w-full items-center gap-3 rounded-kontrol border border-garis bg-white/70 p-3 text-left transition hover:-translate-y-0.5 hover:shadow-lembut"><span class="grid h-10 w-10 shrink-0 place-items-center rounded-kontrol ${b.mime === 'application/pdf' ? 'bg-red-50 text-red-800' : 'bg-mint text-zamrud-tua'}">${ikon(b.mime === 'application/pdf' ? 'file-text' : 'image')}</span><span class="min-w-0 flex-1"><b class="block break-words font-semibold">${esc(b.nama.replace(/\.\w+$/, ''))}</b><span class="text-xs text-redup">${ukuran(b.ukuran)}</span></span><span class="text-[13px] font-semibold text-zamrud-hutan">Lihat</span></button></li>`).join('')}</ul>` : '<p class="text-redup">Belum ada berkas yang diunggah.</p>'}
        ${d.kelengkapan.filter(k => !d.berkas.some(b => b.jenis === k)).length ? `<p class="mt-3 text-[13px] text-redup">Sudah diterima dalam bentuk kertas, belum diunggah: ${d.kelengkapan.filter(k => !d.berkas.some(b => b.jenis === k)).map(k => esc(NAMA_BERKAS[k] || k)).join(', ')}.</p>` : ''}</section></div>
    <div class="space-y-5 ${d.boleh.disposisi ? 'max-lg:order-first' : ''}">${kartuRingkas(d.id)}
      ${d.boleh.disposisi ? `<form id="disposisi" class="kaca space-y-4 !border-2 !border-emas/70 p-5" novalidate><div><span class="pil pil-emas">Giliran Anda</span><h2 class="mt-2">Disposisi</h2></div>${kotakGalat}
        ${d.boleh.nominal ? `<div><label class="label" for="nominal">Usulan nominal</label><div class="relative"><span class="pointer-events-none absolute inset-y-0 left-3.5 grid place-items-center text-redup">Rp</span><input class="input pl-11 font-semibold tabular-nums" id="nominal" name="nominal" inputmode="numeric" autocomplete="off" data-rupiah placeholder="2.500.000"></div><p class="bantu">Nominal akhir diputuskan Ketua saat pleno.</p></div>` : ''}
        <div><label class="label" for="catatan">Catatan${d.boleh.tolak ? '' : ' <span class="font-normal text-redup">(opsional)</span>'}</label><textarea class="input min-h-[96px]" id="catatan" name="catatan" maxlength="500"></textarea>${d.boleh.tolak ? '<p class="bantu">Wajib diisi bila menolak. Alasannya hanya terlihat di sistem, tidak dikirim ke pemohon.</p>' : ''}</div>
        <div class="grid gap-2"><button class="tombol utama" type="submit" value="ya">${berikut ? 'Disposisikan ke ' + esc(namaPeran(berikut)) : d.bantuan ? 'Selesai, teruskan ke survei' : 'Selesaikan disposisi'}</button>${d.boleh.tolak ? '<button class="tombol merah" type="button" data-tolak>Tolak berkas</button>' : ''}</div></form>` : ''}
      ${d.lanjut && ((d.tahap === 'Survei' && (punyaIzin('survei.isi') || punyaIzin('survei.atur'))) || (d.lanjut.survei?.status === 'Selesai' && (punyaIzin('survei.lihat') || punyaIzin('pleno.lihat')))) ? `<a class="tombol ${d.tahap === 'Survei' ? 'utama' : 'garis'} w-full" href="#/survei/${esc(d.id)}">${ikon('clipboard-check')}${d.lanjut.survei?.status === 'Selesai' ? 'Lihat laporan survei' : punyaIzin('survei.isi') ? 'Buka form survei' : 'Atur survei'}</a>` : ''}${d.tahap === 'Pleno' && punyaIzin('pleno.lihat') ? `<a class="tombol utama w-full" href="#/pleno/${esc(d.id)}">${ikon('gavel')}Buka di pleno</a>` : ''}
      ${kartuPenyaluran(d)}<section class="kaca p-5"><h2 class="mb-4">Perjalanan berkas</h2>${langkahDisposisi(d)}</section>
      ${punyaIzin('pengajuan.input') && hpKabar && !d.lanjut?.salur ? `<a class="tombol w-full bg-white/80 text-zamrud-hutan border border-[#25D366] hover:bg-white" target="_blank" rel="noopener" href="https://wa.me/62${esc(hpKabar.slice(1))}?text=${encodeURIComponent(`Assalamu'alaikum ${d.pengaju.hp ? d.pengaju.nama : m.nama}, kami dari BAZNAS Kabupaten Berau ingin menyampaikan kabar tentang pengajuan nomor ${d.agenda}.`)}">${ikon('message-circle')}Hubungi pemohon lewat WhatsApp</a>` : ''}
    </div></div>`;
  muatFoto(el);
  const form = $('#disposisi', el);
  if (form) {
    if (ketik) Object.entries(ketik).forEach(([k, v]) => { if (form.elements[k]) form.elements[k].value = v; });
    if (fokus) form.elements[fokus]?.focus();
    const kirim = setuju => x => api('disposisi.proses', { id: d.id, setuju, catatan: x.catatan, nominal: x.nominal?.replace(/\D/g, '') }, { tulis: true }).then(r => { if (r.code === 'SUDAH_DIPROSES') { toast(r.message, 'info'); form.reset(); halamanDetail(el, d.id); } return r; });
    const selesai = r => { toast(r.message); SWR.tulis('detail:' + d.id, r.data); SWR.basi('berkas'); form.remove(); gambarDetail(el, r.data); scrollTo(0, 0); segarkanBoot(true); };
    pasangForm(form, 'Mengirim...', kirim(true), selesai);
    $('[data-tolak]', form)?.addEventListener('click', async e => {
      const b = e.currentTarget, x = Object.fromEntries(new FormData(form)), g = $('[data-galat]', form);
      g.hidden = true;
      if (x.catatan.trim().length < 5) { g.textContent = 'Isi alasan penolakan di kolom catatan.'; g.hidden = false; form.elements.catatan.focus(); return; }
      if (!await tanya('Tolak ' + d.agenda + '?', 'Keputusan ini tidak bisa dibatalkan. Pemohon dikabari dengan bahasa halus, tanpa alasan.', 'Tolak berkas', true)) return;
      const r = await sibuk(b, 'Memproses...', () => kirim(false)(x));
      if (r?.success) selesai(r); else if (r && r.code !== 'SUDAH_DIPROSES') { g.textContent = r.message; g.hidden = false; }
    });
  }
  $('#susulan', el)?.addEventListener('change', e => unggahSusulan(d, [...e.target.files], el));
}
async function unggahSusulan(d, files, el) {
  let n = 0;
  for (const f of files) {
    toast(`Mengunggah ${f.name}...`, 'info');
    try {
      const siap = await siapkanFile(f), r = await unggah(d.id, { kunci: crypto.randomUUID(), jenis: 'TAMBAHAN', label: f.name.replace(/\.\w+$/, ''), ...siap });
      if (r.success) n++; else { toast(r.message, 'gagal'); break; }
    } catch (e) { toast(e.message, 'gagal'); }
  }
  if (n) { toast(n + ' berkas ditambahkan.'); halamanDetail(el, d.id); }
}

// ============================================================
// FILE: siapkan, unggah, lihat
// ============================================================
const ukuran = b => b >= 1048576 ? (b / 1048576).toFixed(1).replace('.', ',') + ' MB' : Math.max(1, Math.round(b / 1024)) + ' KB';
/** Foto dikecilkan di HP dulu (sisi terpanjang 1800 piksel): tetap jelas dibaca, jauh lebih cepat terkirim. */
async function siapkanFile(f, sisi = 1800, mutu = 0.82) {
  if (f.type === 'application/pdf' || /\.pdf$/i.test(f.name)) {
    if (f.size > 10 * 1048576) throw new Error(`${f.name} lebih dari 10 MB. Kecilkan dulu file PDF-nya.`);
    return { blob: f, pdf: true };
  }
  let g;
  try { g = await createImageBitmap(f, { imageOrientation: 'from-image' }); } catch { throw new Error(`${f.name} tidak bisa dibaca. Pakai foto JPG atau PNG, atau PDF.`); }
  const k = Math.min(1, sisi / Math.max(g.width, g.height)), c = document.createElement('canvas');
  c.width = Math.round(g.width * k); c.height = Math.round(g.height * k);
  const x = c.getContext('2d');
  x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(g, 0, 0, c.width, c.height); g.close();
  return { blob: await new Promise(r => c.toBlob(r, 'image/jpeg', mutu)), pdf: false };
}
const keBase64 = blob => new Promise((ya, gagal) => { const r = new FileReader(); r.onload = () => ya(r.result.slice(r.result.indexOf(',') + 1)); r.onerror = () => gagal(new Error('File tidak bisa dibaca.')); r.readAsDataURL(blob); });
const unggah = async (pengajuanId, b) => api('berkas.unggah', { kunci: b.kunci, pengajuanId, jenis: b.jenis, label: b.label || '', isi: await keBase64(b.blob) }, { tulis: true });

const berkasTerbuka = new Map();   // hanya di memori, hilang saat aplikasi ditutup
const sedangDiambil = new Map();
/** Mengambil isi berkas sekali saja, walau diminta beberapa bagian layar bersamaan. */
function ambilBerkas(id, aksi = 'berkas.buka') {
  if (berkasTerbuka.has(id)) return Promise.resolve(berkasTerbuka.get(id));
  if (!sedangDiambil.has(id)) sedangDiambil.set(id, (async () => {
    const r = await api(aksi, { id });
    if (!r.success) throw new Error(r.message);
    const biner = Uint8Array.from(atob(r.data.isi), c => c.charCodeAt(0));
    berkasTerbuka.set(id, { ...r.data, isi: null, url: URL.createObjectURL(new Blob([biner], { type: r.data.mime })) });
    return berkasTerbuka.get(id);
  })().finally(() => sedangDiambil.delete(id)));
  return sedangDiambil.get(id);
}
async function bukaBerkas(tombol, id, aksi) {
  const d = bukaDialog('Lihat berkas', '<div data-isi><div class="kerangka h-64"></div><p class="mt-3 text-center text-[13px] text-redup">Mengambil berkas dari Drive...</p></div>', 'lebar');
  let b;
  try { b = await ambilBerkas(id, aksi); } catch (e) { if (d.isConnected) $('[data-isi]', d).innerHTML = kosong('wifi-off', 'Berkas belum bisa dibuka', e.message); return; }
  if (!d.isConnected) return;
  $('[data-isi]', d).innerHTML = `<p class="mb-3 break-words font-semibold">${esc(b.nama)}</p>${b.mime === 'application/pdf' ? `<iframe class="hidden h-[65dvh] w-full rounded-kontrol border border-garis bg-white md:block" src="${b.url}" title="${esc(b.nama)}"></iframe><p class="text-redup md:hidden">PDF dibuka dengan aplikasi PDF di HP Anda.</p>` : `<img class="mx-auto max-h-[68dvh] rounded-kontrol" src="${b.url}" alt="${esc(b.nama)}">`}
    <a class="tombol garis mt-4 w-full" href="${b.url}" download="${esc(b.nama)}">${ikon('download')}${b.mime === 'application/pdf' ? 'Unduh PDF' : 'Unduh'}</a>`;
}

// ============================================================
// INPUT PENGAJUAN
// ============================================================
let F = null;      // formulir yang sedang diisi
const slotBerkas = (jenis, label) => `<div class="rounded-kontrol border border-garis bg-white/60 p-3" data-slot="${jenis}"><div class="flex items-center gap-3">
  ${jenis === 'RUJUKAN' ? `<b class="flex-1 font-semibold">${label}</b>` : `<label class="flex min-h-[44px] flex-1 cursor-pointer items-center gap-3 font-semibold"><input type="checkbox" class="h-5 w-5 shrink-0 accent-emerald-700" name="kelengkapan" value="${jenis}">${label}</label>`}
  <label class="tombol garis cursor-pointer px-3 focus-within:outline focus-within:outline-[3px] focus-within:outline-offset-2 focus-within:outline-zamrud">${ikon('upload')}<span>Unggah</span><input type="file" class="sr-only" data-unggah="${jenis}" accept="image/*,application/pdf" multiple aria-label="Unggah ${label}"></label></div><ul class="space-y-2 empty:hidden mt-2" data-isi-slot="${jenis}"></ul></div>`;
const bagian = (no, judul, isi, urut = '', atr = '') => `<section class="kaca min-w-0 p-5 ${urut}" ${atr}><h2 class="mb-4 flex items-center gap-3"><span class="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-zamrud-tua text-sm font-bold text-white">${no}</span>${judul}</h2><div class="space-y-4">${isi}</div></section>`;
const kolom = (nama, label, o = {}) => `<div class="${o.kelas || ''}"><label class="label" for="${nama}">${label}${o.wajib ? ' <span class="text-red-700" aria-hidden="true">*</span>' : ''}</label><input class="input" id="${nama}" name="${nama}" autocomplete="off" ${o.wajib ? 'required' : ''} ${o.atr || ''}>${o.bantu ? `<p class="bantu">${o.bantu}</p>` : ''}</div>`;
const pilihan = (nama, label, isi, wajib) => `<div><label class="label" for="${nama}">${label}${wajib ? ' <span class="text-red-700" aria-hidden="true">*</span>' : ''}</label><select class="input" id="${nama}" name="${nama}">${isi}</select></div>`;
const opsi = a => a.map(x => `<option>${esc(x)}</option>`).join('');

function halamanInput(el, id) {
  F = { id: id || '', berkas: [], antre: [], mustahiqId: '', agenda: '' };
  el.innerHTML = `<div class="mb-5"><h1>${id ? 'Lanjutkan pengajuan' : 'Pengajuan baru'}</h1><p class="mt-1 text-redup" id="agenda">Nomor agenda dibuat otomatis saat disimpan.</p></div>
    <form id="input" class="space-y-5" novalidate>
      <section class="kaca p-5" data-bantuan><label class="label" for="cariMustahiq">Cek dulu, pernah dibantu?</label><div class="relative"><span class="pointer-events-none absolute inset-y-0 left-3.5 grid place-items-center text-redup">${ikon('search')}</span><input class="input pl-11" id="cariMustahiq" type="search" autocomplete="off" placeholder="NIK, nama, nomor HP, atau alamat"></div><div id="hasilCari" class="mt-3 empty:hidden" aria-live="polite"></div></section>
      <div class="grid grid-cols-1 items-start gap-5 lg:grid-cols-2"><div class="contents lg:block lg:space-y-5">
        ${bagian(1, 'Data pengaju', `${kolom('pengajuNama', 'Nama pengaju', { wajib: true, atr: 'maxlength="80"' })}<div class="grid gap-4 sm:grid-cols-2">${kolom('pengajuHp', 'Nomor HP/WhatsApp', { atr: 'type="tel" inputmode="tel" maxlength="20" placeholder="081234567890"' })}${pilihan('hubungan', 'Hubungan', '<option value="">Pilih</option>' + opsi(HUBUNGAN))}</div>${kolom('instansi', 'Instansi <span class="font-normal text-redup">(bila ada)</span>', { atr: 'maxlength="100"' })}`)}
        ${bagian(3, 'Detail pengajuan', `<div class="grid gap-4 sm:grid-cols-2">${pilihan('jenis', 'Jenis surat', opsi(Object.keys(JENIS_SURAT)), true)}${pilihan('sifat', 'Sifat', opsi(['Biasa', 'Terbatas', 'Rahasia', 'Sangat Rahasia']), true)}</div><div data-bantuan>${pilihan('programId', 'Program bantuan', '<option value="">Memuat...</option>', true)}</div>
          <div><label class="label" for="perihal">Perihal <span class="text-red-700" aria-hidden="true">*</span></label><textarea class="input min-h-[80px]" id="perihal" name="perihal" maxlength="500" required></textarea></div>
          <div class="grid gap-4 sm:grid-cols-3">${kolom('tanggal', 'Diterima', { wajib: true, atr: `type="date" max="${hariIni()}" value="${hariIni()}"` })}${kolom('noSurat', 'No. surat', { atr: 'maxlength="60"' })}${kolom('tanggalSurat', 'Tanggal surat', { atr: 'type="date"' })}</div>`, 'order-3')}
        </div><div class="contents lg:block lg:space-y-5">
        ${bagian(2, 'Data mustahiq', `<button type="button" class="tombol garis w-full" data-aksi="samakanPengaju">Mustahiq sama dengan pengaju</button><div id="terpakai" class="empty:hidden"></div>${kolom('nik', 'NIK', { wajib: true, atr: 'inputmode="numeric" maxlength="19"', bantu: '16 angka sesuai KTP.' })}${kolom('nama', 'Nama mustahiq', { wajib: true, atr: 'maxlength="80"' })}${kolom('hp', 'Nomor HP', { atr: 'type="tel" inputmode="tel" maxlength="20"' })}${kolom('alamat', 'Alamat', { wajib: true, atr: 'maxlength="200"' })}<div class="grid gap-4 sm:grid-cols-2">${kolom('kelurahan', 'Kampung/kelurahan', { atr: 'maxlength="60"' })}${kolom('kecamatan', 'Kecamatan', { atr: 'maxlength="60"' })}</div>`, 'order-2', 'data-bantuan')}
        ${bagian(4, 'Kelengkapan berkas', `<div id="rujukan" class="space-y-3 rounded-kontrol border-2 border-emas bg-krem/50 p-4" hidden><p class="flex flex-wrap items-center gap-2 font-semibold">Rujukan kesehatan <span class="pil pil-merah">Wajib untuk program ini</span></p><div class="grid gap-3 sm:grid-cols-2">${pilihan('asalRujukan', 'Asal rujukan', '<option value="">Pilih</option>' + opsi(['RSUD', 'Puskesmas', 'Klinik', 'RSB Baznas Berau']), true)}${kolom('namaFaskes', 'Nama tempat', { atr: 'maxlength="100"' })}</div>${slotBerkas('RUJUKAN', 'Surat rujukan')}</div>
          <p class="text-[13px] text-redup">Centang yang sudah diterima. Foto atau PDF bisa langsung diunggah.</p>${Object.entries(NAMA_BERKAS).map(x => slotBerkas(...x)).join('')}
          <div data-slot="TAMBAHAN"><p class="font-semibold">Berkas tambahan <span class="font-normal text-redup">(opsional)</span></p><p class="mb-2 text-[13px] text-redup">Contoh: foto usaha untuk Modal Usaha. Bisa pilih beberapa sekaligus, maksimal 10.</p>
            <label class="flex min-h-[88px] cursor-pointer flex-col items-center justify-center gap-1 rounded-kontrol border-2 border-dashed border-zamrud/50 bg-white/50 p-4 text-center font-semibold text-zamrud-hutan transition hover:bg-mint focus-within:outline focus-within:outline-[3px] focus-within:outline-zamrud" id="jatuhkan">${ikon('images', 'h-6 w-6')}Pilih foto atau PDF<input type="file" class="sr-only" data-unggah="TAMBAHAN" accept="image/*,application/pdf" multiple></label><ul class="mt-2 grid gap-2 empty:hidden" data-isi-slot="TAMBAHAN"></ul></div>`, 'order-4')}
      </div></div>
      <div class="sticky bottom-[calc(88px+env(safe-area-inset-bottom))] z-10 rounded-kartu border border-white/70 bg-white/90 p-3 shadow-angkat backdrop-blur-lg md:bottom-4 md:p-4">${kotakGalat}<div id="kemajuan" class="mb-3" hidden><p class="mb-1 text-[13px] font-medium" data-teks></p><progress class="h-2 w-full accent-emerald-700" max="100" value="0"></progress></div>
        <div class="flex gap-2 md:justify-end"><button type="button" class="tombol polos hidden md:inline-flex" data-aksi="hapusDraf" id="hapusDraf">Hapus draf</button><button type="button" class="tombol garis flex-1 whitespace-nowrap px-3 md:flex-none" id="simpanDraf">Simpan draf</button><button type="submit" class="tombol utama flex-[1.6] md:flex-none" id="kirim">Kirim ke Ketua</button></div></div>
    </form>`;
  const form = $('#input', el);
  F.form = form;
  let program = [];
  F.aturTampilan = () => {
    const bantuan = JENIS_SURAT[form.elements.jenis.value], p = program.find(x => x.id === form.elements.programId.value);
    form.querySelectorAll('[data-bantuan]').forEach(x => { x.hidden = !bantuan; });
    $('#rujukan', form).hidden = !(bantuan && p?.wajibRujukan);
    $('#hapusDraf', form).hidden = !F.id || F.terkirim;
    $('#simpanDraf', form).hidden = !!F.terkirim;
    $('#kirim', form).textContent = F.terkirim ? 'Simpan perubahan' : 'Kirim ke Ketua';
  };
  const isiForm = v => { Object.entries(v).forEach(([k, x]) => { const e = form.elements[k]; if (!e) return; if (k === 'kelengkapan') form.querySelectorAll('[name=kelengkapan]').forEach(c => { c.checked = x.includes(c.value); }); else e.value = x ?? ''; }); };
  const siap = v => {
    if (v) isiForm(v);
    muatProgram(p => {
      if (!form.isConnected) return;
      program = p;
      const s = form.elements.programId, pilih = s.dataset.nilai || s.value || v?.programId || '';
      s.innerHTML = '<option value="">Pilih program</option>' + p.filter(x => x.aktif || x.id === pilih).map(x => `<option value="${esc(x.id)}">${esc(x.nama)}</option>`).join('');
      s.value = pilih; F.aturTampilan();
    });
    F.aturTampilan(); gambarSlot();
  };
  if (id) {
    form.inert = true;
    api('pengajuan.detail', { id }).then(r => {
      if (!form.isConnected) return;
      if (!r.success || !r.data.boleh.ubah) { el.innerHTML = `<section class="kaca">${r.success ? kosong('lock', 'Sudah diproses pimpinan', 'Pengajuan ini tidak bisa diubah lagi.', `<a class="tombol garis" href="#/berkas/${esc(id)}">Lihat berkas</a>`) : gagalMuat(r.message)}</section>`; return; }
      terimaServer(r.data);
      const d = r.data, m = d.mustahiq || {};
      siap({ pengajuNama: d.pengaju.nama, pengajuHp: d.pengaju.hp, hubungan: d.pengaju.hubungan, instansi: d.pengaju.instansi, nik: m.nik, nama: m.nama, hp: m.hp, alamat: m.alamat, kelurahan: m.kelurahan, kecamatan: m.kecamatan, jenis: d.jenis, sifat: d.sifat, programId: d.program?.id,
        perihal: d.perihal, tanggal: d.tanggal, noSurat: d.noSurat, tanggalSurat: d.tanggalSurat, asalRujukan: d.asalRujukan, namaFaskes: d.namaFaskes, kelengkapan: d.kelengkapan });
      form.inert = false;
    });
  } else {
    const ketikan = Simpan.ambil('ketikan');
    if (ketikan) { F.mustahiqId = ketikan.mustahiqId || ''; toast('Isian terakhir dikembalikan.', 'info'); }
    siap(ketikan);
  }
  // Ketikan disimpan di perangkat ini, jadi tidak hilang bila halaman tertutup.
  let tunda;
  form.addEventListener('input', e => {
    if (e.target.name === 'nik') { F.mustahiqId = ''; $('#terpakai', form).innerHTML = ''; if (e.target.value.replace(/\D/g, '').length === 16) cariMustahiq(e.target.value, true); }
    if (e.target.name === 'nama' && !F.mustahiqId) { clearTimeout(F.tundaNama); F.tundaNama = setTimeout(() => e.target.value.trim().length > 4 && cariMustahiq(e.target.value, true), 700); }
    if (e.target.id === 'cariMustahiq') { clearTimeout(F.tundaCari); F.tundaCari = setTimeout(() => cariMustahiq(e.target.value), 350); return; }
    F.aturTampilan();
    if (!F.id) { clearTimeout(tunda); tunda = setTimeout(() => F?.form === form && !F.id && Simpan.taruh('ketikan', { ...bacaForm(form), mustahiqId: F.mustahiqId }), 400); }
  });
  form.addEventListener('change', e => { if (e.target.dataset.unggah) { tambahFile(e.target.dataset.unggah, [...e.target.files]); e.target.value = ''; } });
  const jatuh = $('#jatuhkan', form);
  jatuh.addEventListener('dragover', e => e.preventDefault());
  jatuh.addEventListener('drop', e => { e.preventDefault(); tambahFile('TAMBAHAN', [...e.dataTransfer.files]); });
  form.addEventListener('submit', e => { e.preventDefault(); simpanPengajuan($('#kirim', form), true); });
  $('#simpanDraf', form).addEventListener('click', e => simpanPengajuan(e.currentTarget, false));
}
const bacaForm = form => { const v = Object.fromEntries(new FormData(form)); v.kelengkapan = [...form.querySelectorAll('[name=kelengkapan]:checked')].map(c => c.value); return v; };
function terimaServer(d) {
  F.id = d.id; F.berkas = d.berkas; F.mustahiqId = d.mustahiq?.id || ''; F.terkirim = d.tahap !== 'Draf';
  $('#agenda').innerHTML = `<span class="pil pil-hijau">${esc(d.agenda)}</span>`;
}

async function cariMustahiq(q, otomatis) {
  const wadah = $('#hasilCari');
  if (!wadah) return;
  if (q.trim().length < 3) { wadah.innerHTML = ''; return; }
  const nomor = F.nomorCari = (F.nomorCari || 0) + 1;
  if (!otomatis) wadah.innerHTML = '<div class="kerangka h-16"></div>';
  const r = await api('mustahiq.cari', { q });
  if (!F || nomor !== F.nomorCari || !wadah.isConnected) return;
  const hasil = (r.data || []).filter(m => m.id !== F.mustahiqId && (!otomatis || m.skor >= 0.75));
  F.hasil = hasil;
  if (!r.success) { wadah.innerHTML = `<p class="galat">${esc(r.message)}</p>`; return; }
  wadah.innerHTML = hasil.length ? `<ul class="space-y-2">${hasil.map((m, i) => `<li class="flex flex-col gap-3 rounded-kontrol border border-emas/60 bg-white/80 p-3 sm:flex-row sm:items-center"><div class="min-w-0 flex-1"><p class="flex flex-wrap items-center gap-2"><b class="font-semibold">${esc(m.nama)}</b><span class="pil pil-emas">${esc(m.sebab)}</span></p><p class="text-[13px] text-redup">NIK ${esc(m.nik)}${m.hp ? ', HP ' + esc(m.hp) : ''}</p><p class="text-[13px] text-redup">${esc([m.alamat, m.kelurahan, m.kecamatan].filter(Boolean).join(', '))}</p>${m.jumlah ? `<p class="mt-1 text-[13px] font-medium">${m.jumlah} pengajuan. Terakhir ${esc(m.terakhir.agenda)}, ${tanggal(m.terakhir.tanggal)}, status ${esc(m.terakhir.tahap.toLowerCase())}.</p>` : ''}</div><button type="button" class="tombol garis" data-aksi="pakaiMustahiq" data-i="${i}">Pakai data ini</button></li>`).join('')}</ul>`
    : otomatis ? '' : '<p class="text-[13px] text-redup">Belum pernah tercatat. Lanjutkan isi data baru.</p>';
  if (hasil.length && otomatis) toast(hasil[0].sebab + ' dengan ' + hasil[0].nama + '. Cek di bagian atas formulir.', 'info');
}
function pakaiMustahiq(m) {
  const e = F.form.elements;
  F.mustahiqId = m.id;
  for (const k of ['nik', 'nama', 'hp', 'alamat', 'kelurahan', 'kecamatan']) e[k].value = m[k] || '';
  $('#terpakai', F.form).innerHTML = `<p class="rounded-kontrol bg-mint p-3 text-[13px] text-zamrud-hutan">Memakai data ${esc(m.nama)} yang sudah tercatat. Perubahan di sini ikut memperbarui datanya.</p>`;
  $('#hasilCari', F.form).innerHTML = '';
  if (!F.id) Simpan.taruh('ketikan', { ...bacaForm(F.form), mustahiqId: m.id });
}

async function tambahFile(jenis, files) {
  const maks = jenis === 'TAMBAHAN' ? 10 : 5, f = F;
  for (const x of files) {
    if (f.berkas.concat(f.antre).filter(b => b.jenis === jenis).length >= maks) { toast(`Maksimal ${maks} file di bagian ini.`, 'gagal'); break; }
    try {
      const s = await siapkanFile(x);
      f.antre.push({ kunci: crypto.randomUUID(), jenis, label: '', nama: x.name, pratinjau: s.pdf ? '' : URL.createObjectURL(s.blob), ...s });
      const c = f.form.querySelector(`[name=kelengkapan][value=${jenis}]`); if (c) c.checked = true;
    } catch (e) { toast(e.message, 'gagal'); }
  }
  if (F === f) gambarSlot();
}
function gambarSlot() {
  F.form.querySelectorAll('[data-isi-slot]').forEach(ul => {
    const j = ul.dataset.isiSlot, tambahan = j === 'TAMBAHAN';
    ul.innerHTML = F.berkas.filter(b => b.jenis === j).map(b => `<li class="flex items-center gap-3 rounded-kontrol bg-mint px-3 py-1.5"><span class="text-zamrud-tua">${ikon('circle-check')}</span><span class="min-w-0 flex-1 break-words text-[13px] font-medium">${esc(b.nama)}</span><button type="button" class="tombol polos w-11 px-0" data-aksi="hapusBerkas" data-id="${esc(b.id)}" aria-label="Hapus ${esc(b.nama)}">${ikon('trash-2')}</button></li>`).join('')
      + F.antre.filter(b => b.jenis === j).map(b => `<li class="flex items-center gap-3 rounded-kontrol border border-garis bg-white px-2 py-2">${b.pratinjau ? `<img src="${b.pratinjau}" alt="" class="h-12 w-12 rounded-lg object-cover">` : `<span class="grid h-12 w-12 place-items-center rounded-lg bg-red-50 text-red-800">${ikon('file-text')}</span>`}<div class="min-w-0 flex-1">${tambahan ? `<input class="input !min-h-[40px]" data-label="${b.kunci}" maxlength="60" placeholder="Keterangan, misalnya Foto usaha" aria-label="Keterangan ${esc(b.nama)}" value="${esc(b.label)}">` : `<p class="truncate text-[13px] font-medium">${esc(b.nama)}</p>`}<p class="mt-0.5 truncate text-xs text-redup">${tambahan ? esc(b.nama) + ', ' : ''}${ukuran(b.blob.size)}</p></div><button type="button" class="tombol polos w-11 px-0" data-aksi="buangFile" data-kunci="${b.kunci}" aria-label="Buang ${esc(b.nama)}">${ikon('x')}</button></li>`).join('');
  });
}
document.addEventListener('input', e => { const k = e.target.dataset?.label; if (k && F) { const b = F.antre.find(x => x.kunci === k); if (b) b.label = e.target.value; } });
document.addEventListener('input', e => { if (e.target.matches?.('[data-rupiah]')) { const n = e.target.value.replace(/\D/g, '').slice(0, 11); e.target.value = n ? new Intl.NumberFormat('id-ID').format(n) : ''; } });
addEventListener('beforeunload', e => { if (F?.form.isConnected && F.antre.length) e.preventDefault(); });

/** Simpan data, unggah file satu per satu, lalu kirim. Bila terputus di tengah, menekan tombol lagi melanjutkan dari yang belum. */
async function simpanPengajuan(tombol, kirim) {
  const f = F, form = f.form, galat = $('[data-galat]', form), maju = $('#kemajuan', form), v = bacaForm(form), bantuan = JENIS_SURAT[v.jenis];
  const salah = (pesan, fokus) => { galat.textContent = pesan; galat.hidden = false; if (fokus) form.elements[fokus]?.focus(); };
  galat.hidden = true;
  const perluRujukan = !$('#rujukan', form).hidden;
  for (const [k, pesan] of [['pengajuNama', 'Isi nama pengaju.'], ...(bantuan ? [['nik', 'Isi NIK mustahiq.'], ['nama', 'Isi nama mustahiq.'], ['alamat', 'Isi alamat mustahiq.'], ['programId', 'Pilih program bantuan.']] : []), ['perihal', 'Isi perihal pengajuan.'], ...(kirim && perluRujukan ? [['asalRujukan', 'Pilih asal rujukan kesehatan.']] : [])]) if (!v[k]?.trim()) return salah(pesan, k);
  if (kirim && perluRujukan && !f.berkas.concat(f.antre).some(b => b.jenis === 'RUJUKAN')) return salah('Unggah surat rujukan kesehatan dulu.');
  const lain = [...form.querySelectorAll('#simpanDraf,#kirim')].filter(b => b !== tombol);
  lain.forEach(b => { b.disabled = true; });
  await sibuk(tombol, kirim ? 'Mengirim...' : 'Menyimpan...', async () => {
    let r = await api('pengajuan.simpan', { id: f.id, tanggal: v.tanggal, jenis: v.jenis, sifat: v.sifat, perihal: v.perihal, programId: v.programId, noSurat: v.noSurat, tanggalSurat: v.tanggalSurat, asalRujukan: v.asalRujukan, namaFaskes: v.namaFaskes, kelengkapan: v.kelengkapan, mustahiqId: f.mustahiqId,
      pengaju: { nama: v.pengajuNama, hp: v.pengajuHp, hubungan: v.hubungan, instansi: v.instansi }, mustahiq: bantuan ? { nik: v.nik, nama: v.nama, hp: v.hp, alamat: v.alamat, kelurahan: v.kelurahan, kecamatan: v.kecamatan } : null }, { tulis: true });
    if (!r.success && r.code === 'NIK_ADA') cariMustahiq(v.nik, true);
    if (!r.success) return salah(r.message);
    const sudahTerkirim = r.data.tahap !== 'Draf';
    if (F === f) { terimaServer(r.data); history.replaceState(null, '', '#/input/' + f.id); }
    Simpan.hapus('ketikan'); SWR.basi('berkas');
    const total = f.antre.length;
    maju.hidden = !total;
    while (f.antre.length) {
      const b = f.antre[0], ke = total - f.antre.length + 1;
      $('[data-teks]', maju).textContent = `Mengunggah berkas ${ke} dari ${total}`;
      $('progress', maju).value = Math.round((ke - 0.5) / total * 100);
      r = await unggah(f.id, b);
      if (!r.success) { maju.hidden = true; if (F === f) gambarSlot(); return salah(`${b.nama}: ${r.message} Data sudah aman sebagai draf, tekan lagi untuk melanjutkan.`); }
      f.antre.shift(); f.berkas.push(r.data);
      if (b.pratinjau) URL.revokeObjectURL(b.pratinjau);
    }
    maju.hidden = true;
    if (kirim && !sudahTerkirim) { r = await api('pengajuan.kirim', { id: f.id }, { tulis: true }); if (!r.success && r.code !== 'SUDAH_DIPROSES') { gambarSlot(); return salah(r.message); } toast(r.success ? r.message : 'Pengajuan sudah terkirim.'); }
    else toast(sudahTerkirim ? 'Perubahan disimpan.' : 'Draf disimpan.');
    SWR.basi('berkas'); segarkanBoot(true);
    if (F !== f || !form.isConnected) return;
    if (kirim || sudahTerkirim) { F = null; location.hash = '#/berkas/' + f.id; } else { F.aturTampilan(); gambarSlot(); }
  });
  lain.forEach(b => { b.disabled = false; });
}

// ============================================================
// AKSI TOMBOL
// ============================================================
const AKSI_BERKAS = {
  tabBerkas(b) { SARING.tab = b.dataset.tab; SARING.hal = 1; gambar(); },
  halBerkas(b) { SARING.hal = Number(b.dataset.hal); gambarBerkas($('#daftar'), SWR.baca('berkas')); scrollTo(0, 0); },
  async cariArsip(b) { const q = SARING.q, r = await sibuk(b, 'Mencari...', () => api('pengajuan.daftarBerkas', { q })); if (!r) return; if (!r.success) return toast(r.message, 'gagal'); if (SARING.q === q && $('#daftar')) { SARING.arsip = r.data.baris; gambarBerkas($('#daftar'), SWR.baca('berkas')); } },
  bukaBerkas: b => bukaBerkas(b, b.dataset.id),
  pakaiMustahiq: b => pakaiMustahiq(F.hasil[Number(b.dataset.i)]),
  samakanPengaju() { const e = F.form.elements; e.nama.value = e.pengajuNama.value; e.hp.value = e.pengajuHp.value; e.hubungan.value = HUBUNGAN[0]; e.nama.dispatchEvent(new Event('input', { bubbles: true })); (e.nik.value ? e.alamat : e.nik).focus(); },
  buangFile(b) { F.antre = F.antre.filter(x => x.kunci !== b.dataset.kunci); gambarSlot(); },
  async hapusBerkas(b) {
    if (!await tanya('Hapus berkas ini?', 'File dipindahkan ke Sampah di Google Drive.', 'Hapus', true)) return;
    const r = await api('berkas.hapus', { id: b.dataset.id }, { tulis: true });
    if (!r.success) return toast(r.message, 'gagal');
    if (F) { F.berkas = F.berkas.filter(x => x.id !== b.dataset.id); gambarSlot(); }
  },
  async hapusDraf() {
    if (!await tanya('Hapus draf ini?', 'Draf hilang dari daftar dan nomor agendanya tidak dipakai lagi.', 'Hapus draf', true)) return;
    const r = await api('pengajuan.batal', { id: F.id }, { tulis: true });
    if (!r.success) return toast(r.message, 'gagal');
    F = null; SWR.basi('berkas'); toast(r.message); location.hash = '#/berkas';
  }
};
