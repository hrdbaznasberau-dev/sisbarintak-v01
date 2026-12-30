/* SISBARINTAK - tugas.js: proker, tugas khusus, pengumuman, dan planner. */
'use strict';

// ---------- Alat bersama halaman stage 4 ----------
/** Kerangka halaman dibuat sekali. Penyegaran di latar hanya mengganti isinya, jadi saringan dan ketikan tidak hilang. */
function cangkang(el, kunci, html) {
  if (el.firstElementChild?.dataset.hal === kunci) return false;
  el.innerHTML = `<div data-hal="${esc(kunci)}">${html}</div>`;
  return true;
}
const diHalaman = (el, kunci) => el.isConnected && el.firstElementChild?.dataset.hal === kunci;
/** Mengganti isi sambil mempertahankan teks yang sedang diketik beserta kursornya. */
function lukisAman(el, html) {
  const a = document.activeElement, fokus = a && el.contains(a) && a.id, posisi = fokus && a.selectionStart, isi = [...el.querySelectorAll('textarea[id], input[type=search][id]')].filter(x => x.value).map(x => [x.id, x.value]);
  el.innerHTML = html;
  isi.forEach(([id, v]) => { const x = document.getElementById(id); if (x) x.value = v; });
  const f = fokus && document.getElementById(fokus);
  if (f) { f.focus({ preventScroll: true }); try { f.setSelectionRange(posisi, posisi); } catch { /* bukan kolom teks */ } }
}
const kepalaHalaman = (judul, ket, aksi = '') => `<div class="mb-5 flex flex-wrap items-center justify-between gap-3"><div class="min-w-0"><h1>${judul}</h1><p class="mt-1 text-redup">${ket}</p></div>${aksi && `<div class="flex flex-wrap gap-2 tanpa-cetak">${aksi}</div>`}</div>`;
const cip = (grup, nilai, teks, kini) => `<button type="button" class="cip" data-cip="${grup}" data-nilai="${nilai}" aria-pressed="${kini === nilai}">${teks}</button>`;
const kini = () => new Date(Date.now() + 8 * 3600e3).toISOString().slice(0, 19) + '+08:00';
const geserHari = (t, n) => new Date(Date.parse(t + 'T00:00:00Z') + n * 864e5).toISOString().slice(0, 10);
const jamTeks = iso => iso.slice(11, 16).replace(':', '.');
const fmtTgl = (t, o) => new Intl.DateTimeFormat('id-ID', { timeZone: 'UTC', ...o }).format(new Date(t + 'T00:00:00Z'));
const selisihHari = t => Math.round((Date.parse(t + 'T00:00:00Z') - Date.parse(hariIni() + 'T00:00:00Z')) / 864e5);
const hMin = t => { const n = selisihHari(t); return n === 0 ? 'Hari ini' : n === 1 ? 'Besok' : n > 0 ? 'H-' + n : 'H+' + -n; };
const pilJam = ya => ya ? '<span class="pil pil-hijau">Dalam jam kerja</span>' : '<span class="pil border border-dashed border-emas bg-white text-amber-900">Luar jam kerja</span>';
/** Menjalankan aksi tulis dari tombol lalu memakai balasannya. */
async function jalankan(b, teks, aksi, data, sukses) {
  const r = await sibuk(b, teks, () => api(aksi, data, { tulis: true }));
  if (!r) return;
  if (!r.success) return toast(r.message, 'gagal');
  if (r.message) toast(r.message);
  sukses(r.data);
}

// ============================================================
// TUGAS
// ============================================================
const PRIO = { P0: ['Mendesak', 'bg-red-700 text-white', '!border-t-red-600'], P1: ['Mendesak', 'bg-red-100 text-red-800', '!border-t-red-600'], P2: ['Tinggi', 'pil-jingga', '!border-t-orange-600'], P3: ['Normal', 'bg-blue-100 text-blue-800', '!border-t-blue-600'], P4: ['Rendah', 'pil-abu', '!border-t-slate-500'] };
const pilPrio = p => `<span class="pil ${PRIO[p][1]}">${p} ${PRIO[p][0]}</span>`;
const STATUS_TGS = ['Belum mulai', 'Dikerjakan', 'Selesai'], WARNA_TGS = { 'Belum mulai': 'pil-abu', Dikerjakan: 'pil-langit', Selesai: 'pil-hijau' };
const lewat = x => x.s !== 'Selesai' && x.t < kini();
function teksTenggat(x) {
  const t = x.t.slice(0, 10), n = selisihHari(t);
  if (lewat(x)) return `<b class="text-red-700">Terlambat ${n ? -n + ' hari' : 'sejak ' + jamTeks(x.t)}</b>`;
  return (n === 0 ? 'Hari ini' : n === 1 ? 'Besok' : fmtTgl(t, { weekday: 'short', day: 'numeric', month: 'short' })) + ' ' + jamTeks(x.t);
}
const kelolaTugas = () => punyaIzin('tugas.kelola');
const kunciTugas = () => kelolaTugas() ? ['tugasSemua', 'tugas.semua'] : ['tugasMilik', 'tugas.milik'];
const TG = { tab: 'jalan', papan: false, cip: '', q: '', prio: '', orang: '', hari: '' };

/** SPV melihat satu kartu per proker per tenggat, supaya proker untuk 50 amil tidak menjadi 50 kartu. */
function kartuTugas(d) {
  const p = Object.fromEntries(d.proker.map(x => [x.id, x])), nama = Object.fromEntries((d.amil || []).map(a => [a.id, a.nama])), grup = new Map();
  for (const t of d.tugas) {
    if (!p[t.p] || (TG.orang && t.a !== TG.orang)) continue;
    const k = kelolaTugas() && !TG.orang ? t.p + '|' + t.t : t.id;
    if (!grup.has(k)) grup.set(k, []);
    grup.get(k).push(t);
  }
  return [...grup.values()].map(g => {
    const n = g.length, beres = g.filter(t => t.s === 'Selesai').length, a = g[0];
    return { id: n === 1 ? a.id : '', p: p[a.p], t: a.t, n, beres, nama: n === 1 ? nama[a.a] || '' : n + ' amil', c: a.c, k: g.reduce((j, t) => j + t.k, 0), x: g.map(t => t.x).sort().pop(), s: beres === n ? 'Selesai' : g.some(t => t.s !== 'Belum mulai') ? 'Dikerjakan' : 'Belum mulai' };
  });
}
function saringTugas(semua) {
  const q = TG.q.trim().toLowerCase(), hari = hariIni();
  return semua.filter(x => (!q || (x.p.judul + ' ' + x.nama).toLowerCase().includes(q)) && (!TG.prio || x.p.prioritas === TG.prio) && (!TG.hari || x.t.slice(0, 10) === TG.hari)
    && ({ hari: x.t.slice(0, 10) === hari, telat: lewat(x), mendesak: x.s !== 'Selesai' && /P[01]/.test(x.p.prioritas), selesai: x.s === 'Selesai' }[TG.cip] ?? true))
    .sort((a, b) => (a.s === 'Selesai') - (b.s === 'Selesai') || (a.s === 'Selesai' ? (a.x < b.x ? 1 : -1) : a.t < b.t ? -1 : 1));
}
const hrefTugas = x => x.id ? `href="#/tugas/${esc(x.id)}"` : `href="#/tugas" data-aksi="kelompokTugas" data-p="${esc(x.p.id)}" data-t="${esc(x.t)}"`;
const infoKecil = x => `${x.p.ulang ? `<span class="inline-flex items-center gap-1">${ikon('repeat', 'h-3.5 w-3.5')}${x.p.ulang}</span>` : ''}${x.p.ceklis.length && x.n === 1 ? `<span class="inline-flex items-center gap-1">${ikon('list-checks', 'h-3.5 w-3.5')}${x.c}/${x.p.ceklis.length}</span>` : ''}${x.k ? `<span class="inline-flex items-center gap-1">${ikon('message-circle', 'h-3.5 w-3.5')}${x.k}</span>` : ''}`;
const majuTugas = x => x.n > 1 ? `<div class="mt-2 flex items-center gap-2"><progress class="maju flex-1" max="${x.n}" value="${x.beres}" aria-label="Kemajuan"></progress><span class="text-xs tabular-nums text-redup">${x.beres}/${x.n}</span></div>` : '';
const kartuPapan = x => `<a ${hrefTugas(x)} class="kaca block border-t-4 !bg-white/85 p-3.5 transition hover:-translate-y-0.5 hover:shadow-angkat ${PRIO[x.p.prioritas][2]}"><span class="flex flex-wrap items-center justify-between gap-2">${pilPrio(x.p.prioritas)}<span class="text-xs">${teksTenggat(x)}</span></span><b class="mt-2 block break-words font-semibold">${esc(x.p.judul)}</b>${kelolaTugas() ? `<span class="block text-[13px] text-redup">${esc(x.nama)}</span>` : ''}${majuTugas(x)}<span class="mt-2 flex flex-wrap gap-3 text-xs text-redup empty:hidden">${infoKecil(x)}</span></a>`;
const barisTugas = x => `<li><a ${hrefTugas(x)} class="grid gap-x-4 gap-y-1.5 rounded-kontrol px-2 py-3.5 transition hover:bg-white/80 md:grid-cols-[1.6fr_130px_1fr_150px_110px] md:items-center"><span class="min-w-0"><b class="block break-words font-semibold">${esc(x.p.judul)}</b><span class="flex flex-wrap gap-3 text-xs text-redup empty:hidden">${infoKecil(x)}</span></span><span>${pilPrio(x.p.prioritas)}</span><span class="min-w-0 text-[13px] text-redup">${kelolaTugas() ? esc(x.nama) : esc((x.kat || ''))}${majuTugas(x)}</span><span class="text-[13px]">${teksTenggat(x)}</span><span><span class="pil ${WARNA_TGS[x.s]}">${x.s}</span></span></a></li>`;

