// @tugas: Kamus terjemahan dua bahasa (Indonesia dan Inggris) serta helper lokalisasi
/* Kamus: baris "kunci::Indonesia::English". Dibaca menjadi LANG={id:{...},en:{...}}; pakai tx('kunci',arg0,arg1) dengan {0},{1} sebagai isian. Tambah bahasa/teks baru di sini. */
const LANG=(()=>{const L={id:{},en:{}};`
tab_home::Home::Home
hn_empty::Belum ada catatan hari ini::No notes yet today
acc_cloud_sync_lbl::Status Sinkron Cloud::Cloud Sync
acc_cloud_free_on::Gratis · Aktif::Free · Active
acc_cloud_free_off::Gratis · Login untuk sinkron::Free · Sign in to sync
acc_skins_lbl::Koleksi Skin & Kosmetik::Skins & Cosmetics
acc_skins_owned::dimiliki::owned
gcal_status_on::Aktif::Unlocked
gcal_status_off::Opsional::Optional add-on
acc_tech_details::Detail teknis::Technical details
s_buy_aria::Beli {0}, {1} koin::Buy {0}, {1} coins
tab_quest::Quest::Quest
tab_shop::Shop::Shop
tab_perjalanan::Journey::Journey
tab_profil::Profile::Profile
tab_pengaturan::Pengaturan::Settings
back::← Home::← Home
hi::Halo, {0}!::Hello, {0}!
hi0::Selamat datang!::Welcome!
hisub::Mau mulai dari mana hari ini?::Where would you like to start today?
hs_q::Quest aktif::Active quests
coin_u::Coin::Coin
coin_a::Saldo Coin::Coin Balance
pet_a::Pet pendamping::Companion pet
f_all::Semua::All
f_bos::Boss::Boss
f_mini::Mini Boss::Mini Boss
f_daily::Daily Quest::Daily Quest
f_elite::Elite::Elite
f_monster::Monster::Monster
q_children::, {0} bagian::, {0} sub-quests
q_nochildren::Belum ada bagian di dalamnya.::No sub-quests inside yet.
q_sublist::Isi di dalam Quest ini::Inside this Quest
tp_bos::Boss::Boss
tp_mini::Mini Boss::Mini Boss
tp_daily::Daily Quest::Daily Quest
tp_elite::Elite::Elite
tp_monster::Monster::Monster
fs_elite_new::Elite Baru::New Elite
fs_elite_edit::Ubah Elite::Edit Elite
fs_monster_new::Monster Baru::New Monster
fs_monster_edit::Ubah Monster::Edit Monster
f_type_locked::Jenis Quest tidak dapat diubah karena ada bagian yang selesai atau Quest sudah berjalan.::Quest type cannot be changed because a sub-quest is completed or the Quest has started.
f_adv_opts::Opsi lanjutan::Advanced options
m_pick_task_lbl::Tugas::Task
m_pick_custom_short::Kustom::Custom
st_belum::Belum::To Do
st_berjalan::Berjalan::In Progress
st_selesai::Selesai::Done
newq::+ Quest baru::+ New quest
q_empty::Belum ada Quest di sini. Mulai dari satu Boss, atau cukup satu Monster dulu.::No Quests here yet. Start with a Boss, or just one Monster.
q_prog::{0}/{1} item ({2}%)::{0}/{1} items ({2}%)
q_prog_n::{0}/{1} item::{0}/{1} items
q_item::Isi item::Item text
q_ph::Tambah item checklist::Add checklist item
q_nokids::Belum ada Mini Boss.::No Mini Bosses yet.
q_minis::Mini Boss di dalam Boss ini::Mini Bosses inside this Boss
q_addm::+ Tambah Mini Boss::+ Add Mini Boss
up::Naik::Up
down::Turun::Down
deli::Hapus item::Delete item
add::Tambah::Add
edit::Ubah::Edit
del::Hapus::Delete
cancel::Batal::Cancel
save::Simpan::Save
skip::Lewati::Skip
close::Tutup::Close
none::Tidak ada::None
f_new::Quest baru::New quest
f_edit::Ubah quest::Edit quest
f_title::Judul::Title
f_note::Catatan singkat::Short note
f_type::Jenis::Type
f_parent::Bagian dari Boss (untuk Mini Boss)::Part of a Boss (for Mini Boss)
f_status::Status::Status
r_bt::Catatan Journey::Journey Note
r_mt::Catatan singkat::Quick note
r_msg::{0} “{1}” selesai. {2}::{0} “{1}” is done. {2}
r_qb::Apa yang kamu rasakan atau pelajari selama mengerjakannya?::What did you feel or learn while working on it?
r_qm::Ada yang ingin kamu catat dari ini? Boleh dilewati.::Anything you want to note from this? Feel free to skip.
s_price::{0} Coin::{0} Coin
buy::Beli::Buy
s_empty::Etalase masih kosong. Tambah pilihan istirahat atau hiburanmu lewat tab Manage Shop.::The showcase is empty. Add your breaks or downtime options in Manage Shop.
s_hist::Riwayat pembelian::Purchase history
s_nohist::Belum ada yang ditebus — Coin-mu masih aman. Tukarkan kapan pun ingin jeda atau bersantai.::Nothing redeemed yet — your Coin is safe. Redeem it whenever you want a break or downtime.
bought::Dibeli: {0}::Bought: {0}
cl_chk::Centang: ::Checked: 
cl_buy::Beli: ::Bought: 
mn::Januari,Februari,Maret,April,Mei,Juni,Juli,Agustus,September,Oktober,November,Desember::January,February,March,April,May,June,July,August,September,October,November,December
month::Bulan::Month
year::Tahun::Year
jt_daily::Ringkasan & Daily::Summary & Daily
jt_bos::Boss Ditaklukkan::Bosses Defeated
jt_mini::Solo Mini Boss::Solo Mini Boss
jt_koin::Riwayat Coin::Coin History
jt_shop::Riwayat Shop::Shop History
jt_cerita::Monthly Chronicle::Monthly Chronicle
jt_catatan::Journal::Journal
j_pct::Persentase Keberhasilan Daily Quest::Daily Quest Success Rate
j_sum::{0} dari {1} item selesai dalam {2} hari tercatat.::{0} of {1} items done over {2} recorded days.
j_norec::Belum ada rekaman bulan ini. Rekaman dibuat otomatis tiap pergantian hari.::No records this month yet. Records are created automatically each day.
j_day::Tgl {0}: {1}::Day {0}: {1}
j_nodata::tanpa data::no data
j_s1::hari Daily 100%::days with 100% Daily
j_s2::Boss ditaklukkan::Bosses defeated
j_s3::Solo Mini Boss::Solo Mini Boss
j_s4::Coin masuk::Coin in
j_s5::Coin keluar::Coin out
j_s6::hadiah ditebus::rewards redeemed
j_s7::Monster selesai::Monsters completed
j_nomini::Tanpa Mini Boss.::No Mini Bosses.
j_nonote::Belum ada catatan.::No note yet.
j_write::Tulis catatan::Write note
j_editn::Ubah catatan::Edit note
j_nobos::Belum ada Boss yang ditaklukkan bulan ini.::No Bosses defeated this month.
j_nomn::Belum ada Solo Mini Boss yang selesai bulan ini.::No Solo Mini Boss completed this month.
j_inout::Masuk +{0}, keluar -{1}::In +{0}, out -{1}
j_more::Menampilkan {0} terbaru dari {1}::Showing latest {0} of {1}
corrupt::Data tersimpan tidak terbaca, jadi disimpan dulu di tempat aman. Aplikasi mulai dengan data baru.::Saved data could not be read, so it has been set aside for safety. Starting with fresh data.
j_nocoin::Belum ada pergerakan Coin bulan ini.::No Coin movement this month.
j_noshop::Belum ada hadiah yang ditebus bulan ini.::No rewards redeemed this month.
g_head::Panduan Monthly Chronicle::Monthly Chronicle Guide
g_how::Cara menggunakan::How to use
g_guide::Cara tercepat: ketuk Bagikan / Kirim lalu pilih ChatGPT (atau aplikasi AI lain). Setelah file terkirim, cukup minta langsung dibuatkan ceritanya — atau sebutkan bagian yang diinginkan (mis. prolog, awal Bab 1, pertengahan bab, kelanjutan, akhir bab, atau epilog). Jika ChatGPT tidak muncul di menu Bagikan, ketuk Unduh .md lalu unggah file-nya secara manual.::Fastest way: tap Share / Send and choose ChatGPT (or another AI app). Once the file is attached, just ask it to write the story right away — or specify the part you want (e.g., prologue, start of Chapter 1, middle of a chapter, continuation, chapter ending, or epilogue). If ChatGPT doesn't appear in the share menu, tap Download .md and upload the file manually.
g_s1::<b>Langkah 1:</b> Pilih Bulan & Tahun yang ingin diceritakan di bagian atas.::<b>Step 1:</b> Pick the Month & Year you want to tell about at the top.
g_s2::<b>Langkah 2:</b> Ketuk <b>Bagikan / Kirim</b> lalu pilih ChatGPT (atau aplikasi AI lain), atau ketuk <b>Unduh .md</b> untuk mengunggah file secara manual.::<b>Step 2:</b> Tap <b>Share / Send</b> and choose ChatGPT (or another AI app), or tap <b>Download .md</b> to upload the file manually.
g_s3::<b>Langkah 3:</b> Setelah file terkirim, minta langsung dibuatkan ceritanya atau sebutkan bagian cerita yang diinginkan (prolog, awal Bab 1, pertengahan bab, kelanjutan, akhir bab, atau epilog).::<b>Step 3:</b> Once the file is attached, ask it to write the story right away or specify the part you want (prologue, start of Chapter 1, middle of a chapter, continuation, chapter ending, or epilogue).
g_lim_tip::Catatan: hasil bergantung pada AI yang dipakai — bahasa santai kadang dirapikan jadi formal, urutan atau detail bisa meleset, dan catatan lama dipotong otomatis bila terlalu panjang. Mulai di sesi chat baru, cek bagian sensitif sebelum dikirim ke AI eksternal, lalu balas langsung di chat yang sama jika perlu memperpendek, mengoreksi fakta, atau mempertahankan gaya bicaramu.::Note: output depends on the AI you use — casual tone may turn formal, order or details can slip, and older entries trim automatically if the text gets too long. Start a new chat, review sensitive parts before sending to an external AI, and reply in the same chat to shorten it, fix facts, or keep your real voice.
g_prev::Pratinjau teks::Text preview
copy::Salin Teks untuk AI::Copy Text for AI
copied::Teks disalin::Text copied
copyfail::Gagal menyalin::Copy failed
sy_intro::Tolong ubah data berikut menjadi catatan pribadi tentang perjalananku untuk terus maju sepanjang bulan {0} {1}. Tulis dalam bahasa Indonesia dengan sudut pandang orang pertama ("aku") dan gaya penceritaan seperti light novel yang mengalir, hangat, dan introspektif—boleh membawa nuansa petualangan yang epik atau terasa seperti potongan legenda kecil yang sedang kutulis sendiri, tetapi tetap membumi, natural, tidak alay atau hiperbola, dan tanpa menambah fakta di luar data.::Please turn the following data into a personal chronicle of my journey to keep moving forward through {0} {1}. Write in English from a first-person ("I") perspective in a flowing, warm, and introspective light-novel style—a subtle sense of epic adventure or a quiet personal legend in the making is welcome, as long as the prose stays grounded, natural, free of melodrama or exaggeration, and strictly faithful to the provided data.
sy_prof::PROFILE::PROFILE
sy_name::Nama::Name
sy_about::Tentang saya::About me
sy_pers::Kepribadian::Personality
sy_char::Karakteristik::Characteristics
sy_hob::Hobi::Hobbies
sy_learn::Sedang dipelajari::Currently learning
sy_skill::Keahlian::Skills
sy_cons::KONSISTENSI DAILY QUEST::DAILY QUEST CONSISTENCY
sy_cons1::{0}% ({1} dari {2} item selesai dalam {3} hari tercatat)::{0}% ({1} of {2} items done over {3} recorded days)
sy_cons_day::- {0}: {1}/{2} item selesai ({3}%)::- {0}: {1}/{2} items completed ({3}%)
sy_norec::Belum ada rekaman bulan ini::No records this month
sy_bos::BOSS DITAKLUKKAN::BOSSES DEFEATED
sy_bos1::- {0} ({1}). Mini Boss: {2}. Refleksi: {3}::- {0} ({1}). Mini Bosses: {2}. Reflection: {3}
sy_none::tidak ada::none
sy_nr::tidak ditulis::not written
sy_mn::SOLO MINI BOSS SELESAI::SOLO MINI BOSS COMPLETED
sy_mn1::- {0} ({1}). Catatan: {2}::- {0} ({1}). Note: {2}
sy_none2::Tidak ada::None
sy_coin::COIN DAN HADIAH::COIN AND REWARDS
sy_coin1::Coin masuk {0}, keluar {1}. Hadiah ditebus: {2}::Coin in {0}, out {1}. Rewards redeemed: {2}
sy_notes::JOURNAL & IDE SPONTAN::JOURNAL & SPONTANEOUS IDEAS
n_ph::Tulis ide baru, cerita hari ini, atau hal yang sedang dipikirkan...::Write a new idea, today's story, or whatever's on your mind...
n_mood_lbl::Suasana Hati (opsional)::Mood (optional)
n_tenang::Tenang::Calm
n_bingung::Bingung::Confused
n_lelah::Lelah::Tired
n_tertekan::Tertekan::Overwhelmed
n_senang::Senang::Happy
n_sedih::Sedih::Sad
n_marah::Marah::Angry
n_kosong::Kosong::Empty
n_semangat::Semangat::Energized
n_bosan::Bosan::Bored
n_unlabeled::Tanpa Label::Unlabeled
n_save::Simpan di Journal::Save to Journal
n_list::Isi Journal::Journal Entries
n_empty::Journal masih kosong. Tulis ide atau catatan singkat hari ini.::Your Journal is empty. Write an idea or short note today.
n_saved::Tersimpan di Journal.::Saved to Journal.
n_need::Tulis sesuatu dulu::Write something first
n_del::Hapus catatan ini?::Delete this note?
n_edit::Ubah Journal::Edit Journal
ph_add::+ Foto::+ Photo
ph_del::Hapus foto::Remove photo
ph_open::Lihat foto::View photo
ph_close::Tutup foto::Close photo
ph_fail::Foto tidak bisa diproses. Coba gambar lain.::Could not process the photo. Try another image.
ph_missing::Foto tidak ada di perangkat ini::Photo not on this device
ph_missing_aria::Foto lokal tidak tersedia di perangkat ini::Local photo is not available on this device
p_name::Nama karakter::Character name
p_bio::Tentang aku::About me
p_editp::Edit Profile::Edit Profile
p_av_lbl::Foto profil::Profile picture
p_av_google::Google::Google
p_av_pet::Pet::Pet
p_av_init::Inisial::Initials
p_av_google_hint::Masuk dengan akun Google untuk memakai foto Google. Jika offline atau tidak tersedia, avatar otomatis jatuh ke Pet atau Inisial.::Sign in with Google to use your Google photo. If offline or unavailable, it falls back to Pet or Initials.
p_noname::Belum ada nama::No name yet
p_nobio::Belum ada deskripsi.::No description yet.
p_coins::Total Coin::Total Coin
p_bosn::Boss Ditaklukkan::Bosses Defeated
p_sks::Total Keahlian::Total Skills
p_char::Karakteristik::Characteristics
p_charn::Gaya berpikir dan pemahaman. Ketuk kotak untuk melihat detail.::Thinking and understanding style. Tap a tile to see details.
p_skn::Keahlian::Skills
p_sknote::Bidang yang kamu kuasai.::Fields you are skilled in.
p_add::+ Tambah::+ Add
p_untitled::Tanpa judul::Untitled
p_traits::Kemampuan / ciri cara berpikir::Abilities / thinking traits
p_notr::Belum ada ciri.::No traits yet.
p_nodesc::Belum ada keterangan.::No description yet.
p_ntitle::Judul::Title
p_ph_t::mis. Analitis, Teliti, atau Tenang::e.g. Analytical, Detail-oriented, or Calm
p_trait_ph::Tambah ciri atau sifat::Add a trait
p_skname::Nama keahlian::Skill name
p_level::Tingkat::Level
p_desc::Keterangan::Description
p_icon::Ikon::Icon
p_ic_chg::Ketuk untuk mengganti ikon::Tap to change icon
p_newc::Karakteristik baru::New characteristic
p_newsk::Keahlian baru::New skill
p_editc::Ubah karakteristik::Edit characteristic
p_editsk::Ubah keahlian::Edit skill
p_delq::Hapus item ini?::Delete this item?
p_pers::Kepribadian::Personality
p_hob::Hobi::Hobbies
p_lrn::Sedang dipelajari::Currently learning
p_a_pers::Tambah::Add
p_a_hob::Tambah hobi::Add hobby
p_a_lrn::Tambah topik::Add topic
ph_type::Jenis (mis. MBTI, Enneagram, atau Zodiak)::Type (e.g. MBTI, Enneagram, or Zodiac)
ph_res::Hasil::Result
ph_hob::Hobi::Hobby
ph_top::Topik::Topic
ls_sedang::Sedang::In progress
ls_selesai::Selesai::Done
lv_0::Pemula::Beginner
lv_1::Menengah::Intermediate
lv_2::Mahir::Advanced
ig_kog::Karakter dan gaya berpikir::Character and thinking style
ig_skl::Skill dan bidang keahlian::Skills and fields
ig_zod::Zodiak::Zodiac
ig_enn::Enneagram::Enneagram
ig_mbti::MBTI::MBTI
set_pref::Preferensi::Preferences
set_th::Tampilan::Appearance
set_data::Data::Data
set_acc::Akun::Account
set_help::Bantuan::Help
set_contact::Kontak::Contact
pf_pet_head::Pet::Pet
th_color_head::Tema & Warna::Theme & Colors
ct_fb_t::Kirim Saran / Masukan::Send Feedback / Suggestions
ct_fb_d::Punya ide fitur, laporan bug, atau sekadar cerita soal pengalamanmu? Kirimkan langsung ke pembuat BTLB—setiap pesan dibaca.::Have a feature idea, bug report, or just want to share your experience? Send it directly to the maker of BTLB—every message is read.
ct_fb_btn::Kirim Saran via Email::Send Feedback via Email
ct_soc_t::Media Sosial & Komunitas::Social Media & Community
ct_soc_ig::Instagram::Instagram
ct_soc_x::X (Twitter)::X (Twitter)
ct_soc_tt::TikTok::TikTok
ct_soc_em::Email::Email
pf_lang::Bahasa::Language
pf_petm::Mode Kehidupan Pet::Pet Life Mode
pf_pm_full::Hidup (Penuh)::Lively (Full)
pf_pm_micro::Tenang (Mikro Saja)::Calm (Micro Only)
pf_pm_static::Diam (Statis)::Still (Static)
pf_petv::Warna Pet::Pet Color
pf_petb::Warna Sabuk Pet::Pet Belt Color
th_font::Jenis Huruf::Font Style
th_f_default::Default::Default
th_f_nunito::Nunito::Nunito
th_f_quicksand::Quicksand::Quicksand
th_f_jakarta::Plus Jakarta Sans::Plus Jakarta Sans
th_f_lora::Lora::Lora
tut_ok::Oke, paham::Got it
pf_pv_light::Putih::Light
pf_pv_dark::Gelap::Dark
pf_pv_pink::Pink::Pink
pf_pb_default::Bawaan::Default
pf_pb_cream::Krem::Cream
pf_pb_dark::Gelap::Dark
pf_pb_pink::Pink::Pink
pf_pb_blue::Biru::Blue
pf_pb_green::Hijau::Green
pf_pb_gold::Emas::Gold
pf_pb_purple::Ungu::Purple
tut_reset_lbl::Tutorial::Tutorials
tut_reset_btn::Ulangi Tutorial::Replay Tutorials
tut_reset_done::Tutorial otomatis diatur ulang.::Automatic tutorials reset.
gm_t::Manage Shop::Manage Shop
gm_lk::Sedang dikunci agar aturanmu tetap terjaga. Bisa diubah lagi mulai {0}.::Locked to help keep your rules steady. Editable again from {0}.
gm_ul::Kurs dan isi Shop bisa diubah sekarang. Setelah disimpan, otomatis dikunci {0} hari agar konsisten.::Rate and Shop items can be edited now. Once saved, they lock for {0} days to stay consistent.
gm_shop::Isi Shop::Shop items
gm_name::Nama hadiah::Reward name
gm_del::Hapus hadiah::Delete reward
gm_add::+ Tambah hadiah::+ Add reward
gm_new::Hadiah baru::New reward
gm_save::Simpan perubahan::Save changes
gm_nochg::Tidak ada perubahan::No changes
gm_conf::Setelah disimpan, aturan terkunci {0} hari. Lanjutkan?::Once saved, the rules lock for {0} days. Continue?
gm_saved::Aturan disimpan::Rules saved
gm_locked::Aturan masih terkunci::Rules are still locked
d_t::Cadangan data::Data backup
d_exp::Ekspor data::Export data
d_bk_serial_fail::Data cadangan tidak dapat disiapkan. Periksa data dan penyimpanan foto, lalu coba lagi.::Backup data could not be prepared. Check your data and photo storage, then try again.
d_exp_device_fail::Gagal menyimpan atau membagikan file cadangan. Coba lagi atau gunakan Salin JSON.::Could not save or share the backup file. Try again or use Copy JSON.
d_bkfail::Cadangan data tidak lengkap atau gagal diproses. Periksa penyimpanan lalu coba lagi.::Data backup is incomplete or could not be processed. Check storage and try again.
db_failed::Penyimpanan perangkat tidak dapat dibaca. Data lama tidak akan ditimpa. Periksa izin atau ruang penyimpanan perangkat, lalu coba lagi.::Device storage could not be read. Existing data will not be overwritten. Check device storage permissions or available space, then retry.
db_title::Data belum dapat dibuka::Data could not be opened
db_retry::Coba lagi::Retry
db_wait::Menyimpan data impor secara aman…::Saving imported data safely…
save_recovery::Perubahan terbaru belum tersimpan. Periksa ruang penyimpanan perangkat. Data masih tersedia di layar; coba simpan lagi atau ekspor cadangan sebelum menutup aplikasi.::Recent changes have not been saved. Check the device's available storage. Your data is still available on screen; try saving again or export a backup before closing the app.
save_retry::Coba simpan lagi::Retry save
photo_storage_recovery::Penyimpanan foto gagal. Periksa ruang penyimpanan perangkat, lalu pilih ulang foto yang gagal disimpan.::Photo storage failed. Check the device's available storage, then select the photo that failed to save again.
d_imp::Impor data::Import data
d_pj::Tempel JSON::Paste JSON
d_pjh::Tempel teks cadangan JSON di sini::Paste JSON backup text here
d_pjb::Impor::Import
yes::Ya::Yes
b_conf::Tebus "{0}" seharga {1} Coin?::Redeem "{0}" for {1} Coin?
f_need::Isi judul Quest dulu.::Enter a Quest title first.
gm_noname::Isi nama semua hadiah dulu::Fill in every reward name first
q_done::Selesai ({0})::Completed ({0})
q_search::Cari quest (judul atau catatan)::Search quests (title or note)
q_nores::Tidak ada quest yang cocok.::No matching quests.
n_search::Cari di Journal::Search Journal
n_nores::Tidak ada isi Journal yang cocok.::No matching Journal entries.
bk_go::Cadangkan sekarang::Back up now
bk_later::Nanti::Later
d_rem::Sudah {0} hari sejak cadangan terakhir. Simpan cadangan sebentar agar progresmu tetap aman.::It has been {0} days since your last backup. Save a quick backup to keep your progress safe.
d_z::Mulai dari nol::Start fresh
d_zn::Menghapus semua Quest, Coin, Shop, dan riwayat di perangkat ini.::Deletes all Quests, Coin, Shop items, and history on this device.
d_zb::Hapus semua data::Delete all data
d_c1::Hapus quest ini beserta checklist-nya?::Delete this quest and its checklist?
q_delete_container_title::Hapus kelompok Quest::Delete Quest group
q_delete_container_message::Pilih apakah hanya Quest ini atau seluruh bagian di dalamnya yang dihapus. Monster yang selesai atau sedang berjalan akan tetap disimpan.::Choose whether to delete only this Quest or everything inside it. Completed or started Monsters will be kept.
q_delete_container_only::Hapus {0} ini saja::Delete only this {0}
q_delete_container_all::Hapus semua beserta isinya::Delete all with contents
q_container_elite::Elite::Elite
d_c2::Hapus semua data? Ini tidak bisa dibatalkan.::Delete all data? This cannot be undone.
imp_c::Data saat ini akan diganti dengan isi file. Lanjutkan?::Current data will be replaced by the file. Continue?
imp_mode_t::Pilih Mode Impor::Choose Import Mode
imp_mode_m::Timpa: ganti semua data sekarang dengan isi file. Gabungkan: data sekarang tetap aman, hanya menambah yang belum ada.::Overwrite: replace all current data with the file. Merge: keep current data safe and add only what's missing.
imp_over::Timpa semua data::Overwrite all data
imp_merge::Gabungkan data::Merge data
imp_ok::Data berhasil diimpor::Data imported
imp_merge_ok::Data berhasil digabungkan::Data merged successfully
imp_bad::File tidak valid::Invalid file
imp_json_bad::Format JSON tidak lengkap atau rusak — pastikan seluruh teks tersalin::The JSON is incomplete or malformed — make sure all text was copied
savefail::Gagal menyimpan data::Failed to save data
th_bg::Latar belakang::Background
th_ac::Warna aksen::Accent color
th_acn::Dipakai untuk tombol utama, label Boss, dan pengeluaran Coin.::Used for main buttons, Boss labels, and Coin spending.
th_own::Pilih warna sendiri::Pick your own color
th_hex::Kode warna Hex::Hex color code
th_reset::Kembalikan warna awal::Reset colors
bg0::Krem::Cream
bg1::Putih tulang::Ivory
bg2::Mint::Mint
bg3::Biru kabut::Mist blue
bg4::Lavender::Lavender
bg5::Gelap hangat::Warm dark
ac0::Hijau sage::Sage green
ac1::Biru teduh::Calm blue
ac2::Teal::Teal
ac3::Madu::Honey
ac4::Ungu::Purple
ac5::Mawar::Rose
p_need::Isi judul atau nama dulu::Enter a title or name first
d_cj::Salin JSON::Copy JSON
d_cjok::JSON disalin::JSON copied
d_cpfail::Gagal menyalin JSON. Izinkan akses papan klip lalu coba lagi.::Could not copy JSON. Allow clipboard access and try again.
d_cj_large::JSON disalin, tetapi ukurannya lebih dari 55.000 karakter. Untuk cadangan lengkap, gunakan Ekspor data (file .json).::JSON copied, but it exceeds 55,000 characters. For a complete backup, use Export data (.json file).
gm_inv::Isi bilangan bulat minimal 1::Enter a whole number of at least 1
d_sz::Perkiraan ukuran data termasuk foto: {0} KB::Estimated data size including photos: {0} KB
d_sz_loading::Menghitung ukuran data dan foto…::Calculating data and photo size…
d_sz_fail::Ukuran foto tidak dapat dibaca saat ini.::Photo size could not be read right now.
s_tab_e::Etalase::Showcase
s_tab_h::Riwayat ({0})::History ({0})
p_e_pers::Belum ada data kepribadian.::No personality entries yet.
p_e_hob::Belum ada hobi.::No hobbies yet.
p_e_lrn::Belum ada topik yang dipelajari.::No topics yet.
p_status::Status::Status
q_clear::Hapus pencarian::Clear search
p_more::Selengkapnya::Read more
p_less::Ringkas::Show less
p_more_n::+{0} lainnya::+{0} more
p_e_char::Belum ada karakteristik.::No characteristics yet.
p_e_skl::Belum ada keahlian.::No skills yet.
p_nores::Tidak ada yang cocok.::No matches.
p_search::Cari…::Search…
p_back::Kembali ke daftar::Back to list
j_tap::Ketuk batang untuk melihat detail hari.::Tap a bar to see that day's details.
jt_labos::Chapter Archive::Chapter Archive
lb_empty::Tetapkan 1 LABOS — arah utamamu saat ini.::Set 1 LABOS — your main direction right now.
lb_t::LABOS::LABOS
lb_sub::Apa ada sesuatu yang ingin kamu perjuangkan?::Is there something you want to fight for?
lb_name::Nama Last Boss::Last Boss name
lb_ph::Contoh: Selesai dengan diri sendiri, lepas kebiasaan buruk, atau mandiri finansial::e.g. Be at peace with myself, break bad habits, or financial independence
lb_why::Kenapa hal ini terasa penting buat kamu?::Why does this matter to you?
lb_scene::Kalau nanti terwujud, kira-kira hari-harimu terasa seperti apa?::When it comes true, what do your days look like?
lb_save::Simpan LABOS::Save LABOS
lb_swap::Ganti LABOS (Arsipkan)::Replace LABOS (Archive)
lb_done::LABOS Tercapai::LABOS Achieved
lb_cq1::LABOS ini diarsipkan sebagai "Diganti" (tidak dihapus) dan slot LABOS dikosongkan untuk tujuan baru. Lanjutkan?::This LABOS will be archived as "Replaced" (not deleted) and the slot cleared for a new goal. Continue?
lb_cq2::Tandai LABOS ini sebagai tercapai dan simpan ke arsip?::Mark this LABOS as achieved and save it to the archive?
lb_yes::Ya, lanjutkan::Yes, continue
lb_saved::LABOS tersimpan.::LABOS saved.
lb_need::Isi nama Last Boss dulu.::Enter your Last Boss name first.
lb_cele::LABOS tercapai!::LABOS achieved!
lb_celem::Akhirnya selesai juga. Rasanya bagaimana, mirip dengan yang dulu kamu bayangkan?::It's finally done. How does it feel—close to what you pictured back then?
lb_go::Terima kasih::Thank you
lb_link::Langkah menuju LABOS::A step toward LABOS
lb_cur::LABOS saat ini::Current LABOS
lb_since::Sejak {0}::Since {0}
lb_open::Buka Sanctuary::Open Sanctuary
lb_arc0::Satu LABOS menandai satu Chapter. LABOS yang selesai atau diganti disimpan di sini lengkap dengan refleksinya, bukan dihapus.::One LABOS marks one Chapter. Completed or replaced LABOS entries are kept here with their reflections, not deleted.
lb_st_c::Tercapai::Achieved
lb_st_a::Diganti::Replaced
rt_q_labos::Ada satu hal yang ingin kamu wujudkan?::Is there one thing you want to bring to life?
rt_q_relik::Dari semua yang ada sekarang, ada hal yang tidak ingin kamu tinggalkan begitu saja?::Of everything in your life right now, is there something you don't want to leave behind?
lb_info::LABOS adalah arah utamamu saat ini. Hubungkan Quest yang mendukung arah tersebut.::LABOS is your main direction right now. Link Quests that support it.
rt_relik_info::Maksimal tiga hal yang tetap kamu jaga, bahkan saat sedang sibuk mengejar target lain.::Up to three things you keep protecting, even while chasing other targets.
gate_yes::Sudah::Yes, I have
gate_no::Belum::Not yet
lb_gate_skip::Belum ada tujuan yang ingin ditulis? Lewati dulu. Kamu bisa mengisinya kapan saja.::Nothing to write yet? Skip for now. You can add it anytime.
rl_gate_skip::Belum ada yang ingin dimasukkan? Lewati dulu. Kamu bisa mengisi Relic kapan saja.::Nothing to add yet? Skip for now. You can fill in your Relic anytime.
rt_set_labos::Tetapkan LABOS::Set LABOS
rt_relik_t::Relic::Relic
rt_relik_slot::Slot Relic {0} (kosong)::Relic Slot {0} (empty)
rt_add_relik::Isi Relic::Add Relic
rl_new::Relic baru::New Relic
rl_edit::Ubah Relic::Edit Relic
rl_name::Nama Relic::Relic name
rl_ph::Istirahat, keluarga, kesehatan, atau waktu untuk hobi::Rest, family, health, or time for hobbies
rl_alasan::Alasan terdalam: mengapa hal ini begitu berharga bagimu?::Deepest reason: why does this matter so much to you?
rl_need::Isi nama Relic dulu.::Enter the Relic name first.
rl_max::Maksimal 3 Relic aktif.::Maximum 3 active Relics.
rl_saved::Relic tersimpan.::Relic saved.
rl_delq::Hapus Relic ini? Tautan quest ke Relic ini akan dilepas.::Delete this Relic? Quest links to this Relic will be cleared.
rl_deleted::Relic dihapus.::Relic deleted.
ex_show::Lihat contoh lengkap::See full examples
ex_hide::Tutup contoh::Hide examples
lb_ex1_t::Selesai dengan diri sendiri::Be at peace with myself
lb_ex1_w::Lelah rasanya jika setiap hari masih terbawa pikiran tentang hal-hal yang sudah lewat atau sibuk mengukur diri dengan standar orang lain. Aku hanya ingin bisa menerima diriku apa adanya.::It's exhausting to carry the past every day or keep measuring myself by other people's standards. I just want to accept myself as I am.
lb_ex1_s::Bisa duduk sendirian tanpa merasa gelisah, tidak mudah terpancing emosi, dan tidur malam dengan kepala yang ringan.::Able to sit alone without feeling restless, not easily triggered, and fall asleep with a clear head.
lb_ex2_t::Lepas dari kebiasaan buruk::Break free from bad habits
lb_ex2_w::Sudah terlalu banyak waktu dan tenaga yang terbuang karena kebiasaan menunda dan begadang. Setiap bangun kesiangan, rasanya selalu menyesal sendiri.::Too much time and energy have been wasted on procrastinating and staying up late. Every time I wake up late, I end up regretting it.
lb_ex2_s::Bangun pagi dengan tubuh segar, pekerjaan selesai tepat waktu tanpa sistem kebut semalam, dan aku bisa mengendalikan waktuku sendiri.::Wake up feeling refreshed, finish work on time without last-minute cramming, and stay in control of my own time.
lb_ex3_t::Mandiri finansial::Financial independence
lb_ex3_w::Tidak mau terus-terusan panik setiap ada kebutuhan mendadak, dan ingin mulai membantu orang tua tanpa harus berpikir dua kali.::I don't want to panic every time an urgent expense comes up, and I want to start helping my parents without thinking twice.
lb_ex3_s::Punya pegangan dana darurat yang cukup, pengeluaran bulanan aman terkendali, dan tidak bergantung pada siapa pun.::Have a solid emergency fund, keep monthly spending under control, and not depend on anyone.
rl_ex1_t::Kesehatan jiwa dan raga::Mental and physical health
rl_ex1_w::Percuma mengejar banyak hal jika akhirnya tubuh tumbang atau pikiran stres terus-menerus. Kalau aku sakit, semua rencana juga ikut berhenti.::There's no point chasing big goals if my body breaks down or my mind stays constantly burned out. If I get sick, every plan stops too.
rl_ex2_t::Keluarga::Family
rl_ex2_w::Sebenarnya aku bekerja keras juga untuk mereka. Jangan sampai karena terlalu sibuk mengejar target, aku tidak pernah punya waktu untuk berbincang atau menemani mereka di rumah.::I'm working hard for them anyway. I don't want chasing targets to steal my time to talk or simply be present with them at home.
rl_ex3_t::Iman::Faith
rl_ex3_w::Sesibuk atau seberat apa pun keadaannya, aku tetap punya pegangan yang lurus—tidak asal mengambil jalan pintas dan hati tetap tenang.::No matter how busy or tough things get, I want to keep a steady compass—never taking shady shortcuts and keeping my heart grounded.
tt_lbl::Terhubung ke (opsional, tidak memengaruhi Coin)::Linked to (optional, does not affect Coin)
tt_hint::Tautkan ke LABOS jika Quest ini mendukung arah utamamu saat ini, atau ke Relic jika menjaga hal yang berharga. Pilih Tanpa tautan jika tidak terkait keduanya.::Link to LABOS if this Quest supports your main direction, or to a Relic if it protects what matters. Leave Unlinked if neither applies.
tt_mandiri::Tanpa tautan::Unlinked
tt_labos::LABOS::LABOS
tt_relik::Relic::Relic
hdr_relik::RELIC::RELIC
ch_sum::{0} Boss selesai · {1} Mini Boss selesai · {2} Relic::{0} Bosses completed · {1} Mini Bosses completed · {2} Relics
hz_daily::Daily Quest::Daily Quest
hz_yest_btn::Kemarin::Yesterday
hz_today_btn::Hari ini::Today
hz_yest_note::Mode kemarin ({0}): centang langkah yang sempat terlewat. Coin tetap masuk (maks. 5 prioritas); bonus streak aktif jika kemarin ada Monster tuntas.::Yesterday mode ({0}): check off steps you missed logging. Coin still counts (max 5 priorities); streak bonus applies if a Monster finished yesterday.
hz_noit::Daily Quest ini masih kosong. Tambah langkah pertamanya?::This Daily Quest is still empty. Add the first step?
hz_nod::Belum ada Daily Quest. Buat satu untuk rutinitasmu?::No Daily Quest yet. Create one for your routine?
hz_newd::Buat Daily Quest::Create Daily Quest
hz_open::Buka di Quest::Open in Quest
hz_boss::Focus Boss Utama::Main Boss Focus
hz_next::Langkah terdekat::Next steps
hz_nost::Semua langkah di sini sudah beres.::Every step here is done.
hz_nost0::Boss ini belum punya langkah.::This Boss has no steps yet.
hz_nob::Belum ada Boss yang sedang berjalan.::No Boss in progress yet.
hz_newb::Buat Boss::Create Boss
hz_newm::+ Monster::+ Monster
hz_monster::Solo Monster::Solo Monster
hz_nomon::Belum ada Solo Monster aktif.::No active Solo Monster yet.
atur::Atur::Arrange
atur_done::Selesai::Done
q_dly::Prioritas ★ (maks. 5) bernilai 20 Coin; lainnya 1 Coin.::Priority ★ (max 5) gives 20 Coin; others give 1 Coin.
q_lock::Menit dan kesulitan terkunci karena Boss/Mini Boss ini sudah berjalan.::Minutes and difficulty are locked because this Boss/Mini Boss has started.
d_min::mnt::min
df_easy::Mudah ×1::Easy ×1
df_medium::Sedang ×1,5::Medium ×1.5
df_hard::Sulit ×2::Hard ×2
dq_val::Daily Coin::Daily Coin
star_on::Prioritas hari ini (ketuk untuk lepas)::Today's priority (tap to remove)
star_off::Jadikan prioritas::Make priority
star_max::Maksimal 5 Daily prioritas.::At most 5 priority Dailies.
st_wait::Bonus streak aktif setelah 1 Monster tuntas hari ini.::Streak bonus unlocks after 1 completed Monster today.
st_now::Streak aktif: +{0}% untuk Daily prioritas.::Streak active: +{0}% on priority Dailies.
st_bonus::Bonus streak: ::Streak bonus: 
cl_bonus::Bonus Mini Boss: ::Mini Boss bonus: 
cl_div::Bonus Boss: ::Boss bonus: 
cl_esc::Coin menunggu masuk::Pending Coin credited
esc_done_amt::Coin menunggu cair: +{0} Coin::Pending Coin released: +{0} Coin
r_bonus::Tulis satu kalimat singkat tentang prosesnya untuk mencairkan bonus +{0} Coin.::Write one short sentence about the process to release your +{0} Coin bonus.
r_need::Tulis satu kalimat singkat dulu untuk mencairkan bonusnya.::Write one short sentence first to release the bonus.
r_claim::Cairkan bonus +{0} Coin (tulis refleksi)::Release +{0} Coin bonus (write reflection)
r_paid::Bonus +{0} Coin masuk.::Bonus +{0} Coin credited.
r_div::Bonus Boss +{0} Coin masuk.::Boss bonus +{0} Coin credited.
gm_kurs::Kurs (Coin per menit istirahat, 2–5)::Rate (Coin per minute of rest, 2–5)
gm_min::Durasi hadiah (menit, maks 480)::Reward duration (minutes, max 480)
gm_cur::Kurs aktif {0}:1::Active rate {0}:1
gm_pend::Perubahan terjadwal, berlaku {0}.::Scheduled change, effective {0}.
gm_minerr::Durasi hadiah harus bilangan bulat 1–480 menit.::Reward duration must be a whole number from 1 to 480 minutes.
s_min::{0} menit::{0} min
s_infl::Saldo Coin-mu cukup lama tinggi, sehingga harga naik sementara +{0}% ({1} hari). Tukarkan untuk waktu jeda agar harga kembali normal.::Your Coin balance has stayed high, so prices are temporarily +{0}% ({1} days). Redeem it for breaks to bring prices back down.
show_more::Tampilkan lebih banyak ({0} lagi)::Show more ({0} left)
sy_cut::(Catatan yang lebih lama, {0} buah, dipotong agar teks tidak melebihi batas input aplikasi AI.)::(Older notes, {0} in total, were left out so the text stays within AI app input limits.)
sy_labos::LABOS AKTIF::ACTIVE LABOS
sy_relik::RELIC AKTIF::ACTIVE RELICS
sy_mon::Monster selesai bulan ini: {0}::Monsters completed this month: {0}
sy_qcut::(Quest yang lebih lama, {0} buah, dipotong agar teks tidak melebihi batas input aplikasi AI.)::(Older quests, {0} in total, were left out so the text stays within AI app input limits.)
sy_mon_h::MONSTER DIKALAHKAN::MONSTERS DEFEATED
sy_mon_none::Belum ada monster selesai bulan ini.::No monsters completed this month.
sy_mon_unnamed::(Nama monster tidak tercatat × {0})::(Monster name not recorded × {0})
sy_rewards::HADIAH DITEBUS::REWARDS REDEEMED
sy_rewards1::Hadiah ditebus: {0}::Rewards redeemed: {0}
st_dl_md::Unduh .md::Download .md
st_share::Bagikan / Kirim::Share / Send
st_dl_ok::File Markdown berhasil diunduh.::Markdown file downloaded.
st_share_fb::Berbagi langsung tidak didukung di perangkat ini. Teks sudah disalin — tekan Unduh .md lalu kirim manual jika perlu.::Direct sharing is not supported on this device. Text copied — click Download .md to send manually if needed.
st_share_fail::Berbagi tidak didukung. Tekan Unduh .md lalu kirim file secara manual.::Sharing is not supported. Click Download .md and send the file manually.
bk_dot::Perlu cadangan data::Backup needed
chk_paid::Coin untuk langkah ini sudah masuk dan tidak dihitung ulang.::Coin for this step was already credited and won't be counted again.
cl_unchk::Batal centang: ::Unchecked: 
cl_unchk_st::Batal bonus streak: ::Streak bonus reverted: 
fs_back::← Kembali::← Back
fs_bos_new::Boss Baru::New Boss
fs_bos_edit::Ubah Boss::Edit Boss
fs_mini_new::Mini Boss Baru::New Mini Boss
fs_mini_edit::Ubah Mini Boss::Edit Mini Boss
fs_daily_new::Daily Quest Baru::New Daily Quest
fs_daily_edit::Ubah Daily Quest::Edit Daily Quest
fs_steps::Langkah awal::Initial steps
fs_stepsp::Satu per baris (opsional). Contoh: Olahraga 15 menit, rapikan meja, atau baca buku::One per line (optional). e.g. 15-min workout, tidy desk, or read a book
fs_stepsn::Tiap langkah dimulai dari 15 menit, mudah. Ubah menit dan kesulitannya lewat tombol Atur di kartu.::Each step starts at 15 minutes, easy. Change minutes and difficulty with the Arrange button on the card.
fs_stepsd::Tiap langkah bernilai 1 Coin, atau 20 Coin jika ditandai prioritas ★ (maks. 5).::Each step gives 1 Coin, or 20 Coin if starred as priority ★ (max 5).
q_add_mini::+ Mini Boss::+ Mini Boss
q_add_elite::+ Elite::+ Elite
q_add_mon::+ Monster::+ Monster
q_ph_bos::Tambah Mini Boss cepat::Quick-add Mini Boss
q_ph_mini::Tambah Elite cepat::Quick-add Elite
q_ph_elite::Tambah Monster cepat::Quick-add Monster
f_parent_mini::Bagian dari Boss (opsional)::Part of a Boss (optional)
f_parent_elite::Bagian dari Mini Boss (opsional)::Part of a Mini Boss (optional)
f_parent_monster::Bagian dari Quest utama (Boss / Mini Boss / Elite, opsional)::Part of a parent Quest (Boss / Mini Boss / Elite, optional)
fs_steps_bos::Mini Boss awal::Initial Mini Bosses
fs_stepsp_bos::Satu per baris (opsional). Contoh: Riset awal, susun rencana, atau uji coba::One per line (optional). e.g. Initial research, draft plan, or prototype
fs_stepsn_bos::Boss cocok untuk proyek jangka panjang (minimal 1 bulan, tanpa batas maksimal). Tiap baris di atas akan dibuat sebagai Mini Boss di dalamnya.::Bosses fit long-term projects (at least 1 month, with no upper limit). Each line above will be created as a Mini Boss inside it.
fs_steps_mini::Elite awal::Initial Elites
fs_stepsp_mini::Satu per baris (opsional). Contoh: Siapkan bahan, buat draf, atau rapikan detail::One per line (optional). e.g. Gather materials, make a draft, or refine details
fs_stepsn_mini::Mini Boss cocok untuk tahap utama dalam 1–3 minggu. Tiap baris akan dibuat sebagai Elite di dalamnya.::Mini Bosses fit key milestones within 1–3 weeks. Each line becomes an Elite inside it.
fs_steps_elite::Monster awal::Initial Monsters
fs_stepsp_elite::Satu per baris (opsional). Contoh: Kerjakan 15 menit, rapikan catatan, atau latihan singkat::One per line (optional). e.g. Work for 15 mins, organize notes, or short practice
fs_stepsn_elite::Elite cocok untuk target Focus 1–3 hari. Tiap baris dimulai sebagai Monster di dalamnya.::Elites fit 1–3 day Focus targets. Each line starts as a Monster inside it.
hn_note::Journal::Journal
app_update_msg::Muat ulang untuk memperbarui::Reload to update
app_update_btn::Muat ulang::Reload
upd_title::Tersedia versi baru ({0})::New version available ({0})
upd_btn_dl::Unduh Update::Download Update
upd_btn_reload::Muat Ulang::Reload
upd_btn_later::Nanti::Later
bns_min_dur::Durasi di bawah ambang minimal ({0}/{1} menit)::Duration below minimum threshold ({0}/{1} min)
bns_wait_days::masa kerja {0} dari {1} hari::work span {0} of {1} days
bns_wait_prereq::prasyarat belum tuntas::prerequisites not completed
bns_wait_refl::refleksi belum ditulis::reflection not written yet
bns_wait_msg::Bonus menunggu: {0}::Bonus waiting: {0}
s_infl_v2::Harga sementara +{0}%::Temporary +{0}%
s_eval_next::Dicek ulang dalam {0} hari aktif.::Re-checked in {0} active days.
s_info_tgl::Kenapa harga naik?::Why are prices up?
s_kurs_advice::Saldo Coin-mu cukup lama tinggi dibanding pemakaianmu. Mau naikkan kurs dari {0}:1 ke {1}:1 supaya lebih seimbang?::Your Coin balance has stayed high compared to your spending. Raise the rate from {0}:1 to {1}:1 for better balance?
s_kurs_accept::Naikkan ke {0}:1::Raise to {0}:1
s_kurs_dismiss::Nanti saja::Not now
s_kurs_updated::Kurs diperbarui ke {0}:1.::Rate updated to {0}:1.
gm_kurs2_warn::Kurs {0}:1 = {0} menit Focus untuk 1 menit istirahat.::Rate {0}:1 = {0} Focus minutes for 1 minute of rest.
m_start::Mulai::Start
m_resume::Lanjutkan::Resume
m_running::Sedang berjalan::Running
m_paused_rem::Sisa {0}::Left {0}
m_pick_title::Mulai Focus::Start Focus
m_pick_min::Durasi Focus::Focus duration
m_pick_custom::Atau masukkan durasi kustom (menit)::Or enter a custom duration (minutes)
m_pick_dif::Tingkat kesulitan::Difficulty
m_pick_go::Mulai Focus::Start Focus
m_pick_free_start::Langsung Mulai::Start Without a Timer
f_monster_later::Durasi (hitung mundur hingga 240 menit atau stopwatch bebas) dan tingkat kesulitan dipilih saat sesi Focus dimulai.::Duration (countdown up to 240 min or open-ended stopwatch) and difficulty are chosen when starting Focus.
pomo_pause::Jeda::Pause
pomo_resume::Lanjut::Resume
pomo_later::Lanjut Nanti::Continue Later
pomo_paused_lbl::Dijeda::Paused
pomo_countup::Stopwatch::Stopwatch
pomo_finish_now::Langsung Selesai::Finish Now
pomo_finish_short::Durasi Focus belum mencapai 1 menit, jadi belum ada Coin yang masuk. Tetap selesaikan Monster ini?::Active Focus time is under 1 minute, so no Coin will be earned yet. Finish this Monster anyway?
m_paused_elapsed::Waktu aktif {0}::Active time {0}
pomo_done::Sesi Focus selesai — +{0} Coin masuk.::Focus session done — +{0} Coin earned.
pomo_done_min::{1} menit Focus selesai — +{0} Coin masuk.::{1} min of Focus done — +{0} Coin earned.
pomo_done_title::Satu Monster tumbang.::Monster cleared.
pomo_ok::Selesai::Done
nav_add_child::+ Tambah::+ Add
nav_children::Daftar isi::Contents
home_add_m::Tambah Solo Monster::Add Solo Monster
df_s_easy::Mudah::Easy
df_s_medium::Sedang::Medium
df_s_hard::Sulit::Hard
acc_head::Akun & Sinkronisasi Cloud::Account & Cloud Sync
acc_guest::Mode Tamu::Guest Mode
acc_connected::Terhubung sebagai {0}::Connected as {0}
acc_google::Masuk dengan Google::Sign in with Google
acc_relogin_google::Login Ulang dengan Google::Sign In Again with Google
acc_sync::Sinkronkan Sekarang::Sync Now
acc_logout::Keluar::Log Out
acc_logout_confirm::Kamu akan kembali ke Mode Tamu di perangkat ini. Data akunmu tetap tersimpan aman di cloud. Lanjutkan?::You'll return to Guest Mode on this device. Your account data stays safely stored in the cloud. Continue?
acc_logout_done::Kamu sudah keluar. Perangkat ini kembali ke Mode Tamu yang kosong.::You're signed out. This device is back to a fresh Guest Mode.
acc_login_error::Masuk ke akun belum berhasil. Datamu di perangkat ini tetap aman—coba lagi sebentar lagi.::Sign-in didn't go through. Your data on this device is safe—please try again shortly.
acc_sync_failed::Sinkronisasi belum berhasil. Datamu di perangkat ini aman, coba lagi nanti.::Sync didn't go through. Your data on this device is safe—try again later.
acc_sync_failed_detail::Sinkronisasi belum berhasil. Datamu di perangkat ini aman. (Info teknis: {0})::Sync didn't go through. Your data on this device is safe. (Technical info: {0})
acc_sync_error_label::Detail sinkronisasi terakhir: {0}::Last sync error: {0}
acc_sync_relogin::Sesi login sudah berakhir. Datamu di perangkat ini aman—silakan masuk ulang agar sinkronisasi berjalan lagi.::Your login session has expired. Your data on this device is safe—sign in again to resume syncing.
acc_sync_network::Belum bisa terhubung ke internet. Datamu tetap aman di perangkat ini.::Couldn't reach the internet right now. Your data stays safe on this device.
acc_sync_http::HTTP {0} {1}::HTTP {0} {1}
acc_sync_code::Kode: {0}::Code: {0}
acc_sync_unknown::Server tidak memberikan detail tambahan.::The server provided no additional details.
acc_sync_done::Sinkronisasi selesai.::Sync complete.
acc_sync_guest::Sinkronisasi memerlukan akun yang terhubung.::Sync requires a connected account.
acc_oauth_unavailable::Login Google belum tersedia saat ini. Kamu tetap bisa menggunakan aplikasi secara offline dan datamu aman.::Google sign-in isn't available right now. You can keep using the app offline and your data stays safe.
acc_conflict_title::Pilih data akun::Choose account data
acc_conflict_message::Akun ini sudah memiliki data di cloud. Kamu bisa menggabungkan data perangkat ini (saldo Coin tidak digandakan) atau langsung memakai data dari cloud.::This account already has cloud data. You can merge this device's data (Coin won't be duplicated) or load your cloud data directly.
acc_merge::Gabungkan data tamu::Merge guest data
acc_replace::Gunakan data akun::Use account data
acc_premium_title::Google Calendar Sync 2 Arah — Sekali bayar, selamanya (~Rp50 rb / $3 USD)::2-Way Google Calendar Sync — Pay once, yours forever ($3.00 USD)
acc_premium_active::Google Calendar Sync Aktif::Google Calendar Sync Active
acc_buy_premium::Buka Google Calendar Sync (\${0} USD)::Unlock Google Calendar Sync (\${0} USD)
acc_check_premium::Periksa Status Pembayaran::Check Payment Status
acc_checkout_preparing::Halaman pembayaran global sedang disiapkan. Silakan coba lagi nanti.::Global checkout page is being prepared. Please try again later.
acc_checkout_verifying::Memverifikasi pembayaran...::Verifying payment...
acc_premium_unlocked::Google Calendar Sync aktif! Semua fitur inti lainnya tetap gratis.::Google Calendar Sync is active! All other core features remain free.
acc_premium_pending::Pembayaran belum terdeteksi. Coba periksa lagi setelah pembayaran selesai.::Payment not detected yet. Check again after completing payment.
acc_premium_login_req::Masuk dengan Google terlebih dahulu untuk membuka Google Calendar Sync (fitur inti lainnya tetap gratis).::Sign in with Google first to unlock Google Calendar Sync (all other core features remain free).
acc_base_price::Harga dasar: \${0} USD::Base price: \${0} USD
acc_ws_record::Rekor mingguan (WS): {0}::Best weekly record (WS): {0}
acc_discount::Diskon aktif: {0}%::Active discount: {0}%
acc_price::Harga sekali bayar: \${0} USD::One-time price: \${0} USD
acc_calendar::Sinkronisasi & Pengingat Otomatis Google Calendar::Google Calendar Sync & Automatic Reminders
acc_calendar_locked::Fitur sinkronisasi Google Calendar terkunci. Buka akses sekali bayar di kartu di atas untuk menghubungkan Google Calendar.::Google Calendar sync is locked. Unlock one-time access in the card above to connect Google Calendar.
acc_calendar_ready::Siap dihubungkan ke Google Calendar.::Ready to connect to Google Calendar.
acc_calendar_connect::Hubungkan Google Calendar::Connect Google Calendar
acc_calendar_disconnect::Putuskan Google Calendar::Disconnect Google Calendar
acc_calendar_reconnect::Akses Google Calendar telah kedaluwarsa. Tekan Hubungkan Google Calendar untuk menghubungkan ulang.::Google Calendar access expired. Press Connect Google Calendar to reconnect.
acc_calendar_reconnect_btn::Hubungkan ulang::Reconnect
acc_calendar_connected::Google Calendar terhubung.::Google Calendar connected.
acc_calendar_connected_email::Terhubung ke Google Calendar ({0}).::Connected to Google Calendar ({0}).
acc_calendar_connected_toast::Google Calendar berhasil dihubungkan.::Google Calendar connected successfully.
acc_calendar_cancelled::Koneksi Google Calendar dibatalkan.::Google Calendar connection was cancelled.
acc_calendar_connect_failed::Gagal menghubungkan Google Calendar.::Failed to connect Google Calendar.
acc_calendar_disconnected_toast::Koneksi Google Calendar diputus.::Google Calendar disconnected.
acc_push_title::Pengingat Lokal Perangkat::Local Device Reminders
acc_push_enable::Izinkan Notifikasi::Allow Notifications
acc_push_test::Tes Notifikasi::Test Notification
acc_push_enabled::Notifikasi lokal aktif di perangkat ini.::Local notifications are enabled on this device.
acc_push_missing_vapid::Pengingat latar belakang belum aktif di server saat ini. Pengingat saat aplikasi terbuka tetap berjalan.::Background reminders aren't active on the server yet. In-app reminders still work normally.
acc_push_unsupported::Notifikasi belum aktif atau tidak didukung di perangkat/browser ini.::Notifications aren't active or aren't supported on this device/browser.
acc_push_failed::Notifikasi belum bisa diaktifkan. Coba cek izin notifikasi di perangkatmu.::Couldn't enable notifications. Check your device's notification permissions.
acc_push_test_body::Halo dari BTLB. Pengingat lokalmu sudah siap di perangkat ini.::Hello from BTLB. Your local reminders are ready on this device.
acc_push_test_ok::Notifikasi uji coba dikirim.::Test notification sent.
acc_last_sync::Sinkron terakhir: {0}::Last sync: {0}
qt_list::Daftar::List
qt_cal::Kalender::Calendar
cal_today::Hari Ini::Today
cal_prev::Bulan sebelumnya::Previous month
cal_next::Bulan berikutnya::Next month
cal_wd::Min,Sen,Sel,Rab,Kam,Jum,Sab::Sun,Mon,Tue,Wed,Thu,Fri,Sat
cal_agenda::Agenda {0}::Agenda for {0}
cal_empty::Belum ada Event, jadwal Monster, atau tenggat pada tanggal ini.::No Events, Monster sessions, or deadlines on this date.
cal_add_ev::+ Tambah Event::+ Add Event
cal_add_mon::+ Jadwalkan Monster::+ Schedule Monster
cal_ev_badge::Event::Event
cal_dl_badge::Tenggat::Deadline
cal_mon_badge::Sesi::Session
cal_overdue::Lewat Tenggat::Overdue
cal_shift_today::Geser ke Hari Ini::Move to Today
cal_shift_tmrw::Geser ke Besok::Move to Tomorrow
cal_shifted::Jadwal digeser ke {0}.::Schedule moved to {0}.
cal_go_shop::Buka Shop::Open Shop
cal_go_prem::Buka Google Calendar Sync::Unlock Google Calendar Sync
ev_new::Event Baru::New Event
ev_edit::Ubah Event::Edit Event
ev_title::Judul Event::Event title
ev_date::Tanggal mulai::Start date
ev_end::Tanggal selesai (opsional)::End date (optional)
ev_allday::Event Seharian::All-day Event
ev_stime::Jam mulai::Start time
ev_etime::Jam selesai (opsional)::End time (optional)
ev_rem::Pengingat::Reminder
ev_note::Catatan::Note
ev_need::Isi judul dan tanggal mulai Event.::Enter an Event title and start date.
ev_end_before_start::Tanggal selesai tidak boleh lebih awal dari tanggal mulai.::End date cannot be earlier than start date.
ev_etime_before_start::Jam selesai harus setelah jam mulai.::End time must be after start time.
ev_saved::Event disimpan.::Event saved.
ev_delq::Hapus Event ini?::Delete this Event?
ev_deleted::Event dihapus.::Event deleted.
rec_edit_title::Ubah Jadwal Berulang::Edit Recurring Schedule
rec_edit_msg::Terapkan perubahan ini untuk tanggal ini saja atau semua jadwal beruntun?::Apply these changes to this date only or all recurring schedules?
rec_del_title::Hapus Jadwal Berulang::Delete Recurring Schedule
rec_del_msg::Hapus hanya tanggal ini atau semua jadwal beruntun?::Delete only this date or all recurring schedules?
rec_only_this::Hanya tanggal ini::Only this date
rec_all_series::Semua jadwal beruntun::All recurring schedules
rem_none::Tidak ada::None
rem_0::Saat waktu mulai::At start time
rem_10::10 menit sebelumnya::10 minutes before
rem_30::30 menit sebelumnya::30 minutes before
rem_60::1 jam sebelumnya::1 hour before
qs_sec::Jadwal, Tenggat & Pengulangan::Schedule, Deadline & Recurrence
qs_dl::Tenggat waktu (opsional)::Deadline (optional)
qs_sdate::Tanggal sesi::Session date
qs_stime::Jam sesi::Session time
qs_rec::Pengulangan::Recurrence
qs_rec_none::Sekali::Once
qs_rec_weekly::Tiap Minggu::Weekly
qs_rec_monthly::Tiap Bulan::Monthly
qs_rec_days::Pilih hari::Select days
qs_rec_dom::Tanggal tiap bulan (1–31)::Day of month (1–31)
qs_rec_until::Berakhir pada (opsional)::Ends on (optional)
qs_rec_stop::Hentikan Pengulangan::Stop Recurrence
qs_rec_stopped::Pengulangan dihentikan; riwayat selesai tetap tersimpan.::Recurrence stopped; completed history is kept.
hz_agenda::Agenda & Tenggat Terdekat::Upcoming Agenda & Deadlines
hz_agenda_empty::Tidak ada agenda atau tenggat untuk beberapa hari ke depan.::No agenda or deadlines coming up.
lb_edit_btn::Edit LABOS::Edit LABOS
ch_reason_lbl::Alasan Diganti::Reason for Replacement
ch_reason_ph::Tulis alasan mengapa LABOS ini diganti...::Write why this LABOS was replaced...
ch_story_btn::Cerita::Story
ch_dlg_story::Cerita Chapter::Chapter Story
ch_sy_title::Cerita Chapter: {0}::Chapter Story: {0}
ch_sy_prompt_head::Berikut adalah rangkuman perjalanan satu Chapter (LABOS) untuk dituliskan menjadi refleksi naratif AI:::Here is a summary of one Chapter (LABOS) journey to turn into a narrative reflection with AI:
ch_sy_period::Rentang Waktu::Time Range
ch_sy_refl_label::Refleksi Penutup / Alasan Diganti::Closing Reflection / Reason for Replacement
ch_sy_relik_hist::Riwayat Relic::Relic History
ch_sy_status_start::Mulai Chapter::Started Chapter
ch_sy_status_comp::Chapter tercapai::Chapter achieved
ch_sy_status_arch::Chapter diganti::Chapter replaced
ch_sy_relik_add::Tambah::Added
ch_sy_relik_edit::Ubah::Edited
ch_sy_relik_del::Hapus::Deleted
ch_ep_bos::Boss::Bosses
ch_ep_mini::Mini Boss::Mini Bosses
ch_ep_relik::Relic::Relics
ch_refl_lbl::Refleksi Penutup::Closing Reflection
ch_ed_title::Ubah Chapter Archive::Edit Chapter Archive
ch_ed_name::Judul Chapter::Chapter Title
ch_ed_why::Deskripsi / Alasan::Description / Why
ch_ed_scene::Target / Gambaran Masa Depan::Target / Future Scene
ch_ed_refl::Refleksi penutup (opsional)::Closing reflection (optional)
ch_ed_refl_ph::Tulis refleksi singkat tentang Chapter ini...::Write a brief reflection about this Chapter...
ch_title_req::Judul Chapter wajib diisi.::Chapter title is required.
ch_saved::Chapter Archive diperbarui.::Chapter Archive updated.
ch_del_q::Hapus Chapter "{0}" dari Chapter Archive? Quest dan Relic tidak ikut terhapus.::Delete "{0}" from Chapter Archive? Quests and Relics will not be deleted.
ch_deleted::Chapter dihapus dari Chapter Archive.::Chapter removed from Chapter Archive.
lb_swap_note::LABOS saat ini disimpan ke arsip sebagai "Diganti", bukan dihapus.::Your current LABOS will be archived as "Replaced", not deleted.
hz_agenda_open::Buka Kalender::Open Calendar
rem_fire::{0} ({1}) — sudah waktunya.::{0} ({1}) — it's time.
rem_denied::Izin notifikasi ditolak. Aktifkan notifikasi di pengaturan perangkat agar pengingat muncul.::Notification permission denied. Enable notifications in device settings so reminders appear.
s_tab_a::Manage Shop::Manage Shop
tut_prev::Kembali::Back
tut_next::Lanjut::Next
tut_skip::Lewati::Skip
tut_shop_cta::Buka Manage Shop::Open Manage Shop
shop_manage_link::Cara atur Shop?::How to edit Shop?
cal_rec_hint::Pilih sekali, mingguan, atau bulanan. Event berulang bisa diubah/dihapus per tanggal atau semuanya.::Pick once, weekly, or monthly. Recurring items can be edited or deleted per date or as a series.
home_1_t::Beresin Harimu Pelan-Pelan::Take Your Day Step by Step
home_1_b::Tugas jadi ringan, progres kelihatan, istirahat jadi hadiah. Ubah aktivitas harian menjadi Quest untuk mengumpulkan Coin, lalu tukarkan dengan waktu jeda di Shop.::Tasks feel lighter, progress stays visible, rest becomes a reward. Turn daily tasks into Quests to earn Coin, then trade it for break time in the Shop.
home_2_t::Mulai dari 3 Hal Sederhana::Start With 3 Simple Things
home_2_b::Rutinitas harian masuk ke Daily Quest, sesi Focus dikerjakan lewat Monster, dan Coin hasilnya ditukarkan dengan waktu jeda di Shop.::Daily routines live in Daily Quest, Focus sessions run through Monsters, and earned Coin trades for break time in the Shop.
home_3_t::Kenali Skala Quest dan Arahmu::Know Quest Scales and Direction
home_3_b::Boss adalah proyek besar (dibagi menjadi Mini Boss, Elite, dan Monster). LABOS menyimpan arah utamamu saat ini, dan Relic menjaga maksimal 3 hal berharga.::A Boss is a big project (split into Mini Boss, Elite, and Monster). LABOS holds your main direction right now, and Relic protects up to 3 things that matter.
home_4_t::Privat dan Berjalan Offline::Private and Offline-First
home_4_b::Dalam Mode Tamu, semua data tersimpan langsung di perangkatmu. Fitur inti bisa dipakai tanpa login, dan cadangan file .json dapat diekspor kapan saja.::In Guest Mode, all data stays directly on your device. Core features work without signing in, and a .json backup can be exported anytime.
home_5_t::Jelajahi Sesuai Kebutuhanmu::Explore at Your Own Pace
home_5_b::Tidak perlu memakai semua fitur sekaligus—mulai dari satu Solo Monster juga cukup. Panduan fitur utama muncul otomatis, dan ikon ? siap dibuka kapan saja.::No need to use every feature at once—starting with one Solo Monster works too. Key feature tips appear automatically, and the ? icon is ready anytime.
home_6_t::Masih Bingung Cara Mengaturnya?::Still Unsure How to Set Things Up?
home_6_b::Tidak masalah. Lihat aturan kapan pakai apa dan satu contoh proyek 2 bulan dari awal sampai akhir di menu Bantuan (bisa dibaca offline).::No worries. See when to use each tool and one full 2-month project example from start to finish in Help (available offline).
tut_home_guide_cta::Lihat Panduan Lengkap::View Full Guide
hierarchy_1_t::Boss dan Mini Boss::Boss and Mini Boss
hierarchy_1_b::Boss adalah proyek besar (umumnya satu bulan atau lebih). Mini Boss adalah tahap utamanya, biasanya 1–3 minggu.::A Boss is a big project (usually one month or more). A Mini Boss is a main stage inside it, usually 1–3 weeks.
hierarchy_2_t::Elite dan Monster::Elite and Monster
hierarchy_2_b::Elite adalah target 1–3 hari yang bisa dipecah menjadi Monster. Monster adalah satu sesi Focus bertimer sebagai sumber Coin utamamu.::An Elite is a 1–3 day target you can split into Monsters. A Monster is one timed Focus session and your main Coin source.
hierarchy_3_t::Daily Quest::Daily Quest
hierarchy_3_b::Daily Quest khusus rutinitas yang otomatis reset tiap hari. Proyek Boss mengikuti urutan Boss → Mini Boss → Elite → Monster; untuk tugas biasa sekali selesai tanpa proyek besar, langsung buat Solo Monster.::Daily Quests are routines that reset each day. Boss projects follow Boss → Mini Boss → Elite → Monster; for a one-off regular task without a big project, just create a Solo Monster.
quest_1_t::Semua Misimu di Sini::All Your Quests Here
quest_1_b::Tempat menyusun rutinitas harian dan proyek besar. Buka Boss, Mini Boss, atau Elite untuk melihat dan mengatur langkah di dalamnya.::Organize daily routines and big projects here. Open a Boss, Mini Boss, or Elite to view and manage tasks inside.
coin_1_t::Saldo Coin::Your Coin Balance
coin_1_b::Coin masuk tiap kamu menuntaskan sesi Focus Monster atau mencentang Daily Quest. Pakai Coin-nya untuk istirahat atau hiburan pilihanmu di Shop.::Coin rolls in whenever you finish a Monster Focus session or check off a Daily Quest. Spend it on breaks or downtime you enjoy in the Shop.
monster_1_t::Sesi Focus Monster::Monster Focus Sessions
monster_1_b::Monster adalah satu sesi Focus berdurasi bebas—bisa proyek besar, belajar, atau langkah sederhana seperti makan dan beberes. Coin dihitung dari menit aktif dikali tingkat kesulitan.::A Monster is one Focus session with no time limit—it can be deep work, studying, or simple steps like eating and tidying up. Coin equals active minutes times difficulty.
monster_2_t::Mundur atau Stopwatch?::Countdown or Stopwatch?
monster_2_b::Pilih Mulai Focus untuk hitung mundur, atau Langsung Mulai untuk stopwatch. Keduanya bisa dijeda kapan saja.::Pick Start Focus for a countdown, or Start Without a Timer for a stopwatch. Both can be paused anytime.
daily_1_t::Bintang Prioritas::Priority Stars
daily_1_b::Tandai maksimal 5 langkah terpenting dengan bintang (20 Coin tiap langkah). Langkah lainnya tetap mendapat 1 Coin. Mengubah target sesuai kondisimu juga wajar.::Star up to 5 top steps for 20 Coin each. Every other step still earns 1 Coin. Adjusting targets to match your condition is completely fine.
daily_2_t::Biar Streak Jalan::Keep Your Streak Going
daily_2_b::Selesaikan 1 Monster hari ini supaya bonus streak harianmu ikut cair.::Finish 1 Monster today so your daily streak bonus pays out.
link_1_t::Biar Langkahmu Punya Arah::Give Steps Direction
link_1_b::Tautkan Quest ke LABOS jika mendukung arah utamamu saat ini, atau ke Relic jika menjaga hal yang berharga. Perolehan Coin tetap sama.::Link a Quest to LABOS if it supports your main direction, or to a Relic if it protects what matters. Coin earned stays the same.
bonus_wait_1_t::Kenapa Bonus Belum Cair?::Why Is a Bonus Waiting?
bonus_wait_1_b::Bonus Mini Boss atau Boss menunggu sampai syaratnya lengkap: durasi minimal, masa kerja, prasyarat, atau refleksi. Detailnya tampil di label bonus.::A Mini Boss or Boss bonus waits until all requirements clear: minimum duration, work span, prerequisites, or reflection. The exact reason shows on the bonus label.
lock_edit_1_t::Kenapa Sebagian Terkunci?::Why Are Some Fields Locked?
lock_edit_1_b::Jenis Quest dipilih saat dibuat (atau mengikuti Quest utamanya). Durasi dan kesulitan Monster terkunci setelah sesi Focus dimulai agar Coin tetap adil. Judul dan catatan tetap dapat diubah.::Quest type is set when created (or follows its parent Quest). Monster duration and difficulty lock once Focus starts to keep Coin fair. Title and notes stay editable.
labos_1_t::LABOS: Arah Utamamu Saat Ini::LABOS: Your Main Direction
labos_1_b::LABOS menyimpan arah utamamu saat ini—bersifat abstrak dan tanpa batas waktu (berbeda dari Boss yang berisi proyek konkret). Menautkan Quest ke sini tidak wajib.::LABOS holds your main direction right now—abstract and with no deadline (separate from a Boss, which holds a concrete project). Linking Quests here is optional.
relik_1_t::Relic: Hal yang Tetap Dijaga::Relic: What You Keep Protecting
relik_1_b::Relic menyimpan hingga tiga hal penting yang tetap kamu jaga—abstrak, tanpa batas waktu, dan tidak harus diisi tiga. Menautkan Quest ke sini tidak wajib.::Relic holds up to three things that matter—abstract, with no deadline, and it does not have to be three. Linking Quests here is optional.
shop_1_t::Shop Buat Apa?::What's the Shop For?
shop_1_b::Tukar Coin hasil Focus dengan waktu istirahat atau hiburan di Shop. Harga dihitung otomatis dari durasi menit agar kerja dan jedamu tetap seimbang.::Trade your Focus Coin for breaks or downtime in the Shop. Prices calculate automatically from minutes to keep work and rest balanced.
shop_2_t::Cara Ganti Hadiah::How to Edit Rewards
shop_2_b::Mau menambah, mengubah, atau menghapus isi Shop? Buka tab Manage Shop di atas halaman ini, lalu isi nama dan durasinya.::Want to add, edit, or delete Shop items? Open the Manage Shop tab above, then enter a name and duration.
shop_3_t::Kenapa Harga Bisa Naik?::Why Do Prices Go Up?
shop_3_b::Kalau saldo Coin-mu lama jauh di atas rata-rata pemakaian, harga Shop naik sementara. Dipakai untuk jeda atau hiburan akan menurunkannya lagi.::If your Coin balance stays far above your average spending, Shop prices rise temporarily. Spending brings them right back down.
shop_manage_1_t::Atur Harga Sendiri::Set Your Own Rates
shop_manage_1_b::Atur kurs dan hadiah di sini. Harga dihitung otomatis dari durasi dan kurs (durasi 60 menit ke atas ditambah 25%).::Set your rate and rewards here. Prices follow minutes times rate (durations of 60 minutes or more add 25%).
shop_manage_2_t::Kenapa Dikunci 14 Hari?::Why a 14-Day Lock?
shop_manage_2_b::Setelah disimpan, kurs dan isi Shop terkunci 14 hari agar aturanmu tetap konsisten. Cek lagi sebelum menyimpan.::Once saved, your rate and Shop items lock for 14 days to keep your rules steady. Double-check before saving.
shop_infl_1_t::Kenapa Ada Harga Tambahan?::Why Is There a Markup?
shop_infl_1_b::Sistem membandingkan saldo Coin dengan rata-rata pemakaianmu. Jika saldo jauh lebih tinggi, harga naik sementara sampai Coin dipakai untuk waktu jeda.::The app compares your Coin balance against your average spending. If your balance stays much higher, prices rise temporarily until you spend Coin on breaks.
kurs_advice_1_t::Saran Kenaikan Kurs::Rate Increase Suggestion
kurs_advice_1_b::Saldo Coin-mu cukup tinggi dibanding pemakaianmu. Kamu bisa menaikkan kurs supaya nilai istirahatnya terasa lebih seimbang.::Your Coin balance is high compared to your spending. You can raise the rate so rest prices feel better balanced.
perjalanan_1_t::Journey::Your Journey
perjalanan_1_b::Semua jejakmu terkumpul otomatis di sini: progres Daily Quest, Boss tuntas, riwayat Coin, Chapter Archive, sampai Monthly Chronicle.::Everything logs automatically here: Daily Quest progress, cleared Bosses, Coin history, Chapter Archive, and Monthly Chronicle.
notes_1_t::Journal::Journal
notes_1_b::Ruang pribadi untuk ide, catatan harian, atau cerita apa pun. Label suasana hati bersifat opsional dan bebas penilaian.::A private space for ideas, daily notes, or any story. Mood tags are optional and judgment-free.
story_1_t::Monthly Chronicle::Monthly Chronicle
story_1_b::Perjalanan sebulanmu dirangkum otomatis jadi satu naskah siap salin. Tempel ke AI favoritmu untuk membacanya sebagai kisah perjalananmu sendiri.::Your month's journey compiles into one ready-to-copy prompt. Paste it into your favorite AI to read it as your own story.
profil_1_t::Profile::Your Profile
profil_1_b::Catat keahlian, kepribadian, hobi, dan hal yang sedang dipelajari. Data ini juga ikut membentuk Monthly Chronicle-mu.::Record skills, personality, hobbies, and what you're learning. This also shapes your Monthly Chronicle.
calendar_1_t::Apa Itu Event?::What's an Event?
calendar_1_b::Event adalah agenda biasa seperti rapat atau janji—tanpa timer dan tanpa Coin.::An Event is a regular schedule item like a meeting or appointment—no timer, no Coin.
calendar_2_t::Satu Kalender::One Calendar
calendar_2_b::Lihat semua Event, jadwal Monster, dan tenggat Quest dalam satu kalender bulanan agar tidak bentrok.::See Events, Monster sessions, and Quest deadlines together in one monthly calendar to avoid clashes.
calendar_3_t::Saling Ubah::Convert Both Ways
calendar_3_b::Event bisa diubah jadi Monster supaya menghasilkan Coin, dan Monster terjadwal juga bisa diubah balik jadi Event.::Events can convert into Coin-earning Monsters, and scheduled Monsters can convert back into Events.
ws_discount_1_t::Rekor Mingguan & Diskon::Weekly Streak & Discount
ws_discount_1_b::Rekor mingguan (WS) tercatat saat ada minimal 5 Daily Quest dalam sepekan (Senin–Minggu) yang tuntas semua. Sebagai apresiasi konsistensimu, tiap rekor memotong harga Google Calendar Sync 10% (maks. 50%).::A Weekly Streak (WS) records when a week (Mon–Sun) has at least 5 Daily Quests all completed. As a thank-you for your consistency, each record takes 10% off Google Calendar Sync (max 50%).
backup_1_t::Buat Apa Rajin Ekspor?::Why Export Backups?
backup_1_b::Mode Tamu menyimpan data di perangkat; akun Google ikut menyinkronkannya ke cloud. Ekspor file .json tetap disarankan sebagai cadangan mandiri.::Guest Mode saves on this device; Google accounts also sync to the cloud. Exporting a .json file stays smart as a standalone backup.
backup_2_t::Bedanya Timpa dan Gabungkan::Overwrite vs. Merge
backup_2_b::Timpa: ganti semua data sekarang dengan isi file. Gabungkan: data sekarang tetap aman, hanya menambah yang belum ada.::Overwrite: replace current data with the file. Merge: keep current data safe and add only what's missing.
qg_head::Panduan Singkat::Quick Guide
qg_g1::Dasar::Basics
qg_g2::Hadiah & Saldo::Rewards & Balance
qg_g3::Arsip & Lainnya::Archive & More
qg_home::Kenalan BTLB::Intro to BTLB
qg_hierarchy::Hierarki Quest::Quest Hierarchy
qg_quest::Tab Quest::Quest Tab
qg_coin::Saldo Coin::Coin Balance
qg_monster::Monster & Focus::Monster & Focus
qg_daily::Daily Quest & Streak::Daily Quest & Streak
qg_link::Tautan Quest::Quest Links
qg_shop::Shop & Manage Shop::Shop & Manage Shop
qg_shop_manage::Manage Shop & Kurs::Manage Shop & Rates
qg_shop_infl::Harga Sementara::Temporary Prices
qg_kurs_advice::Saran Kurs::Rate Advice
qg_bonus_wait::Bonus Menunggu::Waiting Bonuses
qg_lock_edit::Kunci Edit Quest::Locked Quest Fields
qg_labos::LABOS::LABOS
qg_relik::Relic::Relic
qg_perjalanan::Journey::Journey
qg_notes::Journal & Mood::Journal & Mood
qg_story::Monthly Chronicle::Monthly Chronicle
qg_profil::Profile::Profile
qg_calendar::Kalender & Event::Calendar & Events
qg_ws_discount::Rekor WS & Diskon::Weekly WS & Discount
qg_backup::Cadangan & Impor::Backup & Import
qg_push_notif::Notifikasi Push::Push Notifications
n_saved_heavy::Terima kasih sudah menuliskannya. Tidak perlu melakukan apa-apa lagi sekarang—istirahat saja dulu.::Thank you for writing that down. Nothing else is asked of you right now—just rest for a bit.
welcome_back::Senang kamu kembali. Mau mulai dari yang paling ringan?::Good to have you back. Want to start with something light?
pet_calm_note::Aku di sini kalau kamu butuh.::I'm right here whenever you need me.
pet_flow_note::Ritme yang bagus hari ini.::Good rhythm today.
n_support_note::Kalau bebannya terasa terlalu berat untuk ditanggung sendiri, tidak apa-apa bercerita ke orang yang kamu percaya atau tenaga profesional.::If things ever feel too heavy to carry alone, it's okay to talk to someone you trust or a professional.
rem_notif_body::{0} — sudah waktunya.::{0} — it's time.
rem_ch_name::Pengingat BTLB::BTLB Reminders
rem_ch_desc::Pengingat Event, Monster, dan tenggat Quest::Event, Monster, and Quest deadline reminders
d_share_title::Cadangan Data BTLB::BTLB Data Backup
d_share_dlg::Simpan atau Bagikan Cadangan BTLB::Save or Share BTLB Backup
bk_badge::Pengingat Cadangan::Backup Reminder
f_label::Kategori::Category
nav_add_mini::Tambah Mini Boss::Add Mini Boss
nav_add_elite::Tambah Elite::Add Elite
nav_add_monster::Tambah Monster::Add Monster
n_flt_all::Filter Label::Filter Labels
n_flt_cnt::Label ({0})::Labels ({0})
n_flt_title::Filter Suasana Hati::Filter by Mood
n_flt_reset::Reset::Reset
n_flt_apply::Terapkan::Apply
th_default_bdg::Bawaan::Default
rpg_hint_daily::Rutinitas harian::Daily routine
rpg_hint_monster::1 sesi Focus::1 Focus session
rpg_hint_elite::Target 1–3 hari::1–3 day target
rpg_hint_mini::Tahap utama::Key stage
rpg_hint_boss::Proyek besar::Big project
home_next_agenda::Jadwal Terdekat::Upcoming
home_open_cal::Buka Kalender::Open Calendar
cal_view_month::Bulan::Month
cal_view_day::1 Hari::1 Day
cal_allday::Sepanjang Hari / Tanpa Jam::All Day / Untimed
cal_now_lbl::Sekarang::Now
cal_in_min::Dalam {0} mnt::In {0} min
cal_in_hm::Dalam {0} j {1} mnt::In {0}h {1}m
cal_in_h::Dalam {0} j::In {0}h
cal_late_dur::Lewat {0}::{0} overdue
cal_tomorrow::Besok::Tomorrow
cal_in_days::{0} hari lagi::In {0} days
cal_fs_open::Layar penuh::Full screen
cal_fs_exit::Perkecil::Exit full screen
cal_info_t::Tentang Kalender::About Calendar
cal_info_task_d::Monster = Task: tugas yang dapat langsung dikerjakan dengan timer Focus dan menghasilkan Coin.::Monster = Task: a task you can start right away with a Focus timer and earn Coin.
cal_info_ev_d::Event = Acara: jadwal atau kegiatan pengingat di Kalender, tanpa Coin.::Event = Event: a regular reminder or activity on the Calendar, with no Coin.
cal_info_tip::Tip: ketuk item agenda mana saja untuk membuka pilihan aksi.::Tip: tap any agenda item to open its action menu.
m_clash_title::Agenda hampir mulai::Event starting soon
m_clash_body::{0} mulai dalam {1} mnt. Sesi {2} mnt akan melewati jam tersebut.::{0} starts in {1} min. This {2}-min session will overlap.
m_clash_go::Tetap mulai::Start anyway
m_clash_trim::Potong ke {0} mnt::Trim to {0} min
m_stale_title::Sesi kemarin masih dijeda::Paused session from earlier
m_stale_resume::Lanjutkan hari ini::Resume today
m_stale_finish::Selesaikan sekarang::Finish now
m_stale_discard::Batalkan sesi::Discard session
ph_local_missing::Foto ini tersimpan di perangkat tempat kamu menambahkannya.::This photo is stored on the device where you added it.
ph_err_too_big::Ukuran foto terlalu besar. Pilih gambar lain.::Photo file is too large. Choose another image.
sync_info_title::Data Sinkron vs Lokal::Synced vs Local Data
sync_info_body::Semua data (teks, progres, koin, Skin & pembelian) sinkron otomatis ke cloud, kecuali foto yang diunggah. Foto profil Google tetap tampil. Untuk mencadangkan foto, gunakan Ekspor data (.json).::All data (text, progress, coins, Skins & purchases) syncs automatically to the cloud, except uploaded photos. Your Google profile photo still appears. To back up photos, use Export data (.json).
web_notif_note::Di Web, pengingat hanya berbunyi selama tab terbuka. Unduh .ics untuk alarm kalender perangkat.::On Web, reminders only fire while this tab is open. Export .ics for device calendar alerts.
cal_export_ics::Tambahkan ke Kalender (.ics)::Add to Calendar (.ics)
apk_battery_hint::Matikan penghemat baterai agresif untuk BTLB agar alarm tetap tepat waktu.::Disable aggressive battery optimization for BTLB so alarms fire on time.
bk_large_warn::Ukuran cadangan sekitar {0} MB karena menyertakan foto lokal. Lanjutkan unduh?::Backup size is about {0} MB including local photos. Continue?
skin_sync_badge::Tersinkron ke akun::Synced to account
gcal_optional_lbl::Google Calendar 2-Arah (Opsional)::2-Way Google Calendar (Optional)
shop_relaxed_note::Opsional — pakai kapan perlu sebagai hadiah pribadi.::Optional — use anytime as personal rewards.
onb_title::Misi Kenalan 3 Menit::3-Minute Quick Start
onb_sub::Selesaikan 3 langkah awal agar alur BTLB langsung terasa.::Finish 3 quick steps to try the core BTLB flow.
onb_hide::Sembunyikan::Hide
onb_guide::Panduan::Guide
onb_s1::Buat 1 Daily Quest::Create 1 Daily Quest
onb_s1_cta::Buat::Create
onb_s2::Selesaikan 1 Monster::Finish 1 Monster
onb_s2_cta::Tambah::Add
onb_s3::Tukar 1 hadiah di Shop::Redeem 1 Shop reward
onb_s3_cta::Buka Shop::Open Shop
onb_seed::Pakai Contoh Pemula::Use Starter Examples
onb_seed_ok::Contoh pemula ditambahkan.::Starter examples added.
onb_ex_daily_t::Rutinitas Ringan::Light Routine
onb_ex_d1::Minum segelas air::Drink a glass of water
onb_ex_d2::Rapikan meja 2 menit::Tidy the desk for 2 minutes
onb_ex_d3::Tulis 1 prioritas hari ini::Write 1 priority for today
onb_ex_mon_t::Sesi Focus Pertama::First Focus Session
onb_ex_bos_t::Contoh Boss: Toko Kue Kering::Sample Boss: Cookie Shop
onb_ex_mini_t::Riset & Konsep Produk::Research & Product Concept
onb_ex_elite_t::Riset pasar & menu inti::Market research & core menu
onb_ex_cm1_t::Catat 5 kompetitor dan harga jual::List 5 competitors and their pricing
onb_ex_cm2_t::Pilih 3 varian kue kering andalan::Pick 3 signature cookie flavors
fg_head::Panduan Alur & Contoh 2 Bulan::Flow Guide & 2-Month Example
fg_intro::Mulai dari pertanyaan simpel: tugasmu jenis apa, lalu taruh di tempat yang sesuai.::Start with a simple question: what kind of task is it, then place it in the right spot.
fg_s1_t::1. Kapan Pakai Apa? (Termasuk To-Do Biasa)::1. When to Use What (Including Regular To-Dos)
fg_s1_daily::Daily Quest — rutinitas yang berulang dan otomatis reset tiap hari.::Daily Quest — routines that repeat and reset automatically every day.
fg_s1_solo::Solo Monster — pengganti to-do list biasa untuk tugas sekali selesai (tanpa induk). Durasi dan timer bisa disesuaikan saat mulai Focus.::Solo Monster — your regular to-do list for one-off tasks (no parent). Duration and timer can be adjusted when starting Focus.
fg_s1_boss::Boss — proyek konkret minimal 1 bulan. Alurnya bertingkat ketat: Boss → Mini Boss → Elite → Monster (tanpa lompat tingkat).::Boss — a concrete project lasting at least 1 month. It follows a strict chain: Boss → Mini Boss → Elite → Monster (no skipped tiers).
fg_s1_labos::LABOS — arah besar hidupmu saat ini. Bersifat abstrak, tanpa batas waktu, dan dibiarkan berjalan.::LABOS — your main life direction right now. It is abstract, has no deadline, and keeps running.
fg_s1_relik::Relic — maksimal 3 hal penting yang tetap dijaga. Bersifat abstrak, tanpa batas waktu, dan tidak harus diisi 3.::Relic — up to 3 things you keep protecting. It is abstract, has no deadline, and does not have to be 3.
fg_s2_t::2. LABOS, Relic & Aturan Tautan::2. LABOS, Relic & Linking Rules
fg_s2_p1::LABOS dan Relic bukan daftar tugas berbatas waktu seperti Boss. Keduanya berjalan terus sebagai kompas di balik aktivitas harianmu.::LABOS and Relic are not deadline-driven task lists like a Boss. Both keep running as a compass behind your daily activity.
fg_s2_p2::Relic tidak harus selalu penuh 3—punya 1 atau 2 hal penting saja sudah cukup, misalnya Kesehatan dan Keluarga.::Relic does not need to hold all 3—having 1 or 2 matters that count is enough, such as Health and Family.
fg_s2_p3::Menautkan Boss atau Solo Monster ke LABOS maupun Relic tidak wajib. Pakai tautan hanya saat kamu ingin melihat kaitannya dengan lebih jelas.::Linking a Boss or Solo Monster to LABOS or Relic is not required. Use links only when you want to see the connection more clearly.
fg_s2_p4::Catatan hierarki: saat membuat proyek Boss, setiap tingkat turun satu langkah tepat (Boss → Mini Boss → Elite → Monster). Jika hanya ingin mencatat satu tugas ringan sekali selesai, cukup buat Solo Monster.::Hierarchy note: when creating a Boss project, each tier steps down one level at a time (Boss → Mini Boss → Elite → Monster). If you only want one light one-off task, just create a Solo Monster.
fg_s3_t::3. Contoh Proyek 2 Bulan: Toko Online Kue Kering::3. Full 2-Month Example: Online Cookie Shop
fg_ex_labos::LABOS (abstrak, tanpa batas waktu): Membangun kemandirian finansial::LABOS (abstract, no deadline): Build financial independence
fg_ex_relik::Relic (abstrak, tanpa batas waktu — cukup 2, tidak harus 3): Kesehatan dan Keluarga::Relic (abstract, no deadline — just 2, does not have to be 3): Health and Family
fg_ex_bos::Boss (8 minggu): Rilis Toko Online Kue Kering — contoh tautan ke LABOS (menautkan tidak wajib)::Boss (8 weeks): Launch Online Cookie Shop — example link to LABOS (linking is optional)
fg_ex_m1::Mini Boss 1 (Minggu 1–2): Riset & Konsep Produk::Mini Boss 1 (Weeks 1–2): Research & Product Concept
fg_ex_e11::Elite 1.1: Riset pasar & menu inti::Elite 1.1: Market research & core menu
fg_ex_e11_1::Catat 5 kompetitor dan harga jual (25 mnt)::List 5 competitors and their pricing (25 min)
fg_ex_e11_2::Pilih 3 varian kue kering andalan (20 mnt)::Pick 3 signature cookie flavors (20 min)
fg_ex_e11_3::Tentukan ukuran toples dan harga awal (25 mnt)::Set jar sizes and starting price (25 min)
fg_ex_e12::Elite 1.2: Uji resep & hitung modal::Elite 1.2: Recipe tests & cost calculation
fg_ex_e12_1::Beli bahan uji coba resep (30 mnt)::Buy test batch ingredients (30 min)
fg_ex_e12_2::Panggang 1 batch uji dan catat biaya (45 mnt)::Bake 1 test batch and log costs (45 min)
fg_ex_e12_3::Minta masukan rasa dari 3 orang terdekat (20 mnt)::Ask 3 close people for taste feedback (20 min)
fg_ex_m2::Mini Boss 2 (Minggu 3–5): Branding, Kemasan & Katalog::Mini Boss 2 (Weeks 3–5): Branding, Packaging & Catalog
fg_ex_e21::Elite 2.1: Siapkan identitas & kemasan::Elite 2.1: Brand identity & packaging
fg_ex_e21_1::Tentukan nama toko dan warna kemasan (25 mnt)::Choose shop name and packaging colors (25 min)
fg_ex_e21_2::Cari 2 supplier toples dan pita (30 mnt)::Find 2 jar and ribbon suppliers (30 min)
fg_ex_e21_3::Pesan stiker label batch pertama (20 mnt)::Order first-batch label stickers (20 min)
fg_ex_e22::Elite 2.2: Foto produk & daftar harga::Elite 2.2: Product photos & price list
fg_ex_e22_1::Foto 3 varian kue di cahaya alami (35 mnt)::Shoot 3 cookie flavors in natural light (35 min)
fg_ex_e22_2::Edit foto dan rapikan daftar harga (30 mnt)::Edit photos and finalize price list (30 min)
fg_ex_e22_3::Tulis deskripsi singkat tiap varian (20 mnt)::Write short descriptions for each flavor (20 min)
fg_ex_m3::Mini Boss 3 (Minggu 6–8): Kanal Jualan & Peluncuran::Mini Boss 3 (Weeks 6–8): Sales Channel & Launch
fg_ex_e31::Elite 3.1: Buka toko online & alur pesanan::Elite 3.1: Set up online shop & order flow
fg_ex_e31_1::Buat akun katalog di WhatsApp Business atau marketplace (30 mnt)::Set up catalog on WhatsApp Business or marketplace (30 min)
fg_ex_e31_2::Susun format pesan order dan ongkir (20 mnt)::Draft order message template and shipping notes (20 min)
fg_ex_e32::Elite 3.2: Promosi awal & pre-order pertama::Elite 3.2: Soft launch & first pre-order batch
fg_ex_e32_1::Buat 3 postingan pengenalan pre-order (30 mnt)::Create 3 pre-order intro posts (30 min)
fg_ex_e32_2::Kirim info peluncuran ke kontak awal dan catat order (25 mnt)::Share launch info with early contacts and log orders (25 min)
fg_ex_extra::Di luar Boss (dipakai berbarengan)::Outside the Boss (used alongside)
fg_ex_solo_t::Solo Monster (to-do biasa sekali selesai)::Solo Monster (regular one-off to-do)
fg_ex_solo_1::Balas pesan kurir soal pickup (15 mnt)::Reply to courier about pickup (15 min)
fg_ex_solo_2::Bayar tagihan listrik rumah (10 mnt)::Pay home electricity bill (10 min)
fg_ex_day_t::Daily Quest (rutinitas harian, reset tiap hari)::Daily Quest (daily routine, resets every day)
fg_ex_day_1::Minum air dan peregangan::Drink water and stretch
fg_ex_day_2::Rapikan meja kerja::Tidy the desk
fg_ex_day_3::Catat pengeluaran harian::Log daily expenses
fg_s4_t::4. Gambaran 1 Hari Nyata (Awal → Akhir)::4. One Real Day Walkthrough (Start → Finish)
fg_day_1::Pagi: centang 1–2 rutinitas di Daily Quest agar ritme hari mulai jalan.::Morning: check off 1–2 routines in Daily Quest to get the day moving.
fg_day_2::Siang: kerjakan 1–2 Monster dari proyek Boss lewat sesi Focus (misalnya foto 3 varian kue) dan kumpulkan Coin.::Midday: finish 1–2 Monsters from your Boss project in Focus sessions (for example, shooting 3 cookie flavors) and earn Coin.
fg_day_3::Sore: muncul tugas biasa mendadak? Catat sebagai Solo Monster (misalnya balas pesan kurir), lalu selesaikan.::Afternoon: a sudden regular task popped up? Add it as a Solo Monster (for example, reply to the courier) and check it off.
fg_day_4::Malam: progres Boss naik otomatis dari Monster yang selesai. Kalau mau, tukar Coin di Shop untuk hadiah istirahat sesuai kebutuhanmu.::Evening: your Boss progress updates automatically from completed Monsters. If you want, trade Coin in the Shop for a rest reward that fits you.
qc_t::Sudah Selesai?::All Done?
qc_msg::{0} "{1}" — semua Monster di dalamnya sudah selesai. Apakah {0} ini sudah benar-benar selesai?::All Monsters inside {0} "{1}" are complete. Is this {0} truly finished?
qc_yes::Ya, Selesai::Yes, Finished
qc_no::Belum Selesai::Not Yet
qc_btn::Tandai selesai::Mark complete
qc_wait::Menunggu konfirmasi::Awaiting confirmation
qt_fab_lbl::Tugas cepat::Quick task
qt_title::Tugas cepat::Quick task
qt_room_title::Ruang Pet::Pet Room
qt_back::Kembali::Back
qt_msg_btn::Menu pesan::Message menu
qt_menu_title::Pilih aksi::Choose an action
qt_menu_task::Buat Tugas Cepat::Quick Task
qt_menu_chat::Mengobrol::Chat
qt_soon::Segera hadir::Coming soon
qt_mood_pet::Senang dielus::Happy to be petted
qt_mood_focus::Lagi fokus menemanimu::Focusing with you
qt_mood_proud::Bangga atas progresmu::Proud of your progress
qt_mood_care::Waktunya istirahat sebentar::Time for a short rest
qt_mood_sleep::Sedang mengantuk::Feeling sleepy
qt_mood_calm::Tenang dan siap menemani::Calm and ready
qt_var_lbl::Varian::Variant
qt_belt_lbl::Sabuk::Belt
qt_close::Tutup::Close
qt_placeholder::Contoh: Rapat besok jam 3 sore::Example: Meeting tomorrow 3pm
qt_send::Simpan::Save
qt_hint::Ketik bebas, atau @event / @daily / !mudah !sedang !sulit::Type naturally, or @event / @daily / !easy !medium !hard
qt_cancel_tip::Ketik "batal" untuk membatalkan draf::Type "cancel" to clear the draft
qt_need_date::Acara ini perlu tanggal.::This event needs a date.
qt_need_time::Jam berapa maksudnya?::Which time did you mean?
qt_confirm_date::Maksudmu {0} ({1})?::Did you mean {0} ({1})?
qt_confirm_yes::Ya, pakai tanggal ini::Yes, use this date
qt_pick_other::Pilih lain::Pick another
qt_date_lbl::Tanggal::Date
qt_time_lbl::Jam (opsional)::Time (optional)
qt_time_skip::Tanpa jam::No time
qt_type_monster::Monster::Monster
qt_type_event::Acara::Event
qt_type_daily::Daily::Daily
qt_mention_lbl::Pilih tipe::Pick type
qt_dif_easy::Mudah::Easy
qt_dif_medium::Sedang::Medium
qt_dif_hard::Sulit::Hard
qt_no_dur::Belum dipilih::Not set
qt_saved_monster::Monster disimpan: {0}::Monster saved: {0}
qt_saved_event::Acara disimpan: {0}::Event saved: {0}
qt_saved_daily::Daily ditambahkan: {0}::Daily added: {0}
qt_cancelled::Draf dibatalkan.::Draft cancelled.
qt_undo::Batalkan::Undo
qt_undone::Berhasil dibatalkan.::Undone.
qt_undo_blocked::Tidak bisa dibatalkan karena sudah berjalan atau selesai.::Cannot undo because it already started or finished.
qt_empty::Tulis tugas dulu.::Type a task first.
qt_err::Gagal menyimpan tugas cepat.::Could not save quick task.
qt_draft_restored::Draf sebelumnya masih tersimpan.::Your previous draft is still here.
qt_discard_draft::Buang draf::Discard draft
qt_warn_type_conflict::Tipe ganda terdeteksi, dipakai yang pertama.::Multiple types detected, using the first one.
qt_warn_time_range::Rentang jam terdeteksi, dipakai jam mulai.::Time range detected, using start time.
qt_warn_multiple_dates::Beberapa tanggal terdeteksi, dipakai yang pertama.::Multiple dates detected, using the first one.
qt_warn_ambig_dt::Angka rancu dibaca sebagai jam.::Ambiguous number read as time.
qt_warn_daily_date::Tanggal diabaikan untuk Daily.::Date ignored for Daily.
qt_warn_daily_rec::Perulangan harian tidak didukung untuk tipe ini.::Daily recurrence is not supported for this type.
qt_recent_title::Baru saja dibuat::Just added
qt_recent_empty::Belum ada tugas cepat.::No quick tasks yet.
rc_title::Recovery Camp::Recovery Camp
rc_sub::Istirahat penuh sehari tanpa merusak streak.::Take a full rest day without breaking your streak.
rc_ev_important::Tandai sebagai Event penting::Mark as important Event
rc_open_btn::Recovery Camp::Recovery Camp
rc_rd_head::Full-Day Rest (Rest Day)::Full-Day Rest (Rest Day)
rc_rd_desc::Bekukan hari ini dari penalti streak & statistik. Refleksi singkat wajib diisi.::Freeze today from streak penalties and stats. A short reflection is required.
rc_rd_note_lbl::Refleksi singkat (wajib)::Short reflection (required)
rc_rd_note_ph::Apa yang membuatmu butuh istirahat hari ini?::What makes you need rest today?
rc_rd_note_req::Tulis refleksi singkat dulu sebelum mengaktifkan Rest Day.::Write a short reflection before activating Rest Day.
rc_rd_reason_lbl::Alasan istirahat::Reason for rest
rc_rd_reason_health::Kondisi kurang baik::Not feeling well
rc_rd_reason_ext::Ada urusan eksternal::External matter
rc_rd_note_lbl_opt::Catatan tambahan (opsional)::Additional note (optional)
rc_rd_note_ph_opt::Tambahkan detail jika perlu…::Add details if needed…
rc_rd_cancel_lbl::Alasan membatalkan Rest Day (wajib)::Reason for canceling Rest Day (required)
rc_rd_cancel_ph::Mengapa Rest Day dihentikan?::Why is Rest Day being stopped?
rc_rd_cancel_req::Isi alasan pembatalan dulu sebelum menghentikan Rest Day.::Write a cancellation reason before stopping Rest Day.
rc_rd_j_head::[Rest Day] {0} {1} — {2}::[Rest Day] {0} {1} — {2}
rc_rd_j_stopped::Dihentikan {0} — Alasan: {1}::Stopped {0} — Reason: {1}
rc_rd_midnight_note::Catatan: Rest Day berakhir otomatis pukul 00:00 waktu lokal.::Note: Rest Day ends automatically at 00:00 local time.
rc_rd_activate::Aktifkan Rest Day::Activate Rest Day
rc_rd_active::Rest Day aktif hari ini::Rest Day is active today
rc_rd_cancel::Batalkan Rest Day::Cancel Rest Day
rc_rd_cancel_confirm::Batalkan Rest Day hari ini? Pengingat yang sudah lewat tetap dibungkam.::Cancel today's Rest Day? Past reminders remain silenced.
rc_rd_cancel_yes::Ya, batalkan::Yes, cancel
rc_rd_cancel_no::Tetap istirahat::Keep resting
rc_allow_imp::Tetap bunyikan Event penting::Keep important Events ringing
rc_banner_rd::Recovery Camp · Rest Day aktif::Recovery Camp · Rest Day active
rc_banner_sb::Recovery Camp · sisa {0}::Recovery Camp · {0} left
rc_j_rest_tag::Rest Day::Rest Day
rc_j_rest_cnt::{0} Rest Day::{0} Rest Day
rc_j_rest_hist::Riwayat Rest Day::Rest Day History
rc_j_canceled::Dibatalkan::Canceled
`.trim().split('\n').forEach(r=>{const[k,a,b]=r.split('::');L.id[k]=a;L.en[k]=b??a});return L})();
