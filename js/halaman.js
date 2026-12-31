/* SISBARINTAK - halaman.js: semua layar dan navigasi. */
'use strict';

/** kelasLogo: tinggi dan lebar maksimal logo lembaga. Lebarnya mengikuti gambar, jadi logo melebar tidak gepeng atau terpotong. */
const merek = (kelas = 'h-11 w-11', kelasLogo = 'h-14 max-w-full bg-white p-1.5', logo = S.logo) => logo ? `<img class="${kelasLogo} w-auto shrink-0 rounded-kontrol object-contain" src="${esc(logo.gambar)}" alt="Logo lembaga">` : `<span class="${kelas} grid shrink-0 place-items-center rounded-kontrol bg-gradient-to-br from-zamrud to-zamrud-hutan text-white shadow-lembut">${ikon('hand-heart', 'h-3/5 w-3/5')}</span>`;
const merekMasuk = () => merek('h-16 w-16', 'h-20 max-w-full');
const merekSamping = logo => `<div class="mb-6 flex flex-wrap items-center gap-3 px-1">${merek(undefined, undefined, logo)}<div><p class="font-judul font-bold leading-5">SISBARINTAK</p><p class="text-xs text-emerald-100">BAZNAS Berau</p></div></div>`;

// ============================================================
// NAVIGASI
// ============================================================
const HALAMAN = {
  beranda: { nama: 'Beranda', ikon: 'house', buka: halamanBeranda, segar: true },
  berkas: { nama: 'Berkas', ikon: 'folder', izin: 'pengajuan.lihat', buka: halamanBerkas, lencana: () => S.boot.dasbor.berkas?.giliran },
  input: { nama: 'Input', ikon: 'file-plus', izin: 'pengajuan.input', buka: halamanInput },
  tugas: { nama: 'Tugas', ikon: 'list-checks', izin: () => S.boot.akun.peran !== 'ADMIN', buka: halamanTugas, lencana: () => kelolaTugas() ? S.boot.dasbor.proker?.telatN : (S.boot.dasbor.tugas || []).filter(t => t.s !== 'Selesai').length },
  agenda: { nama: 'Agenda', ikon: 'calendar-days', buka: halamanAgenda },
  pleno: { nama: 'Pleno', ikon: 'gavel', izin: 'pleno.lihat', buka: halamanPleno, lencana: () => S.boot.dasbor.berkas?.pleno },
  lacak: { nama: 'Lacak', ikon: 'route', izin: 'pengajuan.input', buka: halamanLacak },
  pencairan: { nama: 'Pencairan', ikon: 'wallet', izin: 'pencairan.kelola', buka: halamanPencairan, lencana: () => { const c = S.boot.dasbor.cair; return c && c.terima + c.proses; } },
  monev: { nama: 'Monev', ikon: 'heart-handshake', izin: 'monev.lihat', buka: halamanMonev, lencana: () => S.boot.dasbor.monev },
  pusdata: { nama: 'Pusdata', ikon: 'database', izin: ['mustahiq.lihat', 'survei.lihat'], buka: halamanPusdata },
  pengumpulan: { nama: 'Pengumpulan', pendek: 'Uang masuk', ikon: 'coins', izin: ['pengumpulan.input', 'pengumpulan.lihat', 'pengumpulan.koreksi'], buka: halamanPengumpulan },
  kontak: { nama: 'Kontak', ikon: 'contact', izin: ['crm.kelola', 'blast.kirim'], buka: halamanKontak },
  tanya: { nama: 'Tanya data', ikon: 'message-circle-question-mark', izin: 'ai.tanya', buka: halamanTanya },
  survei: { nama: 'Survei', ikon: 'clipboard-check', izin: ['survei.isi', 'survei.atur', 'survei.lihat', 'pleno.lihat'], buka: halamanSurvei, tersembunyi: true },
  statistik: { nama: 'Statistik', ikon: 'chart-column', izin: 'statistik.lihat', buka: halamanStatistik },
  karyawan: { nama: 'Karyawan', ikon: 'id-card', izin: ['karyawan.kelola', 'karyawan.lihat'], buka: halamanKaryawan },
  aktivitas: { nama: 'Aktivitas', ikon: 'activity', izin: 'audit.lihat', buka: halamanAktivitas },
  akun: { nama: 'Akun', ikon: 'users', izin: 'akun.kelola', buka: halamanAkun, lencana: () => S.boot.dasbor.akun?.menunggu },
  ajukan: { nama: 'Ajukan akun', ikon: 'user-plus', izin: 'akun.ajukan', buka: halamanAjukan },
  'hak-akses': { nama: 'Hak akses', ikon: 'shield-check', izin: 'peran.kelola', buka: halamanHakAkses },
  pengaturan: { nama: 'Pengaturan', ikon: 'settings', izin: ['program.kelola', 'tugas.kelola', 'wa.kelola', 'ai.kelola', 'tampilan.kelola'], buka: halamanPengaturan },
  profil: { nama: 'Profil', ikon: 'circle-user', buka: halamanProfil }
};
/** Menu bawah di HP paling banyak lima. Bila lebih, empat yang paling sering dipakai ditambah tombol Lainnya. */
const URUTAN_HP = ['beranda', 'input', 'lacak', 'pencairan', 'pengumpulan', 'berkas', 'pleno', 'tugas', 'monev', 'agenda', 'hak-akses', 'akun', 'aktivitas'];
function menuHp(menu) {
  if (menu.length <= 5) return menu;
  const utama = (kelolaTugas() ? ['beranda', 'tugas', 'agenda', 'berkas'] : URUTAN_HP).filter(k => menu.includes(k) && (k !== 'pengumpulan' || punyaIzin('pengumpulan.input'))).slice(0, 4);
  return menu.filter(k => utama.includes(k));
}
const menuAda = () => Object.keys(HALAMAN).filter(k => !HALAMAN[k].tersembunyi && bolehBuka(HALAMAN[k]));
const menuLain = () => { const m = menuAda(), utama = menuHp(m); return m.filter(k => !utama.includes(k)); };
const lencanaMenu = n => n ? `<span class="pil bg-emas px-1.5 font-bold text-tinta">${n > 99 ? '99+' : n}</span>` : '';
const bolehBuka = h => h && (!h.izin || (typeof h.izin === 'function' ? h.izin() : [].concat(h.izin).some(punyaIzin)));
const rute = () => { const [nama, param] = location.hash.replace(/^#\/?/, '').split('/'); return { nama, param: param || '' }; };
const halamanAktif = () => { const n = rute().nama; return Object.hasOwn(HALAMAN, n) && bolehBuka(HALAMAN[n]) ? n : 'beranda'; };

/**
 * Menggambar kerangka sesuai keadaan: belum masuk, wajib ganti sandi, atau aplikasi.
 * latar: penyegaran otomatis. Formulir yang sedang diisi tidak disentuh, hanya menu dan lencananya.
 */
function gambar(latar) {
  const akar = $('#akar');
  if (!S.token || !S.boot || S.boot.akun.sampai < Date.now()) { akar.dataset.kerangka = 'masuk'; return layarMasuk(akar); }
  if (S.boot.akun.wajibGanti) { akar.dataset.kerangka = 'ganti'; return layarWajibGanti(akar); }
  const a = S.boot.akun, kini = halamanAktif(), dasar = JSON.stringify([a.id, a.nama, a.peran, S.boot.izin, !!S.boot.app.contoh]) + '|', sidik = dasar + (S.logo?.versi || '');
  if (akar.dataset.kerangka !== sidik) {
    // Bila hanya logonya yang berganti, isi halaman dipindah utuh ke kerangka baru supaya formulir yang sedang diisi tidak hilang.
    const isiLama = latar === true && (akar.dataset.kerangka || '').startsWith(dasar) ? $('#isi') : null, fokus = isiLama?.contains(document.activeElement) ? document.activeElement : null;
    akar.dataset.kerangka = sidik;
    const menu = menuAda(), bawah = menuHp(menu), kelasHp = 'relative flex min-h-[52px] min-w-0 flex-1 flex-col items-center justify-center gap-0.5 rounded-kontrol text-[11px] font-medium text-redup aria-[current=page]:bg-mint aria-[current=page]:font-semibold aria-[current=page]:text-zamrud-hutan';
    akar.innerHTML = `
    <aside class="fixed inset-y-0 left-0 z-20 hidden w-60 flex-col bg-gradient-to-b from-zamrud-hutan to-zamrud-malam p-4 text-white md:flex">
      ${merekSamping()}
      <nav class="-mr-2 min-h-0 flex-1 space-y-0.5 overflow-y-auto pr-2 [scrollbar-color:rgba(255,255,255,.3)_transparent] [scrollbar-width:thin]" aria-label="Menu utama">${menu.map(k => `<a class="nav" href="#/${k}" data-menu="${k}">${ikon(HALAMAN[k].ikon)}<span class="flex-1">${HALAMAN[k].nama}</span><span data-lencana="${k}"></span></a>`).join('')}</nav>
      <div class="border-t border-white/15 pt-3"><button type="button" class="nav w-full" data-aksi="keluar">${ikon('log-out')}Keluar</button></div>
    </aside>
    <div class="md:pl-60">
      <header class="sticky top-0 z-10 border-b border-white/70 bg-white/75 pt-[env(safe-area-inset-top)] backdrop-blur-lg">
        <div class="mx-auto flex h-16 max-w-6xl items-center gap-3 px-4 md:px-8">
          <span class="md:hidden">${merek('h-10 w-10', 'h-10 max-w-[7rem]')}</span>
          <div class="min-w-0 flex-1"><p class="truncate font-judul font-semibold">Halo, ${esc(a.nama)}</p><p class="truncate text-xs text-redup">${esc(a.namaPeran)}</p></div>
          <button type="button" class="relative grid h-11 w-11 shrink-0 place-items-center rounded-full border border-garis bg-white/80 text-zamrud-hutan" data-aksi="notifikasi" aria-label="Notifikasi">${ikon('bell')}<span id="lencanaNotif"></span></button>
          <a href="#/profil" class="shrink-0 rounded-full" aria-label="Buka profil">${avatar(a.id, a.nama, 'h-11 w-11 bg-gradient-to-br from-zamrud-tua to-zamrud-hutan font-judul text-sm font-bold text-white')}</a>
        </div>
        ${S.boot.app.contoh ? '<p id="modeContoh" class="bg-krem px-4 py-1.5 text-center text-xs font-semibold text-amber-900">Mode contoh. Isian di sini hanya untuk latihan dan akan dihapus.</p>' : ''}
        <p id="luring" class="bg-krem px-4 py-1.5 text-center text-xs font-medium text-amber-900" ${navigator.onLine === false ? '' : 'hidden'}>Tidak ada internet. Data yang tampil adalah data terakhir.</p>
      </header>
      <main id="isi" class="mx-auto max-w-6xl px-4 pb-32 pt-5 md:px-8 md:pb-12 md:pt-8" tabindex="-1"></main>
    </div>
    <nav class="fixed inset-x-3 bottom-[calc(12px+env(safe-area-inset-bottom))] z-20 flex rounded-kartu border border-white/70 bg-white/90 p-1.5 shadow-angkat backdrop-blur-lg md:hidden" aria-label="Menu bawah">
      ${bawah.map(k => `<a href="#/${k}" data-menu="${k}" class="${kelasHp}">${ikon(HALAMAN[k].ikon)}<span class="max-w-full truncate">${HALAMAN[k].pendek || HALAMAN[k].nama}</span><span class="absolute right-[18%] top-0.5" data-lencana="${k}"></span></a>`).join('')}${bawah.length < menu.length ? `<button type="button" class="${kelasHp}" data-aksi="menuLain" id="menuLain">${ikon('layout-grid')}<span>Lainnya</span><span class="absolute right-[18%] top-0.5" data-lencana-lain></span></button>` : ''}
    </nav>`;
    if (isiLama) { $('#isi').replaceWith(isiLama); fokus?.focus({ preventScroll: true }); }
  }
  document.querySelectorAll('[data-menu]').forEach(m => m.dataset.menu === kini ? m.setAttribute('aria-current', 'page') : m.removeAttribute('aria-current'));
  document.querySelectorAll('[data-lencana]').forEach(l => { const n = HALAMAN[l.dataset.lencana].lencana?.(); l.innerHTML = lencanaMenu(n); });
  const lain = $('#menuLain');
  if (lain) { const m = menuLain(); m.includes(kini) ? lain.setAttribute('aria-current', 'page') : lain.removeAttribute('aria-current'); $('[data-lencana-lain]', lain).innerHTML = lencanaMenu(m.reduce((n, k) => n + (HALAMAN[k].lencana?.() || 0), 0)); }
  gambarLencanaNotif();
  if (latar === true && !HALAMAN[kini].segar && $('#isi').childElementCount) return;
  document.title = HALAMAN[kini].nama + ' · SISBARINTAK';
  HALAMAN[kini].buka($('#isi'), rute().param);
}
/** Foto tidak dihitung sebagai perubahan, karena avatar diperbarui sendiri oleh segarkanFoto(). */
async function segarkanBoot(paksa) {
  if (!S.token || (!paksa && Date.now() - S.bootPada < 30000)) return;
  const token = S.token, r = await api('boot');
  if (!r.success || token !== S.token) return;
  const ringkas = b => JSON.stringify({ ...b, foto: 0, app: [!!b.app.contoh, b.app.logo || ''] }), beda = ringkas(r.data) !== ringkas(S.boot);
  terapkanBoot(r.data);
  if (beda) gambar(true);
}

// ============================================================
// MASUK & GANTI SANDI
// ============================================================
let tawaranPasang = null;
const terpasang = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone;
const layarTengah = isi => `<main class="mx-auto flex min-h-dvh w-full max-w-[420px] flex-col justify-center px-4 py-8">${isi}</main>`;

function layarMasuk(akar) {
  document.title = 'Masuk · SISBARINTAK';
  akar.innerHTML = layarTengah(`
    <section class="kaca p-6 md:p-8">
      <div class="mb-6 flex flex-col items-center text-center"><div class="flex max-w-full justify-center" data-merek-masuk>${merekMasuk()}</div><p class="mt-3 font-judul text-2xl font-bold tracking-tight">SISBARINTAK</p><p class="text-redup">Sistem Pelayanan &amp; Kinerja Amil</p></div>
      <form class="space-y-4" novalidate>
        <h1 class="!text-xl">Masuk</h1>
        ${window.GAS_URL ? '' : '<p class="galat">Backend belum tersambung. Isi GAS_URL di js/config.js dengan URL Web App Google Apps Script.</p>'}
        ${kotakGalat}
        <div><label class="label" for="id">ID Akun</label><input class="input" id="id" name="id" autocomplete="username" autocapitalize="none" autocorrect="off" spellcheck="false" required maxlength="30" value="${esc(Simpan.ambil('idTerakhir') || '')}"></div>
        ${kolomSandi('sandi', 'Sandi', 'current-password')}
        <button class="tombol utama w-full" type="submit">Masuk</button>
        <p class="text-center text-[13px] text-redup">Lupa sandi? Hubungi SPV SDM</p>
      </form>
    </section>
    ${terpasang() ? '' : `<section class="kaca mt-4 flex items-center gap-3 p-3 pl-4"><span class="text-zamrud-tua">${ikon('download')}</span><p class="flex-1 text-[13px] font-medium">Pasang di layar utama</p><button type="button" class="tombol garis" data-aksi="pasang">Pasang</button></section>`}
    <p class="mt-5 text-center text-xs text-redup">Akun dibuat oleh SPV SDM (Bidang 4)</p>`);
  const form = $('form', akar);
  pasangForm(form, 'Memeriksa...', d => d.id.trim() && d.sandi ? api('login', { id: d.id, sandi: d.sandi }) : { success: false, message: 'Isi ID akun dan sandi.' }, r => { mulaiSesi(r.data); gambar(); catatJejak(); jalankanPantau(); tampilkanPopup(); });
}

const syaratSandi = 'Minimal 8 karakter, berisi huruf dan angka.';
function pasangFormSandi(form, selesai) {
  pasangForm(form, 'Menyimpan...', d => d.baru !== d.ulangi ? { success: false, message: 'Ulangi sandi baru belum sama.' } : api('sandi.ganti', { lama: d.lama, baru: d.baru }, { tulis: true }),
    r => { mulaiSesi(r.data); toast(r.message); selesai(); });
}
const isiFormSandi = labelLama => `${kotakGalat}${kolomSandi('lama', labelLama, 'current-password')}${kolomSandi('baru', 'Sandi baru', 'new-password', syaratSandi)}${kolomSandi('ulangi', 'Ulangi sandi baru', 'new-password')}
  <button class="tombol utama w-full" type="submit">Simpan sandi baru</button>`;

function layarWajibGanti(akar) {
  document.title = 'Buat sandi baru · SISBARINTAK';
  akar.innerHTML = layarTengah(`<section class="kaca p-6 md:p-8">
    <span class="mb-4 grid h-12 w-12 place-items-center rounded-kontrol bg-krem text-amber-800">${ikon('key-round', 'h-6 w-6')}</span>
    <h1 class="!text-xl">Buat sandi baru</h1><p class="mb-5 mt-1 text-redup">Halo ${esc(S.boot.akun.nama)}, sandi Anda masih sementara. Ganti dulu supaya hanya Anda yang tahu.</p>
    <form class="space-y-4" novalidate><input type="text" name="username" autocomplete="username" value="${esc(S.boot.akun.id)}" hidden>${isiFormSandi('Sandi sementara')}</form>
    <button type="button" class="tombol polos mt-2 w-full" data-aksi="keluar">Keluar</button></section>`);
  pasangFormSandi($('form', akar), gambar);
}

// ============================================================
// BERANDA
// ============================================================
const NAMA_AKSI = { MASUK: 'masuk', KELUAR: 'keluar', GAGAL_MASUK: 'gagal masuk (sandi salah)', GANTI_SANDI: 'mengganti sandi', KELUAR_SEMUA: 'keluar dari semua perangkat', GANTI_FOTO: 'mengganti foto profil', HAPUS_FOTO: 'menghapus foto profil',
  BUAT_AKUN: 'membuat akun', UBAH_AKUN: 'mengubah akun', AKTIFKAN_AKUN: 'mengaktifkan akun', NONAKTIFKAN_AKUN: 'menonaktifkan akun', RESET_SANDI: 'mereset sandi',
  AJUKAN_AKUN: 'mengajukan akun', SETUJUI_AKUN: 'menyetujui pengajuan', TOLAK_AKUN: 'menolak pengajuan', UBAH_HAK_AKSES: 'mengubah hak akses', PULIHKAN_AKUN: 'memulihkan akun',
  BUAT_PROGRAM: 'menambah program', UBAH_PROGRAM: 'mengubah program', UBAH_MUSTAHIQ: 'memperbarui data mustahiq', KIRIM_PENGAJUAN: 'mengirim pengajuan', UBAH_PENGAJUAN: 'mengubah pengajuan', HAPUS_DRAF: 'menghapus draf',
  TAMBAH_BERKAS: 'menambah berkas', HAPUS_BERKAS: 'menghapus berkas', BUKA_BERKAS: 'membuka berkas', DISPOSISI: 'mendisposisikan', TOLAK_BERKAS: 'menolak berkas', UBAH_PENGATURAN_WA: 'mengubah pengaturan WhatsApp', UBAH_LOGO: 'mengganti logo', HAPUS_LOGO: 'mengembalikan logo bawaan', UBAH_FAVICON: 'mengganti favicon', HAPUS_FAVICON: 'mengembalikan favicon bawaan', KIRIM_ULANG_WA: 'mengirim ulang WhatsApp',
  MULAI_SURVEI: 'memulai survei', SURVEI_DITOLAK: 'mencatat mustahiq tidak bersedia disurvei', SELESAI_SURVEI: 'menyelesaikan survei', TUGASKAN_SURVEI: 'menunjuk surveyor', ULANG_SURVEI: 'meminta survei diulang', KIRIM_PLENO: 'mengirim ke pleno', UNDUH_LAPORAN: 'mengunduh laporan survei',
  PLENO_DIBANTU: 'memutuskan dibantu', PLENO_DITOLAK: 'memutuskan ditolak', AMBIL_PPD: 'mengambil tugas PPD', LEPAS_PPD: 'melepas tugas PPD', SERAH_PPD: 'menyerahkan PPD ke Bidang 3', TERIMA_PPD: 'menerima PPD', CAIRKAN: 'menandai dicairkan',
  UBAH_JALUR: 'mengganti cara penyaluran', AMBIL_ANTAR: 'mengambil tugas antar', ANTAR_SELESAI: 'mengantar bantuan', AMBIL_SELESAI: 'menyerahkan bantuan di kantor',
  BUAT_KATEGORI: 'menambah kategori aktivitas', UBAH_KATEGORI: 'mengubah kategori aktivitas', UBAH_HARI_KERJA: 'mengubah hari kerja', RILIS_TUGAS: 'merilis tugas', UBAH_TUGAS: 'mengubah tugas', HAPUS_DRAF_TUGAS: 'menghapus draf tugas', HENTIKAN_TUGAS: 'menghentikan tugas', STATUS_TUGAS: 'mengubah status tugas', KEMBALIKAN_TUGAS: 'mengembalikan tugas', TEGUR: 'menegur', INGATKAN: 'mengingatkan',
  TAMBAH_LAMPIRAN: 'menambah lampiran', HAPUS_LAMPIRAN: 'menghapus lampiran', RILIS_ACARA: 'merilis acara', UBAH_ACARA: 'mengubah acara', BATAL_ACARA: 'membatalkan acara', JADWAL_MONEV: 'menjadwalkan monev', UBAH_MONEV: 'mengubah jadwal monev', BATAL_MONEV: 'membatalkan jadwal monev', SELESAI_MONEV: 'menyelesaikan monev', PERBAIKI_MONEV: 'memperbaiki hasil monev',
  UBAH_KARYAWAN: 'mengubah data karyawan', CATAT_PELANGGARAN: 'mencatat pelanggaran', CABUT_PELANGGARAN: 'mencabut catatan pelanggaran', KAS_SIANG: 'mencatat pengumpulan tengah hari', KAS_TUTUP: 'menutup pengumpulan harian', KAS_SUSULAN: 'mencatat uang masuk susulan', KAS_BUKA_KUNCI: 'membuka kunci pengumpulan',
  TAMBAH_KONTAK: 'menambah kontak', UBAH_KONTAK: 'mengubah kontak', HAPUS_KONTAK: 'menghapus kontak', IMPOR_KONTAK: 'mengimpor kontak', GABUNG_KONTAK: 'menggabung kontak', EKSPOR_KONTAK: 'mengunduh kontak', BUAT_BLAST: 'mengirim blast WhatsApp', HENTIKAN_BLAST: 'menghentikan blast WhatsApp',
  ATUR_AI: 'mengubah pengaturan AI', KUNCI_AI: 'mengubah kunci AI', AI_RINGKAS: 'membuat ringkasan AI', AI_LAPORAN: 'merapikan laporan dengan AI', AI_TANYA: 'bertanya data lewat AI' };

/** Avatar di daftar aktivitas. Gagal masuk tetap ditandai merah walau amilnya punya foto. */
const avatarAksi = (id, l) => avatar(id, l.nama, `h-9 w-9 ${l.aksi === 'GAGAL_MASUK' ? 'bg-red-100 text-red-800 ring-2 ring-red-600' : 'bg-mint text-zamrud-hutan'} text-xs font-bold`);

function kartuAngka(ik, warna, label, angka, ket) {
  return `<div class="kaca p-4 md:p-5"><span class="mb-3 grid h-10 w-10 place-items-center rounded-full ${warna}">${ikon(ik)}</span><p class="text-[13px] font-medium text-redup">${label}</p><p class="font-judul text-3xl font-bold tabular-nums">${angka}</p><p class="mt-0.5 text-xs text-redup">${ket}</p></div>`;
}
const statAkun = a => `<section class="mb-5 grid grid-cols-2 gap-3 md:gap-4 lg:grid-cols-4" aria-label="Ringkasan akun">
  ${kartuAngka('users', 'bg-mint text-zamrud-tua', 'Akun aktif', a.aktif, 'bisa masuk ke sistem')}${kartuAngka('user-plus', 'bg-krem text-amber-800', 'Menunggu persetujuan', a.menunggu, a.menunggu ? 'pengajuan perlu dicek' : 'tidak ada antrean')}
  ${kartuAngka('clock', 'bg-teal-50 text-teal-800', 'Belum pernah masuk', a.belumMasuk, 'dari akun aktif')}${kartuAngka('key-round', 'bg-sky-50 text-sky-800', 'Sandi sementara', a.sandiSementara, 'belum diganti pemiliknya')}</section>`;
function statBerkas(b) {
  const k = [], tahan = n => `<b class="text-red-700">${n} tertahan ${HARI_TELAT} hari lebih</b>`;
  if (b.giliran !== undefined) k.push(kartuAngka('file-text', 'bg-krem text-amber-800', 'Menunggu Anda', b.giliran, b.giliranTelat ? tahan(b.giliranTelat) : b.giliran ? 'berkas perlu disposisi' : 'semua sudah diproses'));
  if (b.disposisi !== undefined) k.push(kartuAngka('folder', 'bg-mint text-zamrud-tua', 'Proses disposisi', b.disposisi, b.tertahan ? tahan(b.tertahan) : 'tidak ada yang tertahan'));
  k.push(kartuAngka('clipboard-check', 'bg-indigo-50 text-indigo-800', 'Siap disurvei', b.survei, 'selesai disposisi'));
  if (b.pleno !== undefined) k.push(kartuAngka('gavel', 'bg-teal-50 text-teal-800', 'Siap pleno', b.pleno, 'menunggu keputusan Ketua'));
  if (b.salur !== undefined) k.push(kartuAngka('wallet', 'bg-orange-50 text-orange-800', 'Proses penyaluran', b.salur, b.dibantu ? `${b.dibantu} selesai bulan ini, ${rupiah(b.nominal)}` : 'PPD sampai diterima mustahiq'));
  if (b.hariIni !== undefined) k.push(kartuAngka('inbox', 'bg-teal-50 text-teal-800', 'Masuk hari ini', b.hariIni, b.bulanIni + ' bulan ini'));
  if (b.draf !== undefined) k.push(kartuAngka('pencil', 'bg-slate-100 text-slate-700', 'Draf', b.draf, 'belum dikirim ke Ketua'));
  return `<section class="mb-5 grid grid-cols-2 gap-3 md:gap-4 ${k.length > 2 ? 'lg:grid-cols-4' : ''}" aria-label="Ringkasan berkas">${k.join('')}</section>`;
}
/** Empat angka teratas mengikuti pekerjaan tiap peran. */
function kartuUtama(d) {
  const b = d.berkas, c = d.cair, uang = n => `<span class="whitespace-nowrap text-[17px] sm:text-2xl">${rupiah(n)}</span>`, bagian = isi => `<section class="mb-5 grid grid-cols-2 gap-3 md:gap-4 lg:grid-cols-4" aria-label="Ringkasan">${isi.join('')}</section>`;
  if (S.boot.akun.peran === 'KETUA' && d.bulanan) return bagian([
    d.kas && kartuAngka('coins', 'bg-mint text-zamrud-tua', 'Uang masuk hari ini', uang(d.kas.masuk), d.kas.tutup ? 'sudah ditutup' : d.kas.siang ? 'sampai tengah hari' : d.kas.masuk ? 'susulan kemarin' : 'belum dicatat'),
    kartuAngka('wallet', 'bg-orange-50 text-orange-800', 'Uang keluar hari ini', uang(d.keluar), 'bantuan yang dicairkan'),
    kartuAngka('gavel', 'bg-krem text-amber-800', 'Menunggu keputusan', b.giliran + (b.pleno || 0), `${b.giliran} disposisi, ${b.pleno || 0} pleno`),
    kartuAngka('users', 'bg-teal-50 text-teal-800', 'Mustahiq bulan ini', d.bulanan[5].n, 'sudah dibantu')].filter(Boolean));
  if (kelolaTugas() && d.proker) { const [n, s] = d.proker.hariIni, a = d.acara?.[0]; return bagian([
    kartuAngka('folder', 'bg-mint text-zamrud-tua', 'Proses disposisi', b?.disposisi ?? 0, b?.tertahan ? `<b class="text-red-700">${b.tertahan} tertahan ${HARI_TELAT} hari lebih</b>` : 'tidak ada yang tertahan'),
    kartuAngka('list-checks', 'bg-teal-50 text-teal-800', 'Tugas hari ini', `${s}/${n}`, n ? persen(s, n) + '% selesai' : 'tidak ada tenggat hari ini'),
    kartuAngka('circle-alert', d.proker.telatN ? 'bg-red-50 text-red-800' : 'bg-mint text-zamrud-tua', 'Tugas telat', d.proker.telatN, d.proker.telatN ? 'perlu ditegur' : 'semua tepat waktu'),
    kartuAngka('calendar-days', 'bg-krem text-amber-800', 'Acara terdekat', a ? `<span class="text-2xl">${hMin(a.waktu.slice(0, 10))}</span>` : '-', a ? `<span class="line-clamp-2 break-words">${esc(a.judul)}</span>` : 'belum ada acara')]); }
  if (c) return `<section class="mb-5 grid grid-cols-3 gap-3 md:gap-4" aria-label="Ringkasan pencairan">${[['Menunggu PPD', c.ppd], ['Perlu diterima', c.terima], ['Perlu dicairkan', c.proses]].map(([t, n]) => `<a href="#/pencairan" class="kaca p-3 text-center transition hover:-translate-y-0.5 md:p-5"><span class="block font-judul text-3xl font-bold tabular-nums">${n}</span><span class="text-xs text-redup md:text-[13px]">${t}</span></a>`).join('')}</section>`;
  return b ? statBerkas(b) : '';
}
const ajakan = (tautan, teks, warna = '!border-l-emas') => `<a href="#/${tautan}" class="kaca mb-5 flex items-center gap-3 border-l-4 ${warna} p-4 transition hover:-translate-y-0.5 hover:shadow-angkat"><span class="flex-1 font-semibold">${teks}</span>${ikon('chevron-right')}</a>`;
function ajakanBeranda(d) {
  const k = d.kas, isi = [];
  if (S.boot.akun.peran === 'KETUA' && d.berkas?.pleno) isi.push(ajakan('pleno', `${d.berkas.pleno} berkas menunggu keputusan pleno Anda`));
  if (d.akun?.menunggu) isi.push(ajakan('akun', `${d.akun.menunggu} pengajuan akun menunggu persetujuan Anda`));
  if (k && punyaIzin('pengumpulan.input')) isi.push(k.tertinggal ? ajakan('pengumpulan', `Pengumpulan ${tanggal(k.tertinggal)} belum ditutup`, '!border-l-red-600') : k.tutup ? ajakan('pengumpulan', `Pengumpulan hari ini ditutup, ${rupiah(k.masuk)}`, '!border-l-zamrud') : ajakan('pengumpulan', k.siang ? 'Tutup pengumpulan hari ini sebelum 15.30' : 'Catat pengumpulan tengah hari'));
  if (d.monev && punyaIzin('monev.atur')) isi.push(ajakan('monev', `${d.monev} jadwal monev sudah lewat`, '!border-l-red-600'));
  return isi.join('');
}
function halamanBeranda(el, param) {
  if (punyaIzin('survei.isi') || punyaIzin('salur.kerjakan')) return berandaPelaksana(el, param);
  const d = S.boot.dasbor, b = d.berkas, berkas = b && punyaIzin('pengajuan.lihat'), tombol = kelolaTugas() ? `<button type="button" class="tombol garis" data-aksi="buatAcara">${ikon('plus')}Rilis acara</button><button type="button" class="tombol utama" data-aksi="buatTugas">${ikon('plus')}Buat tugas</button>` : punyaIzin('pengajuan.input') ? `<a class="tombol utama" href="#/input">${ikon('plus')}Pengajuan baru</a>` : '';
  const kiri = [berkas && `<section class="kaca p-5"><div class="mb-1 flex items-center justify-between gap-3"><h2>${b.giliran ? 'Menunggu Anda' : 'Berkas terbaru'}</h2><a class="tombol polos -mr-2" href="#/berkas">Lihat semua</a></div><div id="terbaru">${kerangka(2)}</div></section>`, d.tugas?.length || !kelolaTugas() ? kartuTugasSaya(d) : '', d.bulanan && `<section class="kaca min-w-0 p-5"><h2>Mustahiq per bulan</h2><p class="mb-3 text-[13px] text-redup">Orang yang menerima bantuan, 6 bulan terakhir</p><div data-bulanan></div></section>`];
  const kanan = [kelolaTugas() && d.proker ? kartuTelat(d.proker) : '', d.proker && kartuProker(d.proker), kartuAcara(d), d.aktivitas && `<section class="kaca p-5"><div class="mb-1 flex items-center justify-between gap-3"><h2>Aktivitas terbaru</h2><a class="tombol polos -mr-2" href="#/aktivitas">Lihat semua</a></div>${d.aktivitas.length ? `<ul class="divide-y divide-garis">${d.aktivitas.slice(0, 6).map(l => `<li class="flex items-start gap-3 py-3">${avatarAksi(l.akun, l)}
        <div class="min-w-0 flex-1"><p class="break-words"><b class="font-semibold">${esc(l.nama)}</b> ${esc(NAMA_AKSI[l.aksi] || l.aksi)}${l.objek ? ` <span class="text-redup">(${esc(l.objek)})</span>` : ''}</p><p class="text-xs text-redup">${waktu(l.waktu)}</p></div></li>`).join('')}</ul>` : kosong('clock', 'Belum ada aktivitas', 'Aktivitas amil di sistem akan tercatat di sini.')}</section>`];
  // Ketua dan Waka membaca progres dulu, SPV SDM menindak yang telat dulu.
  const [a, z] = kelolaTugas() ? [kanan, kiri] : [kiri, kanan];
  el.innerHTML = `
    <div class="mb-5 flex flex-wrap items-center justify-between gap-3"><div><h1>Beranda</h1><p class="mt-1 text-redup">${fmtHari.format(new Date())}</p></div>${tombol && `<div class="flex flex-wrap gap-2">${tombol}</div>`}</div>
    ${bannerSiang(d)}${kartuUtama(d)}${ajakanBeranda(d)}
    <div class="grid grid-cols-1 items-start gap-5 lg:grid-cols-2"><div class="min-w-0 space-y-5">${a.filter(Boolean).join('')}</div><div class="min-w-0 space-y-5">${z.filter(Boolean).join('')}</div></div>`;
  pasangGrafik($('[data-bulanan]', el), w => kolomTegak(w, d.bulanan.map(x => ({ nama: fmtTgl(x.b + '-01', { month: 'short' }), n: x.n, tip: `${fmtTgl(x.b + '-01', { month: 'long', year: 'numeric' })}: ${x.n} mustahiq` }))));
  const terbaru = $('#terbaru', el);
  if (terbaru) swr('berkas', 'pengajuan.daftarBerkas', x => {
    const isi = (b.giliran ? x.baris.filter(r => r.tahap === 'Disposisi' && r.posisi === S.boot.akun.peran).sort((p, q) => p.sejak < q.sejak ? -1 : 1) : x.baris).slice(0, 5);
    terbaru.innerHTML = isi.length ? `<ul class="divide-y divide-garis">${isi.map(barisBerkasRingkas).join('')}</ul>` : kosong('folder', 'Belum ada berkas', 'Berkas yang bisa Anda lihat akan muncul di sini.');
  }, p => { terbaru.innerHTML = gagalMuat(p); });
}

// ============================================================
// AKUN (SPV SDM)
// ============================================================
const pilihanPeran = terpilih => {
  const grup = {};
  S.boot.peran.filter(p => p.kode !== 'ADMIN' || punyaIzin('peran.kelola')).forEach(p => (grup[p.bidang] ||= []).push(p));
  return '<option value="">Pilih peran</option>' + Object.entries(grup).map(([b, isi]) => `<optgroup label="${esc(b)}">${isi.map(p => `<option value="${p.kode}" ${p.kode === terpilih ? 'selected' : ''}>${esc(p.nama)}</option>`).join('')}</optgroup>`).join('');
};
const kolomIdentitas = (a = {}) => `
  <div><label class="label" for="nama">Nama lengkap</label><input class="input" id="nama" name="nama" required maxlength="80" autocomplete="off" value="${esc(a.nama)}"></div>
  <div><label class="label" for="peran">Peran</label><select class="input" id="peran" name="peran" required>${pilihanPeran(a.peran)}</select></div>
  <div><label class="label" for="noWA">Nomor WhatsApp <span class="font-normal text-redup">(opsional)</span></label><input class="input" id="noWA" name="noWA" type="tel" inputmode="tel" maxlength="20" autocomplete="off" placeholder="081234567890" value="${esc(a.noWA)}"><p class="bantu">Dipakai untuk notifikasi tugas.</p></div>`;

const statusPengajuan = { Menunggu: 'pil-emas', Disetujui: 'pil-hijau', Ditolak: 'pil-merah' };
const barisPengajuan = (r, aksi) => `<li class="flex flex-col gap-3 py-4 md:flex-row md:items-center">
  <div class="min-w-0 flex-1"><p class="flex flex-wrap items-center gap-2"><b class="break-words font-semibold">${esc(r.nama)}</b><span class="pil ${statusPengajuan[r.status]}">${esc(r.status)}</span></p>
  <p class="mt-0.5 text-[13px] text-redup">${esc(namaPeran(r.peran))}${r.noWA ? ' · ' + esc(r.noWA) : ''}</p>
  <p class="text-[13px] text-redup">${esc(r.id)}, diajukan ${esc(r.namaOleh)}, ${waktu(r.pada)}</p>
  ${r.alasan ? `<p class="mt-1 break-words text-[13px]">${esc(r.alasan)}</p>` : ''}${r.akunId ? `<p class="mt-1 text-[13px]">ID akun: <b>${esc(r.akunId)}</b></p>` : ''}${r.catatan ? `<p class="mt-1 break-words text-[13px]">Catatan: ${esc(r.catatan)}</p>` : ''}</div>
  ${aksi && r.status === 'Menunggu' ? `<div class="flex gap-2"><button type="button" class="tombol merah flex-1" data-aksi="tolakPengajuan" data-id="${esc(r.id)}">Tolak</button><button type="button" class="tombol utama flex-1" data-aksi="setujuiPengajuan" data-id="${esc(r.id)}">Setujui</button></div>` : ''}</li>`;

const TAMPIL_AKUN = { tab: '', cari: '', peran: '' };
function halamanAkun(el) {
  TAMPIL_AKUN.tab ||= S.boot.dasbor.akun?.menunggu ? 'antrean' : 'daftar';
  const t = TAMPIL_AKUN, a = S.boot.dasbor.akun, n = a?.menunggu;
  el.innerHTML = `<div class="mb-5 flex flex-wrap items-center justify-between gap-3"><div><h1>Akun amil</h1><p class="mt-1 text-redup">Satu orang satu akun, satu peran.</p></div><button type="button" class="tombol utama" data-aksi="buatAkun">${ikon('plus')}Buat akun</button></div>${a ? statAkun(a) : ''}
    <div class="mb-4 inline-flex rounded-2xl border border-white/70 bg-white/50 p-1" role="tablist"><button type="button" class="tab" role="tab" data-aksi="tabAkun" data-tab="antrean" aria-selected="${t.tab === 'antrean'}">Pengajuan${n ? ` (${n})` : ''}</button><button type="button" class="tab" role="tab" data-aksi="tabAkun" data-tab="daftar" aria-selected="${t.tab === 'daftar'}">Daftar akun</button></div>
    <section class="kaca p-5" id="panel" role="tabpanel">${t.tab === 'daftar' ? `<div class="mb-2 grid gap-3 sm:grid-cols-2"><div><label class="label" for="cari">Cari</label><input class="input" id="cari" type="search" placeholder="Nama atau ID akun" value="${esc(t.cari)}"></div>
      <div><label class="label" for="saring">Peran</label><select class="input" id="saring">${pilihanPeran(t.peran).replace('Pilih peran', 'Semua peran')}</select></div></div>` : ''}<div id="daftar">${kerangka(3)}</div></section>`;
  const daftar = $('#daftar', el), gagal = p => { if (daftar.isConnected) daftar.innerHTML = gagalMuat(p); };
  if (t.tab === 'antrean') {
    swr('pengajuan', 'pengajuan.daftar', data => {
      const urut = [...data].sort((x, y) => (y.status === 'Menunggu') - (x.status === 'Menunggu')).slice(0, 50);
      daftar.innerHTML = urut.length ? `<ul class="divide-y divide-garis">${urut.map(r => barisPengajuan(r, true)).join('')}</ul>` : kosong('inbox', 'Belum ada pengajuan', 'Pengajuan akun dari Waka dan SPV akan muncul di sini.');
    }, gagal, 10000);
    return;
  }
  const lukis = () => gambarDaftarAkun(daftar, SWR.baca('akun') || []);
  $('#cari', el).addEventListener('input', e => { t.cari = e.target.value; lukis(); });
  $('#saring', el).addEventListener('change', e => { t.peran = e.target.value; lukis(); });
  swr('akun', 'akun.daftar', data => gambarDaftarAkun(daftar, data), gagal);
}
function gambarDaftarAkun(el, semua) {
  const q = TAMPIL_AKUN.cari.trim().toLowerCase(), hasil = semua.filter(a => (!TAMPIL_AKUN.peran || a.peran === TAMPIL_AKUN.peran) && (!q || (a.nama + ' ' + a.id).toLowerCase().includes(q)));
  if (!hasil.length) { el.innerHTML = kosong('search', 'Tidak ada yang cocok', 'Coba kata lain atau pilih semua peran.'); return; }
  el.innerHTML = `<p class="py-2 text-[13px] text-redup">${hasil.length} akun</p><ul class="divide-y divide-garis">${hasil.map(a => `<li class="flex flex-col gap-3 py-4 lg:flex-row lg:items-center">
    <div class="flex min-w-0 flex-1 items-center gap-3">${avatar(a.id, a.nama, `h-11 w-11 ${a.aktif ? 'bg-mint text-zamrud-hutan' : 'bg-slate-100 text-slate-600'} font-judul font-bold`)}
      <div class="min-w-0"><p class="flex flex-wrap items-center gap-2"><b class="break-words font-semibold">${esc(a.nama)}</b>${a.aktif ? '' : '<span class="pil pil-abu">Nonaktif</span>'}${a.aktif && a.wajibGanti ? '<span class="pil pil-emas">Sandi sementara</span>' : ''}</p>
      <p class="text-[13px] text-redup"><b class="font-semibold text-tinta">${esc(a.id)}</b> · ${esc(namaPeran(a.peran))}</p><p class="text-xs text-redup">${a.terakhirMasuk ? 'Terakhir masuk ' + waktu(a.terakhirMasuk) : 'Belum pernah masuk'}</p></div></div>
    ${a.id === S.boot.akun.id ? '<span class="pil pil-hijau self-start lg:self-center">Akun Anda</span>' : a.peran === 'ADMIN' && !punyaIzin('peran.kelola') ? '' : `<div class="flex flex-wrap gap-2"><button type="button" class="tombol garis flex-1" data-aksi="ubahAkun" data-id="${esc(a.id)}">Ubah</button><button type="button" class="tombol garis flex-1 whitespace-nowrap" data-aksi="resetSandi" data-id="${esc(a.id)}">Reset sandi</button>
      <button type="button" class="tombol ${a.aktif ? 'merah' : 'garis'} flex-1" data-aksi="statusAkun" data-id="${esc(a.id)}">${a.aktif ? 'Nonaktifkan' : 'Aktifkan'}</button><button type="button" class="tombol merah flex-1 whitespace-nowrap" data-aksi="hapusFotoAkun" data-id="${esc(a.id)}" data-punya-foto="${esc(a.id)}" ${punyaFoto(a.id) ? '' : 'hidden'}>Hapus foto</button></div>`}</li>`).join('')}</ul>`;
}
/** Tempelkan hasil dari server ke cache, tanpa memuat ulang seluruh daftar. */
function sisipkan(kunci, baru, diDepan) {
  const d = SWR.baca(kunci);
  if (!d) return;
  const i = d.findIndex(x => x.id === baru.id);
  if (i > -1) d[i] = baru; else diDepan ? d.unshift(baru) : d.push(baru);
  SWR.tulis(kunci, d);
}
function sesudahAkun(r) { if (r.data.akun) sisipkan('akun', r.data.akun); if (r.data.pengajuan) sisipkan('pengajuan', r.data.pengajuan, true); toast(r.message); gambar(); segarkanBoot(true); }

function tampilkanSandi(akun, sandi) {
  const teks = `Akun SISBARINTAK Anda\nID: ${akun.id}\nSandi sementara: ${sandi}\nBuka: ${location.origin + location.pathname}\nSandi wajib diganti saat pertama masuk.`;
  const wa = akun.noWA ? `https://wa.me/62${akun.noWA.slice(1)}?text=${encodeURIComponent(teks)}` : '';
  const d = bukaDialog('Berikan ke ' + akun.nama, `<p class="mb-4 text-redup">Sandi ini hanya tampil sekali. Pemilik akun wajib menggantinya saat pertama masuk.</p>
    <dl class="space-y-3 rounded-kontrol border border-garis bg-mint p-4"><div><dt class="text-xs text-redup">ID akun</dt><dd class="font-mono text-lg font-semibold" data-id-baru>${esc(akun.id)}</dd></div><div><dt class="text-xs text-redup">Sandi sementara</dt><dd class="select-all font-mono text-lg font-semibold" data-sandi-baru>${esc(sandi)}</dd></div></dl>
    <div class="mt-5 grid gap-2"><button type="button" class="tombol utama" data-salin>${ikon('copy')}Salin</button>${wa ? `<a class="tombol garis" href="${esc(wa)}" target="_blank" rel="noopener">${ikon('message-circle')}Kirim lewat WhatsApp</a>` : ''}<button type="button" class="tombol polos" data-tutup>Selesai</button></div>`, 'kecil');
  $('[data-salin]', d).addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(teks); toast('Disalin.'); } catch { toast('Tidak bisa menyalin otomatis. Tekan lama pada sandi untuk menyalin.', 'gagal'); }
  });
}

