/* SISBARINTAK - pantau.js: lonceng notifikasi, pop-up, dan pemantauan berkala. */
'use strict';

const NOTIF_IKON = { berkas: ['file-text', 'bg-krem text-amber-800'], ditolak: ['circle-alert', 'bg-red-100 text-red-800'], selesai: ['circle-check', 'bg-mint text-zamrud-tua'], survei: ['clipboard-check', 'bg-indigo-50 text-indigo-800'],
  pleno: ['gavel', 'bg-teal-50 text-teal-800'], dibantu: ['circle-check', 'bg-mint text-zamrud-tua'], ppd: ['pencil', 'bg-krem text-amber-800'], cair: ['wallet', 'bg-orange-50 text-orange-800'], antar: ['truck', 'bg-sky-50 text-sky-800'],
  tugas: ['list-checks', 'bg-teal-50 text-teal-800'], telat: ['circle-alert', 'bg-red-100 text-red-800'], acara: ['calendar-days', 'bg-krem text-amber-800'], siang: ['bell-ring', 'bg-krem text-amber-800'], monev: ['heart-handshake', 'bg-mint text-zamrud-tua'], blast: ['megaphone', 'bg-indigo-50 text-indigo-800'] };
const notifBaru = () => (S.boot?.pantau?.notif || []).filter(n => n.baru);
function gambarLencanaNotif() {
  const l = $('#lencanaNotif'), n = notifBaru().length;
  if (!l) return;
  l.innerHTML = n ? `<span class="absolute -right-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full bg-emas px-1 text-[11px] font-bold text-tinta">${n > 9 ? '9+' : n}</span>` : '';
  l.parentElement.setAttribute('aria-label', n ? `Notifikasi, ${n} baru` : 'Notifikasi');
}
function bukaNotifikasi() {
  const semua = S.boot.pantau?.notif || [];
  bukaDialog('Notifikasi', semua.length ? `<ul class="-mx-2 divide-y divide-garis">${semua.map(n => {
    const g = NOTIF_IKON[n.jenis] || ['info', 'bg-sky-50 text-sky-800'];
    return `<li><a href="#/${esc(n.tautan)}" data-tutup class="flex gap-3 rounded-kontrol px-2 py-3 hover:bg-mint"><span class="grid h-10 w-10 shrink-0 place-items-center rounded-full ${g[1]}">${ikon(g[0])}</span><span class="min-w-0 flex-1"><b class="block ${n.baru ? 'font-bold' : 'font-medium'}">${esc(n.judul)}</b><span class="block break-words text-[13px] text-redup">${esc(n.isi)}</span><span class="text-xs text-redup">${waktu(n.waktu)}</span></span>${n.baru ? '<span class="mt-2 h-2.5 w-2.5 shrink-0 rounded-full bg-zamrud" title="Baru"></span>' : ''}</a></li>`;
  }).join('')}</ul>` : kosong('bell', 'Belum ada notifikasi', 'Kabar tentang berkas Anda akan muncul di sini.'));
  // Membuka daftar berarti sudah dibaca. Lencana hilang seketika, server menyusul.
  if (!notifBaru().length) return;
  api('notif.baca', { sampai: semua[0].waktu }, { tulis: true });
  semua.forEach(n => { n.baru = false; });
  Simpan.taruh('boot', S.boot);
  gambarLencanaNotif();
}
function tampilkanPopup() {
  if (!$('#isi') || document.querySelector('dialog[open]')) return;     // tunggu sampai dialog lain ditutup
  const batas = Simpan.ambil('popup') || '', baru = notifBaru().filter(n => n.popup && n.waktu > batas);
  if (!baru.length) return;
  Simpan.taruh('popup', baru[0].waktu);
  const n = baru[0], g = NOTIF_IKON[n.jenis] || ['info', 'bg-sky-50 text-sky-800'];
  if (n.jenis === 'ppd') return void popupPpd(n.tautan.split('/')[1]);
  if (n.jenis === 'dibantu') return void popupKeputusan(n);
  bukaDialog(n.judul, `<div class="flex items-start gap-3"><span class="grid h-12 w-12 shrink-0 place-items-center rounded-full ${g[1]}">${ikon(g[0], 'h-6 w-6')}</span><p class="flex-1 break-words pt-1">${esc(n.isi)}</p></div>
    ${baru.length > 1 ? `<p class="mt-3 text-[13px] text-redup">Ada ${baru.length - 1} kabar lain di lonceng notifikasi.</p>` : ''}
    <div class="mt-5 flex justify-end gap-2"><button type="button" class="tombol garis" data-tutup>Nanti</button><a class="tombol utama" href="#/${esc(n.tautan)}" data-tutup>${{ survei: 'Buka survei', antar: 'Lihat tugas', cair: 'Buka pencairan', tugas: 'Buka tugas', telat: n.tautan.startsWith('agenda') ? 'Buka agenda' : 'Buka tugas', acara: 'Lihat acara', siang: 'Buka beranda', monev: 'Buka monev', blast: 'Lihat hasilnya' }[n.jenis] || 'Lihat berkas'}</a></div>`, 'kecil');
}

