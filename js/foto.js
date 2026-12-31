/* SISBARINTAK - foto.js: avatar amil, foto di perangkat, dan ganti foto profil. */
'use strict';

const FOTO_MAKS = 30000, FOTO_SISI = 160;               // sama dengan backend/Foto.gs
const FOTO_SEKALI = 60;                                // akun per permintaan
const FOTO_ZUM = 4;                                    // perbesaran paling jauh
const FOTO_AMIL = new Map();                           // idAkun -> { v, url }, dipakai bersama semua avatar

// ============================================================
// AVATAR
// ============================================================
/** Foto amil, atau inisialnya bila belum ada. kelas mengatur ukuran, warna, dan huruf. Mustahiq tidak memakai ini. */
const avatar = (id, nama, kelas) => `<span class="grid shrink-0 place-items-center overflow-hidden rounded-full ${kelas}" data-avatar="${esc(id)}" data-nama="${esc(nama)}" data-versi="${esc(fotoAkun(id)?.v)}">${isiAvatar(id, nama)}</span>`;
function isiAvatar(id, nama) {
  const f = fotoAkun(id);
  return f?.url ? `<img class="h-full w-full object-cover" src="${esc(f.url)}" alt="">` : inisial(nama);
}
const punyaFoto = id => !!S.boot?.foto?.[id];
/** Foto lama tetap tampil sampai yang baru tiba, supaya layar tidak berkedip. */
function fotoAkun(id) {
  if (!id || !punyaFoto(id)) return null;
  if (!FOTO_AMIL.has(id)) { const s = Simpan.ambil('foto:' + id); if (s) pasangFoto(id, s.v, s.isi); }
  return FOTO_AMIL.get(id) || null;
}
/** Alamat blob jauh lebih pendek daripada base64, jadi daftar panjang tetap ringan. */
function pasangFoto(id, v, isi) {
  let url = '';
  try { url = URL.createObjectURL(new Blob([Uint8Array.from(atob(isi), c => c.charCodeAt(0))], { type: 'image/jpeg' })); } catch { /* isinya rusak: tetap inisial */ }
  lepasFoto(id);
  FOTO_AMIL.set(id, { v, url });
}
function lepasFoto(id) { const f = FOTO_AMIL.get(id); if (f?.url) URL.revokeObjectURL(f.url); FOTO_AMIL.delete(id); }
/** Mengganti hanya isi avatar yang sedang tampil. Halaman dan formulir tidak digambar ulang. */
function lukisAvatar() {
  document.querySelectorAll('[data-avatar]').forEach(a => {
    const { avatar: id, nama } = a.dataset, v = fotoAkun(id)?.v || '';
    if (a.dataset.versi === v) return;
    a.dataset.versi = v;
    a.innerHTML = isiAvatar(id, nama);
  });
  document.querySelectorAll('[data-punya-foto]').forEach(b => { b.hidden = !punyaFoto(b.dataset.punyaFoto); });
}

// ============================================================
// FOTO DI PERANGKAT
// ============================================================
let fotoDiambil = '';                                  // token sesi yang sedang mengambil foto
/** Dipanggil setiap boot tiba. Hanya foto yang versinya berubah yang diminta, sekaligus dalam satu permintaan. */
async function segarkanFoto() {
  [...FOTO_AMIL.keys()].filter(id => !punyaFoto(id)).forEach(lepasFoto);
  Simpan.kunciFoto().filter(id => !punyaFoto(id)).forEach(id => Simpan.hapus('foto:' + id));
  lukisAvatar();
  const token = S.token;
  if (!token || fotoDiambil === token) return;
  fotoDiambil = token;
  try {
    for (;;) {
      const perlu = Object.keys(S.boot.foto || {}).filter(id => fotoAkun(id)?.v !== S.boot.foto[id]).slice(0, FOTO_SEKALI);
      if (!perlu.length) return;
      const r = await api('foto.ambil', { akun: perlu });
      if (token !== S.token || !r.success) return;      // gagal: inisial tetap tampil, dicoba lagi pada boot berikutnya
      perlu.forEach(id => { const f = r.data.foto[id]; if (f) terimaFoto(id, f.v, f.isi); else buangFoto(id); });
      Simpan.taruh('boot', S.boot);
      lukisAvatar();
    }
  } finally { if (fotoDiambil === token) fotoDiambil = ''; }
}
function terimaFoto(id, v, isi) { (S.boot.foto ||= {})[id] = v; pasangFoto(id, v, isi); Simpan.taruh('foto:' + id, { v, isi }); }
function buangFoto(id) { if (S.boot.foto) delete S.boot.foto[id]; lepasFoto(id); Simpan.hapus('foto:' + id); }
/** Setelah menyimpan atau menghapus foto: perangkat ini langsung ikut, tanpa menunggu boot. */
function fotoBerubah(id, v, isi) {
  if (v) terimaFoto(id, v, isi); else buangFoto(id);
  Simpan.taruh('boot', S.boot);
  lukisAvatar();
}