function halamanTugas(el, id) {
  if (id) return halamanTugasSatu(el, id);
  const k = kelolaTugas(), [kunci, aksi] = kunciTugas();
  if (cangkang(el, 'tugas', `${kepalaHalaman(k ? 'Tugas dan proker' : 'Tugas saya', k ? 'Bagikan tugas, pantau, dan tindak lanjuti yang telat.' : 'Proker rutin dan tugas khusus dari SPV SDM.', k ? `<button type="button" class="tombol utama max-md:hidden" data-aksi="buatTugas">${ikon('plus')}Buat tugas</button>` : '')}
    ${k ? `<div class="mb-4 inline-flex max-w-full overflow-x-auto rounded-2xl border border-white/70 bg-white/50 p-1" role="tablist">${[['jalan', 'Berjalan'], ['proker', 'Proker rutin'], ['draf', 'Draf']].map(([v, t]) => `<button type="button" class="tab whitespace-nowrap" role="tab" data-tab-tugas="${v}" aria-selected="${TG.tab === v}">${t}</button>`).join('')}</div>` : ''}
    <div data-saring class="kaca mb-4 space-y-3 p-4" ${TG.tab === 'jalan' ? '' : 'hidden'}><div class="grid grid-cols-2 gap-3 ${k ? 'lg:grid-cols-4' : 'lg:grid-cols-3'}"><div class="col-span-2 lg:col-span-1"><label class="label" for="cariTugas">Cari</label><input class="input" id="cariTugas" type="search" autocomplete="off" placeholder="Judul tugas${k ? ' atau nama' : ''}" value="${esc(TG.q)}"></div>
      <div><label class="label" for="prioTugas">Prioritas</label><select class="input" id="prioTugas"><option value="">Semua</option>${Object.keys(PRIO).map(p => `<option value="${p}" ${TG.prio === p ? 'selected' : ''}>${p} ${PRIO[p][0]}</option>`).join('')}</select></div>
      <div><label class="label" for="hariTugas">Tenggat</label><input class="input" id="hariTugas" type="date" value="${TG.hari}"></div>${k ? '<div class="col-span-2 lg:col-span-1"><label class="label" for="orangTugas">Penerima</label><select class="input" id="orangTugas"><option value="">Semua amil</option></select></div>' : ''}</div>
      <div class="flex items-center justify-between gap-3"><div class="flex gap-2 overflow-x-auto p-1" data-cips></div><button type="button" class="tombol garis shrink-0 max-md:hidden" data-papan></button></div></div>
    <div data-isi>${kerangka(4)}</div>${k ? `<button type="button" class="tombol utama fixed bottom-[calc(96px+env(safe-area-inset-bottom))] right-4 z-10 !rounded-full px-5 shadow-angkat md:hidden" data-aksi="buatTugas">${ikon('plus')}Buat</button>` : ''}`)) {
    const lukis = () => { const d = SWR.baca(kunci); if (d && diHalaman(el, 'tugas')) gambarTugasDaftar(el, d); };
    el.firstElementChild.addEventListener('input', e => { const f = { cariTugas: 'q', prioTugas: 'prio', hariTugas: 'hari', orangTugas: 'orang' }[e.target.id]; if (f) { TG[f] = e.target.value; lukis(); } });
    el.firstElementChild.addEventListener('click', e => {
      const c = e.target.closest('[data-cip]'), t = e.target.closest('[data-tab-tugas]');
      if (c) { TG.cip = c.dataset.nilai; lukis(); }
      if (t) { TG.tab = t.dataset.tabTugas; el.querySelectorAll('[data-tab-tugas]').forEach(x => x.setAttribute('aria-selected', x === t)); $('[data-saring]', el).hidden = TG.tab !== 'jalan'; lukis(); }
      if (e.target.closest('[data-papan]')) { TG.papan = !TG.papan; lukis(); }
    });
  }
  swr(kunci, aksi, d => { if (diHalaman(el, 'tugas')) gambarTugasDaftar(el, d); }, p => { if (diHalaman(el, 'tugas')) $('[data-isi]', el).innerHTML = `<section class="kaca">${gagalMuat(p)}</section>`; }, 15000);
}
function gambarTugasDaftar(el, d) {
  const w = $('[data-isi]', el), kat = Object.fromEntries(d.kategori.map(k => [k.id, k.nama]));
  if (TG.tab !== 'jalan' && kelolaTugas()) return gambarProker(w, d, kat);
  const o = $('#orangTugas', el);
  if (o && o.options.length !== d.amil.length + 1) { o.innerHTML = '<option value="">Semua amil</option>' + d.amil.map(a => `<option value="${esc(a.id)}">${esc(a.nama)}</option>`).join(''); o.value = TG.orang; }
  const semua = kartuTugas(d).map(x => ({ ...x, kat: kat[x.p.kategori] })), hasil = saringTugas(semua), telat = semua.filter(lewat).length, papan = TG.papan && matchMedia('(min-width: 768px)').matches;
  $('[data-cips]', el).innerHTML = [['', 'Semua'], ['hari', 'Hari ini'], ['telat', `Terlambat${telat ? ' ' + telat : ''}`], ['mendesak', 'P0-P1'], ['selesai', 'Selesai']].map(([v, t]) => cip('tugas', v, t, TG.cip)).join('');
  $('[data-papan]', el).innerHTML = ikon(papan ? 'list' : 'columns-3') + (papan ? 'Daftar' : 'Papan');
  if (!hasil.length) { w.innerHTML = `<section class="kaca">${semua.length ? kosong('search', 'Tidak ada yang cocok', 'Ubah saringannya.') : kosong('list-checks', 'Belum ada tugas', kelolaTugas() ? 'Buat tugas pertama untuk amil.' : 'Tugas dari SPV SDM akan muncul di sini.')}</section>`; return; }
  if (papan) { w.innerHTML = `<div class="grid items-start gap-4 md:grid-cols-3">${STATUS_TGS.map(s => { const isi = hasil.filter(x => x.s === s); return `<section class="min-w-0 rounded-kartu bg-white/40 p-3" aria-label="${s}"><h2 class="mb-3 flex items-center justify-between px-1 !text-base">${s}<span class="pil ${WARNA_TGS[s]}">${isi.length}</span></h2><div class="space-y-3">${isi.slice(0, 60).map(kartuPapan).join('') || '<p class="px-1 pb-2 text-[13px] text-redup">Kosong</p>'}</div></section>`; }).join('')}</div>`; return; }
  w.innerHTML = `<ul class="space-y-3 md:hidden">${hasil.slice(0, 100).map(x => `<li>${kartuPapan(x)}</li>`).join('')}</ul><section class="kaca p-4 max-md:hidden"><ul class="divide-y divide-garis">${hasil.slice(0, 100).map(barisTugas).join('')}</ul></section>${hasil.length > 100 ? '<p class="mt-3 text-center text-[13px] text-redup">Menampilkan 100 teratas. Pakai saringan untuk mempersempit.</p>' : ''}`;
}
const NAMA_SASARAN = { semua: 'Semua amil', spv: 'Hanya SPV', pimpinan: 'Pimpinan' };
const sasaranTeks = (x, amil) => NAMA_SASARAN[x.sasaran] || (n => n.slice(0, 2).join(', ') + (n.length > 2 ? ` dan ${n.length - 2} lainnya` : ''))(x.nama || x.orang.map(i => (amil.find(a => a.id === i) || {}).nama || i));
function gambarProker(w, d, kat) {
  const draf = TG.tab === 'draf', isi = d.proker.filter(p => draf ? p.status === 'Draf' : p.status === 'Rilis' && p.ulang).reverse();
  w.innerHTML = `<section class="kaca p-4 md:p-5">${isi.length ? `<ul class="divide-y divide-garis">${isi.map(p => `<li class="flex flex-wrap items-center gap-3 py-4"><div class="min-w-0 flex-1 basis-64"><p class="flex flex-wrap items-center gap-2"><b class="break-words font-semibold">${esc(p.judul)}</b>${pilPrio(p.prioritas)}</p><p class="mt-1 text-[13px] text-redup">${p.ulang ? p.ulang + ' pukul ' + jamTeks(p.tenggat) : 'Tenggat ' + waktu(p.tenggat)}, ${esc(sasaranTeks(p, d.amil))}, ${esc(kat[p.kategori] || '')}${p.sampai ? ', sampai ' + tanggal(p.sampai) : ''}</p></div>
    <div class="flex flex-wrap gap-2"><button type="button" class="tombol garis" data-aksi="ubahTugas" data-id="${esc(p.id)}">Ubah</button><button type="button" class="tombol merah" data-aksi="hentikanTugas" data-id="${esc(p.id)}">${draf ? 'Hapus' : 'Hentikan'}</button></div></li>`).join('')}</ul>`
    : draf ? kosong('pencil', 'Tidak ada draf', 'Tugas yang disimpan tanpa dirilis ada di sini.') : kosong('repeat', 'Belum ada proker rutin', 'Buat tugas lalu pilih pengulangannya, misalnya Harian.')}</section>`;
}
function dialogKelompok(pid, t) {
  const d = SWR.baca('tugasSemua'), p = d?.proker.find(x => x.id === pid);
  if (!p) return;
  const nama = Object.fromEntries(d.amil.map(a => [a.id, a.nama])), isi = d.tugas.filter(x => x.p === pid && x.t === t).sort((a, b) => STATUS_TGS.indexOf(a.s) - STATUS_TGS.indexOf(b.s));
  bukaDialog(p.judul, `<div class="flex flex-wrap items-center gap-2">${pilPrio(p.prioritas)}<span class="text-[13px] text-redup">Tenggat ${waktu(t)}</span></div>${majuTugas({ n: isi.length, beres: isi.filter(x => x.s === 'Selesai').length })}
    <ul class="mt-3 divide-y divide-garis">${isi.map(x => `<li><a href="#/tugas/${esc(x.id)}" data-tutup class="flex items-center gap-3 rounded-kontrol py-3 hover:bg-mint"><span class="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-mint text-xs font-bold text-zamrud-hutan">${inisial(nama[x.a] || x.a)}</span><span class="min-w-0 flex-1"><b class="block break-words font-semibold">${esc(nama[x.a] || x.a)}</b>${x.x ? `<span class="text-xs text-redup">${waktu(x.x)}</span>` : lewat(x) ? `<span class="text-xs">${teksTenggat(x)}</span>` : ''}</span><span class="pil ${WARNA_TGS[x.s]}">${x.s}</span></a></li>`).join('')}</ul>
    <button type="button" class="tombol garis mt-4 w-full" data-aksi="ubahTugas" data-id="${esc(p.id)}">${ikon('pencil')}Ubah tugas ini</button>`);
}

