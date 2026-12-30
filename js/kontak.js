/* SISBARINTAK - kontak.js: daftar kontak (CRM) dan blast WhatsApp. */
'use strict';

const LEMBAGA = 'BAZNAS Kabupaten Berau';
const STATUS_KONTAK = [['', 'Semua status'], ['siap', 'Bisa dikirimi'], ['belumCek', 'Belum dicek WhatsApp'], ['bukanWA', 'Tidak punya WhatsApp'], ['tanpaNomor', 'Tanpa nomor yang benar'], ['ganda', 'Nomor ganda'], ['stop', 'Tidak mau dikirimi']];
const SEGMEN_MANUAL = ['Muzakki', 'Mitra', 'Lainnya'];
const PIL_SEGMEN = { Mustahiq: 'pil-hijau', Pemohon: 'pil-emas', Muzakki: 'pil-nila', Mitra: 'pil-langit', Amil: 'pil-tosca', Lainnya: 'pil-abu' };
const kontakBaru = akun => ({ akun, segmen: '', tag: '', status: '', cari: '', hal: 1, pilih: new Map(), d: null, urut: 0, draf: null });
let KT = kontakBaru('');
const saringanKontak = () => ({ segmen: KT.segmen, tag: KT.tag, status: KT.status, cari: KT.cari.trim() });
const segmenAda = () => ['Mustahiq', 'Pemohon', 'Muzakki', 'Mitra', 'Amil', 'Lainnya'].filter(s => !['Mustahiq', 'Pemohon'].includes(s) || punyaIzin('mustahiq.lihat') || punyaIzin('pengajuan.input'));
const opsiPilih = (isi, kini) => isi.map(([v, t]) => `<option value="${esc(v)}" ${v === kini ? 'selected' : ''}>${esc(t)}</option>`).join('');

function halamanKontak(el, param) {
  if (KT.akun !== S.boot.akun.id) KT = kontakBaru(S.boot.akun.id);
  const bisa = [punyaIzin('crm.kelola') && ['kontak', 'Kontak'], punyaIzin('blast.kirim') && ['blast', 'Blast WhatsApp']].filter(Boolean), tab = (param === 'blast' && punyaIzin('blast.kirim')) || !punyaIzin('crm.kelola') ? 'blast' : 'kontak';
  el.innerHTML = `<div class="mb-5 flex flex-wrap items-center justify-between gap-3"><div><h1>Kontak</h1><p class="mt-1 text-redup">${tab === 'blast' ? 'Kirim satu pesan WhatsApp ke banyak orang, bertahap.' : 'Semua orang yang berhubungan dengan BAZNAS Berau.'}</p></div>
      ${tab === 'kontak' ? `<div class="flex gap-2"><button type="button" class="tombol garis" data-aksi="menuKontak">${ikon('ellipsis')}Lainnya</button><button type="button" class="tombol utama" data-aksi="tambahKontak">${ikon('plus')}Tambah</button></div>` : ''}</div>
    ${bisa.length > 1 ? `<div class="mb-4 inline-flex rounded-2xl border border-white/70 bg-white/50 p-1" role="tablist">${bisa.map(([k, t]) => `<a class="tab grid place-items-center" role="tab" href="#/kontak${k === 'blast' ? '/blast' : ''}" aria-selected="${k === tab}">${t}</a>`).join('')}</div>` : ''}<div id="isiKontak"></div>`;
  (tab === 'blast' ? tabBlast : tabKontak)($('#isiKontak', el));
}