// ============================================================
// AJUKAN AKUN (Waka & SPV)
// ============================================================
function halamanAjukan(el) {
  el.innerHTML = `<div class="mb-5"><h1>Ajukan akun</h1><p class="mt-1 text-redup">Pengajuan diperiksa SPV SDM. ID dan sandi diberikan setelah disetujui.</p></div>
    <div class="grid items-start gap-5 lg:grid-cols-[400px_1fr]"><form class="kaca space-y-4 p-5" novalidate><h2>Data amil</h2>${kotakGalat}${kolomIdentitas()}
      <div><label class="label" for="alasan">Keterangan <span class="font-normal text-redup">(opsional)</span></label><textarea class="input min-h-[88px]" id="alasan" name="alasan" maxlength="300"></textarea></div><button class="tombol utama w-full" type="submit">Kirim pengajuan</button></form>
    <section class="kaca p-5"><h2>Pengajuan Anda</h2><div id="daftar" class="mt-2">${kerangka(2)}</div></section></div>`;
  const daftar = $('#daftar', el);
  const lukis = data => { const milik = data.filter(r => r.oleh === S.boot.akun.id); daftar.innerHTML = milik.length ? `<ul class="divide-y divide-garis">${milik.map(r => barisPengajuan(r)).join('')}</ul>` : kosong('inbox', 'Belum ada pengajuan', 'Pengajuan yang Anda kirim akan muncul di sini beserta statusnya.'); };
  const form = $('form', el);
  pasangForm(form, 'Mengirim...', d => d.peran ? api('pengajuan.buat', d, { tulis: true }) : { success: false, message: 'Pilih peran yang tersedia.' }, r => { sisipkan('pengajuan', r.data, true); form.reset(); toast(r.message); lukis(SWR.baca('pengajuan') || [r.data]); });
  swr('pengajuan', 'pengajuan.daftar', lukis, p => { daftar.innerHTML = gagalMuat(p); }, 10000);
}