// ---------- Detail ----------
let tugasKini = null;
function halamanTugasSatu(el, id) {
  const k = 'tugas:' + id;
  if (cangkang(el, k, kerangka(3))) tugasKini = null;
  swr(k, 'tugas.detail', d => { if (diHalaman(el, k)) gambarTugasSatu(el, d); }, p => { if (diHalaman(el, k)) el.firstElementChild.innerHTML = `<a class="tombol polos -ml-4 mb-3" href="#/tugas">${ikon('arrow-left')}Kembali</a><section class="kaca">${gagalMuat(p)}</section>`; }, 0, { id });
}
const daftarLampiran = (isi, hapus) => isi.length ? `<ul class="grid gap-2 sm:grid-cols-2">${isi.map(l => `<li class="flex items-center gap-1 rounded-kontrol border border-garis bg-white/80"><button type="button" class="flex min-h-[52px] min-w-0 flex-1 items-center gap-2.5 px-3 text-left font-medium" data-aksi="bukaLampiran" data-id="${esc(l.id)}">${ikon(l.mime === 'application/pdf' ? 'file-text' : 'image')}<span class="min-w-0 break-words text-[13px]">${esc(l.nama)}</span></button>${hapus && l.oleh === S.boot.akun.id ? `<button type="button" class="tombol polos w-11 px-0" data-aksi="hapusLampiran" data-id="${esc(l.id)}" aria-label="Hapus ${esc(l.nama)}">${ikon('trash-2')}</button>` : ''}</li>`).join('')}</ul>` : '';
function gambarTugasSatu(el, d) {
  const t = d.tugas, p = d.proker, b = d.boleh, telat = lewat(t), beres = t.s === 'Selesai', bolehUbah = b.kelola && p.status === 'Rilis';
  tugasKini = d;
  const status = `<div class="grid grid-cols-3 gap-1 rounded-2xl border border-garis bg-white p-1" role="group" aria-label="Status tugas">${STATUS_TGS.map(s => `<button type="button" class="min-h-[44px] rounded-kontrol px-1 text-[13px] font-semibold transition ${t.s === s ? 'bg-zamrud-tua text-white' : 'text-redup hover:bg-mint'}" data-aksi="statusTugas" data-status="${s}" aria-pressed="${t.s === s}">${s}</button>`).join('')}</div>`;
  lukisAman(el.firstElementChild, `<a class="tombol polos -ml-4 mb-2" href="#/tugas">${ikon('arrow-left')}Kembali</a>
    <div class="mb-4"><div class="mb-2 flex flex-wrap items-center gap-2">${pilPrio(p.prioritas)}<span class="pil ${WARNA_TGS[t.s]}">${t.s}</span>${p.ulang ? `<span class="pil pil-nila">Proker ${p.ulang.toLowerCase()}</span>` : '<span class="pil pil-tosca">Tugas khusus</span>'}</div><h1 class="break-words">${esc(p.judul)}</h1></div>
    ${telat ? `<p class="mb-4 flex items-center gap-3 rounded-kontrol bg-red-700 px-4 py-3 font-semibold text-white" role="status">${ikon('circle-alert')}Lewat tenggat ${hMin(t.t.slice(0, 10)) === 'Hari ini' ? 'sejak pukul ' + jamTeks(t.t) : hMin(t.t.slice(0, 10))}</p>` : ''}
    <div class="grid grid-cols-1 items-start gap-5 lg:grid-cols-[1fr_340px]"><div class="min-w-0 space-y-5">
      ${p.deskripsi || d.lampiran.length ? `<section class="kaca space-y-3 p-5"><h2>Penjelasan</h2>${p.deskripsi ? `<p class="whitespace-pre-line break-words">${esc(p.deskripsi)}</p>` : ''}${daftarLampiran(d.lampiran)}</section>` : ''}
      ${p.ceklis.length ? `<section class="kaca p-5"><div class="mb-2 flex items-center justify-between gap-3"><h2>Sub-tugas</h2><span class="text-[13px] tabular-nums text-redup">${t.ceklis.length} dari ${p.ceklis.length}</span></div><progress class="maju mb-3" max="${p.ceklis.length}" value="${t.ceklis.length}" aria-label="Sub-tugas selesai"></progress><ul>${p.ceklis.map((c, i) => `<li><label class="flex min-h-[48px] ${b.status && !beres ? 'cursor-pointer' : ''} items-center gap-3 py-1"><input type="checkbox" class="h-6 w-6 shrink-0 accent-emerald-700" data-ceklis="${i}" ${t.ceklis.includes(i) ? 'checked' : ''} ${b.status && !beres ? '' : 'disabled'}><span class="min-w-0 break-words ${t.ceklis.includes(i) ? 'text-redup line-through' : ''}">${esc(c)}</span></label></li>`).join('')}</ul></section>` : ''}
      ${d.bukti.length || b.status ? `<section class="kaca space-y-3 p-5"><h2>Hasil kerja</h2>${daftarLampiran(d.bukti, b.status) || '<p class="text-[13px] text-redup">Foto atau PDF hasil kerja, opsional.</p>'}${b.status && d.bukti.length < 5 ? `<label class="tombol garis cursor-pointer focus-within:outline focus-within:outline-[3px] focus-within:outline-zamrud">${ikon('paperclip')}<span>Tambah file</span><input type="file" class="sr-only" accept="image/*,application/pdf" data-bukti aria-label="Tambah file hasil kerja"></label>` : ''}</section>` : ''}
      <section class="kaca p-5"><h2 class="mb-3">Komentar</h2>${d.komentar.length ? `<ul class="mb-4 space-y-3">${d.komentar.map(k => `<li class="flex gap-3 ${k.akun === S.boot.akun.id ? 'flex-row-reverse text-right' : ''}"><span class="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-mint text-xs font-bold text-zamrud-hutan">${inisial(k.nama)}</span><div class="min-w-0 rounded-kartu ${k.akun === S.boot.akun.id ? 'bg-mint' : 'bg-white'} px-4 py-2.5 text-left"><p class="text-xs text-redup"><b class="text-tinta">${esc(k.nama)}</b>, ${waktu(k.waktu)}</p><p class="whitespace-pre-line break-words">${esc(k.isi)}</p></div></li>`).join('')}</ul>` : '<p class="mb-3 text-[13px] text-redup">Belum ada komentar.</p>'}
        ${b.komentar ? `<div class="flex items-end gap-2"><label class="sr-only" for="komentar">Tulis komentar</label><textarea class="input min-h-[46px] flex-1" id="komentar" rows="1" maxlength="1000" placeholder="Tulis komentar"></textarea><button type="button" class="tombol utama w-12 px-0" data-aksi="kirimKomentar" aria-label="Kirim komentar">${ikon('send')}</button></div>` : ''}</section>
    </div><div class="min-w-0 space-y-5 lg:sticky lg:top-20">
      ${b.status ? `<section class="kaca z-10 p-4 max-lg:sticky max-lg:bottom-[calc(92px+env(safe-area-inset-bottom))] max-lg:!bg-white/95 max-lg:shadow-angkat max-md:order-last lg:p-5"><h2 class="mb-3 max-lg:sr-only">Ubah status</h2>${status}</section>` : ''}
      <section class="kaca p-5"><h2 class="mb-1">Rincian</h2>${barisInfo([['Penerima', t.nama], ['Tenggat', `${waktu(t.t)}${beres ? '' : ` <span class="pil ${telat ? 'pil-merah' : 'pil-emas'}">${hMin(t.t.slice(0, 10))}</span>`}`, true], ['Kategori', (d.kategori.find(k => k.id === p.kategori) || {}).nama], ['Berulang', p.ulang || 'Tidak'], ['Selesai', t.x && `${waktu(t.x)} <span class="block pt-1">${pilJam(t.j)}</span>`, !!t.x]])}
        ${b.kelola ? `<div class="mt-4 grid gap-2">${beres ? `<button type="button" class="tombol garis" data-aksi="kembalikanTugas">${ikon('undo-2')}Kembalikan, belum beres</button>` : `<button type="button" class="tombol ${telat ? 'merah' : 'garis'}" data-aksi="ingatkanTugas" data-id="${esc(t.id)}">${ikon('bell-ring')}${telat ? 'Tegur' : 'Ingatkan'}</button>`}${bolehUbah ? `<button type="button" class="tombol garis" data-aksi="ubahTugas" data-id="${esc(p.id)}">${ikon('pencil')}Ubah tugas</button><button type="button" class="tombol polos !text-red-800" data-aksi="hentikanTugas" data-id="${esc(p.id)}">${p.ulang ? 'Hentikan proker' : 'Batalkan tugas'}</button>` : ''}</div>` : ''}</section>
      <section class="kaca p-5"><h2 class="mb-3">Riwayat perubahan</h2>${d.riwayat.length ? `<ol class="space-y-3 border-l-2 border-garis pl-4">${d.riwayat.map(r => `<li><p class="font-medium">${esc(r.dari)} menjadi ${esc(r.ke.toLowerCase())}</p><p class="text-xs text-redup">${esc(r.nama)}, ${waktu(r.waktu)}</p><p class="mt-1">${pilJam(r.jam)}</p></li>`).join('')}</ol>` : '<p class="text-[13px] text-redup">Belum ada perubahan status.</p>'}<p class="mt-3 text-xs text-redup">Penanda jam kerja hanya petunjuk, bukan penilaian.</p></section>
    </div></div>`);
}
function terapkanTugas(d) {
  SWR.tulis('tugas:' + d.tugas.id, d);
  SWR.basi('tugasMilik', 'tugasSemua');
  if (diHalaman($('#isi'), 'tugas:' + d.tugas.id)) gambarTugasSatu($('#isi'), d);
  segarkanBoot(true);
}
document.addEventListener('change', e => {
  const c = e.target.closest?.('[data-ceklis]'), f = e.target.closest?.('[data-bukti]');
  if (c && tugasKini) {
    const id = tugasKini.tugas.id, selesai = [...document.querySelectorAll('[data-ceklis]:checked')].map(x => Number(x.dataset.ceklis));
    // Centang tampil seketika. Pengiriman berurutan supaya ketukan cepat tidak saling menimpa.
    antreanCeklis = antreanCeklis.then(async () => { const r = await api('tugas.ceklis', { id, selesai }, { tulis: true }); if (r.success) { SWR.tulis('tugas:' + id, r.data); SWR.basi('tugasMilik', 'tugasSemua'); if (!--menungguCeklis && diHalaman($('#isi'), 'tugas:' + id)) gambarTugasSatu($('#isi'), r.data); } else { menungguCeklis--; toast(r.message, 'gagal'); const x = SWR.baca('tugas:' + id); if (x && diHalaman($('#isi'), 'tugas:' + id)) gambarTugasSatu($('#isi'), x); } });
    menungguCeklis++;
  }
  if (f && f.files[0] && tugasKini) {
    const id = tugasKini.tugas.id, wadah = f.parentElement;
    wadah.classList.add('pointer-events-none', 'opacity-60'); $('span', wadah).textContent = 'Mengunggah...';
    unggahLampiran('TUGAS', id, f.files[0]).then(() => { toast('File ditambahkan.'); segarkanTugas(id); }, z => { toast(z.message, 'gagal'); segarkanTugas(id); });
  }
});
let antreanCeklis = Promise.resolve(), menungguCeklis = 0;
async function segarkanTugas(id) { const r = await api('tugas.detail', { id }); if (r.success) terapkanTugas(r.data); }
async function unggahLampiran(jenis, ref, file, kunci = crypto.randomUUID()) {
  const s = await siapkanFile(file, 1600, 0.8), r = await api('lampiran.unggah', { jenis, ref, kunci, nama: file.name, isi: await keBase64(s.blob) }, { tulis: true });
  if (!r.success) throw new Error(r.message);
  return r.data;
}

