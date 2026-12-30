/* SISBARINTAK - salur.js: pleno, tugas Bidang 2, pencairan Bidang 3, pelacakan, dan pusdata mustahiq. */
'use strict';

const SATUAN = ['', 'satu', 'dua', 'tiga', 'empat', 'lima', 'enam', 'tujuh', 'delapan', 'sembilan', 'sepuluh', 'sebelas'];
function terbilang(n) {
  const t = n < 12 ? SATUAN[n] : n < 20 ? terbilang(n - 10) + ' belas' : n < 100 ? terbilang(Math.floor(n / 10)) + ' puluh ' + terbilang(n % 10) : n < 200 ? 'seratus ' + terbilang(n - 100) : n < 1000 ? terbilang(Math.floor(n / 100)) + ' ratus ' + terbilang(n % 100)
    : n < 2000 ? 'seribu ' + terbilang(n - 1000) : n < 1e6 ? terbilang(Math.floor(n / 1000)) + ' ribu ' + terbilang(n % 1000) : n < 1e9 ? terbilang(Math.floor(n / 1e6)) + ' juta ' + terbilang(n % 1e6) : terbilang(Math.floor(n / 1e9)) + ' miliar ' + terbilang(n % 1e9);
  return t.replace(/\s+/g, ' ').trim();
}
const NAMA_JALUR = { Diantar: 'Diantar surveyor', Kantor: 'Ambil di kantor' };
const pilJalur = j => `<span class="pil ${j === 'Kantor' ? 'pil-emas' : 'pil-hijau'}">${NAMA_JALUR[j]}</span>`;
const tombolWa = (hp, teks, label) => hp ? `<a class="tombol w-full border border-[#25D366] bg-white/80 text-zamrud-hutan hover:bg-white" target="_blank" rel="noopener" href="https://wa.me/62${esc(hp.slice(1))}?text=${encodeURIComponent(teks)}">${ikon('message-circle')}${label}</a>` : '';

