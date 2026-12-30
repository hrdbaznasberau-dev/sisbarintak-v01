/* SISBARINTAK - ai.js: ringkasan berkas, bantu laporan survei, tanya data, dan pengaturan penyedia AI. */
'use strict';

const LAMBAT = { lama: true };
/** Angka yang ditulis AI tetapi tidak ada di datanya. Selalu ditunjukkan supaya dicek orang. */
const peringatanAngka = a => a?.length ? `<p class="rounded-kontrol bg-krem p-3 text-[13px] text-amber-950"><b>Cek dulu:</b> angka ${a.map(esc).join(', ')} ditulis AI tapi tidak ada di data.</p>` : '';

// ============================================================
// RINGKASAN BERKAS UNTUK PIMPINAN
// ============================================================
const RINGKAS = new Map();                       // hidup selama aplikasi terbuka, tidak disimpan di perangkat
const kunciRingkas = id => S.boot.akun.id + ':' + id;
const isiRingkas = (id, r) => r ? `<ul class="list-disc space-y-1.5 pl-5">${r.ringkas.map(t => `<li class="break-words">${esc(t)}</li>`).join('')}</ul>${r.perhatian.length ? `<div class="rounded-kontrol bg-krem p-3 text-amber-950"><p class="font-semibold">Perlu dicek</p><ul class="mt-1 list-disc space-y-1 pl-5">${r.perhatian.map(t => `<li class="break-words">${esc(t)}</li>`).join('')}</ul></div>` : ''}${peringatanAngka(r.angka)}
    <div class="flex flex-wrap items-center justify-between gap-2"><p class="text-xs text-redup">Dibuat AI ${waktu(r.pada)}. Keputusan tetap di Anda.</p><button type="button" class="tombol polos px-3" data-aksi="ringkasAi" data-id="${esc(id)}" data-ulang="1">${ikon('refresh-cw')}Buat ulang</button></div>`
  : `<button type="button" class="tombol garis w-full" data-aksi="ringkasAi" data-id="${esc(id)}">${ikon('sparkles')}Ringkas berkas ini</button>`;
const kartuRingkas = id => S.boot.app.ai && punyaIzin('ai.ringkas') ? `<section class="kaca space-y-3 p-5"><h2>Ringkasan AI</h2><div class="space-y-3" data-ringkasan="${esc(id)}">${isiRingkas(id, RINGKAS.get(kunciRingkas(id)))}</div></section>` : '';

// ============================================================
// BANTU LAPORAN SURVEI
// ============================================================
const BAGIAN_LAPORAN = { profil: 'Profil keluarga', ekonomi: 'Ekonomi', tempat: 'Tempat tinggal', aset: 'Aset', lain: 'Uraian lain' };
function usulanLaporan(id, r) {
  const d = bukaDialog('Usulan dari AI', `<form class="space-y-4" novalidate><p class="text-redup">Baca dulu, boleh diubah. Yang tidak dicentang tetap seperti tulisan Anda.</p>${peringatanAngka(r.angka)}${Object.entries(r.isi).map(([k, v]) => `<fieldset class="rounded-kontrol border border-garis bg-white/80 p-3"><legend class="sr-only">${BAGIAN_LAPORAN[k]}</legend><label class="flex min-h-[44px] cursor-pointer items-center gap-3"><input type="checkbox" class="h-5 w-5 shrink-0 accent-emerald-700" name="pakai" value="${k}" checked><b class="font-semibold">${BAGIAN_LAPORAN[k]}</b></label><label class="sr-only" for="u_${k}">Usulan ${BAGIAN_LAPORAN[k]}</label><textarea class="input min-h-[120px]" id="u_${k}" name="u_${k}" maxlength="2000">${esc(v)}</textarea></fieldset>`).join('')}
    <div class="flex justify-end gap-2"><button type="button" class="tombol garis" data-tutup>Batal</button><button type="submit" class="tombol utama">Pakai</button></div></form>`, 'lebar'), f = $('form', d);
  f.addEventListener('submit', e => {
    e.preventDefault();
    const pakai = [...f.querySelectorAll('[name=pakai]:checked')].map(c => c.value);
    // Survei lain sudah dibuka sementara AI bekerja: jangan sampai salah tempel.
    if (SV?.id === id) { pakai.forEach(k => { const t = $('#l_' + k); if (t) t.value = f.elements['u_' + k].value; }); bacaSurvei(); toast(pakai.length + ' bagian laporan diganti.'); }
    d.close();
  });
}