// ============================================================
// GANTI FOTO
// ============================================================
const pilihanFoto = (ik, teks, kamera) => `<label class="tombol garis w-full cursor-pointer focus-within:outline focus-within:outline-[3px] focus-within:outline-offset-2 focus-within:outline-zamrud">${ikon(ik)}${teks}<input type="file" class="sr-only" accept="image/*" ${kamera ? 'capture="user"' : ''} data-file-foto></label>`;
/** Kanvas pratinjau beserta garis perbesarannya. Dipakai foto profil (lingkaran) dan favicon (kotak). */
const isiBingkai = (bentuk, sebutan) => `<canvas width="480" height="480" tabindex="0" role="img" aria-label="Pratinjau ${sebutan}. Geser dengan tombol panah, perbesar dengan tombol tambah dan kurang." class="mx-auto block aspect-square w-full max-w-[280px] cursor-grab touch-none select-none border-4 border-white shadow-angkat active:cursor-grabbing ${bentuk}"></canvas>
      <p class="bantu text-center">Geser untuk mengatur posisi. Cubit atau pakai garis di bawah untuk memperbesar.</p>
      <label class="mt-3 flex min-h-[44px] items-center gap-3"><span class="text-[13px] font-semibold">Perbesar</span><input type="range" class="min-w-0 flex-1 cursor-pointer accent-emerald-700" min="1" max="${FOTO_ZUM}" step="0.01" value="1" data-zum></label>`;
function dialogFoto() {
  const id = S.boot.akun.id, d = bukaDialog('Ganti foto', `<div data-langkah></div><p class="galat mt-4" data-galat role="alert" hidden></p>`, 'kecil'), langkah = $('[data-langkah]', d), galat = $('[data-galat]', d);
  const gagal = pesan => { galat.textContent = pesan; galat.hidden = false; };
  const pilih = () => { langkah.innerHTML = `<p class="mb-4 text-redup">Pakai foto wajah yang jelas. Fotonya terlihat oleh semua amil.</p><div class="grid gap-2">${pilihanFoto('images', 'Pilih dari galeri')}${pilihanFoto('camera', 'Ambil dengan kamera', true)}</div>`; };
  pilih();
  langkah.addEventListener('change', async e => {
    const f = e.target.matches('[data-file-foto]') && e.target.files[0];
    if (!f) return;
    galat.hidden = true;
    langkah.innerHTML = `<p class="flex items-center justify-center gap-2 py-10 text-redup" role="status">${ikon('loader-circle', 'h-5 w-5 animate-spin')}Menyiapkan foto...</p>`;
    try {
      const g = await bukaFoto(f);
      if (d.isConnected) aturPosisi(g);
    } catch (z) { if (d.isConnected) { pilih(); gagal(z.message); } }
  });
  const aturPosisi = g => {
    langkah.innerHTML = `${isiBingkai('rounded-full', 'foto')}
      <div class="mt-4 grid gap-2"><button type="button" class="tombol utama" data-simpan-foto>Simpan foto</button><button type="button" class="tombol polos" data-foto-lain>Pilih foto lain</button></div>`;
    const bingkai = bingkaiFoto(g, $('canvas', langkah), $('[data-zum]', langkah));
    $('[data-foto-lain]', langkah).addEventListener('click', () => { galat.hidden = true; pilih(); });
    $('[data-simpan-foto]', langkah).addEventListener('click', e => sibuk(e.currentTarget, 'Menyimpan...', async () => {
      galat.hidden = true;
      const token = S.token, isi = potongFoto(bingkai), r = isi ? await api('foto.simpan', { isi }, { tulis: true }) : { success: false, message: 'Foto ini tidak bisa dikecilkan. Pilih foto lain.' };
      if (token !== S.token) return;
      if (r.success) { fotoBerubah(id, r.data.versi, isi); d.close(); toast(r.message); } else if (d.isConnected) gagal(r.message); else toast(r.message, 'gagal');
    }));
  };
}
/** siapkanFile() sudah meluruskan orientasi kamera HP dan mengecilkan foto, muatGambar() dipakai bersama logo. */
async function bukaFoto(f) {
  const rusak = new Error(`${f.name} tidak bisa dibaca. Pilih foto JPG atau PNG.`), b = await siapkanFile(f, 1600, 0.92).catch(() => null);
  if (!b || b.pdf || !b.blob) throw rusak;
  const url = URL.createObjectURL(b.blob);
  try { return await muatGambar(url).catch(() => { throw rusak; }); } finally { URL.revokeObjectURL(url); }
}
/**
 * Bingkai persegi di atas foto: x dan y titik tengahnya, zum perbesarannya. Satu jari atau mouse menggeser, dua jari atau roda mouse memperbesar.
 * latar kosong: bagian transparan tetap transparan. Mengembalikan fungsi yang melukis isi bingkai ke kanvas mana pun, jadi hasil simpan persis sama dengan pratinjau.
 */
