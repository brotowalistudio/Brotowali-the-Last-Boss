async function boot(){ // render pertama menunggu IndexedDB; kegagalan baca, migrasi, atau invarian masuk mode pemulihan tanpa menimpa data lama
  if(booting)return;
  booting=true;storageReady=false;
  try{
    const idb=await BTLBDB.open();
    if(idb&&typeof idb.addEventListener==='function'){
      idb.addEventListener('versionchange',()=>markAppOutdated(),{once:true});
      idb.addEventListener('close',()=>markAppOutdated(),{once:true})}
    let stored=await BTLBDB.loadState();

    // Sebelum S = fix(mg(stored)): periksa apakah ada state tersimpan dan versinya masih v1 (< 2)
    if(stored&&typeof stored==='object'&&!Array.isArray(stored)){
      const currentVersion=Number(stored.v||1);
      if(!Number.isFinite(currentVersion)||currentVersion<2){
        // Transaksi atomik tunggal:
        // simpan klona v1 ke 'snapshot-v1' -> jalankan migrasiV1keV2 (termasuk cekInvarianState) -> simpan hasil ke 'app_state'
        stored=await BTLBDB.atomicUpdate(rawV1=>migrasiV1keV2(rawV1));
      }
    }else if(stored==null){
      // User baru di IndexedDB: lewati migrasi IndexedDB; cek legacy localStorage bila ada, lalu lanjut jalur normal
      const legacy=readLegacyRaw();
      if(legacy){
        const initial=Number(legacy.v||1)<2?migrasiV1keV2(legacy):fix(mg(legacy));
        await BTLBDB.putState(JSON.parse(JSON.stringify(initial)));
        stored=initial;
      }
    }else{
      throw new Error('Data tersimpan di IndexedDB tidak valid.');
    }

    S=fix(mg(stored));

    const stale=await BTLBDB.photoKeys()||[];
    storageReady=true;bootFailed=false;
    clearStorageFailure('state');
    applyTheme();dailyReset();render();
    dropPhotos(stale.filter(id=>!allPhotoIds(S).has(id))); // hanya foto yang sudah ada sebelum render, agar unggahan baru tidak terhapus
    if(corrupt)toast(tx('corrupt'));
  }catch(e){
    storageReady=false;bootFailed=true;storageFailed=true;
    reportStorageFailure(e,'db_failed',true,'state');
    render();
  }finally{
    booting=false;
    if(bootFailed)render();
  }
}
boot().catch(e=>{
  storageReady=false;bootFailed=true;storageFailed=true;
  reportStorageFailure(e,'db_failed',true,'state');
  render();
});
setInterval(()=>{if(storageReady&&!appOutdated&&dailyReset())render()},60000); // cek pergantian hari jika tab dibiarkan terbuka lewat tengah malam