// ============================================================
// HAK AKSES (Admin)
// ============================================================
let antreanIzin = Promise.resolve();
function halamanHakAkses(el) {
  el.innerHTML = `<div class="mb-5"><h1>Hak akses</h1><p class="mt-1 text-redup">Perubahan langsung tersimpan dan berlaku pada klik berikutnya di akun terkait.</p></div><div id="daftar">${kerangka(4)}</div>`;
  const daftar = $('#daftar', el);
  swr('peran', 'peran.daftar', d => {
    daftar.innerHTML = `<div class="grid gap-4 lg:grid-cols-2">${d.peran.map(p => `<section class="kaca p-5"><h2 class="!text-base">${esc(p.nama)}</h2><p class="mb-2 text-xs text-redup">${esc(p.bidang)}</p>
      <div class="divide-y divide-garis">${d.izin.map(i => { const kunci = i.terkunci.includes(p.kode); return `<label class="flex min-h-[56px] cursor-pointer items-center gap-4 py-2"><span class="flex-1"><b class="block font-semibold">${esc(i.nama)}</b><span class="text-[13px] text-redup">${esc(i.ket)}${kunci ? '. Tidak bisa dimatikan untuk peran ini.' : ''}</span></span>
        <input type="checkbox" role="switch" class="sakelar" data-peran="${p.kode}" data-izin="${i.kode}" ${p.izin.includes(i.kode) ? 'checked' : ''} ${kunci ? 'disabled' : ''}></label>`; }).join('')}</div></section>`).join('')}</div>`;
  }, p => { daftar.innerHTML = gagalMuat(p); });
  daftar.addEventListener('change', e => {
    const s = e.target.closest('.sakelar');
    if (!s) return;
    const { peran: kode, izin } = s.dataset, nyala = s.checked;
    // Sakelar berubah seketika; pengiriman berurutan supaya perubahan cepat tidak saling menimpa.
    antreanIzin = antreanIzin.then(async () => {
      const d = SWR.baca('peran');
      if (!d) return;
      const p = d.peran.find(x => x.kode === kode), baru = nyala ? [...new Set([...p.izin, izin])] : p.izin.filter(x => x !== izin);
      const r = await api('peran.simpan', { kode, izin: baru }, { tulis: true });
      if (r.success) { p.izin = r.data.izin; SWR.tulis('peran', d); toast(r.message); if (kode === S.boot?.akun.peran) segarkanBoot(true); }
      else { if (s.isConnected) s.checked = !nyala; toast(r.message, 'gagal'); }
    });
  });
}