// ---------- Formulir ----------
/** Daftar nama yang bisa dicari dan dicentang. Dipakai tugas, acara, dan monev. */
const pilihOrang = (isi, terpilih = [], label = 'Cari nama') => `<div class="rounded-kontrol border border-garis bg-white/80 p-3"><label class="sr-only" for="cariOrang">${label}</label><input class="input" id="cariOrang" type="search" autocomplete="off" placeholder="${label}"><ul class="mt-2 max-h-56 overflow-y-auto">${isi.map(a => `<li data-orang="${esc((a.nama + ' ' + a.ket).toLowerCase())}"><label class="flex min-h-[48px] cursor-pointer items-center gap-3 rounded-kontrol px-2 hover:bg-mint"><input type="checkbox" class="h-5 w-5 shrink-0 accent-emerald-700" name="orang" value="${esc(a.id)}" ${terpilih.includes(a.id) ? 'checked' : ''}><span class="min-w-0 py-1"><b class="block break-words font-medium">${esc(a.nama)}</b><span class="text-xs text-redup">${esc(a.ket)}</span></span></label></li>`).join('')}</ul></div>`;
const pasangCariOrang = akar => $('#cariOrang', akar)?.addEventListener('input', e => { const q = e.target.value.trim().toLowerCase(); akar.querySelectorAll('[data-orang]').forEach(l => { l.hidden = !!q && !l.dataset.orang.includes(q); }); });
const segmen = (nama, isi, pilih) => `<div class="flex flex-wrap gap-2" role="radiogroup">${isi.map(([v, t]) => `<label class="flex min-h-[44px] cursor-pointer items-center rounded-full border-2 border-garis bg-white px-4 text-[13px] font-semibold text-redup transition has-[:checked]:border-zamrud has-[:checked]:bg-mint has-[:checked]:text-zamrud-hutan has-[:focus-visible]:outline has-[:focus-visible]:outline-[3px] has-[:focus-visible]:outline-zamrud"><input type="radio" class="sr-only" name="${nama}" value="${v}" ${v === pilih ? 'checked' : ''}>${t}</label>`).join('')}</div>`;
const denganPeran = amil => amil.map(a => ({ ...a, ket: namaPeran(a.peran) }));

