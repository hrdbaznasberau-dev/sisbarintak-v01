/* SISBARINTAK - kinerja.js: grafik, monev, statistik, karyawan, pengumpulan, dan monitor aktivitas. */
'use strict';

// ============================================================
// GRAFIK (SVG tanpa pustaka). Tooltip muncul saat disentuh, diarahkan, atau difokus.
// ============================================================
/** Batang mendatar: satu ukuran, satu warna, angkanya selalu tertulis. isi: [{nama, n, teks, tip}] */
const batangDatar = (isi, maks = Math.max(1, ...isi.map(x => x.n))) => `<ul class="space-y-3">${isi.map(x => `<li tabindex="0" data-tip="${esc(x.tip || x.nama + ': ' + x.teks)}" class="rounded-lg"><span class="mb-1 flex items-baseline justify-between gap-3 text-[13px]"><span class="min-w-0 truncate font-medium">${esc(x.nama)}</span><b class="shrink-0 tabular-nums">${esc(x.teks)}</b></span><svg class="block h-3 w-full" aria-hidden="true"><line x1="0" x2="100%" y1="11.5" y2="11.5" stroke="#D1E7DF"/>${x.n ? `<rect width="${Math.max(1.5, x.n / maks * 100)}%" height="11" rx="4" fill="#059669"/><rect width="4" height="11" fill="#059669"/>` : ''}</svg></li>`).join('')}</ul>`;
const skala = maks => { const p = 10 ** Math.floor(Math.log10(Math.max(1, maks))), l = [1, 2, 5, 10].find(k => k * p >= maks / 4) * p; const s = Math.max(1, l); return Array.from({ length: Math.ceil(maks / s) + 1 }, (_, i) => i * s); };
/** Kolom tegak per bulan. */
function kolomTegak(w, isi) {
  const T = 200, atas = 22, bawah = 26, kiri = 30, sb = skala(Math.max(1, ...isi.map(x => x.n))), maks = sb[sb.length - 1] || 1, y = v => T - bawah - v / maks * (T - atas - bawah), lebar = (w - kiri) / isi.length, bl = Math.min(24, lebar * 0.6);
  return `<svg width="${w}" height="${T}" role="img" aria-label="${esc(isi.map(x => x.nama + ' ' + x.n).join(', '))}" class="block font-sans">${sb.map(v => `<line x1="${kiri}" x2="${w}" y1="${y(v)}" y2="${y(v)}" stroke="${v ? '#E3EFEA' : '#8FB5A8'}"/><text x="${kiri - 8}" y="${y(v) + 4}" text-anchor="end" font-size="11" fill="#4F6E66">${v}</text>`).join('')}
    ${isi.map((x, i) => { const cx = kiri + lebar * (i + .5), h = T - bawah - y(x.n); return `<g tabindex="0" data-tip="${esc(x.tip)}"><rect x="${cx - lebar / 2}" y="0" width="${lebar}" height="${T}" fill="transparent"/>${h > 0 ? `<path d="M${cx - bl / 2} ${T - bawah}v${-Math.max(0, h - 4)}q0 ${-Math.min(4, h)} 4 ${-Math.min(4, h)}h${bl - 8}q4 0 4 ${Math.min(4, h)}v${Math.max(0, h - 4)}z" fill="#059669"/>` : ''}<text x="${cx}" y="${y(x.n) - 7}" text-anchor="middle" font-size="12" font-weight="700" fill="#0F2A24">${x.n}</text><text x="${cx}" y="${T - 8}" text-anchor="middle" font-size="11" fill="#4F6E66">${esc(x.nama)}</text></g>`; }).join('')}</svg>`;
}
/** Dua garis persen per minggu dengan satu sumbu. seri: [{nama, warna, v: []}] */
function garisTren(w, label, seri) {
  const T = 220, atas = 14, bawah = 26, kiri = 38, kanan = w > 460 ? 92 : 14, x = i => label.length > 1 ? kiri + i / (label.length - 1) * (w - kiri - kanan) : (kiri + w - kanan) / 2, y = v => T - bawah - v / 100 * (T - atas - bawah), jeda = Math.ceil(label.length / Math.max(2, Math.floor((w - kiri - kanan) / 58)));
  const ujung = seri.map(s => y(s.v[s.v.length - 1])); if (ujung.length > 1 && Math.abs(ujung[0] - ujung[1]) < 15) { const t = (ujung[0] + ujung[1]) / 2, n = ujung[0] <= ujung[1]; ujung[0] = t + (n ? -8 : 8); ujung[1] = t + (n ? 8 : -8); }
  return `<svg width="${w}" height="${T}" role="img" aria-label="Tren mingguan dalam persen, angkanya ada di tooltip" class="block font-sans">${[0, 25, 50, 75, 100].map(v => `<line x1="${kiri}" x2="${w - kanan}" y1="${y(v)}" y2="${y(v)}" stroke="${v ? '#E3EFEA' : '#8FB5A8'}"/><text x="${kiri - 8}" y="${y(v) + 4}" text-anchor="end" font-size="11" fill="#4F6E66">${v}%</text>`).join('')}
    ${label.map((l, i) => (label.length - 1 - i) % jeda ? '' : `<text x="${x(i)}" y="${T - 7}" text-anchor="middle" font-size="11" fill="#4F6E66">${esc(l)}</text>`).join('')}
    ${seri.map((s, j) => `<polyline fill="none" stroke="${s.warna}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" points="${s.v.map((v, i) => x(i) + ',' + y(v)).join(' ')}"/>${s.v.map((v, i) => i === s.v.length - 1 || label.length === 1 ? `<circle cx="${x(i)}" cy="${y(v)}" r="5" fill="${s.warna}" stroke="#fff" stroke-width="2"/>` : '').join('')}${kanan > 20 ? `<text x="${w - kanan + 12}" y="${ujung[j] + 4}" font-size="12" font-weight="600" fill="#0F2A24">${esc(s.nama)}</text>` : ''}`).join('')}
    ${label.map((l, i) => { const kl = label.length > 1 ? (w - kiri - kanan) / (label.length - 1) : w - kiri; return `<rect tabindex="0" x="${x(i) - kl / 2}" y="0" width="${kl}" height="${T - bawah}" fill="transparent" data-tip="${esc('Minggu ' + l + '\n' + seri.map(s => s.nama + ': ' + s.v[i] + '%').join('\n'))}"/>`; }).join('')}</svg>`;
}
/** Digambar sesuai lebar wadahnya, dan digambar ulang bila lebarnya berubah. */
function pasangGrafik(el, gambarkan) {
  if (!el) return;
  let dulu = 0;
  const o = new ResizeObserver(() => { if (!el.isConnected) return o.disconnect(); const w = Math.floor(el.clientWidth); if (w && w !== dulu) { dulu = w; el.innerHTML = gambarkan(w); } });
  o.observe(el);
}
let kotakTip = null;
function tip(e) {
  const t = e.target.closest?.('[data-tip]');
  if (!t || e.type === 'focusout' || e.type === 'pointerout') { if (kotakTip) kotakTip.hidden = true; return; }
  if (!kotakTip) { kotakTip = document.createElement('div'); kotakTip.className = 'pointer-events-none fixed z-50 max-w-[240px] whitespace-pre-line rounded-kontrol bg-zamrud-malam px-3 py-2 text-xs font-medium text-white shadow-angkat'; kotakTip.setAttribute('role', 'tooltip'); }
  document.body.appendChild(kotakTip);
  kotakTip.hidden = false; kotakTip.textContent = t.dataset.tip;
  const r = t.getBoundingClientRect(), k = kotakTip.getBoundingClientRect(), cx = e.clientX || r.left + r.width / 2, y = e.clientY || r.top;
  kotakTip.style.left = Math.max(8, Math.min(innerWidth - k.width - 8, cx - k.width / 2)) + 'px';
  kotakTip.style.top = (y - k.height - 12 < 8 ? y + 18 : y - k.height - 12) + 'px';
}
['pointerover', 'pointermove', 'pointerout', 'focusin', 'focusout'].forEach(n => document.addEventListener(n, tip));
const persen = (a, b) => b ? Math.round(a / b * 100) : 0;