// ============================================================
// DAFTAR KONTAK
// ============================================================
function tabKontak(w) {
  w.innerHTML = `<div id="kelompok" class="-mx-4 mb-4 flex gap-2 overflow-x-auto px-4 pb-1 md:mx-0 md:flex-wrap md:px-0" role="group" aria-label="Kelompok kontak"></div>
    <section class="kaca p-4 md:p-5"><div class="grid gap-3 sm:grid-cols-3"><div><label class="label" for="cariK">Cari</label><input class="input" id="cariK" type="search" autocomplete="off" placeholder="Nama, nomor, atau email" value="${esc(KT.cari)}"></div>
      <div><label class="label" for="statusK">Status</label><select class="input" id="statusK">${opsiPilih(STATUS_KONTAK, KT.status)}</select></div><div><label class="label" for="tagK">Tag</label><select class="input" id="tagK"><option value="">Semua tag</option></select></div></div>
      <div id="aksiMassal"></div><div id="daftarK" class="mt-4">${kerangka(5)}</div></section>`;
  let tunda;
  $('#cariK', w).addEventListener('input', e => { KT.cari = e.target.value; KT.hal = 1; clearTimeout(tunda); tunda = setTimeout(() => muatKontak(), 300); });
  $('#statusK', w).addEventListener('change', e => { KT.status = e.target.value; KT.hal = 1; muatKontak(); });
  $('#tagK', w).addEventListener('change', e => { KT.tag = e.target.value; KT.hal = 1; muatKontak(); });
  $('#kelompok', w).addEventListener('click', e => { const b = e.target.closest('[data-segmen]'); if (!b) return; KT.segmen = b.dataset.segmen; KT.hal = 1; if (KT.d) lukisKelompok(KT.d); muatKontak(); });
  $('#daftarK', w).addEventListener('change', e => {
    const c = e.target.closest('[data-pilih-kontak]'), semua = e.target.closest('[data-pilih-semua]');
    if (semua) KT.d.baris.forEach(k => semua.checked ? KT.pilih.set(k.id, k.nama) : KT.pilih.delete(k.id));
    else if (c) c.checked ? KT.pilih.set(c.value, c.dataset.nama) : KT.pilih.delete(c.value);
    lukisPilihan();
  });
  const awal = !KT.segmen && !KT.tag && !KT.status && !KT.cari && KT.hal === 1 && SWR.baca('kontak');
  if (awal) { KT.d = awal; lukisKontak(awal); }
  muatKontak();
}
async function muatKontak() {
  const urut = ++KT.urut, saring = saringanKontak(), polos = !Object.values(saring).some(Boolean) && KT.hal === 1, r = await api('crm.daftar', { ...saring, hal: KT.hal });
  if (urut !== KT.urut || !$('#daftarK')) return;
  if (!r.success) { if (!KT.d) $('#daftarK').innerHTML = gagalMuat(r.message); else toast(r.message, 'gagal'); return; }
  if (polos) SWR.tulis('kontak', r.data);
  KT.d = r.data; KT.hal = r.data.hal;
  lukisKontak(r.data);
}
function lukisKelompok(d) {
  const w = $('#kelompok');
  if (w) w.innerHTML = [['', 'Semua', d.total]].concat(Object.entries(d.segmen).map(([s, n]) => [s, s, n])).map(([v, t, n]) => `<button type="button" class="cip" data-segmen="${v}" aria-pressed="${v === KT.segmen}">${t}<span class="ml-1.5 tabular-nums opacity-75">${n}</span></button>`).join('');
}
const statusWa = k => !k.hp ? '<span class="pil pil-abu">Tanpa nomor</span>' : k.stop ? '<span class="pil pil-merah">Tidak mau dikirimi</span>' : k.wa === 'Terdaftar' ? '<span class="pil pil-hijau">Ada WhatsApp</span>' : k.wa ? '<span class="pil pil-merah">Tidak ada WhatsApp</span>' : '';
function lukisKontak(d) {
  const w = $('#daftarK');
  if (!w) return;
  lukisKelompok(d);
  $('#tagK').innerHTML = opsiPilih([['', 'Semua tag']].concat(Object.entries(d.tag).sort().map(([t, n]) => [t, `${t} (${n})`])), KT.tag);
  $('#statusK').innerHTML = opsiPilih(STATUS_KONTAK.map(([v, t]) => [v, v ? `${t} (${d.angka[v]})` : t]), KT.status);
  const saring = Object.values(saringanKontak()).some(Boolean);
  w.innerHTML = d.baris.length ? `<div class="flex items-center gap-1 border-b border-garis pb-1"><label class="grid h-11 w-11 shrink-0 cursor-pointer place-items-center"><input type="checkbox" class="h-5 w-5 accent-emerald-700" data-pilih-semua aria-label="Pilih semua di halaman ini"></label><p class="text-[13px] text-redup">${d.cocok} kontak${d.akhir > 1 ? `, halaman ${d.hal} dari ${d.akhir}` : ''}</p></div>
    <ul class="divide-y divide-garis">${d.baris.map(k => `<li class="flex items-center gap-1"><label class="grid h-11 w-11 shrink-0 cursor-pointer place-items-center"><input type="checkbox" class="h-5 w-5 accent-emerald-700" data-pilih-kontak value="${esc(k.id)}" data-nama="${esc(k.nama)}" aria-label="Pilih ${esc(k.nama)}"></label>
      <button type="button" class="grid min-w-0 flex-1 gap-x-4 gap-y-1 rounded-kontrol px-2 py-3 text-left transition hover:bg-white/80 md:grid-cols-[1.4fr_1fr_1.2fr]" data-aksi="bukaKontak" data-id="${esc(k.id)}"><span class="min-w-0"><b class="block break-words font-semibold">${esc(k.nama)}</b>${k.info ? `<span class="block break-words text-[13px] text-redup">${esc(k.info)}</span>` : ''}</span>
      <span class="min-w-0 break-words tabular-nums md:self-center">${esc(k.hp || k.email || '')}</span><span class="flex flex-wrap items-center gap-1.5 md:justify-end"><span class="pil ${PIL_SEGMEN[k.segmen]}">${esc(k.segmen)}</span>${statusWa(k)}${k.ganda ? '<span class="pil pil-jingga">Nomor ganda</span>' : ''}${k.tag.map(t => `<span class="pil pil-abu">${esc(t)}</span>`).join('')}</span></button></li>`).join('')}</ul>
    ${d.akhir > 1 ? `<div class="mt-3 flex justify-between gap-2"><button type="button" class="tombol garis" data-aksi="halKontak" data-hal="${d.hal - 1}" ${d.hal === 1 ? 'disabled' : ''}>Sebelumnya</button><button type="button" class="tombol garis" data-aksi="halKontak" data-hal="${d.hal + 1}" ${d.hal === d.akhir ? 'disabled' : ''}>Berikutnya</button></div>` : ''}`
    : saring ? kosong('search', 'Tidak ada yang cocok', 'Coba kata lain atau ubah saringannya.') : kosong('contact', 'Belum ada kontak', 'Mustahiq dan amil masuk sendiri. Muzakki dan mitra bisa ditambah atau diimpor.', '<button type="button" class="tombol garis" data-aksi="sinkronKontak">Ambil dari data aplikasi</button>');
  lukisPilihan();
}
function lukisPilihan() {
  const w = $('#aksiMassal'), n = KT.pilih.size;
  if (!w) return;
  document.querySelectorAll('[data-pilih-kontak]').forEach(c => { c.checked = KT.pilih.has(c.value); });
  const semua = $('[data-pilih-semua]'), kini = KT.d?.baris.filter(k => KT.pilih.has(k.id)).length;
  if (semua) { semua.checked = kini === KT.d.baris.length; semua.indeterminate = kini > 0 && !semua.checked; }
  w.innerHTML = n ? `<div class="mt-4 flex flex-wrap items-center gap-2 rounded-kontrol bg-mint p-3"><p class="mr-auto font-semibold text-zamrud-hutan">${n} dipilih</p>${punyaIzin('blast.kirim') ? '<a class="tombol utama px-3" href="#/kontak/blast" data-aksi="blastPilihan">Kirim blast</a>' : ''}<button type="button" class="tombol garis px-3" data-aksi="massalKontak">Ubah sekaligus</button><button type="button" class="tombol polos px-3" data-aksi="lepasPilihan">Batal pilih</button></div>` : '';
}
/** Setelah ada perubahan: daftar dibaca ulang tanpa mengubah saringan yang sedang dipakai. */
function kontakBerubah() { SWR.basi('kontak'); if ($('#daftarK')) muatKontak(); }