async function formTugas(p) {
  let d = SWR.baca('tugasSemua');
  if (!d) { const r = await api('tugas.semua'); if (!r.success) return toast(r.message, 'gagal'); SWR.tulis('tugasSemua', r.data); d = r.data; }
  if (typeof p === 'string') p = d.proker.find(x => x.id === p);
  const terbit = p?.status === 'Rilis', x = p || { prioritas: 'P3', sasaran: 'orang', orang: [], ceklis: [], ulang: '', tenggat: hariIni() + 'T15:30' };
  let id = p?.id || '', file = [];
  const baris = v => `<li class="flex gap-2"><input class="input" name="ceklis" maxlength="150" value="${esc(v)}" aria-label="Sub-tugas" autocomplete="off"><button type="button" class="tombol polos w-11 px-0" data-buang aria-label="Hapus sub-tugas">${ikon('x')}</button></li>`;
  const dlg = bukaDialog(p ? 'Ubah tugas' : 'Buat tugas', `<form class="space-y-5" novalidate>
    <div><label class="label" for="judulT">Judul</label><input class="input" id="judulT" name="judul" maxlength="120" autocomplete="off" value="${esc(x.judul)}" placeholder="Contoh: Rekap berkas harian"></div>
    <div><label class="label" for="desT">Penjelasan <span class="font-normal text-redup">(opsional)</span></label><textarea class="input min-h-[88px]" id="desT" name="deskripsi" maxlength="2000">${esc(x.deskripsi)}</textarea></div>
    ${terbit ? `<p class="rounded-kontrol bg-mint p-3 text-[13px] text-zamrud-hutan">Penerima${x.ulang ? ', pengulangan,' : ''} dan sub-tugas tidak bisa diganti setelah dirilis.</p>` : `<fieldset><legend class="label">Penerima</legend>${segmen('sasaran', [['orang', 'Orang tertentu'], ['semua', 'Semua amil'], ['spv', 'Hanya SPV']], x.sasaran)}<div class="mt-3" data-orang-tertentu>${pilihOrang(denganPeran(d.amil), x.orang)}</div></fieldset>`}
    <fieldset><legend class="label">Prioritas</legend>${segmen('prioritas', Object.keys(PRIO).map(k => [k, k + ' ' + PRIO[k][0]]), x.prioritas)}</fieldset>
    <div class="grid gap-4 sm:grid-cols-2"><div><label class="label" for="katT">Kategori</label><select class="input" id="katT" name="kategori">${d.kategori.filter(k => k.aktif || k.id === x.kategori).map(k => `<option value="${esc(k.id)}" ${k.id === x.kategori ? 'selected' : ''}>${esc(k.nama)}</option>`).join('')}</select></div>
      <div><label class="label" for="tgT">${x.ulang && terbit ? 'Tenggat pertama' : 'Tenggat'} (WITA)</label><input class="input" id="tgT" name="tenggat" type="datetime-local" value="${x.tenggat.slice(0, 16)}"></div>
      ${terbit ? '' : `<div><label class="label" for="ulT">Berulang</label><select class="input" id="ulT" name="ulang">${[['', 'Tidak, sekali saja'], ['Harian', 'Harian (hari kerja)'], ['Mingguan', 'Mingguan'], ['Bulanan', 'Bulanan'], ['Tahunan', 'Tahunan']].map(([v, t]) => `<option value="${v}" ${v === x.ulang ? 'selected' : ''}>${t}</option>`).join('')}</select></div>`}
      <div data-sampai ${x.ulang ? '' : 'hidden'}><label class="label" for="spT">Berhenti pada <span class="font-normal text-redup">(opsional)</span></label><input class="input" id="spT" name="sampai" type="date" value="${x.sampai || ''}"></div></div>
    <p class="text-[13px] text-redup" data-ket-wa></p>
    ${terbit ? '' : `<div><p class="label">Sub-tugas <span class="font-normal text-redup">(opsional)</span></p><ul class="space-y-2" data-ceklis-isi>${x.ceklis.map(baris).join('')}</ul><button type="button" class="tombol polos -ml-3 mt-1" data-tambah>${ikon('plus')}Tambah sub-tugas</button></div>`}
    <div><p class="label">Lampiran <span class="font-normal text-redup">(opsional, maksimal 5)</span></p><ul class="mb-2 space-y-1 text-[13px] empty:hidden" data-file></ul><label class="tombol garis cursor-pointer focus-within:outline focus-within:outline-[3px] focus-within:outline-zamrud">${ikon('paperclip')}Pilih file<input type="file" class="sr-only" multiple accept="image/*,application/pdf" aria-label="Pilih lampiran"></label></div>
    ${kotakGalat}<div class="grid gap-2 ${terbit ? '' : 'grid-cols-2'}">${terbit ? '' : '<button type="submit" class="tombol garis" value="draf">Simpan draf</button>'}<button type="submit" class="tombol utama" value="rilis">${terbit ? 'Simpan' : 'Rilis tugas'}</button></div></form>`);
  const f = $('form', dlg), atur = () => {
    const s = f.elements.sasaran?.value, u = terbit ? x.ulang : f.elements.ulang.value;
    if (!terbit) $('[data-orang-tertentu]', f).hidden = s !== 'orang';
    $('[data-sampai]', f).hidden = !u;
    $('[data-ket-wa]', f).textContent = terbit ? (u ? 'Perubahan jam berlaku mulai terbitan berikutnya.' : '') : u ? 'Proker rutin dihitung di statistik kinerja dan hanya dikabari di aplikasi.' : 'Tugas khusus dikabari di aplikasi dan lewat WhatsApp.';
  };
  const lukisFile = () => { $('[data-file]', f).innerHTML = file.map((z, i) => `<li class="flex items-center gap-2">${ikon('file-text', 'h-4 w-4')}<span class="min-w-0 flex-1 break-words">${esc(z.f.name)}${z.beres ? ' (terunggah)' : ''}</span>${z.beres ? '' : `<button type="button" class="tombol polos w-11 px-0" data-buang-file="${i}" aria-label="Batal lampirkan ${esc(z.f.name)}">${ikon('x', 'h-4 w-4')}</button>`}</li>`).join(''); };
  pasangCariOrang(f); atur();
  f.addEventListener('change', e => { if (e.target.type === 'file') { for (const z of e.target.files) if (file.length < 5) file.push({ f: z, kunci: crypto.randomUUID() }); else { toast('Lampiran maksimal 5 file.', 'gagal'); break; } e.target.value = ''; lukisFile(); } else atur(); });
  f.addEventListener('click', e => {
    if (e.target.closest('[data-tambah]')) { const u = $('[data-ceklis-isi]', f); u.insertAdjacentHTML('beforeend', baris('')); u.lastElementChild.firstElementChild.focus(); }
    e.target.closest('[data-buang]')?.parentElement.remove();
    const z = e.target.closest('[data-buang-file]'); if (z) { file.splice(z.dataset.buangFile, 1); lukisFile(); }
  });
  f.addEventListener('submit', e => {
    e.preventDefault();
    const v = new FormData(f), rilis = e.submitter?.value !== 'draf', g = $('[data-galat]', f), antre = file.filter(z => !z.beres);
    const isi = { judul: v.get('judul'), deskripsi: v.get('deskripsi'), prioritas: v.get('prioritas'), kategori: v.get('kategori'), tenggat: v.get('tenggat'), sampai: $('[data-sampai]', f).hidden ? '' : v.get('sampai'), sasaran: v.get('sasaran'), orang: v.getAll('orang'), ulang: v.get('ulang') || '', ceklis: v.getAll('ceklis') };
    g.hidden = true;
    sibuk(e.submitter || $('[value=rilis]', f), rilis && !terbit ? 'Merilis...' : 'Menyimpan...', async () => {
      const lain = [...f.querySelectorAll('[type=submit]')]; lain.forEach(b => { b.disabled = true; });
      try {
        // Lampiran harus sudah menempel sebelum tugas dirilis, jadi disimpan sebagai draf dulu.
        let r = await api('tugas.simpan', { ...isi, id, rilis: rilis && !terbit && !antre.length }, { tulis: true });
        if (!r.success) throw new Error(r.message);
        id = r.data.id;
        for (const z of antre) { await unggahLampiran('PROKER', id, z.f, z.kunci); z.beres = true; lukisFile(); }
        if (antre.length && rilis && !terbit) { r = await api('tugas.rilis', { id }, { tulis: true }); if (!r.success) throw new Error(r.message); }
        dlg.close(); toast(r.message);
        if (!terbit) TG.tab = rilis ? 'jalan' : 'draf';
        SWR.basi('tugasSemua', 'agenda'); muatTugas(); segarkanBoot(true);
      } catch (z) { g.textContent = z.message; g.hidden = false; g.scrollIntoView({ block: 'nearest' }); }
      finally { lain.forEach(b => { b.disabled = false; }); }
    });
  });
}
/** Menggambar ulang halaman yang sedang terbuka setelah data tugas berubah. */
function muatTugas() { const { nama, param } = rute(), el = $('#isi'); if (nama === 'tugas') { if (!param) el.innerHTML = ''; halamanTugas(el, param); } }