// ============================================================
// PLENO
// ============================================================
let plenoKini = null;
function halamanPleno(el, id) {
  const layarLebar = matchMedia('(min-width: 1024px)').matches;
  if (id && plenoKini?.id === id && $('[data-pleno]', el)) return segarkanPleno(el, id);
  plenoKini = { id };
  el.innerHTML = `<div class="mb-5 ${id ? 'max-lg:hidden' : ''}"><h1>Pleno</h1><p class="mt-1 text-redup">Bahan rapat dan keputusan bantuan. Keputusan akhir di Ketua.</p></div><div class="grid grid-cols-1 items-start gap-5 lg:grid-cols-[250px_1fr]" data-pleno><aside class="kaca p-3 ${id ? 'max-lg:hidden' : ''}"><div id="antreanPleno">${kerangka(3)}</div></aside><div id="isiPleno" class="${id ? '' : 'max-lg:hidden'}">${id ? kerangka(3) : `<section class="kaca">${kosong('gavel', 'Pilih berkas', 'Bahan rapat tampil di sini.')}</section>`}</div></div>`;
  swr('pleno', 'pleno.daftar', d => {
    if (!$('#antreanPleno', el)) return;
    gambarAntreanPleno(el, d);
    const satu = !id && layarLebar && d.find(x => x.menunggu);
    if (satu && rute().nama === 'pleno' && !rute().param) location.replace('#/pleno/' + satu.id);
  }, p => { $('#antreanPleno', el).innerHTML = gagalMuat(p); });
  if (id) swr('pleno:' + id, 'pleno.buka', d => { if (plenoKini?.id === id && el.isConnected && rute().param === id) gambarPleno(el, d); }, p => { $('#isiPleno', el).innerHTML = `<section class="kaca">${gagalMuat(p)}</section>`; }, 0, { id });
}
function gambarAntreanPleno(el, d) {
  const grup = (judul, isi) => isi.length ? `<p class="px-2 pb-1 pt-3 text-xs font-semibold text-redup">${judul} (${isi.length})</p><ul class="space-y-1.5">${isi.map(x => `<li><a href="#/pleno/${esc(x.id)}" class="block rounded-kontrol border-2 p-3 transition ${plenoKini.id === x.id ? 'border-zamrud bg-mint' : 'border-transparent hover:bg-white/80'}" ${plenoKini.id === x.id ? 'aria-current="true"' : ''}><span class="flex items-center justify-between gap-2"><span class="text-xs text-redup">${esc(x.agenda)}</span>${x.skor === null ? '' : `<b class="font-judul tabular-nums">${angka(x.skor)}</b>`}</span><b class="block break-words font-semibold">${esc(x.mustahiq)}</b><span class="mt-1 flex flex-wrap items-center gap-2 text-[13px] text-redup">${x.menunggu ? esc(x.program) : `<span class="pil ${x.keputusan === 'Dibantu' ? 'pil-hijau' : 'pil-merah'}">${esc(x.keputusan)}</span>${x.nominal ? rupiah(x.nominal) : ''}`}</span></a></li>`).join('')}</ul>` : '';
  $('#antreanPleno', el).innerHTML = d.length ? grup('Menunggu keputusan', d.filter(x => x.menunggu)) + grup('Sudah diputuskan', d.filter(x => !x.menunggu).slice(0, 30)) : kosong('gavel', 'Belum ada berkas', 'Survei yang selesai akan masuk ke sini.');
}
function segarkanPleno(el, id) {
  swr('pleno', 'pleno.daftar', d => { if ($('#antreanPleno', el)) gambarAntreanPleno(el, d); }, () => {});
  api('pleno.buka', { id }).then(r => { if (r.success && plenoKini?.id === id && $('#isiPleno', el) && JSON.stringify(r.data) !== JSON.stringify(plenoKini.d)) gambarPleno(el, r.data); });
}
function gambarPleno(el, d) {
  const b = d.berkas, s = d.survei, wadah = $('#isiPleno', el), form0 = $('#keputusan', wadah), ketik = form0 && Object.fromEntries(new FormData(form0)), x = b.lanjut?.pleno;
  plenoKini.d = d;
  wadah.innerHTML = `<a class="tombol polos -ml-4 mb-2 lg:hidden" href="#/pleno">${ikon('arrow-left')}Kembali</a><div class="mb-4 flex flex-wrap items-center gap-3"><h2 class="!text-2xl break-words">${esc(b.mustahiq.nama)}</h2>${pilStatus(b)}</div>
    <div class="grid grid-cols-1 items-start gap-5 xl:grid-cols-[1fr_320px]"><div class="space-y-5"><section class="kaca p-5"><div class="mb-3 rounded-kontrol bg-krem px-4 py-3"><p class="text-[13px] text-amber-900">Usulan nominal Waka 2</p><p class="font-judul text-2xl font-bold tabular-nums text-amber-950">${b.nominal ? rupiah(b.disposisi.find(z => z.nominal)?.nominal || b.nominal) : 'Belum ada'}</p></div>${barisInfo([['No. agenda', b.agenda], ['Program', b.program?.nama], ['Perihal', b.perihal], ['Alamat', [b.mustahiq.alamat, b.mustahiq.kelurahan, b.mustahiq.kecamatan].filter(Boolean).join(', ')], ['Pengaju', b.pengaju.nama], ['Rujukan', [b.asalRujukan, b.namaFaskes].filter(Boolean).join(', ')]])}
        ${b.disposisi.some(z => z.catatan) ? `<div class="mt-3 space-y-2"><p class="text-[13px] font-semibold">Catatan disposisi</p>${b.disposisi.filter(z => z.catatan).map(z => `<p class="break-words rounded-kontrol bg-mint px-3 py-2 text-[13px]"><b>${esc(namaPeran(z.peran))}:</b> ${esc(z.catatan)}</p>`).join('')}</div>` : ''}
        <div class="mt-4 flex flex-wrap gap-2">${b.berkas.map(z => `<button type="button" class="tombol garis max-w-full px-3 text-left" data-aksi="bukaBerkas" data-id="${esc(z.id)}">${ikon(z.mime === 'application/pdf' ? 'file-text' : 'image')}<span class="min-w-0 break-words">${esc(z.nama.replace(/\.\w+$/, ''))}</span></button>`).join('')}</div></section>
      ${s.survei?.status === 'Menolak' ? `<section class="kaca p-5"><span class="pil pil-merah">Mustahiq tidak bersedia disurvei</span><p class="mt-3 break-words">${esc(s.survei.alasan)}</p></section>` : s.isi ? `${kartuSkor(s)}<section class="kaca rapat bg-white/90 p-5">${isiLaporan(s)}<button type="button" class="tombol garis mt-4 w-full" data-aksi="pdfSurvei" data-id="${esc(b.id)}">${ikon('download')}Unduh PDF</button></section>${kartuJawaban(s)}` : ''}</div>
    <div class="space-y-5 max-xl:order-first xl:sticky xl:top-20">${kartuRingkas(b.id)}${x ? `<section class="kaca p-5"><span class="pil ${x.keputusan === 'Dibantu' ? 'pil-hijau' : 'pil-merah'}">Keputusan: ${esc(x.keputusan)}</span>${x.nominal ? `<p class="mt-3 font-judul text-2xl font-bold tabular-nums">${rupiah(x.nominal)}</p>` : ''}${x.catatan ? `<p class="mt-2 break-words rounded-kontrol bg-mint px-3 py-2">${esc(x.catatan)}</p>` : ''}<p class="mt-2 text-xs text-redup">${esc(x.nama)}, ${waktu(x.waktu)}<br>Kode persetujuan ${esc(x.kode)}</p></section>` : d.putus ? formKeputusan(b) : `<section class="kaca p-5"><h2>Menunggu keputusan Ketua</h2><p class="mt-2 text-redup">Anda bisa membaca semua bahan rapat. Keputusan dan nominal akhir diisi Ketua.</p></section>`}</div></div>`;
  muatFoto(wadah);
  const f = $('#keputusan', wadah);
  if (!f) return;
  const atur = () => { const v = f.elements.dibantu.value; $('[data-ya-bantu]', f).hidden = v !== 'ya'; $('#labelCatatan', f).textContent = v === 'tidak' ? 'Alasan penolakan' : 'Catatan (opsional)'; $('[type=submit]', f).disabled = !v; };
  if (ketik) Object.entries(ketik).forEach(([k, v]) => { f.elements[k].value = v; });
  f.addEventListener('change', atur); atur();
  f.addEventListener('submit', async e => {
    e.preventDefault();
    const v = Object.fromEntries(new FormData(f)), ya = v.dibantu === 'ya', n = Number((v.nominal || '').replace(/\D/g, '')), g = $('[data-galat]', f), salah = t => { g.textContent = t; g.hidden = false; };
    g.hidden = true;
    if (ya && n < 1000) return salah('Isi nominal akhir dalam rupiah.');
    if (!ya && v.catatan.trim().length < 5) return salah('Isi alasan penolakan.');
    if (!await tanya(ya ? `Bantu ${rupiah(n)}?` : 'Tolak permohonan ini?', ya ? `${b.mustahiq.nama}, ${terbilang(n)} rupiah. Keputusan tidak bisa diubah, dan tugas Buat PPD langsung masuk ke Bidang 2.` : 'Keputusan tidak bisa diubah. Pemohon dikabari dengan bahasa halus, tanpa alasan.', ya ? 'Ya, bantu' : 'Tolak', !ya)) return;
    const r = await sibuk($('[type=submit]', f), 'Menyimpan...', () => api('pleno.putus', { id: b.id, dibantu: ya, nominal: n, catatan: v.catatan }, { tulis: true }));
    if (!r.success) { if (r.code === 'SUDAH_DIPROSES') { toast(r.message, 'info'); segarkanPleno(el, b.id); } else salah(r.message); return; }
    toast(r.message); SWR.tulis('pleno:' + b.id, r.data); SWR.basi('pleno', 'berkas'); f.remove(); gambarPleno(el, r.data); segarkanPleno(el, b.id); segarkanBoot(true); scrollTo(0, 0);
  });
}
const formKeputusan = b => `<form id="keputusan" class="kaca space-y-4 !border-2 !border-emas/70 p-5" novalidate><h2>Keputusan Ketua</h2>${kotakGalat}<div class="grid gap-3" role="radiogroup" aria-label="Keputusan">${kartuPilih('dibantu', 'ya', 'Dibantu')}${kartuPilih('dibantu', 'tidak', 'Ditolak')}</div>
  <div data-ya-bantu hidden><label class="label" for="nominal">Nominal akhir</label><div class="relative"><span class="pointer-events-none absolute inset-y-0 left-3.5 grid place-items-center text-redup">Rp</span><input class="input pl-11 font-judul text-lg font-bold tabular-nums" id="nominal" name="nominal" inputmode="numeric" data-rupiah autocomplete="off" value="${b.nominal ? new Intl.NumberFormat('id-ID').format(b.nominal) : ''}"></div><p class="bantu">Terisi dari usulan Waka 2, silakan ubah.</p></div>
  <div><label class="label" for="catatan" id="labelCatatan">Catatan (opsional)</label><textarea class="input min-h-[88px]" id="catatan" name="catatan" maxlength="500"></textarea><p class="bantu">Hanya terlihat di sistem, tidak dikirim ke pemohon.</p></div><button type="submit" class="tombol utama w-full">Simpan keputusan</button>
  <p class="rounded-kontrol border border-dashed border-zamrud/50 p-3 text-[13px] text-redup">Setelah disimpan, pemohon dan front office dikabari. Kalau dibantu, tugas Buat PPD masuk ke semua Pelaksana Bidang 2.</p></form>`;