// ============================================================
// SATU KONTAK
// ============================================================
const isiFormKontak = (k = {}) => `<div><label class="label" for="namaK">Nama</label><input class="input" id="namaK" name="nama" maxlength="80" autocomplete="off" value="${esc(k.nama)}"></div>
  <div><label class="label" for="hpK">Nomor WhatsApp</label><input class="input" id="hpK" name="hp" type="tel" inputmode="tel" maxlength="20" autocomplete="off" placeholder="081234567890" value="${esc(k.hp)}"></div>
  <div><label class="label" for="emailK">Email <span class="font-normal text-redup">(opsional)</span></label><input class="input" id="emailK" name="email" type="email" maxlength="100" autocomplete="off" value="${esc(k.email)}"></div>
  <div><label class="label" for="segmenK">Kelompok</label><select class="input" id="segmenK" name="segmen">${opsiPilih([['', 'Pilih']].concat(SEGMEN_MANUAL.map(s => [s, s])), k.segmen)}</select></div>`;
const isiLainKontak = (k = {}) => `<div><label class="label" for="tagsK">Tag <span class="font-normal text-redup">(pisahkan dengan koma)</span></label><input class="input" id="tagsK" name="tag" maxlength="320" autocomplete="off" placeholder="donatur rutin, ramadan" value="${esc((k.tag || []).join(', '))}"></div>
  <div><label class="label" for="catatanK">Catatan</label><textarea class="input min-h-[72px]" id="catatanK" name="catatan" maxlength="1000">${esc(k.catatan)}</textarea></div>${sakelar('stop', 'Tidak mau dikirimi blast', 'Kabar tentang pengajuannya sendiri tetap dikirim', k.stop)}`;
const bacaFormKontak = v => ({ nama: v.nama, hp: v.hp, email: v.email, segmen: v.segmen, tag: v.tag.split(','), catatan: v.catatan, stop: !!v.stop });
const IKON_RIWAYAT = { Telepon: 'phone', WhatsApp: 'message-circle', Kunjungan: 'map-pin', Catatan: 'pencil', Blast: 'megaphone', 'Kabar otomatis': 'bell' };

async function bukaKontak(id) {
  const d = bukaDialog('Kontak', `<div data-isi-kontak>${kerangka(4)}</div>`), w = $('[data-isi-kontak]', d), r = await api('crm.detail', { id });
  if (!d.isConnected) return;
  if (!r.success) { w.innerHTML = kosong('circle-alert', 'Tidak bisa dibuka', r.message); return; }
  lukisDetailKontak(d, w, r.data);
}
function lukisDetailKontak(d, w, k) {
  $('h2', d).textContent = k.nama;
  const manual = k.sumber === 'manual', lagi = r => { toast(r.message); kontakBerubah(); if (d.isConnected) lukisDetailKontak(d, w, r.data); };
  w.innerHTML = `<div class="mb-4 flex flex-wrap items-center gap-1.5"><span class="pil ${PIL_SEGMEN[k.segmen]}">${esc(k.segmen)}</span>${statusWa(k)}</div>
    ${k.hp ? `<div class="mb-4 grid grid-cols-2 gap-2"><a class="tombol garis" href="https://wa.me/62${esc(k.hp.slice(1))}" target="_blank" rel="noopener">${ikon('message-circle')}WhatsApp</a><a class="tombol garis" href="tel:${esc(k.hp)}">${ikon('phone')}Telepon</a></div>` : ''}
    ${k.kembar.length ? `<div class="mb-4 rounded-kontrol bg-krem p-3"><p class="font-semibold text-amber-950">Nomor ini juga dipakai</p><ul class="mt-1 list-disc pl-5 text-[13px] text-amber-950">${k.kembar.map(x => `<li>${esc(x.nama)} (${esc(x.segmen)}${x.info ? ', ' + esc(x.info) : ''})</li>`).join('')}</ul><button type="button" class="tombol garis mt-3 w-full" data-gabung>Jadikan satu dengan ${esc(k.nama)}</button></div>` : ''}
    <form class="space-y-4" novalidate data-form-kontak>${kotakGalat}${manual ? isiFormKontak(k) : `${barisInfo([['Nomor', k.hp], ['Email', k.email], ['Keterangan', k.info]])}<p class="bantu">Nama dan nomor diubah di data asalnya, lalu ikut berubah di sini.</p>`}${isiLainKontak(k)}<button class="tombol utama w-full" type="submit">Simpan</button></form>
    <h3 class="mb-2 mt-6 font-semibold">Riwayat</h3><form class="space-y-3 rounded-kontrol border border-garis bg-white/70 p-3" novalidate data-form-interaksi>${kotakGalat}<div class="grid grid-cols-[130px_1fr] gap-2"><div><label class="sr-only" for="jenisI">Jenis</label><select class="input" id="jenisI" name="jenis"><option>Telepon</option><option>WhatsApp</option><option>Kunjungan</option><option>Catatan</option></select></div><div><label class="sr-only" for="isiI">Ringkasan</label><input class="input" id="isiI" name="isi" maxlength="1000" autocomplete="off" placeholder="Apa hasilnya?"></div></div><button class="tombol garis w-full" type="submit">Catat</button></form>
    ${k.riwayat.length ? `<ul class="mt-2 divide-y divide-garis">${k.riwayat.map(i => `<li class="flex gap-3 py-3"><span class="mt-0.5 text-zamrud-tua">${ikon(IKON_RIWAYAT[i.jenis] || 'info')}</span><div class="min-w-0"><p class="break-words">${esc(i.isi)}</p><p class="text-xs text-redup">${esc(i.jenis)}${i.oleh ? ', ' + esc(i.oleh) : ''}, ${waktu(i.waktu)}</p></div></li>`).join('')}</ul>` : '<p class="mt-3 text-redup">Belum ada riwayat.</p>'}
    ${manual ? `<button type="button" class="tombol merah mt-4 w-full" data-hapus-kontak>${ikon('trash-2')}Hapus kontak</button>` : ''}`;
  pasangForm($('[data-form-kontak]', w), 'Menyimpan...', v => api('crm.simpan', { id: k.id, ...bacaFormKontak(v) }, { tulis: true }), lagi);
  pasangForm($('[data-form-interaksi]', w), 'Menyimpan...', v => api('crm.interaksi', { id: k.id, ...v }, { tulis: true }), lagi);
  $('[data-gabung]', w)?.addEventListener('click', async e => {
    const b = e.currentTarget;
    if (!await tanya('Jadikan satu kontak?', `Tag, catatan, dan riwayat ${k.kembar.map(x => x.nama).join(', ')} pindah ke ${k.nama}. Data mustahiq dan akunnya tidak berubah.`, 'Jadikan satu')) return;
    const r = await sibuk(b, 'Menggabung...', () => api('crm.gabung', { id: k.id, lain: k.kembar.map(x => x.id) }, { tulis: true }));
    if (r) r.success ? lagi(r) : toast(r.message, 'gagal');
  });
  $('[data-hapus-kontak]', w)?.addEventListener('click', async e => {
    const b = e.currentTarget;
    if (!await tanya('Hapus ' + k.nama + '?', 'Kontak dan catatannya hilang dan tidak bisa dikembalikan.', 'Hapus', true)) return;
    const r = await sibuk(b, 'Menghapus...', () => api('crm.massal', { ids: [k.id], aksi: 'hapus' }, { tulis: true }));
    if (!r) return;
    toast(r.message, r.success ? 'sukses' : 'gagal');
    if (r.success) { KT.pilih.delete(k.id); d.close(); kontakBerubah(); }
  });
}