// ============================================================
// PENGUMUMAN DAN PLANNER
// ============================================================
const AG = { bulan: '', hari: '' };
const pilSasaran = a => `<span class="pil ${a.sasaran === 'semua' ? 'pil-hijau' : 'pil-nila'} whitespace-normal">${esc(sasaranTeks(a, []))}</span>`;
const pilHmin = a => { const n = selisihHari(a.waktu.slice(0, 10)); return n < 0 ? '<span class="pil pil-abu">Sudah lewat</span>' : `<span class="pil ${n < 2 ? 'bg-emas font-bold text-tinta' : 'pil-emas'}">${hMin(a.waktu.slice(0, 10))}</span>`; };
const barisAcara = a => `<li><button type="button" class="flex w-full items-start gap-3 rounded-kontrol px-2 py-3 text-left transition hover:bg-white/80" data-aksi="bukaAcara" data-id="${esc(a.id)}"><span class="grid w-12 shrink-0 place-items-center rounded-kontrol bg-krem py-1.5 text-amber-950"><b class="font-judul text-lg leading-5">${Number(a.waktu.slice(8, 10))}</b><span class="text-[11px]">${fmtTgl(a.waktu.slice(0, 10), { month: 'short' })}</span></span><span class="min-w-0 flex-1"><b class="block break-words font-semibold">${esc(a.judul)}</b><span class="block break-words text-[13px] text-redup">${a.tugas ? 'Tenggat ' : ''}${jamTeks(a.waktu)} WITA${a.lokasi ? ', ' + esc(a.lokasi) : ''}</span><span class="mt-1 flex flex-wrap gap-1.5">${pilHmin(a)}${a.tugas ? '<span class="pil pil-langit">Tugas umum</span>' : pilSasaran(a)}</span></span></button></li>`;
function halamanAgenda(el, id) {
  AG.bulan ||= hariIni().slice(0, 7);
  if (cangkang(el, 'agenda', `${kepalaHalaman('Pengumuman dan planner', 'Acara, rapat, dan agenda lembaga.', kelolaTugas() ? `<button type="button" class="tombol utama" data-aksi="buatAcara">${ikon('plus')}Rilis acara</button>` : '')}<div class="grid grid-cols-1 items-start gap-5 lg:grid-cols-[1fr_360px]"><section class="kaca p-4 md:p-5" data-kalender>${kerangka(3)}</section><section class="kaca p-4 md:p-5"><h2 class="mb-2" data-judul-acara></h2><div data-acara>${kerangka(2)}</div></section></div>`))
    el.firstElementChild.addEventListener('click', e => {
      const g = e.target.closest('[data-geser]'), h = e.target.closest('[data-hari]');
      if (g) { const [y, m] = AG.bulan.split('-').map(Number); AG.bulan = g.dataset.geser === '0' ? hariIni().slice(0, 7) : new Date(Date.UTC(y, m - 1 + Number(g.dataset.geser), 1)).toISOString().slice(0, 7); AG.hari = ''; }
      if (h) AG.hari = AG.hari === h.dataset.hari ? '' : h.dataset.hari;
      if (e.target.closest('[data-semua-acara]')) AG.hari = '';
      if (g || h || e.target.closest('[data-semua-acara]')) gambarAgenda(el, SWR.baca('agenda'));
    });
  swr('agenda', 'acara.daftar', d => { if (diHalaman(el, 'agenda')) gambarAgenda(el, d); }, p => { if (diHalaman(el, 'agenda')) $('[data-acara]', el).innerHTML = gagalMuat(p); }, 15000).then(() => { if (id && rute().param === id) { history.replaceState(null, '', '#/agenda'); dialogAcara(id); } });
}
function gambarAgenda(el, d) {
  if (!d) return;
  const [y, m] = AG.bulan.split('-').map(Number), awal = AG.bulan + '-01', geser = (new Date(awal + 'T00:00:00Z').getUTCDay() + 6) % 7, jumlah = new Date(Date.UTC(y, m, 0)).getUTCDate(), kini = hariIni(), per = {};
  d.acara.forEach(a => (per[a.waktu.slice(0, 10)] ||= []).push(a));
  const sel = Array.from({ length: geser + jumlah }, (_, i) => { if (i < geser) return '<span></span>'; const t = geserHari(awal, i - geser), n = per[t]?.length || 0, h = new Date(t + 'T00:00:00Z').getUTCDay(), libur = !d.kerja.hari.includes(h) || d.kerja.libur.includes(t);
    return `<button type="button" data-hari="${t}" aria-pressed="${AG.hari === t}" aria-label="${fmtTgl(t, { day: 'numeric', month: 'long' })}${n ? ', ' + n + ' acara' : ''}" class="relative grid min-h-[46px] place-items-center rounded-kontrol pb-1.5 font-medium tabular-nums transition hover:bg-mint aria-pressed:bg-zamrud-tua aria-pressed:text-white md:min-h-[64px] ${libur && AG.hari !== t ? 'text-red-700' : ''} ${t === kini ? 'ring-2 ring-inset ring-zamrud' : ''}">${i - geser + 1}${n ? `<span class="absolute bottom-1.5 flex gap-0.5">${'<i class="h-1.5 w-1.5 rounded-full bg-emas"></i>'.repeat(Math.min(3, n))}</span>` : ''}</button>`; });
  $('[data-kalender]', el).innerHTML = `<div class="mb-3 flex items-center justify-between gap-2"><h2>${fmtTgl(awal, { month: 'long', year: 'numeric' })}</h2><div class="flex"><button type="button" class="tombol polos w-11 px-0" data-geser="-1" aria-label="Bulan sebelumnya">${ikon('chevron-left')}</button><button type="button" class="tombol polos px-2" data-geser="0">Hari ini</button><button type="button" class="tombol polos w-11 px-0" data-geser="1" aria-label="Bulan berikutnya">${ikon('chevron-right')}</button></div></div>
    <div class="grid grid-cols-7 gap-1 text-center text-xs font-semibold text-redup">${['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'].map(h => `<span class="py-1">${h}</span>`).join('')}</div><div class="grid grid-cols-7 gap-1">${sel.join('')}</div><p class="mt-3 text-xs text-redup"><i class="mr-1 inline-block h-1.5 w-1.5 rounded-full bg-emas align-middle"></i>ada acara, tanggal merah berarti bukan hari kerja</p>`;
  const isi = AG.hari ? per[AG.hari] || [] : d.acara.filter(a => a.waktu.slice(0, 10) >= kini).slice(0, 20);
  $('[data-judul-acara]', el).textContent = AG.hari ? fmtTgl(AG.hari, { weekday: 'long', day: 'numeric', month: 'long' }) : 'Acara terdekat';
  $('[data-acara]', el).innerHTML = (isi.length ? `<ul class="divide-y divide-garis">${isi.map(barisAcara).join('')}</ul>` : kosong('calendar-days', AG.hari ? 'Tidak ada acara' : 'Belum ada acara', AG.hari ? 'Pilih tanggal lain.' : 'Acara yang dirilis SPV SDM muncul di sini.')) + (AG.hari ? '<button type="button" class="tombol polos mt-2 w-full" data-semua-acara>Lihat acara terdekat</button>' : '');
}
async function dialogAcara(id) {
  let d = SWR.baca('agenda'), a = d?.acara.find(x => x.id === id);
  if (!a) { const r = await api('acara.daftar'); if (!r.success) return toast(r.message, 'gagal'); SWR.tulis('agenda', r.data); a = r.data.acara.find(x => x.id === id); }
  if (!a) return toast('Acara ini sudah dibatalkan.', 'info');
  bukaDialog(a.judul, `<div class="mb-3 flex flex-wrap gap-2">${pilHmin(a)}${a.tugas ? '<span class="pil pil-langit">Tugas umum</span>' : pilSasaran(a)}</div>${barisInfo([['Waktu', fmtTgl(a.waktu.slice(0, 10), { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) + ', ' + jamTeks(a.waktu) + ' WITA'], ['Tempat', a.lokasi], ['Peserta', a.nama.join(', ')], ['Wakil', a.wakil.map(w => `${w.namaKe} mewakili ${w.namaDari}`).join(', ')]])}${a.deskripsi ? `<p class="mt-3 whitespace-pre-line break-words">${esc(a.deskripsi)}</p>` : ''}
    ${kelolaTugas() && !a.tugas && a.waktu > kini() ? `<div class="mt-5 grid grid-cols-2 gap-2"><button type="button" class="tombol merah" data-aksi="batalAcara" data-id="${esc(a.id)}">Batalkan</button><button type="button" class="tombol garis" data-aksi="ubahAcara" data-id="${esc(a.id)}">Ubah</button></div>` : a.tugas ? '<a class="tombol garis mt-5 w-full" href="#/tugas" data-tutup>Buka tugas</a>' : ''}`, 'kecil');
}
async function formAcara(id) {
  let d = SWR.baca('agenda');
  if (!d?.amil.length) { const r = await api('acara.daftar'); if (!r.success) return toast(r.message, 'gagal'); SWR.tulis('agenda', r.data); d = r.data; }
  const a = d.acara.find(x => x.id === id) || { sasaran: 'semua', orang: [], wakil: [], waktu: (AG.hari > hariIni() ? AG.hari : geserHari(hariIni(), 1)) + 'T09:00' };
  const pilih = (v, k) => `<select class="input" name="${k}" aria-label="${k === 'dari' ? 'Yang berhalangan' : 'Wakilnya'}"><option value="">${k === 'dari' ? 'Berhalangan' : 'Diwakili'}</option>${d.amil.map(x => `<option value="${esc(x.id)}" ${x.id === v ? 'selected' : ''}>${esc(x.nama)}</option>`).join('')}</select>`;
  const baris = (w = {}) => `<li class="flex items-center gap-2">${pilih(w.dari, 'dari')}${pilih(w.ke, 'ke')}<button type="button" class="tombol polos w-11 px-0" data-buang aria-label="Hapus wakil">${ikon('x')}</button></li>`;
  const dlg = bukaDialog(id ? 'Ubah acara' : 'Rilis acara', `<form class="space-y-5" novalidate><div><label class="label" for="judulA">Judul acara</label><input class="input" id="judulA" name="judul" maxlength="120" autocomplete="off" value="${esc(a.judul)}"></div>
    <div class="grid gap-4 sm:grid-cols-2"><div><label class="label" for="wkA">Tanggal dan jam (WITA)</label><input class="input" id="wkA" name="waktu" type="datetime-local" value="${a.waktu.slice(0, 16)}"></div><div><label class="label" for="lkA">Tempat</label><input class="input" id="lkA" name="lokasi" maxlength="120" autocomplete="off" value="${esc(a.lokasi)}"></div></div>
    <div><label class="label" for="dsA">Keterangan <span class="font-normal text-redup">(opsional)</span></label><textarea class="input min-h-[80px]" id="dsA" name="deskripsi" maxlength="1000">${esc(a.deskripsi)}</textarea></div>
    <fieldset><legend class="label">Peserta</legend>${segmen('sasaran', [['semua', 'Semua amil'], ['pimpinan', 'Pimpinan'], ['spv', 'SPV'], ['orang', 'Orang tertentu']], a.sasaran)}<div class="mt-3" data-orang-tertentu>${pilihOrang(denganPeran(d.amil), a.orang)}</div></fieldset>
    <div><p class="label">Wakil bila berhalangan <span class="font-normal text-redup">(opsional)</span></p><ul class="space-y-2" data-wakil>${a.wakil.map(baris).join('')}</ul><button type="button" class="tombol polos -ml-3 mt-1" data-tambah>${ikon('plus')}Tambah wakil</button></div>
    ${kotakGalat}<button type="submit" class="tombol utama w-full">${id ? 'Simpan perubahan' : 'Rilis acara'}</button></form>`);
  const f = $('form', dlg), atur = () => { $('[data-orang-tertentu]', f).hidden = f.elements.sasaran.value !== 'orang'; };
  pasangCariOrang(f); atur(); f.addEventListener('change', atur);
  f.addEventListener('click', e => { if (e.target.closest('[data-tambah]')) $('[data-wakil]', f).insertAdjacentHTML('beforeend', baris()); e.target.closest('[data-buang]')?.parentElement.remove(); });
  pasangForm(f, 'Menyimpan...', () => { const v = new FormData(f), ke = v.getAll('ke'); return api('acara.simpan', { id, judul: v.get('judul'), waktu: v.get('waktu'), lokasi: v.get('lokasi'), deskripsi: v.get('deskripsi'), sasaran: v.get('sasaran'), orang: v.getAll('orang'), wakil: v.getAll('dari').map((x, i) => ({ dari: x, ke: ke[i] })) }, { tulis: true }); }, r => { dlg.close(); toast(r.message); terapkanAgenda(r.data); });
}
function terapkanAgenda(d) { SWR.tulis('agenda', d); const el = $('#isi'); if (diHalaman(el, 'agenda')) gambarAgenda(el, d); segarkanBoot(true); }

