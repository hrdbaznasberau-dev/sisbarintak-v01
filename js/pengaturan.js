/* SISBARINTAK - pengaturan.js: program bantuan, kategori tugas, hari kerja, WhatsApp, dan tampilan. */
'use strict';

const TAB_PENGATURAN = { kini: '' };
function halamanPengaturan(el) {
  const tab = [['program', 'Program', 'program.kelola'], ['tugas', 'Tugas', 'tugas.kelola'], ['wa', 'WhatsApp', 'wa.kelola'], ['ai', 'AI', 'ai.kelola'], ['tampilan', 'Tampilan', 'tampilan.kelola']].filter(t => punyaIzin(t[2]));
  if (!tab.some(t => t[0] === TAB_PENGATURAN.kini)) TAB_PENGATURAN.kini = tab[0][0];
  el.innerHTML = `<h1 class="mb-5">Pengaturan</h1>${tab.length > 1 ? `<div class="mb-4 inline-flex max-w-full overflow-x-auto rounded-2xl border border-white/70 bg-white/50 p-1" role="tablist">${tab.map(t => `<button type="button" class="tab" role="tab" data-aksi="tabPengaturan" data-tab="${t[0]}" aria-selected="${t[0] === TAB_PENGATURAN.kini}">${t[1]}</button>`).join('')}</div>` : ''}<div id="panel">${kerangka(3)}</div>`;
  ({ wa: panelWa, tugas: panelTugas, ai: panelAi, tampilan: panelTampilan }[TAB_PENGATURAN.kini] || panelProgram)($('#panel', el));
}
const sakelar = (nama, judul, ket, nyala) => `<label class="flex min-h-[56px] cursor-pointer items-center gap-4 py-2"><span class="flex-1"><b class="block font-semibold">${judul}</b><span class="text-[13px] text-redup">${ket}</span></span><input type="checkbox" role="switch" class="sakelar" name="${nama}" ${nyala ? 'checked' : ''}></label>`;

function panelProgram(el) {
  const lukis = p => {
    if (!el.isConnected) return;
    el.innerHTML = `<section class="kaca p-5"><div class="mb-2 flex flex-wrap items-center justify-between gap-3"><h2>Program bantuan</h2><button type="button" class="tombol utama" data-program="">${ikon('plus')}Tambah program</button></div>
      <ul class="divide-y divide-garis">${p.map(x => `<li class="flex flex-wrap items-center gap-3 py-3"><div class="min-w-0 flex-1 basis-48"><b class="break-words font-semibold">${esc(x.nama)}</b><p class="mt-1 flex flex-wrap gap-1.5">${x.aktif ? '<span class="pil pil-hijau">Aktif</span>' : '<span class="pil pil-abu">Nonaktif</span>'}<span class="pil ${x.kontinu ? 'pil-nila' : 'pil-abu'}">${x.kontinu ? 'Kontinu' : 'Sekali bantu'}</span>${x.wajibRujukan ? '<span class="pil pil-emas">Wajib rujukan kesehatan</span>' : ''}</p></div><button type="button" class="tombol garis" data-program="${esc(x.id)}">Ubah</button></li>`).join('')}</ul></section>`;
  };
  el.addEventListener('click', e => {
    const b = e.target.closest('[data-program]');
    if (!b) return;
    const x = (SWR.baca('program') || []).find(p => p.id === b.dataset.program) || { aktif: true };
    const d = bukaDialog(x.id ? 'Ubah program' : 'Tambah program', `<form class="space-y-4" novalidate>${kotakGalat}<div><label class="label" for="nama">Nama program</label><input class="input" id="nama" name="nama" maxlength="60" autocomplete="off" value="${esc(x.nama)}"></div>
      <div class="divide-y divide-garis">${sakelar('kontinu', 'Kontinu', 'Mustahiq dibantu berkelanjutan sampai dinyatakan mampu', x.kontinu)}${sakelar('wajibRujukan', 'Wajib rujukan kesehatan', 'Harus melampirkan surat rujukan sebelum dikirim ke Ketua', x.wajibRujukan)}${sakelar('aktif', 'Aktif', 'Bisa dipilih di pengajuan baru', x.aktif)}</div><button class="tombol utama w-full" type="submit">Simpan</button></form>`);
    pasangForm($('form', d), 'Menyimpan...', v => api('program.simpan', { id: x.id, nama: v.nama, kontinu: !!v.kontinu, wajibRujukan: !!v.wajibRujukan, aktif: !!v.aktif }, { tulis: true }),
      r => { d.close(); SWR.tulis('program', r.data); SWR.basi('berkas'); toast(r.message); lukis(r.data); });
  });
  swr('program', 'program.daftar', lukis, p => { el.innerHTML = gagalMuat(p); });
}