// ============================================================
// IMPOR CSV
// ============================================================
/** Pemisah titik koma, koma, atau tab dikenali sendiri. Isi berkutip boleh memuat pemisah dan baris baru. */
function bacaCsv(teks) {
  teks = teks.replace(/^\ufeff/, '');
  const kepala = teks.split(/\r?\n/, 1)[0], pisah = [';', '\t', ','].sort((a, b) => kepala.split(b).length - kepala.split(a).length)[0], out = [[]];
  let sel = '', kutip = false;
  for (let i = 0; i < teks.length; i++) {
    const c = teks[i];
    if (kutip) { if (c !== '"') sel += c; else if (teks[i + 1] === '"') { sel += '"'; i++; } else kutip = false; }
    else if (c === '"' && !sel) kutip = true;
    else if (c === pisah) { out[out.length - 1].push(sel); sel = ''; }
    else if (c === '\n') { out[out.length - 1].push(sel); sel = ''; out.push([]); }
    else if (c !== '\r') sel += c;
  }
  out[out.length - 1].push(sel);
  return out.map(b => b.map(x => x.trim())).filter(b => b.some(Boolean));
}
const KOLOM_CSV = { nama: /^(nama|name)/i, hp: /^(no|nomor|hp|wa|whats|telp|telepon|phone)/i, email: /^e-?mail/i, segmen: /^(kelompok|segmen|jenis)/i, tag: /^(tag|label)/i };
function barisCsv(teks) {
  const [kepala = [], ...isi] = bacaCsv(teks), letak = Object.fromEntries(Object.entries(KOLOM_CSV).map(([k, pola]) => [k, kepala.findIndex(x => pola.test(x))]));
  if (letak.nama < 0 || (letak.hp < 0 && letak.email < 0)) return null;
  // Tanda kutip di depan nomor adalah penanda teks dari Excel, bukan bagian nomornya.
  return isi.map(b => Object.fromEntries(Object.entries(letak).map(([k, i]) => [k, i < 0 ? '' : (b[i] || '').replace(/^'/, '')]))).map(b => ({ ...b, segmen: SEGMEN_MANUAL.find(s => s.toLowerCase() === b.segmen.toLowerCase()) || '' }));
}
function imporKontak() {
  let baris = null;
  const d = bukaDialog('Impor dari Excel', `<form class="space-y-4" novalidate><ol class="list-decimal space-y-1 pl-5 text-redup"><li>Unduh contoh berkasnya, isi di Excel.</li><li>Simpan sebagai CSV.</li><li>Pilih berkasnya di bawah.</li></ol><button type="button" class="tombol garis w-full" data-contoh-csv>${ikon('download')}Unduh contoh berkas</button>
    ${kotakGalat}<div><label class="label" for="fileK">Berkas CSV</label><input class="input py-2.5" id="fileK" type="file" accept=".csv,text/csv,text/plain"></div><p data-ringkas class="rounded-kontrol bg-mint p-3 text-zamrud-hutan" hidden></p>
    <div><label class="label" for="segmenI">Kelompok bila kolomnya kosong</label><select class="input" id="segmenI" name="segmen">${opsiPilih(SEGMEN_MANUAL.map(s => [s, s]), 'Muzakki')}</select></div><div><label class="label" for="tagI">Beri tag <span class="font-normal text-redup">(opsional)</span></label><input class="input" id="tagI" name="tag" maxlength="30" autocomplete="off"></div><button class="tombol utama w-full" type="submit">Impor</button></form>`), f = $('form', d), g = $('[data-galat]', f), ket = $('[data-ringkas]', f);
  $('[data-contoh-csv]', f).addEventListener('click', () => unduhCsv('Contoh impor kontak', ['Nama', 'Nomor WhatsApp', 'Email', 'Kelompok', 'Tag'], [['Hamba Allah', '0812 3456 7890', '', 'Muzakki', 'donatur rutin'], ['Toko Berkah', '', 'toko@contoh.id', 'Mitra', '']]));
  $('#fileK', f).addEventListener('change', async e => {
    const file = e.target.files[0]; baris = null; ket.hidden = true; g.hidden = true;
    if (!file) return;
    const salah = t => { g.textContent = t; g.hidden = false; };
    if (/\.xlsx?$/i.test(file.name)) return salah('Ini masih berkas Excel. Simpan dulu sebagai CSV, lalu pilih lagi.');
    if (file.size > 3e6) return salah('Berkasnya lebih dari 3 MB. Bagi menjadi beberapa berkas.');
    baris = barisCsv(await file.text());
    if (!baris) return salah('Baris pertama harus berisi judul kolom, minimal Nama dan Nomor WhatsApp.');
    if (!baris.length) { baris = null; return salah('Berkasnya belum berisi kontak.'); }
    ket.textContent = `${baris.length} baris terbaca. Contoh: ${baris[0].nama}, ${(baris[0].hp || baris[0].email).replace(/^(62)?8/, '08')}.`; ket.hidden = false;
  });
  pasangForm(f, 'Mengimpor...', async v => {
    if (!baris) return { success: false, message: 'Pilih berkas CSV-nya dulu.' };
    const total = { masuk: 0, lewat: [], lewatN: 0 };
    for (let i = 0; i < baris.length; i += 1000) {
      const r = await api('crm.impor', { baris: baris.slice(i, i + 1000), segmen: v.segmen, tag: v.tag }, { tulis: true });
      if (!r.success) return { ...r, message: (total.masuk ? total.masuk + ' kontak sudah masuk, lalu berhenti. ' : '') + r.message };
      total.masuk += r.data.masuk; total.lewatN += r.data.lewatN; total.lewat.push(...r.data.lewat.map(x => ({ ...x, baris: x.baris + i + 1 })));
    }
    return { success: true, data: total };
  }, r => {
    d.close(); kontakBerubah();
    const x = r.data;
    if (!x.lewatN) return toast(x.masuk + ' kontak masuk.');
    bukaDialog('Hasil impor', `<p><b>${x.masuk}</b> kontak masuk, <b>${x.lewatN}</b> dilewati.</p><ul class="mt-3 divide-y divide-garis">${x.lewat.map(b => `<li class="py-2.5"><b class="font-semibold">Baris ${b.baris}${b.nama ? ', ' + esc(b.nama) : ''}</b><p class="text-[13px] text-redup">${esc(b.sebab)}</p></li>`).join('')}</ul>${x.lewatN > x.lewat.length ? `<p class="mt-2 text-[13px] text-redup">Dan ${x.lewatN - x.lewat.length} baris lain.</p>` : ''}<button type="button" class="tombol utama mt-5 w-full" data-tutup>Mengerti</button>`, 'kecil');
  });
}

// ============================================================
// BLAST WHATSAPP
// ============================================================
const drafBlast = () => ({ sumber: KT.pilih.size ? 'pilihan' : 'kelompok', segmen: [], tag: '', teks: '', hanyaWA: false, judul: '', pesan: '', batch: '20', jeda: '10-30' });
const sasaranBlast = x => ({ ...(x.sumber === 'manual' ? { sumber: 'manual', teks: x.teks } : x.sumber === 'pilihan' ? { ids: [...KT.pilih.keys()] } : { segmen: x.segmen, tag: x.tag }), hanyaWA: x.hanyaWA });
const isiPesan = (p, nama) => p.replaceAll('{nama}', nama).replaceAll('{lembaga}', LEMBAGA);
let timerBlast = 0;
function tabBlast(w) {
  const x = KT.draf ||= drafBlast();
  if (x.sumber === 'pilihan' && !KT.pilih.size) x.sumber = 'kelompok';
  w.innerHTML = `<div id="infoBlast"></div><div class="grid grid-cols-1 items-start gap-5 lg:grid-cols-[1fr_380px]"><form id="formBlast" class="kaca space-y-6 p-5" novalidate>
      <section><h2 class="mb-3">1. Penerima</h2><div class="grid gap-2 sm:grid-cols-3" role="radiogroup" aria-label="Asal penerima">${kartuPilih('sumber', 'kelompok', 'Kelompok', '', x.sumber === 'kelompok')}${KT.pilih.size ? kartuPilih('sumber', 'pilihan', 'Yang dipilih', KT.pilih.size + ' kontak', x.sumber === 'pilihan') : ''}${kartuPilih('sumber', 'manual', 'Tempel nomor', '', x.sumber === 'manual')}</div>
        <div class="mt-4 space-y-4" data-untuk="kelompok"><fieldset><legend class="label">Kelompok yang dikirimi</legend><div class="flex flex-wrap gap-2">${segmenAda().map(s => `<label class="cip cursor-pointer has-[:checked]:border-zamrud-tua has-[:checked]:bg-zamrud-tua has-[:checked]:text-white has-[:focus-visible]:outline has-[:focus-visible]:outline-[3px] has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-zamrud"><input type="checkbox" class="sr-only" name="segmen" value="${s}" ${x.segmen.includes(s) ? 'checked' : ''}>${s}</label>`).join('')}</div></fieldset>
          <div><label class="label" for="tagB">Hanya yang bertag <span class="font-normal text-redup">(opsional)</span></label><input class="input" id="tagB" name="tag" list="daftarTag" autocomplete="off" maxlength="30" value="${esc(x.tag)}"><datalist id="daftarTag">${Object.keys(SWR.baca('kontak')?.tag || {}).map(t => `<option value="${esc(t)}">`).join('')}</datalist></div></div>
        <div class="mt-4" data-untuk="manual"><label class="label" for="teksB">Satu nomor per baris, nama setelah koma</label><textarea class="input min-h-[120px]" id="teksB" name="teks" placeholder="081234567890, Bapak Ahmad">${esc(x.teks)}</textarea></div>
        <div class="mt-2">${sakelar('hanyaWA', 'Hanya nomor yang pasti ada WhatsApp', 'Nomor yang belum dicek dilewati', x.hanyaWA)}</div><div id="ringkasSasaran" class="mt-2" aria-live="polite"></div></section>
      <section class="space-y-4"><h2>2. Pesan</h2><div><label class="label" for="judulB">Judul <span class="font-normal text-redup">(catatan sendiri, tidak ikut terkirim)</span></label><input class="input" id="judulB" name="judul" maxlength="80" autocomplete="off" value="${esc(x.judul)}"></div>
        <div><div class="mb-1.5 flex flex-wrap items-end justify-between gap-2"><label class="label !mb-0" for="pesanB">Isi pesan</label><div class="flex gap-2"><button type="button" class="tombol garis px-3" data-sisip="{nama}">+ Nama</button><button type="button" class="tombol garis px-3" data-sisip="{lembaga}">+ BAZNAS</button></div></div><textarea class="input min-h-[150px]" id="pesanB" name="pesan" maxlength="1500">${esc(x.pesan)}</textarea></div>
        <div><p class="label">Yang diterima di HP</p><div class="rounded-kontrol bg-[#E5DDD5] p-4"><p id="pratinjau" class="ml-auto w-fit max-w-[90%] whitespace-pre-wrap break-words rounded-xl rounded-tr-none bg-[#DCF8C6] px-3 py-2 text-sm text-tinta"></p></div></div></section>
      <section class="space-y-4"><h2>3. Kecepatan</h2><fieldset><legend class="label">Pesan sekali kirim</legend><div class="grid grid-cols-3 gap-2">${['10', '20', '50'].map(n => kartuPilih('batch', n, n, '', x.batch === n)).join('')}</div></fieldset>
        <div><label class="label" for="jedaB">Jarak antarpesan</label><select class="input" id="jedaB" name="jeda">${opsiPilih([['30-60', 'Pelan, 30 sampai 60 detik (paling aman)'], ['10-30', 'Sedang, 10 sampai 30 detik'], ['5-10', 'Cepat, 5 sampai 10 detik']], x.jeda)}</select><p class="bantu">Terlalu cepat bisa membuat nomor BAZNAS diblokir WhatsApp.</p></div></section>
      ${kotakGalat}<button class="tombol utama w-full" type="submit">${ikon('send')}Kirim blast</button></form>
    <section class="kaca p-5"><h2 class="mb-2">Riwayat</h2><div id="daftarBlast">${kerangka(3)}</div></section></div>`;
  const f = $('#formBlast', w), e = f.elements;
  let tunda, urut = 0;
  const pratinjau = () => { const p = $('#pratinjau', f); p.textContent = isiPesan(e.pesan.value.trim(), x.contoh || 'Bapak/Ibu') || 'Tulis pesannya dulu.'; };
  const atur = () => f.querySelectorAll('[data-untuk]').forEach(b => { b.hidden = b.dataset.untuk !== x.sumber; });
  const hitung = async () => {
    const r0 = $('#ringkasSasaran', f), ada = x.sumber === 'manual' ? x.teks.trim() : x.sumber === 'pilihan' || x.segmen.length, u = ++urut;
    if (!ada) { x.siap = 0; r0.innerHTML = '<p class="text-[13px] text-redup">Pilih penerimanya dulu.</p>'; return; }
    r0.innerHTML = '<div class="kerangka h-14"></div>';
    const r = await api('blast.sasaran', sasaranBlast(x));
    if (u !== urut || !f.isConnected) return;
    if (!r.success) { x.siap = 0; r0.innerHTML = `<p class="galat">${esc(r.message)}</p>`; return; }
    const s = r.data, buang = [[s.n.tidakValid, 'nomornya salah'], [s.n.stop, 'tidak mau dikirimi'], [s.n.bukanWA, x.hanyaWA ? 'belum pasti ada WhatsApp' : 'tidak ada WhatsApp'], [s.n.ganda, 'nomornya sama']].filter(b => b[0]);
    x.siap = s.siap; x.hari = s.hari; x.contoh = s.contoh[0]?.nama; pratinjau();
    r0.innerHTML = `<div class="rounded-kontrol ${s.siap ? 'bg-mint text-zamrud-hutan' : 'bg-krem text-amber-950'} p-3"><p class="font-semibold">${s.siap ? s.siap + ' orang akan menerima pesan' : 'Tidak ada yang bisa dikirimi'}</p>${buang.length ? `<p class="text-[13px]">Dilewati: ${buang.map(b => b[0] + ' ' + b[1]).join(', ')}.</p>` : ''}${s.hari > 1 ? `<p class="text-[13px]">Perlu sekitar ${s.hari} hari, karena jatah blast ${s.jatah} pesan sehari.</p>` : ''}</div>`;
  };
  f.addEventListener('input', ev => {
    const lama = JSON.stringify(sasaranBlast(x));
    Object.assign(x, { sumber: e.sumber.value, segmen: [...f.querySelectorAll('[name=segmen]:checked')].map(c => c.value), tag: e.tag.value.trim(), teks: e.teks.value, hanyaWA: e.hanyaWA.checked, judul: e.judul.value, pesan: e.pesan.value, batch: e.batch.value, jeda: e.jeda.value });
    if (ev.target === e.pesan) pratinjau();
    atur();
    if (JSON.stringify(sasaranBlast(x)) !== lama) { clearTimeout(tunda); tunda = setTimeout(hitung, 400); }
  });
  f.addEventListener('click', ev => { const b = ev.target.closest('[data-sisip]'); if (b) { e.pesan.setRangeText(b.dataset.sisip, e.pesan.selectionStart, e.pesan.selectionEnd, 'end'); e.pesan.focus(); e.pesan.dispatchEvent(new Event('input', { bubbles: true })); } });
  f.addEventListener('submit', async ev => {
    ev.preventDefault();
    const g = $('[data-galat]', f), salah = t => { g.textContent = t; g.hidden = false; }, tombol = $('[type=submit]', f);
    g.hidden = true;
    clearTimeout(tunda); await sibuk(tombol, 'Menghitung penerima...', hitung);
    if (!x.siap) return salah('Pilih penerimanya dulu.');
    if (x.judul.trim().length < 3) return salah('Isi judulnya dulu.');
    if (x.pesan.trim().length < 10) return salah('Tulis pesannya, minimal 10 karakter.');
    if (!await tanya(`Kirim ke ${x.siap} orang?`, `Pesan dikirim bertahap${x.hari > 1 ? ' selama sekitar ' + x.hari + ' hari' : ''}, pukul 08.00 sampai 20.00. Yang sudah terkirim tidak bisa ditarik.`, 'Kirim')) return;
    const r = await sibuk(tombol, 'Memulai...', () => api('blast.buat', { ...sasaranBlast(x), judul: x.judul, pesan: x.pesan, batch: Number(x.batch), jeda: x.jeda }, { tulis: true }));
    if (!r) return;
    if (!r.success) return salah(r.message);
    KT.draf = null; KT.pilih.clear(); toast(r.message); SWR.tulis('blast', r.data);
    if (w.isConnected) { tabBlast(w); scrollTo(0, 0); }
  });
  atur(); pratinjau(); hitung();
  swr('blast', 'blast.daftar', lukisBlast, p => { const l = $('#daftarBlast', w); if (l) l.innerHTML = gagalMuat(p); }, 5000);
  jadwalBlast();
}
const PIL_BLAST = { Berjalan: 'pil-emas', Selesai: 'pil-hijau', Dihentikan: 'pil-abu' };
function lukisBlast(d) {
  const w = $('#daftarBlast'), i = $('#infoBlast');
  if (!w) return;
  i.innerHTML = d.contoh ? '<p class="mb-5 rounded-kontrol bg-krem p-3 text-amber-950">Mode contoh: blast bisa disusun, tapi tidak ada pesan yang benar-benar dikirim.</p>' : d.aktif ? '' : `<p class="mb-5 rounded-kontrol bg-krem p-3 text-amber-950">WhatsApp belum aktif, jadi blast belum bisa dikirim. ${punyaIzin('wa.kelola') ? '<a class="font-semibold underline" href="#/pengaturan">Nyalakan di Pengaturan</a>' : 'Minta admin menyalakannya di Pengaturan.'}</p>`;
  w.innerHTML = d.baris.length ? `<ul class="divide-y divide-garis">${d.baris.map(b => { const n = b.terkirim + b.gagal, jalan = b.status === 'Berjalan'; return `<li class="py-4"><div class="flex items-start justify-between gap-3"><b class="min-w-0 break-words font-semibold">${esc(b.judul)}</b><span class="pil ${PIL_BLAST[b.status]}">${esc(b.status)}</span></div><p class="mt-0.5 break-words text-[13px] text-redup">${esc(b.sasaran)}. ${esc(b.oleh)}, ${waktu(b.dibuat)}</p>
      <progress class="maju mt-3" max="${b.total}" value="${n}" aria-label="Kemajuan ${esc(b.judul)}"></progress><p class="mt-1.5 text-[13px]">${b.terkirim} dari ${b.total} terkirim${b.gagal ? `, <span class="text-red-800">${b.gagal} gagal</span>` : ''}</p>
      <div class="mt-3 flex flex-wrap gap-2">${jalan ? `<button type="button" class="tombol garis px-3" data-aksi="lanjutBlast" data-id="${esc(b.id)}">Kirim ${Math.min(b.batch, b.total - b.posisi)} berikutnya</button><button type="button" class="tombol merah px-3" data-aksi="hentiBlast" data-id="${esc(b.id)}">Hentikan</button>` : ''}<button type="button" class="tombol polos px-3" data-aksi="rincianBlast" data-id="${esc(b.id)}">Rincian</button></div></li>`; }).join('')}</ul>` : kosong('megaphone', 'Belum ada blast', 'Blast yang dikirim tercatat di sini beserta hasilnya.');
}
/** Selama ada blast berjalan dan layarnya dilihat, kemajuannya disegarkan tiap 20 detik. */
function jadwalBlast() {
  clearTimeout(timerBlast);
  timerBlast = setTimeout(async () => {
    if (!$('#daftarBlast')) return;
    if (!document.hidden && SWR.baca('blast')?.baris.some(b => b.status === 'Berjalan')) await swr('blast', 'blast.daftar', lukisBlast, () => {}, 0);
    jadwalBlast();
  }, 20000);
}
const terapkanBlast = r => { toast(r.message, r.success ? 'sukses' : r.code === 'TUNGGU' ? 'info' : 'gagal'); if (r.success) { SWR.tulis('blast', r.data); lukisBlast(r.data); SWR.basi('kontak'); } };

// ============================================================
// AKSI TOMBOL
// ============================================================
const AKSI_KONTAK = {
  bukaKontak: b => bukaKontak(b.dataset.id),
  halKontak(b) { KT.hal = Number(b.dataset.hal); muatKontak().then(() => scrollTo(0, 0)); },
  tambahKontak() {
    const d = bukaDialog('Tambah kontak', `<form class="space-y-4" novalidate>${kotakGalat}${isiFormKontak()}${isiLainKontak()}<button class="tombol utama w-full" type="submit">Simpan</button></form>`);
    pasangForm($('form', d), 'Menyimpan...', v => api('crm.simpan', bacaFormKontak(v), { tulis: true }), r => { d.close(); toast(r.message); kontakBerubah(); });
  },
  menuKontak() {
    const cek = KT.d?.cek, n = KT.d?.angka.belumCek || 0, baris = (aksi, ik, judul, ket) => `<button type="button" class="flex min-h-[60px] w-full items-center gap-3 rounded-kontrol px-3 py-2.5 text-left hover:bg-mint" data-aksi="${aksi}"><span class="text-zamrud-tua">${ikon(ik)}</span><span><b class="block font-semibold">${judul}</b><span class="text-[13px] text-redup">${ket}</span></span></button>`;
    bukaDialog('Lainnya', `<div class="-mx-2">${baris('imporKontak', 'upload', 'Impor dari Excel', 'Masukkan banyak muzakki atau mitra sekaligus')}${baris('eksporKontak', 'download', 'Unduh ke Excel', `${KT.d?.cocok ?? 0} kontak sesuai saringan sekarang`)}${baris('sinkronKontak', 'refresh-cw', 'Ambil dari data aplikasi', 'Mustahiq, pemohon, dan amil terbaru. Terakhir ' + waktu(KT.d?.sinkron))}${cek ? baris('cekKontak', 'message-circle', 'Cek nomor WhatsApp', n ? n + ' nomor belum dicek' : 'Semua nomor sudah dicek') : ''}</div>`, 'kecil');
  },
  imporKontak(b) { b.closest('dialog').close(); imporKontak(); },
  async eksporKontak(b) {
    const r = await sibuk(b, 'Menyiapkan...', () => api('crm.ekspor', saringanKontak(), { tulis: true }));
    if (!r) return;
    if (!r.success) return toast(r.message, 'gagal');
    unduhCsv('Kontak ' + hariIni(), ['Nama', 'Nomor WhatsApp', 'Email', 'Kelompok', 'Tag', 'WhatsApp', 'Tidak mau dikirimi', 'Pesan terkirim'], r.data.baris.map(k => [k.nama, k.hp && k.hp.replace(/(\d{4})(?=\d)/g, '$1 '), k.email, k.segmen, k.tag.join('; '), k.wa, k.stop ? 'Ya' : '', k.n]));
    b.closest('dialog')?.close();
  },
  async sinkronKontak(b) { const r = await sibuk(b, 'Mengambil data...', () => api('crm.sinkron', {}, { tulis: true })); if (!r) return; b.closest('dialog')?.close(); toast(r.message, r.success ? 'sukses' : 'gagal'); if (r.success) kontakBerubah(); },
  async cekKontak(b) {
    const d = b.closest('dialog');
    await sibuk(b, 'Mengecek...', async () => {
      let n = 0;
      // Lima puluh nomor sekali jalan. Berhenti bila dialog ditutup atau tidak ada kemajuan.
      while (d.isConnected) {
        const r = await api('crm.cek', {}, { lama: true });
        if (!r.success) return toast((n ? n + ' nomor sudah dicek. ' : '') + r.message, 'gagal');
        n += r.data.dicek;
        if (!r.data.sisa || !r.data.dicek) { toast(n ? n + ' nomor selesai dicek.' : 'Semua nomor sudah dicek.'); d.close(); return; }
        b.lastChild.textContent = `${n} dicek, ${r.data.sisa} lagi`;
      }
    });
    kontakBerubah();
  },
  lepasPilihan() { KT.pilih.clear(); lukisPilihan(); },
  blastPilihan() { KT.draf = { ...(KT.draf || drafBlast()), sumber: 'pilihan' }; },
  massalKontak() {
    const n = KT.pilih.size, d = bukaDialog(`Ubah ${n} kontak`, `<form class="space-y-4" novalidate>${kotakGalat}<div class="grid gap-2" role="radiogroup" aria-label="Perubahan">${kartuPilih('aksi', 'tag', 'Beri tag', '', true)}${kartuPilih('aksi', 'lepasTag', 'Lepas tag')}${kartuPilih('aksi', 'stop', 'Tidak mau dikirimi blast')}${kartuPilih('aksi', 'izinkan', 'Boleh dikirimi lagi')}${kartuPilih('aksi', 'hapus', 'Hapus', 'Hanya kontak yang ditambah sendiri')}</div><div data-nilai><label class="label" for="nilaiM">Nama tag</label><input class="input" id="nilaiM" name="nilai" maxlength="30" autocomplete="off"></div><button class="tombol utama w-full" type="submit">Terapkan</button></form>`, 'kecil'), f = $('form', d);
    f.addEventListener('change', () => { $('[data-nilai]', f).hidden = !/tag/i.test(f.elements.aksi.value); });
    pasangForm(f, 'Memproses...', async v => v.aksi === 'hapus' && !await tanya(`Hapus ${n} kontak?`, 'Kontak dan catatannya tidak bisa dikembalikan.', 'Hapus', true) ? { success: false, message: 'Tidak jadi dihapus.' } : api('crm.massal', { ids: [...KT.pilih.keys()], aksi: v.aksi, nilai: v.nilai }, { tulis: true }),
      r => { d.close(); toast(r.message); KT.pilih.clear(); kontakBerubah(); });
  },
  async lanjutBlast(b) { const r = await sibuk(b, 'Mengirim...', () => api('blast.lanjut', { id: b.dataset.id }, { lama: true })); if (r) terapkanBlast(r); },
  async hentiBlast(b) {
    if (!await tanya('Hentikan blast?', 'Yang belum terkirim tidak jadi dikirim. Blast yang dihentikan tidak bisa dilanjutkan.', 'Hentikan', true)) return;
    const r = await sibuk(b, 'Menghentikan...', () => api('blast.henti', { id: b.dataset.id }, { tulis: true })); if (r) terapkanBlast(r);
  },
  async rincianBlast(b) {
    const r = await sibuk(b, 'Membuka...', () => api('blast.detail', { id: b.dataset.id }));
    if (!r) return;
    if (!r.success) return toast(r.message, 'gagal');
    const x = r.data;
    bukaDialog(x.judul, `${barisInfo([['Penerima', x.sasaran], ['Status', x.status], ['Terkirim', x.terkirim + ' dari ' + x.total], ['Gagal', x.gagal ? String(x.gagal) : ''], ['Dibuat', x.oleh + ', ' + waktu(x.dibuat)], ['Selesai', x.selesai && waktu(x.selesai)]])}<h3 class="mb-2 mt-4 font-semibold">Pesan</h3><p class="whitespace-pre-wrap break-words rounded-kontrol bg-mint p-3">${esc(x.pesan)}</p>
      ${x.gagalBaris.length ? `<h3 class="mb-1 mt-4 font-semibold">Yang gagal</h3><ul class="divide-y divide-garis">${x.gagalBaris.map(g => `<li class="py-2.5"><b class="font-semibold">${esc(g.nama || g.hp)}</b> <span class="tabular-nums text-redup">${g.nama ? esc(g.hp) : ''}</span><p class="break-words text-[13px] text-red-800">${esc(g.sebab)}</p></li>`).join('')}</ul>` : ''}`);
  }
};
