/* Penyimpanan tunggal BTLB: IndexedDB (state + foto), tanpa batas 5 MB localStorage. */
const BTLBDB = (() => {
  const NAME = 'BTLB_Database';
  const VERSION = 1; // PERTAHANKAN VERSI 1: hindari VersionError pada tab/SW lama
  const STATE_KEY = 'app_state';
  const SNAPSHOT_MIGRASI_KEY = 'snapshot-migrasi';
  const LEGACY_STATE_KEY = 'main'; // Kompatibilitas baca data v1 sebelum kunci beralih ke 'app_state'
  const ownerKey = uid => 'account-state:' + encodeURIComponent(uid);
  const photoKey = (id, uid) => uid ? 'account-photo:' + encodeURIComponent(uid) + ':' + id : id;
  const localMetaKey = (scope, key) => 'local-meta:' + encodeURIComponent(scope || 'guest') + ':' + encodeURIComponent(key);

  let db = null;
  let opening = null;

  const cloneValue = val => {
    if (typeof structuredClone === 'function') return structuredClone(val);
    return JSON.parse(JSON.stringify(val));
  };

  function open() {
    if (db) return Promise.resolve(db);
    if (opening) return opening;
    opening = new Promise((resolve, reject) => {
      const req = indexedDB.open(NAME, VERSION);
      req.onupgradeneeded = () => {
        const base = req.result;
        if (!base.objectStoreNames.contains('state')) base.createObjectStore('state');
        if (!base.objectStoreNames.contains('photos')) base.createObjectStore('photos');
      };
      req.onsuccess = () => {
        db = req.result;
        db.onversionchange = () => db.close();
        resolve(db);
      };
      req.onerror = () => {
        opening = null;
        reject(req.error);
      };
    });
    return opening;
  }

  function request(store, mode, fn) {
    const run = base => new Promise((resolve, reject) => {
      const tx = base.transaction(store, mode);
      let req;
      try {
        req = fn(tx.objectStore(store));
      } catch (err) {
        try { tx.abort(); } catch (_) {}
        reject(err);
        return;
      }
      tx.oncomplete = () => resolve(req ? req.result : undefined);
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error || new Error('Transaksi IndexedDB dibatalkan'));
    });
    return db ? run(db) : open().then(run);
  }

  // Membaca metadata lokal per scope dari store 'state' — input: scope, key — efek: hanya baca IndexedDB
  function getLocalMeta(scope, key) {
    if (typeof key !== 'string' || !key) {
      return Promise.reject(new TypeError('Kunci meta lokal harus string non-kosong'));
    }
    return request('state', 'readonly', store => store.get(localMetaKey(scope, key)))
      .then(result => (result === undefined ? null : result));
  }

  // Menyimpan metadata lokal per scope ke store 'state' — input: scope, key, value — efek: menulis atau menghapus entri IndexedDB
  function setLocalMeta(scope, key, value) {
    if (typeof key !== 'string' || !key) {
      return Promise.reject(new TypeError('Kunci meta lokal harus string non-kosong'));
    }
    if (value === undefined) return deleteLocalMeta(scope, key);
    return request('state', 'readwrite', store => store.put(cloneValue(value), localMetaKey(scope, key)));
  }

  // Menghapus metadata lokal per scope dari store 'state' — input: scope, key — efek: menghapus entri IndexedDB
  function deleteLocalMeta(scope, key) {
    if (typeof key !== 'string' || !key) {
      return Promise.reject(new TypeError('Kunci meta lokal harus string non-kosong'));
    }
    return request('state', 'readwrite', store => store.delete(localMetaKey(scope, key)));
  }

  // Membaca state aktif dari 'app_state' (fallback ke 'main' jika baru upgrade dari v1 lama)
  function loadState() {
    const run = base => new Promise((resolve, reject) => {
      const tx = base.transaction('state', 'readonly');
      const store = tx.objectStore('state');
      const reqActive = store.get(STATE_KEY);
      const reqLegacy = store.get(LEGACY_STATE_KEY);
      tx.oncomplete = () => {
        if (reqActive.result !== undefined) resolve(reqActive.result);
        else if (reqLegacy.result !== undefined) resolve(reqLegacy.result);
        else resolve(null);
      };
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error || new Error('Pembacaan state dibatalkan'));
    });
    return db ? run(db) : open().then(run);
  }

  function putState(data) {
    return request('state', 'readwrite', s => s.put(data, STATE_KEY));
  }

  // Menulis state aktif dan salinan owner akun dalam satu transaksi IndexedDB tanpa menaikkan versi DB.
  function persistState(data) {
    if (!data || typeof data !== 'object' || Array.isArray(data)) return Promise.reject(new TypeError('Invalid state'));
    return request('state', 'readwrite', s => {
      s.put(data, STATE_KEY);
      if (typeof data.ownerUid === 'string' && data.ownerUid) s.put(data, ownerKey(data.ownerUid));
    });
  }

  // Membaca state lokal yang dipartisi berdasarkan UID tanpa menyentuh state aktif.
  function loadOwnerState(uid) {
    if (typeof uid !== 'string' || !uid) return Promise.reject(new TypeError('Invalid owner UID'));
    return request('state', 'readonly', s => s.get(ownerKey(uid)));
  }

  // Menyimpan snapshot owner akun tanpa mengubah state aktif.
  function putOwnerState(uid, data) {
    if (typeof uid !== 'string' || !uid || !data || typeof data !== 'object' || Array.isArray(data)) {
      return Promise.reject(new TypeError('Invalid owner state'));
    }
    return request('state', 'readwrite', s => s.put(data, ownerKey(uid)));
  }

  // Menghapus snapshot lokal akun saat pengguna meminta penghapusan seluruh data perangkat.
  function deleteOwnerState(uid) {
    if (typeof uid !== 'string' || !uid) return Promise.reject(new TypeError('Invalid owner UID'));
    return request('state', 'readwrite', s => s.delete(ownerKey(uid)));
  }

  // Membaca salinan state awal yang disimpan sebelum migrasi.
  function getMigrationSnapshot() {
    return request('state', 'readonly', s => s.get(SNAPSHOT_MIGRASI_KEY));
  }

  // Transaksi atomik tunggal:
  // 1) Jika argumen pertama adalah fungsi mutator (mis. migrasiState):
  //    baca 'app_state' -> simpan structuredClone ke 'snapshot-migrasi' (jika belum ada) ->
  //    jalankan mutator pada klona -> simpan hasil ke 'app_state'.
  // 2) Jika argumen pertama adalah objek state langsung (mis. impor data):
  //    tulis state ke 'app_state' dan daftar foto ke 'photos' secara atomik.
  function atomicUpdate(stateOrMutator, photosOrOptions, maybeOptions) {
    const isMutator = typeof stateOrMutator === 'function';
    const photos = !isMutator && Array.isArray(photosOrOptions) ? photosOrOptions : [];
    const options = isMutator
      ? (photosOrOptions && typeof photosOrOptions === 'object' ? photosOrOptions : {})
      : (maybeOptions && typeof maybeOptions === 'object' ? maybeOptions : {});

    if (!isMutator) {
      if (!stateOrMutator || typeof stateOrMutator !== 'object' || Array.isArray(stateOrMutator)) {
        return Promise.reject(new TypeError('Invalid state'));
      }
      if (photosOrOptions !== undefined && !Array.isArray(photosOrOptions)) {
        return Promise.reject(new TypeError('Invalid photo entries'));
      }
      if (photos.some(entry => !Array.isArray(entry) || typeof entry[0] !== 'string' || !entry[0] || !(entry[1] instanceof Blob))) {
        return Promise.reject(new TypeError('Invalid photo entry'));
      }
    }

    const stores = (photos.length > 0 || options.replacePhotos === true) ? ['state', 'photos'] : ['state'];

    return open().then(base => new Promise((resolve, reject) => {
      const tx = base.transaction(stores, 'readwrite');
      const sStore = tx.objectStore('state');
      let resultState = isMutator ? undefined : stateOrMutator;
      let abortedByError = null;

      const failAndAbort = err => {
        abortedByError = err instanceof Error ? err : new Error(String(err));
        try { tx.abort(); } catch (_) {}
      };

      tx.oncomplete = () => resolve(resultState);
      tx.onerror = () => reject(abortedByError || tx.error);
      tx.onabort = () => reject(abortedByError || tx.error || new Error('Transaksi atomik dibatalkan'));

      if (isMutator) {
        const reqActive = sStore.get(STATE_KEY);
        const reqLegacy = sStore.get(LEGACY_STATE_KEY);
        const reqSnap = sStore.get(SNAPSHOT_MIGRASI_KEY);
        let pendingReads = 3;

        const onReadDone = () => {
          pendingReads -= 1;
          if (pendingReads > 0) return;

          try {
            const hasActiveKey = reqActive.result !== undefined;
            const currentRaw = hasActiveKey ? reqActive.result : reqLegacy.result;

            if (!currentRaw || typeof currentRaw !== 'object' || Array.isArray(currentRaw)) {
              throw new Error('Migrasi dibatalkan: data v1 tidak ditemukan atau rusak.');
            }

            // Salin state mentah dengan structuredClone sebelum dimutasi/dimigrasi
            const snapshotClone = cloneValue(currentRaw);
            const workingClone = cloneValue(currentRaw);

            // Jalankan mutator/migrasi (termasuk cekInvarianState) di dalam transaksi yang sama
            const nextState = stateOrMutator(workingClone);
            if (!nextState || typeof nextState !== 'object' || Array.isArray(nextState)) {
              throw new Error('Migrasi dibatalkan: hasil migrasi tidak valid.');
            }

            // Simpan ke 'snapshot-migrasi' HANYA jika belum ada agar salinan awal tetap utuh
            const snapshotExists = reqSnap.result !== undefined && reqSnap.result !== null;
            if (!snapshotExists && options.saveSnapshot !== false) {
              sStore.put(snapshotClone, SNAPSHOT_MIGRASI_KEY);
            }

            // Tulis hasil migrasi v2 ke kunci aktif 'app_state'
            sStore.put(nextState, STATE_KEY);

            // Bersihkan kunci lama 'main' bila data berasal dari fallback tersebut
            if (!hasActiveKey && reqLegacy.result !== undefined) {
              sStore.delete(LEGACY_STATE_KEY);
            }

            resultState = nextState;
          } catch (err) {
            failAndAbort(err);
          }
        };

        reqActive.onsuccess = onReadDone;
        reqLegacy.onsuccess = onReadDone;
        reqSnap.onsuccess = onReadDone;
        reqActive.onerror = () => failAndAbort(reqActive.error);
        reqLegacy.onerror = () => failAndAbort(reqLegacy.error);
        reqSnap.onerror = () => failAndAbort(reqSnap.error);
      } else {
        try {
          sStore.put(stateOrMutator, STATE_KEY);
          if (typeof stateOrMutator.ownerUid === 'string' && stateOrMutator.ownerUid) {
            sStore.put(stateOrMutator, ownerKey(stateOrMutator.ownerUid));
          }
          sStore.delete(LEGACY_STATE_KEY);
          if (options.replacePhotos === true || photos.length > 0) {
            const pStore = tx.objectStore('photos');
            if (options.replacePhotos === true) {
              const prefix=options.ownerUid?'account-photo:'+encodeURIComponent(options.ownerUid)+':':'';
              const req=pStore.openCursor();
              req.onsuccess=event=>{
                const cursor=event.target.result;
                if(!cursor)return;
                const isAccountPhoto=typeof cursor.key==='string'&&cursor.key.startsWith('account-photo:');
                if(options.ownerUid?cursor.key.startsWith(prefix):!isAccountPhoto)cursor.delete();
                cursor.continue();
              };
            }
            photos.forEach(([id, blob]) => pStore.put(blob, photoKey(id, options.ownerUid)));
          }
        } catch (err) {
          failAndAbort(err);
        }
      }
    }));
  }

  return {
    open,
    loadState,
    getState: loadState, // Alias agar pemanggil lama tetap kompatibel
    putState,
    getMigrationSnapshot,
    putPhoto(id, blob, uid) {
      if (typeof id !== 'string' || !id || !(blob instanceof Blob)) return Promise.reject(new TypeError('Invalid photo'));
      return request('photos', 'readwrite', s => s.put(blob, photoKey(id, uid)));
    },
    putPhotos(entries) {
      const list = Array.isArray(entries) ? entries : [];
      if (!list.length) return Promise.resolve();
      return request('photos', 'readwrite', s => {
        list.forEach(([id, blob]) => {
          if (typeof id !== 'string' || !id || !(blob instanceof Blob)) throw new TypeError('Invalid photo entry');
          s.put(blob, id);
        });
      });
    },
    getPhoto(id, uid) { return request('photos', 'readonly', s => s.get(photoKey(id, uid))); },
    photoBytes(ids) {
      const wanted = new Set(Array.isArray(ids) ? ids : []);
      if (!wanted.size) return Promise.resolve(0);
      const run = base => new Promise((resolve, reject) => {
        const tx = base.transaction('photos', 'readonly');
        let bytes = 0;
        const req = tx.objectStore('photos').openCursor();
        req.onsuccess = () => {
          const cursor = req.result;
          if (!cursor) return;
          if (wanted.has(cursor.key) && cursor.value instanceof Blob) bytes += cursor.value.size;
          cursor.continue();
        };
        tx.oncomplete = () => resolve(bytes);
        tx.onerror = () => reject(tx.error);
        tx.onabort = () => reject(tx.error || new Error('aborted'));
      });
      return db ? run(db) : open().then(run);
    },
    delPhotos(ids, uid) {
      const list = [...new Set(ids || [])].filter(id => typeof id === 'string' && id);
      if (!list.length) return Promise.resolve();
      return request('photos', 'readwrite', s => { list.forEach(id => s.delete(photoKey(id, uid))); });
    },
    photoKeys(uid) {
      return request('photos', 'readonly', s => s.getAllKeys()).then(keys=>{
        if(!uid)return keys.filter(key=>typeof key==='string'&&!key.startsWith('account-photo:'));
        const prefix='account-photo:'+encodeURIComponent(uid)+':';
        return keys.filter(key=>typeof key==='string'&&key.startsWith(prefix)).map(key=>key.slice(prefix.length));
      });
    },
    clearPhotos(uid) {
      if(!uid)return request('photos','readwrite',s=>{
        s.openCursor().onsuccess=e=>{
          const cursor=e.target.result;
          if(!cursor)return;
          if(typeof cursor.key==='string'&&!cursor.key.startsWith('account-photo:'))cursor.delete();
          cursor.continue();
        };
      });
      const prefix='account-photo:'+encodeURIComponent(uid)+':';
      return request('photos','readwrite',s=>{
        s.openCursor().onsuccess=e=>{
          const cursor=e.target.result;
          if(!cursor)return;
          if(typeof cursor.key==='string'&&cursor.key.startsWith(prefix))cursor.delete();
          cursor.continue();
        };
      });
    },
    persistState,
    loadOwnerState,
    putOwnerState,
    deleteOwnerState,
    atomicUpdate,
    getLocalMeta,
    setLocalMeta,
    deleteLocalMeta
  };
})();