// @tugas: Inisialisasi, migrasi state, dan pemuatan awal aplikasi
// Memuat dan memigrasikan state sebelum render; kegagalan masuk mode pemulihan tanpa menimpa data.
async function boot() {
  if (booting) return;
  booting = true; storageReady = false;
  try {
    const idb = await BTLBDB.open();
    if (idb && typeof idb.addEventListener === 'function') {
      idb.addEventListener('versionchange', () => markAppOutdated(), { once: true });
      idb.addEventListener('close', () => markAppOutdated(), { once: true })
    }
    let stored = await BTLBDB.loadState();

    // Sebelum S = fix(mg(stored)): periksa apakah state tersimpan perlu dinaikkan ke skema saat ini
    if (stored && typeof stored === 'object' && !Array.isArray(stored)) {
      const currentVersion = Number(stored.v === undefined ? 1 : stored.v);
      if (!Number.isInteger(currentVersion) || currentVersion < 1 || currentVersion > SCHEMA_VERSION) {
        throw new Error(`Versi skema state tersimpan tidak didukung: ${stored.v}.`);
      }
      if (currentVersion < SCHEMA_VERSION) {
        // Transaksi atomik tunggal:
        // simpan salinan state ke 'snapshot-migrasi' -> jalankan pipeline migrasi -> simpan hasil ke 'app_state'
        stored = await BTLBDB.atomicUpdate(rawState => migrasiState(rawState));
      }
    } else if (stored == null) {
      // User baru di IndexedDB: lewati migrasi IndexedDB; cek legacy localStorage bila ada, lalu lanjut jalur normal
      const legacy = readLegacyRaw();
      if (legacy) {
        const legacyVersion = Number(legacy.v === undefined ? 1 : legacy.v);
        if (!Number.isInteger(legacyVersion) || legacyVersion < 1 || legacyVersion > SCHEMA_VERSION) {
          throw new Error(`Versi skema state lama tidak didukung: ${legacy.v}.`);
        }
        const initial = legacyVersion < SCHEMA_VERSION
          ? migrasiState(legacy)
          : fix(mg(legacy));
        await BTLBDB.putState(JSON.parse(JSON.stringify(initial)));
        stored = initial;
      }
    } else {
      throw new Error('Data tersimpan di IndexedDB tidak valid.');
    }

    S = fix(mg(stored));
    S = isiUlangJejakTahunan(S);
    const hasRealData = typeof hasData === 'function' && hasData({ ...S, prefs: { ...(S.prefs || {}), tutSeen: [] } });
    if (typeof isLangChosen === 'function' && !isLangChosen() && (Boolean(S.ownerUid) || hasRealData)) {
      if (typeof markLangChosen === 'function') markLangChosen();
    }

    const stale = await BTLBDB.photoKeys(S.ownerUid || null) || [];
    storageReady = true; bootFailed = false;
    clearStorageFailure('state');
    applyTheme(); dailyReset(); render();
    if (typeof QuickPet !== 'undefined' && typeof QuickPet.init === 'function') { QuickPet.init(); QuickPet.syncVisibility(); }
    if (typeof checkDueReminders === 'function') checkDueReminders();
    if (typeof reconcileReminders === 'function') reconcileReminders();
    if (typeof syncCalendarIfReady === 'function') syncCalendarIfReady();
    if (typeof maybePromptStalePause === 'function') maybePromptStalePause();
    dropPhotos(stale.filter(id => !allPhotoIds(S).has(id))); // hanya foto yang sudah ada sebelum render, agar unggahan baru tidak terhapus
    if (corrupt) toast(tx('corrupt'));
  } catch (e) {
    storageReady = false; bootFailed = true; storageFailed = true;
    reportStorageFailure(e, 'db_failed', true, 'state');
    render();
  } finally {
    booting = false;
    if (bootFailed) render();
    window.dispatchEvent(new Event('btlb:boot-complete'));
  }
}
boot().catch(e => {
  storageReady = false; bootFailed = true; storageFailed = true;
  reportStorageFailure(e, 'db_failed', true, 'state');
  render();
});
// Menjalankan reset harian sebelum sinkronisasi dan dialog jeda saat aplikasi kembali aktif.
function handleAppResumeReset() {
  if (storageReady && !appOutdated && ((typeof dailyReset === 'function' && dailyReset()) || (typeof pendingBackgroundRender !== 'undefined' && pendingBackgroundRender))) render({ background: true });
  if (typeof QuickPet !== 'undefined' && typeof QuickPet.syncVisibility === 'function') QuickPet.syncVisibility();
}
document.addEventListener('visibilitychange', () => {
  if (!document.hidden && storageReady) {
    handleAppResumeReset();
    if (typeof AccountManager !== 'undefined' && typeof AccountManager.checkForCloudUpdate === 'function') AccountManager.checkForCloudUpdate().catch(() => {});
    if (typeof syncCalendarIfReady === 'function') syncCalendarIfReady({ cooldownMs: 2500 });
    if (typeof maybePromptStalePause === 'function') maybePromptStalePause();
  }
});
window.addEventListener('focus', () => {
  if (storageReady && !document.hidden) {
    handleAppResumeReset();
    if (typeof AccountManager !== 'undefined' && typeof AccountManager.checkForCloudUpdate === 'function') AccountManager.checkForCloudUpdate().catch(() => {});
  }
});
window.addEventListener('resume', () => {
  if (storageReady) {
    handleAppResumeReset();
    if (typeof AccountManager !== 'undefined' && typeof AccountManager.checkForCloudUpdate === 'function') AccountManager.checkForCloudUpdate().catch(() => {});
    if (typeof syncCalendarIfReady === 'function') syncCalendarIfReady({ cooldownMs: 2500 });
    if (typeof reconcileReminders === 'function') reconcileReminders();
    if (typeof maybePromptStalePause === 'function') maybePromptStalePause();
  }
});
setInterval(() => { if (storageReady && !appOutdated && (dailyReset() || (typeof pendingBackgroundRender !== 'undefined' && pendingBackgroundRender))) render({ background: true }) }, 60000); // cek pergantian hari jika tab dibiarkan terbuka lewat tengah malam