// ============================================================
// BAGIAN BERANDA
// ============================================================
const barisTugasRingkas = t => `<li class="flex items-center gap-1 ${t.s === 'Selesai' ? 'opacity-70' : ''}"><button type="button" class="grid h-11 w-11 shrink-0 place-items-center rounded-full text-zamrud-tua hover:bg-mint" data-aksi="centangTugas" data-id="${esc(t.id)}" data-status="${t.s === 'Selesai' ? 'Dikerjakan' : 'Selesai'}" aria-label="${t.s === 'Selesai' ? 'Batalkan selesai' : 'Tandai selesai'}: ${esc(t.judul)}" aria-pressed="${t.s === 'Selesai'}">${ikon(t.s === 'Selesai' ? 'circle-check' : 'circle', 'h-6 w-6')}</button><a href="#/tugas/${esc(t.id)}" class="flex min-h-[56px] min-w-0 flex-1 items-center gap-2 py-2"><span class="min-w-0 flex-1"><b class="block break-words font-semibold ${t.s === 'Selesai' ? 'line-through' : ''}">${esc(t.judul)}</b><span class="text-[13px] text-redup">${teksTenggat(t)}${t.ulang ? ', ' + t.ulang.toLowerCase() : ''}</span></span>${pilPrio(t.prioritas)}</a></li>`;
function kartuTugasSaya(d) {
  if (!d.tugas) return '';
  const isi = [...d.tugas].sort((a, b) => (a.s === 'Selesai') - (b.s === 'Selesai')), sisa = isi.filter(t => t.s !== 'Selesai').length;
  return `<section class="kaca p-5" data-tugas-saya><div class="mb-1 flex items-center justify-between gap-3"><h2>Tugas saya${sisa ? ` <span class="pil bg-emas font-bold text-tinta">${sisa}</span>` : ''}</h2><a class="tombol polos -mr-2" href="#/tugas">Lihat semua</a></div>${isi.length ? `<ul class="-ml-2 divide-y divide-garis">${isi.slice(0, 6).map(barisTugasRingkas).join('')}</ul>` : kosong('list-checks', 'Tidak ada tugas', 'Proker dan tugas khusus dari SPV SDM muncul di sini.')}</section>`;
}
const kartuAcara = d => `<section class="kaca p-5"><div class="mb-1 flex items-center justify-between gap-3"><h2>Pengumuman dan acara</h2>${kelolaTugas() ? `<button type="button" class="tombol polos -mr-2" data-aksi="buatAcara">${ikon('plus')}Rilis acara</button>` : '<a class="tombol polos -mr-2" href="#/agenda">Kalender</a>'}</div>${d.acara?.length ? `<ul class="-mx-2 divide-y divide-garis">${d.acara.slice(0, 4).map(a => barisAcara({ orang: [], ...a })).join('')}</ul>` : kosong('calendar-days', 'Belum ada acara', 'Acara terdekat akan muncul di sini.')}</section>`;
/** Muncul mulai pukul 12.00 selama masih ada yang belum beres. */
const bannerSiang = d => d.pengingat && jamTeks(kini()) >= '12.00' ? `<section class="mb-5 flex items-start gap-3 rounded-kartu border border-emas/50 bg-krem p-4 text-amber-950" role="status"><span class="mt-0.5">${ikon('bell-ring')}</span><p class="min-w-0 flex-1 break-words"><b class="block">Pengingat pukul 12.00</b>${esc(d.pengingat)}</p></section>` : '';