async function panelWa(el) {
  const r = await api('wa.config');
  if (!el.isConnected) return;
  if (!r.success) { el.innerHTML = gagalMuat(r.message); return; }
  const c = r.data;
  el.innerHTML = `<div class="grid items-start gap-5 lg:grid-cols-2"><form id="formWa" class="kaca space-y-4 p-5" novalidate><h2>Fonnte</h2>${sakelar('aktif', 'Kirim WhatsApp otomatis', 'Bila mati, sistem tetap jalan tanpa mengirim pesan', c.aktif)}
      <div><label class="label" for="token">Token Fonnte</label><input class="input" id="token" name="token" type="password" autocomplete="off" maxlength="200" placeholder="${c.token ? 'Tersimpan: ' + esc(c.token) : 'Tempel token dari fonnte.com'}"><p class="bantu">${c.token ? 'Kosongkan bila tidak ingin mengganti.' : 'Ada di menu Device pada akun Fonnte.'}</p></div>
      <div class="grid grid-cols-2 items-end gap-4"><div><label class="label" for="batas">Batas pesan per hari</label><input class="input" id="batas" name="batas" inputmode="numeric" value="${c.batas}"></div><div><label class="label" for="jeda">Jeda (detik)</label><input class="input" id="jeda" name="jeda" value="${esc(c.jeda)}"></div></div>
      <div><label class="label" for="appUrl">Alamat aplikasi</label><input class="input" id="appUrl" name="appUrl" type="url" value="${esc(c.appUrl || (location.protocol === 'https:' ? location.origin + location.pathname : ''))}"><p class="bantu">Dipakai untuk tautan di dalam pesan.</p></div>
      <h2 class="pt-2">Isi pesan</h2>${c.event.map(e => `<div class="rounded-kontrol border border-garis bg-white/60 p-3">${sakelar('wa_' + e.kode, esc(e.label), 'Ke: ' + esc(e.ke), e.wa)}<label class="sr-only" for="p_${e.kode}">Isi pesan ${esc(e.label)}</label><textarea class="input min-h-[150px]" id="p_${e.kode}" name="p_${e.kode}" maxlength="1500">${esc(e.pesan)}</textarea><p class="bantu">Diisi otomatis: ${[...new Set(e.bawaan.match(/\{\w+\}/g))].join(' ')}</p></div>`).join('')}
      ${kotakGalat}<button class="tombol utama w-full" type="submit">Simpan pengaturan</button></form>
    <div class="space-y-5"><section class="kaca space-y-4 p-5"><h2>Tes sambungan</h2><button type="button" class="tombol garis w-full" id="cekPerangkat">Cek status HP Fonnte</button><p id="perangkat" class="empty:hidden" aria-live="polite"></p>
        <form id="tesWa" class="space-y-3" novalidate>${kotakGalat}<div><label class="label" for="nomor">Kirim pesan tes ke</label><input class="input" id="nomor" name="nomor" type="tel" inputmode="tel" placeholder="081234567890"></div><button class="tombol garis w-full" type="submit">Kirim tes</button></form></section>
      <section class="kaca p-5"><h2>Antrean pesan</h2><div id="antrean" class="mt-2">${kerangka(2)}</div></section></div></div>`;
  pasangForm($('#formWa', el), 'Menyimpan...', v => api('wa.simpan', { aktif: !!v.aktif, token: v.token, batas: v.batas, jeda: v.jeda, appUrl: v.appUrl,
    event: Object.fromEntries(c.event.map(e => [e.kode, { wa: !!v['wa_' + e.kode], pesan: v['p_' + e.kode] }])) }, { tulis: true }), x => { toast(x.message); panelWa(el); });
  pasangForm($('#tesWa', el), 'Mengirim...', v => api('wa.tes', v), x => toast(x.message));
  $('#cekPerangkat', el).addEventListener('click', e => sibuk(e.currentTarget, 'Mengecek...', async () => {
    const x = await api('wa.perangkat'), p = $('#perangkat', el);
    if (!p) return;
    p.innerHTML = x.success ? `<span class="pil ${x.data.terhubung ? 'pil-hijau' : 'pil-merah'}">${x.data.terhubung ? 'Terhubung' : 'Terputus'}</span> <span class="text-[13px]">${esc(x.data.nomor)}${x.data.kuota !== '' ? ', sisa kuota ' + esc(x.data.kuota) : ''}${x.data.habis ? ', berlaku sampai ' + esc(x.data.habis) : ''}</span>` : `<span class="text-[13px] text-red-800">${esc(x.message)}</span>`;
  }));
  const antrean = async () => {
    const x = await api('wa.antrean'), w = $('#antrean', el);
    if (!w) return;
    if (!x.success) { w.innerHTML = gagalMuat(x.message); return; }
    const n = x.data.ringkas, g = { Antri: 'pil-emas', Proses: 'pil-langit', Terkirim: 'pil-hijau', Gagal: 'pil-merah' };
    w.innerHTML = `<p class="mb-2 text-[13px] text-redup">${n.Terkirim} terkirim hari ini, ${n.Antri + n.Proses} menunggu, ${n.Gagal} gagal.</p>` + (x.data.baris.length ? `<ul class="divide-y divide-garis">${x.data.baris.map(b => `<li class="flex items-center gap-3 py-3"><div class="min-w-0 flex-1"><p class="flex flex-wrap items-center gap-2"><b class="font-semibold">${esc(b.nama || b.ke)}</b><span class="pil ${g[b.status]}">${esc(b.status)}</span></p><p class="text-[13px] text-redup">${esc(b.event)}, ${waktu(b.waktu)}</p>${b.status === 'Gagal' ? `<p class="break-words text-[13px] text-red-800">${esc(b.respon)}</p>` : ''}</div>${b.status === 'Gagal' ? `<button type="button" class="tombol garis" data-ulang="${esc(b.id)}">Kirim ulang</button>` : ''}</li>`).join('')}</ul>`
      : kosong('message-circle', 'Belum ada pesan', 'Pesan otomatis yang dikirim sistem tercatat di sini.'));
  };
  $('#antrean', el).addEventListener('click', async e => {
    const b = e.target.closest('[data-ulang]');
    if (!b) return;
    const x = await sibuk(b, 'Mengirim...', () => api('wa.ulang', { id: b.dataset.ulang }, { tulis: true }));
    if (x) { toast(x.message, x.success ? 'sukses' : 'gagal'); antrean(); }
  });
  antrean();
}