// ============================================================
// BERANDA PELAKSANA BIDANG 2
// ============================================================
function berandaPelaksana(el, param) {
  if (!$('[data-tugas]', el)) el.innerHTML = `<div class="mb-5" data-tugas><h1>Beranda</h1><p class="mt-1 text-redup">${fmtHari.format(new Date())}</p></div><div data-banner></div><div id="tugas">${kerangka(4)}</div><div class="mt-6 grid grid-cols-1 items-start gap-5 lg:grid-cols-2" data-bawah></div>`;
  const d0 = S.boot.dasbor;
  $('[data-banner]', el).innerHTML = bannerSiang(d0) + (d0.monev && punyaIzin('monev.isi') ? ajakan('monev', `${d0.monev} kunjungan monev perlu dikerjakan`) : '');
  $('[data-bawah]', el).innerHTML = kartuTugasSaya(d0) + kartuAcara(d0);
  swr('tugas', 'tugas.saya', d => { if ($('#tugas', el)) gambarTugas(d); }, p => { if ($('#tugas', el)) $('#tugas', el).innerHTML = gagalMuat(p); }, 10000).then(() => { if (param && rute().param === param) { history.replaceState(null, '', '#/beranda'); popupPpd(param, true); } });
}
function gambarTugas(d) {
  const wadah = $('#tugas');
  if (!wadah) return;
  const saya = S.boot.akun.id, telat = d.survei.filter(x => hariSejak(x.sejak) >= HARI_TELAT), kosongSemua = !d.survei.length && !d.ppd.length && !d.antar.length;
  const kartu = (warna, pil, x, isi, aksi) => `<li class="kaca flex flex-col gap-3 border-l-4 p-4 ${warna}"><div class="flex flex-wrap items-center justify-between gap-2">${pil}<span class="text-xs text-redup">${esc(x.agenda)}</span></div><div class="min-w-0 flex-1"><b class="block break-words font-judul text-base font-semibold">${esc(x.mustahiq)}</b><p class="break-words text-[13px] text-redup">${esc(x.program)}</p>${isi}</div><div class="grid gap-2">${aksi}</div></li>`;
  const lama = x => { const h = hariSejak(x.sejak); return `<p class="mt-1 text-[13px] ${h >= HARI_TELAT ? 'font-bold text-red-700' : 'text-redup'}">${h ? 'Menunggu ' + h + ' hari' : 'Masuk hari ini'}</p>`; };
  wadah.innerHTML = `<section class="mb-5 grid grid-cols-3 gap-3" aria-label="Ringkasan tugas">${[['Survei', d.survei.length, ''], ['Selesai hari ini', d.hasil.length, ''], ['Terlambat', telat.length, telat.length ? 'text-red-700' : '']].map(([t, n, w]) => `<div class="kaca p-3 text-center md:p-5"><p class="font-judul text-3xl font-bold tabular-nums ${w}">${n}</p><p class="text-xs text-redup md:text-[13px]">${t}</p></div>`).join('')}</section>
    <h2 class="mb-3">Tugas lapangan</h2>${kosongSemua ? `<section class="kaca">${kosong('circle-check', 'Semua tugas beres', 'Tugas survei, PPD, dan antar bantuan muncul di sini.')}</section>` : `<ul class="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
      ${d.ppd.map(x => kartu('!border-l-emas', '<span class="pil pil-emas">Buat PPD (tulis tangan)</span>', x, `<p class="mt-1 font-semibold tabular-nums">${rupiah(x.nominal)}</p>${x.ppdOleh ? '<p class="mt-1 text-[13px] text-redup">Sedang Anda pegang</p>' : lama(x)}`, `<button type="button" class="tombol ${x.ppdOleh ? 'utama' : 'bg-emas text-tinta hover:brightness-105'}" data-aksi="bukaPpd" data-id="${esc(x.id)}">${x.ppdOleh ? 'Lanjutkan PPD' : 'Ambil tugas'}</button>`)).join('')}
      ${d.antar.map(x => kartu('!border-l-sky-500', '<span class="pil pil-langit">Antar bantuan</span>', x, `<p class="mt-1 break-words text-[13px]">${esc(x.alamat)}</p><p class="mt-1 font-semibold tabular-nums">${rupiah(x.nominal)}</p>${x.antarNama && x.antarOleh !== saya ? `<p class="mt-1 text-[13px] text-redup">Dipegang ${esc(x.antarNama)}</p>` : ''}`, x.antarOleh && x.antarOleh !== saya ? `<button type="button" class="tombol garis" data-aksi="antarSaya" data-id="${esc(x.id)}">Saya yang antar</button>` : `<button type="button" class="tombol utama" data-aksi="sudahDiantar" data-id="${esc(x.id)}">${ikon('camera')}Sudah diantar</button>${tombolWa(x.hp, `Assalamu'alaikum ${x.mustahiq}, kami dari BAZNAS Kabupaten Berau ingin mengantar bantuan Anda. Apakah hari ini ada di rumah?`, 'Kabari lewat WhatsApp')}`)).join('')}
      ${d.survei.map(x => kartu(hariSejak(x.sejak) >= HARI_TELAT ? '!border-l-red-600' : '!border-l-zamrud', `<span class="pil pil-nila">Survei</span>`, x, `<p class="mt-1 break-words text-[13px]">${esc(x.alamat)}</p>${lama(x)}`, `<a class="tombol ${x.status === 'Selesai' ? 'garis' : 'utama'}" href="#/survei/${esc(x.id)}">${{ Draf: 'Lanjutkan survei', Selesai: 'Cek dan kirim ke pleno' }[x.status] || 'Mulai survei'}</a>`)).join('')}</ul>`}
    <section class="kaca mt-6 p-5"><div class="mb-2 flex flex-wrap items-center justify-between gap-3"><h2>Hasil survei hari ini</h2>${punyaIzin('survei.lihat') ? '<a class="tombol polos -mr-2" href="#/pusdata/survei">Pusdata survei</a>' : ''}</div>${d.hasil.length ? tabelSurvei(d.hasil) : kosong('clipboard-check', 'Belum ada hasil hari ini', 'Riwayatnya ada di Pusdata Survei.')}</section>`;
}
/** Dialog Buat PPD: ringkasan untuk disalin tangan, lalu dua centang dan serah ke Bidang 3. */
async function popupPpd(id, paksa) {
  const r = await api('tugas.saya');
  if (!r.success) return paksa && toast(r.message, 'gagal');
  SWR.tulis('tugas', r.data); gambarTugas(r.data);
  const x = r.data.ppd.find(t => t.id === id);
  if (!x) return paksa && toast('Tugas PPD ini sudah diambil rekan lain.', 'info');
  if (document.querySelector('dialog[open]')) return;
  dialogPpd(x);
}
function dialogPpd(x) {
  const pegang = !!x.ppdOleh, d = bukaDialog('Buat PPD', `<div class="mb-4 flex flex-wrap gap-2"><span class="pil pil-emas">${pegang ? 'Anda pegang' : 'Tugas baru'}</span><span class="pil pil-hijau">Keputusan pleno: dibantu</span></div>
    <p class="mb-2 text-[13px] text-redup">Salin data ini ke formulir PPD dengan tulisan tangan.</p><div class="rounded-kontrol border border-garis bg-white p-4">${barisInfo([['Nama', x.mustahiq], ['NIK', x.nik], ['No. agenda', x.agenda], ['Program', x.program], ['Nominal', `<b class="text-lg">${rupiah(x.nominal)}</b><span class="block text-[13px] font-normal">${terbilang(x.nominal)} rupiah</span>`, true], ['Penyaluran', NAMA_JALUR[x.jalur]]])}</div>
    <p class="mt-3 rounded-kontrol border border-dashed border-emas p-3 text-[13px]">PPD ditulis tangan di kertas. Sistem hanya mencatat sampai di mana prosesnya.</p>${kotakGalat}
    ${pegang ? `<div class="mt-4 grid gap-3">${[['tulis', 'Tulis PPD tangan di kertas'], ['serah', 'Serahkan ke Bidang 3']].map(([k, t]) => `<label class="flex min-h-[56px] cursor-pointer items-center gap-3 rounded-kontrol border-2 border-garis bg-white px-4 has-[:checked]:border-zamrud has-[:checked]:bg-mint"><input type="checkbox" class="h-6 w-6 accent-emerald-700" data-centang="${k}"><span class="font-medium">${t}</span></label>`).join('')}</div><div class="mt-5 grid gap-2"><button type="button" class="tombol utama" data-serah disabled>PPD diserahkan ke Bidang 3</button><button type="button" class="tombol polos" data-lepas>Lepas tugas ini</button></div>`
      : `<div class="mt-5 grid grid-cols-2 gap-2"><button type="button" class="tombol polos" data-tutup>Nanti</button><button type="button" class="tombol bg-emas text-tinta hover:brightness-105" data-ambil>Ambil tugas</button></div>`}`);
  const jalan = (b, teks, aksi, data, lanjut) => sibuk(b, teks, async () => {
    const r = await api(aksi, { id: x.id, ...data }, { tulis: true });
    if (!r.success) { toast(r.message, 'gagal'); if (r.code === 'SUDAH_DIAMBIL' || r.code === 'SUDAH_DIPROSES') { d.close(); SWR.basi('tugas'); if (rute().nama === 'beranda') berandaPelaksana($('#isi')); } return; }
    SWR.tulis('tugas', r.data); gambarTugas(r.data); toast(r.message); d.close();
    if (lanjut) dialogPpd(r.data.ppd.find(t => t.id === x.id));
  });
  d.addEventListener('change', () => { $('[data-serah]', d).disabled = !(d.querySelector('[data-centang=tulis]').checked && d.querySelector('[data-centang=serah]').checked); });
  $('[data-ambil]', d)?.addEventListener('click', e => jalan(e.currentTarget, 'Mengambil...', 'ppd.ambil', {}, true));
  $('[data-serah]', d)?.addEventListener('click', e => jalan(e.currentTarget, 'Menyimpan...', 'ppd.serah', { tulis: true, serah: true }));
  $('[data-lepas]', d)?.addEventListener('click', e => jalan(e.currentTarget, 'Melepas...', 'ppd.lepas', {}));
}
function dialogAntar(x) {
  let foto = null;
  const d = bukaDialog('Sudah diantar', `<form class="space-y-4" novalidate><p class="break-words"><b>${esc(x.mustahiq)}</b><br><span class="text-redup">${rupiah(x.nominal)}, ${esc(x.program)}</span></p>${kotakGalat}<div><p class="label">Foto serah terima</p><label class="relative flex aspect-[4/3] cursor-pointer flex-col items-center justify-center gap-1 overflow-hidden rounded-kontrol border-2 border-dashed border-zamrud/50 bg-white font-semibold text-zamrud-hutan focus-within:outline focus-within:outline-[3px] focus-within:outline-zamrud" data-kotak>${ikon('camera', 'h-8 w-8')}<span>Ambil foto</span><input type="file" class="sr-only" accept="image/*" capture="environment" aria-label="Foto serah terima"></label></div><div><label class="label" for="penerima">Nama penerima</label><input class="input" id="penerima" name="penerima" maxlength="80" autocomplete="off" value="${esc(x.mustahiq)}"></div><button class="tombol utama w-full" type="submit">Simpan</button></form>`);
  $('input[type=file]', d).addEventListener('change', async e => {
    try { const s = await siapkanFile(e.target.files[0], 1280, 0.76); foto = { kunci: crypto.randomUUID(), blob: s.blob }; let g = $('[data-kotak] img', d); if (!g) { g = document.createElement('img'); g.className = 'absolute inset-0 h-full w-full object-cover'; g.alt = 'Foto serah terima'; $('[data-kotak]', d).appendChild(g); } g.src = URL.createObjectURL(s.blob); } catch (z) { toast(z.message, 'gagal'); }
  });
  pasangForm($('form', d), 'Mengirim...', async v => {
    if (!foto) return { success: false, message: 'Ambil foto serah terima dulu.' };
    const r = await api('salur.foto', { id: x.id, kunci: foto.kunci, isi: await keBase64(foto.blob) }, { tulis: true });
    return r.success ? api('salur.selesai', { id: x.id, penerima: v.penerima }, { tulis: true }) : r;
  }, r => { SWR.tulis('tugas', r.data); d.close(); gambarTugas(r.data); toast(r.message); SWR.basi('berkas', 'mustahiq'); });
}

// ============================================================
// PENCAIRAN (Bidang 3)
// ============================================================
const PC = { status: '', q: '' };
const statusCair = x => x.selesai ? ['Diserahkan', 'pil-hijau'] : x.cair ? ['Sudah dicairkan', 'pil-langit'] : x.terima ? ['PPD diterima', 'pil-jingga'] : x.ppdSerah ? ['PPD menunggu diterima', 'pil-emas'] : ['Menunggu PPD', 'pil-abu'];
function halamanPencairan(el) {
  el.innerHTML = `<div class="mb-5 flex flex-wrap items-center justify-between gap-3"><div><h1>Pencairan</h1><p class="mt-1 text-redup">Status saja. Pembayaran tetap diproses manual oleh Bidang 3.</p></div><button type="button" class="tombol garis" data-aksi="csvCair">${ikon('download')}Unduh rekap Excel</button></div><div id="cair">${kerangka(4)}</div>`;
  swr('pencairan', 'pencairan.daftar', d => { if ($('#cair', el)) gambarCair(d); }, p => { $('#cair', el).innerHTML = gagalMuat(p); }, 10000);
}
function gambarCair(d) {
  const w = $('#cair'), n = s => d.filter(x => statusCair(x)[0] === s).length;
  if (!w) return;
  if (!$('#daftarCair')) {
    w.innerHTML = `<section class="mb-5 grid grid-cols-2 gap-3 md:gap-4 lg:grid-cols-4" id="angkaCair" aria-label="Ringkasan pencairan"></section><section class="kaca p-4 md:p-5"><div class="grid gap-3 sm:grid-cols-2"><div><label class="label" for="cariCair">Cari</label><input class="input" id="cariCair" type="search" placeholder="Nama atau agenda" value="${esc(PC.q)}"></div><div><label class="label" for="statusCair">Status</label><select class="input" id="statusCair"><option value="">Semua</option>${['Menunggu PPD', 'PPD menunggu diterima', 'PPD diterima', 'Sudah dicairkan', 'Diserahkan'].map(s => `<option ${PC.status === s ? 'selected' : ''}>${s}</option>`).join('')}</select></div></div><div id="daftarCair" class="mt-3"></div></section>`;
    $('#cariCair').addEventListener('input', e => { PC.q = e.target.value; gambarCair(SWR.baca('pencairan') || []); }); $('#statusCair').addEventListener('change', e => { PC.status = e.target.value; gambarCair(SWR.baca('pencairan') || []); });
  }
  $('#angkaCair').innerHTML = kartuAngka('pencil', 'bg-slate-100 text-slate-700', 'Menunggu PPD', n('Menunggu PPD'), 'sedang ditulis Bidang 2') + kartuAngka('inbox', 'bg-krem text-amber-800', 'Perlu diterima', n('PPD menunggu diterima'), 'PPD sudah diserahkan') + kartuAngka('wallet', 'bg-orange-50 text-orange-800', 'Perlu dicairkan', n('PPD diterima'), 'PPD di Bidang 3') + kartuAngka('circle-check', 'bg-mint text-zamrud-tua', 'Diserahkan', n('Diserahkan'), 'diterima mustahiq');
  const q = PC.q.trim().toLowerCase(), hasil = d.filter(x => (!PC.status || statusCair(x)[0] === PC.status) && (!q || (x.agenda + ' ' + x.mustahiq).toLowerCase().includes(q)));
  $('#daftarCair').innerHTML = hasil.length ? `<ul class="divide-y divide-garis">${hasil.slice(0, 100).map(x => { const s = statusCair(x); return `<li class="grid gap-x-4 gap-y-2 px-2 py-4 lg:grid-cols-[1.4fr_130px_1fr_140px_auto] lg:items-center"><div class="min-w-0"><b class="block break-words font-semibold">${esc(x.mustahiq)}</b><span class="text-[13px] text-redup">${esc(x.agenda)}, ${esc(x.program)}</span></div><b class="tabular-nums">${rupiah(x.nominal)}</b><p class="text-[13px] text-redup">${x.ppdNama ? 'PPD: ' + esc(x.ppdNama) : 'PPD belum diambil'}</p><div>${pilJalur(x.jalur)}</div><div class="flex flex-wrap items-center gap-3 lg:justify-end"><span class="pil ${s[1]}">${s[0]}</span>${x.ppdSerah && !x.terima ? `<button type="button" class="tombol utama" data-aksi="terimaPpd" data-id="${esc(x.id)}">Terima PPD</button>` : x.terima && !x.cair ? `<button type="button" class="tombol utama" data-aksi="cairkan" data-id="${esc(x.id)}">Tandai dicairkan</button>` : ''}</div></li>`; }).join('')}</ul>${hasil.length > 100 ? `<p class="px-2 pt-3 text-[13px] text-redup">Menampilkan 100 dari ${hasil.length}. Pakai pencarian untuk yang lain.</p>` : ''}` : d.length ? kosong('search', 'Tidak ada yang cocok', 'Coba ubah pencarian atau statusnya.') : kosong('wallet', 'Belum ada pencairan', 'Bantuan yang disetujui pleno akan muncul di sini.');
}

// ============================================================
// PELACAKAN (front office) DAN LANGKAH LANJUTAN
// ============================================================
/** Delapan langkah dari pengajuan sampai bantuan diterima. Setiap langkah: [judul, waktu selesai, keterangan]. */
function langkahLacak(d) {
  const l = d.lanjut, s = l?.survei, p = l?.pleno, a = l?.salur, dispo = d.disposisi[d.disposisi.length - 1], tolak = d.tahap === 'Ditolak';
  return [['Pengajuan', d.dikirimPada, ''], ['Disposisi', d.tahap !== 'Disposisi' && dispo ? dispo.waktu : '', d.tahap === 'Disposisi' ? 'Di meja ' + namaPeran(d.posisi) : ''], ['Survei', l && d.tahap !== 'Survei' && s ? s.pada : '', s?.surveyor || l?.petugas || ''],
    ['Pleno', p ? p.waktu : '', p ? (p.keputusan === 'Dibantu' ? 'Dibantu ' + rupiah(p.nominal) : 'Belum dapat dibantu') : ''], ['PPD ditulis', a?.ppdSerah, a?.ppdNama || (a ? 'Belum diambil Bidang 2' : '')], ['Diserahkan ke Bidang 3', a?.terima, a?.terimaNama || (a?.ppdSerah ? 'Menunggu diterima Bidang 3' : '')],
    ['Dicairkan', a?.cair, a?.cairNama || ''], [a?.jalur === 'Kantor' ? 'Diambil di kantor' : 'Diantar surveyor', a?.selesai, a?.selesai ? 'Diterima ' + a.penerima : a?.cair && a.jalur === 'Diantar' ? a.antarNama : '']].map((x, i, semua) => ({ judul: x[0], pada: x[1], ket: x[2], jenis: x[1] ? (tolak && !semua.slice(i + 1).some(y => y[1]) ? 'tolak' : 'selesai') : tolak ? 'mati' : 'nanti' }));
}
function tangga(d) {
  const l = langkahLacak(d), kini = l.findIndex(x => x.jenis === 'nanti');
  if (kini > -1) l[kini].jenis = 'kini';
  return `<ol class="lg:flex">${l.map((x, i) => `<li class="relative flex gap-3 pb-6 last:pb-0 lg:flex-1 lg:flex-col lg:items-center lg:gap-2 lg:pb-0 lg:text-center ${i < 7 ? `before:absolute before:bottom-0 before:left-[17px] before:top-9 before:w-0.5 lg:before:left-1/2 lg:before:top-[17px] lg:before:h-0.5 lg:before:w-full ${x.jenis === 'selesai' ? 'before:bg-zamrud' : 'before:bg-garis'}` : ''}"><span class="relative z-10 grid h-9 w-9 shrink-0 place-items-center rounded-full text-sm font-bold ${{ selesai: 'bg-zamrud-tua text-white', kini: 'bg-emas text-tinta denyut', nanti: 'border-2 border-dashed border-slate-400 bg-white text-redup', mati: 'border-2 border-dashed border-slate-300 bg-white text-slate-500', tolak: 'bg-red-700 text-white' }[x.jenis]}">${x.jenis === 'selesai' ? ikon('check', 'h-4 w-4') : x.jenis === 'tolak' ? ikon('x', 'h-4 w-4') : i + 1}</span><div class="min-w-0 pt-1 lg:px-1"><p class="font-semibold ${['nanti', 'mati'].includes(x.jenis) ? 'text-redup' : ''}">${esc(x.judul)}</p>${x.pada ? `<p class="text-xs text-redup">${waktu(x.pada)}</p>` : ''}${x.ket ? `<p class="break-words text-xs text-redup">${esc(x.ket)}</p>` : ''}</div></li>`).join('')}</ol>`;
}
const tahapKini = d => { const l = langkahLacak(d), i = l.findIndex(x => x.jenis === 'nanti'); return d.tahap === 'Ditolak' ? 'Belum dapat dibantu' : i < 0 ? 'Selesai, bantuan diterima' : `Tahap ${i + 1}: ${l[i].judul}`; };
function kartuPenyaluran(d) {
  const a = d.lanjut?.salur, b = d.lanjut?.boleh;
  if (!a) return '';
  const hp = d.pengaju.hp || d.mustahiq?.hp;
  return `<section class="kaca space-y-4 p-5"><h2>Info penyaluran</h2>${barisInfo([['Nominal', `<b class="tabular-nums">${rupiah(a.nominal)}</b>`, true], ['Cara', pilJalur(a.jalur), true], ['Pengantar', a.jalur === 'Diantar' ? a.antarNama : ''], ['Penerima', a.penerima]])}
    ${a.foto ? `<button type="button" class="block w-full overflow-hidden rounded-kontrol border border-garis" data-aksi="bukaBerkas" data-id="${esc(a.foto.id)}"><img class="aspect-[4/3] w-full bg-mint object-cover" data-foto="${esc(a.foto.id)}" alt="Foto serah terima"></button>` : ''}
    ${b.ambil ? `<button type="button" class="tombol utama w-full" data-aksi="sudahDiambil" data-id="${esc(d.id)}">Sudah diambil</button>` : ''}${b.jalur ? `<button type="button" class="tombol garis w-full" data-aksi="gantiJalur" data-id="${esc(d.id)}" data-jalur="${a.jalur === 'Kantor' ? 'Diantar' : 'Kantor'}">${a.jalur === 'Kantor' ? 'Ganti: diantar surveyor' : 'Ganti: ambil di kantor'}</button>` : ''}
    ${punyaIzin('pengajuan.input') ? tombolWa(hp, `Assalamu'alaikum ${d.pengaju.hp ? d.pengaju.nama : d.mustahiq?.nama}, kami dari BAZNAS Kabupaten Berau. Bantuan untuk pengajuan nomor ${d.agenda} ${a.selesai ? 'sudah diserahkan. Semoga bermanfaat dan berkah.' : a.cair ? (a.jalur === 'Kantor' ? 'sudah siap dan bisa diambil di kantor. Mohon membawa KTP.' : 'sudah siap dan akan diantar petugas kami.') : 'sedang kami siapkan.'}`, 'Kirim WA tindak lanjut') : ''}</section>`;
}
const LC = { q: '' };
let lacakKini = null;
function halamanLacak(el, id) {
  if (id) {
    if (lacakKini?.id === id && $('[data-lacak]', el)) { api('pengajuan.detail', { id }).then(r => { if (r.success && $('[data-lacak]', el) && rute().param === id && JSON.stringify(r.data) !== JSON.stringify(lacakKini.d)) gambarLacak(el, r.data); }); return; }
    lacakKini = { id };
    el.innerHTML = kerangka(3);
    return void swr('detail:' + id, 'pengajuan.detail', d => { if (rute().param === id && el.isConnected) gambarLacak(el, d); }, p => { el.innerHTML = `<a class="tombol polos -ml-4 mb-3" href="#/lacak">${ikon('arrow-left')}Kembali</a><section class="kaca">${gagalMuat(p)}</section>`; }, 0, { id });
  }
  el.innerHTML = `<div class="mb-5"><h1>Pelacakan</h1><p class="mt-1 text-redup">Jawab pertanyaan pemohon: bantuannya sudah sampai mana.</p></div><section class="kaca p-4 md:p-5"><label class="label" for="cariLacak">Cari pemohon</label><div class="relative"><span class="pointer-events-none absolute inset-y-0 left-3.5 grid place-items-center text-redup">${ikon('search')}</span><input class="input pl-11" id="cariLacak" type="search" autocomplete="off" placeholder="Nama, NIK, atau nomor agenda" value="${esc(LC.q)}"></div><div id="hasilLacak" class="mt-3">${kerangka(3)}</div></section>`;
  const wadah = $('#hasilLacak', el), lukis = () => { const d = SWR.baca('berkas'); if (d && wadah.isConnected) gambarHasilLacak(wadah, d); };
  let tunda;
  $('#cariLacak', el).addEventListener('input', e => {
    LC.q = e.target.value; LC.nik = null; lukis();
    clearTimeout(tunda);
    if (LC.q.replace(/\D/g, '').length >= 6 || (LC.q.trim().length > 2 && SWR.baca('berkas')?.arsip)) tunda = setTimeout(async () => {
      const q = LC.q, nik = q.replace(/\D/g, ''), r = await (nik.length >= 6 ? api('mustahiq.cari', { q: nik }) : api('pengajuan.daftarBerkas', { q }));
      if (!r.success || LC.q !== q) return;
      if (nik.length >= 6) { const s = await Promise.all(r.data.slice(0, 5).map(m => api('pengajuan.daftarBerkas', { q: m.nama }))); if (LC.q !== q) return; const nama = new Set(r.data.map(m => m.nama)); LC.nik = s.flatMap(x => x.data?.baris || []).filter(b => nama.has(b.mustahiq)); } else LC.nik = r.data.baris;
      lukis();
    }, 400);
  });
  swr('berkas', 'pengajuan.daftarBerkas', lukis, p => { wadah.innerHTML = gagalMuat(p); });
}
function gambarHasilLacak(el, d) {
  const q = LC.q.trim().toLowerCase(), isi = [...new Map([...d.baris.filter(b => !q || [b.agenda, b.pengaju, b.mustahiq].join(' ').toLowerCase().includes(q)), ...(LC.nik || [])].map(b => [b.id, b])).values()].filter(b => b.mustahiq && b.tahap !== 'Draf').slice(0, 20);
  el.innerHTML = isi.length ? `<ul class="divide-y divide-garis">${isi.map(b => `<li><a href="#/lacak/${esc(b.id)}" class="flex items-center gap-3 rounded-kontrol px-2 py-3 transition hover:bg-white/80"><span class="min-w-0 flex-1"><b class="block break-words font-semibold">${esc(b.mustahiq)}</b><span class="block break-words text-[13px] text-redup">${esc(b.agenda)}, ${esc(b.program)}</span></span>${pilStatus(b)}${ikon('chevron-right', 'h-4 w-4')}</a></li>`).join('')}</ul>` : kosong('search', q ? 'Tidak ditemukan' : 'Belum ada bantuan berjalan', q ? 'Coba nama lain, NIK, atau nomor agenda.' : 'Pengajuan yang sudah dikirim ke Ketua bisa dilacak di sini.');
}
function gambarLacak(el, d) {
  lacakKini = { id: d.id, d };
  el.innerHTML = `<a data-lacak class="tombol polos -ml-4 mb-2" href="#/lacak">${ikon('arrow-left')}Kembali</a><div class="mb-5 flex flex-wrap items-center gap-3"><h1 class="break-words">${esc(d.mustahiq?.nama || d.pengaju.nama)}</h1><span class="pil ${d.tahap === 'Ditolak' ? 'pil-merah' : d.tahap === 'Selesai' ? 'pil-hijau' : 'pil-emas'} text-[13px]">${esc(tahapKini(d))}</span></div>
    <section class="kaca mb-5 p-5"><p class="mb-5 text-[13px] text-redup">${esc(d.agenda)}, ${esc(d.program?.nama || d.jenis)}</p>${tangga(d)}</section>
    <div class="grid grid-cols-1 items-start gap-5 lg:grid-cols-2">${kartuPenyaluran(d)}<section class="kaca p-5"><h2 class="mb-2">Pemohon</h2>${barisInfo([['Pengaju', d.pengaju.nama], ['HP', d.pengaju.hp || d.mustahiq?.hp], ['Alamat', d.mustahiq && [d.mustahiq.alamat, d.mustahiq.kelurahan, d.mustahiq.kecamatan].filter(Boolean).join(', ')], ['Perihal', d.perihal], ['Catatan internal', d.lanjut?.pleno?.catatan]])}<a class="tombol garis mt-4 w-full" href="#/berkas/${esc(d.id)}">${ikon('file-text')}Lihat berkas</a></section></div>`;
  muatFoto(el);
}
/** Pop-up front office setelah pleno: hasil, ringkasan, dan tombol kabar ke pemohon. */
async function popupKeputusan(n) {
  const r = await api('pengajuan.detail', { id: n.tautan.split('/')[1] }), d = r.data, a = d?.lanjut?.pleno;
  if (!a || document.querySelector('dialog[open]')) return;
  bukaDialog(`Permohonan atas nama ${d.mustahiq.nama} diterima`, `<span class="pil pil-hijau">Keputusan pleno: dibantu</span><div class="my-4 rounded-kontrol border border-dashed border-zamrud/50 bg-mint/60 p-4">${barisInfo([['No. agenda', d.agenda], ['Program', d.program?.nama], ['Nominal', rupiah(a.nominal)]])}</div><p class="mb-4 text-[13px] text-redup">${esc(n.isi.split('. ').pop())}</p>
    <div class="grid gap-2"><a class="tombol utama" href="#/lacak/${esc(d.id)}" data-tutup>Lacak bantuan</a>${tombolWa(d.pengaju.hp || d.mustahiq.hp, `Assalamu'alaikum ${d.pengaju.hp ? d.pengaju.nama : d.mustahiq.nama}, alhamdulillah permohonan nomor ${d.agenda} sudah disetujui BAZNAS Kabupaten Berau. Petugas kami akan menghubungi untuk penyalurannya.`, 'Kirim WA')}<button type="button" class="tombol polos" data-tutup>Nanti</button></div>`, 'kecil');
}

// ============================================================
// PUSDATA (tab Mustahiq dan Survei)
// ============================================================
const PM = { q: '', mampu: '', arsip: null };
function halamanPusdata(el, param) {
  const bisa = [punyaIzin('mustahiq.lihat') && ['mustahiq', 'Mustahiq'], punyaIzin('survei.lihat') && ['survei', 'Survei']].filter(Boolean), tab = param === 'survei' || !punyaIzin('mustahiq.lihat') ? 'survei' : 'mustahiq', id = tab === 'mustahiq' && /^MST-/.test(param) ? param : '';
  el.innerHTML = `<div class="${id ? 'max-lg:hidden' : ''}"><div class="mb-5"><h1>Pusdata</h1></div>${bisa.length > 1 ? `<div class="mb-4 inline-flex rounded-2xl border border-white/70 bg-white/50 p-1 tanpa-cetak" role="tablist">${bisa.map(([k, t]) => `<a class="tab grid place-items-center" role="tab" href="#/pusdata${k === 'survei' ? '/survei' : ''}" aria-selected="${k === tab}">${t}</a>`).join('')}</div>` : ''}</div><div id="isiPusdata"></div>`;
  const w = $('#isiPusdata', el);
  if (tab === 'survei') return pusdataSurvei(w);
  w.innerHTML = `<div class="grid grid-cols-1 items-start gap-5 lg:grid-cols-[360px_1fr]"><section class="kaca p-4 ${id ? 'max-lg:hidden' : ''}"><div class="grid gap-3"><div><label class="label" for="cariM">Cari</label><input class="input" id="cariM" type="search" autocomplete="off" placeholder="Nama, NIK, atau wilayah" value="${esc(PM.q)}"></div><div><label class="label" for="mampu">Status</label><select class="input" id="mampu">${[['', 'Semua'], ['TIDAK', 'Dibina, belum mampu'], ['YA', 'Dibina, sudah mampu'], ['riwayat', 'Riwayat bantuan saja']].map(([v, t]) => `<option value="${v}" ${PM.mampu === v ? 'selected' : ''}>${t}</option>`).join('')}</select></div></div><div id="daftar" class="mt-3">${kerangka(3)}</div></section><div id="profilM" class="${id ? '' : 'max-lg:hidden'}">${id ? kerangka(2) : `<section class="kaca">${kosong('users', 'Pilih mustahiq', 'Program, riwayat bantuan, dan hasil surveinya tampil di sini.')}</section>`}</div></div>`;
  const lukis = () => {
    const d = PM.arsip || SWR.baca('mustahiq'), l = $('#daftar', w);
    if (!d || !l) return;
    const q = PM.q.trim().toLowerCase(), hasil = d.baris.filter(m => (PM.arsip || !q || (m.nama + ' ' + m.nik + ' ' + m.wilayah).toLowerCase().includes(q)) && (!PM.mampu || (PM.mampu === 'riwayat' ? !m.mampu && m.bantuan : m.mampu === PM.mampu)));
    l.innerHTML = hasil.length ? `<p class="px-2 pb-1 text-[13px] text-redup">${hasil.length} orang</p><ul class="space-y-1 lg:max-h-[60dvh] lg:overflow-y-auto">${hasil.slice(0, 200).map(m => `<li><a href="#/pusdata/${esc(m.id)}" class="block rounded-kontrol border-2 px-3 py-2.5 transition ${m.id === id ? 'border-zamrud bg-mint' : 'border-transparent hover:bg-white/80'}"><span class="flex items-start justify-between gap-2"><b class="min-w-0 break-words font-semibold">${esc(m.nama)}</b>${m.mampu === 'YA' ? '<span class="pil pil-hijau">Sudah mampu</span>' : m.mampu ? '<span class="pil pil-emas">Belum mampu</span>' : ''}</span><span class="block text-[13px] text-redup">${esc(m.nik)}</span>${m.aktif ? `<span class="block text-[13px]">${esc(m.aktif)}</span>` : ''}</a></li>`).join('')}</ul>` : kosong('search', d.baris.length ? 'Tidak ada yang cocok' : 'Belum ada mustahiq', d.baris.length ? 'Coba kata lain.' : 'Data masuk otomatis dari pengajuan front office.');
  };
  let tunda;
  $('#cariM', w).addEventListener('input', e => { PM.q = e.target.value; PM.arsip = null; lukis(); clearTimeout(tunda); if (PM.q.trim().length > 2) tunda = setTimeout(async () => { const q = PM.q, r = await api('mustahiq.daftar', { q }); if (r.success && PM.q === q) { PM.arsip = r.data; lukis(); } }, 400); });
  $('#mampu', w).addEventListener('change', e => { PM.mampu = e.target.value; lukis(); });
  swr('mustahiq', 'mustahiq.daftar', lukis, p => { $('#daftar', w).innerHTML = gagalMuat(p); });
  if (id) swr('profil:' + id, 'mustahiq.profil', d => { const p = $('#profilM', w); if (p?.isConnected && rute().param === id) p.innerHTML = profilMustahiq(d); }, p => { $('#profilM', w).innerHTML = `<section class="kaca">${gagalMuat(p)}</section>`; }, 0, { id });
}
function profilMustahiq(d) {
  const bagianP = (judul, isi) => `<section class="kaca p-5"><h2 class="mb-3">${judul}</h2>${isi}</section>`, tautan = b => punyaIzin('pengajuan.lihat') || punyaIzin('pengajuan.input') ? `href="#/berkas/${esc(b.id)}"` : '';
  return `<a class="tombol polos -ml-4 mb-2 lg:hidden" href="#/pusdata">${ikon('arrow-left')}Kembali</a><div class="space-y-5"><section class="kaca p-5"><div class="mb-3 flex items-center gap-4"><span class="grid h-14 w-14 shrink-0 place-items-center rounded-full bg-mint font-judul text-lg font-bold text-zamrud-hutan">${inisial(d.nama)}</span><h2 class="min-w-0 break-words !text-xl">${esc(d.nama)}</h2></div>${barisInfo([['NIK', d.nik], ['HP', d.hp], ['Alamat', d.alamat], ['Tercatat sejak', tanggal(d.sejak.slice(0, 10))]])}</section>
    ${bagianP('Program', d.program.length ? `<ul class="grid gap-3 sm:grid-cols-2">${d.program.map(p => `<li class="rounded-kontrol border border-garis bg-white/80 p-4"><div class="flex flex-wrap gap-2"><span class="pil ${p.kontinu ? 'pil-hijau' : 'pil-abu'}">${p.kontinu ? 'Kontinu' : 'Non-kontinu'}, ${esc(p.status.toLowerCase())}</span>${p.kontinu ? `<span class="pil ${p.mampu === 'YA' ? 'pil-hijau' : 'pil-emas'}">${p.mampu === 'YA' ? 'Sudah mampu' : 'Belum mampu'}</span>` : ''}</div><b class="mt-2 block font-judul text-base font-semibold">${esc(p.nama)}</b><p class="text-[13px] text-redup">${rupiah(p.nominal)}, ${tanggal(hariWita(p.mulai))}</p></li>`).join('')}</ul>` : '<p class="text-redup">Belum ada bantuan yang diterima.</p>')}
    ${d.monev?.length ? bagianP('Monev', bagianMonev(d.monev)) : ''}
    ${bagianP('Riwayat pengajuan', d.riwayat.length ? `<ul class="divide-y divide-garis">${d.riwayat.map(b => `<li><a ${tautan(b)} class="flex items-center gap-3 py-3"><span class="min-w-0 flex-1"><b class="block font-semibold">${esc(b.agenda)}</b><span class="text-[13px] text-redup">${esc(b.program)}, ${tanggal(b.tanggal)}${b.nominal ? ', ' + rupiah(b.nominal) : ''}</span></span>${pilStatus(b)}</a></li>`).join('')}</ul>` : '<p class="text-redup">Belum ada pengajuan yang bisa Anda lihat.</p>')}
    ${d.survei ? bagianP('Survei', d.survei.length ? `<ul class="divide-y divide-garis">${d.survei.map(s => `<li><a href="#/survei/${esc(s.id)}" class="flex items-center gap-3 py-3"><span class="min-w-0 flex-1"><b class="block font-semibold">${esc(s.agenda)}</b><span class="text-[13px] text-redup">${esc(s.surveyor)}, ${tanggal(hariWita(s.pada))}</span></span><b class="font-judul text-lg">${angka(s.skor)}</b>${pilSkor(s.skor)}</a></li>`).join('')}</ul>` : '<p class="text-redup">Belum pernah disurvei.</p>') : ''}</div>`;
}

const cariTugas = (jenis, id) => (SWR.baca('tugas')?.[jenis] || []).find(x => x.id === id);
async function aksiCair(b, teks, aksi) { const r = await sibuk(b, teks, () => api(aksi, { id: b.dataset.id }, { tulis: true })); if (!r) return; if (!r.success) { toast(r.message, 'gagal'); if (r.code === 'SUDAH_DIPROSES') { SWR.basi('pencairan'); gambar(); } return; } SWR.tulis('pencairan', r.data); gambarCair(r.data); toast(r.message); segarkanBoot(true); }
/** Detail pengajuan tampil di dua halaman: Berkas dan Pelacakan. */
function terapkanDetail(r) { SWR.tulis('detail:' + r.data.id, r.data); SWR.basi('berkas', 'mustahiq'); toast(r.message); const el = $('#isi'); if (rute().nama === 'lacak') gambarLacak(el, r.data); else if (rute().nama === 'berkas') gambarDetail(el, r.data); }
const AKSI_SALUR = {
  bukaPpd(b) { const x = cariTugas('ppd', b.dataset.id); if (x) dialogPpd(x); },
  sudahDiantar(b) { const x = cariTugas('antar', b.dataset.id); if (x) dialogAntar(x); },
  async antarSaya(b) { if (!await tanya('Anda yang mengantar?', 'Tugas antar ini berpindah dari rekan Anda.', 'Ya, saya antar')) return; const r = await sibuk(b, 'Memproses...', () => api('salur.ambil', { id: b.dataset.id }, { tulis: true })); if (!r.success) return toast(r.message, 'gagal'); SWR.tulis('tugas', r.data); gambarTugas(r.data); toast(r.message); },
  terimaPpd: b => aksiCair(b, 'Menyimpan...', 'pencairan.terima'),
  async cairkan(b) { const x = (SWR.baca('pencairan') || []).find(y => y.id === b.dataset.id); if (x && await tanya('Sudah dicairkan?', `${x.mustahiq}, ${rupiah(x.nominal)}. Setelah ini tugas penyaluran langsung dikirim.`, 'Ya, sudah cair')) aksiCair(b, 'Menyimpan...', 'pencairan.cair'); },
  csvCair() { const d = SWR.baca('pencairan'); if (d) unduhCsv('Rekap Pencairan ' + hariIni(), ['No Agenda', 'Mustahiq', 'Program', 'Nominal', 'Pembuat PPD', 'Penyaluran', 'Status', 'PPD diterima', 'Dicairkan', 'Diserahkan'], d.map(x => [x.agenda, x.mustahiq, x.program, x.nominal, x.ppdNama, NAMA_JALUR[x.jalur], statusCair(x)[0], ...[x.terima, x.cair, x.selesai].map(t => t ? hariWita(t) : '')])); },
  async gantiJalur(b) { const j = b.dataset.jalur; if (!await tanya(j === 'Kantor' ? 'Ambil di kantor?' : 'Diantar surveyor?', j === 'Kantor' ? 'Front office yang menyerahkan bantuan dan menandainya selesai.' : 'Bidang 2 yang mengantar ke alamat mustahiq.', 'Ganti')) return; const r = await sibuk(b, 'Mengganti...', () => api('salur.jalur', { id: b.dataset.id, jalur: j }, { tulis: true })); r.success ? terapkanDetail(r) : toast(r.message, 'gagal'); },
  sudahDiambil(b) {
    const d0 = SWR.baca('detail:' + b.dataset.id), d = bukaDialog('Bantuan sudah diambil', `<form class="space-y-4" novalidate>${kotakGalat}<div><label class="label" for="penerima">Nama yang mengambil</label><input class="input" id="penerima" name="penerima" maxlength="80" autocomplete="off" value="${esc(d0?.mustahiq?.nama)}"><p class="bantu">Cocokkan dengan KTP-nya.</p></div><button class="tombol utama w-full" type="submit">Simpan</button></form>`, 'kecil');
    pasangForm($('form', d), 'Menyimpan...', x => api('salur.selesai', { id: b.dataset.id, penerima: x.penerima }, { tulis: true }), r => { d.close(); terapkanDetail(r); });
  }
};
