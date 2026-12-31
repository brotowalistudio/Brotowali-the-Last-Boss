// @tugas: Versi aplikasi, versi skema data, dan konfigurasi runtime global
const APP_VERSION = '1.2.0';
const APP_VERSION_CODE = 13;
const VERSION_CHECK_URL = (typeof window !== 'undefined' && typeof window.Capacitor?.isNativePlatform === 'function' && window.Capacitor.isNativePlatform())
  ? 'https://brotowali-the-last-boss.btlbt.workers.dev/app/version.json'
  : './version.json';
const SCHEMA_VERSION = 2;
const KEY = 'labos.v1', OLD_KEY = 'rasagame.v1', LOCK_DAYS = 14; // data lama di rasagame.v1 dimigrasi otomatis ke labos.v1 (kunci lama tidak dihapus)
const SPEC_FLAGS = Object.freeze({
  CAL_MODE: 'hybrid_smart_timeline',
  NAV_MODE: 'hybrid',
  PROFILE_PHOTO_SYNC_MODE: 'google_or_preset',
  WEB_PUSH_ENABLED: false,
  CONTENT_PHOTO_CLOUD_SYNC: false,
  GCAL_ACCESS_MODE: 'paid_separate',
  PAYMENT_PROVIDER: 'polar_usd',
  WIN_STREAK_DISCOUNT_TARGET: 'gcal_addon',
  TARGET_PLATFORM: 'web_and_apk',
  petChat: false
});
