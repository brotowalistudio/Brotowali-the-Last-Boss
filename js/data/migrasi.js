// @tugas: Migrasi state antarversi skema dan validasi invarian migrasi
function cekInvarianState(v1State,v2State){ // pemeriksaan ketat setelah migrasi v1 -> v2; lempar Error jika ada selisih sekecil apa pun
  if(!isO(v1State)||!isO(v2State)){
    throw new Error('Migrasi dibatalkan (Invarian Struktur): data v1 atau hasil migrasi v2 tidak berbentuk objek yang valid.');
  }
  const num=v=>typeof v==='number'&&Number.isFinite(v);

  // 1. Total Uang Sama: saldo v1 + escrow v1 === saldo v2
  const saldoV1=num(v1State.coins)&&v1State.coins>0?Math.round(v1State.coins):0;
  const E1=isO(v1State.economy)?v1State.economy:{};
  const escEco=num(E1.escrowCoins)&&E1.escrowCoins>0?Math.round(E1.escrowCoins):0;
  const escTop=num(v1State.escrow)&&v1State.escrow>0?Math.round(v1State.escrow):0;
  const escAlt=num(E1.escrow)&&E1.escrow>0?Math.round(E1.escrow):0;
  const escrowV1=escEco||escTop||escAlt;
  const totalUangV1=Math.min(MAXN,saldoV1+escrowV1);
  const saldoV2=num(v2State.coins)?v2State.coins:NaN;
  const sisaEscrowV2=isO(v2State.economy)&&num(v2State.economy.escrowCoins)?v2State.economy.escrowCoins:0;

  if(saldoV2!==totalUangV1){
    throw new Error(`Migrasi dibatalkan (Invarian Saldo): total uang berubah. Sebelum migrasi (saldo ${saldoV1} + escrow ${escrowV1}) = ${totalUangV1}, sesudah migrasi = ${saldoV2}.`);
  }
  if(sisaEscrowV2!==0){
    throw new Error(`Migrasi dibatalkan (Invarian Escrow): saldo escrow v2 harus 0 setelah dicairkan, ditemukan ${sisaEscrowV2}.`);
  }

  // 2. Total Tugas Non-Daily Sama: (quest v1 non-daily) + (seluruh item di dalam quest v1 non-daily) === quest v2 non-daily
  const qListV1=Array.isArray(v1State.quests)?v1State.quests.filter(q=>isO(q)&&typeof q.title==='string'&&q.title.trim()):[];
  let questNonDailyV1=0;
  let itemNonDailyV1=0;
  qListV1.forEach(q=>{
    if(q.type==='daily')return;
    questNonDailyV1++;
    if(Array.isArray(q.items)){
      itemNonDailyV1+=q.items.filter(it=>isO(it)&&typeof it.text==='string'&&it.text.trim()).length;
    }
  });
  const expectedNonDailyV2=questNonDailyV1+itemNonDailyV1;

  const qListV2=Array.isArray(v2State.quests)?v2State.quests.filter(isO):[];
  const actualNonDailyV2=qListV2.filter(q=>q.type!=='daily').length;

  if(actualNonDailyV2!==expectedNonDailyV2){
    throw new Error(`Migrasi dibatalkan (Invarian Tugas): jumlah tugas non-daily tidak cocok. Sebelum migrasi (${questNonDailyV1} quest + ${itemNonDailyV1} item) = ${expectedNonDailyV2}, sesudah migrasi = ${actualNonDailyV2}.`);
  }

  // 3. Tidak Ada parentId Yatim: setiap quest v2 yang punya parentId harus menunjuk ke ID quest yang ada di v2
  const questIdsV2=new Set(qListV2.map(q=>q.id));
  for(const q of qListV2){
    if(q.parentId!==null&&q.parentId!==undefined){
      if(typeof q.parentId!=='string'||!q.parentId||q.parentId===q.id||!questIdsV2.has(q.parentId)){
        throw new Error(`Migrasi dibatalkan (Invarian Induk Quest): quest "${q.title||q.id}" menunjuk ke parentId "${q.parentId}" yang tidak ada di daftar quest v2.`);
      }
    }
  }

  // 4. Penanda Migrasi v1 -> v2 wajib tercatat pada S.economy
  if(!isO(v2State.economy)||v2State.economy.migrasiV1Selesai!==true){
    throw new Error('Migrasi dibatalkan (Invarian Penanda Migrasi): S.economy.migrasiV1Selesai harus bernilai true.');
  }

  // 5. Validasi boolean aturanLama pada seluruh quest & sub-item, serta proteksi anti-grandfather untuk Mini Bos selesai
  for(const q of qListV2){
    if(typeof q.aturanLama!=='boolean'){
      throw new Error(`Migrasi dibatalkan (Invarian Grandfather): properti aturanLama pada quest "${q.title||q.id}" harus bertipe boolean.`);
    }
    if(q.aturanLama===true&&q.type!=='mini'){
      throw new Error(`Migrasi dibatalkan (Invarian Grandfather): aturanLama hanya boleh bernilai true untuk tipe Mini Bos.`);
    }
    if(q.aturanLama===true&&q.status==='selesai'){
      throw new Error(`Migrasi dibatalkan (Invarian Grandfather): Mini Bos "${q.title||q.id}" yang sudah selesai tidak boleh mendapat aturanLama: true.`);
    }
    if(Array.isArray(q.items)){
      for(const it of q.items){
        if(isO(it)&&typeof it.aturanLama!=='boolean'){
          throw new Error(`Migrasi dibatalkan (Invarian Grandfather): properti aturanLama pada sub-item "${it.text||it.id}" harus bertipe boolean.`);
        }
      }
    }
  }

  return true;
}