// ============================================================
// MONEV
// ============================================================
const MV = { q: '', cip: null };
const jatuhTempo = b => b.jadwal[0] && b.jadwal[0].jadwal <= hariIni();
const jadwalSaya = b => b.jadwal.find(j => j.petugasId === S.boot.akun.id);
function halamanMonev(el, id) {
  const atur = punyaIzin('monev.atur'), isi = punyaIzin('monev.isi');
  MV.cip ??= isi ? 'saya' : '';
  if (cangkang(el, 'monev', `${kepalaHalaman('Monev', 'Pemantauan mustahiq program kontinu sampai dinyatakan mampu.', atur ? `<button type="button" class="tombol garis" data-aksi="monevSpontan">${ikon('plus')}Monev spontan</button><button type="button" class="tombol utama" data-aksi="jadwalkanMonev">${ikon('calendar-days')}Jadwalkan monev</button>` : '')}
    <section class="kaca p-4 md:p-5"><div class="mb-3 max-w-md"><label class="label" for="cariMonev">Cari</label><input class="input" id="cariMonev" type="search" autocomplete="off" placeholder="Nama, program, atau wilayah" value="${esc(MV.q)}"></div><div class="-mx-1 mb-2 flex gap-2 overflow-x-auto p-1" data-cips></div><div data-isi>${kerangka(3)}</div></section>`)) {
    const lukis = () => { const d = SWR.baca('monev'); if (d) gambarMonev(el, d); };
    el.firstElementChild.addEventListener('input', e => { if (e.target.id === 'cariMonev') { MV.q = e.target.value; lukis(); } });
    el.firstElementChild.addEventListener('click', e => { const c = e.target.closest('[data-cip]'); if (c) { MV.cip = c.dataset.nilai; lukis(); } });
  }
  swr('monev', 'monev.daftar', d => { if (diHalaman(el, 'monev')) gambarMonev(el, d); }, p => { if (diHalaman(el, 'monev')) $('[data-isi]', el).innerHTML = gagalMuat(p); }, 15000).then(() => { if (id && rute().param === id) { history.replaceState(null, '', '#/monev'); riwayatMonev(id); } });
}
function gambarMonev(el, d) {
  if (!diHalaman(el, 'monev')) return;
  const q = MV.q.trim().toLowerCase(), uji = { saya: b => !!jadwalSaya(b), tempo: jatuhTempo, belum: b => !b.jadwal.length && !b.mampu, mampu: b => b.mampu }, n = k => d.baris.filter(uji[k]).length;
  const pilih = [['', 'Semua'], ...(punyaIzin('monev.isi') ? [['saya', 'Tugas saya']] : []), ['tempo', 'Jatuh tempo'], ['belum', 'Belum dijadwalkan'], ['mampu', 'Sudah mampu']];
  $('[data-cips]', el).innerHTML = pilih.map(([k, t]) => cip('monev', k, t + (k ? ' ' + n(k) : ''), MV.cip)).join('');
  const isi = d.baris.filter(b => (!q || [b.nama, b.program, b.wilayah].join(' ').toLowerCase().includes(q)) && (!MV.cip || uji[MV.cip](b))).sort((a, b) => ((a.jadwal[0] || {}).jadwal || '9') < ((b.jadwal[0] || {}).jadwal || '9') ? -1 : 1);
  $('[data-isi]', el).innerHTML = isi.length ? `<div class="hidden grid-cols-[1.5fr_1.1fr_1fr_1.2fr_auto] gap-4 border-b border-garis px-2 pb-2 text-xs font-semibold text-redup lg:grid"><span>Mustahiq</span><span>Program</span><span>Monev terakhir</span><span>Jadwal berikutnya</span><span class="w-[210px]"></span></div><ul class="divide-y divide-garis">${isi.slice(0, 150).map(b => {
    const j = b.jadwal[0], saya = jadwalSaya(b), kerja = saya || (punyaIzin('monev.atur') && j), telat = j && j.jadwal < hariIni();
    return `<li class="grid gap-x-4 gap-y-1.5 px-2 py-4 lg:grid-cols-[1.5fr_1.1fr_1fr_1.2fr_auto] lg:items-center"><div class="min-w-0"><p class="flex flex-wrap items-center gap-2"><b class="break-words font-semibold">${esc(b.nama)}</b><span class="pil ${b.mampu ? 'pil-hijau' : 'pil-emas'}">${b.mampu ? 'Mampu' : 'Belum mampu'}</span></p><p class="text-[13px] text-redup">${esc(b.wilayah)}</p></div><p class="break-words text-[13px]">${esc(b.program)}</p>
      <p class="text-[13px] text-redup"><span class="lg:hidden">Terakhir: </span>${b.terakhir ? tanggal(hariWita(b.terakhir.pada)) : 'Belum pernah'}</p><p class="text-[13px]">${j ? `<b class="${telat ? 'text-red-700' : 'font-semibold'}">${tanggal(j.jadwal)}${j.jadwal <= hariIni() ? ` (${hMin(j.jadwal)})` : ''}</b><span class="block text-redup">${esc(j.petugas)}</span>` : '<span class="text-redup">Belum dijadwalkan</span>'}</p>
      <div class="flex flex-wrap gap-2 pt-1 lg:w-[210px] lg:justify-end lg:pt-0">${punyaIzin('monev.atur') && j ? `<button type="button" class="tombol polos px-3" data-aksi="ubahMonev" data-id="${esc(b.id)}">Atur</button>` : ''}<button type="button" class="tombol garis px-3" data-aksi="riwayatMonev" data-id="${esc(b.id)}">Riwayat</button>${kerja ? `<button type="button" class="tombol utama px-3" data-aksi="mulaiMonev" data-id="${esc(b.id)}">Mulai</button>` : ''}</div></li>`; }).join('')}</ul>`
    : d.baris.length ? kosong('circle-check', MV.cip === 'saya' ? 'Tidak ada tugas monev' : 'Tidak ada yang cocok', MV.cip === 'saya' ? 'Jadwal dari SPV Bidang 2 akan muncul di sini.' : 'Pilih saringan lain.') : kosong('heart-handshake', 'Belum ada mustahiq binaan', 'Mustahiq masuk otomatis setelah menerima bantuan program kontinu.');
}
const terapkanMonev = r => { SWR.tulis('monev', r.data); SWR.basi('mustahiq'); toast(r.message); gambarMonev($('#isi'), r.data); segarkanBoot(true); };
const dataMonev = async () => { const c = SWR.baca('monev'); if (c) return c; const r = await api('monev.daftar'); if (r.success) SWR.tulis('monev', r.data); else toast(r.message, 'gagal'); return r.data; };
const pilihPetugas = (d, v) => `<div><label class="label" for="ptM">Petugas</label><select class="input" id="ptM" name="petugas"><option value="">Pilih petugas</option>${d.petugas.map(p => `<option value="${esc(p.id)}" ${p.id === v ? 'selected' : ''}>${esc(p.nama)}</option>`).join('')}</select></div>`;
async function formJadwalMonev(spontan) {
  const d = await dataMonev();
  if (!d) return;
  const bisa = d.baris.filter(b => !b.mampu && !b.jadwal.length).map(b => ({ id: b.id, nama: b.nama, ket: [b.program, b.wilayah, b.terakhir ? 'terakhir ' + tanggal(hariWita(b.terakhir.pada)) : 'belum pernah'].filter(Boolean).join(', ') }));
  const dlg = bukaDialog(spontan ? 'Monev spontan' : 'Jadwalkan monev', bisa.length ? `<form class="space-y-4" novalidate><div><p class="label">Mustahiq</p>${pilihOrang(bisa, [], 'Cari mustahiq')}</div>${pilihPetugas(d)}
    ${spontan ? '<p class="rounded-kontrol bg-mint p-3 text-[13px] text-zamrud-hutan">Dikerjakan hari ini tanpa jadwal berulang.</p>' : `<div class="grid grid-cols-2 gap-4"><div><label class="label" for="tgM">Tanggal</label><input class="input" id="tgM" name="tanggal" type="date" min="${hariIni()}" value="${geserHari(hariIni(), 7)}"></div><div><label class="label" for="ulM">Diulang</label><select class="input" id="ulM" name="ulang">${[[0, 'Tidak'], [1, 'Tiap bulan'], [3, 'Tiap 3 bulan'], [6, 'Tiap 6 bulan'], [12, 'Tiap tahun']].map(([v, t]) => `<option value="${v}" ${v === 3 ? 'selected' : ''}>${t}</option>`).join('')}</select></div></div>`}
    ${kotakGalat}<button type="submit" class="tombol utama w-full">${spontan ? 'Tugaskan hari ini' : 'Jadwalkan'}</button></form>` : kosong('circle-check', 'Semua sudah terjadwal', 'Mustahiq binaan yang belum mampu sudah punya jadwal monev.'));
  const f = $('form', dlg);
  if (!f) return;
  pasangCariOrang(f);
  pasangForm(f, 'Menyimpan...', v => api('monev.jadwalkan', { ids: new FormData(f).getAll('orang'), petugas: v.petugas, spontan, tanggal: v.tanggal, ulang: v.ulang }, { tulis: true }), r => { dlg.close(); MV.cip = ''; terapkanMonev(r); });
}
async function formUbahMonev(id) {
  const d = await dataMonev(), j = d?.baris.find(b => b.id === id)?.jadwal[0];
  if (!j) return;
  const dlg = bukaDialog('Atur jadwal monev', `<form class="space-y-4" novalidate><div><label class="label" for="tgM">Tanggal</label><input class="input" id="tgM" name="tanggal" type="date" value="${j.jadwal}"></div>${pilihPetugas(d, j.petugasId)}${kotakGalat}<button type="submit" class="tombol utama w-full">Simpan</button><button type="button" class="tombol merah w-full" data-batal>Batalkan jadwal</button></form>`, 'kecil'), f = $('form', dlg);
  pasangForm(f, 'Menyimpan...', v => api('monev.ubah', { id: j.id, tanggal: v.tanggal, petugas: v.petugas }, { tulis: true }), r => { dlg.close(); terapkanMonev(r); });
  $('[data-batal]', f).addEventListener('click', e => sibuk(e.currentTarget, 'Membatalkan...', async () => { const r = await api('monev.ubah', { id: j.id, batal: true }, { tulis: true }); if (r.success) { dlg.close(); terapkanMonev(r); } else toast(r.message, 'gagal'); }));
}
/** Dipakai petugas di lapangan. ubah: memperbaiki hasil monev terakhir (SPV Bidang 2). */
async function formMonev(id, ubah) {
  const d = await dataMonev(), b = d?.baris.find(x => x.id === id), j = ubah || (b && (jadwalSaya(b) || b.jadwal[0]));
  if (!j) return;
  let foto = [];
  const dlg = bukaDialog(ubah ? 'Perbaiki hasil monev' : 'Kunjungan monev', `<form class="space-y-5" novalidate><div class="rounded-kontrol bg-mint p-4"><b class="block break-words font-judul text-base">${esc(b.nama)}</b><p class="text-[13px]">${esc(b.program)}</p><p class="text-[13px] text-redup">${esc([b.alamat, b.wilayah].filter(Boolean).join(', '))}</p></div>
    <div><label class="label" for="knM">Kondisi terkini</label><textarea class="input min-h-[120px]" id="knM" name="kondisi" maxlength="2000" placeholder="Keadaan usaha, penghasilan, dan keluarganya sekarang">${esc(ubah?.kondisi)}</textarea></div>
    ${ubah ? '' : `<div><p class="label">Foto <span class="font-normal text-redup">(opsional, maksimal 5)</span></p><div class="grid grid-cols-3 gap-2"><label class="grid aspect-square cursor-pointer place-items-center rounded-kontrol border-2 border-dashed border-zamrud/50 bg-white text-zamrud-hutan focus-within:outline focus-within:outline-[3px] focus-within:outline-zamrud" data-tambah-foto>${ikon('camera', 'h-7 w-7')}<input type="file" class="sr-only" accept="image/*" multiple aria-label="Tambah foto kunjungan"></label></div></div>`}
    <fieldset><legend class="label">Hasil</legend><div class="grid gap-3" role="radiogroup">${kartuPilih('hasil', 'Masih layak', 'Masih layak dibantu', 'Pembinaan berlanjut', ubah?.hasil === 'Masih layak')}${kartuPilih('hasil', 'Mampu', 'Sudah mampu', 'Tidak dibantu lagi di program ini', ubah?.hasil === 'Mampu')}</div><p class="bantu">Hasil Mampu hanya mengubah status pada program ini, tidak pada program lain.</p></fieldset>
    <div><label class="label" for="ctM">Catatan <span class="font-normal text-redup">(opsional)</span></label><textarea class="input min-h-[72px]" id="ctM" name="catatan" maxlength="1000">${esc(ubah?.catatan)}</textarea></div>${kotakGalat}<button type="submit" class="tombol utama w-full">Simpan hasil</button></form>`), f = $('form', dlg);
  $('input[type=file]', f)?.addEventListener('change', e => {
    for (const x of e.target.files) { if (foto.length >= 5) { toast('Foto maksimal 5.', 'gagal'); break; } foto.push({ f: x, kunci: crypto.randomUUID() }); const g = document.createElement('img'); g.className = 'aspect-square w-full rounded-kontrol object-cover'; g.alt = 'Foto kunjungan ' + foto.length; g.src = URL.createObjectURL(x); $('[data-tambah-foto]', f).before(g); }
    e.target.value = ''; $('[data-tambah-foto]', f).hidden = foto.length >= 5;
  });
  pasangForm(f, 'Menyimpan...', async v => {
    if (!v.hasil) return { success: false, message: 'Pilih hasil monev.' };
    if (v.kondisi.trim().length < 10) return { success: false, message: 'Ceritakan kondisi terkini mustahiq, minimal 10 karakter.' };
    try { for (const x of foto) if (!x.beres) { await unggahLampiran('MONEV', j.id, x.f, x.kunci); x.beres = true; } } catch (z) { return { success: false, message: z.message }; }
    return api('monev.selesai', { id: j.id, kondisi: v.kondisi, hasil: v.hasil, catatan: v.catatan }, { tulis: true });
  }, r => { dlg.close(); terapkanMonev(r); });
}
async function riwayatMonev(id) {
  const b = (await dataMonev())?.baris.find(x => x.id === id);
  if (!b) return;
  const dlg = bukaDialog('Riwayat monev', `<b class="block break-words font-judul text-base">${esc(b.nama)}</b><p class="mb-4 text-[13px] text-redup">${esc(b.program)}, sejak ${tanggal(hariWita(b.mulai))}</p>${b.hp ? tombolWa(b.hp, `Assalamu'alaikum ${b.nama}, kami dari BAZNAS Kabupaten Berau.`, 'Hubungi lewat WhatsApp') : ''}<div class="mt-4" data-isi>${kerangka(2)}</div>`), r = await api('monev.riwayat', { id }), w = $('[data-isi]', dlg);
  if (!dlg.isConnected) return;
  if (!r.success) { w.innerHTML = kosong('wifi-off', 'Belum bisa dimuat', r.message); return; }
  const terakhir = r.data.filter(m => m.status === 'Selesai').sort((x, y) => x.pada < y.pada ? 1 : -1)[0];
  w.innerHTML = r.data.length ? `<ol class="space-y-5 border-l-2 border-garis pl-4">${r.data.map(m => m.status === 'Selesai' ? `<li><p class="flex flex-wrap items-center gap-2"><b>${tanggal(hariWita(m.pada))}</b><span class="pil ${m.hasil === 'Mampu' ? 'pil-hijau' : 'pil-emas'}">${esc(m.hasil)}</span>${m.jenis === 'Spontan' ? '<span class="pil pil-langit">Spontan</span>' : ''}</p><p class="text-xs text-redup">${esc(m.oleh)}</p><p class="mt-1 whitespace-pre-line break-words">${esc(m.kondisi)}</p>${m.catatan ? `<p class="mt-1 break-words text-[13px] text-redup">Catatan: ${esc(m.catatan)}</p>` : ''}${m.foto.length ? `<div class="mt-2 grid grid-cols-3 gap-2">${m.foto.map(z => `<button type="button" class="overflow-hidden rounded-kontrol border border-garis" data-aksi="bukaLampiran" data-id="${esc(z.id)}"><img class="aspect-square w-full bg-mint object-cover" data-foto="${esc(z.id)}" data-sumber="lampiran.buka" alt="Foto kunjungan"></button>`).join('')}</div>` : ''}${m.boleh && m.id === terakhir?.id ? `<button type="button" class="tombol polos -ml-3 mt-1" data-perbaiki="${esc(m.id)}">${ikon('pencil')}Perbaiki hasil</button>` : ''}</li>` : `<li><b>${tanggal(m.jadwal)}</b> <span class="pil pil-abu">Terjadwal</span><p class="text-xs text-redup">${esc(m.petugas)}</p></li>`).join('')}</ol>` : kosong('clipboard-check', 'Belum pernah dimonev', 'Hasil kunjungan akan tercatat di sini.');
  w.addEventListener('click', e => { const p = e.target.closest('[data-perbaiki]'); if (p) { dlg.close(); formMonev(id, r.data.find(m => m.id === p.dataset.perbaiki)); } });
  muatFoto(w);
}
const bagianMonev = isi => `<ul class="divide-y divide-garis">${isi.map(m => `<li class="py-3"><p class="flex flex-wrap items-center gap-2"><b class="font-semibold">${m.status === 'Selesai' ? tanggal(hariWita(m.pada)) : 'Dijadwalkan ' + tanggal(m.jadwal)}</b>${m.hasil ? `<span class="pil ${m.hasil === 'Mampu' ? 'pil-hijau' : 'pil-emas'}">${esc(m.hasil)}</span>` : ''}</p><p class="text-[13px] text-redup">${esc(m.program)}, ${esc(m.oleh || m.petugas)}</p>${m.kondisi ? `<p class="mt-1 break-words text-[13px]">${esc(m.kondisi)}</p>` : ''}</li>`).join('')}</ul>`;

// ============================================================
// STATISTIK KINERJA
// ============================================================
const ST = { rentang: 'bulan', dari: '', sampai: '', bidang: '', amil: '' };
function batasRentang() {
  const h = hariIni(), awal = h.slice(0, 7) + '-01', sen = geserHari(h, -((new Date(h + 'T00:00:00Z').getUTCDay() + 6) % 7));
  return { minggu: [sen, h], bulan: [awal, h], lalu: [geserHari(awal, -1).slice(0, 7) + '-01', geserHari(awal, -1)], tiga: [geserHari(sen, -84), h], tahun: [h.slice(0, 4) + '-01-01', h], sendiri: [ST.dari || awal, ST.sampai || h] }[ST.rentang];
}
function halamanStatistik(el) {
  if (cangkang(el, 'statistik', `${kepalaHalaman('Statistik kinerja', 'Dihitung dari tugas yang tenggatnya sudah lewat atau sudah diselesaikan.', `<button type="button" class="tombol garis" data-aksi="csvStatistik">${ikon('download')}Unduh Excel</button>`)}
    <section class="kaca mb-5 grid grid-cols-2 gap-3 p-4 lg:grid-cols-4 tanpa-cetak"><div><label class="label" for="rtS">Periode</label><select class="input" id="rtS">${[['minggu', 'Minggu ini'], ['bulan', 'Bulan ini'], ['lalu', 'Bulan lalu'], ['tiga', '12 minggu'], ['tahun', 'Tahun ini'], ['sendiri', 'Pilih tanggal']].map(([v, t]) => `<option value="${v}" ${ST.rentang === v ? 'selected' : ''}>${t}</option>`).join('')}</select></div><div data-sendiri class="contents"><div><label class="label" for="drS">Dari</label><input class="input" id="drS" type="date"></div><div><label class="label" for="smS">Sampai</label><input class="input" id="smS" type="date"></div></div>
      <div><label class="label" for="bdS">Bidang</label><select class="input" id="bdS"><option value="">Semua bidang</option></select></div><div class="max-lg:col-span-2"><label class="label" for="amS">Amil</label><select class="input" id="amS"><option value="">Semua amil</option></select></div></section><div data-isi>${kerangka(4)}</div>`))
    el.firstElementChild.addEventListener('change', e => { const k = { rtS: 'rentang', drS: 'dari', smS: 'sampai', bdS: 'bidang', amS: 'amil' }[e.target.id]; if (!k) return; ST[k] = e.target.value; if (k === 'bidang') ST.amil = ''; if (k === 'bidang' || k === 'amil') { const d = SWR.baca(kunciStat()); if (d) gambarStatistik(el, d); } else muatStatistik(el); });
  muatStatistik(el);
}
const kunciStat = () => 'statistik:' + batasRentang().join('_');
function muatStatistik(el) {
  const [dari, sampai] = batasRentang(), s = $('[data-sendiri]', el), k = kunciStat();
  s.classList.toggle('hidden', ST.rentang !== 'sendiri'); s.classList.toggle('contents', ST.rentang === 'sendiri');
  $('#drS', el).value = dari; $('#smS', el).value = sampai;
  if (!SWR.baca(k)) $('[data-isi]', el).innerHTML = kerangka(4);
  swr(k, 'statistik.tugas', d => { if (diHalaman(el, 'statistik') && k === kunciStat()) gambarStatistik(el, d); }, p => { if (diHalaman(el, 'statistik') && k === kunciStat()) $('[data-isi]', el).innerHTML = `<section class="kaca">${gagalMuat(p)}</section>`; }, 60000, { dari, sampai });
}
const saringStat = d => d.amil.filter(a => (!ST.bidang || a.bidang === ST.bidang) && (!ST.amil || a.id === ST.amil));
function gambarStatistik(el, d) {
  const bidang = [...new Set(d.amil.map(a => a.bidang))].filter(Boolean).sort(), isiOpsi = (id, pertama, isi, v) => { const s = $(id, el); s.innerHTML = `<option value="">${pertama}</option>` + isi.map(([k, t]) => `<option value="${esc(k)}">${esc(t)}</option>`).join(''); s.value = v; if (s.selectedIndex < 0) s.value = ''; };
  isiOpsi('#bdS', 'Semua bidang', bidang.map(b => [b, b]), ST.bidang); isiOpsi('#amS', 'Semua amil', d.amil.filter(a => !ST.bidang || a.bidang === ST.bidang).map(a => [a.id, a.nama]), ST.amil);
  const amil = saringStat(d), j = k => amil.reduce((n, a) => n + a[k], 0), n = j('n'), w = $('[data-isi]', el), gantung = d.gantung.filter(g => amil.some(a => a.id === g.a));
  if (!amil.length) { w.innerHTML = `<section class="kaca">${kosong('chart-column', 'Belum ada data', 'Statistik terisi setelah ada tugas yang jatuh tempo di periode ini.')}</section>`; return; }
  const minggu = {}; amil.forEach(a => Object.entries(a.m).forEach(([k, v]) => { const m = minggu[k] ||= [0, 0, 0]; v.forEach((x, i) => { m[i] += x; }); }));
  const mg = Object.keys(minggu).sort(), nilai = amil.filter(a => a.n).sort((a, b) => b.selesai / b.n - a.selesai / a.n || b.n - a.n);
  w.innerHTML = `<section class="mb-5 grid grid-cols-2 gap-3 md:gap-4 lg:grid-cols-4" aria-label="Ringkasan kinerja">${kartuAngka('circle-check', 'bg-mint text-zamrud-tua', 'Tugas selesai', persen(j('selesai'), n) + '%', `${j('selesai')} dari ${n} tugas`)}${kartuAngka('clock', 'bg-teal-50 text-teal-800', 'Tepat waktu', persen(j('tepat'), n) + '%', `${j('tepat')} dari ${n} tugas`)}${kartuAngka('circle-alert', 'bg-krem text-amber-800', 'Terlambat', j('telat'), 'selesai setelah tenggat')}${kartuAngka('list-checks', 'bg-red-50 text-red-800', 'Menggantung', j('gantung'), 'lewat tenggat, belum selesai')}</section>
    <div class="mb-5 grid grid-cols-1 items-start gap-5 lg:grid-cols-2"><section class="kaca min-w-0 p-5"><h2 class="mb-1">Tugas selesai per amil</h2><p class="mb-4 text-[13px] text-redup">Persen dari tugas yang jatuh tempo${nilai.length > 10 ? ', 10 teratas. Sisanya ada di tabel.' : ''}</p>${nilai.length ? batangDatar(nilai.slice(0, 10).map(a => ({ nama: a.nama, n: persen(a.selesai, a.n), teks: persen(a.selesai, a.n) + '%', tip: `${a.nama}\n${a.selesai} selesai dari ${a.n}\n${a.tepat} tepat waktu` })), 100) : '<p class="text-redup">Belum ada tugas yang jatuh tempo.</p>'}</section>
      <section class="kaca min-w-0 p-5"><h2 class="mb-1">Tren mingguan</h2><p class="mb-3 flex flex-wrap gap-4 text-[13px] text-redup"><span class="inline-flex items-center gap-1.5"><i class="h-0.5 w-4 bg-zamrud"></i>Selesai</span><span class="inline-flex items-center gap-1.5"><i class="h-0.5 w-4 bg-blue-600"></i>Tepat waktu</span></p>${mg.length ? '<div data-tren></div>' : '<p class="text-redup">Belum ada tugas yang jatuh tempo.</p>'}</section></div>
    ${gantung.length ? `<section class="kaca mb-5 p-5"><h2 class="mb-1">Perlu tindak lanjut</h2><ul class="divide-y divide-garis">${gantung.slice(0, 20).map(g => `<li class="flex flex-wrap items-center gap-3 py-3"><a href="#/tugas/${esc(g.id)}" class="min-w-0 flex-1 basis-56"><b class="block break-words font-semibold">${esc(g.judul)}</b><span class="text-[13px] text-redup">${esc(g.nama)}, <b class="text-red-700">${teksTenggat({ s: '', t: g.t }).replace(/<[^>]+>/g, '')}</b></span></a>${pilPrio(g.prioritas)}${kelolaTugas() ? `<button type="button" class="tombol merah" data-aksi="ingatkanTugas" data-id="${esc(g.id)}">Tegur</button>` : ''}</li>`).join('')}</ul>${gantung.length > 20 ? `<p class="mt-2 text-[13px] text-redup">Dan ${gantung.length - 20} lainnya.</p>` : ''}</section>` : ''}
    <section class="kaca p-5"><h2 class="mb-3">Rincian per amil</h2><div class="-mx-5 overflow-x-auto px-5"><table class="w-full min-w-[640px] text-left"><thead><tr class="border-b border-garis text-xs text-redup">${['Nama', 'Jatuh tempo', 'Selesai', 'Tepat waktu', 'Terlambat', 'Menggantung', 'Luar jam kerja'].map((t, i) => `<th class="py-2 pr-3 font-semibold ${i ? 'text-right' : ''}">${t}</th>`).join('')}</tr></thead><tbody class="divide-y divide-garis tabular-nums">${amil.map(a => `<tr><td class="py-3 pr-3"><b class="font-semibold">${esc(a.nama)}</b><span class="block text-xs text-redup">${esc(a.bidang)}</span></td>${[a.n, a.selesai, a.tepat, a.telat].map(v => `<td class="py-3 pr-3 text-right">${v}</td>`).join('')}<td class="py-3 pr-3 text-right ${a.gantung ? 'font-bold text-red-700' : ''}">${a.gantung}</td><td class="py-3 pr-3 text-right">${a.luar}</td></tr>`).join('')}</tbody></table></div><p class="mt-3 text-xs text-redup">Luar jam kerja hanya petunjuk, bukan penilaian. Jam kerja 08.00 sampai 11.50 dan 13.00 sampai 15.50 WITA.</p></section>`;
  pasangGrafik($('[data-tren]', w), lb => garisTren(lb, mg.map(m => fmtTgl(m, { day: 'numeric', month: 'short' })), [{ nama: 'Selesai', warna: '#059669', v: mg.map(m => persen(minggu[m][1], minggu[m][0])) }, { nama: 'Tepat waktu', warna: '#2563EB', v: mg.map(m => persen(minggu[m][2], minggu[m][0])) }]));
}

// ============================================================
// DATA KARYAWAN
// ============================================================
const KR = { q: '', status: '' };
const pilSp = s => s ? `<span class="pil ${{ SP1: 'pil-emas', SP2: 'pil-jingga', SP3: 'pil-merah' }[s]} font-bold">${s}</span>` : '';
const idKry = k => encodeURIComponent(k.id.replace(':', '~'));
function halamanKaryawan(el, param) {
  const id = decodeURIComponent(param).replace('~', ':'), kelola = punyaIzin('karyawan.kelola'), k = 'karyawan:' + param;
  if (cangkang(el, k, `<div class="${id ? 'max-lg:hidden' : ''}">${kepalaHalaman('Data karyawan', kelola ? 'Profil amil dan catatan pelanggaran.' : 'Dikelola SPV SDM. Pimpinan hanya membaca.', kelola ? `<button type="button" class="tombol utama" data-aksi="ubahKaryawan" data-id="">${ikon('plus')}Tambah karyawan</button>` : '')}</div><div class="grid grid-cols-1 items-start gap-5 lg:grid-cols-[380px_1fr]"><section class="kaca p-4 ${id ? 'max-lg:hidden' : ''}"><div class="grid grid-cols-2 gap-3"><div><label class="label" for="cariK">Cari</label><input class="input" id="cariK" type="search" autocomplete="off" placeholder="Nama atau bidang" value="${esc(KR.q)}"></div><div><label class="label" for="stK">Status</label><select class="input" id="stK">${['', 'Aktif', 'Cuti', 'Nonaktif', 'SP'].map(s => `<option value="${s}" ${KR.status === s ? 'selected' : ''}>${{ '': 'Semua', SP: 'Punya SP' }[s] ?? s}</option>`).join('')}</select></div></div><div data-daftar class="mt-3">${kerangka(4)}</div></section><div data-profil class="${id ? '' : 'max-lg:hidden'}">${id ? kerangka(2) : `<section class="kaca">${kosong('users', 'Pilih karyawan', 'Profil dan riwayat pelanggarannya tampil di sini.')}</section>`}</div></div>`))
    el.firstElementChild.addEventListener('input', e => { if (e.target.id === 'cariK') KR.q = e.target.value; else if (e.target.id === 'stK') KR.status = e.target.value; else return; gambarKaryawan(el, SWR.baca('karyawan'), id); });
  swr('karyawan', 'karyawan.daftar', d => { if (diHalaman(el, k)) gambarKaryawan(el, d, id); }, p => { if (diHalaman(el, k)) $('[data-daftar]', el).innerHTML = gagalMuat(p); }, 15000);
}
function gambarKaryawan(el, d, id) {
  if (!d) return;
  const q = KR.q.trim().toLowerCase(), isi = d.filter(k => (!q || [k.nama, k.bidang, k.jabatan].join(' ').toLowerCase().includes(q)) && (!KR.status || (KR.status === 'SP' ? k.sp : k.status === KR.status)));
  $('[data-daftar]', el).innerHTML = isi.length ? `<p class="px-2 pb-1 text-[13px] text-redup">${isi.length} orang</p><ul class="space-y-1 lg:max-h-[62dvh] lg:overflow-y-auto">${isi.map(k => `<li><a href="#/karyawan/${idKry(k)}" class="flex items-center gap-3 rounded-kontrol border-2 px-3 py-2.5 transition ${k.id === id ? 'border-zamrud bg-mint' : 'border-transparent hover:bg-white/80'}" ${k.id === id ? 'aria-current="true"' : ''}><span class="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-mint text-xs font-bold text-zamrud-hutan">${inisial(k.nama)}</span><span class="min-w-0 flex-1"><b class="block break-words font-semibold">${esc(k.nama)}</b><span class="block break-words text-[13px] text-redup">${esc(k.jabatan || k.bidang)}</span></span>${k.status === 'Aktif' ? '' : `<span class="pil pil-abu">${esc(k.status)}</span>`}${pilSp(k.sp)}</a></li>`).join('')}</ul>` : kosong('search', 'Tidak ada yang cocok', 'Coba kata lain.');
  if (!id) return;
  const k = d.find(x => x.id === id) || d.find(x => 'akun:' + x.akun === id), kelola = punyaIzin('karyawan.kelola');
  $('[data-profil]', el).innerHTML = `<a class="tombol polos -ml-4 mb-2 lg:hidden" href="#/karyawan">${ikon('arrow-left')}Kembali</a>` + (!k ? `<section class="kaca">${kosong('search', 'Tidak ditemukan', 'Data karyawan ini sudah tidak ada.')}</section>` : `<div class="space-y-5"><section class="kaca p-5"><div class="mb-3 flex flex-wrap items-center gap-4"><span class="grid h-14 w-14 shrink-0 place-items-center rounded-full bg-mint font-judul text-lg font-bold text-zamrud-hutan">${inisial(k.nama)}</span><div class="min-w-0 flex-1"><h2 class="break-words !text-xl">${esc(k.nama)}</h2><p class="mt-1 flex flex-wrap gap-2"><span class="pil ${k.status === 'Aktif' ? 'pil-hijau' : k.status === 'Cuti' ? 'pil-langit' : 'pil-abu'}">${esc(k.status)}</span>${pilSp(k.sp)}</p></div></div>
      ${barisInfo([['Jabatan', k.jabatan], ['Bidang', k.bidang], ['Peran akun', k.peran ? namaPeran(k.peran) : 'Tidak punya akun'], ['ID akun', k.akun], ['Nomor HP', k.hp], ['Mulai kerja', k.mulai && tanggal(k.mulai)], ['Terakhir masuk', k.masuk && waktu(k.masuk)], ['Catatan', k.catatan]])}${kelola ? `<button type="button" class="tombol garis mt-4 w-full sm:w-auto" data-aksi="ubahKaryawan" data-id="${esc(k.id)}">${ikon('pencil')}Ubah data</button>` : ''}</section>
    <section class="kaca p-5"><div class="mb-3 flex flex-wrap items-center justify-between gap-3"><h2>Riwayat pelanggaran</h2>${kelola ? `<button type="button" class="tombol merah" data-aksi="catatPelanggaran" data-id="${esc(k.id)}">${ikon('plus')}Catat pelanggaran</button>` : ''}</div>${k.pelanggaran.length ? `<ol class="space-y-4 border-l-2 border-garis pl-4">${k.pelanggaran.map(p => `<li class="${p.cabut ? 'opacity-70' : ''}"><p class="flex flex-wrap items-center gap-2"><b>${tanggal(p.tanggal)}</b>${pilSp(p.tingkat)}${p.cabut ? '<span class="pil pil-abu">Dicabut</span>' : ''}</p><p class="mt-1 whitespace-pre-line break-words">${esc(p.ket)}</p><p class="text-xs text-redup">Dicatat ${esc(p.oleh)}</p>${p.cabut ? `<p class="text-[13px] text-redup">Dicabut ${tanggal(hariWita(p.cabutPada))}: ${esc(p.alasan)}</p>` : kelola ? `<button type="button" class="tombol polos -ml-3" data-aksi="cabutPelanggaran" data-id="${esc(p.id)}">Cabut catatan</button>` : ''}</li>`).join('')}</ol>` : '<p class="text-redup">Tidak ada catatan pelanggaran.</p>'}</section></div>`);
}
function terapkanKaryawan(r) {
  SWR.tulis('karyawan', r.data); toast(r.message);
  const { nama, param } = rute(), id = decodeURIComponent(param).replace('~', ':');
  if (nama !== 'karyawan') return;
  // Baris yang baru dibuat berganti kunci dari akun ke nomor karyawan.
  const k = r.data.find(x => x.id === id) || r.data.find(x => 'akun:' + x.akun === id);
  if (k && k.id !== id) { history.replaceState(null, '', '#/karyawan/' + idKry(k)); halamanKaryawan($('#isi'), idKry(k)); } else gambarKaryawan($('#isi'), r.data, id);
}

// ============================================================
// PENGUMPULAN HARIAN (Bidang 1)
// ============================================================
const totalKas = r => r.tutup ?? r.siang ?? r.bawaan;
const kolomRupiah = (id, label, v, ket) => `<div><label class="label" for="${id}">${label}</label><div class="relative"><span class="pointer-events-none absolute inset-y-0 left-3.5 grid place-items-center text-redup">Rp</span><input class="input pl-11 font-judul text-lg font-bold tabular-nums" id="${id}" name="jumlah" inputmode="numeric" data-rupiah autocomplete="off" value="${v === '' || v === null || v === undefined ? '' : new Intl.NumberFormat('id-ID').format(v)}"></div>${ket ? `<p class="bantu">${ket}</p>` : ''}</div>`;
function halamanPengumpulan(el) {
  cangkang(el, 'kas', `${kepalaHalaman('Pengumpulan', 'Total uang masuk harian. Dicatat dua kali: tengah hari dan penutupan 15.30.', `<button type="button" class="tombol garis" data-aksi="csvKas">${ikon('download')}Unduh Excel</button>`)}<div data-isi>${kerangka(3)}</div>`);
  swr('kas', 'pengumpulan.daftar', d => { if (diHalaman(el, 'kas')) gambarKas(el, d); }, p => { if (diHalaman(el, 'kas')) $('[data-isi]', el).innerHTML = `<section class="kaca">${gagalMuat(p)}</section>`; }, 15000);
}
function gambarKas(el, d) {
  const w = $('[data-isi]', el), isi = d.boleh.input, r = d.baris.find(x => x.tanggal === d.hari) || { bawaan: 0, siang: null, tutup: null, catatan: '' }, tertinggal = isi && d.baris.find(x => x.tanggal < d.hari && x.tanggal >= geserHari(d.hari, -14) && x.tutup === null), besok = d.baris.find(x => x.tanggal === d.besok), bulan = d.baris.filter(x => x.tanggal.slice(0, 7) === d.hari.slice(0, 7) && x.tanggal <= d.hari).reduce((n, x) => n + totalKas(x), 0);
  // Angka yang sedang diketik tidak ditimpa penyegaran otomatis.
  if (w.contains(document.activeElement) && document.activeElement.value) return;
  const form = (sesi, judul, label, v, ket, tombol, tgl = '') => `<form class="space-y-3" data-sesi="${sesi}" data-tanggal="${tgl}" novalidate><h3 class="font-semibold">${judul}</h3>${kolomRupiah('rp-' + sesi + tgl, label, v, ket)}${kotakGalat}<button type="submit" class="tombol ${sesi === 'siang' ? 'garis' : 'utama'} w-full">${tombol}</button></form>`;
  w.innerHTML = `<section class="mb-5 grid grid-cols-2 gap-3 md:gap-4 lg:grid-cols-3">${kartuAngka('coins', 'bg-mint text-zamrud-tua', 'Masuk hari ini', `<span class="text-xl md:text-3xl">${rupiah(totalKas(r))}</span>`, r.tutup !== null ? 'sudah ditutup' : r.siang !== null ? 'sampai tengah hari' : totalKas(r) ? 'susulan kemarin' : 'belum dicatat')}${kartuAngka('calendar-days', 'bg-teal-50 text-teal-800', 'Bulan ini', `<span class="text-xl md:text-3xl">${rupiah(bulan)}</span>`, 'sampai hari ini')}</section>
    ${tertinggal ? `<section class="kaca mb-5 border-l-4 !border-l-red-600 p-5"><p class="mb-3 font-semibold text-red-800">${tanggal(tertinggal.tanggal)} belum ditutup</p><div class="max-w-md">${form('tutup', '', 'Total sehari penuh', '', tertinggal.siang === null ? '' : 'Tengah hari tercatat ' + rupiah(tertinggal.siang), 'Tutup hari itu', tertinggal.tanggal)}</div></section>` : ''}
    <div class="grid grid-cols-1 items-start gap-5 ${isi ? 'lg:grid-cols-[360px_1fr]' : ''}">${isi ? `<section class="kaca space-y-6 p-5"><h2>${fmtTgl(d.hari, { weekday: 'long', day: 'numeric', month: 'long' })}</h2>${r.bawaan && r.tutup === null ? `<p class="rounded-kontrol bg-krem p-3 text-[13px] text-amber-950">${rupiah(r.bawaan)} masuk setelah penutupan sebelumnya. Sertakan di total hari ini.</p>` : ''}
        ${r.tutup === null ? form('siang', '1. Tengah hari', 'Total sampai tengah hari', r.siang, r.siang === null ? 'Isi 0 bila belum ada pemasukan.' : `Dicatat ${esc(r.siangOleh)}, ${jamTeks(r.siangPada)}`, r.siang === null ? 'Simpan total siang' : 'Perbaiki total siang') + `<hr class="border-garis">` + form('tutup', '2. Penutupan 15.30', 'Total sehari penuh', '', 'Termasuk yang masuk sebelum tengah hari. Setelah ditutup, angkanya terkunci.', 'Tutup hari')
          : `<p class="flex items-center gap-2 rounded-kontrol bg-mint p-3 text-[13px] font-medium text-zamrud-hutan">${ikon('lock')}Ditutup ${esc(r.tutupOleh)}, ${jamTeks(r.tutupPada)}</p>${form('susulan', 'Ada uang masuk lagi?', 'Jumlah tambahan', '', `Dicatat untuk ${tanggal(d.besok)}${besok?.bawaan ? ', sudah ada ' + rupiah(besok.bawaan) : ''}.`, 'Catat untuk hari kerja berikutnya')}`}</section>` : ''}
      <section class="kaca min-w-0 p-5"><h2 class="mb-3">Riwayat</h2>${d.baris.length ? `<div class="-mx-5 overflow-x-auto px-5"><table class="w-full min-w-[520px] text-left"><thead><tr class="border-b border-garis text-xs text-redup"><th class="py-2 pr-3 font-semibold">Tanggal</th><th class="py-2 pr-3 text-right font-semibold">Tengah hari</th><th class="py-2 pr-3 text-right font-semibold">Penutupan</th><th class="py-2 pr-3 font-semibold">Dicatat oleh</th><th></th></tr></thead><tbody class="divide-y divide-garis">${d.baris.slice(0, 60).map(x => `<tr><td class="whitespace-nowrap py-3 pr-3 font-medium">${tanggal(x.tanggal)}</td><td class="whitespace-nowrap py-3 pr-3 text-right tabular-nums">${x.siang === null ? '-' : rupiah(x.siang)}</td><td class="whitespace-nowrap py-3 pr-3 text-right font-semibold tabular-nums">${x.tutup === null ? `<span class="pil ${x.tanggal > d.hari ? 'pil-abu' : 'pil-emas'}">${x.tanggal > d.hari ? 'Bawaan ' + rupiah(x.bawaan) : 'Belum ditutup'}</span>` : rupiah(x.tutup)}</td><td class="py-3 pr-3 text-[13px] text-redup">${esc(x.tutupOleh || x.siangOleh || '-')}</td><td class="py-1 text-right">${d.boleh.koreksi && x.tutup !== null && x.tanggal >= geserHari(d.hari, -14) ? `<button type="button" class="tombol polos px-3" data-aksi="bukaKunciKas" data-tanggal="${x.tanggal}">Buka kunci</button>` : ''}</td></tr>`).join('')}</tbody></table></div>` : kosong('coins', 'Belum ada catatan', 'Total harian akan tersusun di sini.')}</section></div>`;
  w.querySelectorAll('[data-sesi]').forEach(f => f.addEventListener('submit', async e => {
    e.preventDefault();
    const s = f.dataset.sesi, t = f.elements.jumlah.value.replace(/\D/g, ''), g = $('[data-galat]', f), n = Number(t);
    g.hidden = true;
    if (!t) { g.textContent = 'Isi jumlahnya. Bila tidak ada pemasukan, isi 0.'; g.hidden = false; return; }
    if (s === 'tutup' && !await tanya('Tutup dengan ' + rupiah(n) + '?', 'Angkanya langsung terlihat Ketua dan tidak bisa diubah lagi.', 'Ya, tutup hari')) return;
    const x = await sibuk($('[type=submit]', f), 'Menyimpan...', () => api('pengumpulan.catat', { sesi: s, jumlah: n, tanggal: f.dataset.tanggal }, { tulis: true }));
    if (!x.success) { g.textContent = x.message; g.hidden = false; return; }
    terapkanKas(x);
  }));
}
function terapkanKas(r) { SWR.tulis('kas', r.data); toast(r.message); document.activeElement?.blur(); if (diHalaman($('#isi'), 'kas')) gambarKas($('#isi'), r.data); segarkanBoot(true); }

// ============================================================
// MONITOR AKTIVITAS
// ============================================================
const AK = { amil: '', bidang: '', aksi: '', dari: '', sampai: '', batas: 50 };
const teksAksi = l => l.aksi === 'BUKA_HALAMAN' ? 'membuka halaman ' + (HALAMAN[l.objek]?.nama || l.objek) : NAMA_AKSI[l.aksi] || l.aksi;
const kunciAktivitas = () => 'aktivitas:' + (AK.dari || hariIni()) + '_' + (AK.sampai || AK.dari || hariIni());
function halamanAktivitas(el) {
  if (cangkang(el, 'aktivitas', `${kepalaHalaman('Monitor aktivitas', 'Aktivitas tercatat. Amil diberi tahu pada aturan internal.', `<button type="button" class="tombol garis" data-aksi="csvAktivitas">${ikon('download')}Unduh Excel</button>`)}
    <section class="kaca mb-5 grid grid-cols-2 gap-3 p-4 lg:grid-cols-5"><div><label class="label" for="drA">Dari</label><input class="input" id="drA" type="date" max="${hariIni()}" value="${AK.dari || hariIni()}"></div><div><label class="label" for="smA">Sampai</label><input class="input" id="smA" type="date" max="${hariIni()}" value="${AK.sampai || hariIni()}"></div><div><label class="label" for="amA">Amil</label><select class="input" id="amA"></select></div><div><label class="label" for="bdA">Bidang</label><select class="input" id="bdA"></select></div><div class="max-lg:col-span-2"><label class="label" for="akA">Aksi</label><select class="input" id="akA"></select></div></section><div data-isi>${kerangka(4)}</div>`))
    el.firstElementChild.addEventListener('change', e => {
      const k = { drA: 'dari', smA: 'sampai', amA: 'amil', bdA: 'bidang', akA: 'aksi' }[e.target.id];
      if (!k) return;
      AK[k] = e.target.value; AK.batas = 50;
      if (k === 'dari' || k === 'sampai') { if ((AK.sampai || hariIni()) < AK.dari) { AK[k === 'dari' ? 'sampai' : 'dari'] = AK[k]; $('#drA', el).value = AK.dari; $('#smA', el).value = AK.sampai; } muatAktivitas(el); } else { const d = SWR.baca(kunciAktivitas()); if (d) gambarAktivitas(el, d); }
    });
  muatAktivitas(el);
}
function muatAktivitas(el) {
  const k = kunciAktivitas();
  if (!SWR.baca(k)) $('[data-isi]', el).innerHTML = kerangka(4);
  swr(k, 'aktivitas.daftar', d => { if (diHalaman(el, 'aktivitas') && k === kunciAktivitas()) gambarAktivitas(el, d); }, p => { if (diHalaman(el, 'aktivitas') && k === kunciAktivitas()) $('[data-isi]', el).innerHTML = `<section class="kaca">${gagalMuat(p)}</section>`; }, 15000, { dari: AK.dari || hariIni(), sampai: AK.sampai || AK.dari || hariIni() });
}
const saringAktivitas = d => d.baris.filter(l => (!AK.amil || l.a === AK.amil) && (!AK.bidang || l.bidang === AK.bidang) && (!AK.aksi || l.aksi === AK.aksi));
function gambarAktivitas(el, d) {
  const isiOpsi = (id, pertama, isi, v) => { const s = $(id, el); s.innerHTML = `<option value="">${pertama}</option>` + isi.map(([k, t]) => `<option value="${esc(k)}">${esc(t)}</option>`).join(''); s.value = v; if (s.selectedIndex < 0) s.value = ''; }, unik = k => [...new Set(d.baris.map(l => l[k]))].filter(Boolean).sort();
  isiOpsi('#amA', 'Semua amil', d.amil.map(a => [a.id, a.nama]), AK.amil); isiOpsi('#bdA', 'Semua bidang', unik('bidang').map(b => [b, b]), AK.bidang); isiOpsi('#akA', 'Semua aksi', unik('aksi').map(a => [a, a === 'BUKA_HALAMAN' ? 'membuka halaman' : NAMA_AKSI[a] || a]), AK.aksi);
  const isi = saringAktivitas(d), satu = kunciAktivitas().split(':')[1].split('_'), hari = satu[0] === satu[1] ? (satu[0] === hariIni() ? 'hari ini' : tanggal(satu[0])) : 'di rentang ini';
  $('[data-isi]', el).innerHTML = `<div class="grid grid-cols-1 items-start gap-5 lg:grid-cols-[1fr_340px]"><section class="kaca min-w-0 p-5"><h2>Aktivitas</h2><p class="mb-2 text-[13px] text-redup">${isi.length} catatan${d.total > d.baris.length ? `, dari ${d.total} yang terbaru. Persempit tanggalnya untuk melihat semua` : ''}</p>${isi.length ? `<ul class="divide-y divide-garis">${isi.slice(0, AK.batas).map(l => `<li class="flex flex-wrap items-center gap-x-3 gap-y-1.5 py-3"><span class="grid h-9 w-9 shrink-0 place-items-center rounded-full ${l.aksi === 'GAGAL_MASUK' ? 'bg-red-100 text-red-800' : 'bg-mint text-zamrud-hutan'} text-xs font-bold">${inisial(l.nama)}</span><div class="min-w-0 flex-1 basis-48"><p class="break-words"><b class="font-semibold">${esc(l.nama)}</b> ${esc(teksAksi(l))}${l.objek && l.aksi !== 'BUKA_HALAMAN' ? ` <span class="text-redup">(${esc(l.objek)})</span>` : ''}</p><p class="text-xs text-redup">${waktu(l.w)}</p></div>${pilJam(l.jam)}</li>`).join('')}</ul>${isi.length > AK.batas ? '<button type="button" class="tombol garis mt-3 w-full" data-aksi="lebihAktivitas">Tampilkan lebih banyak</button>' : ''}` : kosong('activity', 'Belum ada aktivitas', 'Tidak ada catatan yang cocok.')}</section>
    <div class="space-y-5"><section class="kaca p-5"><h2 class="mb-1">Paling aktif</h2><p class="mb-4 text-[13px] text-redup">Jumlah pekerjaan ${hari}, tanpa menghitung masuk dan membuka halaman</p>${d.top.length ? batangDatar(d.top.map(t => ({ nama: t.nama, n: t.n, teks: String(t.n), tip: `${t.nama}\n${t.n} aktivitas` }))) : '<p class="text-redup">Belum ada.</p>'}</section>
      <section class="kaca p-5"><h2 class="mb-3">Belum masuk ${hari} (${d.belum.length})</h2>${d.belum.length ? `<ul class="max-h-80 space-y-2 overflow-y-auto">${d.belum.map(a => `<li class="flex items-center gap-3"><span class="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-slate-100 text-[11px] font-bold text-slate-700">${inisial(a.nama)}</span><span class="min-w-0"><b class="block break-words font-medium">${esc(a.nama)}</b><span class="text-xs text-redup">${esc(namaPeran(a.peran))}</span></span></li>`).join('')}</ul>` : '<p class="text-redup">Semua amil sudah masuk.</p>'}</section></div></div>`;
}

// ============================================================
// PENGATURAN: KATEGORI DAN HARI KERJA
// ============================================================
function panelTugas(el) {
  const lukis = d => {
    if (!el.isConnected) return;
    const h = d.kalender;
    el.innerHTML = `<div class="grid grid-cols-1 items-start gap-5 lg:grid-cols-2"><section class="kaca p-5"><div class="mb-2 flex flex-wrap items-center justify-between gap-3"><h2>Kategori aktivitas</h2><button type="button" class="tombol utama" data-kategori="">${ikon('plus')}Tambah</button></div><ul class="divide-y divide-garis">${d.kategori.map(k => `<li class="flex items-center gap-3 py-3"><span class="min-w-0 flex-1"><b class="break-words font-semibold">${esc(k.nama)}</b> ${k.aktif ? '' : '<span class="pil pil-abu">Nonaktif</span>'}</span><button type="button" class="tombol garis" data-kategori="${esc(k.id)}">Ubah</button></li>`).join('')}</ul></section>
      <form class="kaca space-y-4 p-5" data-kalender novalidate><div><h2>Hari kerja</h2><p class="mt-1 text-[13px] text-redup">Proker harian dan pengingat 12.00 hanya berjalan di hari kerja.</p></div><div class="flex flex-wrap gap-2">${[[1, 'Sen'], [2, 'Sel'], [3, 'Rab'], [4, 'Kam'], [5, 'Jum'], [6, 'Sab'], [0, 'Min']].map(([v, t]) => `<label class="flex min-h-[44px] cursor-pointer items-center rounded-full border-2 border-garis bg-white px-4 text-[13px] font-semibold text-redup has-[:checked]:border-zamrud has-[:checked]:bg-mint has-[:checked]:text-zamrud-hutan has-[:focus-visible]:outline has-[:focus-visible]:outline-[3px] has-[:focus-visible]:outline-zamrud"><input type="checkbox" class="sr-only" name="hari" value="${v}" ${h.hari.includes(v) ? 'checked' : ''}>${t}</label>`).join('')}</div>
        <div><label class="label" for="tglLibur">Tanggal libur</label><div class="flex gap-2"><input class="input" id="tglLibur" type="date"><button type="button" class="tombol garis" data-tambah-libur>Tambah</button></div><ul class="mt-3 flex flex-wrap gap-2" data-libur></ul></div>${kotakGalat}<button type="submit" class="tombol utama w-full">Simpan hari kerja</button></form></div>`;
    const f = $('form', el); let libur = [...h.libur];
    const lb = () => { $('[data-libur]', f).innerHTML = libur.sort().map(t => `<li class="pil pil-merah !py-0 !pr-0">${tanggal(t)}<button type="button" class="grid h-9 w-9 place-items-center" data-buang-libur="${t}" aria-label="Hapus ${tanggal(t)}">${ikon('x', 'h-4 w-4')}</button></li>`).join('') || '<li class="text-[13px] text-redup">Belum ada tanggal libur.</li>'; };
    lb();
    f.addEventListener('click', e => { const b = e.target.closest('[data-buang-libur]'), i = $('#tglLibur', f); if (b) libur = libur.filter(t => t !== b.dataset.buangLibur); else if (e.target.closest('[data-tambah-libur]') && i.value) { if (!libur.includes(i.value)) libur.push(i.value); i.value = ''; } else return; lb(); });
    pasangForm(f, 'Menyimpan...', () => api('kalender.simpan', { hari: new FormData(f).getAll('hari').map(Number), libur }, { tulis: true }), r => { SWR.tulis('aturanTugas', r.data); SWR.basi('agenda'); toast(r.message); });
  };
  el.addEventListener('click', e => {
    const b = e.target.closest('[data-kategori]');
    if (!b) return;
    const k = SWR.baca('aturanTugas').kategori.find(x => x.id === b.dataset.kategori) || { aktif: true };
    const d = bukaDialog(k.id ? 'Ubah kategori' : 'Tambah kategori', `<form class="space-y-4" novalidate>${kotakGalat}<div><label class="label" for="namaKat">Nama kategori</label><input class="input" id="namaKat" name="nama" maxlength="40" autocomplete="off" value="${esc(k.nama)}"></div>${sakelar('aktif', 'Aktif', 'Bisa dipilih di tugas baru', k.aktif)}<button class="tombol utama w-full" type="submit">Simpan</button></form>`, 'kecil');
    pasangForm($('form', d), 'Menyimpan...', v => api('kategori.simpan', { id: k.id, nama: v.nama, aktif: !!v.aktif }, { tulis: true }), r => { d.close(); SWR.tulis('aturanTugas', r.data); SWR.basi('tugasSemua'); toast(r.message); lukis(r.data); });
  });
  swr('aturanTugas', 'tugas.aturan', lukis, p => { el.innerHTML = gagalMuat(p); });
}

// ============================================================
// BAGIAN BERANDA
// ============================================================
const kartuProker = p => { const isi = Object.entries(p.jenis).filter(x => x[1][0]), nama = { Harian: 'Harian, hari ini', Mingguan: 'Mingguan, minggu ini', Bulanan: 'Bulanan, bulan ini', Tahunan: 'Tahunan, tahun ini' }; return `<section class="kaca p-5"><div class="mb-3 flex items-center justify-between gap-3"><h2>Progres proker</h2><a class="tombol polos -mr-2" href="#/statistik">Statistik</a></div>${isi.length ? `<ul class="space-y-4">${isi.map(([k, [n, s]]) => `<li><p class="mb-1.5 flex justify-between gap-3"><span class="font-medium">${nama[k]}</span><span class="tabular-nums text-redup"><b class="text-tinta">${persen(s, n)}%</b> (${s}/${n})</span></p><progress class="maju" max="${n}" value="${s}" aria-label="${nama[k]}"></progress></li>`).join('')}</ul>` : '<p class="text-redup">Belum ada proker di periode ini.</p>'}
  ${p.khusus.length ? `<h3 class="mb-1 mt-5 font-semibold">Agenda khusus</h3><ul class="divide-y divide-garis">${p.khusus.map(k => `<li class="flex items-center gap-3 py-2.5"><span class="min-w-0 flex-1"><b class="block break-words font-medium">${esc(k.judul)}</b><span class="text-[13px] text-redup">${k.selesai} dari ${k.n} selesai</span></span><span class="pil ${k.t < kini() ? 'pil-merah' : 'pil-emas'}">${hMin(k.t.slice(0, 10))}</span></li>`).join('')}</ul>` : ''}</section>`; };
const kartuTelat = p => p.telatN ? `<section class="kaca border-l-4 !border-l-red-600 p-5"><h2 class="mb-1">Perlu tindak lanjut (${p.telatN})</h2><ul class="divide-y divide-garis">${p.telat.map(t => `<li class="flex items-center gap-3 py-3"><a href="#/tugas/${esc(t.id)}" class="min-w-0 flex-1"><b class="block break-words font-semibold">${esc(t.judul)}</b><span class="text-[13px] text-redup">${esc(t.nama)}, ${teksTenggat({ s: '', t: t.t })}</span></a><button type="button" class="tombol merah px-3" data-aksi="ingatkanTugas" data-id="${esc(t.id)}">Tegur</button></li>`).join('')}</ul><a class="tombol polos mt-1 w-full" href="#/statistik">Lihat semua di statistik</a></section>` : '';

const AKSI_KINERJA = {
  jadwalkanMonev: () => formJadwalMonev(false),
  monevSpontan: () => formJadwalMonev(true),
  ubahMonev: b => formUbahMonev(b.dataset.id),
  mulaiMonev: b => formMonev(b.dataset.id),
  riwayatMonev: b => riwayatMonev(b.dataset.id),
  csvStatistik() { const d = SWR.baca(kunciStat()), [a, b] = batasRentang(); if (d) unduhCsv(`Statistik kinerja ${a} sampai ${b}`, ['Nama', 'Bidang', 'Jatuh tempo', 'Selesai', 'Tepat waktu', 'Terlambat', 'Menggantung', 'Luar jam kerja', 'Selesai (%)', 'Tepat waktu (%)'], saringStat(d).map(x => [x.nama, x.bidang, x.n, x.selesai, x.tepat, x.telat, x.gantung, x.luar, persen(x.selesai, x.n), persen(x.tepat, x.n)])); },
  ubahKaryawan(b) {
    const k = (SWR.baca('karyawan') || []).find(x => x.id === b.dataset.id) || { status: 'Aktif' };
    const d = bukaDialog(k.id ? 'Ubah data karyawan' : 'Tambah karyawan', `<form class="space-y-4" novalidate>${kotakGalat}${k.akun ? `<p class="rounded-kontrol bg-mint p-3 text-[13px] text-zamrud-hutan"><b>${esc(k.nama)}</b>. Nama dan peran diubah di menu Akun.</p>` : `<div><label class="label" for="nmK">Nama lengkap</label><input class="input" id="nmK" name="nama" maxlength="80" autocomplete="off" value="${esc(k.nama)}"><p class="bantu">Untuk karyawan tanpa akun. Amil yang punya akun sudah otomatis terdaftar.</p></div>`}
      <div><label class="label" for="jbK">Jabatan</label><input class="input" id="jbK" name="jabatan" maxlength="60" autocomplete="off" value="${esc(k.jabatan)}"></div><div><label class="label" for="biK">Bidang</label><input class="input" id="biK" name="bidang" maxlength="60" autocomplete="off" value="${esc(k.bidang)}"></div><div class="grid grid-cols-2 gap-4"><div><label class="label" for="ssK">Status</label><select class="input" id="ssK" name="status">${['Aktif', 'Cuti', 'Nonaktif'].map(s => `<option ${k.status === s ? 'selected' : ''}>${s}</option>`).join('')}</select></div><div><label class="label" for="mlK">Mulai kerja</label><input class="input" id="mlK" name="mulai" type="date" value="${esc(k.mulai)}"></div></div>
      <div><label class="label" for="hpK">Nomor HP</label><input class="input" id="hpK" name="hp" type="tel" inputmode="tel" maxlength="20" value="${esc(k.hp)}"></div><div><label class="label" for="ctK">Catatan</label><textarea class="input min-h-[72px]" id="ctK" name="catatan" maxlength="500">${esc(k.catatan)}</textarea></div><button type="submit" class="tombol utama w-full">Simpan</button></form>`);
    pasangForm($('form', d), 'Menyimpan...', v => api('karyawan.simpan', { ...v, id: k.id || '' }, { tulis: true }), r => { d.close(); terapkanKaryawan(r); });
  },
  catatPelanggaran(b) {
    const k = SWR.baca('karyawan').find(x => x.id === b.dataset.id), d = bukaDialog('Catat pelanggaran', `<form class="space-y-4" novalidate><p class="break-words font-semibold">${esc(k.nama)}</p>${kotakGalat}<fieldset><legend class="label">Tingkat</legend>${segmen('tingkat', [['SP1', 'SP1'], ['SP2', 'SP2'], ['SP3', 'SP3']], '')}</fieldset><div><label class="label" for="tgP">Tanggal</label><input class="input" id="tgP" name="tanggal" type="date" max="${hariIni()}" value="${hariIni()}"></div><div><label class="label" for="ktP">Keterangan</label><textarea class="input min-h-[110px]" id="ktP" name="ket" maxlength="1000"></textarea><p class="bantu">Terlihat oleh SPV SDM dan pimpinan.</p></div><button type="submit" class="tombol merah-isi w-full">Simpan catatan</button></form>`, 'kecil');
    pasangForm($('form', d), 'Menyimpan...', v => api('pelanggaran.catat', { ...v, id: k.id }, { tulis: true }), r => { d.close(); terapkanKaryawan(r); });
  },
  cabutPelanggaran(b) {
    const d = bukaDialog('Cabut catatan', `<form class="space-y-4" novalidate><p class="text-redup">Catatan tetap tersimpan sebagai riwayat, tetapi tidak dihitung lagi.</p>${kotakGalat}<div><label class="label" for="alP">Alasan</label><textarea class="input min-h-[80px]" id="alP" name="alasan" maxlength="300"></textarea></div><button type="submit" class="tombol utama w-full">Cabut catatan</button></form>`, 'kecil');
    pasangForm($('form', d), 'Menyimpan...', v => api('pelanggaran.cabut', { id: b.dataset.id, alasan: v.alasan }, { tulis: true }), r => { d.close(); terapkanKaryawan(r); });
  },
  bukaKunciKas(b) {
    const d = bukaDialog('Buka kunci ' + tanggal(b.dataset.tanggal), `<form class="space-y-4" novalidate><p class="text-redup">Hari itu harus ditutup lagi setelah angkanya diperbaiki. Pembukaan kunci tercatat.</p>${kotakGalat}<div><label class="label" for="alK">Alasan</label><textarea class="input min-h-[80px]" id="alK" name="alasan" maxlength="300"></textarea></div><button type="submit" class="tombol utama w-full">Buka kunci</button></form>`, 'kecil');
    pasangForm($('form', d), 'Memproses...', v => api('pengumpulan.buka', { tanggal: b.dataset.tanggal, alasan: v.alasan }, { tulis: true }), r => { d.close(); terapkanKas(r); });
  },
  csvKas() { const d = SWR.baca('kas'); if (d) unduhCsv('Pengumpulan ' + hariIni(), ['Tanggal', 'Tengah hari', 'Penutupan', 'Dicatat tengah hari', 'Ditutup oleh', 'Catatan'], d.baris.filter(x => x.tanggal <= d.hari).map(x => [x.tanggal, x.siang ?? '', x.tutup ?? '', x.siangOleh, x.tutupOleh, x.catatan])); },
  lebihAktivitas() { AK.batas += 100; gambarAktivitas($('#isi'), SWR.baca(kunciAktivitas())); },
  csvAktivitas() { const d = SWR.baca(kunciAktivitas()); if (d) unduhCsv('Aktivitas ' + kunciAktivitas().split(':')[1].replace('_', ' sampai '), ['Waktu', 'Amil', 'Bidang', 'Aksi', 'Objek', 'Jam kerja'], saringAktivitas(d).map(l => [l.w.slice(0, 16).replace('T', ' '), l.nama, l.bidang, teksAksi(l), l.aksi === 'BUKA_HALAMAN' ? '' : l.objek, l.jam ? 'Dalam' : 'Luar'])); }
};