const AKSI_TUGAS = {
  buatTugas: () => formTugas(),
  ubahTugas: b => { b.closest('dialog')?.close(); formTugas(b.dataset.id); },
  kelompokTugas: b => dialogKelompok(b.dataset.p, b.dataset.t),
  async hentikanTugas(b) {
    const p = (SWR.baca('tugasSemua')?.proker || []).find(x => x.id === b.dataset.id) || tugasKini?.proker, draf = p.status === 'Draf';
    if (!await tanya(draf ? 'Hapus draf ini?' : p.ulang ? 'Hentikan proker?' : 'Batalkan tugas?', draf ? 'Draf tidak bisa dikembalikan.' : p.ulang ? 'Proker tidak terbit lagi. Yang sudah lewat tenggat tetap tercatat.' : 'Tugas hilang dari daftar amil yang belum menyelesaikannya.', draf ? 'Hapus' : p.ulang ? 'Hentikan' : 'Batalkan tugas', true)) return;
    jalankan(b, 'Memproses...', 'tugas.hentikan', { id: p.id }, () => { SWR.basi('tugasSemua', 'agenda'); if (rute().param) location.hash = '#/tugas'; else muatTugas(); segarkanBoot(true); });
  },
  statusTugas(b) { if (tugasKini.tugas.s !== b.dataset.status) jalankan(b, '', 'tugas.status', { id: tugasKini.tugas.id, status: b.dataset.status }, terapkanTugas); },
  /** Dari beranda: tampil selesai seketika, dikembalikan bila server menolak. */
  async centangTugas(b) {
    const t = S.boot.dasbor.tugas?.find(x => x.id === b.dataset.id), dulu = t?.s;
    if (!t) return;
    t.s = b.dataset.status; gambar(true);
    const r = await api('tugas.status', { id: t.id, status: t.s }, { tulis: true });
    if (r.success) { toast(r.message); SWR.tulis('tugas:' + t.id, r.data); SWR.basi('tugasMilik', 'tugasSemua'); segarkanBoot(true); return; }
    t.s = dulu; gambar(true); toast(r.message, 'gagal');
    if (/sub-tugas/.test(r.message)) location.hash = '#/tugas/' + t.id;
  },
  kirimKomentar(b) { const k = $('#komentar'), isi = k.value.trim(); if (!isi) return k.focus(); jalankan(b, '', 'tugas.komentar', { id: tugasKini.tugas.id, isi }, d => { k.value = ''; terapkanTugas(d); }); },
  kembalikanTugas() {
    const id = tugasKini.tugas.id, d = bukaDialog('Kembalikan tugas', `<form class="space-y-4" novalidate>${kotakGalat}<div><label class="label" for="alasanK">Apa yang perlu diperbaiki?</label><textarea class="input min-h-[96px]" id="alasanK" name="isi" maxlength="1000"></textarea></div><button class="tombol utama w-full" type="submit">Kembalikan</button></form>`, 'kecil');
    pasangForm($('form', d), 'Mengirim...', v => api('tugas.kembalikan', { id, isi: v.isi }, { tulis: true }), r => { d.close(); toast(r.message); terapkanTugas(r.data); });
  },
  ingatkanTugas: b => jalankan(b, 'Mengirim...', 'tugas.ingatkan', { id: b.dataset.id }, () => { b.disabled = true; }),
  bukaLampiran: b => bukaBerkas(b, b.dataset.id, 'lampiran.buka'),
  async hapusLampiran(b) { if (await tanya('Hapus file ini?', 'File dihapus dari tugas.', 'Hapus', true)) jalankan(b, '', 'lampiran.hapus', { id: b.dataset.id }, () => segarkanTugas(tugasKini.tugas.id)); },
  buatAcara: () => formAcara(''),
  bukaAcara: b => dialogAcara(b.dataset.id),
  ubahAcara: b => { b.closest('dialog').close(); formAcara(b.dataset.id); },
  async batalAcara(b) { const dlg = b.closest('dialog'); if (await tanya('Batalkan acara?', 'Peserta langsung dikabari.', 'Batalkan acara', true)) jalankan(b, 'Memproses...', 'acara.batal', { id: b.dataset.id }, d => { dlg.close(); terapkanAgenda(d); }); }
};
