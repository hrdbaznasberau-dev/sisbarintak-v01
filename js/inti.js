/* SISBARINTAK - inti.js: komunikasi server, cache perangkat, dan komponen dasar. */
'use strict';

// ---------- Teks & waktu ----------
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ikon = (nama, kelas = 'h-5 w-5') => `<svg class="${kelas} shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${window.IKON[nama] || ''}</svg>`;
const WITA = { timeZone: 'Asia/Makassar' };
const fmtHari = new Intl.DateTimeFormat('id-ID', { ...WITA, weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
const fmtWaktu = new Intl.DateTimeFormat('id-ID', { ...WITA, day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
const waktu = iso => { const d = new Date(iso); return iso && !isNaN(d) ? fmtWaktu.format(d) + ' WITA' : '-'; };
const inisial = nama => esc(String(nama || '?').split(' ').slice(0, 2).map(k => k[0] || '').join('').toUpperCase());
const $ = (s, akar = document) => akar.querySelector(s);

// ---------- Penyimpanan perangkat ----------
// Naikkan angka versi bila bentuk data berubah: cache lama otomatis tidak terpakai.
const AWALAN = 'sb1:';
const Simpan = {
  ambil(k) { try { return JSON.parse(localStorage.getItem(AWALAN + k)); } catch { return null; } },
  taruh(k, v) {
    const isi = JSON.stringify(v);
    try { localStorage.setItem(AWALAN + k, isi); } catch {
      // Penuh: foto profil mengalah lebih dulu, supaya isian survei dan sesi tetap tersimpan. Foto bisa diambil lagi dari server.
      if (k.startsWith('foto:') || !this.kunciFoto().length) return;
      this.kunciFoto().forEach(id => this.hapus('foto:' + id));
      try { localStorage.setItem(AWALAN + k, isi); } catch { /* tetap penuh atau diblokir: aplikasi tetap jalan tanpa cache */ }
    }
  },
  /** ID akun yang fotonya tersimpan di perangkat ini. */
  kunciFoto() { const p = AWALAN + 'foto:'; try { return Object.keys(localStorage).filter(k => k.startsWith(p)).map(k => k.slice(p.length)); } catch { return []; } },
  hapus(k) { try { localStorage.removeItem(AWALAN + k); } catch { /* diblokir */ } },
  // Isian survei yang belum terkirim ('kerja:') tidak ikut dihapus, supaya sesi yang habis di lapangan tidak menghilangkan pekerjaan.
  // Logo dan favicon juga tetap ada karena dipakai halaman masuk dan bukan data pribadi.
  bersihkan() { try { Object.keys(localStorage).filter(k => k.startsWith(AWALAN) && k !== AWALAN + 'idTerakhir' && k !== AWALAN + 'logo' && k !== AWALAN + 'favicon' && !k.startsWith(AWALAN + 'kerja:')).forEach(k => localStorage.removeItem(k)); } catch { /* diblokir */ } }
};

// ---------- Keadaan aplikasi ----------
const S = { token: Simpan.ambil('token') || '', boot: Simpan.ambil('boot'), bootPada: 0, logo: Simpan.ambil('logo'), favicon: Simpan.ambil('favicon') };
// Ikon tab dipasang dari perangkat sebelum bagian lain berjalan, jadi tidak menunggu server.
const FAVICON_BAWAAN = $('link[rel="icon"]').getAttribute('href');
const pasangFavicon = () => { const tag = $('link[rel="icon"]'), alamat = S.favicon?.gambar || FAVICON_BAWAAN; if (tag.getAttribute('href') !== alamat) tag.setAttribute('href', alamat); };
pasangFavicon();
const punyaIzin = i => !!S.boot && S.boot.izin.includes(i);
const namaPeran = kode => (S.boot?.peran.find(p => p.kode === kode) || {}).nama || kode;
function mulaiSesi(d) {
  Simpan.bersihkan();
  S.token = d.token;
  Simpan.taruh('token', d.token);
  Simpan.taruh('idTerakhir', d.boot.akun.id);
  terapkanBoot(d.boot);
}
function terapkanBoot(b) { S.boot = b; S.bootPada = Date.now(); Simpan.taruh('boot', b); segarkanLogo(b.app.logo || '', b.app.favicon || ''); segarkanFoto(); }
function akhiriSesi(pesan) {
  S.token = ''; S.boot = null;
  Simpan.bersihkan();
  [...FOTO_AMIL.keys()].forEach(lepasFoto);
  document.querySelectorAll('dialog').forEach(d => d.close());
  if (location.hash) history.replaceState(null, '', location.pathname + location.search);
  gambar();
  segarkanLogo();
  if (pesan) toast(pesan, 'info');
}

// ---------- API ----------
const Perf = { baris: [], tabel() { console.table(this.baris); } };   // ketik Perf.tabel() di console untuk melihat kecepatan
const jeda = ms => new Promise(r => setTimeout(r, ms));
const tungguOnline = ms => navigator.onLine !== false ? Promise.resolve() : Promise.race([jeda(ms), new Promise(r => addEventListener('online', r, { once: true }))]);

async function kirimSekali(isi, batas) {
  const ctrl = new AbortController(), timer = setTimeout(() => ctrl.abort(), batas), t0 = performance.now();
  try {
    // text/plain menghindari preflight CORS yang tidak didukung Apps Script.
    const r = await fetch(window.GAS_URL, { method: 'POST', redirect: 'follow', cache: 'no-store', credentials: 'omit', signal: ctrl.signal,
      headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(isi) });
    const teks = await r.text();
    let j;
    try { j = JSON.parse(teks); } catch { return { success: false, jaringan: true, message: 'Server belum siap menjawab. Coba lagi sebentar.' }; }
    const total = Math.round(performance.now() - t0);
    Perf.baris.push({ aksi: isi.action, total, server: j.ms, jaringan: total - j.ms });
    if (Perf.baris.length > 100) Perf.baris.shift();
    return j;
  } catch (e) {
    return { success: false, jaringan: true, message: e.name === 'AbortError' ? 'Server terlalu lama menjawab. Coba lagi.' : 'Koneksi terputus. Periksa internet Anda.' };
  } finally { clearTimeout(timer); }
}
/**
 * Aman diulang: aksi tulis membawa reqId yang sama, jadi server tidak memprosesnya dua kali.
 * lama: aksi yang menunggu layanan luar (AI, Fonnte). Ditunggu sampai 2 menit dan tidak diulang sendiri, supaya kuota tidak terpakai dua kali.
 */
async function api(action, data = {}, { tulis = false, lama = false } = {}) {
  if (!window.GAS_URL) return { success: false, code: 'BELUM_TERSAMBUNG', message: 'Backend belum tersambung. Isi GAS_URL di js/config.js.' };
  const token = S.token, isi = { action, token, data, reqId: tulis ? crypto.randomUUID() : undefined };
  let r, ulang = 0;
  for (; ulang < (lama ? 1 : 3); ulang++) {
    if (ulang) { await jeda(1000 * ulang); await tungguOnline(15000); }
    r = await kirimSekali(isi, lama ? 120000 : tulis ? 90000 : ulang ? 40000 : 25000);
    if (!r.jaringan && r.code !== 'BUSY') break;
  }
  if (r.code === 'AUTH' && token && token === S.token) {
    akhiriSesi(action === 'sandi.ganti' && ulang ? 'Sandi kemungkinan sudah berganti. Masuk dengan sandi baru.' : r.message);
  }
  if (r.code === 'WAJIB_GANTI' && S.boot && !S.boot.akun.wajibGanti) { S.boot.akun.wajibGanti = true; gambar(); }
  return r;
}

// ---------- Logo lembaga dan favicon ----------
let urutLogo = 0;
/** Mengambil gambar logo dan favicon dalam satu permintaan, hanya bila versinya berbeda. Tanpa versi (halaman masuk), server yang membandingkan. */
async function segarkanLogo(versi, favicon) {
  if (versi === '' && S.logo) pakaiLogo(null);
  if (favicon === '' && S.favicon) pakaiFavicon(null);
  const punya = { versi: S.logo?.versi || '', favicon: S.favicon?.versi || '' };
  if (versi === punya.versi && favicon === punya.favicon) return;
  const giliran = ++urutLogo, r = await api('logo.ambil', punya);
  if (!r.success || giliran !== urutLogo) return;
  if (!r.data.sama) pakaiLogo(r.data);
  if (r.data.favicon && !r.data.favicon.sama) pakaiFavicon(r.data.favicon);
}
/** Menyimpan favicon di perangkat dan langsung mengganti ikon tab. */
function pakaiFavicon(d) {
  urutLogo++;
  S.favicon = d?.versi ? { versi: d.versi, gambar: d.gambar } : null;
  if (S.favicon) Simpan.taruh('favicon', S.favicon); else Simpan.hapus('favicon');
  pasangFavicon();
}
/** Menyimpan logo di perangkat lalu mengganti yang sedang tampil. Isian yang sedang diketik tidak disentuh. */
function pakaiLogo(d) {
  urutLogo++;                                          // jawaban lama yang masih di jalan diabaikan
  S.logo = d?.versi ? { versi: d.versi, nama: d.nama, gambar: d.gambar } : null;
  if (S.logo) Simpan.taruh('logo', S.logo); else Simpan.hapus('logo');
  const masuk = $('[data-merek-masuk]');
  if (masuk) masuk.innerHTML = merekMasuk(); else if ($('#isi')) gambar(true);
  document.querySelectorAll('[data-kop]').forEach(k => { k.outerHTML = kopLaporan(); });
}

/**
 * Tampilkan data tersimpan seketika, lalu segarkan di latar. Digambar ulang hanya bila data berubah.
 * segar: selama umur cache di bawah ini, server tidak dipanggil.
 */
const SWR = {
  baca: k => (Simpan.ambil('d:' + k) || {}).v,
  tulis(k, v) { Simpan.taruh('d:' + k, { t: Date.now(), v }); },
  basi(...k) { k.forEach(x => { const c = Simpan.ambil('d:' + x); if (c) Simpan.taruh('d:' + x, { ...c, t: 0 }); }); }
};
async function swr(kunci, aksi, gambarkan, gagal, segar = 30000, data) {
  const c = Simpan.ambil('d:' + kunci), token = S.token;
  if (c) gambarkan(c.v);
  if (c && Date.now() - c.t < segar) return;
  const r = await api(aksi, data);
  if (token !== S.token) return;                       // sudah keluar atau ganti akun
  if (r.success) {
    const beda = !c || JSON.stringify(c.v) !== JSON.stringify(r.data);
    SWR.tulis(kunci, r.data);
    if (beda) gambarkan(r.data);
  } else if (!c || r.code === 'NOT_FOUND') gagal(r.message);
}

// ---------- Komponen ----------
function toast(pesan, jenis = 'sukses') {
  const gaya = { sukses: ['circle-check', 'border-emerald-300 text-emerald-900'], gagal: ['circle-alert', 'border-red-300 text-red-900'], info: ['info', 'border-sky-300 text-sky-900'] }[jenis];
  const el = document.createElement('div');
  el.className = 'toast pointer-events-auto flex max-w-sm items-center gap-2.5 rounded-kontrol border bg-white px-4 py-3 text-sm font-medium shadow-angkat ' + gaya[1];
  el.innerHTML = ikon(gaya[0]) + `<span>${esc(pesan)}</span>`;
  const wadah = $('#toast');
  // Dialog modal berada di lapisan paling atas browser; toast dipindah ke dalamnya supaya tetap terlihat.
  (document.querySelector('dialog[open]') || document.body).appendChild(wadah);
  wadah.appendChild(el);
  setTimeout(() => el.remove(), jenis === 'gagal' ? 6000 : 3500);
}
/** kelas: 'laci' (lembar bawah / panel samping), 'kecil', atau 'lebar' (di tengah). */
function bukaDialog(judul, isi, kelas = 'laci') {
  const d = document.createElement('dialog');
  d.className = kelas;
  d.setAttribute('aria-label', judul);
  d.innerHTML = `<div><div class="mb-4 flex items-start justify-between gap-3"><h2>${esc(judul)}</h2>
    <button type="button" class="tombol polos -mr-2 -mt-2 w-11 px-0" data-tutup aria-label="Tutup">${ikon('x')}</button></div>${isi}</div>`;
  d.addEventListener('click', e => { if (e.target.closest('[data-tutup]')) d.close(); });
  d.addEventListener('close', () => { document.body.appendChild($('#toast')); d.remove(); });
  document.body.appendChild(d);
  d.showModal();
  return d;
}
function tanya(judul, isi, tombol, bahaya) {
  return new Promise(jawab => {
    let ya = false;
    const d = bukaDialog(judul, `<p class="text-redup">${esc(isi)}</p>
      <div class="mt-6 flex justify-end gap-2"><button type="button" class="tombol garis" data-tutup>Batal</button>
      <button type="button" class="tombol ${bahaya ? 'merah-isi' : 'utama'}" data-ya>${esc(tombol)}</button></div>`, 'kecil');
    $('[data-ya]', d).addEventListener('click', () => { ya = true; d.close(); });
    d.addEventListener('close', () => jawab(ya));
  });
}
/** Mengunci tombol selama menunggu server, supaya tidak tertekan dua kali. */
async function sibuk(tombol, teks, kerja) {
  if (tombol.disabled) return;
  const asli = tombol.innerHTML;
  tombol.disabled = true;
  tombol.innerHTML = ikon('loader-circle', 'h-5 w-5 animate-spin') + esc(teks);
  try { return await kerja(); } finally { tombol.disabled = false; tombol.innerHTML = asli; }
}
/** Hubungkan form: tampilkan galat di dalam form, panggil selesai bila berhasil. */
function pasangForm(form, teks, kirim, selesai) {
  form.addEventListener('submit', e => {
    e.preventDefault();
    const galat = $('[data-galat]', form), tombol = $('[type=submit]', form);
    galat.hidden = true;
    sibuk(tombol, teks, async () => {
      const r = await kirim(Object.fromEntries(new FormData(form)));
      if (r.success) return selesai(r);
      if (!form.isConnected) return;
      galat.textContent = r.message;
      galat.hidden = false;
      galat.scrollIntoView({ block: 'nearest' });
    });
  });
}
const kotakGalat = '<p class="galat" data-galat role="alert" hidden></p>';
const kerangka = n => `<div class="space-y-3" aria-label="Memuat">${'<div class="kerangka h-20"></div>'.repeat(n)}</div>`;
const kosong = (ik, judul, isi, tombol = '') => `<div class="flex flex-col items-center px-4 py-10 text-center"><span class="mb-3 grid h-14 w-14 place-items-center rounded-full bg-mint text-zamrud-tua">${ikon(ik, 'h-7 w-7')}</span>
  <p class="font-judul text-base font-semibold">${esc(judul)}</p><p class="mt-1 max-w-sm text-redup">${esc(isi)}</p>${tombol && '<div class="mt-4">' + tombol + '</div>'}</div>`;
const gagalMuat = pesan => kosong('wifi-off', 'Data belum bisa dimuat', pesan, `<button type="button" class="tombol garis" data-aksi="muatUlang">${ikon('refresh-cw')}Coba lagi</button>`);
function kolomSandi(nama, label, auto, bantu = '') {
  return `<div><label class="label" for="${nama}">${label}</label><div class="relative">
    <input class="input pr-12" id="${nama}" name="${nama}" type="password" autocomplete="${auto}" required maxlength="100" ${bantu && `aria-describedby="${nama}-b"`}>
    <button type="button" class="absolute inset-y-0 right-0 grid w-12 place-items-center text-redup hover:text-tinta" data-aksi="lihatSandi" aria-label="Tampilkan sandi" aria-pressed="false">${ikon('eye')}</button></div>
    ${bantu && `<p class="bantu" id="${nama}-b">${bantu}</p>`}</div>`;
}