// ============================================================
// TAMPILAN: logo lembaga
// ============================================================
const LOGO_MAKS = 45000;                               // sama dengan backend/Tampilan.gs
const muatGambar = url => new Promise((ya, gagal) => { const g = new Image(); g.onload = () => ya(g); g.onerror = gagal; g.src = url; });
/**
 * Mengecilkan logo sampai muat di satu sel Google Sheets. Hasilnya PNG supaya latar transparan tetap transparan.
 * JPG hanya dipakai untuk gambar yang memang tanpa bagian transparan dan terlalu besar sebagai PNG.
 * siapkanFile() di berkas.js tidak dipakai karena mengubah semua gambar menjadi JPG.
 */
async function siapkanLogo(f) {
  const svg = f.type === 'image/svg+xml' || /\.svg$/i.test(f.name), rusak = `${f.name} tidak bisa dibaca. Pakai file PNG, JPG, atau SVG.`;
  if (!svg && !['image/png', 'image/jpeg'].includes(f.type)) throw new Error('Pakai file PNG, JPG, atau SVG.');
  if (f.size > 10 * 1048576) throw new Error(`${f.name} lebih dari 10 MB. Pakai file yang lebih kecil.`);
  let isi = f;
  if (svg) {
    // SVG tanpa lebar dan tinggi tidak punya ukuran di sebagian browser, jadi ukurannya diambil dari viewBox.
    const dok = new DOMParser().parseFromString(await f.text(), 'image/svg+xml'), akar = dok.documentElement;
    if (akar.nodeName.replace(/^.*:/, '') !== 'svg') throw new Error(rusak);
    const kotak = (akar.getAttribute('viewBox') || '').trim().split(/[\s,]+/).map(Number);
    if (kotak.length === 4 && kotak[2] > 0 && kotak[3] > 0) { akar.setAttribute('width', kotak[2]); akar.setAttribute('height', kotak[3]); }
    isi = new Blob([new XMLSerializer().serializeToString(dok)], { type: 'image/svg+xml' });
  }
  const url = URL.createObjectURL(isi);
  try {
    const g = await muatGambar(url).catch(() => null), sisi = g && Math.max(g.naturalWidth, g.naturalHeight);
    if (!sisi) throw new Error(rusak);
    const c = document.createElement('canvas'), x = c.getContext('2d', { willReadFrequently: true });
    let jenis = 'image/png';
    for (let maks = svg ? 800 : Math.min(800, sisi); ; maks *= 0.85) {
      const k = maks / sisi;
      c.width = Math.max(1, Math.round(g.naturalWidth * k)); c.height = Math.max(1, Math.round(g.naturalHeight * k));
      x.imageSmoothingQuality = 'high';
      x.drawImage(g, 0, 0, c.width, c.height);
      let hasil = c.toDataURL(jenis, 0.88);
      if (jenis === 'image/png' && hasil.length > LOGO_MAKS && x.getImageData(0, 0, c.width, c.height).data.every((v, i) => i % 4 !== 3 || v === 255)) { jenis = 'image/jpeg'; hasil = c.toDataURL(jenis, 0.88); }
      if (hasil.slice(hasil.indexOf(',') + 1).length <= LOGO_MAKS) return hasil;
      if (maks < 60) throw new Error('Logo ini tidak bisa dikecilkan. Pakai gambar lain.');
    }
  } finally { URL.revokeObjectURL(url); }
}