// ============================================================
// PROFIL
// ============================================================
function halamanProfil(el) {
  const a = S.boot.akun;
  el.innerHTML = `<h1 class="mb-5">Profil</h1><div class="grid items-start gap-5 lg:grid-cols-2">
    <section class="kaca p-5"><div class="flex items-center gap-4">${avatar(a.id, a.nama, 'h-20 w-20 bg-gradient-to-br from-zamrud-tua to-zamrud-hutan font-judul text-2xl font-bold text-white')}<div class="min-w-0"><h2 class="break-words">${esc(a.nama)}</h2><p class="text-redup">${esc(a.namaPeran)}</p></div></div>
      <div class="mt-4 flex flex-wrap gap-2"><button type="button" class="tombol garis" data-aksi="gantiFoto">${ikon('camera')}Ganti foto</button><button type="button" class="tombol merah" data-aksi="hapusFoto" data-punya-foto="${esc(a.id)}" ${punyaFoto(a.id) ? '' : 'hidden'}>${ikon('trash-2')}Hapus foto</button></div>
      <dl class="mt-5 divide-y divide-garis">${[['ID akun', a.id], ['Bidang', a.bidang], ['Sesi berlaku sampai', waktu(new Date(a.sampai).toISOString())]].map(x => `<div class="flex justify-between gap-4 py-3"><dt class="text-redup">${x[0]}</dt><dd class="text-right font-semibold">${esc(x[1])}</dd></div>`).join('')}</dl>
      <p class="mt-3 rounded-kontrol bg-mint p-3 text-[13px] text-zamrud-hutan">Aktivitas Anda di sistem ini tercatat untuk kebutuhan laporan kinerja.</p>
      <div class="mt-4 grid gap-2">${terpasang() ? '' : `<button type="button" class="tombol garis" data-aksi="pasang">${ikon('download')}Pasang di layar utama</button>`}<button type="button" class="tombol garis" data-aksi="keluar">${ikon('log-out')}Keluar</button><button type="button" class="tombol merah" data-aksi="keluarSemua">Keluar dari semua perangkat</button></div></section>
    <section class="kaca p-5"><h2 class="mb-4">Ganti sandi</h2><form class="space-y-4" novalidate><input type="text" name="username" autocomplete="username" value="${esc(a.id)}" hidden>${isiFormSandi('Sandi sekarang')}</form></section></div>`;
  pasangFormSandi($('form', el), gambar);
}