// ============================================================
// TANYA DATA
// ============================================================
const tanyaBaru = akun => ({ akun, q: '', p: {}, d: null, h: null, galat: '', urut: 0 });
let TD = tanyaBaru('');
function halamanTanya(el) {
  if (TD.akun !== S.boot.akun.id) TD = tanyaBaru(S.boot.akun.id);
  el.innerHTML = `<div class="mb-5"><h1>Tanya data</h1><p class="mt-1 text-redup">Jawabannya dihitung langsung dari data aplikasi.</p></div><div id="isiTanya">${kerangka(3)}</div>`;
  swr('tanya', 'ai.tanya', d => { const w = $('#isiTanya', el); if (w) { TD.d = d; lukisTanya(w); } }, p => { const w = $('#isiTanya', el); if (w) w.innerHTML = gagalMuat(p); }, 60000, {});
}
function lukisTanya(w) {
  const d = TD.d, tulisan = $('#kalimatT', w)?.value || '';
  if (!d.daftar.length) { w.innerHTML = `<section class="kaca">${kosong('message-circle-question-mark', 'Belum ada yang bisa ditanyakan', 'Akun Anda belum punya izin melihat datanya.')}</section>`; return; }
  w.innerHTML = `${d.ai ? `<form id="tanyaBebas" class="kaca mb-5 space-y-3 p-5" novalidate>${kotakGalat}<label class="label" for="kalimatT">Tulis pertanyaannya</label><div class="flex flex-col gap-2 sm:flex-row"><input class="input" id="kalimatT" name="tanya" maxlength="300" autocomplete="off" placeholder="Berapa bantuan pendidikan bulan ini?" value="${esc(tulisan)}"><button class="tombol utama shrink-0" type="submit">${ikon('send')}Tanya</button></div></form>` : ''}
    <div class="grid grid-cols-1 items-start gap-5 lg:grid-cols-[340px_1fr]"><section class="kaca p-3"><h2 class="px-2 pb-2 pt-1 !text-base">${d.ai ? 'Atau pilih yang sudah siap' : 'Pilih pertanyaan'}</h2><ul class="space-y-1">${d.daftar.map(t => `<li><button type="button" class="min-h-[48px] w-full rounded-kontrol border-2 px-3 py-2 text-left font-medium transition ${t.id === TD.q ? 'border-zamrud bg-mint' : 'border-transparent hover:bg-white/80'}" data-aksi="pilihTanya" data-q="${t.id}" ${t.id === TD.q ? 'aria-current="true"' : ''}>${esc(t.nama)}</button></li>`).join('')}</ul>
      ${d.ai ? '' : '<p class="px-2 pb-1 pt-3 text-[13px] text-redup">Bertanya dengan kalimat sendiri bisa dipakai setelah admin mengisi kunci AI.</p>'}</section>
    <div id="jawabanT" class="max-lg:order-first" aria-live="polite"></div></div>`;
  const f = $('#tanyaBebas', w);
  if (f) pasangForm(f, 'Mencari...', v => api('ai.tanya', { tanya: v.tanya }, LAMBAT).then(r => { if (r.code === 'KURANG') { TD.q = r.q; TD.p = {}; TD.h = null; } return r; }), r => { TD.q = r.data.q; TD.p = r.data.isian; TD.h = r.data; TD.galat = ''; lukisTanya(w); $('#jawabanT', w).scrollIntoView({ block: 'nearest' }); });
  lukisJawaban();
}
function formSaring(t) {
  const p = TD.p, punya = k => t.param.includes(k), pilih = (k, label, isi) => `<div><label class="label" for="s_${k}">${label}</label><select class="input" id="s_${k}" name="${k}">${opsiPilih([['', 'Semua']].concat(isi), p[k] || '')}</select></div>`;
  return `<form id="saringT" class="grid items-end gap-3 sm:grid-cols-2" novalidate>${punya('nama') ? `<div class="sm:col-span-2"><label class="label" for="s_nama">Nama orang${t.wajib === 'nama' ? '' : ' <span class="font-normal text-redup">(opsional)</span>'}</label><input class="input" id="s_nama" name="nama" maxlength="80" autocomplete="off" value="${esc(p.nama || '')}"></div>` : ''}
    ${punya('dari') ? `<div><label class="label" for="s_dari">Dari</label><input class="input" id="s_dari" name="dari" type="date" value="${esc(p.dari || '')}"></div><div><label class="label" for="s_sampai">Sampai</label><input class="input" id="s_sampai" name="sampai" type="date" value="${esc(p.sampai || '')}"></div>` : ''}
    ${punya('program') ? pilih('program', 'Program', TD.d.program.map(x => [x.id, x.nama])) : ''}${punya('kecamatan') ? pilih('kecamatan', 'Kecamatan', TD.d.kecamatan.map(x => [x, x])) : ''}${punya('tahap') ? pilih('tahap', 'Tahap', TD.d.tahap.map(x => [x, x])) : ''}<button class="tombol garis sm:col-span-2" type="submit">Tampilkan</button></form>`;
}
function lukisJawaban() {
  const w = $('#jawabanT'), t = TD.d.daftar.find(x => x.id === TD.q), h = TD.h;
  if (!w) return;
  if (!t) { w.innerHTML = `<section class="kaca max-lg:hidden">${kosong('message-circle-question-mark', 'Pilih satu pertanyaan', 'Jawabannya muncul di sini.')}</section>`; return; }
  const angkaSel = (v, j) => j === 'rp' ? rupiah(v) : j === 'angka' ? new Intl.NumberFormat('id-ID').format(v) : esc(v), buka = x => x && bolehBuka(HALAMAN[x.split('/')[0]]);
  w.innerHTML = `<section class="kaca space-y-4 p-5"><h2>${esc(t.nama)}</h2>${formSaring(t)}${TD.galat ? `<p class="galat" role="alert">${esc(TD.galat)}</p>` : !h ? (t.wajib ? '<p class="text-redup">Isi namanya dulu.</p>' : kerangka(2)) : `<div class="border-t border-garis pt-4"><p class="break-words font-judul text-2xl font-bold">${esc(h.judul)}</p><p class="mt-1">${esc(h.kalimat)}</p>${h.filter.length ? `<p class="mt-2 flex flex-wrap gap-1.5">${h.filter.map(x => `<span class="pil pil-hijau">${esc(x)}</span>`).join('')}</p>` : ''}</div>
      ${h.baris.length ? `<div class="-mx-5 overflow-x-auto px-5"><table class="w-full text-left"><thead><tr class="border-b border-garis text-xs text-redup">${h.kolom.map(k => `<th class="py-2 pr-3 font-semibold last:pr-0 ${k[1] ? 'text-right' : ''}">${esc(k[0])}</th>`).join('')}</tr></thead><tbody class="divide-y divide-garis">${h.baris.map((b, i) => `<tr>${b.map((v, j) => `<td class="py-2.5 pr-3 last:pr-0 ${h.kolom[j][1] ? 'whitespace-nowrap text-right tabular-nums' : 'min-w-[88px] break-words'}">${j === 0 && buka(h.ref?.[i]) ? `<a class="font-semibold text-zamrud-hutan underline" href="#/${esc(h.ref[i])}">${angkaSel(v, h.kolom[j][1])}</a>` : angkaSel(v, h.kolom[j][1])}</td>`).join('')}</tr>`).join('')}</tbody></table></div>` : ''}
      ${h.catatan ? `<p class="text-[13px] text-redup">${esc(h.catatan)}</p>` : ''}<div class="flex flex-wrap items-center justify-between gap-2"><p class="text-xs text-redup">Data ${waktu(h.pada)}${h.oleh ? '. AI hanya memilihkan pertanyaannya, angkanya dari sistem.' : ''}</p>${buka(h.tautan) ? `<a class="tombol polos px-3" href="#/${esc(h.tautan)}">Buka halamannya</a>` : ''}</div>`}</section>`;
  $('#saringT', w).addEventListener('submit', e => { e.preventDefault(); TD.p = Object.fromEntries(new FormData(e.target)); jalankanTanya(); });
}
async function jalankanTanya() {
  const urut = ++TD.urut, t = TD.d.daftar.find(x => x.id === TD.q);
  TD.h = null; TD.galat = '';
  if (t.wajib && !String(TD.p[t.wajib] || '').trim()) { TD.galat = 'Isi nama orangnya dulu.'; return lukisJawaban(); }
  lukisJawaban();
  const r = await api('ai.tanya', { q: TD.q, p: TD.p });
  if (urut !== TD.urut) return;
  if (r.success) { TD.h = r.data; TD.p = r.data.isian; } else TD.galat = r.message;
  lukisJawaban();
}