async function panelTampilan(el) {
  await segarkanLogo();                                // bisa saja baru diganti dari perangkat lain
  if (!el.isConnected) return;
  let baru = '';
  el.innerHTML = `<form class="kaca max-w-3xl space-y-4 p-5" novalidate><div><h2>Logo lembaga</h2><p class="mt-1 text-redup">Tampil di halaman masuk, menu, dan kop laporan survei.</p></div>${kotakGalat}
    <div class="grid gap-3 sm:grid-cols-[208px_1fr]" id="pratinjauLogo"></div>
    <div><label class="tombol garis cursor-pointer focus-within:outline focus-within:outline-[3px] focus-within:outline-offset-2 focus-within:outline-zamrud">${ikon('upload')}Pilih gambar<input type="file" class="sr-only" id="fileLogo" accept="image/png,image/jpeg,image/svg+xml,.svg"></label><p class="bantu">PNG, JPG, atau SVG. Paling bagus PNG atau SVG berlatar transparan.</p></div>
    ${sakelar('berisiNama', 'Logo sudah memuat nama lembaga', 'Bila nyala, kop laporan hanya menampilkan logo tanpa teks BAZNAS', S.logo?.nama)}
    <div class="flex flex-wrap gap-2"><button class="tombol utama" type="submit">Simpan</button>${S.logo ? `<button type="button" class="tombol merah" id="logoBawaan">${ikon('rotate-ccw')}Kembalikan ke bawaan</button>` : ''}</div></form>`;
  const form = $('form', el), saklar = form.elements.berisiNama, galat = $('[data-galat]', form);
  const lukis = () => {
    const l = baru || S.logo ? { gambar: baru || S.logo.gambar, nama: saklar.checked } : null;
    $('#pratinjauLogo', el).innerHTML = `<figure><figcaption class="label">Menu samping</figcaption><div class="flow-root rounded-kontrol bg-gradient-to-b from-zamrud-hutan to-zamrud-malam px-3 pt-4 text-white">${merekSamping(l)}</div></figure><figure class="min-w-0"><figcaption class="label">Kop laporan</figcaption><div class="rounded-kontrol border border-garis bg-white p-4">${kopLaporan(l).replace(' data-kop', '')}</div></figure>`;
    $('[type=submit]', form).disabled = !l;
  };
  lukis();
  saklar.addEventListener('change', lukis);
  $('#fileLogo', el).addEventListener('change', async e => {
    const f = e.target.files[0];
    e.target.value = '';
    if (!f) return;
    galat.hidden = true;
    try { baru = await siapkanLogo(f); if (el.isConnected) lukis(); } catch (z) { galat.textContent = z.message; galat.hidden = false; }
  });
  const selesai = async (r, logo) => {
    toast(r.message);
    if (!S.boot) return;
    S.boot.app.logo = r.data.versi; Simpan.taruh('boot', S.boot);
    if (logo) pakaiLogo({ versi: r.data.versi, ...logo }); else await segarkanLogo(r.data.versi);
    if (el.isConnected) panelTampilan(el);
  };
  pasangForm(form, 'Menyimpan...', async v => {
    const nama = !!v.berisiNama, gambarBaru = baru, r = await api('logo.simpan', { isi: gambarBaru.slice(gambarBaru.indexOf(',') + 1), nama }, { tulis: true });
    return { ...r, logo: gambarBaru && { nama, gambar: gambarBaru } };
  }, r => selesai(r, r.logo));
  $('#logoBawaan', el)?.addEventListener('click', async e => {
    const b = e.currentTarget;
    if (!await tanya('Kembalikan logo bawaan?', 'Logo yang sekarang dihapus dari semua perangkat dan dari kop laporan.', 'Kembalikan', true)) return;
    const r = await sibuk(b, 'Memproses...', () => api('logo.hapus', {}, { tulis: true }));
    if (r?.success) selesai(r); else if (r) toast(r.message, 'gagal');
  });
}
