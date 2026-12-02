/* Penyimpanan tunggal BTLB: IndexedDB (state + foto), tanpa batas 5 MB localStorage. */
const BTLBDB = (() => {
  const NAME = 'BTLB_Database';
  let db = null;
  let opening = null;

  function open() {
    if (db) return Promise.resolve(db);
    if (opening) return opening;
    opening = new Promise((resolve, reject) => {
      const req = indexedDB.open(NAME, 1);
      req.onupgradeneeded = () => {
        const base = req.result;
        if (!base.objectStoreNames.contains('state')) base.createObjectStore('state');
        if (!base.objectStoreNames.contains('photos')) base.createObjectStore('photos');
      };
      req.onsuccess = () => { db = req.result; db.onversionchange = () => db.close(); resolve(db); };
      req.onerror = () => { opening = null; reject(req.error); };
    });
    return opening;
  }

  function request(store, mode, fn) {
    const run = base => new Promise((resolve, reject) => {
      const tx = base.transaction(store, mode);
      let req;
      try { req = fn(tx.objectStore(store)); }
      catch (err) { reject(err); return; }
      tx.oncomplete = () => resolve(req ? req.result : undefined);
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error || new Error('aborted'));
    });
    return db ? run(db) : open().then(run);
  }

  return {
    open,
    getState() { return request('state', 'readonly', s => s.get('main')); },
    putState(data) { return request('state', 'readwrite', s => s.put(data, 'main')); },
    putPhoto(id, blob) { return request('photos', 'readwrite', s => s.put(blob, id)); },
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
    getPhoto(id) { return request('photos', 'readonly', s => s.get(id)); },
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
    delPhotos(ids) {
      const list = [...new Set(ids || [])].filter(id => typeof id === 'string' && id);
      if (!list.length) return Promise.resolve();
      return request('photos', 'readwrite', s => { list.forEach(id => s.delete(id)); });
    },
    photoKeys() { return request('photos', 'readonly', s => s.getAllKeys()); },
    clearPhotos() { return request('photos', 'readwrite', s => s.clear()); },
    atomicUpdate(state, photos) {
      if (!state || typeof state !== 'object' || Array.isArray(state)) return Promise.reject(new TypeError('Invalid state'));
      if (photos !== undefined && !Array.isArray(photos)) return Promise.reject(new TypeError('Invalid photo entries'));
      const list = photos || [];
      if (list.some(entry => !Array.isArray(entry) || typeof entry[0] !== 'string' || !entry[0] || !(entry[1] instanceof Blob))) {
        return Promise.reject(new TypeError('Invalid photo entry'));
      }
      return open().then(base => new Promise((resolve, reject) => {
        const tx = base.transaction(['state', 'photos'], 'readwrite');
        try {
          tx.objectStore('state').put(state, 'main');
          const pStore = tx.objectStore('photos');
          list.forEach(([id, blob]) => pStore.put(blob, id));
        } catch (err) { tx.abort(); reject(err); return; }
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
        tx.onabort = () => reject(tx.error || new Error('aborted'));
      }));
    }
  };
})();