// ============================================================
// PENGATURAN: PENYEDIA AI
// ============================================================
function panelAi(el) {
  const PA = { d: null, model: {}, cari: {}, ket: {} }, cariP = id => PA.d.baris.find(p => p.id === id);
  const opsiModel = p => {
    const rek = PA.d.preset.find(x => x.id === p.preset)?.model || [], m = PA.model[p.id]?.daftar || [], q = (PA.cari[p.id] || '').toLowerCase(), o = x => `<option value="${esc(x.id)}" ${x.id === p.model ? 'selected' : ''}>${esc(x.id)}${x.ket ? ' (' + esc(x.ket) + ')' : ''}</option>`;
    const lain = m.filter(x => !rek.some(y => y.id === x.id) && (!q || (x.id + ' ' + x.ket).toLowerCase().includes(q)));
    return `${rek.some(x => x.id === p.model) || lain.some(x => x.id === p.model) ? '' : `<optgroup label="Dipakai sekarang">${o({ id: p.model })}</optgroup>`}${rek.length ? `<optgroup label="Disarankan">${rek.map(o).join('')}</optgroup>` : ''}${lain.length ? `<optgroup label="Semua model (${lain.length})">${lain.map(o).join('')}</optgroup>` : ''}<option value="__ketik">Ketik nama model lain...</option>`;
  };
  const kartu = (p, i) => {
    const m = PA.model[p.id] || {}, ket = PA.ket[p.id], n = PA.d.baris.length;
    return `<li class="kaca p-5 ${p.aktif ? '' : 'opacity-80'}" data-penyedia="${esc(p.id)}"><div class="flex flex-wrap items-center gap-2"><span class="grid h-7 w-7 place-items-center rounded-full bg-zamrud-hutan text-xs font-bold text-white">${i + 1}</span><h3 class="min-w-0 flex-1 break-words font-judul text-base font-semibold">${esc(p.penyedia)}</h3>
        <button type="button" class="tombol polos w-11 px-0" data-geser="-1" aria-label="Naikkan ${esc(p.penyedia)}" ${i ? '' : 'disabled'}>${ikon('arrow-up')}</button><button type="button" class="tombol polos w-11 px-0" data-geser="1" aria-label="Turunkan ${esc(p.penyedia)}" ${i < n - 1 ? '' : 'disabled'}>${ikon('arrow-down')}</button></div>
      <p class="mt-1 flex flex-wrap gap-1.5">${p.kunci ? '<span class="pil pil-hijau">Kunci tersimpan</span>' : '<span class="pil pil-merah">Kunci belum diisi</span>'}${p.jeda ? '<span class="pil pil-emas">Jeda kuota</span>' : ''}${p.aktif ? '' : '<span class="pil pil-abu">Nonaktif</span>'}${p.hariIni ? `<span class="pil pil-abu">Dipakai ${p.hariIni} kali hari ini</span>` : ''}</p>
      <div class="mt-4 grid gap-4 lg:grid-cols-2"><div><label class="label" for="k_${p.id}">Kunci API</label><div class="flex gap-2"><input class="input" id="k_${p.id}" type="password" autocomplete="off" maxlength="400" placeholder="${p.kunci ? 'Tersimpan: ' + esc(p.kunci) : 'Tempel kunci di sini'}" data-kunci><button type="button" class="tombol garis shrink-0" data-simpan-kunci>Simpan</button></div><p class="bantu flex flex-wrap gap-x-4">${p.ambil ? `<a class="font-semibold text-zamrud-hutan underline" href="${esc(p.ambil)}" target="_blank" rel="noopener">Dapatkan kunci API</a>` : ''}${p.kunci ? '<button type="button" class="font-semibold text-red-800 underline" data-hapus-kunci>Hapus kunci</button>' : ''}</p></div>
        <div><label class="label" for="m_${p.id}">Model</label>${(m.daftar || []).length > 25 ? `<input class="input mb-2" type="search" autocomplete="off" aria-label="Cari model ${esc(p.penyedia)}" placeholder="Cari model" value="${esc(PA.cari[p.id] || '')}" data-cari-model>` : ''}<div class="flex gap-2"><select class="input" id="m_${p.id}" data-model>${opsiModel(p)}</select><button type="button" class="tombol garis w-11 shrink-0 px-0" data-muat-model aria-label="Muat daftar model ${esc(p.penyedia)}" ${p.kunci || p.preset === 'openrouter' ? '' : 'disabled'}>${ikon('refresh-cw')}</button></div>
          <div class="mt-2 flex gap-2" data-ketik hidden><input class="input" aria-label="Nama model" maxlength="120" autocomplete="off" autocapitalize="none" spellcheck="false" placeholder="Persis seperti dari penyedianya"><button type="button" class="tombol garis shrink-0" data-pakai-model>Pakai</button></div></div></div>
      <p class="mt-3 break-words text-[13px] empty:hidden ${ket ? (ket.ok ? 'text-zamrud-hutan' : 'text-red-800') : 'text-red-800'}" data-ket role="status">${esc(ket ? ket.t : p.galat ? 'Galat terakhir: ' + p.galat : '')}</p>
      <div class="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-garis pt-3"><label class="flex min-h-[44px] cursor-pointer items-center gap-3 font-semibold"><input type="checkbox" role="switch" class="sakelar" data-aktif ${p.aktif ? 'checked' : ''}>Aktif</label><div class="flex gap-2"><button type="button" class="tombol merah px-3" data-hapus-penyedia>Hapus</button><button type="button" class="tombol garis px-3" data-uji ${p.kunci ? '' : 'disabled'}>Uji</button></div></div></li>`;
  };
  const lukis = d => {
    if (!el.isConnected) return;
    PA.d = d;
    el.innerHTML = `<section class="kaca mb-5 space-y-2 p-5"><h2>Penyedia AI</h2><p>AI membantu meringkas berkas untuk pimpinan, merapikan laporan survei, dan mengerti pertanyaan di Tanya data. Yang paling atas dipakai dulu. Kalau kuotanya habis, sistem pindah ke bawahnya.</p><p class="rounded-kontrol bg-krem p-3 text-[13px] text-amber-950">Nama, NIK, nomor HP, dan alamat diganti kode sebelum dikirim. Isi cerita tetap terkirim, dan paket gratis bisa memakainya untuk melatih AI. Untuk data sungguhan, sebaiknya pakai kunci berbayar.</p><p class="text-[13px] text-redup">Batas ${d.batas} kali per orang sehari.</p></section>
      <ul class="space-y-4">${d.baris.map(kartu).join('')}</ul><button type="button" class="tombol garis mt-4 w-full sm:w-auto" data-tambah-penyedia>${ikon('plus')}Tambah penyedia</button>`;
  };
  const lukisSatu = id => { const l = el.querySelector(`[data-penyedia="${CSS.escape(id)}"]`), i = PA.d.baris.findIndex(p => p.id === id); if (!l || i < 0) return; const t = document.createElement('template'); t.innerHTML = kartu(PA.d.baris[i], i); l.replaceWith(t.content.firstChild); };
  const terapkan = (r, diam) => { if (r.success) { lukis(r.data); segarkanBoot(true); if (!diam) toast(r.message); } else toast(r.message, 'gagal'); return r.success; };
  const keterangan = (id, t, ok) => { PA.ket[id] = { t, ok }; lukisSatu(id); };
  const ujiP = async id => { const r = await api('ai.uji', { id }, LAMBAT); if (!el.isConnected) return; const p = cariP(id); if (r.success) Object.assign(p, { galat: '', jeda: false }); keterangan(id, r.message, r.success); return r.success; };
  const muatModel = async (id, segar) => {
    const r = await api('ai.model', { id, segar }, LAMBAT);
    if (!el.isConnected || !cariP(id)) return;
    if (r.success) { PA.model[id] = { daftar: r.data.model }; if (segar) PA.ket[id] = { t: r.data.model.length + ' model dimuat.', ok: true }; } else PA.ket[id] = { t: r.message, ok: false };
    lukisSatu(id);
  };
  const gantiModel = async (id, model) => {
    const lama = cariP(id).model, r = await api('ai.simpan', { id, model }, { tulis: true });
    if (!terapkan(r, true)) return lukisSatu(id);
    if (!cariP(id).kunci) return keterangan(id, 'Model disimpan. Isi kuncinya, lalu tekan Uji.', true);
    keterangan(id, 'Model disimpan, sedang diuji...', true);
    if (await ujiP(id) === false) keterangan(id, PA.ket[id].t + (lama === model ? '' : ' Model sebelumnya: ' + lama + '.'), false);
  };
  el.addEventListener('change', async e => {
    const id = e.target.closest('[data-penyedia]')?.dataset.penyedia;
    if (!id) return;
    if (e.target.matches('[data-model]')) {
      if (e.target.value !== '__ketik') return gantiModel(id, e.target.value);
      const k = $('[data-ketik]', e.target.closest('li')); e.target.value = cariP(id).model; k.hidden = false; $('input', k).focus();
    } else if (e.target.matches('[data-aktif]')) { const s = e.target, r = await api('ai.simpan', { id, aktif: s.checked }, { tulis: true }); if (!terapkan(r)) s.checked = !s.checked; }
  });
  el.addEventListener('input', e => { if (!e.target.matches('[data-cari-model]')) return; const l = e.target.closest('li'), id = l.dataset.penyedia; PA.cari[id] = e.target.value; $('[data-model]', l).innerHTML = opsiModel(cariP(id)); });
  el.addEventListener('click', async e => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.matches('[data-tambah-penyedia]')) return formPenyedia(PA.d, r => terapkan(r));
    const li = b.closest('[data-penyedia]'), id = li?.dataset.penyedia, p = id && cariP(id);
    if (!p) return;
    if (b.matches('[data-geser]')) {
      const ids = PA.d.baris.map(x => x.id), i = ids.indexOf(id), j = i + Number(b.dataset.geser), dulu = PA.d;
      [ids[i], ids[j]] = [ids[j], ids[i]];
      lukis({ ...dulu, baris: ids.map(x => dulu.baris.find(y => y.id === x)) });
      const r = await api('ai.simpan', { urutan: ids }, { tulis: true });
      if (!terapkan(r)) lukis(dulu);
    } else if (b.matches('[data-simpan-kunci]')) {
      const isi = $('[data-kunci]', li), kunci = isi.value.trim();
      if (!kunci) { toast('Tempel kuncinya dulu.', 'gagal'); return isi.focus(); }
      isi.value = '';
      const r = await sibuk(b, 'Menyimpan...', () => api('ai.kunci', { id, kunci }, { tulis: true }));
      if (r && terapkan(r)) { keterangan(id, 'Kunci disimpan, sedang diuji...', true); await ujiP(id); muatModel(id); }
    } else if (b.matches('[data-hapus-kunci]')) {
      if (await tanya('Hapus kunci ' + p.penyedia + '?', 'AI dari penyedia ini berhenti sampai kuncinya diisi lagi.', 'Hapus', true)) { delete PA.model[id]; delete PA.ket[id]; terapkan(await api('ai.kunci', { id, hapus: true }, { tulis: true })); }
    } else if (b.matches('[data-muat-model]')) await sibuk(b, '', () => muatModel(id, true));
    else if (b.matches('[data-pakai-model]')) { const v = $('[data-ketik] input', li).value.trim(); if (v) await sibuk(b, 'Menyimpan...', () => gantiModel(id, v)); }
    else if (b.matches('[data-uji]')) await sibuk(b, 'Menguji...', () => ujiP(id));
    else if (b.matches('[data-hapus-penyedia]') && await tanya('Hapus ' + p.penyedia + '?', 'Kuncinya ikut terhapus. Penyedianya bisa ditambah lagi kapan saja.', 'Hapus', true)) terapkan(await api('ai.hapus', { id }, { tulis: true }));
  });
  api('ai.daftar').then(r => { if (!el.isConnected) return; if (!r.success) { el.innerHTML = gagalMuat(r.message); return; } lukis(r.data); r.data.baris.filter(p => p.kunci && p.aktif).forEach(p => muatModel(p.id)); });
}
function formPenyedia(d, selesai) {
  const x = bukaDialog('Tambah penyedia', `<form class="space-y-4" novalidate>${kotakGalat}<div><label class="label" for="presetA">Penyedia</label><select class="input" id="presetA" name="preset">${opsiPilih(d.preset.map(p => [p.id, p.penyedia]).concat([['', 'Lainnya (format OpenAI)']]), d.preset[0].id)}</select></div>
    <div class="space-y-4" data-lain hidden><div><label class="label" for="namaA">Nama</label><input class="input" id="namaA" name="penyedia" maxlength="60" autocomplete="off"></div><div><label class="label" for="alamatA">Alamat API</label><input class="input" id="alamatA" name="endpoint" type="url" autocomplete="off" placeholder="https://api.contoh.com/v1"></div><div><label class="label" for="modelA">Nama model</label><input class="input" id="modelA" name="model" maxlength="120" autocomplete="off" autocapitalize="none"></div></div><button class="tombol utama w-full" type="submit">Tambah</button></form>`, 'kecil'), f = $('form', x);
  f.elements.preset.addEventListener('change', () => { $('[data-lain]', f).hidden = !!f.elements.preset.value; });
  pasangForm(f, 'Menambah...', v => api('ai.simpan', v.preset ? { preset: v.preset } : { penyedia: v.penyedia, endpoint: v.endpoint, model: v.model }, { tulis: true }), r => { x.close(); selesai(r); });
}