// ============================================================
// AKSI TOMBOL
// ============================================================
const cariAkun = id => (SWR.baca('akun') || []).find(a => a.id === id);
const AKSI = {
  ...AKSI_BERKAS,
  ...AKSI_SURVEI,
  ...AKSI_SALUR,
  ...AKSI_TUGAS,
  ...AKSI_KINERJA,
  ...AKSI_KONTAK,
  ...AKSI_AI,
  ...AKSI_FOTO,
  notifikasi: bukaNotifikasi,
  tabPengaturan(b) { TAB_PENGATURAN.kini = b.dataset.tab; gambar(); },
  muatUlang: () => gambar(),
  menuLain: () => bukaDialog('Menu lainnya', `<nav class="grid grid-cols-3 gap-2" aria-label="Menu lainnya">${menuLain().map(k => `<a href="#/${k}" data-menu="${k}" data-tutup class="relative flex min-h-[84px] flex-col items-center justify-center gap-2 rounded-kartu border border-garis bg-white p-2 text-center text-[13px] font-medium aria-[current=page]:border-zamrud aria-[current=page]:bg-mint" ${k === halamanAktif() ? 'aria-current="page"' : ''}><span class="text-zamrud-tua">${ikon(HALAMAN[k].ikon, 'h-6 w-6')}</span>${HALAMAN[k].nama}<span class="absolute right-2 top-2">${lencanaMenu(HALAMAN[k].lencana?.())}</span></a>`).join('')}</nav>`),
  lihatSandi(b) { const i = b.previousElementSibling, buka = i.type === 'password'; i.type = buka ? 'text' : 'password'; b.innerHTML = ikon(buka ? 'eye-off' : 'eye'); b.setAttribute('aria-pressed', buka); b.setAttribute('aria-label', buka ? 'Sembunyikan sandi' : 'Tampilkan sandi'); },
  async pasang() {
    if (tawaranPasang) { tawaranPasang.prompt(); tawaranPasang = null; return; }
    const ios = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    bukaDialog('Pasang di layar utama', `<ol class="list-decimal space-y-2 pl-5">${(ios ? ['Buka halaman ini di Safari.', 'Tekan tombol Bagikan (kotak dengan panah ke atas).', 'Pilih "Tambahkan ke Layar Utama", lalu Tambah.'] : ['Buka halaman ini di Google Chrome.', 'Tekan menu titik tiga di pojok kanan atas.', 'Pilih "Instal aplikasi" atau "Tambahkan ke layar utama".']).map(x => `<li>${x}</li>`).join('')}</ol><button type="button" class="tombol utama mt-5 w-full" data-tutup>Mengerti</button>`, 'kecil');
  },
  keluar() {
    const isi = JSON.stringify({ action: 'keluar', token: S.token, data: { jejak: ambilJejak() } });
    if (window.GAS_URL) fetch(window.GAS_URL, { method: 'POST', body: isi, keepalive: true, credentials: 'omit', headers: { 'Content-Type': 'text/plain;charset=utf-8' } }).catch(() => {});
    akhiriSesi('Anda sudah keluar.');
  },
  async keluarSemua(b) {
    if (!await tanya('Keluar dari semua perangkat?', 'Akun Anda harus masuk lagi di semua HP dan komputer, termasuk di sini.', 'Keluar semua', true)) return;
    const r = await sibuk(b, 'Memproses...', () => api('sesi.cabutSemua', {}, { tulis: true }));
    if (r.success) akhiriSesi(r.message); else if (r.code !== 'AUTH') toast(r.message, 'gagal');
  },
  tabAkun(b) { TAMPIL_AKUN.tab = b.dataset.tab; gambar(); },
  buatAkun() {
    const d = bukaDialog('Buat akun', `<form class="space-y-4" novalidate>${kotakGalat}${kolomIdentitas()}<p class="rounded-kontrol bg-mint p-3 text-[13px] text-zamrud-hutan">ID akun dan sandi sementara dibuat otomatis oleh sistem.</p><button class="tombol utama w-full" type="submit">Buat akun</button></form>`);
    pasangForm($('form', d), 'Membuat...', x => api('akun.buat', x, { tulis: true }), r => { d.close(); TAMPIL_AKUN.tab = 'daftar'; sesudahAkun(r); tampilkanSandi(r.data.akun, r.data.sandiSementara); });
  },
  ubahAkun(b) {
    const a = cariAkun(b.dataset.id), d = bukaDialog('Ubah akun ' + a.id, `<form class="space-y-4" novalidate>${kotakGalat}${kolomIdentitas(a)}<p class="bantu">ID akun tetap sama walau peran berubah.</p><button class="tombol utama w-full" type="submit">Simpan perubahan</button></form>`);
    pasangForm($('form', d), 'Menyimpan...', x => api('akun.ubah', { ...x, id: a.id }, { tulis: true }), r => { d.close(); sesudahAkun(r); });
  },
  async resetSandi(b) {
    const a = cariAkun(b.dataset.id);
    if (!await tanya('Reset sandi ' + a.nama + '?', 'Sandi lama langsung tidak berlaku dan akun ini keluar dari semua perangkat.', 'Reset sandi')) return;
    const r = await sibuk(b, 'Mereset...', () => api('akun.resetSandi', { id: a.id }, { tulis: true }));
    if (r.success) { sesudahAkun(r); tampilkanSandi(r.data.akun, r.data.sandiSementara); } else toast(r.message, 'gagal');
  },
  async statusAkun(b) {
    const a = cariAkun(b.dataset.id);
    if (a.aktif && !await tanya('Nonaktifkan ' + a.nama + '?', 'Akun langsung keluar dan tidak bisa masuk lagi sampai diaktifkan. Datanya tidak dihapus.', 'Nonaktifkan', true)) return;
    const r = await sibuk(b, 'Memproses...', () => api('akun.status', { id: a.id, aktif: !a.aktif }, { tulis: true }));
    if (r.success) sesudahAkun(r); else toast(r.message, 'gagal');
  },
  async setujuiPengajuan(b) {
    const r = await sibuk(b, 'Membuat akun...', () => api('pengajuan.proses', { id: b.dataset.id, setuju: true }, { tulis: true }));
    if (r.success) { sesudahAkun(r); tampilkanSandi(r.data.akun, r.data.sandiSementara); } else AKSI._gagalProses(r);
  },
  tolakPengajuan(b) {
    const d = bukaDialog('Tolak pengajuan', `<form class="space-y-4" novalidate>${kotakGalat}<div><label class="label" for="catatan">Alasan <span class="font-normal text-redup">(dilihat pengaju)</span></label><textarea class="input min-h-[88px]" id="catatan" name="catatan" maxlength="300"></textarea></div><button class="tombol merah-isi w-full" type="submit">Tolak pengajuan</button></form>`, 'kecil');
    pasangForm($('form', d), 'Memproses...', x => api('pengajuan.proses', { id: b.dataset.id, setuju: false, catatan: x.catatan }, { tulis: true }), r => { d.close(); sesudahAkun(r); });
  },
  _gagalProses(r) { toast(r.message, 'gagal'); if (r.code === 'SUDAH_DIPROSES') { SWR.basi('pengajuan', 'akun'); gambar(); } }
};

