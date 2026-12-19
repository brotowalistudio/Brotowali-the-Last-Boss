// @tugas: Kamus terjemahan dua bahasa (Indonesia dan Inggris) serta helper lokalisasi
/* Kamus: baris "kunci::Indonesia::English". Dibaca menjadi LANG={id:{...},en:{...}}; pakai tx('kunci',arg0,arg1) dengan {0},{1} sebagai isian. Tambah bahasa/teks baru di sini. */
const LANG=(()=>{const L={id:{},en:{}};`
tab_home::Beranda::Home
tab_quest::Quest::Quest
tab_shop::Shop::Shop
tab_perjalanan::Perjalanan::Journey
tab_profil::Profil::Profile
tab_pengaturan::Pengaturan::Settings
back::← Beranda::← Home
hi::Halo, {0}!::Hello, {0}!
hi0::Selamat datang!::Welcome!
hisub::Apa yang ingin kamu kerjakan hari ini?::What would you like to do today?
hs_q::Quest aktif::Active quests
coin_u::koin::coins
coin_a::Jumlah koin::Coin balance
pet_a::Pet pendamping::Companion pet
f_all::Semua::All
f_bos::Bos::Boss
f_mini::Mini Bos::Mini Boss
f_daily::Daily Quest::Daily Quest
f_elite::Elite::Elite
f_monster::Monster::Monster
q_children::, {0} turunan::, {0} sub-quests
q_nochildren::Belum ada turunan di dalamnya.::No sub-quests inside yet.
q_sublist::Turunan di dalam quest ini::Sub-quests inside this quest
q_mlock::Menit dan kesulitan terkunci karena quest ini atau induknya sudah berjalan.::Minutes and difficulty are locked because this quest or its ancestor has started.
q_medit_hint::Ketuk Ubah pada baris Monster untuk mengganti menit atau kesulitan.::Tap Edit on the Monster row to change minutes or difficulty.
tp_bos::Bos::Boss
tp_mini::Mini Bos::Mini Boss
tp_daily::Daily Quest::Daily Quest
tp_elite::Elite Monster::Elite Monster
tp_monster::Monster::Monster
fs_elite_new::Elite Monster Baru::New Elite Monster
fs_elite_edit::Ubah Elite Monster::Edit Elite Monster
fs_monster_new::Monster Baru::New Monster
fs_monster_edit::Ubah Monster::Edit Monster
f_minutes::Durasi (menit)::Duration (minutes)
f_diff::Tingkat kesulitan::Difficulty
f_monster_lock::Durasi dan kesulitan terkunci karena Monster ini sudah mulai dikerjakan atau dibayar.::Duration and difficulty are locked because this Monster is already started or paid.
f_type_locked::Tingkat quest tidak dapat diubah karena sudah ada turunan yang selesai atau quest sudah berjalan.::Quest tier cannot be changed because a child task is already completed or the quest has started.
st_belum::Belum::To Do
st_berjalan::Berjalan::In Progress
st_selesai::Selesai::Done
newq::+ Quest baru::+ New quest
q_empty::Belum ada quest. Mulai dengan satu Bos atau Monster.::No quests yet. Start with a Boss or Monster.
q_prog::{0}/{1} item ({2}%)::{0}/{1} items ({2}%)
q_prog_n::{0}/{1} item::{0}/{1} items
q_kids::, {0} Mini Bos::, {0} Mini Boss
q_each::Tiap item selesai memberi {0} koin.::Each completed item gives {0} coins.
q_item::Isi item::Item text
q_ph::Tambah item checklist::Add checklist item
q_nokids::Belum ada Mini Bos.::No Mini Bosses yet.
q_minis::Mini Bos di dalam Bos ini::Mini Bosses inside this Boss
q_addm::+ Tambah Mini Bos::+ Add Mini Boss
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
f_type::Tipe::Type
f_parent::Bagian dari Bos (untuk Mini Bos)::Part of a Boss (for Mini Boss)
f_status::Status::Status
r_bt::Catatan Perjalanan::Journey Note
r_mt::Catatan singkat::Quick note
r_msg::{0} “{1}” selesai. {2}::{0} “{1}” is done. {2}
r_qb::Apa yang kamu rasakan atau pelajari selama mengerjakannya?::What did you feel or learn while working on it?
r_qm::Mau menambah catatan? Boleh dikosongkan.::Want to add a note? You can leave it empty.
s_note::Tukar koin dengan hadiah.::Trade coins for rewards.
s_price::{0} koin::{0} coins
buy::Beli::Buy
s_empty::Belum ada hadiah. Tambahkan di Pengaturan → Aturan GM.::No rewards yet. Add one in Settings → GM Rules.
s_hist::Riwayat pembelian::Purchase history
s_nohist::Belum ada pembelian.::No purchases yet.
bought::Dibeli: {0}::Bought: {0}
cl_chk::Centang: ::Checked: 
cl_buy::Beli: ::Bought: 
mn::Januari,Februari,Maret,April,Mei,Juni,Juli,Agustus,September,Oktober,November,Desember::January,February,March,April,May,June,July,August,September,October,November,December
month::Bulan::Month
year::Tahun::Year
jt_daily::Ringkasan & Daily::Summary & Daily
jt_bos::Bos Ditaklukkan::Bosses Defeated
jt_mini::Mini Bos Mandiri::Standalone Mini Bosses
jt_koin::Riwayat Koin::Coin History
jt_shop::Riwayat Shop::Shop History
jt_cerita::Cerita Bulanku::My Month Story
jt_catatan::Catatan Bebas::Free Notes
j_pct::Persentase Keberhasilan Daily Quest::Daily Quest Success Rate
j_sum::{0} dari {1} item selesai dalam {2} hari tercatat.::{0} of {1} items done over {2} recorded days.
j_norec::Belum ada rekaman bulan ini. Rekaman dibuat otomatis tiap pergantian hari.::No records this month yet. Records are created automatically each day.
j_day::Tgl {0}: {1}::Day {0}: {1}
j_nodata::tanpa data::no data
j_s1::hari Daily 100%::days with 100% Daily
j_s2::Bos ditaklukkan::Bosses defeated
j_s3::Mini Bos mandiri::Standalone Mini Bosses
j_s4::koin masuk::coins in
j_s5::koin keluar::coins out
j_s6::hadiah dibeli::rewards bought
j_s7::Monster selesai::Monsters completed
j_nomini::Tanpa Mini Bos.::No Mini Bosses.
j_nonote::Belum ada catatan.::No note yet.
j_write::Tulis catatan::Write note
j_editn::Ubah catatan::Edit note
j_nobos::Belum ada Bos yang ditaklukkan bulan ini.::No Bosses defeated this month.
j_nomn::Belum ada Mini Bos mandiri yang selesai bulan ini.::No standalone Mini Bosses completed this month.
j_inout::Masuk +{0}, keluar -{1}::In +{0}, out -{1}
j_more::Menampilkan {0} terbaru dari {1}::Showing latest {0} of {1}
corrupt::Data tersimpan tidak terbaca dan diamankan; aplikasi dimulai dari data baru.::Saved data was unreadable and has been set aside; starting fresh.
j_nocoin::Belum ada koin bergerak bulan ini.::No coin movement this month.
j_noshop::Belum ada hadiah yang dibeli bulan ini.::No rewards bought this month.
g_head::Panduan Cerita Bulanku::My Month Story Guide
g_srct::Sumber data otomatis::Automatic data sources
g_src::Merangkum data bulan terpilih secara lokal dari Profil, Quest, Catatan, dan Shop.::Summarizes the selected month locally from Profile, Quests, Notes, and Shop.
g_how::Cara menggunakan::How to use
g_s1::<b>Langkah 1:</b> Pilih Bulan & Tahun yang ingin diceritakan di bagian atas.::<b>Step 1:</b> Pick the Month & Year you want to tell about at the top.
g_s2::<b>Langkah 2:</b> Tekan tombol <b>Salin Teks untuk AI</b> di bawah untuk menyalin seluruh perintah (prompt) beserta rangkuman datamu.::<b>Step 2:</b> Press the <b>Copy Text for AI</b> button below to copy the whole prompt together with your data summary.
g_s3::<b>Langkah 3:</b> Buka aplikasi AI pilihanmu (seperti Gemini, ChatGPT, atau Claude), tempel (paste) teks yang sudah disalin, lalu kirim untuk mendapatkan cerita perkembangan dirimu.::<b>Step 3:</b> Open the AI app of your choice (such as Gemini, ChatGPT, or Claude), paste the copied text, and send it to get your growth story.
g_prev::Pratinjau teks::Text preview
copy::Salin Teks untuk AI::Copy Text for AI
copied::Teks disalin::Text copied
copyfail::Gagal menyalin::Copy failed
sy_intro::Tolong ubah data berikut menjadi catatan pribadi tentang perjalananku untuk terus maju sepanjang bulan {0} {1}. Tulis dalam bahasa Indonesia dengan sudut pandang orang pertama ("aku") dan gaya penceritaan seperti light novel yang mengalir, hangat, dan introspektif—boleh membawa nuansa petualangan yang epik atau terasa seperti potongan legenda kecil yang sedang kutulis sendiri, tetapi tetap membumi, natural, tidak alay atau hiperbola, dan tanpa menambah fakta di luar data.::Please turn the following data into a personal chronicle of my journey to keep moving forward through {0} {1}. Write in English from a first-person ("I") perspective in a flowing, warm, and introspective light-novel style—a subtle sense of epic adventure or a quiet personal legend in the making is welcome, as long as the prose stays grounded, natural, free of melodrama or exaggeration, and strictly faithful to the provided data.
sy_prof::PROFIL::PROFILE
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
sy_bos::BOS DITAKLUKKAN::BOSSES DEFEATED
sy_bos1::- {0} ({1}). Mini Bos: {2}. Refleksi: {3}::- {0} ({1}). Mini Bosses: {2}. Reflection: {3}
sy_none::tidak ada::none
sy_nr::tidak ditulis::not written
sy_mn::MINI BOS MANDIRI SELESAI::STANDALONE MINI BOSSES DONE
sy_mn1::- {0} ({1}). Catatan: {2}::- {0} ({1}). Note: {2}
sy_none2::Tidak ada::None
sy_coin::KOIN DAN HADIAH::COINS AND REWARDS
sy_coin1::Koin masuk {0}, keluar {1}. Hadiah dibeli: {2}::Coins in {0}, out {1}. Rewards bought: {2}
sy_notes::CATATAN & IDE SPONTAN::NOTES & SPONTANEOUS IDEAS
n_ph::Tulis ide, catatan singkat, atau apa pun yang sedang dipikirkan...::Write an idea, quick note, or whatever is on your mind...
n_mood_lbl::Suasana Hati (opsional)::Mood (optional)
n_tenang::Tenang::Calm
n_bingung::Bingung::Confused
n_lelah::Lelah::Tired
n_tertekan::Tertekan::Overwhelmed
n_senang::Senang::Happy
n_sedih::Sedih::Sad
n_marah::Marah::Angry
n_kosong::Kosong::Empty
n_unlabeled::Tanpa Label::Unlabeled
n_save::Simpan Catatan::Save Note
n_list::Semua catatan::All notes
n_empty::Belum ada catatan. Tulis apa pun yang terlintas.::No notes yet. Write whatever comes to mind.
n_saved::Catatan disimpan::Note saved
n_need::Tulis sesuatu dulu::Write something first
n_del::Hapus catatan ini?::Delete this note?
n_edit::Ubah Catatan::Edit Note
ph_add::+ Foto::+ Photo
ph_del::Hapus foto::Remove photo
ph_open::Lihat foto::View photo
ph_close::Tutup foto::Close photo
ph_fail::Foto tidak bisa diproses. Coba gambar lain.::Could not process the photo. Try another image.
p_name::Nama karakter::Character name
p_bio::Tentang aku::About me
p_editp::Edit Profil::Edit Profile
p_noname::Belum ada nama::No name yet
p_nobio::Belum ada deskripsi.::No description yet.
p_coins::Total Koin::Total Coins
p_bosn::Bos Ditaklukkan::Bosses Defeated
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
set_gm::Aturan GM::GM Rules
set_th::Tampilan::Appearance
set_data::Data::Data
set_acc::Akun::Account
set_contact::Kontak::Contact
ct_fb_t::Kirim Saran / Masukan::Send Feedback / Suggestions
ct_fb_d::Punya ide fitur, laporan bug, atau masukan untuk BTLB? Kirimkan langsung ke tim kami.::Have a feature idea, bug report, or feedback for BTLB? Send it directly to our team.
ct_fb_btn::Kirim Saran via Email::Send Feedback via Email
ct_soc_t::Media Sosial & Komunitas::Social Media & Community
ct_soc_d::Ikuti pembaruan resmi BTLB melalui kanal di bawah ini.::Follow official BTLB updates through the channels below.
ct_soc_ig::Instagram::Instagram
ct_soc_x::X (Twitter)::X (Twitter)
ct_soc_tt::TikTok::TikTok
ct_soc_em::Email::Email
pf_head::Bahasa & Preferensi::Language & Preferences
pf_lang::Bahasa::Language
pf_langs::Pilih bahasa antarmuka.::Choose the interface language.
pf_petm::Mode Kehidupan Pet::Pet Life Mode
pf_pm_full::Hidup (Penuh)::Lively (Full)
pf_pm_micro::Tenang (Mikro Saja)::Calm (Micro Only)
pf_pm_static::Diam (Statis)::Still (Static)
pf_petmd::Atur tingkat animasi gerak pet.::Choose your pet's motion level.
pf_petv::Warna Pet::Pet Color
pf_petvd::Pilih tampilan warna bulu pet pendamping.::Choose the companion pet's fur color variant.
pf_petb::Warna Sabuk Pet::Pet Belt Color
pf_petbd::Pilih warna sabuk pet pendamping.::Choose the companion pet's belt color.
th_font::Jenis Huruf::Font Style
th_fontd::Pilih tampilan huruf yang nyaman dibaca.::Choose a font style that feels comfortable to read.
th_f_default::Default::Default
th_f_nunito::Nunito::Nunito
th_f_quicksand::Quicksand::Quicksand
th_f_jakarta::Plus Jakarta Sans::Plus Jakarta Sans
th_f_lora::Lora::Lora
pf_tut_reset::Ulangi panduan ikon::Replay icon guide
pf_tut_reset_done::Panduan ikon diatur ulang.::Icon guide reset.
tut_ok::Oke, paham::Got it
tut_home_t::Cara Kerja BTLB::How BTLB Works
tut_home_d::Selesaikan Monster untuk mengumpulkan koin, lalu tukarkan koinmu dengan waktu istirahat atau hadiah di Shop. Ketuk ikon mana saja kapan pun kamu ingin tahu fungsinya.::Complete Monsters to earn coins, then trade your coins for break time or rewards in the Shop. Tap any icon anytime to learn what it does.
tut_quest_t::Daftar Quest::Quest List
tut_quest_d::Tempat menyusun semua pekerjaanmu—mulai dari rutinitas Daily Quest hingga proyek besar (Bos, Mini Bos, Elite, dan Monster). Quest utama juga bisa ditautkan ke LABOS atau Relic.::Organize all your work here—from Daily Quest routines to larger projects (Boss, Mini Boss, Elite, and Monster). Top-level quests can also be linked to LABOS or a Relic.
tut_shop_t::Shop Hadiah::Reward Shop
tut_shop_d::Tukarkan koin hasil kerjamu dengan waktu istirahat atau hiburan. Jika koin terlalu lama menumpuk tanpa dipakai, harga di Shop akan menyesuaikan sementara agar tetap seimbang.::Trade your hard-earned coins for rest or leisure rewards. If coins pile up unused for too long, Shop prices adjust temporarily to keep things balanced.
tut_perjalanan_t::Catatan Perjalanan::Journey Log
tut_perjalanan_d::Arsip otomatis progres harian, riwayat koin, catatan bebas, hingga rangkuman Cerita Bulanku yang siap disalin ke AI.::Automatic archive of daily progress, coin history, free notes, and your My Month Story summary ready to copy into AI.
tut_profil_t::Profil Karakter::Character Profile
tut_profil_d::Catat identitas, keahlian, karakteristik, dan hal yang sedang kamu pelajari sebagai peta perkembangan dirimu.::Record your identity, skills, traits, and what you are currently learning as a map of your personal growth.
tut_labos_t::LABOS (Tujuan Besar)::LABOS (Main Goal)
tut_labos_d::Tempat menyimpan satu tujuan jangka panjang yang ingin kamu perjuangkan. Nantinya kamu bisa menautkan Quest ke sini agar tahu setiap langkahmu mengarah ke mana.::Keep one long-term goal you want to fight for. You can link Quests here so you always know what each step is building toward.
tut_relik_t::Relic (Hal yang Dijaga)::Relic (What You Protect)
tut_relik_d::Tempat menyimpan maksimal 3 hal penting dalam hidup yang tidak boleh terabaikan saat kamu sibuk mengejar target. Quest juga bisa ditautkan ke sini.::Keep up to 3 important things in life that must not be neglected while chasing targets. Quests can be linked here too.
tut_coin_t::Saldo Koin::Coin Balance
tut_coin_d::Koin didapat dari menyelesaikan sesi fokus Monster dan mencentang Daily Quest. Koin ini digunakan untuk membeli hadiah istirahat di Shop.::Coins are earned by completing Monster focus sessions and checking off Daily Quests. Spend them on rest rewards in the Shop.
tut_gear_t::Pengaturan & Aturan GM::Settings & GM Rules
tut_gear_d::Tempat mengatur bahasa, pet pendamping, tema warna, cadangan data, akun cloud, serta nilai tukar koin di Aturan GM.::Configure language, companion pet, color theme, data backups, cloud account, and coin exchange rates in GM Rules.
tut_gm_t::Peran Game Master::Game Master Role
tut_gm_d::Kamu sendiri yang menentukan nilai tukar koin ke menit istirahat dan daftar hadiah Shop. Setelah disimpan, aturan terkunci 14 hari agar kamu tetap konsisten.::You set the coin-to-rest exchange rate and Shop rewards yourself. Once saved, rules lock for 14 days to keep you consistent.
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
pf_petaccd::Tampilkan syal saat memiliki tujuan LABOS aktif dan pin kecil saat streak harian berjalan.::Show a scarf when an active LABOS goal is set and a small pin during an active daily streak.
pf_accon::Penanda aktif::Accessories on
pf_accoff::Penanda nonaktif::Accessories off
tut_reset_lbl::Panduan Ikon::Icon Guide
tut_reset_desc::Tampilkan ulang penjelasan singkat saat mengetuk ikon untuk pertama kali.::Show short tips again when tapping icons for the first time.
tut_reset_btn::Ulangi panduan ikon::Replay icon guide
tut_reset_done::Panduan ikon diatur ulang.::Icon guide reset.
tut_home_t::Yuk kenalan sama cara main BTLB!::Let's get to know how BTLB works!
tut_home_b::Selesaikan Monster buat ngumpulin koin, terus tukerin koinmu sama waktu istirahat atau hadiah di Shop. Penasaran sama ikon lain? Ketuk aja kapan pun mau, nanti langsung dijelasin.::Complete Monsters to earn coins, then trade them for rest time or rewards in the Shop. Curious about other icons? Tap any of them anytime to see what they do.
tut_quest_t::Semua Misimu Ada di Sini::All Your Missions Live Here
tut_quest_b::Di sini tempat kamu nyusun semua aktivitas—mulai dari rutinitas harian (Daily Quest) sampai target besar (Bos, Mini Bos, Elite, dan Monster). Quest utama juga bisa kamu tautin ke LABOS atau Relic.::Organize all your tasks here—from daily routines (Daily Quest) to big goals (Boss, Mini Boss, Elite, and Monster). Top-level quests can also be linked to LABOS or Relic.
tut_shop_t::Waktunya Tukar Hadiah::Time to Claim Rewards
tut_shop_b::Koin dari hasil kerjamu bisa dituker jadi waktu santai atau hiburan di sini. Kalau koin kelamaan numpuk dan nggak dipakai, harga di Shop bakal naik sementara biar ritmemu tetap seimbang.::Trade your hard-earned coins for rest or leisure here. If coins pile up unused for too long, Shop prices adjust temporarily to keep your pace balanced.
tut_perjalanan_t::Jejak Langkahmu::Your Journey Log
tut_perjalanan_b::Semua progres harian, keluar-masuk koin, sampai rangkuman Cerita Bulanku yang siap disalin ke AI tercatat otomatis di sini.::All your daily progress, coin history, and My Month Story summaries ready to copy into AI are logged automatically here.
tut_profil_t::Kartu Karaktermu::Your Character Card
tut_profil_b::Isi identitas, keahlian, karakteristik, dan hal yang lagi kamu pelajari biar peta perkembangan dirimu makin kelihatan.::Fill in your identity, skills, traits, and what you're currently learning so your growth map takes shape.
tut_labos_t::LABOS: Arah Besar Hidupmu::LABOS: Your Long-Term Direction
tut_labos_b::Tempat nyimpen satu tujuan jangka panjang yang pengin kamu perjuangin. Nantinya kamu bisa tautin Quest ke sini biar tiap langkah kecilmu punya arah yang jelas.::Keep one big long-term goal you want to fight for here. Later you can link Quests to it so every small step has a clear direction.
tut_relik_t::Relic: Hal yang Kamu Jaga::Relic: What You Protect
tut_relik_b::Simpan sampai 3 hal berharga dalam hidup yang nggak boleh kelewat pas kamu lagi sibuk ngejar target. Quest juga bisa kamu tautin ke sini.::Keep up to 3 precious things in life that shouldn't be neglected while chasing targets. You can link Quests here too.
tut_coin_t::Tabungan Koinmu::Your Coin Stash
tut_coin_b::Koin ini didapat tiap kamu kelar sesi fokus Monster atau nyentang Daily Quest. Kumpulin buat beli waktu istirahat di Shop!::You earn coins every time you finish a Monster focus session or check off a Daily Quest. Save them up to buy rest time in the Shop!
tut_pengaturan_t::Atur Sesukamu::Make It Yours
tut_pengaturan_b::Di sini kamu bisa ganti bahasa, atur pet pendamping, pilih warna tema, cadangin data, sambungin akun cloud, dan atur nilai tukar koin di Aturan GM.::Change language, customize your companion pet, pick theme colors, back up data, connect cloud sync, and set your coin rate in GM Rules.
tut_gm_t::Kamu Game Master-nya::You Are the Game Master
tut_gm_b::Kamu sendiri yang nentuin berapa koin buat 1 menit istirahat dan apa aja hadiah di Shop. Begitu disimpan, aturannya dikunci 14 hari biar kamu tetap konsisten.::You decide how many coins equal 1 minute of rest and what rewards appear in the Shop. Once saved, rules lock for 14 days to keep you consistent.
tut_monster_t::Kenalan Sama Monster::Meet Monsters
tut_monster_b::Monster itu sesi eksekusi kerja yang durasinya bebas tanpa batas maksimal—mau 15 menit atau bahkan 2 jam lebih juga bisa. Kamu bisa pakai timer hitungan mundur sampai waktu habis, atau mode hitungan naik (stopwatch) dari 00:00 biar koin cair sesuai durasi kerjamu.::Monsters are direct work sessions with no maximum time limit—whether 15 minutes or over 2 hours, you set it freely. Use the countdown timer to work until time runs out, or switch to count-up (stopwatch) mode from 00:00 to earn coins for the time you put in.
tut_hierarchy_t::Pecah Tugas Biar Nggak Berat::Break Big Goals Into Steps
tut_hierarchy_b::Target gede bisa kamu pecah bertahap sesuai skala waktunya: Bos (proyek jangka panjang, minimal 1 bulan tanpa batas maksimal) → Mini Bos (tahap 1–3 minggu) → Elite Monster (fokus 1–3 hari) → Monster (sesi kerja langsung). Tiap bagian yang kelar ngisi progres induknya dan kasih bonus koin.::Break big targets down by time scale: Boss (long-term project, at least 1 month with no upper limit) → Mini Boss (1–3 week milestone) → Elite Monster (1–3 day focus block) → Monster (direct work session). Each completed piece updates its parent's progress and unlocks bonus coins.
tut_link_t::Sambungin ke Alasanmu::Connect to Your Why
tut_link_b::Tautin quest utama ke LABOS kalau ini langkah ngejar tujuan besarmu, atau ke Relic kalau dilakukan buat ngejaga hal berharga. Nggak ngubah koin, tapi bikin arah kerjamu makin jelas.::Link a top-level quest to LABOS if it moves you toward your big goal, or to a Relic if it protects something precious. Coins stay the same, while your direction stays clear.
tut_daily_t::Rutinitas Harian & Bintang ★::Daily Routines & Priority Stars ★
tut_daily_b::Daily Quest cocok buat kebiasaan harian. Tandai sampai 5 item paling penting pakai bintang ★ biar bernilai 20 koin (item lainnya 1 koin), dan kelarin 1 Monster hari ini buat ngaktifin bonus streak!::Daily Quests fit everyday habits. Star ★ up to 5 top priorities for 20 coins each (1 coin for others), and finish 1 Monster today to activate your streak bonus!
tut_notes_t::Ruang Cerita & Pelacak Emosi::Free Notes & Mood Tracker
tut_notes_b::Tulis apa pun yang lagi lewat di kepala tanpa takut berantakan. Pilih label suasana hati (mood) biar kamu bisa ngeliat pola emosimu dari waktu ke waktu.::Jot down whatever is on your mind without worrying about structure. Tag your mood so you can spot emotional patterns over time.
tut_story_t::Rangkum Perjalananmu Jadi Cerita::Turn Your Month Into a Story
tut_story_b::Semua progres quest, koin, hadiah, dan catatan emosimu selama sebulan dikumpulin otomatis di sini. Tinggal salin teksnya dan tempel ke AI favoritmu buat baca cerita perkembangan dirimu.::All your monthly quests, coins, rewards, and mood notes are gathered automatically here. Copy the prompt and paste it into your favorite AI to read your growth story.
gm_t::Kamu adalah Game Master::You are the Game Master
gm_lk::Aturan terkunci. Perubahan berikutnya boleh mulai {0}.::Rules are locked. Next changes are allowed from {0}.
gm_ul::Reward dan isi Shop bisa diubah sekarang. Setelah disimpan, aturan terkunci {0} hari.::Rewards and Shop items can be changed now. Once saved, the rules lock for {0} days.
gm_per::Kurs koin per menit hadiah::Coin rate per reward minute
gm_shop::Isi Shop::Shop items
gm_name::Nama hadiah::Reward name
gm_price::Harga koin::Coin price
gm_del::Hapus hadiah::Delete reward
gm_add::+ Tambah hadiah::+ Add reward
gm_new::Hadiah baru::New reward
gm_save::Simpan perubahan::Save changes
gm_nochg::Tidak ada perubahan::No changes
gm_conf::Setelah disimpan, aturan terkunci {0} hari. Lanjutkan?::Once saved, the rules lock for {0} days. Continue?
gm_saved::Aturan disimpan::Rules saved
gm_locked::Aturan masih terkunci::Rules are still locked
d_t::Cadangan data::Data backup
d_n::Semua data tersimpan di perangkat ini. Ekspor untuk cadangan atau pindah perangkat.::All data is stored on this device. Export to back up or move devices.
d_exp::Ekspor data::Export data
d_bk_serial_fail::Data cadangan tidak dapat disiapkan. Periksa data dan penyimpanan foto, lalu coba lagi.::Backup data could not be prepared. Check your data and photo storage, then try again.
d_exp_device_fail::Gagal menyimpan atau membagikan file backup ({0}). Coba lagi atau gunakan Salin JSON.::Could not save or share the backup file ({0}). Try again or use Copy JSON.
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
b_conf::Beli "{0}" seharga {1} koin?::Buy "{0}" for {1} coins?
f_need::Isi judul quest dulu::Enter a quest title first
gm_noname::Isi nama semua hadiah dulu::Fill in every reward name first
q_done::Selesai ({0})::Completed ({0})
f_auto::Status otomatis mengikuti progres item.::Status follows item progress automatically.
q_search::Cari quest (judul atau catatan)::Search quests (title or note)
q_nores::Tidak ada quest yang cocok.::No matching quests.
n_search::Cari catatan::Search notes
n_nores::Tidak ada catatan yang cocok.::No matching notes.
bk_go::Cadangkan sekarang::Back up now
bk_later::Nanti::Later
d_rem::Sudah {0} hari sejak cadangan terakhir. Ekspor atau salin JSON untuk berjaga-jaga.::It has been {0} days since your last backup. Export or copy the JSON to be safe.
d_z::Mulai dari nol::Start fresh
d_zn::Menghapus semua quest, koin, Shop, dan riwayat.::Deletes all quests, coins, Shop, and history.
d_zb::Hapus semua data::Delete all data
d_c1::Hapus quest ini beserta checklist-nya?::Delete this quest and its checklist?
q_delete_container_title::Hapus wadah Quest::Delete Quest container
q_delete_container_message::Pilih apakah hanya wadah ini atau seluruh bawahannya yang dihapus. Monster yang selesai atau sudah dicicil akan dipertahankan.::Choose whether to delete only this container or all descendants. Completed or partially completed Monsters will be kept.
q_delete_container_only::Hapus {0} ini saja::Delete only this {0}
q_delete_container_all::Hapus semua beserta bawahannya::Delete all with descendants
q_container_elite::Elite::Elite
d_c2::Hapus semua data? Ini tidak bisa dibatalkan.::Delete all data? This cannot be undone.
imp_c::Data saat ini akan diganti dengan isi file. Lanjutkan?::Current data will be replaced by the file. Continue?
imp_mode_t::Pilih Mode Impor::Choose Import Mode
imp_mode_m::Timpa mengganti semua data; Gabungkan menambah data baru tanpa menghapus yang ada.::Overwrite replaces all data; Merge adds new items without deleting existing ones.
imp_over::Timpa semua data::Overwrite all data
imp_merge::Gabungkan data::Merge data
imp_ok::Data berhasil diimpor::Data imported
imp_merge_ok::Data berhasil digabungkan::Data merged successfully
imp_bad::File tidak valid::Invalid file
imp_json_bad::Format JSON tidak lengkap atau rusak — pastikan seluruh teks tersalin::The JSON is incomplete or malformed — make sure all text was copied
savefail::Gagal menyimpan data::Failed to save data
th_bg::Latar belakang::Background
th_ac::Warna aksen::Accent color
th_acn::Dipakai untuk tombol utama, label Bos, dan pengurangan koin.::Used for primary buttons, Boss labels, and coin deductions.
th_own::Pilih warna sendiri::Pick your own color
th_hex::Kode warna Hex::Hex color code
th_note::Pilih warna cepat atau warna sendiri.::Pick a preset or custom color.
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
d_warn::Penyimpanan hampir penuh, segera ekspor cadangan data.::Storage is getting full, export a backup soon.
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
jt_labos::Babak Hidup::Life Chapters
lb_empty::Tetapkan 1 LABOS — Tujuan jangka panjang yang paling berarti bagimu::Set 1 LABOS — the long-term goal that matters most to you
lb_t::LABOS::LABOS
lb_sub::Apa ada sesuatu yang ingin kamu perjuangkan?::Is there something you want to fight for?
lb_name::Nama Last Boss::Last Boss name
lb_ph::Contoh: Selesai dengan diri sendiri, lepas kebiasaan buruk, atau mandiri finansial::e.g. Be at peace with myself, break bad habits, or financial independence
lb_why::Alasan terdalam: kenapa tujuan ini begitu berarti bagimu?::Deepest reason: why does this goal matter so much to you?
lb_scene::Gambaran garis akhir (opsional): bayangkan saat hari itu tiba, suasana apa yang kamu lihat dan rasakan?::Finish line vision (optional): imagine the day it arrives—what do you see and feel?
lb_save::Simpan LABOS::Save LABOS
lb_swap::Ganti Babak (Arsipkan)::Replace Chapter (Archive)
lb_done::LABOS Tercapai::LABOS Achieved
lb_cq1::Babak ini diarsipkan sebagai "Diganti" (tidak dihapus) dan slot LABOS dikosongkan untuk tujuan baru. Lanjutkan?::This chapter will be archived as "Replaced" (not deleted) and the slot cleared for a new goal. Continue?
lb_cq2::Tandai LABOS ini sebagai tercapai dan simpan ke arsip?::Mark this LABOS as achieved and save it to the archive?
lb_yes::Ya, lanjutkan::Yes, continue
lb_saved::LABOS tersimpan.::LABOS saved.
lb_need::Isi nama Last Boss dulu.::Enter your Last Boss name first.
lb_cele::LABOS tercapai!::LABOS achieved!
lb_celem::Kamu sudah sampai di garis akhir yang pernah kamu bayangkan. Rayakan dengan hangat, kamu pantas mendapatkannya.::You reached the finish line you once imagined. Celebrate warmly, you earned it.
lb_go::Terima kasih::Thank you
lb_link::Langkah menuju LABOS::A step toward LABOS
lb_cur::LABOS saat ini::Current LABOS
lb_since::Sejak {0}::Since {0}
lb_open::Buka Ruang Ritual::Open Ritual Room
lb_arc::Arsip Babak Hidup (LABOS)::Life Chapters Archive (LABOS)
lb_arc0::Belum ada babak yang diarsipkan.::No archived chapters yet.
lb_st_c::Tercapai::Achieved
lb_st_a::Diganti::Replaced
rt_q_labos::Apa ada sesuatu yang ingin kamu perjuangkan?::Is there something you want to fight for?
rt_q_relik::Apa ada sesuatu yang ingin kamu jaga?::Is there something you want to protect?
lb_info::LABOS (Last Boss) adalah 1 tujuan besar jangka panjangmu agar semua quest harian tetap punya arah yang jelas.::LABOS (Last Boss) is your 1 big long-term goal so your daily quests stay pointed in a clear direction.
rt_relik_info::Relik adalah hingga 3 hal berharga yang ingin kamu jaga agar kamu tetap ingat alasan saat mulai lelah atau kehilangan arah.::Relics are up to 3 precious things you want to protect to remind you why you keep going when tired or lost.
gate_yes::Sudah::Yes, I have
gate_no::Belum::Not yet
lb_gate_skip::Nggak apa-apa, pelan-pelan aja. Jalani dulu quest harianmu, isi LABOS kapan pun kamu udah nemu.::No worries, take your time. Focus on your daily quests first and set your LABOS whenever you find it.
rl_gate_skip::Nggak apa-apa. Kamu bisa isi Relic kapan aja pas udah nemu hal yang pengin dijaga.::No worries. You can fill in your Relic anytime once you find what you want to protect.
rt_set_labos::Tetapkan LABOS::Set LABOS
rt_relik_t::Relic::Relic
rt_relik_slot::Slot Relic {0} (kosong)::Relic Slot {0} (empty)
rt_add_relik::Isi Relic::Add Relic
rl_new::Relic baru::New Relic
rl_edit::Ubah Relic::Edit Relic
rl_name::Nama Relic::Relic name
rl_ph::Contoh: Kesehatan jiwa dan raga, keluarga, atau iman::e.g. Mental and physical health, family, or faith
rl_alasan::Alasan terdalam: mengapa hal ini begitu berharga bagimu?::Deepest reason: why does this matter so much to you?
rl_jaga::Yang dijaga agar tetap utuh::What is kept whole
rl_need::Isi nama Relic dulu.::Enter the Relic name first.
rl_max::Maksimal 3 Relic aktif.::Maximum 3 active Relics.
rl_saved::Relic tersimpan.::Relic saved.
rl_delq::Hapus Relic ini? Tautan quest ke Relic ini akan dilepas.::Delete this Relic? Quest links to this Relic will be cleared.
rl_deleted::Relic dihapus.::Relic deleted.
ex_show::Lihat contoh lengkap::See full examples
ex_hide::Tutup contoh::Hide examples
lb_ex1_t::Selesai dengan diri sendiri::Be at peace with myself
lb_ex1_w::Capek rasanya kalau tiap hari masih kebawa pikiran soal hal-hal yang sudah lewat atau sibuk ngukur diri pakai standar orang lain. Aku cuma pengin bisa nerima diriku apa adanya.::It's exhausting to carry the past every day or keep measuring myself by other people's standards. I just want to accept myself as I am.
lb_ex1_s::Bisa duduk sendirian tanpa ngerasa gelisah, nggak gampang kepancing emosi, dan tidur malam dengan kepala yang ringan.::Able to sit alone without feeling restless, not easily triggered, and fall asleep with a clear head.
lb_ex2_t::Lepas dari kebiasaan buruk::Break free from bad habits
lb_ex2_w::Sudah terlalu banyak waktu dan tenaga yang kebuang cuma gara-gara kebiasaan menunda dan begadang. Tiap bangun kesiangan rasanya selalu nyesel sendiri.::Too much time and energy have been wasted on procrastinating and staying up late. Every time I wake up late, I end up regretting it.
lb_ex2_s::Bangun pagi dengan badan segar, kerjaan kelar tepat waktu tanpa sistem kebut semalam, dan aku bisa ngendaliin waktuku sendiri.::Wake up feeling refreshed, finish work on time without last-minute cramming, and stay in control of my own time.
lb_ex3_t::Mandiri finansial::Financial independence
lb_ex3_w::Nggak mau terus-terusan panik tiap ada kebutuhan mendadak, dan pengin mulai bisa bantu orang tua tanpa harus mikir dua kali.::I don't want to panic every time an urgent expense comes up, and I want to start helping my parents without thinking twice.
lb_ex3_s::Punya pegangan dana darurat yang cukup, pengeluaran bulanan aman terkendali, dan nggak bergantung sama siapa pun.::Have a solid emergency fund, keep monthly spending under control, and not depend on anyone.
rl_ex1_t::Kesehatan jiwa dan raga::Mental and physical health
rl_ex1_w::Percuma ngejar macam-macam kalau ujung-ujungnya badan tumbang atau kepala stres terus. Kalau aku sakit, semua rencana juga ikut berhenti.::There's no point chasing big goals if my body breaks down or my mind stays constantly burned out. If I get sick, every plan stops too.
rl_ex2_t::Keluarga::Family
rl_ex2_w::Sebenarnya aku kerja keras juga buat mereka. Jangan sampai gara-gara terlalu sibuk ngejar target, aku malah nggak pernah ada waktu buat ngobrol atau nemenin mereka di rumah.::I'm working hard for them anyway. I don't want chasing targets to steal my time to talk or simply be present with them at home.
rl_ex3_t::Iman::Faith
rl_ex3_w::Biar sesibuk atau seberat apa pun keadaannya, aku tetap punya pegangan yang lurus—nggak asal ambil jalan pintas dan hati tetap tenang.::No matter how busy or tough things get, I want to keep a steady compass—never taking shady shortcuts and keeping my heart grounded.
tt_lbl::Terhubung ke (opsional — tidak memengaruhi koin)::Linked to (optional — does not affect coins)
tt_hint::Tautkan ke LABOS jika quest ini langkah menuju tujuan besarmu, atau ke Relic jika untuk menjaga hal berharga—supaya kamu tetap ingat alasan dan arahmu. Biarkan Mandiri jika tidak terkait keduanya.::Link to LABOS if this quest moves you toward your big goal, or to a Relic if it protects what matters—so you remember your reason and direction. Leave it Standalone if neither applies.
tt_mandiri::Mandiri (tanpa tautan)::Standalone (no link)
tt_labos::LABOS::LABOS
tt_relik::Relic::Relic
hdr_relik::RELIC::RELIC
ch_sum::{0} Bos · {1} Mini Bos · {2} Relic::{0} Bosses · {1} Mini Bosses · {2} Relics
hz_daily::Daily Quest::Daily Quest
hz_yest_btn::Kemarin::Yesterday
hz_today_btn::Hari ini::Today
hz_yest_note::Mode kemarin ({0}): ceklist item yang terlupa. Koin tetap cair (maks. 5 prioritas); bonus streak hanya aktif jika kemarin ada Monster tuntas.::Yesterday mode ({0}): check off missed items. Coins still apply (max 5 priorities); streak bonus only applies if a Monster was completed yesterday.
hz_noit::Belum ada langkah di Daily Quest ini.::No steps in this Daily Quest yet.
hz_nod::Belum ada Daily Quest.::No Daily Quest yet.
hz_newd::Buat Daily Quest::Create Daily Quest
hz_open::Buka di Quest::Open in Quest
hz_boss::Fokus Bos Utama::Main Boss Focus
hz_next::Langkah terdekat::Next steps
hz_nost::Semua langkah di sini sudah tercentang.::All steps here are checked.
hz_nost0::Belum ada langkah di Bos ini.::No steps in this Boss yet.
hz_nob::Belum ada Bos aktif.::No active Boss yet.
hz_newb::Buat Bos::Create Boss
hz_newm::+ Monster::+ Monster
hz_monster::Monster Mandiri::Standalone Monsters
hz_nomon::Belum ada Monster mandiri aktif.::No active standalone Monsters yet.
atur::Atur::Arrange
atur_done::Selesai::Done
q_each2::Koin Monster = menit aktif × pengali kesulitan (tanpa batas durasi; mendukung hitungan mundur & hitungan naik).::Monster coins = active minutes × difficulty multiplier (no duration cap; supports countdown & count-up).
q_dly::Prioritas ★ (maks. 5) bernilai 20 koin; lainnya 1 koin.::Priority ★ (max 5) gives 20 coins; others give 1 coin.
q_lock::Menit dan kesulitan terkunci karena Bos/Mini Bos ini sudah dikerjakan.::Minutes and difficulty are locked because this Boss/Mini Boss has started.
d_min::mnt::min
df_easy::Mudah ×1::Easy ×1
df_medium::Sedang ×1,5::Medium ×1.5
df_hard::Sulit ×2::Hard ×2
dq_val::Koin Daily::Daily coins
star_on::Prioritas hari ini (ketuk untuk lepas)::Today's priority (tap to remove)
star_off::Jadikan prioritas::Make priority
star_max::Maksimal 5 Daily prioritas.::At most 5 priority Dailies.
st_wait::Bonus streak menunggu 1 Monster tuntas hari ini.::Streak bonus is waiting for 1 completed Monster today.
st_now::Streak aktif: +{0}% untuk Daily prioritas.::Streak active: +{0}% on priority Dailies.
st_bonus::Bonus streak: ::Streak bonus: 
cl_bonus::Bonus Mini Bos: ::Mini Boss bonus: 
cl_div::Dividen Bos: ::Boss dividend: 
cl_esc::Konfirmasi kewajaran koin tertahan::Held coins confirmed
r_bonus::Tulis satu kalimat refleksi untuk mencairkan bonus +{0} koin.::Write one reflection sentence to release the +{0} coin bonus.
r_need::Satu kalimat refleksi diperlukan untuk bonus.::One reflection sentence is needed for the bonus.
r_claim::Cairkan bonus +{0} (tulis refleksi)::Release +{0} bonus (write reflection)
r_paid::Bonus +{0} koin cair.::Bonus +{0} coins released.
r_div::Dividen Bos +{0} koin cair.::Boss dividend +{0} coins released.
gm_kurs::Kurs GM (koin per menit hiburan, 2–5)::GM rate (coins per minute of rest, 2–5)
gm_min::Durasi hadiah (menit, maks 480)::Reward duration (minutes, max 480)
gm_formula::Harga dasar = menit × kurs × 1,25 bila lebih dari 60 menit. GM tidak mengetik harga.::Base price = minutes × rate × 1.25 if over 60 minutes. The GM does not type prices.
gm_cur::Kurs aktif {0}:1::Active rate {0}:1
gm_pend::Perubahan terjadwal, berlaku {0}.::Scheduled change, effective {0}.
gm_minerr::Durasi hadiah harus bilangan bulat 1–480 menit.::Reward duration must be a whole number from 1 to 480 minutes.
gm_scheduled::Perubahan disimpan dan dikunci selama 14 hari.::Changes saved and locked for 14 days.
s_min::{0} menit::{0} min
s_infl::Penyesuaian harga mingguan +{0}% (saldo rata-rata setara {1} hari pendapatan), terkunci sampai Minggu malam.::Weekly price adjustment +{0}% (average balance equals {1} days of earnings), locked until Sunday night.
show_more::Tampilkan lebih banyak ({0} lagi)::Show more ({0} left)
sy_cut::(Catatan yang lebih lama, {0} buah, dipotong agar teks tidak melebihi batas input aplikasi AI.)::(Older notes, {0} in total, were left out so the text stays within AI app input limits.)
sy_labos::LABOS AKTIF::ACTIVE LABOS
sy_relik::RELIC AKTIF::ACTIVE RELICS
sy_mon::Monster selesai bulan ini: {0}::Monsters completed this month: {0}
sy_qcut::(Quest yang lebih lama, {0} buah, dipotong agar teks tidak melebihi batas input aplikasi AI.)::(Older quests, {0} in total, were left out so the text stays within AI app input limits.)
sy_mon_h::MONSTER DIKALAHKAN::MONSTERS DEFEATED
sy_mon_none::Belum ada monster selesai bulan ini.::No monsters completed this month.
sy_mon_unnamed::(Nama monster tidak tercatat × {0})::(Monster name not recorded × {0})
sy_rewards::HADIAH DIBELI::REWARDS BOUGHT
sy_rewards1::Hadiah dibeli: {0}::Rewards bought: {0}
st_dl_md::Unduh .md::Download .md
st_share::Bagikan / Kirim::Share / Send
st_dl_ok::File Markdown berhasil diunduh.::Markdown file downloaded.
st_share_fb::Berbagi langsung tidak didukung di perangkat ini. Teks sudah disalin — tekan Unduh .md lalu kirim manual jika perlu.::Direct sharing is not supported on this device. Text copied — click Download .md to send manually if needed.
st_share_fail::Berbagi tidak didukung. Tekan Unduh .md lalu kirim file secara manual.::Sharing is not supported. Click Download .md and send the file manually.
trimmed::Penyimpanan penuh: riwayat lama dipangkas.::Storage was full: old history was trimmed.
bk_dot::Perlu cadangan data::Backup needed
chk_paid::Koin item ini sudah cair dan tidak dihitung lagi.::This item's coins were already paid and are not counted again.
cl_unchk::Batal centang: ::Unchecked: 
cl_unchk_st::Batal bonus streak: ::Streak bonus reverted: 
fs_back::← Kembali::← Back
fs_bos_new::Bos baru::New Boss
fs_bos_edit::Ubah Bos::Edit Boss
fs_mini_new::Mini Bos baru::New Mini Boss
fs_mini_edit::Ubah Mini Bos::Edit Mini Boss
fs_daily_new::Daily Quest baru::New Daily Quest
fs_daily_edit::Ubah Daily Quest::Edit Daily Quest
fs_steps::Langkah awal::Initial steps
fs_stepsp::Satu per baris (opsional). Contoh: Olahraga 15 menit, rapikan meja, atau baca buku::One per line (optional). e.g. 15-min workout, tidy desk, or read a book
fs_stepsn::Tiap langkah dimulai dari 15 menit, mudah. Ubah menit dan kesulitannya lewat tombol Atur di kartu.::Each step starts at 15 minutes, easy. Change minutes and difficulty with the Arrange button on the card.
fs_stepsd::Tiap langkah bernilai 1 koin, atau 20 koin jika ditandai prioritas ★ (maks. 5).::Each step gives 1 coin, or 20 coins if marked as priority ★ (max 5).
q_add_mini::+ Mini Bos::+ Mini Boss
q_add_elite::+ Elite::+ Elite
q_add_mon::+ Monster::+ Monster
q_ph_bos::Tambah Mini Bos cepat::Quick-add Mini Boss
q_ph_mini::Tambah Elite Monster cepat::Quick-add Elite Monster
q_ph_elite::Tambah Monster cepat::Quick-add Monster
f_parent_mini::Bagian dari Bos (opsional)::Part of a Boss (optional)
f_parent_elite::Bagian dari Mini Bos (opsional)::Part of a Mini Boss (optional)
f_parent_monster::Bagian dari wadah (Bos / Mini Bos / Elite, opsional)::Part of a container (Boss / Mini Boss / Elite, optional)
fs_steps_bos::Mini Bos awal::Initial Mini Bosses
fs_stepsp_bos::Satu per baris (opsional). Contoh: Riset awal, susun rencana, atau uji coba::One per line (optional). e.g. Initial research, draft plan, or prototype
fs_stepsn_bos::Bos cocok untuk proyek jangka panjang (minimal 1 bulan, tanpa batas maksimal). Tiap baris di atas akan dibuat sebagai Mini Bos di dalamnya.::Bosses fit long-term projects (at least 1 month, with no upper limit). Each line above will be created as a Mini Boss inside it.
fs_steps_mini::Elite Monster awal::Initial Elite Monsters
fs_stepsp_mini::Satu per baris (opsional). Contoh: Siapkan bahan, buat draf, atau rapikan detail::One per line (optional). e.g. Gather materials, make a draft, or refine details
fs_stepsn_mini::Mini Bos cocok untuk tahap utama yang selesai dalam 1–3 minggu. Tiap baris akan dibuat sebagai Elite Monster di dalamnya.::Mini Bosses fit key milestones completed within 1–3 weeks. Each line will be created as an Elite Monster inside it.
fs_steps_elite::Monster awal::Initial Monsters
fs_stepsp_elite::Satu per baris (opsional). Contoh: Kerjakan 15 menit, rapikan catatan, atau latihan singkat::One per line (optional). e.g. Work for 15 mins, organize notes, or short practice
fs_stepsn_elite::Elite Monster cocok untuk target fokus 1–3 hari. Tiap baris dimulai sebagai Monster di dalamnya.::Elite Monsters fit 1–3 day focus targets. Each line starts as a Monster inside it.
hn_note::Catatan::Notes
app_update_msg::Muat ulang untuk memperbarui::Reload to update
app_update_btn::Muat ulang::Reload
bns_min_dur::Durasi di bawah ambang minimal ({0}/{1} menit)::Duration below minimum threshold ({0}/{1} min)
bns_wait_days::masa kerja {0} dari {1} hari::work span {0} of {1} days
bns_wait_prereq::prasyarat belum tuntas::prerequisites not completed
bns_wait_refl::refleksi belum ditulis::reflection not written yet
bns_wait_msg::Bonus menunggu: {0}::Bonus waiting: {0}
s_infl_v2::Penyesuaian harga +{0}% (RL {1})::Price adjustment +{0}% (RL {1})
s_eval_next::Evaluasi berikutnya dalam {0} hari aktif.::Next evaluation in {0} active days.
s_info_tgl::Info inflasi::Inflation info
s_kurs_advice::Saldo mengendap cukup tinggi. Naikkan kurs dari {0}:1 ke {1}:1?::Idle balance is quite high. Raise rate from {0}:1 to {1}:1?
s_kurs_accept::Naikkan ke {0}:1::Raise to {0}:1
s_kurs_dismiss::Nanti saja::Not now
s_kurs_updated::Kurs diperbarui ke {0}:1.::Rate updated to {0}:1.
gm_kurs2_warn::Kurs {0}:1 berarti sekitar {0} menit kerja memberi 1 menit istirahat (rasio kerja:istirahat {0}:1).::Rate {0}:1 means about {0} minutes of work grants 1 minute of rest (work:rest ratio {0}:1).
m_start::Mulai::Start
m_resume::Lanjutkan::Resume
m_paused_rem::Sisa {0}::Left {0}
m_pick_title::Mulai Sesi Fokus::Start Focus Session
m_pick_sub::Pilih Mulai Fokus untuk hitung mundur sesuai durasi yang kamu atur (bebas tanpa batas maksimal, bisa 2 jam lebih), atau Langsung Mulai untuk mode hitung naik tanpa target durasi.::Choose Start Focus for a countdown using your chosen duration (no maximum limit, even 2+ hours), or Start Without a Timer for count-up mode with no time target.
m_pick_min::Durasi fokus::Focus duration
m_pick_custom::Atau masukkan durasi kustom (menit)::Or enter a custom duration (minutes)
m_pick_dif::Tingkat kesulitan::Difficulty
m_pick_go::Mulai Fokus::Start Focus
m_pick_free_start::Langsung Mulai::Start Without a Timer
f_monster_later::Durasi (bebas tanpa batas maksimal, termasuk 2 jam+) dan tingkat kesulitan dipilih saat sesi fokus dimulai—bisa hitungan mundur atau hitungan naik.::Duration (no maximum limit, including 2+ hours) and difficulty are chosen when starting a focus session—supports both countdown and count-up.
pomo_pause::Jeda::Pause
pomo_resume::Lanjut::Resume
pomo_later::Lanjut Nanti::Continue Later
pomo_paused_lbl::Dijeda::Paused
pomo_countup::Stopwatch::Stopwatch
pomo_finish_now::Langsung Selesai::Finish Now
pomo_finish_short::Durasi aktif belum mencapai 1 menit, jadi koin yang didapat 0. Tetap selesaikan Monster ini?::Active time is under 1 minute, so no coins will be earned. Finish this Monster anyway?
m_paused_elapsed::Waktu aktif {0}::Active time {0}
pomo_done::Sesi fokus selesai! +{0} koin::Focus session complete! +{0} coins
pomo_done_title::Sesi Selesai!::Session Complete!
pomo_ok::Selesai::Done
nav_add_child::+ Tambah::+ Add
nav_children::Daftar isi::Contents
home_add_m::Tambah Monster mandiri::Add standalone Monster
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
acc_logout_confirm::State akun akan disimpan dan cache aktif dibersihkan untuk kembali ke Mode Tamu. Lanjutkan?::Your account state will be saved and the active cache cleared to return to Guest Mode. Continue?
acc_logout_done::Keluar. Perangkat kembali ke Mode Tamu bersih.::Signed out. This device is back in a clean Guest Mode.
acc_login_error::Login akun gagal. Coba lagi setelah layanan tersedia.::Account sign-in failed. Try again when the service is available.
acc_sync_failed::Sinkronisasi gagal; state lokal tetap disimpan.::Sync failed; local state remains saved.
acc_sync_failed_detail::Sinkronisasi gagal; state lokal tetap disimpan. Detail: {0}::Sync failed; local state remains saved. Details: {0}
acc_sync_error_label::Detail sinkronisasi terakhir: {0}::Last sync error: {0}
acc_sync_relogin::Sesi login kedaluwarsa atau tidak valid. Coba sinkronkan lagi atau login ulang.::The login session expired or is invalid. Try syncing again or sign in again.
acc_sync_network::Tidak dapat terhubung ke server. Periksa koneksi internet.::Could not reach the server. Check your internet connection.
acc_sync_http::HTTP {0} {1}::HTTP {0} {1}
acc_sync_code::Kode: {0}::Code: {0}
acc_sync_unknown::Server tidak memberikan detail tambahan.::The server provided no additional details.
acc_sync_done::Sinkronisasi selesai.::Sync complete.
acc_sync_guest::Sinkronisasi memerlukan akun yang terhubung.::Sync requires a connected account.
acc_oauth_unavailable::Google OAuth belum dikonfigurasi. Data offline tetap tersedia.::Google OAuth is not configured yet. Offline data remains available.
acc_conflict_title::Pilih data akun::Choose account data
acc_conflict_message::Data akun yang tersimpan sudah ada. Gabungkan data tamu tanpa menjumlahkan saldo koin (untuk mencegah duplikasi), atau ganti dengan data akun.::Saved account data already exists. Merge guest data without adding coin balances (to avoid duplicates), or replace it with account data.
acc_merge::Gabungkan data tamu::Merge guest data
acc_replace::Gunakan data akun::Use account data
acc_premium_title::BTLB Lifetime Premium ($3.00 USD)::BTLB Lifetime Premium ($3.00 USD)
acc_premium_active::Lifetime Premium Aktif::Lifetime Premium Active
acc_buy_premium::Beli Lifetime Premium (\${0} USD)::Buy Lifetime Premium (\${0} USD)
acc_check_premium::Periksa Status Pembayaran::Check Payment Status
acc_checkout_preparing::Halaman pembayaran global sedang disiapkan. Silakan coba lagi nanti.::Global checkout page is being prepared. Please try again later.
acc_checkout_verifying::Memverifikasi pembayaran...::Verifying payment...
acc_premium_unlocked::Lifetime Premium aktif! Fitur Premium telah dibuka.::Lifetime Premium active! Premium features are now unlocked.
acc_premium_pending::Pembayaran belum terdeteksi. Coba periksa lagi setelah pembayaran selesai.::Payment not detected yet. Check again after completing payment.
acc_premium_login_req::Masuk dengan Google terlebih dahulu untuk membeli Lifetime Premium.::Sign in with Google first to buy Lifetime Premium.
acc_base_price::Harga dasar: \${0} USD::Base price: \${0} USD
acc_ws_record::Rekor WS Mingguan: {0}::Best Weekly WS: {0}
acc_discount::Diskon aktif: {0}%::Active discount: {0}%
acc_price::Harga Lifetime: \${0} USD::Lifetime price: \${0} USD
acc_calendar::Sinkronisasi & Pengingat Otomatis Google Calendar::Google Calendar Sync & Automatic Reminders
acc_calendar_locked::Terkunci untuk akun gratis. Siap diaktifkan untuk akun Premium.::Locked for free accounts. Ready to enable for Premium accounts.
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
acc_push_title::Notifikasi Push Latar Belakang::Background Push Notifications
acc_push_desc::Terima pengingat jadwal & tenggat meskipun aplikasi sedang ditutup.::Receive schedule & deadline reminders even when the app is closed.
acc_push_enable::Aktifkan Notifikasi Push::Enable Push Notifications
acc_push_test::Tes Notifikasi::Test Notification
acc_push_enabled::Notifikasi Push latar belakang aktif.::Background Push notifications enabled.
acc_push_missing_vapid::Kunci VAPID Web Push belum dikonfigurasi.::Web Push VAPID key is not configured yet.
acc_push_unsupported::Perangkat atau browser ini belum mendukung Web Push.::This device or browser does not support Web Push.
acc_push_failed::Gagal mengaktifkan notifikasi Push.::Failed to enable Push notifications.
acc_push_test_body::Pengingat BTLB siap digunakan di perangkat ini.::BTLB reminders are ready on this device.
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
cal_lock_t::Kalender Premium::Premium Calendar
cal_lock_d::Buka Kalender bulanan, Event, Tenggat waktu Quest, Monster berulang, dan pengingat otomatis.::Unlock monthly Calendar, Events, Quest deadlines, recurring Monsters, and automatic reminders.
cal_lock_ws::Harga Anda: \${0} USD (diskon Win Streak {1}%).::Your price: \${0} USD ({1}% Win Streak discount).
cal_go_shop::Buka Shop::Open Shop
cal_go_prem::Buka Lifetime Premium::Unlock Lifetime Premium
cal_prem_badge::Premium::Premium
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
cal_ev_to_mon::Jadikan Monster::Make Monster
cal_ev_converted::Event diubah menjadi Monster.::Event converted to Monster.
cal_mon_to_ev::Jadikan Event::Make Event
cal_mon_converted::Monster diubah menjadi Event.::Monster converted to Event.
rec_ev_title::Jadikan Event::Make Event
rec_ev_msg::Monster ini bagian dari rangkaian berulang. Ubah hanya tanggal ini atau semua jadwal beruntun menjadi Event?::This Monster is part of a recurring series. Convert only this date or all recurring schedules to Event?
rec_edit_title::Ubah Jadwal Berulang::Edit Recurring Schedule
rec_edit_msg::Terapkan perubahan ini untuk tanggal ini saja atau semua jadwal beruntun?::Apply these changes to this date only or all recurring schedules?
rec_del_title::Hapus Jadwal Berulang::Delete Recurring Schedule
rec_del_msg::Hapus hanya tanggal ini atau semua jadwal beruntun?::Delete only this date or all recurring schedules?
rec_only_this::Hanya tanggal ini::Only this date
rec_all_series::Semua jadwal beruntun::All recurring schedules
rec_mon_title::Jadikan Monster::Make Monster
rec_mon_msg::Event ini bagian dari rangkaian berulang. Ubah hanya event ini atau semua event beruntun?::This event is part of a recurring series. Convert only this event or all recurring events?
rec_mon_one::Hanya event ini::Only this event
rec_mon_all::Semua event beruntun::All recurring events
rem_none::Tidak ada::None
rem_0::Saat waktu mulai::At start time
rem_10::10 menit sebelumnya::10 minutes before
rem_30::30 menit sebelumnya::30 minutes before
rem_60::1 jam sebelumnya::1 hour before
qs_sec::Jadwal, Tenggat & Pengulangan::Schedule, Deadline & Recurrence
qs_lock_msg::Fitur jadwal, tenggat, dan pengulangan tersedia untuk akun Premium.::Scheduling, deadlines, and recurrence are available for Premium accounts.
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
hz_agenda_empty::Belum ada agenda atau tenggat terdekat.::No upcoming agenda or deadlines yet.
lb_edit_btn::Edit LABOS::Edit LABOS
ch_reason_lbl::Alasan Diganti::Reason for Replacement
ch_reason_ph::Tulis alasan mengapa babak ini diganti...::Write the reason why this chapter was replaced...
ch_story_btn::Cerita::Story
ch_dlg_story::Cerita Babak Hidup::Life Chapter Story
ch_sy_title::Cerita Babak: {0}::Chapter Story: {0}
ch_sy_prompt_head::Berikut adalah rangkuman perjalanan satu Babak Hidup (LABOS) untuk dituliskan menjadi refleksi naratif AI:::The following is a summary of a Life Chapter (LABOS) journey to be written into an AI narrative reflection:
ch_sy_period::Rentang Waktu::Time Range
ch_sy_refl_label::Refleksi Penutup / Alasan Diganti::Closing Reflection / Reason for Replacement
ch_sy_relik_hist::Riwayat Relic::Relic History
ch_sy_status_start::Mulai babak::Started chapter
ch_sy_status_comp::Babak tercapai::Chapter achieved
ch_sy_status_arch::Babak diganti::Chapter replaced
ch_sy_relik_add::Tambah::Added
ch_sy_relik_edit::Ubah::Edited
ch_sy_relik_del::Hapus::Deleted
ch_ep_bos::Bos::Bosses
ch_ep_mini::Mini Bos::Mini Bosses
ch_ep_relik::Relic::Relics
ch_refl_lbl::Refleksi Penutup::Closing Reflection
ch_ed_title::Edit Arsip Babak Hidup::Edit Archived Chapter
ch_ed_name::Judul Babak::Chapter Title
ch_ed_why::Deskripsi / Alasan::Description / Why
ch_ed_scene::Target / Gambaran Masa Depan::Target / Future Scene
ch_ed_refl::Refleksi penutup (opsional)::Closing reflection (optional)
ch_ed_refl_ph::Tulis refleksi singkat tentang babak ini...::Write a brief reflection about this chapter...
ch_title_req::Judul babak wajib diisi.::Chapter title is required.
ch_saved::Arsip babak diperbarui.::Archived chapter updated.
ch_del_q::Hapus arsip babak "{0}"? Quest dan Relic tidak akan ikut terhapus.::Delete archived chapter "{0}"? Quests and Relics will not be deleted.
ch_deleted::Arsip babak dihapus.::Archived chapter deleted.
lb_swap_note::Catatan: Babak saat ini akan diarsipkan sebagai "Diganti" (tidak dihapus). Hanya satu babak yang bisa aktif.::Note: The current chapter will be archived as "Replaced" (not deleted). Only one chapter can be active.
hz_agenda_open::Buka Kalender::Open Calendar
hz_agenda_lock::Kelola Event, Tenggat Quest, dan Monster berulang dari Beranda dengan akun Premium.::Manage Events, Quest Deadlines, and recurring Monsters from Home with a Premium account.
rem_fire::Pengingat: {0} ({1})::Reminder: {0} ({1})
rem_denied::Izin notifikasi ditolak. Aktifkan notifikasi di pengaturan perangkat agar pengingat muncul.::Notification permission denied. Enable notifications in device settings so reminders appear.
`.trim().split('\n').forEach(r=>{const[k,a,b]=r.split('::');L.id[k]=a;L.en[k]=b??a});return L})();