function bingkaiFoto(g, kanvas, garis, latar = '#fff') {
  const l = g.naturalWidth, t = g.naturalHeight, jari = new Map();
  let zum = 1, x = l / 2, y = t / 2;
  const sisi = () => Math.min(l, t) / zum, jepit = (v, maks) => Math.min(maks - sisi() / 2, Math.max(sisi() / 2, v));
  const lukis = c => {
    const k = c.getContext('2d'), s = sisi();
    k.imageSmoothingQuality = 'high';
    k.clearRect(0, 0, c.width, c.height);
    if (latar) { k.fillStyle = latar; k.fillRect(0, 0, c.width, c.height); }
    k.drawImage(g, x - s / 2, y - s / 2, s, s, 0, 0, c.width, c.height);
  };
  const segar = () => { x = jepit(x, l); y = jepit(y, t); garis.value = zum; lukis(kanvas); };
  /** px dan py: titik di kanvas (0 sampai 1) yang tidak ikut bergerak saat diperbesar. */
  const perbesar = (baru, px = 0.5, py = 0.5) => { const lama = sisi(); zum = Math.min(FOTO_ZUM, Math.max(1, baru)); x += (px - 0.5) * (lama - sisi()); y += (py - 0.5) * (lama - sisi()); segar(); };
  const letak = e => { const r = kanvas.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height }; };
  const ringkas = () => { const p = [...jari.values()], [a, b = a] = p; return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, jarak: Math.hypot(a.x - b.x, a.y - b.y) }; };
  kanvas.addEventListener('pointerdown', e => { if (jari.size > 1 || e.button) return; try { kanvas.setPointerCapture(e.pointerId); } catch { /* jari sudah terangkat */ } jari.set(e.pointerId, letak(e)); });
  kanvas.addEventListener('pointermove', e => {
    if (!jari.has(e.pointerId)) return;
    const lama = ringkas();
    jari.set(e.pointerId, letak(e));
    const kini = ringkas();
    x -= (kini.x - lama.x) * sisi(); y -= (kini.y - lama.y) * sisi();
    if (lama.jarak && kini.jarak) perbesar(zum * kini.jarak / lama.jarak, kini.x, kini.y); else segar();
  });
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(n => kanvas.addEventListener(n, e => jari.delete(e.pointerId)));
  kanvas.addEventListener('wheel', e => { e.preventDefault(); const p = letak(e); perbesar(zum * Math.exp(-e.deltaY * (e.deltaMode ? 0.05 : 0.0015)), p.x, p.y); }, { passive: false });
  kanvas.addEventListener('keydown', e => {
    const arah = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key], z = { '+': 1.1, '=': 1.1, '-': 1 / 1.1 }[e.key];
    if (!arah && !z) return;
    e.preventDefault();
    if (z) return perbesar(zum * z);
    x -= arah[0] * sisi() * 0.04; y -= arah[1] * sisi() * 0.04; segar();
  });
  garis.addEventListener('input', () => perbesar(Number(garis.value)));
  segar();
  return lukis;
}
/** JPG persegi dalam base64. Mutunya diturunkan sampai muat. Kosong bila tetap terlalu besar. */
function potongFoto(lukis) {
  const c = document.createElement('canvas');
  c.width = c.height = FOTO_SISI;
  lukis(c);
  for (let mutu = 0.88; mutu > 0.2; mutu -= 0.12) {
    const u = c.toDataURL('image/jpeg', mutu), isi = u.slice(u.indexOf(',') + 1);
    if (isi.length <= FOTO_MAKS) return isi;
  }
  return '';
}

// ============================================================
// AKSI TOMBOL
// ============================================================
async function hapusFoto(tombol, id, judul, ket, kirim) {
  if (!await tanya(judul, ket, 'Hapus foto', true)) return;
  const token = S.token, r = await sibuk(tombol, 'Menghapus...', kirim);
  if (!r || token !== S.token) return;
  if (r.success) fotoBerubah(id);
  toast(r.message, r.success ? 'sukses' : 'gagal');
}
const AKSI_FOTO = {
  gantiFoto: dialogFoto,
  hapusFoto: b => hapusFoto(b, S.boot.akun.id, 'Hapus foto profil?', 'Inisial nama Anda akan tampil lagi.', () => api('foto.hapus', {}, { tulis: true })),
  hapusFotoAkun(b) {
    const a = cariAkun(b.dataset.id);
    return hapusFoto(b, a.id, `Hapus foto ${a.nama}?`, 'Inisialnya akan tampil lagi. Pemilik akun masih bisa memasang foto baru.', () => api('foto.hapusAkun', { id: a.id }, { tulis: true }));
  }
};
