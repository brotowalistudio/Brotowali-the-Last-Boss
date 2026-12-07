// @tugas: Versi aplikasi, versi skema data, dan konfigurasi runtime global
const APP_VERSION = '0.4.0';
const SCHEMA_VERSION = 2;
const KEY = 'labos.v1', OLD_KEY = 'rasagame.v1', LOCK_DAYS = 14; // data lama di rasagame.v1 dimigrasi otomatis ke labos.v1 (kunci lama tidak dihapus)