// Mengubah state skema 1 menjadi skema 2 tanpa memutasi input dan memeriksa invarian hasil.
function migrasiV1keV2(state){
  if(!isO(state)){
    throw new Error('Migrasi dibatalkan: data sumber tidak valid.');
  }
  const clone=v=>{
    try{return JSON.parse(JSON.stringify(v))}catch(e){return{...v}}
  };

  // Aturan 1: Idempotensi — data yang sudah v: 2 dikembalikan utuh tanpa mengubah isi, urutan, maupun nilai sedikit pun
  if(state.v===SCHEMA_VERSION)return clone(state);

  const rawCopy=clone(state);
  const R=defaultRules();
  const num=v=>typeof v==='number'&&Number.isFinite(v);
  const dk=v=>typeof v==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(v);
  const idc=v=>typeof v==='string'?v.replace(/[^\w.-]/g,'_').slice(0,60):'';
  const tsToDate=ts=>{
    if(!num(ts)||ts<=0)return null;
    const d=new Date(ts);
    return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
  };
  const dateToTs=dStr=>{
    if(!dk(dStr))return 0;
    const[y,m,d]=dStr.split('-').map(Number);
    return new Date(y,m-1,d,12,0,0).getTime();
  };
  const nowTs=Date.now(), todayStr=today();

  // 1. Pindahkan LABOS aktif & seluruh isi labosArchive ke array chapters v2
  let activeLabosId='';
  const nextChapters=[];
  const seenChapterIds=new Set();

  if(isO(rawCopy.labos)&&typeof rawCopy.labos.title==='string'&&rawCopy.labos.title.trim()){
    const lbId=idc(rawCopy.labos.id)||uid();
    rawCopy.labos.id=lbId;
    activeLabosId=lbId;
    seenChapterIds.add(lbId);
    nextChapters.push({
      id:lbId,
      title:String(rawCopy.labos.title).slice(0,120),
      why:typeof rawCopy.labos.why==='string'?rawCopy.labos.why.slice(0,600):'',
      futureScene:typeof rawCopy.labos.futureScene==='string'?rawCopy.labos.futureScene.slice(0,600):'',
      startedAt:num(rawCopy.labos.startedAt)&&rawCopy.labos.startedAt>0?rawCopy.labos.startedAt:nowTs,
      status:'aktif',
      archivedAt:0,
      completedAt:0,
      ...(Array.isArray(rawCopy.labos.photoIds)&&rawCopy.labos.photoIds.length?{photoIds:rawCopy.labos.photoIds}:{})
    });
  }

  if(Array.isArray(rawCopy.chapters)){
    rawCopy.chapters.forEach(ch=>{
      if(!isO(ch))return;
      const judul=typeof ch.title==='string'&&ch.title.trim()?ch.title:(typeof ch.judul==='string'?ch.judul:'');
      if(!judul.trim())return;
      let chId=idc(ch.id)||uid();
      while(seenChapterIds.has(chId))chId=uid();
      seenChapterIds.add(chId);
      const st=['aktif','completed','archived'].includes(ch.status)?ch.status:'archived';
      if(st==='aktif'&&!activeLabosId)activeLabosId=chId;
      const startTs=num(ch.startedAt)&&ch.startedAt>0?ch.startedAt:nowTs;
      const compTs=num(ch.completedAt)&&ch.completedAt>0?ch.completedAt:0;
      const archTs=num(ch.archivedAt)&&ch.archivedAt>0?ch.archivedAt:0;
      nextChapters.push({
        ...ch,
        id:chId,
        title:judul.slice(0,120),
        why:typeof ch.why==='string'?ch.why.slice(0,600):(typeof ch.catatan==='string'?ch.catatan.slice(0,600):''),
        futureScene:typeof ch.futureScene==='string'?ch.futureScene.slice(0,600):'',
        startedAt:startTs,
        status:st,
        completedAt:st==='completed'?(compTs||archTs||nowTs):compTs,
        archivedAt:st==='archived'?(archTs||compTs||nowTs):archTs
      });
    });
  }

  if(Array.isArray(rawCopy.labosArchive)){
    rawCopy.labosArchive.forEach(arc=>{
      if(!isO(arc))return;
      const judul=typeof arc.title==='string'&&arc.title.trim()?arc.title:(typeof arc.judul==='string'?arc.judul:'');
      if(!judul.trim())return;
      let chId=idc(arc.id)||uid();
      while(seenChapterIds.has(chId))chId=uid();
      seenChapterIds.add(chId);
      const st=arc.status==='completed'?'completed':'archived';
      const startTs=num(arc.startedAt)&&arc.startedAt>0?arc.startedAt:nowTs;
      const endTs=(num(arc.completedAt)&&arc.completedAt>0?arc.completedAt:0)||(num(arc.archivedAt)&&arc.archivedAt>0?arc.archivedAt:0)||nowTs;
      nextChapters.push({
        id:chId,
        title:judul.slice(0,120),
        why:typeof arc.why==='string'?arc.why.slice(0,600):(typeof arc.catatan==='string'?arc.catatan.slice(0,600):''),
        futureScene:typeof arc.futureScene==='string'?arc.futureScene.slice(0,600):'',
        startedAt:startTs,
        status:st,
        completedAt:st==='completed'?endTs:0,
        archivedAt:st==='archived'?endTs:0,
        ...(Array.isArray(arc.photoIds)&&arc.photoIds.length?{photoIds:arc.photoIds}:{})
      });
    });
  }

  rawCopy.chapters=nextChapters;
  rawCopy.labos=null;
  rawCopy.labosArchive=[];

  // 2. Penandaan Grandfather (aturanLama) secara rekursif & Migrasi Quest v1 -> v2
  const sudahMigrasiV1=isO(rawCopy.economy)&&rawCopy.economy.migrasiV1Selesai===true;
  const telusuriAturanLamaRekursif=(daftar,indukSelesai=false)=>{
    if(!Array.isArray(daftar))return;
    daftar.forEach(node=>{
      if(!isO(node))return;
      const rawType=typeof node.type==='string'?node.type.toLowerCase():'';
      const isMiniBos=rawType==='mini'||rawType==='miniboss';
      const sudahSelesai=indukSelesai||node.status==='selesai'||node.done===true;
      const bonusSudahCair=node.bonusState==='paid'||node.bonusStatus==='cair'||node.paid===true;

      if(isMiniBos){
        node.type='mini';
        if(!sudahMigrasiV1&&!sudahSelesai&&!bonusSudahCair){
          node.aturanLama=true;
        }else{
          node.aturanLama=false;
        }
      }else{
        node.aturanLama=false;
      }

      if(Array.isArray(node.items))telusuriAturanLamaRekursif(node.items,sudahSelesai);
      if(Array.isArray(node.children))telusuriAturanLamaRekursif(node.children,sudahSelesai);
      if(Array.isArray(node.subQuests))telusuriAturanLamaRekursif(node.subQuests,sudahSelesai);
    });
  };

  const usedQuestIds=new Set();
  const rawQuests=Array.isArray(rawCopy.quests)?rawCopy.quests.filter(isO):[];
  telusuriAturanLamaRekursif(rawQuests,false);
  rawQuests.forEach(q=>{const id=idc(q.id);if(id)usedQuestIds.add(id)});
  const allocQuestId=pref=>{
    let id=idc(pref);
    while(!id||usedQuestIds.has(id))id=uid();
    usedQuestIds.add(id);
    return id;
  };

  const hitungKoinV1Item=(itemsList,targetItem)=>{
    if(num(targetItem.koin)&&targetItem.koin>0)return Math.round(targetItem.koin);
    const dif=R.monsterDifficulties.includes(targetItem.difficulty)?targetItem.difficulty:'easy';
    const mins=Math.max(1,Math.round(Number(targetItem.minutes)||15));
    let mult=dif==='medium'?1.5:1;
    if(dif==='hard'){
      const total=itemsList.length;
      const quota=total>=3?Math.max(1,Math.floor(total*0.3)):Math.floor(total*0.3);
      let hardRank=0;
      for(const x of itemsList){
        if(x&&x.difficulty==='hard'){
          hardRank++;
          if(x===targetItem)break;
        }
      }
      mult=hardRank<=quota?2:1.5;
    }
    return clampN(Math.round(mins*mult),5,90);
  };

  const migratedQuests=[];
  rawQuests.forEach(q=>{
    if(typeof q.title!=='string'||!q.title.trim())return;
    const qType=R.questTypes.includes(q.type)?q.type:'mini';

    if(qType==='daily'){
      migratedQuests.push({
        ...q,
        type:'daily',
        parentId:null,
        tautan:null
      });
      return;
    }

    if(qType==='monster'||qType==='elite'){
      const rawMenit=Number(q.menit!==undefined?q.menit:q.minutes);
      const isLegacyMin=R.monsterLegacyMinutes.includes(rawMenit);
      const isLegacy=q.legacy===true||isLegacyMin;
      const menit=Number.isSafeInteger(rawMenit)&&rawMenit>0?rawMenit:(isLegacy&&isLegacyMin?rawMenit:R.monsterDefaultMinutes);
      const kesulitan=R.monsterDifficulties.includes(q.kesulitan||q.difficulty)?(q.kesulitan||q.difficulty):'easy';
      const legacyKoin=qType==='monster'&&isLegacy&&q.paid!==true
        ?(num(q.legacyKoin)&&q.legacyKoin>0?Math.round(q.legacyKoin):hitungKoinV1Item([q],{minutes:menit,difficulty:kesulitan}))
        :undefined;
      const cleanExisting={
        ...q,
        type:qType,
        legacy:qType==='monster'?isLegacy:(q.legacy===true),
        paid:q.paid===true,
        tautan:null
      };
      if(qType==='monster'){
        cleanExisting.menit=menit;
        cleanExisting.kesulitan=kesulitan;
        if(legacyKoin!==undefined)cleanExisting.legacyKoin=legacyKoin;
      }
      migratedQuests.push(cleanExisting);
      return;
    }

    const qId=idc(q.id)||allocQuestId('');
    const rawItems=Array.isArray(q.items)?q.items.filter(isO):[];
    const qDoneDate=dk(q.selesai)?q.selesai:tsToDate(q.doneAt);
    const qStartDate=dk(q.mulaiKerja)?q.mulaiKerja:qDoneDate;

    let tautan=null;
    if(qType==='bos'){
      if(q.linkedToLabos===true){
        tautan=activeLabosId?{jenis:'labos',id:activeLabosId}:null;
      }else if(isO(q.tautan)&&(q.tautan.jenis==='labos'||q.tautan.jenis==='relik')&&typeof q.tautan.id==='string'&&idc(q.tautan.id)){
        tautan={jenis:q.tautan.jenis,id:idc(q.tautan.id)};
      }
    }else if(qType==='mini'&&!q.parentId&&isO(q.tautan)&&(q.tautan.jenis==='labos'||q.tautan.jenis==='relik')&&typeof q.tautan.id==='string'&&idc(q.tautan.id)){
      tautan={jenis:q.tautan.jenis,id:idc(q.tautan.id)};
    }

   const aturanLama=qType==='mini'&&q.aturanLama===true;
    let bonusStatus=R.bonusStatuses.includes(q.bonusStatus)?q.bonusStatus:'none';
    let bonusAmount=num(q.bonusAmount)&&q.bonusAmount>=0?Math.round(q.bonusAmount):0;
    let bonusState=q.bonusState;
    let grandfatherV1Bonus=q.grandfatherV1Bonus===true;
    if(qType==='mini'){
      if(num(q.bonus)&&q.bonus>0){
        if(q.bonusState==='pending'){bonusStatus='menunggu';bonusAmount=Math.round(q.bonus);grandfatherV1Bonus=true}
        else if(q.bonusState==='paid'||q.status==='selesai'){bonusState='paid';bonusStatus='cair';bonusAmount=Math.round(q.bonus);grandfatherV1Bonus=true}
      }else if(q.status==='selesai'&&!bonusState){
        bonusState='paid';
        bonusStatus=bonusAmount>0?'cair':'none';
      }
    }else if(qType==='bos'&&q.divPaid===true){
      bonusStatus='cair';
      grandfatherV1Bonus=true;
    }

    const parentQuest={
      ...q,
      id:qId,
      type:qType,
      parentId:qType==='mini'&&typeof q.parentId==='string'&&idc(q.parentId)?idc(q.parentId):null,
      tautan,
      aturanLama,
      mulaiKerja:qStartDate,
      selesai:q.status==='selesai'?qDoneDate:null,
      ...(bonusState!==undefined?{bonusState}:{}),
      bonusStatus,
      bonusAmount,
      grandfatherV1Bonus,
      items:[]
    };
    delete parentQuest.linkedToLabos;
    migratedQuests.push(parentQuest);

    rawItems.forEach(it=>{
      const text=typeof it.text==='string'?it.text.trim():'';
      if(!text)return;
      const isPaid=it.paid===true;
      const isDone=it.done===true;
      const rawMenit=Math.round(Number(it.minutes));
      const kesulitan=R.monsterDifficulties.includes(it.difficulty)?it.difficulty:'easy';
      const isLegacyDuration=R.monsterLegacyMinutes.includes(rawMenit);
      const isStandardDuration=Number.isSafeInteger(rawMenit)&&rawMenit>0;

      let menit=R.monsterDefaultMinutes;
      let legacy=false;
      let legacyKoin=undefined;

      if(isStandardDuration){
        menit=rawMenit;
        legacy=false;
      }else if(isLegacyDuration){
        menit=rawMenit;
        legacy=true;
        if(!isPaid){
          legacyKoin=hitungKoinV1Item(rawItems,it);
        }
      }else{
        menit=R.monsterDefaultMinutes;
        legacy=false;
      }

      const paidDay=isPaid&&dk(it.paidDay)?it.paidDay:null;
      const itemDoneDate=paidDay||(isDone?qDoneDate:null);
      const itemDoneTs=itemDoneDate?dateToTs(itemDoneDate):(isDone?(num(q.doneAt)&&q.doneAt>0?q.doneAt:nowTs):0);

      migratedQuests.push({
        id:allocQuestId(it.id),
        title:text.slice(0,120),
        note:'',
        type:'monster',
        status:isDone?'selesai':'belum',
        parentId:qId,
        tautan:null,
        legacy,
        aturanLama:false,
        grandfatherV1Bonus:false,
        mulaiKerja:isDone?(qStartDate||itemDoneDate):null,
        selesai:isDone?itemDoneDate:null,
        kesulitan,
        menit,
        paid:isPaid,
        ...(paidDay?{paidDay}:{}),
        ...(legacyKoin!==undefined?{legacyKoin}:{}),
        ...(isDone&&itemDoneTs>0?{doneAt:itemDoneTs}:{}),
        bonusStatus:'none',
        bonusAmount:0,
        isLocked:isDone||isPaid,
        items:[]
      });
    });
  });

  rawCopy.quests=migratedQuests;

 // 3. Tandai migrasi v1 -> v2 selesai & cairkan seluruh sisa saldo escrow v1 ke saldo utama
  if(!isO(rawCopy.economy))rawCopy.economy={};
  const E=rawCopy.economy;
  E.migrasiV1Selesai=true;
  const escrowFromEco=num(E.escrowCoins)&&E.escrowCoins>0?Math.round(E.escrowCoins):0;
  const escrowFromTop=num(rawCopy.escrow)&&rawCopy.escrow>0?Math.round(rawCopy.escrow):0;
  const escrowFromEcoAlt=num(E.escrow)&&E.escrow>0?Math.round(E.escrow):0;
  const escrowTotal=escrowFromEco||escrowFromTop||escrowFromEcoAlt;

  const baseCoins=num(rawCopy.coins)&&rawCopy.coins>0?Math.round(rawCopy.coins):0;
  rawCopy.coins=Math.min(MAXN,baseCoins+escrowTotal);
  E.escrowCoins=0;
  E.escrowLogs=[];
  delete rawCopy.escrow;
  delete E.escrow;

  if(escrowTotal>0){
    const ketEscrow='Pencairan otomatis saldo escrow v1';
    if(!Array.isArray(rawCopy.coinLog))rawCopy.coinLog=[];
    rawCopy.coinLog.unshift({
      t:nowTs,
      n:escrowTotal,
      why:ketEscrow
    });
    rawCopy.coinLog.length=Math.min(rawCopy.coinLog.length,LOG_MAX);

    if(!Array.isArray(rawCopy.ledger))rawCopy.ledger=[];
    rawCopy.ledger.unshift({
      id:uid(),
      t:nowTs,
      date:todayStr,
      jenis:'migrasi_escrow_v1',
      koin:escrowTotal,
      saldoSesudah:rawCopy.coins,
      refId:'',
      ket:ketEscrow
    });
    rawCopy.ledger.length=Math.min(rawCopy.ledger.length,LOG_MAX);
  }

  // 4. Tandai versi 2, rapikan dengan fix(), lalu jalankan pemeriksaan invarian ketat sebelum mengembalikan hasil
  rawCopy.v=SCHEMA_VERSION;
  const hasilV2=fix(rawCopy);
  cekInvarianState(state,hasilV2);
  return hasilV2;
}

const MIGRATIONS = {
  1: migrasiV1keV2
};

// Menerapkan migrasi berurutan pada state hingga mencapai SCHEMA_VERSION tanpa mengubah input.
function migrasiState(state){
  if(!isO(state))throw new Error('Migrasi dibatalkan: data sumber tidak valid.');
  const version=state.v===undefined?1:Number(state.v);
  if(!Number.isInteger(version)||version<1||version>SCHEMA_VERSION){
    throw new Error(`Migrasi dibatalkan: versi skema ${state.v} tidak didukung.`);
  }
  let current=state.v===version?state:{...state,v:version};
  while(current.v<SCHEMA_VERSION){
    const fromVersion=current.v;
    const migration=MIGRATIONS[fromVersion];
    if(typeof migration!=='function'){
      throw new Error(`Migrasi dibatalkan: migrasi skema ${fromVersion} tidak tersedia.`);
    }
    const next=migration(current);
    if(!isO(next)||next.v!==fromVersion+1){
      throw new Error(`Migrasi dibatalkan: migrasi skema ${fromVersion} menghasilkan versi yang tidak valid.`);
    }
    current=next;
  }
  return current;
}