// Halaman yang dibuka dikumpulkan di perangkat dan dititipkan ke pemantauan berkala, jadi pindah menu tetap seketika.
function catatJejak() {
  if (!S.boot || S.boot.akun.wajibGanti) return;
  const h = halamanAktif(), j = Simpan.ambil('jejak') || [];
  if (j.length && j[j.length - 1].h === h && Date.now() - j[j.length - 1].w < 60000) return;
  Simpan.taruh('jejak', [...j, { h, w: Date.now() }].slice(-30));
}
const ambilJejak = () => Simpan.ambil('jejak') || [];

/** Front office dicek tiap 15 detik karena harus segera tahu hasilnya, peran lain tiap 2 menit. Berhenti saat layar tidak dilihat. */
let timerPantau = 0, pantauPada = 0;
function jalankanPantau(sekarang) {
  clearTimeout(timerPantau);
  const jarak = S.boot?.akun.peran === 'CS' ? 15000 : 120000;
  timerPantau = setTimeout(async () => { try { await pantau(); } finally { jalankanPantau(); } }, sekarang && Date.now() - pantauPada > 10000 ? 0 : jarak);
}
async function pantau() {
  if (!S.token || !S.boot || S.boot.akun.wajibGanti || document.hidden || navigator.onLine === false) return;
  pantauPada = Date.now();
  const token = S.token, jejak = ambilJejak(), r = await api('pantau', jejak.length ? { jejak } : {});
  if (!r.success || token !== S.token) return;
  if (jejak.length) Simpan.taruh('jejak', ambilJejak().filter(x => x.w > jejak[jejak.length - 1].w));
  const berubah = S.boot.pantau?.versi !== r.data.versi, tugasBerubah = S.boot.pantau?.versiTugas !== r.data.versiTugas;
  S.boot.pantau = r.data;
  Simpan.taruh('boot', S.boot);
  gambarLencanaNotif();
  tampilkanPopup();
  if (tugasBerubah) segarkanTugasLatar();
  if (!berubah) { if (tugasBerubah) segarkanBoot(true); return; }
  SWR.basi('berkas', 'tugas', 'pleno', 'pencairan', 'pusdataSurvei', 'mustahiq');
  const { nama, param } = rute(), layar = $('#isi');
  if (nama === 'pleno' && param) halamanPleno(layar, param);
  else if (nama === 'pencairan' && punyaIzin('pencairan.kelola')) swr('pencairan', 'pencairan.daftar', gambarCair, () => {});
  else if (nama === 'lacak' && param) halamanLacak(layar, param);
  else if (nama === 'survei' && param) halamanSurvei(layar, param);
  else if ($('#tugas')) berandaPelaksana(layar);
  if (nama === 'berkas' && param) halamanDetail($('#isi'), param);
  else if (nama === 'berkas') swr('berkas', 'pengajuan.daftarBerkas', x => { if ($('#saringan')) gambarBerkas($('#daftar'), x); }, () => {});
  segarkanBoot(true);
}
/** Tugas, agenda, monev, atau pengumpulan diubah orang lain: halaman yang sedang dibuka ikut segar tanpa menyentuh formulir. */
function segarkanTugasLatar() {
  SWR.basi('tugasMilik', 'tugasSemua', 'agenda', 'monev', 'kas', 'karyawan');
  const { nama, param } = rute();
  if (['tugas', 'agenda', 'monev', 'pengumpulan', 'karyawan'].includes(nama) && bolehBuka(HALAMAN[nama])) HALAMAN[nama].buka($('#isi'), param);
}