// ============================================================
// AKSI TOMBOL
// ============================================================
const AKSI_AI = {
  async ringkasAi(b) {
    const id = b.dataset.id, kunci = kunciRingkas(id), r = await sibuk(b, 'AI sedang membaca...', () => api('ai.berkas', { id, ulang: !!b.dataset.ulang }, LAMBAT));
    if (!r) return;
    if (!r.success) return toast(r.message, 'gagal');
    RINGKAS.set(kunci, r.data);
    const w = document.querySelector(`[data-ringkasan="${CSS.escape(id)}"]`);
    if (w) w.innerHTML = isiRingkas(id, r.data);
  },
  async rapikanLaporan(b) {
    const id = SV.id, isi = Object.fromEntries(Object.keys(BAGIAN_LAPORAN).map(k => [k, $('#l_' + k)?.value.trim() || '']).filter(x => x[1])), i = SV.isi.identitas;
    if (!Object.keys(isi).length) return toast('Isi laporannya dulu. Bisa mulai dari tombol Isi dari jawaban.', 'info');
    const r = await sibuk(b, 'AI sedang merapikan...', () => api('ai.laporan', { id, isi, nama: [i.nama, i.kk, i.diwawancara].filter(Boolean) }, LAMBAT));
    if (!r) return;
    if (!r.success) return toast(r.message, 'gagal');
    if (rute().nama === 'survei' && SV?.id === id) usulanLaporan(id, r.data);
  },
  pilihTanya(b) { TD.q = b.dataset.q; TD.p = {}; TD.h = null; TD.galat = ''; const t = TD.d.daftar.find(x => x.id === TD.q), w = $('#isiTanya'); if (t.wajib) TD.urut++; lukisTanya(w); if (!t.wajib) jalankanTanya(); else $('#s_' + t.wajib)?.focus(); $('#jawabanT').scrollIntoView({ block: 'nearest' }); }
};