// ============================================================
// MULAI
// ============================================================
document.addEventListener('click', e => { const b = e.target.closest('[data-aksi]'); if (b && Object.hasOwn(AKSI, b.dataset.aksi)) AKSI[b.dataset.aksi](b); });
addEventListener('hashchange', () => { if (!S.token) return; catatJejak(); gambar(); scrollTo(0, 0); $('#isi')?.focus({ preventScroll: true }); segarkanBoot(); });
addEventListener('beforeinstallprompt', e => { e.preventDefault(); tawaranPasang = e; });
addEventListener('online', () => { const l = $('#luring'); if (l) l.hidden = true; segarkanBoot(true); });
addEventListener('offline', () => { const l = $('#luring'); if (l) l.hidden = false; });
document.addEventListener('visibilitychange', () => { if (!document.hidden) { segarkanBoot(); jalankanPantau(true); } });
// Keluar atau ganti akun di tab lain ikut berlaku di tab ini.
addEventListener('storage', e => { if (e.key === AWALAN + 'token' && (Simpan.ambil('token') || '') !== S.token) location.reload(); });

gambar();
jalankanPantau();
if (S.token) { catatJejak(); segarkanBoot(true); tampilkanPopup(); }
else if (window.GAS_URL) segarkanLogo();   // sekaligus membangunkan server selagi pengguna mengetik sandi
if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(e => console.warn('Mode offline tidak aktif:', e.message));
