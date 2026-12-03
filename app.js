const pad=n=>String(n).padStart(2,'0');
const today=()=>{const d=new Date();return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())};
function v2Rules(){ // membaca aturan default v2 langsung dari Economy.V2 (tanpa hardcode angka aturan)
  const V2=(typeof Economy!=='undefined'&&Economy&&typeof Economy.V2==='object'&&Economy.V2)?Economy.V2:{};
  const shop=V2.shop&&typeof V2.shop==='object'?V2.shop:{};
  const daily=V2.daily&&typeof V2.daily==='object'?V2.daily:{};
  const monster=V2.monster&&typeof V2.monster==='object'?V2.monster:{};
  const bonus=V2.bonus&&typeof V2.bonus==='object'?V2.bonus:{};
  const streak=V2.streak&&typeof V2.streak==='object'?V2.streak:{};
  const inflation=V2.inflation&&typeof V2.inflation==='object'?V2.inflation:{};
  const monsterMinutes=Array.isArray(monster.minutes)&&monster.minutes.length?[...monster.minutes]:[15,25,30,45];
  const monsterLegacyMinutes=Array.isArray(monster.legacyMinutes)&&monster.legacyMinutes.length?[...monster.legacyMinutes]:[5,10];
  const validMinutes=[...monsterMinutes,...monsterLegacyMinutes];
  const kursOptions=Array.isArray(shop.kursOptions)&&shop.kursOptions.length?[...shop.kursOptions]:[2,3,4,5];
  return{
    kursOptions,
    defaultKurs:Number.isFinite(shop.defaultKurs)?Math.round(shop.defaultKurs):3,
    minKurs:Math.min(...kursOptions),
    maxKurs:Math.max(...kursOptions),
    gmLockDays:Number.isFinite(shop.gmLockDays)?Math.round(shop.gmLockDays):LOCK_DAYS,
    maxShopMinutes:Number.isFinite(shop.maxMinutes)?Math.round(shop.maxMinutes):480,
    defaultShopMinutes:15,
    maxRelik:3,
    maxInflationPct:Number.isFinite(inflation.maxPct)?Math.round(inflation.maxPct):100,
    inflationStepPct:Number.isFinite(inflation.stepPct)?Math.round(inflation.stepPct):10,
    dailyMinCoins:10,
    dailyMaxCoins:30,
    dailyDefaultCoins:10,
    maxDailyPriority:Number.isFinite(daily.maxPriority)?Math.round(daily.maxPriority):3,
    streakMinLevel:Number.isFinite(streak.minLevel)?Math.round(streak.minLevel):1,
    monsterMinutes,
    monsterLegacyMinutes,
    monsterDefaultMinutes:monsterMinutes[0]||15,
    monsterDifficulties:['easy','medium','hard'],
    itemMinutes:validMinutes.length?validMinutes:[5,10,15,25,30,45],
    itemDefaultMinutes:monsterMinutes[0]||15,
    maxMiniBonus:bonus.mini&&Number.isFinite(bonus.mini.max)?Math.round(bonus.mini.max):300,
    maxBosDividend:bonus.bos&&Number.isFinite(bonus.bos.max)?Math.round(bonus.bos.max):1500,
    questTypes:['bos','mini','elite','monster','daily'],
    bonusStatuses:['none','menunggu','cair','tidakBerlaku']
  };
}
const DEF=()=>{
  const R=v2Rules();
  return{
    v:2,
    startedAt:today(),
    lang:'id',
    notes:[],
    coins:0,
    quests:[],
    relik:[],
    chapters:[],
    menunggu:[],
    ledger:[],
    coinLog:[],
    buyLog:[],
    lastDaily:'',
    dayLog:{},
    lastBackup:Date.now(),
    labos:null,
    labosArchive:[],
    profile:{name:'',bio:'',personality:[],characteristics:[],hobbies:[],learning:[],skills:[]},
    theme:{bg:'#F6F0EA',pri:'#3F7A5C'},
    prefs:{petMode:'full',petVariant:'light',petAcc:true},
    pet:{proudUntil:0,focusUntil:0},
    rules:{perItem:20,changedAt:0}, // perItem tidak dipakai lagi (koin item = menit x pengali); dibiarkan agar cadangan lama tetap valid
    economy:{
      kursGM:R.defaultKurs,
      gmLockUntil:0,
      pendingGmConfig:null,
      firstUsedAt:0,
      currentInflationPct:0,
      lastMondayEval:'',
      lastRL:0,
      rlv:0,
      actDay:'',
      dailyBalanceHistory:[],
      escrowCoins:0,
      escrowLogs:[],
      streak:{last:'',n:0},
      maxSeen:'',
      hariAktif:0,
      siklusEval:0,
     pinId:'',
      pinGantiAt:'',
      saranBeruntun:0,
      migrasiV1Selesai:false
    },
    shop:[
      {id:'s1',name:'Istirahat 15 menit',minutes:15},
      {id:'s2',name:'Nonton 1 episode',minutes:45},
      {id:'s3',name:'Main game 1 jam',minutes:60}
    ]
  };
};
const $=s=>document.querySelector(s);
const uid=()=>Math.random().toString(36).slice(2,9)+Date.now().toString(36).slice(-3);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const isTodayTs=t=>{if(!(typeof t==='number'&&Number.isFinite(t)&&t>0))return false;const d=new Date(t);return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())===today()};
const fmt=t=>new Date(t).toLocaleString(loc(),{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'});
function isO(v){return !!v&&typeof v==='object'&&!Array.isArray(v)}
function merge(d,s){ // deep merge aman: struktur bawaan (d) dilengkapi data tersimpan (s); tipe yang tidak cocok dibuang
  if(d===null)return s!==undefined?s:null;
  if(Array.isArray(d))return Array.isArray(s)?s:d;
  if(isO(d)){const o={...d};if(!isO(s))return o;
    for(const k of Object.keys(s)){if(k==='__proto__'||k==='constructor'||k==='prototype')continue;o[k]=k in d?merge(d[k],s[k]):s[k]}
    return o}
  return s!==undefined&&s!==null&&typeof s===typeof d?s:d}
const MINS=[5,10,15,25,30,45], clampN=(v,a,b)=>Math.min(b,Math.max(a,v)); // time-box baku (menit)
const LOG_MAX=2500, MAXN=999999999, PAGE=25, STORY_MAX=12000, BK_DAYS=14, RLV=2; // LOG_MAX = batas riwayat koin dan pembelian; MAXN = batas atas angka; PAGE = item per halaman; STORY_MAX = batas teks AI; BK_DAYS = jeda pengingat cadangan; RLV = versi rumus inflasi
function normItems(q){ // properti item mengikuti tipe quest: Daily (coins, star, pri, sb, got) atau proyek (minutes, difficulty, paidDay); dipakai saat memuat data dan saat tipe quest diubah
  const R=v2Rules();
  q.items.forEach(i=>{
    if(q.type==='daily'){i.coins=clampN(Math.round(Number(i.coins))||R.dailyDefaultCoins,R.dailyMinCoins,R.dailyMaxCoins);i.star=i.star===true;i.pri=i.paid&&i.pri===true;i.sb=i.paid&&i.sb===true;delete i.minutes;delete i.difficulty;delete i.paidDay;
      if(i.paid){const g=Math.round(Number(i.got));i.got=g>=1?Math.min(g,999):(i.pri?i.coins:1)}else delete i.got} // got = koin yang benar-benar cair, dipakai pratinjau
    else{i.minutes=R.itemMinutes.includes(i.minutes)?i.minutes:R.itemDefaultMinutes;i.difficulty=['easy','medium','hard'].includes(i.difficulty)?i.difficulty:'easy';delete i.coins;delete i.star;delete i.pri;delete i.sb;delete i.got;
      if(!(i.paid&&typeof i.paidDay==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(i.paidDay)))delete i.paidDay}})}
function normQuest(t){ // saat tipe quest diubah: item mengikuti tipe baru, penanda yang tidak relevan dibuang
  normItems(t);
  if(t.type==='daily')t.isLocked=false;
  if(t.type!=='mini'){delete t.bonus;delete t.bonusState}
  if(t.type!=='bos')delete t.divPaid}

function fix(raw){ // rapikan struktur data v2 sekaligus aman menerima data mentah v1; string dipotong sesuai maxlength input
  const R=v2Rules(), base=DEF(), o=isO(raw)?{...base,...raw}:base;
  if(!isO(o.profile))o.profile=base.profile;
  const P=o.profile, s=v=>typeof v==='string'?v:'', sl=(v,n)=>s(v).slice(0,n), arr=a=>Array.isArray(a)?a:[], num=v=>typeof v==='number'&&Number.isFinite(v), idc=v=>s(v).replace(/[^\w.-]/g,'_').slice(0,60), // id hanya huruf/angka/_/-/. agar aman dipakai di atribut HTML (berkas impor tidak tepercaya)
    dd=(set,id)=>{let i=idc(id);while(!i||set.has(i))i=uid();set.add(i);return i}, // id unik: kembar/kosong diganti uid()
    cap=n=>Math.min(MAXN,n), dk=v=>typeof v==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(v),
    Sq=new Set(), Si=new Set(), Ss=new Set(), Sn=new Set(), Sc=new Set(), Sk=new Set(), Sr=new Set(), Sch=new Set(), Sl=new Set();

  P.name=sl(P.name,40);P.bio=sl(P.bio,400);
  P.personality=arr(P.personality).filter(isO).map(x=>({label:sl(x.label,60),value:sl(x.value,60),icon:hasI(x.icon)?x.icon:''})).filter(x=>x.label.trim()||x.value.trim());
  P.hobbies=arr(P.hobbies).filter(x=>typeof x==='string'||isO(x)).map(x=>typeof x==='string'?{name:x.slice(0,60),icon:''}:{name:sl(x.name,60),icon:hasI(x.icon)?x.icon:''}).filter(x=>x.name.trim()); // hobi lama (teks saja) dimigrasi jadi {name, icon}
  P.learning=arr(P.learning).filter(isO).map(x=>({topic:sl(x.topic,60),status:x.status==='selesai'?'selesai':'sedang',icon:hasI(x.icon)?x.icon:''})).filter(x=>x.topic.trim());
  P.characteristics=arr(P.characteristics).filter(isO).map(x=>({id:dd(Sc,x.id),icon:hasI(x.icon)?x.icon:'brain',title:sl(x.title,40),traits:arr(x.traits).filter(t=>typeof t==='string').map(t=>t.slice(0,60)).filter(t=>t.trim())})).filter(x=>x.title.trim());
  P.skills=arr(P.skills).filter(isO).map(x=>({id:dd(Sk,x.id),icon:hasI(x.icon)?x.icon:'award',name:sl(x.name,40),level:LV.includes(x.level)?x.level:'Pemula',desc:sl(x.desc,300)})).filter(x=>x.name.trim());

  // 1. Sanitasi Relik v2 (maksimal 3 item; nama <= 120, alasan <= 600, yangDijaga <= 600, foto <= 1 item)
  o.relik=arr(o.relik).filter(isO).map(r=>{
    const rawNama=r.nama!==undefined?r.nama:r.name;
    const rawAlasan=r.alasan!==undefined?r.alasan:r.note;
    let fotoArr=[];
    if(Array.isArray(r.foto))fotoArr=cleanPhotoIds(r.foto,1);
    else if(typeof r.foto==='string'&&r.foto.trim())fotoArr=cleanPhotoIds([r.foto],1);
    else if(Array.isArray(r.photoIds))fotoArr=cleanPhotoIds(r.photoIds,1);
    else if(typeof r.photoId==='string'&&r.photoId.trim())fotoArr=cleanPhotoIds([r.photoId],1);
    return{
      id:dd(Sr,r.id),
      nama:sl(rawNama,120),
      alasan:sl(rawAlasan,600),
      yangDijaga:sl(r.yangDijaga,600),
      foto:fotoArr,
      createdAt:num(r.createdAt)&&r.createdAt>0?Math.min(r.createdAt,Date.now()):Date.now()
    };
  }).filter(r=>r.nama.trim()).slice(0,R.maxRelik);
  const relikIds=new Set(o.relik.map(r=>r.id));

  // 2. Sanitasi Chapters v2 & LABOS (maksimal 1 chapter aktif)
  let hasActiveChapter=false;
  o.chapters=arr(o.chapters).filter(isO).map(ch=>{
    const t=n=>num(n)&&n>0?n:0;
    let status=['aktif','completed','archived'].includes(ch.status)?ch.status:'aktif';
    if(status==='aktif'){
      if(hasActiveChapter)status='archived';
      else hasActiveChapter=true;
    }
    const ph=cleanPhotoIds(ch.photoIds,3);
    return{
      id:dd(Sch,ch.id),
      title:sl(ch.title,120),
      why:sl(ch.why,600),
      futureScene:sl(ch.futureScene,600),
      startedAt:t(ch.startedAt)||Date.now(),
      status,
      archivedAt:status==='archived'?(t(ch.archivedAt)||Date.now()):t(ch.archivedAt),
      completedAt:status==='completed'?(t(ch.completedAt)||Date.now()):t(ch.completedAt),
      ...(ph.length?{photoIds:ph}:{})
    };
  }).filter(ch=>ch.title.trim()).slice(0,200);

  const lbx=x=>{const n={id:idc(x.id)||uid(),title:sl(x.title,120),why:sl(x.why,600),futureScene:sl(x.futureScene,600),startedAt:num(x.startedAt)&&x.startedAt>0?x.startedAt:Date.now()},ph=cleanPhotoIds(x.photoIds,3);if(ph.length)n.photoIds=ph;return n};
  o.labos=isO(o.labos)&&s(o.labos.title).trim()?lbx(o.labos):null; // maksimal 1 LABOS aktif (dipertahankan untuk migrasi)
  o.labosArchive=arr(o.labosArchive).filter(a=>isO(a)&&s(a.title).trim()).slice(0,200).map(a=>{const t=n=>num(n)&&n>0?n:0;return{...lbx(a),status:a.status==='completed'?'completed':'archived',archivedAt:t(a.archivedAt),completedAt:t(a.completedAt)}});

  const labosIds=new Set([
    ...o.chapters.map(ch=>ch.id),
    ...(o.labos?[o.labos.id]:[]),
    ...o.labosArchive.map(a=>a.id)
  ]);

  // 3. Sanitasi Quest v2 (5 tipe: bos, mini, elite, monster, daily; field baru & aturan khusus monster)
  const isV1Raw=Number.isInteger(raw?.v)&&raw.v===1;
  o.quests=arr(o.quests).filter(isO).map(q=>{
    const type=R.questTypes.includes(q.type)?q.type:'mini';
    const status=['belum','berjalan','selesai'].includes(q.status)?q.status:'belum';
   const rawParent=typeof q.parentId==='string'&&idc(q.parentId)?idc(q.parentId):null;
    const legacy=q.legacy===true;
    const aturanLama=type==='mini'&&q.aturanLama===true;
    const grandfatherV1Bonus=q.grandfatherV1Bonus===true;
    const mulaiKerja=dk(q.mulaiKerja)?q.mulaiKerja:null;
    const selesai=dk(q.selesai)?q.selesai:null;

    // Ekstraksi tautan v2 atau migrasi dari properti lama (linkedToLabos / chapterId / relikId)
    let rawTautan=null;
    if(isO(q.tautan)&&(q.tautan.jenis==='labos'||q.tautan.jenis==='relik')&&typeof q.tautan.id==='string'&&idc(q.tautan.id)){
      rawTautan={jenis:q.tautan.jenis,id:idc(q.tautan.id)};
    }else if(q.linkedToLabos===true){
      const activeLabosId=(o.labos&&o.labos.id)||(o.chapters.find(c=>c.status==='aktif')?.id)||'';
      if(activeLabosId)rawTautan={jenis:'labos',id:activeLabosId};
    }else if(typeof q.chapterId==='string'&&idc(q.chapterId)){
      rawTautan={jenis:'labos',id:idc(q.chapterId)};
    }else if(typeof q.relikId==='string'&&idc(q.relikId)){
      rawTautan={jenis:'relik',id:idc(q.relikId)};
    }else if(typeof q.relicId==='string'&&idc(q.relicId)){
      rawTautan={jenis:'relik',id:idc(q.relicId)};
    }

    // Validasi khusus tipe monster: kesulitan & menit (5/10 hanya lolos jika legacy === true)
    let monsterFields={};
    if(type==='monster'){
      const rawDif=q.kesulitan!==undefined?q.kesulitan:q.difficulty;
      const kesulitan=R.monsterDifficulties.includes(rawDif)?rawDif:'easy';
      const rawMenit=Number(q.menit!==undefined?q.menit:q.minutes);
      const menit=R.monsterMinutes.includes(rawMenit)?rawMenit:(legacy&&R.monsterLegacyMinutes.includes(rawMenit)?rawMenit:R.monsterDefaultMinutes);
      monsterFields={kesulitan,menit};
    }

    const canBonus=type==='mini'||type==='bos';
    const bonusMax=type==='bos'?R.maxBosDividend:R.maxMiniBonus;
    const bonusStatus=canBonus&&R.bonusStatuses.includes(q.bonusStatus)?q.bonusStatus:'none';
    const bonusAmount=canBonus&&num(q.bonusAmount)&&q.bonusAmount>=0?(grandfatherV1Bonus?cap(Math.round(q.bonusAmount)):Math.min(bonusMax,Math.round(q.bonusAmount))):0;

    let starUsed=0;
    const cleanItems=arr(q.items).filter(isO).map(it=>{
      const isStar=type==='daily'&&it.star===true&&starUsed<R.maxDailyPriority;
      if(isStar)starUsed++;
      return{...it,
        id:dd(Si,it.id),
        text:sl(it.text,200),
        done:!!it.done,
        paid:!!it.paid,
        minutes:R.itemMinutes.includes(it.minutes)?it.minutes:R.itemDefaultMinutes,
        difficulty:R.monsterDifficulties.includes(it.difficulty)?it.difficulty:'easy',
coins:clampN(Math.round(Number(it.coins))||R.dailyDefaultCoins,R.dailyMinCoins,R.dailyMaxCoins),
        star:isStar,
        pri:it.pri===true,
        sb:it.sb===true,
        aturanLama:it.aturanLama===true
      };
    }).filter(it=>it.text.trim());

    const cleanQ={...q,
      id:dd(Sq,q.id),
      title:sl(q.title,120),
      note:sl(q.note,300),
      type,
      status,
      parentId:rawParent,
      tautan:null,
      _rawTautan:rawTautan,
      legacy,
      aturanLama,
      grandfatherV1Bonus,
      mulaiKerja,
      selesai,
      ...monsterFields,
      bonusStatus,
      bonusAmount,
      isLocked:type!=='daily'&&(q.isLocked===true||status==='berjalan'||status==='selesai'), // quest lama yang sudah jalan ikut terkunci
      items:cleanItems
    };

    delete cleanQ.linkedToLabos;
    delete cleanQ.chapterId;
    delete cleanQ.relikId;
    delete cleanQ.relicId;
    if(type!=='monster'){delete cleanQ.kesulitan;delete cleanQ.menit}
    delete cleanQ.difficulty;
    delete cleanQ.minutes;

    return cleanQ;
  }).filter(q=>q.title.trim());

  // 4. Validasi Aturan Induk (parentId) sesuai Tabel 2.3 & anti-siklus/loop
  const ALLOWED_PARENTS={
    bos:[],
    mini:['bos'],
    elite:['bos','mini'],
    monster:['bos','mini','elite'],
    daily:[]
  };
  const qById=new Map(o.quests.map(q=>[q.id,q]));
  o.quests.forEach(q=>{
    const allowed=ALLOWED_PARENTS[q.type]||[];
    if(!allowed.length||!q.parentId||q.parentId===q.id){q.parentId=null;return}
    const parent=qById.get(q.parentId);
    if(!parent||!allowed.includes(parent.type)){q.parentId=null;return}
    const visited=new Set([q.id]);
    let curr=parent;
    while(curr){
      if(visited.has(curr.id)){q.parentId=null;return}
      visited.add(curr.id);
      curr=curr.parentId?qById.get(curr.parentId):null;
    }
    q.parentId=parent.id;
  });

  // 5. Finalisasi Tautan (hanya untuk bos / mini mandiri dengan target id valid di labos atau relik)
  o.quests.forEach(q=>{
    const t=q._rawTautan;
    delete q._rawTautan;
    const bolehBertaut=(q.type==='bos'||q.type==='mini')&&q.parentId===null;
    if(!bolehBertaut||!t){q.tautan=null;return}
    if(t.jenis==='labos'&&labosIds.has(t.id))q.tautan={jenis:'labos',id:t.id};
    else if(t.jenis==='relik'&&relikIds.has(t.id))q.tautan={jenis:'relik',id:t.id};
    else q.tautan=null;
  });

  o.quests.forEach(q=>{
    normItems(q);
    if('reflection' in q){
      if(typeof q.reflection==='string'&&q.reflection.trim())q.reflection=sl(q.reflection,500);
      else delete q.reflection;
    }
    if(q.status==='selesai'&&q.type!=='daily'&&!(typeof q.doneAt==='number'&&Number.isFinite(q.doneAt)&&q.doneAt>0))q.doneAt=Date.now(); // quest selesai wajib punya tanggal selesai agar muncul di arsip Perjalanan (Daily tidak memakai doneAt)
  });

  // Pertahankan penanda bonus v1 hanya jika data masih v1 atau memang membawa field bonus v1 (agar objek v2 bersih tidak berubah)
  o.quests.forEach(q=>{
    const hasV1BonusFields=isV1Raw||('bonus' in q)||('bonusState' in q)||('divPaid' in q);
    if(!hasV1BonusFields)return;
    q.bonus=num(q.bonus)&&q.bonus>0?Math.min(R.maxMiniBonus,Math.round(q.bonus)):0;
    q.bonusState=q.type==='mini'?(q.bonusState==='pending'&&q.bonus>0?'pending':(q.bonusState==='paid'||(q.status==='selesai'&&q.items.length>0)?'paid':undefined)):undefined;
    q.divPaid=q.type==='bos'&&('divPaid' in q?q.divPaid===true:q.status==='selesai');
    if(q.bonusState===undefined)delete q.bonusState;
  });

  o.quests.forEach(q=>{const ph=cleanPhotoIds(q.photoIds,q.type==='bos'?2:q.type==='daily'?0:1);if(ph.length)q.photoIds=ph;else delete q.photoIds});

  o.shop=arr(o.shop).filter(isO).map(x=>{const mn=Math.round(Number(x.minutes));return{id:dd(Ss,x.id),name:sl(x.name,80),minutes:clampN(mn>0?mn:Math.round(Number(x.price)/R.defaultKurs)||R.defaultShopMinutes,1,R.maxShopMinutes)}}).filter(x=>x.name.trim()); // hadiah lama: harga dibagi kurs default jadi menit
  const shopIds=new Set(o.shop.map(x=>x.id));

  const ts=v=>num(v)&&v>0?v:0, ni=(v,m)=>num(v)&&v>0?Math.min(m,Math.round(v)):0;

  // Sanitasi Antrean Koin Menunggu v2 (cicilan 25% H+1 s.d. H+4)
  o.menunggu=arr(o.menunggu).filter(isO).map(x=>{
    const koin=ni(x.koin,MAXN);
    const tanggalCair=dk(x.tanggalCair)?x.tanggalCair:'';
    if(!tanggalCair||koin<=0)return null;
    const hariKe=Number.isInteger(x.hariKe)&&x.hariKe>=1?Math.min(365,x.hariKe):1;
    const tanggalAsal=dk(x.tanggalAsal)?x.tanggalAsal:tanggalCair;
    return{tanggalCair,koin,hariKe,tanggalAsal};
  }).filter(Boolean).slice(0,500);

  // Sanitasi Buku Besar (ledger) v2
  o.ledger=arr(o.ledger).filter(isO).map(x=>{
    const tVal=ts(x.t)||Date.now();
    const dStr=dk(x.date)?x.date:(()=>{const d=new Date(tVal);return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())})();
    const koin=num(x.koin)?Math.round(x.koin):0;
    return{
      id:dd(Sl,x.id),
      t:tVal,
      date:dStr,
      jenis:sl(x.jenis,40)||'lainnya',
      koin,
      saldoSesudah:num(x.saldoSesudah)&&x.saldoSesudah>=0?cap(Math.round(x.saldoSesudah)):0,
      refId:idc(x.refId),
      ket:sl(x.ket,260)
    };
  }).slice(0,LOG_MAX);

  o.coins=num(o.coins)?cap(Math.max(0,Math.round(o.coins))):0;
  o.coinLog=arr(o.coinLog).filter(l=>isO(l)&&num(l.t)&&num(l.n)).map(l=>({t:l.t,n:Math.round(l.n),why:sl(l.why,260)})).slice(0,LOG_MAX);
  o.buyLog=arr(o.buyLog).filter(l=>isO(l)&&num(l.t)&&num(l.price)).map(l=>({t:l.t,sid:idc(l.sid),name:sl(l.name,80),price:cap(Math.max(0,Math.round(l.price)))})).slice(0,LOG_MAX);
  const dl={}, dlEntries=[];
  if(isO(o.dayLog))for(const[k,v]of Object.entries(o.dayLog))if(dk(k)&&isO(v)&&Number.isInteger(v.t)&&Number.isInteger(v.d)&&v.t>0&&v.d>=0&&v.d<=v.t)dlEntries.push([k,{t:v.t,d:v.d}]);
  dlEntries.sort((a,b)=>a[0]<b[0]?-1:a[0]>b[0]?1:0).slice(-730).forEach(([k,v])=>{dl[k]=v}); // simpan maksimal 730 hari terbaru (2 tahun) agar tidak tumbuh tanpa batas
  o.dayLog=dl;
  o.lastDaily=dk(o.lastDaily)?o.lastDaily:'';
  o.lastBackup=num(o.lastBackup)&&o.lastBackup>0?o.lastBackup:Date.now();
  o.notes=arr(o.notes).filter(isO).map(x=>{const n={id:dd(Sn,x.id),t:Number(x.t)||Date.now(),tag:['ide','jurnal','refleksi'].includes(x.tag)?x.tag:'',text:sl(x.text,2000)};const ph=cleanPhotoIds(x.photoIds,1);if(ph.length)n.photoIds=ph;return n}).filter(x=>x.text.trim());
  o.lang=o.lang==='en'?'en':'id';
  // Pertahankan penanda v:1 jika data mentah belum dimigrasi agar boot() tahu migrasi harus dijalankan
  o.v=isV1Raw?1:2;
  if(!isO(o.rules))o.rules={};
  o.rules.perItem=cap(Math.max(1,Math.round(Number(o.rules.perItem))||20));
  o.rules.changedAt=num(o.rules.changedAt)&&o.rules.changedAt>0?Math.min(o.rules.changedAt,Date.now()):0; // tidak boleh di masa depan
  const hx=h=>typeof h==='string'&&/^#[0-9a-f]{6}$/i.test(h), dt=base.theme; // warna tema tidak valid kembali ke bawaan
  if(!isO(o.theme))o.theme={};
  o.theme={bg:hx(o.theme.bg)?o.theme.bg:dt.bg,pri:hx(o.theme.pri)?o.theme.pri:dt.pri};
  if(!isO(o.prefs))o.prefs={};
  const pmValid=['full','micro','static','off'].includes(o.prefs.petMode);
  if('petAnim' in o.prefs){ // migrasi preferensi lama petAnim ke petMode
    if(!pmValid||o.prefs.petAnim===false)o.prefs.petMode=o.prefs.petAnim===false?'static':'full';
    delete o.prefs.petAnim;
  }else if(!pmValid)o.prefs.petMode='full';
  o.prefs.petVariant=['light','dark'].includes(o.prefs.petVariant)?o.prefs.petVariant:'light';
  o.prefs.petAcc=o.prefs.petAcc!==false;
  const tsOk=(v,capMs)=>{const n=Number(v);return Number.isFinite(n)&&n>0?Math.min(n,Date.now()+capMs):0};
  if(!isO(o.pet))o.pet={};
  o.pet={proudUntil:tsOk(o.pet.proudUntil,21*60*1000),focusUntil:tsOk(o.pet.focusUntil,6*60*1000)};

  const E=isO(o.economy)?o.economy:{}, Sh=new Set(), Se=new Set(), seen=new Set();
  const kg=v=>{const n=Math.round(Number(v));return Number.isFinite(n)&&R.kursOptions.includes(n)?n:R.defaultKurs};
  const firstTs=ts(E.firstUsedAt);
  const fallbackStart=firstTs>0&&firstTs<=Date.now()?(()=>{const d=new Date(firstTs);return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())})():today();
  o.startedAt=dk(o.startedAt)?o.startedAt:fallbackStart;

  const shp=a=>arr(a).filter(isO).slice(0,60).map(x=>{const mn=Math.round(Number(x.minutes));return{id:dd(Sh,x.id),name:sl(x.name,80),minutes:clampN(mn>0?mn:R.defaultShopMinutes,1,R.maxShopMinutes)}}).filter(x=>x.name.trim());
  const pg=isO(E.pendingGmConfig)&&arr(E.pendingGmConfig.shop).length?{kursGM:kg(E.pendingGmConfig.kursGM),shop:shp(E.pendingGmConfig.shop),at:ts(E.pendingGmConfig.at)}:null;

  const rawPinId=typeof E.pinId==='string'?idc(E.pinId):'';
  const validPinId=rawPinId&&shopIds.has(rawPinId)?rawPinId:'';
  const validStreak=isO(E.streak)&&dk(E.streak.last)?{last:E.streak.last,n:Math.max(R.streakMinLevel,ni(E.streak.n,9999))}:{last:'',n:0};

  o.economy={
    kursGM:kg(E.kursGM),
    gmLockUntil:ts(E.gmLockUntil)||(o.rules.changedAt>0?o.rules.changedAt+R.gmLockDays*864e5:0),
    pendingGmConfig:pg&&pg.shop.length?pg:null,
    firstUsedAt:Math.min(Date.now(),firstTs||Date.now()),
    currentInflationPct:Number.isInteger(E.currentInflationPct)&&E.currentInflationPct>=0&&E.currentInflationPct<=R.maxInflationPct&&E.currentInflationPct%R.inflationStepPct===0?E.currentInflationPct:0,
    lastMondayEval:dk(E.lastMondayEval)?E.lastMondayEval:'',
    lastRL:num(E.lastRL)&&E.lastRL>=0?E.lastRL:0,
    rlv:E.rlv===RLV?RLV:0,
    actDay:dk(E.actDay)?E.actDay:'',
    dailyBalanceHistory:arr(E.dailyBalanceHistory).filter(h=>isO(h)&&dk(h.date)&&!seen.has(h.date)&&seen.add(h.date)).map(h=>({date:h.date,closingBalance:ni(h.closingBalance,MAXN),earnedCoins:ni(h.earnedCoins,MAXN),completedMinutes:ni(h.completedMinutes,99999)})).sort((a,b)=>a.date<b.date?-1:1).slice(-90),
    escrowCoins:ni(E.escrowCoins,MAXN),
    escrowLogs:arr(E.escrowLogs).filter(isO).slice(0,200).map(x=>({id:dd(Se,x.id),title:sl(x.title,200),minutes:ni(x.minutes,99999),coins:ni(x.coins,MAXN),date:dk(x.date)?x.date:today()})),
    streak:validStreak,
    maxSeen:dk(E.maxSeen)?E.maxSeen:'',
    hariAktif:ni(E.hariAktif,999999),
    siklusEval:ni(E.siklusEval,999999),
    pinId:validPinId,
    pinGantiAt:validPinId&&dk(E.pinGantiAt)?E.pinGantiAt:'',
    saranBeruntun:ni(E.saranBeruntun,999),
    migrasiV1Selesai:E.migrasiV1Selesai===true
  };
  return o}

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

function migrasiV1keV2(state){ // migrasi murni data v1 -> v2: idempoten untuk v:2, tanpa mutasi input, dan tervalidasi invarian
  if(!isO(state)){
    throw new Error('Migrasi dibatalkan: data sumber tidak valid.');
  }
  const clone=v=>{
    try{return JSON.parse(JSON.stringify(v))}catch(e){return{...v}}
  };

  // Aturan 1: Idempotensi — data yang sudah v: 2 dikembalikan utuh tanpa mengubah isi, urutan, maupun nilai sedikit pun
  if(state.v===2)return clone(state);

  const rawCopy=clone(state);
  const R=v2Rules();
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
      const menit=R.monsterMinutes.includes(rawMenit)?rawMenit:(isLegacy&&isLegacyMin?rawMenit:R.monsterDefaultMinutes);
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
      const isStandardDuration=R.monsterMinutes.includes(rawMenit);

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
  rawCopy.v=2;
  const hasilV2=fix(rawCopy);
  cekInvarianState(state,hasilV2);
  return hasilV2;
}

const mg=raw=>merge(DEF(),raw);
var corrupt=false; // true bila data tersimpan tidak terbaca (diamankan, lalu aplikasi mulai dari data baru)
let rev=0, storageReady=false, bootFailed=false, booting=false, importing=false, storageFailed=false, saveFailed=false, appOutdated=false, storageFailureKey='save_recovery', storageFailureType='state', storageFailureDetail='', storageRetry=true;
let hadSwController=Boolean(typeof navigator!=='undefined'&&navigator.serviceWorker&&navigator.serviceWorker.controller);
function isDbClosingError(error){
  if(!error)return false;
  const name=String(error.name||''),msg=String(error.message||'').toLowerCase();
  return name==='InvalidStateError'||msg.includes('closing')||msg.includes('closed')||msg.includes('version')}
function markAppOutdated(){
  if(appOutdated)return;
  appOutdated=true;
  clearTimeout(stT);stT=0;
  updateStorageAlert();
  toast(tx('app_update_msg'))}
if(typeof navigator!=='undefined'&&navigator.serviceWorker&&typeof navigator.serviceWorker.addEventListener==='function'){
  navigator.serviceWorker.addEventListener('controllerchange',()=>{
    if(!hadSwController){hadSwController=true;return}
    markAppOutdated()})}
// rev naik tiap save(); jadi kunci cache jd() dan tahun terlama di Perjalanan
let saveQ=Promise.resolve(); // antrean tulis IndexedDB agar simpanan yang lebih lama tidak menimpa yang lebih baru
function queueWrite(write){
  const task=saveQ.catch(()=>{}).then(write);
  saveQ=task.catch(()=>{});
  return task}
function updateStorageAlert(){
  const el=$('#storage-alert');if(!el)return;
  if(appOutdated){
    el.hidden=false;
    el.innerHTML=`<div class="storage-warning" role="status" aria-live="polite"><span>${esc(tx('app_update_msg'))}</span><button type="button" class="b s p" data-a="reloadApp">${esc(tx('app_update_btn'))}</button></div>`;
    return}
  if(bootFailed||!(storageFailed||saveFailed)){el.hidden=true;el.innerHTML='';return}
  el.hidden=false;
  el.innerHTML=`<div class="storage-warning" role="alert"><span>${esc(tx(storageFailureKey))}</span>${storageRetry?`<button type="button" class="b s" data-a="retrySave">${tx('save_retry')}</button>`:''}</div>`}
function clearStorageFailure(type){
  if(!(storageFailed||saveFailed)||(type&&storageFailureType!==type))return;
  storageFailed=false;saveFailed=false;storageFailureKey='save_recovery';storageFailureType='state';storageFailureDetail='';storageRetry=true;updateStorageAlert()}
function reportStorageFailure(error,key='save_recovery',retry=true,type='state'){
  if(appOutdated||isDbClosingError(error)){markAppOutdated();return}
  storageFailed=true;
  saveFailed=true;
  storageFailureKey=key;
  storageFailureType=type;
  storageFailureDetail=error&&typeof error.message==='string'?error.message:'';
  storageRetry=retry;
  updateStorageAlert();
  console.error('BTLB storage/migration failure',error);
  toast(tx('savefail'))}
function save(){
  if(!storageReady||importing||bootFailed||storageFailed||appOutdated)return;
  rev++;try{tEntry().closingBalance=S.coins}catch(e){} // salinan aktif tetap di memori (S); byte-nya ditulis ke IndexedDB, bukan localStorage
  let data;try{data=JSON.parse(JSON.stringify(S))}catch(e){reportStorageFailure(e);return}
  queueWrite(()=>BTLBDB.putState(data)).then(()=>clearStorageFailure('state'),reportStorageFailure)}

let stT=0; // simpan tertunda (debounce 300 ms) untuk pengetikan beruntun; flushSave() menuntaskannya saat aplikasi disembunyikan
function saveSoon(){if(appOutdated)return;clearTimeout(stT);stT=setTimeout(()=>{stT=0;save()},300)}
function flushSave(){if(stT){clearTimeout(stT);stT=0;save()}}
let S=fix(DEF()), tab='home', nd={text:'',tag:''}, setTab='pref', filter='all', open=new Set(), draft=null, jTab='daily', mo=new Date().getMonth(), yr=new Date().getFullYear(), ask=[], curQ=null, shTab='etalase', bioOpen=false, pcq='', cbDay=0, lbd=null, aturS=new Set(), fs=null, fsStack=[]; // fs = layar penuh yang sedang terbuka; fsStack = riwayat layar penuh bertingkat untuk tombol Back
let noteEdit=null; // draf foto saat dialog ubah catatan terbuka
const photoUrls=new Map(), photoLoads=new Map();
let photoGeneration=0;
function readLegacyRaw(){ // sekali, hanya bila store state masih kosong: baca localStorage lama (labos.v1 / rasagame.v1)
  let raw=null, fromOld=false;
  try{
    raw=localStorage.getItem(KEY);
    if(raw===null){raw=localStorage.getItem(OLD_KEY);fromOld=raw!==null}
  }catch(e){
    return null;
  }
  if(raw===null)return null;
  let parsed;
  try{
    parsed=JSON.parse(raw);
  }catch(e){
    corrupt=true;
    try{if(!fromOld)localStorage.setItem(KEY+'.rusak',raw)}catch(_){}
    return null;
  }
  if(!isO(parsed)){
    corrupt=true;
    return null;
  }
  return parsed;
}
function itemPhotoIds(item){
  if(!isO(item))return[];
  const out=[];
  if(Array.isArray(item.photoIds))item.photoIds.forEach(id=>{if(typeof id==='string'&&id)out.push(id)});
  if(typeof item.photoId==='string'&&item.photoId)out.push(item.photoId);
  if(Array.isArray(item.foto))item.foto.forEach(id=>{if(typeof id==='string'&&id)out.push(id)});
  else if(typeof item.foto==='string'&&item.foto)out.push(item.foto);
  return out}
function allPhotoIds(s){
  const set=new Set();
  if(!isO(s))return set;
  itemPhotoIds(s.labos).forEach(id=>set.add(id));
  (s.labosArchive||[]).forEach(a=>itemPhotoIds(a).forEach(id=>set.add(id)));
  (s.chapters||[]).forEach(ch=>itemPhotoIds(ch).forEach(id=>set.add(id)));
  (s.quests||[]).forEach(q=>itemPhotoIds(q).forEach(id=>set.add(id)));
  (s.notes||[]).forEach(n=>itemPhotoIds(n).forEach(id=>set.add(id)));
  (s.relik||[]).forEach(r=>itemPhotoIds(r).forEach(id=>set.add(id)));
  return set}
function blobBase64(blob){return new Promise((resolve,reject)=>{
  const reader=new FileReader();
  reader.onload=()=>{const result=String(reader.result||''),i=result.indexOf(',');if(i<0)reject(new Error('Invalid photo data'));else resolve(result.slice(i+1))};
  reader.onerror=()=>reject(reader.error||new Error('Could not read photo'));
  reader.readAsDataURL(blob)})}
function base64Blob(data,type){
  if(typeof data!=='string'||!/^image\/[a-z0-9.+-]+$/i.test(type))throw new Error('Invalid photo backup');
  const raw=atob(data),bytes=new Uint8Array(raw.length);
  for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i);
  return new Blob([bytes],{type})}
async function backupJSON(){
  const rawCopy=JSON.parse(JSON.stringify(S));
  const state=rawCopy.v===2?fix(rawCopy):migrasiV1keV2(rawCopy);
  const photos={};
  for(const id of allPhotoIds(state)){
    const blob=await BTLBDB.getPhoto(id);
    if(!(blob instanceof Blob))throw new Error('Missing photo: '+id);
    photos[id]={type:blob.type||'image/jpeg',data:await blobBase64(blob)};
  }
  return JSON.stringify({format:'btlb-backup',version:2,state,photos},null,2)}
function gcPhotos(){
  if(appOutdated)return Promise.resolve();
  const keep=allPhotoIds(S);
  for(const id of photoUrls.keys())if(!keep.has(id))revokePhoto(id);
  return BTLBDB.photoKeys().then(keys=>{
    const live=allPhotoIds(S),pending=new Set([
      ...(fs?.photoAdded||[]),...(fs?.photoIds||[]),...(fs?.d?.photoIds||[]),
      ...(Array.isArray(fs?.foto)?fs.foto:[]),...(Array.isArray(fs?.r?.foto)?fs.r.foto:[]),
      ...(noteEdit?.photoIds||[]),...(noteEdit?.added||[]),...(nd.photoIds||[])
    ]);
    return BTLBDB.delPhotos((keys||[]).filter(id=>!live.has(id)&&!pending.has(id)))
  }).catch(error=>console.error('BTLB photo cleanup failed',error))}
function revokePhoto(id){
  photoLoads.delete(id);
  const url=photoUrls.get(id);if(url){URL.revokeObjectURL(url);photoUrls.delete(id)}}
function resetPhotoUrls(){
  photoGeneration++;
  photoUrls.forEach(url=>URL.revokeObjectURL(url));
  photoUrls.clear();photoLoads.clear()}
function dropPhotos(ids){
  const list=[...new Set(ids||[])].filter(Boolean);list.forEach(revokePhoto);
  if(appOutdated)return Promise.resolve();
  return BTLBDB.delPhotos(list)}
function releaseDraftPhotos(closing){ // foto yang diunggah di form lalu dibatalkan tidak dibiarkan tertinggal di store photos
  if(!closing)return;
  const keep=allPhotoIds(S), ids=new Set(closing.photoAdded||[]);
  if(closing.k==='notes')(nd.photoIds||[]).forEach(id=>ids.add(id));
  dropPhotos([...ids].filter(id=>!keep.has(id)));
  if(closing.k==='notes')nd.photoIds=[]}
function abandonNoteEdit(){
  if(!noteEdit)return;
  const edit=noteEdit;noteEdit=null;
  if(edit.saved)return;
  const keep=new Set((S.notes.find(n=>n.id===edit.id)?.photoIds)||[]);
  dropPhotos((edit.added||[]).filter(id=>!keep.has(id)))}
function commitPhotoList(base,next){const drop=new Set([...(base||[]),...(fs?.photoAdded||[])]);next.forEach(id=>drop.delete(id));dropPhotos([...drop]);if(fs?.photoAdded)fs.photoAdded=fs.photoAdded.filter(id=>next.includes(id));return next}
function maxBySlot(slot){if(slot==='labos')return 3;if(slot==='note-new'||slot==='note-edit')return 1;if(slot==='quest')return fs?.d?.type==='bos'?2:fs?.d?.type==='mini'?1:0;return 0}
function draftBySlot(slot){if(slot==='labos')return fs;if(slot==='quest')return fs?.d;if(slot==='note-new')return nd;if(slot==='note-edit')return noteEdit;return null}
function photoEditor(slot,ids){
  const max=maxBySlot(slot);if(!max)return '';
  const list=ids||[], n=list.length, full=n>=max;
  const thumbs=list.map(id=>`<span class="pht"><button type="button" class="ph" data-a="phopen" data-ph="${esc(id)}" aria-label="${esc(tx('ph_open'))}"><img data-phsrc="${esc(id)}" alt=""></button><button type="button" class="phx" data-a="phdel" data-slot="${slot}" data-ph="${esc(id)}" aria-label="${esc(tx('ph_del'))}">×</button></span>`).join('');
  return `<div class="phbox" data-slot="${slot}"><div class="phs">${thumbs}</div><label class="b s phadd${full?' off':''}">${tx('ph_add')} <span class="phq">${n}/${max}</span>${full?'':`<input type="file" class="phfile" accept="image/*" data-slot="${slot}" hidden>`}</label></div>`}
function photoView(ids){
  const list=(ids||[]).filter(Boolean);if(!list.length)return '';
  return `<div class="phs phview">${list.map(id=>`<button type="button" class="ph" data-a="phopen" data-ph="${esc(id)}" aria-label="${esc(tx('ph_open'))}"><img data-phsrc="${esc(id)}" alt=""></button>`).join('')}</div>`}
function hydratePhotos(root){
  (root||document).querySelectorAll('img[data-phsrc]').forEach(img=>{
    const id=img.dataset.phsrc;if(!id)return;
    if(photoUrls.has(id)){img.src=photoUrls.get(id);return}
    if(photoLoads.has(id))return;
    const generation=photoGeneration;
    let load;
    load=BTLBDB.getPhoto(id).then(blob=>{
      if(generation!==photoGeneration||photoLoads.get(id)!==load)return;
      const targets=[...document.querySelectorAll('img[data-phsrc]')].filter(el=>el.dataset.phsrc===id);
      if(!targets.length)return;
      if(!(blob instanceof Blob)){targets.forEach(el=>el.closest('.ph,.pht')?.remove());return}
      const url=URL.createObjectURL(blob);photoUrls.set(id,url);
      targets.forEach(el=>el.src=url);
    }).catch(error=>console.error('BTLB photo load failed',id,error));
    photoLoads.set(id,load);
    load.then(()=>{if(photoLoads.get(id)===load)photoLoads.delete(id)})})}
function refreshPhotoBox(slot){
  const box=document.querySelector(`.phbox[data-slot="${slot}"]`);if(!box)return;
  box.outerHTML=photoEditor(slot,draftBySlot(slot)?.photoIds||[]);hydratePhotos()}
function compressPhoto(file){
  const encode=(source,width,height)=>new Promise((resolve,reject)=>{
    if(!(width>0&&height>0)){reject(new Error('Invalid photo dimensions'));return}
    const scale=Math.min(1,900/Math.max(width,height));
    const w=Math.max(1,Math.round(width*scale)),h=Math.max(1,Math.round(height*scale));
    const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
    const context=canvas.getContext('2d');
    if(!context){reject(new Error('Canvas unavailable'));return}
    try{
      context.drawImage(source,0,0,w,h);
      const fromDataUrl=()=>{
        const data=canvas.toDataURL('image/jpeg',0.8),i=data.indexOf(',');
        if(i<0)throw new Error('Photo encoding failed');
        const raw=atob(data.slice(i+1)),bytes=new Uint8Array(raw.length);
        for(let n=0;n<raw.length;n++)bytes[n]=raw.charCodeAt(n);
        return new Blob([bytes],{type:'image/jpeg'})};
      if(typeof canvas.toBlob==='function')canvas.toBlob(blob=>{
        if(blob)resolve(blob);
        else try{resolve(fromDataUrl())}catch(error){reject(error)}
      },'image/jpeg',0.8);
      else resolve(fromDataUrl());
    }catch(error){reject(error)}});
  const fallback=()=>new Promise((resolve,reject)=>{
    const image=new Image();let url='';
    const cleanup=()=>{if(url)URL.revokeObjectURL(url)};
    image.onload=()=>{cleanup();encode(image,image.naturalWidth,image.naturalHeight).then(resolve,reject)};
    image.onerror=()=>{cleanup();reject(new Error('Photo decode failed'))};
    try{
      if(typeof URL!=='undefined'&&typeof URL.createObjectURL==='function'){
        url=URL.createObjectURL(file);image.src=url;
      }else{
        const reader=new FileReader();
        reader.onload=()=>{const source=String(reader.result||'');if(!source.startsWith('data:image/')){reject(new Error('Photo read failed'));return}image.src=source};
        reader.onerror=()=>reject(reader.error||new Error('Photo read failed'));
        reader.readAsDataURL(file);
      }
    }catch(error){cleanup();reject(error)}});
  if(typeof createImageBitmap!=='function')return fallback();
  return createImageBitmap(file).then(bitmap=>encode(bitmap,bitmap.width,bitmap.height).then(blob=>{
    bitmap.close?.();return blob;
  },error=>{bitmap.close?.();throw error})).catch(()=>fallback())}
function trackAdded(id){if(noteEdit)noteEdit.added.push(id);else if(fs)(fs.photoAdded||(fs.photoAdded=[])).push(id)}
async function onPhotoFile(input){
  if(appOutdated){markAppOutdated();return}
  const slot=input.dataset.slot, draft=draftBySlot(slot), max=maxBySlot(slot), file=input.files&&input.files[0];
  input.value='';
  if(!draft||!file||max<1)return;
  if(!draft.photoIds)draft.photoIds=[];
  if(draft.photoIds.length>=max)return;
  let blob=null, stored=false;
  try{
    blob=await compressPhoto(file);
    const id=uid();
    await BTLBDB.putPhoto(id,blob);
    stored=true;
    const url=URL.createObjectURL(blob);photoUrls.set(id,url);
    if(draft.photoIds.length>=max){revokePhoto(id);await BTLBDB.delPhotos([id]);return}
    draft.photoIds.push(id);trackAdded(id);
    clearStorageFailure('photo');
    if(slot==='note-edit')refreshPhotoBox(slot);else render();
  }catch(e){if(blob&&!stored)reportStorageFailure(e,'photo_storage_recovery',false,'photo');else toast(tx('ph_fail'))}}
function detachPhoto(slot,id){
  const draft=draftBySlot(slot);if(!draft?.photoIds)return;
  draft.photoIds=draft.photoIds.filter(x=>x!==id);
  const fresh=(fs?.photoAdded||[]).includes(id)||(noteEdit?.added||[]).includes(id);
  if(fresh){if(fs?.photoAdded)fs.photoAdded=fs.photoAdded.filter(x=>x!==id);if(noteEdit?.added)noteEdit.added=noteEdit.added.filter(x=>x!==id);dropPhotos([id])}
  if(slot==='note-edit')refreshPhotoBox(slot);else render()}
const Q=id=>S.quests.find(q=>q.id===id);
let tt;function toast(m){const t=$('#toast');t.textContent=m;t.classList.add('on');clearTimeout(tt);tt=setTimeout(()=>t.classList.remove('on'),1800)}

/* ===== 7. LOGIKA INTI: koin, status, reset harian, kunci GM ===== */
function addCoins(n,why){S.coins=Math.min(MAXN,Math.max(0,S.coins+n));S.coinLog.unshift({t:Date.now(),n,why});S.coinLog.length=Math.min(S.coinLog.length,LOG_MAX)}
function prog(q,kids){ // progress Bos = item Bos + semua item Mini Bos di bawahnya
  const L=[...q.items];if(q.type==='bos')(kids||S.quests.filter(k=>k.parentId===q.id)).forEach(k=>L.push(...k.items));
  return[L.filter(i=>i.done).length,L.length]}
function sync(q){
  const[n,t]=prog(q), k=q.type==='bos'?S.quests.filter(x=>x.parentId===q.id):[];
  if(t||k.length)q.status=n===t&&k.every(x=>x.status==='selesai')?'selesai':n||k.some(x=>x.status!=='belum')?'berjalan':'belum';
  else{q.status='belum';delete q.doneAt} // tanpa item dan tanpa Mini Bos: kembali ke Belum
  if(q.type!=='daily'&&q.status!=='belum')q.isLocked=true} // Bos/Mini Bos mulai dikerjakan: menit dan kesulitan item terkunci
function hitungBonusMini(q){
  if(!q||q.type!=='mini')return 0;
  const anakMonster=S.quests.filter(k=>k.parentId===q.id&&k.type==='monster');
  const hasilMonster=(typeof Economy!=='undefined'&&Economy&&typeof Economy.tentukanPengali==='function')
    ?Economy.tentukanPengali(anakMonster)
    :anakMonster.map(k=>({...k,koin:koinItem(q,{minutes:k.menit,difficulty:k.kesulitan})}));
  const totalAnak=hasilMonster.reduce((a,k)=>a+(Number.isFinite(k.legacyKoin)&&k.legacyKoin>0?Math.round(k.legacyKoin):(Number(k.koin)||0)),0);
  const totalItem=q.items.reduce((a,i)=>a+koinItem(q,i),0);
  const totalDasar=totalAnak+totalItem;
  if(totalDasar<=0)return 0;
  const pakaiAturanLama=q.aturanLama===true;
  if(typeof Economy!=='undefined'&&Economy&&typeof Economy.bonusMini==='function'){
    return Economy.bonusMini(totalDasar,{aturanLama:pakaiAturanLama});
  }
  const R=v2Rules();
  return pakaiAturanLama
    ?clampN(Math.round(totalDasar*0.2),20,R.maxMiniBonus)
    :Math.min(R.maxMiniBonus,Math.round(totalDasar*0.15));
}
function upd(x){const was=x.status;sync(x);if(was!=='selesai'&&x.status==='selesai')done(x);else if(was==='selesai'&&x.status!=='selesai'){delete x.doneAt;if(x.bonusState==='pending'){delete x.bonusState;delete x.bonus;x.bonusStatus='none';x.bonusAmount=0}}} // uncheck: tanggal selesai dibuang agar arsip Perjalanan tidak salah bulan
function syncTodayLog(){ // rekaman hari berjalan diperbarui langsung (centang, uncheck, tambah, hapus item Daily)
  const L=S.quests.filter(q=>q.type==='daily').flatMap(q=>q.items), k=today();
  if(L.length)S.dayLog[k]={t:L.length,d:L.filter(i=>i.done).length};else delete S.dayLog[k]}
function syncAll(x){upd(x);const p=Q(x.parentId);if(p)upd(p);syncTodayLog()}
/* ===== 7b. EKONOMI: nilai item, bonus, streak, escrow, harga Shop, inflasi mingguan ===== */
const DIF={easy:1,medium:1.5,hard:2}, ECO=()=>S.economy;
const hq=q=>{const t=q.items.length;return t>=3?Math.max(1,Math.floor(t*.3)):Math.floor(t*.3)}; // kuota item Sulit per Bos/Mini Bos (maks 30%)
function mult(q,it){if(it.difficulty!=='hard')return DIF[it.difficulty]||1;let n=0;for(const x of q.items)if(x.difficulty==='hard'&&++n&&x===it)return n<=hq(q)?2:1.5;return 1.5} // Sulit melebihi kuota dihitung Sedang
const koinItem=(q,it)=>Math.round(clampN((it.minutes||15)*mult(q,it),5,90));
const isLk=q=>!!(q.isLocked||Q(q.parentId)?.isLocked); // Bos aktif juga mengunci Mini Bos di dalamnya
function tEntry(){const H=ECO().dailyBalanceHistory,k=today();let h=H.find(x=>x.date===k);if(!h){h={date:k,closingBalance:S.coins,earnedCoins:0,completedMinutes:0};H.push(h);if(H.length>90)H.shift()}return h}
function earn(n,why,mins,hold){if(!(n>0))return;const E=ECO(); // satu-satunya pintu koin masuk: saldo aktif atau escrow (tidak pernah ada potongan)
  if(hold){E.escrowCoins=Math.min(MAXN,E.escrowCoins+n);E.escrowLogs.unshift({id:uid(),title:why,minutes:mins||0,coins:n,date:today()});E.escrowLogs.length=Math.min(E.escrowLogs.length,200)}
  else{addCoins(n,why);tEntry().earnedCoins+=n}}
const over=()=>tEntry().completedMinutes>600; // plafon wajar 10 jam per hari
const dItems=()=>S.quests.filter(q=>q.type==='daily').flatMap(q=>q.items);
function prio(){const L=dItems(),ids=new Set(L.filter(i=>i.pri).slice(0,3).map(i=>i.id));for(const i of L.filter(i=>i.star)){if(ids.size>=3)break;ids.add(i.id)}for(const i of L){if(ids.size>=3)break;ids.add(i.id)}return ids} // bintang dulu, sisanya diisi dari urutan teratas
const sNow=()=>{const s=ECO().streak,t=today();return Math.min(.25,.05*(s.last===t?s.n-1:s.last===prevDay(t)?s.n:0))}; // +5% per hari beruntun sebelumnya, maks +25%
const act15=()=>ECO().actDay===today();
function settleStreak(late){if(!act15())return;const r=sNow();let tot=0;dItems().forEach(i=>{if(i.done&&i.pri&&!i.sb){i.sb=true;const b=Math.round(i.coins*r);if(b>0){earn(b,tx('st_bonus')+i.text);tot+=b}}});if(tot>0){const m='+'+tot+' '+tx('coin_u')+' ('+tx('st_bonus').replace(/:\s*$/,'')+')';if(late)setTimeout(()=>toast(m),900);else toast(m)}} // cairkan selisih bonus streak; satu toast gabungan, ditunda bila koin utama baru masuk
function payDaily(it){const full=prio().has(it.id)&&dItems().filter(i=>i.pri).length<3,v=full?it.coins:1; // v = koin aktual; sama dengan yang dihitung pratinjau (dv)
  if(full){it.pri=true;const s=ECO().streak,t=today();if(s.last!==t){s.n=s.last===prevDay(t)?s.n+1:1;s.last=t}}
  it.got=v;earn(v,tx('cl_chk')+it.text);toast('+'+v+' '+tx('coin_u'));
  if(full)settleStreak(1)}
function payItem(q,it){const h=tEntry(),v=koinItem(q,it),hold=(h.completedMinutes+it.minutes)>600; // lewat 600 menit: koin masuk escrow; catat paidDay agar penghapusan hari lain tidak memotong menit hari ini
  it.paidDay=today();h.completedMinutes+=it.minutes;earn(v,tx('cl_chk')+it.text,it.minutes,hold);
  toast(hold?tx('esc_toast',v):'+'+v+' '+tx('coin_u'));
  if(it.minutes>=15){ECO().actDay=today();settleStreak(1)}}
function payBosDiv(p){ // cairkan dividen Bos 30% dari total bonus Mini Bos (15-1500) bila semua bonus Mini Bos sudah cair dan total bonus > 0
  if(!p||p.type!=='bos'||p.status!=='selesai'||p.divPaid)return;
  const kids=S.quests.filter(k=>k.parentId===p.id), b=kids.reduce((a,k)=>a+(k.bonus||0),0);
  if(kids.some(k=>k.bonusState==='pending')||!(prog(p)[1]>0&&b>0))return;
  p.divPaid=true;const v=clampN(Math.round(b*.3),15,1500);earn(v,tx('cl_div')+p.title,0,over());setTimeout(()=>toast(tx('r_div',v)),900)}
function payBonus(x){if(x.bonusState!=='pending')return;x.bonusState='paid';x.bonusStatus='cair';earn(x.bonus,tx('cl_bonus')+x.title,0,over());toast(tx('r_paid',x.bonus));payBosDiv(Q(x.parentId))}
const basePrice=x=>Math.round(x.minutes*ECO().kursGM*(x.minutes>60?1.25:1));
const price=x=>{const b=basePrice(x);return Math.max(b,Math.round(b*(1+ECO().currentInflationPct/100)))};
const wkLimit=x=>x.minutes>=480?1:x.minutes>=45?3:Infinity;
const monK=k=>{const[y,m,d]=k.split('-').map(Number);return dayShift(k,-((new Date(y,m-1,d).getDay()+6)%7))}; // Senin pekan ini
const monTs=k=>{const[y,m,d]=k.split('-').map(Number);return new Date(y,m-1,d).getTime()};
const wkLeft=x=>Math.max(0,wkLimit(x)-S.buyLog.filter(b=>b.sid===x.id&&b.t>=monTs(monK(today()))).length);
const RL_FREE=21, rlPct=rl=>rl<RL_FREE?0:Math.min(100,(Math.floor((rl-RL_FREE)/7)+1)*10); // rl = hari pendapatan yang tertahan sebagai saldo; bebas inflasi sampai 3 minggu, lalu +10% tiap 7 hari tambahan (maks 100%)
function calcRL(){const E=ECO(),H=[...E.dailyBalanceHistory].sort((a,b)=>a.date<b.date?-1:1),t=today(),m=new Map(H.map(h=>[h.date,h])),from=dayShift(t,-7);
  let prev=null,sum=0;H.forEach(h=>{if(h.date<from)prev=h.closingBalance});if(prev===null)prev=0;
  for(let i=7;i>=1;i--){const h=m.get(dayShift(t,-i));if(h)prev=h.closingBalance;sum+=prev} // hari tanpa catatan membawa saldo terakhir
  const w=clampN((Date.now()-E.firstUsedAt)/6048e5,1,4),f4=dayShift(t,-28); // jendela pendapatan kontinu 1-4 minggu: tidak ada lonjakan saat masa tenggang berakhir
  const inWin=H.filter(h=>h.date>=f4&&h.date<t), activeDays=inWin.filter(h=>h.earnedCoins>0).length;
  const denom=Math.min(w*7,Math.max(4,activeDays)); // pembagi hari aktif minimal 4 hari agar kembali aktif setelah vakum panjang tidak memicu lonjakan inflasi mendadak
  const e=inWin.reduce((a,h)=>a+h.earnedCoins,0)/denom, rl=e<=0?0:(sum/7)/e; // TWAB7 / pendapatan harian rata-rata aktif
  return Number.isFinite(rl)?rl:0}
function evalMonday(){const E=ECO(),k=monK(today());const pg=E.pendingGmConfig;if(pg&&Date.now()>=pg.at){E.kursGM=pg.kursGM;S.shop=pg.shop.map(x=>({...x}));E.pendingGmConfig=null;save()}
  if(k<=E.lastMondayEval&&E.rlv===RLV)return false; // sekali per Senin baru (dan sekali lagi setelah rumus RL diperbarui)
  const rl=calcRL();E.lastRL=Math.round(rl*10)/10;
  E.currentInflationPct=Date.now()-E.firstUsedAt<14*864e5?0:rlPct(rl); // masa tenggang 2 minggu = 0%
  E.lastMondayEval=k;E.rlv=RLV;save();return true}
function selChange(el,d){const q=Q(d.q),it=q&&q.items.find(i=>i.id===d.i);
  if(d.sel==='gkurs'){if(draft&&!locked())draft.kurs=el.value;return}
  if(!it)return;
  if(d.sel==='icoin'&&q.type==='daily')it.coins=clampN(Math.round(+el.value)||10,10,30);
  else if(q.type!=='daily'&&!isLk(q)){if(d.sel==='imin'&&MINS.includes(+el.value))it.minutes=+el.value;if(d.sel==='idif'&&DIF[el.value])it.difficulty=el.value}
  else toast(tx('q_lock'));
  save();render()}
const starB=(q,it)=>`<button type="button" class="b s st${it.star?' on':''}" data-a="star" data-q="${q.id}" data-i="${it.id}" aria-pressed="${!!it.star}" aria-label="${esc(tx(it.star?'star_on':'star_off'))}">${it.star?'★':'☆'}</button>`;
const dv=(it,pr)=>it.paid?(it.got||(it.pri?it.coins:1)):(pr.has(it.id)?it.coins:1); // koin yang tampil = koin yang benar-benar cair (item sudah dibayar) atau yang akan cair
const dRow=(q,it,pr)=>`<div class="drw"><label class="ck"><input type="checkbox" data-a="chk" data-q="${q.id}" data-i="${it.id}" ${it.done?'checked':''}><span class="${it.done?'dn':''}">${esc(it.text)}</span><small class="tg">+${dv(it,pr)}</small></label>${starB(q,it)}</div>`;
function stNote(){const r=sNow();return r>0&&dItems().some(i=>i.done&&i.pri&&!i.sb)&&!act15()?`<p class="note">${tx('st_wait')}</p>`:r>0?`<p class="note">${tx('st_now',Math.round(r*100))}</p>`:''}
const escBar=()=>{const n=ECO().escrowCoins;return n>0?`<div class="c" role="status"><p class="note" style="margin-top:0">${tx('esc_msg',n)}</p><button type="button" class="b s p" data-a="escr">${tx('esc_btn',n)}</button></div>`:''};
function openEsc(){const E=ECO();$('#dlg').innerHTML=`<h2>${tx('esc_t')}</h2><p class="note">${tx('esc_n')}</p>${E.escrowLogs.map(l=>`<div class="log"><span>${esc(l.title)}<small>${l.minutes?tx('s_min',l.minutes)+' · ':''}${esc(l.date)}</small></span><b class="in">+${l.coins}</b></div>`).join('')}<p><b>${tx('esc_tot',E.escrowCoins)}</b></p><div class="acts"><button type="button" class="b" data-a="close">${tx('close')}</button><button type="button" class="b p" data-a="escy">${tx('esc_ok')}</button></div>`;showD()}
function done(x){ // dipanggil saat quest baru saja selesai
  if(x.type==='daily')return;
  x.doneAt=Date.now();Pet.markProud();
  if(x.type==='mini'&&!x.bonusState){
    const b=hitungBonusMini(x);
    x.bonus=b;
    if(b>0){x.bonusState='pending';x.bonusStatus='menunggu';x.bonusAmount=b}
  }
  if(x.type==='bos')payBosDiv(x); // jangan kunci divPaid jika total bonus Mini Bos 0 atau masih ada Mini Bos pending
  if(x.type==='bos'||!Q(x.parentId)||x.bonusState==='pending')ask.push(x.id)}
const dayShift=(k,n)=>{const[y,m,d]=k.split('-').map(Number),t=new Date(y,m-1,d+n);return t.getFullYear()+'-'+pad(t.getMonth()+1)+'-'+pad(t.getDate())}, prevDay=k=>dayShift(k,-1);
function dailyReset(){ // Daily Quest direset tiap ganti hari; hanya maju (jam perangkat mundur tidak mereset hari berjalan); evaluasi harga tiap Senin baru
  const ev=evalMonday();
  if(!S.lastDaily){S.lastDaily=today();save();return ev}
  if(today()<=S.lastDaily)return ev;
  const dq=S.quests.filter(q=>q.type==='daily'), L=dq.flatMap(q=>q.items); // rekam hasil hari yang baru berakhir
  if(L.length)S.dayLog[S.lastDaily]={t:L.length,d:L.filter(i=>i.done).length}; // hanya hari terakhir yang dibuka dicatat; hari vakum tetap "tanpa data" agar konsistensi bulanan tidak anjlok
  dq.forEach(q=>{q.items.forEach(i=>{i.done=false;i.paid=false;i.pri=false;i.sb=false;delete i.got});q.status='belum'});
  S.lastDaily=today();save();return true} // rekaman hari ini baru dibuat saat Daily disentuh (syncTodayLog), bukan di sini
const lockedUntil=()=>ECO().gmLockUntil, locked=()=>Date.now()<lockedUntil(); // kunci kebijakan GM 14 hari
function delQuest(id){const q=Q(id),p=Q(q?.parentId);if(q?.photoIds)dropPhotos(q.photoIds);S.quests=S.quests.filter(x=>x.id!==id);S.quests.forEach(x=>{if(x.parentId===id)x.parentId=null});if(p){upd(p);payBosDiv(p)}}
function commit(){save();render();askNext()}
function resetUI(){
  resetPhotoUrls();clearTimeout(qSearchTimer);clearTimeout(nSearchTimer);qSearchTimer=0;nSearchTimer=0;
  open.clear();doneOpen=null;ask=[];curQ=null;qSearch='';nSearch='';nTagF='all';shTab='etalase';bioOpen=false;pcq='';cbDay=0;questLim=PAGE;doneLim=PAGE;nLim=PAGE;lbd=null;aturS.clear();fsClear()} // bersihkan state tampilan setelah data diganti
function leave(){qSearch='';nSearch='';questLim=PAGE;doneLim=PAGE;nLim=PAGE} // kata kunci cari direset saat pindah ke Beranda atau menu lain
function gmSave(){ // validasi draft GM (kurs 2-5, durasi 1-480); perubahan langsung berlaku saat disimpan lalu terkunci 14 hari
  const bad=v=>{const n=Number(v);return String(v??'').trim()===''||!Number.isInteger(n)||n<1||n>480};
  if(draft.shop.some(x=>!x.name.trim())){toast(tx('gm_noname'));return}
  if(draft.shop.some(x=>bad(x.minutes))){toast(tx('gm_minerr'));return}
  const kursGM=clampN(Math.round(+draft.kurs)||3,2,5), shop=draft.shop.map(x=>({id:x.id,name:x.name.trim(),minutes:+x.minutes})), E=ECO(), base={kursGM:E.kursGM,shop:S.shop};
  if(JSON.stringify([kursGM,shop])===JSON.stringify([base.kursGM,base.shop.map(x=>({id:x.id,name:x.name,minutes:x.minutes}))])){toast(tx('gm_nochg'));return}
  askConfirm(tx('gm_conf',LOCK_DAYS),()=>{const G=ECO();G.kursGM=kursGM;S.shop=shop.map(x=>({...x}));G.pendingGmConfig=null;G.gmLockUntil=Date.now()+LOCK_DAYS*864e5;S.rules.changedAt=Date.now();draft=null;toast(tx('gm_saved'));commit()})}

/* ===== 8. TAMPILAN: tiap menu satu fungsi (menu bawah: Quest, Shop, Perjalanan, Profil, Pengaturan) ===== */
const hasData=(st=S)=>{
  if(!isO(st))return false;
  const d=DEF(),e=isO(st.economy)?st.economy:d.economy;
  return (Array.isArray(st.quests)&&st.quests.length>0)
    ||(Array.isArray(st.relik)&&st.relik.length>0)
    ||(Array.isArray(st.chapters)&&st.chapters.length>0)
    ||(Array.isArray(st.menunggu)&&st.menunggu.length>0)
    ||(Array.isArray(st.ledger)&&st.ledger.length>0)
    ||(Array.isArray(st.notes)&&st.notes.length>0)
    ||(Number(st.coins)||0)>0
    ||(Array.isArray(st.coinLog)&&st.coinLog.length>0)
    ||(Array.isArray(st.buyLog)&&st.buyLog.length>0)
    ||(isO(st.dayLog)&&Object.keys(st.dayLog).length>0)
    ||JSON.stringify(st.profile)!==JSON.stringify(d.profile)||!!st.labos||(Array.isArray(st.labosArchive)&&st.labosArchive.length>0)
    ||st.lang!==d.lang||JSON.stringify(st.theme)!==JSON.stringify(d.theme)||JSON.stringify(st.prefs)!==JSON.stringify(d.prefs)
    ||JSON.stringify(st.shop)!==JSON.stringify(d.shop)||(st.rules?.changedAt||0)>0||(st.rules?.perItem??d.rules.perItem)!==d.rules.perItem
    ||e.kursGM!==d.economy.kursGM||(e.gmLockUntil||0)>0||!!e.pendingGmConfig||(e.currentInflationPct||0)>0
    ||(e.escrowCoins||0)>0||(Array.isArray(e.escrowLogs)&&e.escrowLogs.length>0)||(e.streak?.n||0)>0
    ||(Array.isArray(e.dailyBalanceHistory)&&e.dailyBalanceHistory.some(h=>h.closingBalance>0||h.earnedCoins>0||h.completedMinutes>0))};
const bkAge=()=>Math.floor((Date.now()-S.lastBackup)/864e5), bkDue=()=>hasData()&&Date.now()-S.lastBackup>BK_DAYS*864e5;
function bkDot(){const g=$('#gear');if(!g)return;const due=bkDue();g.classList.toggle('dot',due);g.setAttribute('aria-label',tx('tab_pengaturan')+(due?' ('+tx('bk_dot')+')':''))} // titik penanda di ikon Pengaturan
function render(){
  updateStorageAlert();
  if(bootFailed){
    Pet.stop();
    document.body.classList.remove('fsv');
    $('#coins').textContent='—';
    $('#gear').disabled=true;
    $('#app').innerHTML=`<section class="c" role="alert"><h2>${tx('db_title')}</h2><p class="note">${tx('db_failed')}</p>${storageFailureDetail?`<p class="note" style="font-family:monospace;font-size:.85em">${esc(storageFailureDetail)}</p>`:''}<button type="button" class="b p" data-a="retrydb" ${booting?'disabled':''}>${tx('db_retry')}</button></section>`;
    $('#nav').innerHTML='';
    updateStorageAlert();
    return
  }
  $('#gear').disabled=false;
  document.documentElement.lang=S.lang;
  document.body.dataset.petMode=S.prefs.petMode||'full';
  $('#coins').textContent=S.coins;$('#cu').textContent=tx('coin_u');$('.coin').setAttribute('aria-label',tx('coin_a'));$('.ttlb').title='Last Boss';
  $('#phlb .phlbx')?.setAttribute('aria-label',tx('ph_close'));
  if(fs){Pet.stop();fsRead();document.body.classList.add('fsv');
    const FV={notes:vFsNotes,labos:vFsLabos,quest:vFsQuest,prof:vFsProf,pcat:vFsPcat,pview:vFsPview,pedit:vFsPedit,picon:vFsPicon,pfrows:vFsPfrows};
    $('#app').innerHTML=(FV[fs.k]||vFsQuest)();
    const f=$('#fsf');if(f)f.onsubmit=fsSubmit;
    if(fs.k==='picon')$('#app .ic.sel')?.scrollIntoView?.({block:'nearest'});
    hydratePhotos();
    return} // layar penuh menggantikan isi halaman; menu dan header disembunyikan lewat body.fsv
  document.body.classList.remove('fsv');
  const V={home:vHome,quest:vQuest,shop:vShop,perjalanan:vJourney,profil:vProfile,pengaturan:vSettings};
  if(!V[tab])tab='home';
  $('#app').innerHTML=(tab==='home'?'':`<div class="pgh"><h2>${tx('tab_'+tab)}</h2>${tab==='quest'?`<button type="button" class="b s p" data-a="newq">${tx('newq')}</button>`:''}</div>`)+V[tab]();
  const pb=$('.pet-btn');if(pb)pb.setAttribute('aria-label',tx('pet_a'));
  if(tab==='home'&&$('#pet'))Pet.start();else Pet.stop();
  $('#nav').innerHTML=NAV.map(([k,ic])=>`<button type="button" class="nv${tab===k?' on':''}" data-a="${k==='home'?'home':'tab'}" data-k="${k}" ${tab===k?'aria-current="page"':''}>${ico(ic)}<span>${tx('tab_'+k)}</span></button>`).join('');
  const g=$('#gear');g.innerHTML=ico('gear');g.classList.toggle('on',tab==='pengaturan');bkDot();
  if(tab==='perjalanan'){const g=$('.jg'),o=$('.jc.on');if(g&&o)g.scrollLeft=Math.max(0,o.offsetLeft-(g.clientWidth-o.offsetWidth)/2)} // strip tab ikut tergeser ke tab aktif
  if(tab==='profil')fitBio();if(tab==='pengaturan')updateDataSize();hydratePhotos()}
const NAV=[['home','sun'],['quest','sword'],['perjalanan','compass'],['shop','bag'],['profil','idcard']]; // menu bawah; Pengaturan ada di ikon ⚙ header
function fitBio(){const b=$('#bio'),x=$('#biox');if(!b||!x)return;x.hidden=bioOpen?false:!(b.scrollHeight>b.clientHeight+1)} // tombol Selengkapnya hanya muncul bila Bio terpotong 3 baris
function vHome(){ // "Ruang Hari Ini": 1 target santai, ritual Daily, fokus Bos utama, tangkap pikiran cepat
  const old=bkDue()&&!bkHide; // pengingat cadangan (bisa ditutup sementara)
  const bk=old?`<div class="c" role="status"><p class="note" style="margin-top:0">${tx('d_rem',bkAge())}</p><div class="acts"><button type="button" class="b s" data-a="bkx">${tx('bk_later')}</button><button type="button" class="b s p" data-a="bkgo">${tx('bk_go')}</button></div></div>`:'';
  const lastN=S.notes.reduce((a,x)=>!a||x.t>a.t?x:a,null); // catatan terbaru menurut waktu
  const zl=`<button type="button" class="c hcard hpet pet-btn" data-a="petc" aria-label="${esc(tx('pet_a'))}">${Pet.markup()}</button>`;
  const zr=`<button type="button" class="c hcard" data-a="to_notes" aria-label="${esc(tx('jt_catatan'))}"><span class="hch">${ico('pen')}<b>${tx('hn_note')}</b>${S.notes.length>0?`<span class="bdg">${S.notes.length}</span>`:''}</span>`
    +(lastN?`<span class="hcb">${esc(lastN.text)}</span><span class="hcf">${fmt(lastN.t)}</span>`
    :`<span class="hcb" style="color:var(--mut)">${tx('n_ph')}</span><span class="hcf"><b style="color:var(--pri)">+ ${tx('j_write')}</b></span>`)+`</button>`;
  const z1=`<div class="htop2">${zl}${zr}</div>`; // dua kartu sejajar: Pet (kiri) dan Catatan (kanan)
  const ds=S.quests.filter(q=>q.type==='daily'), all=ds.flatMap(q=>q.items), dn=all.filter(i=>i.done).length, pr=prio(), sn=stNote();
  const z2=`<section class="c"><div class="zt"><h3>${tx('hz_daily')}</h3>${all.length?`<small>${dn}/${all.length}</small>`:''}</div>${sn}`
  +(ds.length?ds.map(q=>(ds.length>1?`<b class="sub">${esc(q.title)}</b>`:'')+(q.items.length?q.items.map(it=>dRow(q,it,pr)).join(''):`<p class="note">${tx('hz_noit')}</p><button type="button" class="b s" data-a="toq" data-f="daily" data-q="${q.id}">${tx('hz_open')}</button>`)).join('')
    :`<p class="note">${tx('hz_nod')}</p><button type="button" class="b s p" data-a="newd">${tx('hz_newd')}</button>`)+`</section>`;
  const bo=S.quests.filter(q=>q.type==='bos'&&q.status!=='selesai').sort((a,b)=>(b.linkedToLabos?1:0)-(a.linkedToLabos?1:0)||(b.status==='berjalan'?1:0)-(a.status==='berjalan'?1:0))[0]; // Bos yang terhubung LABOS diutamakan, lalu yang berjalan
  let z3=`<section class="c"><div class="zt"><h3>${tx('hz_boss')}</h3>`;
  if(bo){const[pn,pt]=prog(bo), steps=[bo,...S.quests.filter(k=>k.parentId===bo.id&&k.status!=='selesai')].flatMap(q=>q.items.filter(i=>!i.done).map(i=>({q,i}))).slice(0,3);
    z3+=`<button type="button" class="b s" data-a="toq" data-f="bos" data-q="${bo.id}">${tx('hz_open')}</button></div><b class="bt">${bo.linkedToLabos&&S.labos?'<span class="lbm">✦</span>':''}${esc(bo.title)}</b> <small>${tx('q_prog',pn,pt,pt?Math.round(pn/pt*100):0)}</small><div class="bar"><i style="width:${pt?pn/pt*100:0}%"></i></div>${photoView(bo.photoIds)}`
    +(steps.length?`<h4 class="sub">${tx('hz_next')}</h4>`+steps.map(({q,i})=>`<label class="ck"><input type="checkbox" data-a="chk" data-q="${q.id}" data-i="${i.id}"><span>${esc(i.text)}</span></label>`).join(''):`<p class="note">${tx(pt?'hz_nost':'hz_nost0')}</p>`)+`</section>`}
  else z3+=`</div><p class="note">${tx('hz_nob')}</p><button type="button" class="b s p" data-a="newb">${tx('hz_newb')}</button></section>`;
  return '<div class="home">'+escBar()+bk+z1+z2+z3+'</div>'}

/* ===== LABOS & LAYAR PENUH BERTINGKAT (fs + fsStack): menggantikan <dialog> untuk form LABOS, Quest, Catatan, dan seluruh alur Profil ===== */
function lbRead(){const g=id=>($('#'+id)?.value||'').trim();return{title:g('lbt'),why:g('lbw'),futureScene:g('lbs'),photoIds:[...(fs?.photoIds||[])]}}
function fsClear(){const n=fsDepth;fsDepth=0;if(n>0){skip+=n;try{history.go(-n)}catch(e){skip=Math.max(0,skip-n)}}fsStack=[];fs=null;wantF=0}
function fsShow(o){
  if(fs){fsRead();fsStack.push(fs)}
  o.sy=scrollY;fs=o;
  if(skip>0)wantF++;else if(hp({fs:fsDepth+1}))fsDepth++;
  scrollTo(0,0);render();
  if(o.k==='quest'&&o.isNew)$('#fx_t')?.focus({preventScroll:true});
  if(o.k==='prof')$('#app [name=n]')?.focus({preventScroll:true});
  if(o.k==='pedit'&&!o.id)$('#app [name=ti]')?.focus({preventScroll:true})}
function fsPop(){
  const closing=fs;
  if(fsStack.length>0){const prev=fsStack.pop(),sy=prev.sy||0;releaseDraftPhotos(closing);fs=prev;render();scrollTo(0,sy);return}
  const sy=fs?fs.sy||0:0;releaseDraftPhotos(closing);fs=null;render();scrollTo(0,sy);askNext()} // tutup seluruh tumpukan layar penuh; posisi gulir beranda/menu dikembalikan
function fsClose(){if(!fs)return;if(fsDepth>0){fsDepth--;hback()}else if(wantF>0)wantF--;fsPop()} // mundur satu tingkat di tumpukan layar penuh dan sinkron dengan riwayat browser
function fsRead(){ // ambil isi form ke draf sebelum digambar ulang agar ketikan pengguna tidak pernah hilang
  if(!fs)return;
  if(fs.noread){fs.noread=false;return}
  if(fs.k==='notes'){const t=$('#nt'),g=$('#ntag');if(t)nd.text=t.value;if(g)nd.tag=NTAGS.includes(g.value)?g.value:'';return}
  if(fs.k==='pfrows'){document.querySelectorAll('#app [data-pr]').forEach(el=>{const n=+el.dataset.n,f=el.dataset.pr;if(fs.rows[n]===undefined)return;if(f==='_')fs.rows[n]=el.value;else fs.rows[n][f]=el.value});return}
  const f=$('#fsf');if(!f)return;
  if(fs.k==='labos'){if($('#lbt'))lbd=lbRead();return}
  if(fs.k==='prof'){const v=new FormData(f);fs.name=String(v.get('n')??fs.name);fs.bio=String(v.get('b')??fs.bio);return}
  if(fs.k==='pedit'){const v=new FormData(f);fs.title=String(v.get('ti')??fs.title);if(fs.g==='skills'){fs.level=String(v.get('lv')??fs.level);fs.desc=String(v.get('ds')??fs.desc)}else{const tn=$('#tn');if(tn)fs.traitDraft=tn.value}return}
  if(fs.k==='quest'){const v=Object.fromEntries(new FormData(f)),d=fs.d;
    d.title=v.title??d.title;d.note=v.note??d.note;d.steps=v.steps??d.steps;
    if(v.parent!==undefined)d.parent=v.parent;if(v.status!==undefined)d.status=v.status;
    if(f.elements.linked)d.linked=f.elements.linked.checked}}
function vFsLabos(){
  const L=lbd||S.labos||{title:'',why:'',futureScene:''}, has=!!S.labos, conf=fs.conf;
  return `<form id="fsf" class="lbf" novalidate autocomplete="off"><div class="fsb"><button type="button" class="b" data-a="fsx">${tx('fs_back')}</button><h2>${tx('lb_t')}</h2></div>
  <p class="lbk" style="margin-top:14px">${tx('lb_k')}</p><p class="note">${tx('lb_sub')}</p>
  <label for="lbt">${tx('lb_name')}</label><input type="text" id="lbt" name="title" maxlength="120" value="${esc(L.title)}" placeholder="${esc(tx('lb_ph'))}">
  <label for="lbw">${tx('lb_why')}</label><textarea id="lbw" name="why" rows="5" maxlength="600">${esc(L.why)}</textarea>
  <label for="lbs">${tx('lb_scene')}</label><textarea id="lbs" name="scene" rows="5" maxlength="600">${esc(L.futureScene)}</textarea>
  ${photoEditor('labos',fs.photoIds)}
  ${conf?`<p class="note" role="alert" style="font-weight:700;margin-top:18px">${tx(conf==='capai'?'lb_cq2':'lb_cq1')}</p><div class="fsa"><button type="button" class="b" data-a="lbn">${tx('cancel')}</button><button type="button" class="b p" data-a="lby" data-k="${conf}">${tx('lb_yes')}</button></div>`
  :`<div class="fsa">${has?`<button type="button" class="b" data-a="lbg" data-k="ganti">${tx('lb_swap')}</button><button type="button" class="b" data-a="lbg" data-k="capai">${tx('lb_done')}</button>`:''}<button class="b p">${tx('lb_save')}</button></div>`}</form>`}
const fsAuto=()=>{const{q,d,isNew}=fs,hi=!!(q&&q.items&&q.items.length); // status otomatis mengikuti progres item
  return (d.type==='daily'&&!hi)||(!isNew&&(hi||(d.type==='bos'&&S.quests.some(k=>k.parentId===q.id))))};
function openQ(q,pre){ // buka form Bos / Mini Bos / Daily Quest sebagai layar penuh (tipe awal mengikuti filter aktif bila tidak ditentukan)
  const isNew=!q, b=q||{type:!pre&&(filter==='bos'||filter==='daily')?filter:'mini',status:'belum',title:'',note:'',...pre};
  fsShow({k:'quest',q:q||null,isNew,photoAdded:[],photoBase:[...(q?.photoIds||[])],d:{title:b.title||'',note:b.note||'',type:b.type,status:b.status||'belum',parent:b.parentId||'',linked:!!b.linkedToLabos,steps:'',photoIds:[...(b.photoIds||[])]}})}
function vFsQuest(){
  const{q,d,isNew}=fs, T=d.type, hi=!!(q&&q.items&&q.items.length), auto=fsAuto(), stVal=auto?(T==='daily'&&!hi?'belum':(q?q.status:'belum')):d.status, bos=S.quests.filter(b=>b.type==='bos'&&b.id!==(q&&q.id));
  const opt=(o,cur)=>Object.entries(o).map(([k,v])=>`<option value="${k}" ${cur===k?'selected':''}>${v}</option>`).join('');
  return `<form id="fsf" novalidate autocomplete="off"><div class="fsb"><button type="button" class="b" data-a="fsx">${tx('fs_back')}</button><h2>${tx('fs_'+T+(isNew?'_new':'_edit'))}</h2></div>
  <label>${tx('f_type')}</label><div class="ty" role="group" aria-label="${esc(tx('f_type'))}">${['bos','mini','daily'].map(k=>`<button type="button" class="b s${T===k?' on':''}" data-a="fst" data-k="${k}" aria-pressed="${T===k}">${TP[k]}</button>`).join('')}</div>
  <label for="fx_t">${tx('f_title')}</label><input type="text" id="fx_t" name="title" maxlength="120" value="${esc(d.title)}">
  <label for="fx_n">${tx('f_note')}</label><textarea id="fx_n" name="note" rows="3" maxlength="300">${esc(d.note)}</textarea>
  ${T==='daily'?'':photoEditor('quest',d.photoIds)}
  ${T==='mini'?`<label for="fx_p">${tx('f_parent')}</label><select id="fx_p" name="parent"><option value="">${tx('none')}</option>${bos.map(b=>`<option value="${b.id}" ${d.parent===b.id?'selected':''}>${esc(b.title)}</option>`).join('')}</select>`:''}
  <label for="fx_s">${tx('f_status')}</label><select id="fx_s" name="status" ${auto?'disabled':''}>${opt(ST,stVal)}</select>${auto?`<small class="note">${tx('f_auto')}</small>`:''}
  ${T==='bos'?`<label class="ckr"><input type="checkbox" name="linked" ${d.linked?'checked':''}>${tx('lb_link')}</label>`:''}
  <label for="fx_l">${tx('fs_steps')}</label><textarea id="fx_l" name="steps" rows="4" maxlength="6000" placeholder="${esc(tx('fs_stepsp'))}">${esc(d.steps)}</textarea><small class="note">${tx(T==='daily'?'fs_stepsd':'fs_stepsn')}</small>
  <div class="fsa"><button type="button" class="b" data-a="fsx">${tx('cancel')}</button><button class="b p">${tx('save')}</button></div></form>`}
function fsSubmit(e){
  e.preventDefault();if(!fs)return;fsRead();
  if(fs.k==='labos'){ // simpan LABOS (Enter saat konfirmasi tidak menyimpan)
    if(fs.conf)return;const v=lbd||lbRead();
    v.photoIds=[...(fs.photoIds||[])];
    if(!v.title){toast(tx('lb_need'));$('#lbt')?.focus();return}
    const next=commitPhotoList(fs.photoBase,cleanPhotoIds(v.photoIds,3));
    if(next.length)v.photoIds=next;else delete v.photoIds;
    if(S.labos){Object.assign(S.labos,v);if(next.length)S.labos.photoIds=next;else delete S.labos.photoIds}else S.labos={id:uid(),...v,startedAt:Date.now()};
    lbd=null;save();fsClose();toast(tx('lb_saved'));return}
  if(fs.k==='prof'){ // simpan nama & bio Profil
    S.profile.name=fs.name.trim();S.profile.bio=fs.bio.trim();bioOpen=false;save();fsClose();return}
  if(fs.k==='pedit'){ // simpan Karakteristik / Keahlian
    const tn=$('#tn');
    if(tn&&document.activeElement===tn){if(tn.value.trim()){fs.traits.push(tn.value.trim());fs.traitDraft='';fs.noread=true;render();$('#tn')?.focus()}return} // Enter di kolom ciri: tambah ciri, tetap di form
    if(!fs.title.trim()){toast(tx('p_need'));$('#app [name=ti]')?.focus();return}
    if(fs.traitDraft&&fs.traitDraft.trim())fs.traits.push(fs.traitDraft.trim());
    const P=S.profile[fs.g], isS=fs.g==='skills';let r=fs.id&&P.find(x=>x.id===fs.id);
    if(!r){r={id:uid()};P.push(r)}
    r.icon=hasI(fs.icon)?fs.icon:'award';
    if(isS){r.name=fs.title.trim();r.level=LV.includes(fs.level)?fs.level:'Pemula';r.desc=fs.desc.trim()}else{r.title=fs.title.trim();r.traits=fs.traits}
    save();fsClose();return}
  if(fs.k==='pfrows'){ // simpan baris Kepribadian / Hobi / Sedang dipelajari
    const g=fs.g;
    S.profile[g]=fs.rows.map(r=>{const icon=hasI(r.icon)?r.icon:'';return g==='hobbies'?{name:String(r.name).trim(),icon}:g==='personality'?{label:String(r.label).trim(),value:String(r.value).trim(),icon}:{topic:String(r.topic).trim(),status:r.status==='selesai'?'selesai':'sedang',icon}})
      .filter(r=>g==='hobbies'?r.name:g==='personality'?r.label||r.value:r.topic);
    save();fsClose();return}
  const q=fs.q, isNew=fs.isNew, f=fs.d, title=f.title.trim();
  if(!title){toast(tx('f_need'));$('#fx_t')?.focus();return} // judul hanya spasi ditolak
  const maxPh=f.type==='bos'?2:f.type==='mini'?1:0;
  const nextPh=commitPhotoList(fs.photoBase,(f.photoIds||[]).slice(0,maxPh));
  const v={title,note:f.note.trim(),type:f.type,status:fsAuto()?(q?q.status:'belum'):f.status,parentId:f.type==='mini'&&f.parent?f.parent:null,linkedToLabos:f.type==='bos'&&!!f.linked};
  const was=isNew?'belum':q.status, oldType=isNew?v.type:q.type, oldP=isNew?null:q.parentId; let t=q;
 if(isNew){t={id:uid(),items:[],aturanLama:false,...v};S.quests.unshift(t)}
  else{if(q.type==='bos'&&v.type!=='bos')S.quests.forEach(k=>{if(k.parentId===q.id)k.parentId=null}); // Bos berubah tipe: lepaskan anaknya agar tidak jadi quest hantu
    Object.assign(q,v);if(t.type!=='mini')t.aturanLama=false}
  if(nextPh.length)t.photoIds=nextPh;else delete t.photoIds;
  normQuest(t); // item dan penanda quest disamakan dengan tipe barunya (Daily <-> Bos/Mini Bos)
  f.steps.split('\n').map(s=>s.trim()).filter(Boolean).slice(0,30).forEach(s=>t.items.push(t.type==='daily'?{id:uid(),text:s.slice(0,200),done:false,paid:false,coins:10,star:false,pri:false,sb:false,aturanLama:false}:{id:uid(),text:s.slice(0,200),done:false,paid:false,minutes:15,difficulty:'easy',aturanLama:false})); // langkah awal opsional (satu per baris)
  if(t.items.length>0||(t.type==='bos'&&S.quests.some(k=>k.parentId===t.id))||(t.type==='daily'&&t.items.length===0))sync(t); // status mengikuti progres item
  if(oldType!==t.type&&!t.items.length&&t.status==='belum')t.isLocked=false;
  if(t.status==='selesai'&&was!=='selesai')done(t);
  if(!isNew&&was==='selesai'&&t.status!=='selesai')delete t.doneAt;
  if(t.type==='daily')delete t.doneAt; // Daily tidak memakai tanggal selesai
  else if(t.status==='selesai'){ // quest selesai (mis. hasil ubah dari Daily) wajib punya tanggal selesai agar muncul di Perjalanan, dan tidak membayar bonus lagi
    if(!(t.doneAt>0))t.doneAt=Date.now();
    if(t.type==='mini'&&!t.bonusState)t.bonusState='paid';
    if(t.type==='bos')t.divPaid=true}
  [t.parentId,oldP].forEach(id=>{const p=Q(id);if(p){upd(p);payBosDiv(p)}}); // progress dan dividen Bos induk ikut diperbarui
  syncTodayLog(); // tipe quest bisa berubah dari/ke Daily
  if(t.type!=='daily'&&t.status!=='belum')t.isLocked=true;
  if(isNew&&(t.type==='bos'||t.type==='mini'))Pet.markFocus();
  save();fsClose()}
function lbCele(title){ // perayaan hangat: percikan lembut naik perlahan (statis bila gerak dikurangi)
  const c=['var(--honey)','var(--pri)','var(--sage)'];
  $('#dlg').innerHTML=`<div class="cele"><div class="spk" aria-hidden="true">${Array.from({length:14},(_,k)=>`<i style="left:${(k*7+3)%96}%;animation-delay:${(k%6)*.4}s;background:${c[k%3]}"></i>`).join('')}</div>${ico('award')}<h2>${tx('lb_cele')}</h2><p><b>${esc(title)}</b></p><p class="note">${tx('lb_celem')}</p></div><div class="acts"><button type="button" class="b p" data-a="close">${tx('lb_go')}</button></div>`;
  Pet.markProud();showD()}
function vQList(){ // daftar quest memakai indeks relasi sekali per render; hasil yang masuk DOM dibatasi halaman
  const term=qSearch.trim().toLowerCase(), children=new Map(), byId=new Map(S.quests.map(q=>[q.id,q])), textHits=new Set(), hits=new Set();
  S.quests.forEach(q=>{
    if(q.parentId){if(!children.has(q.parentId))children.set(q.parentId,[]);children.get(q.parentId).push(q)}
    if(term&&((q.title||'')+' '+(q.note||'')).toLowerCase().includes(term))textHits.add(q.id);
  });
  if(term){
    textHits.forEach(id=>hits.add(id));
    S.quests.forEach(q=>{if(q.parentId&&textHits.has(q.id))hits.add(q.parentId)});
  }
  const list=S.quests.filter(q=>(filter==='all'||q.type===filter)
    &&!(filter==='all'&&q.parentId&&byId.get(q.parentId)?.type==='bos')
    &&(!term||hits.has(q.id)));
  if(term)list.forEach(q=>{if(q.type==='bos'&&!textHits.has(q.id))open.add(q.id)}); // Bos yang cocok lewat Mini Bos dibuka otomatis
  const pend=list.filter(q=>q.status!=='selesai'), fini=list.filter(q=>q.status==='selesai');
  const cards=L=>L.map(q=>vCard(q,false,children)).join('');
  if(!list.length)return `<p class="empty">${tx(term?'q_nores':'q_empty')}</p>`;
  const more=pend.length>questLim?`<button type="button" class="b s" data-a="qmore" style="width:100%;margin:6px 0 0">${tx('show_more',pend.length-questLim)}</button>`:'';
  const doneSection=fini.length?(()=>{
    doneAuto=fini.length<=10;
    const op=doneOpen===null?doneAuto:doneOpen;
    return `<h3 class="sub" style="margin-top:22px"><button type="button" class="hd" data-a="dtgl" aria-expanded="${op}">${op?'▾':'▸'} ${tx('q_done',fini.length)}</button></h3>`
      +(op?cards(fini.slice(0,doneLim))+(fini.length>doneLim?`<button type="button" class="b s" data-a="dmore" style="width:100%;margin:6px 0 0">${tx('show_more',fini.length-doneLim)}</button>`:''):'')
  })():'';
  return cards(pend.slice(0,questLim))+more+doneSection}
function vQuest(){
  return escBar()+`<div class="fgrid">${['all','bos','mini','daily'].map(k=>`<button type="button" class="b s ${filter===k?'on':''}" data-a="flt" data-k="${k}" aria-pressed="${filter===k}">${tx('f_'+k)}</button>`).join('')}</div>
  <div class="srch" style="margin-top:10px"><input type="text" id="qs" maxlength="60" value="${esc(qSearch)}" placeholder="${esc(tx('q_search'))}" aria-label="${esc(tx('q_search'))}" autocomplete="off"><button type="button" class="x" id="qsx" data-a="qsx" aria-label="${esc(tx('q_clear'))}" ${qSearch?'':'hidden'}>✕</button></div>
  <div id="ql">${vQList()}</div>`}

function vCard(q,nest,children){
  const kids=children?children.get(q.id)||[]:S.quests.filter(k=>k.parentId===q.id),[n,t]=prog(q,kids);
    return `<article class="c${nest?' nest':''}"><button type="button" class="hd${open.has(q.id)?' hp':''}" data-a="tgl" data-q="${q.id}" aria-expanded="${open.has(q.id)}">
    <span class="t ${q.type}">${TP[q.type]}</span> <span class="t ${q.status}">${ST[q.status]}</span>
    ${q.linkedToLabos&&S.labos?`<span class="lbm" role="img" aria-label="${tx('lb_link')}" title="${tx('lb_link')}">✦</span>`:''}<span class="ttl">${esc(q.title)}</span>
    <small>${tx('q_prog',n,t,t?Math.round(n/t*100):0)}${kids.length?tx('q_kids',kids.length):''}</small>
    <span class="bar" style="display:block"><i style="width:${t?n/t*100:0}%"></i></span></button>
    ${q.type==='daily'?'':photoView(q.photoIds)}
    ${open.has(q.id)?`<button type="button" class="b s at" data-a="atur" data-q="${q.id}" aria-pressed="${aturS.has(q.id)}">${tx(aturS.has(q.id)?'atur_done':'atur')}</button>`+vBody(q,kids,children):''}</article>`}

function vBody(q,kids,children){ // Menjalani: kotak centang + teks + nilai koin; Atur: ▲ ▼ ✕, edit teks, menit/kesulitan (terkunci setelah Bos/Mini Bos dikerjakan)
  const d=`data-q="${q.id}"`, L=q.items.length, at=aturS.has(q.id), dly=q.type==='daily', lk=!dly&&isLk(q), pr=dly?prio():null, hard=q.items.filter(i=>i.difficulty==='hard').length;
  const opt=(a,c,f)=>a.map(v=>`<option value="${v}" ${v==c?'selected':''}>${f(v)}</option>`).join(''),
    mO=c=>opt(MINS,c,v=>v+' '+tx('d_min')), dO=c=>opt(['easy','medium','hard'],c,v=>tx('df_'+v)), cO=c=>opt([...new Set([10,15,20,25,30,c])].sort((a,b)=>a-b),c,v=>v+' '+tx('coin_u'));
  const tag=it=>dly?'':`<small class="tg">${it.minutes}${tx('d_min')} · ×${mult(q,it)} · +${koinItem(q,it)}</small>`;
  const row=(it,k)=>at?`<div class="ir"><div class="row"><input type="text" class="${it.done?'dn':''}" maxlength="200" value="${esc(it.text)}" data-a="ren" ${d} data-i="${it.id}" aria-label="${tx('q_item')}"></div>
    <div class="row irr"><div class="irl"><input type="checkbox" data-a="chk" ${d} data-i="${it.id}" ${it.done?'checked':''}>
    ${dly?`<select data-sel="icoin" ${d} data-i="${it.id}" aria-label="${esc(tx('dq_val'))}">${cO(it.coins)}</select>${starB(q,it)}`:`<select data-sel="imin" ${d} data-i="${it.id}" ${lk?'disabled':''} aria-label="Menit">${mO(it.minutes)}</select><select data-sel="idif" ${d} data-i="${it.id}" ${lk?'disabled':''} aria-label="Kesulitan">${dO(it.difficulty)}</select>`}${tag(it)}</div>
    <div class="irb"><button type="button" class="b s" data-a="mv" data-d="-1" ${d} data-i="${it.id}" ${k?'':'disabled'} aria-label="${tx('up')}">▲</button>
    <button type="button" class="b s" data-a="mv" data-d="1" ${d} data-i="${it.id}" ${k<L-1?'':'disabled'} aria-label="${tx('down')}">▼</button>
    <button type="button" class="b s" data-a="deli" ${d} data-i="${it.id}" aria-label="${tx('deli')}">✕</button></div></div></div>`
    :(dly?dRow(q,it,pr):`<label class="ck"><input type="checkbox" data-a="chk" ${d} data-i="${it.id}" ${it.done?'checked':''}><span class="${it.done?'dn':''}">${esc(it.text)}</span>${tag(it)}</label>`);
  const estMiniBonus=q.type==='mini'&&!q.bonusState?hitungBonusMini(q):0;
  return (q.note?`<p class="note">${esc(q.note)}</p>`:'')+(q.reflection?`<p class="note">“${esc(q.reflection)}”</p>`:'')
    +(q.bonusState==='pending'?`<button type="button" class="b s p" style="margin:6px 0" data-a="bclaim" ${d}>${tx('r_claim',q.bonus)}</button>`:(estMiniBonus>0?`<small class="note">${tx('cl_bonus')}+${estMiniBonus} ${tx('coin_u')}</small>`:''))
    +(at?`<small class="note">${tx(dly?'q_dly':'q_each2')}</small>`:'')+(dly?stNote():'')
    +(at&&lk?`<small class="note">${tx('q_lock')}</small>`:'')
    +(at&&!dly&&!lk&&hard>hq(q)?`<small class="note">${tx('q_hardfull')}</small>`:'')
    +q.items.map(row).join('')
    +`<form class="row" ${d} autocomplete="off"><input type="text" maxlength="200" placeholder="${esc(tx('q_ph'))}" aria-label="${esc(tx('q_ph'))}" required><button class="b s">${tx('add')}</button></form>`
    +(q.type==='bos'?`<h3 class="sub">${tx('q_minis')}</h3>`+(kids.length?kids.map(k=>vCard(k,1,children)).join(''):`<p class="note">${tx('q_nokids')}</p>`):'')
    +`<div class="bar2">${q.type==='bos'?`<button type="button" class="b s" data-a="addm" ${d}>${tx('q_addm')}</button>`:''}
      <button type="button" class="b s push" data-a="edq" ${d}>${tx('edit')}</button>
      <button type="button" class="b s" data-a="delq" ${d}>${tx('del')}</button></div>`}

function vShop(){ // Etalase: grid 2 kolom (kartu hadiah + tombol Beli); Riwayat: tab terpisah agar tidak memanjang ke bawah
  const inf=ECO().currentInflationPct, infBox=inf>0?`<p class="note">${tx('s_infl',inf,ECO().lastRL)}</p>`:'';
  const sub=`<div class="bar2">${[['etalase',tx('s_tab_e')],['riwayat',tx('s_tab_h',S.buyLog.length)]].map(([k,l])=>`<button type="button" class="b s ${shTab===k?'on':''}" data-a="sht" data-k="${k}" aria-pressed="${shTab===k}">${l}</button>`).join('')}</div>`;
  if(shTab==='riwayat'){
    const hist=S.buyLog.length?`<div class="c">${S.buyLog.slice(0,20).map(b=>`<div class="log"><span>${esc(b.name)}<small>${fmt(b.t)}</small></span><b class="out">-${b.price}</b></div>`).join('')}</div>`:`<p class="empty">${tx('s_nohist')}</p>`;
    return `<p class="note">${tx('s_note')}</p>${infBox}${sub}${hist}`;
  }
  const grid=S.shop.length?`<div class="sg">${S.shop.map(x=>{const p=price(x),bp=basePrice(x),lim=wkLimit(x),lf=wkLeft(x),ok=S.coins>=p&&lf>0;return`<div class="sc${ok?' ok':''}"><div class="sch"><span class="pb"><i></i>${p}${p>bp?` <s style="color:var(--mut)">${bp}</s>`:''}</span><small class="scm">${tx('s_min',x.minutes)}</small></div><b>${esc(x.name)}</b><small class="scm">${Number.isFinite(lim)?tx('s_quota',lf,lim):tx('s_nolim')}</small><button type="button" class="b s p" data-a="buy" data-s="${x.id}" ${ok?'':'disabled'}>${lf<=0?tx('s_full'):tx('buy')}</button></div>`}).join('')}</div>`:`<p class="empty">${tx('s_empty')}</p>`;
  return `<p class="note">${tx('s_note')}</p>${infBox}${sub}${grid}`}

/* ===== 9. PERJALANAN: catatan harian otomatis + 7 tab (Ringkasan & Daily, Bos, Mini Bos, Koin, Shop, Cerita AI, Catatan) ===== */
const mRange=(y,m)=>[new Date(y,m,1).getTime(),new Date(y,m+1,1).getTime()];
const mName=m=>tx('mn').split(',')[m];
let jdCache=null;
function jd(){ // ringkasan data 1 bulan (cached sampai S berubah atau mo/yr ganti)
  const key=rev+'|'+yr+'-'+mo;if(jdCache&&jdCache.key===key)return jdCache.val;
  const[a,b]=mRange(yr,mo), n=new Date(yr,mo+1,0).getDate(), days=[];
  let D=0,T=0,full=0;
  for(let i=1;i<=n;i++){
    const k=yr+'-'+pad(mo+1)+'-'+pad(i), r=S.dayLog[k];
    if(r){D+=r.d;T+=r.t;if(r.d===r.t)full++}
    days.push({i,r});
  }
  const done=S.quests.filter(q=>q.status==='selesai'&&q.doneAt>=a&&q.doneAt<b);
  const bos=done.filter(q=>q.type==='bos'), mini=done.filter(q=>q.type==='mini'&&!q.parentId);
  const cl=S.coinLog.filter(l=>l.t>=a&&l.t<b), bl=S.buyLog.filter(l=>l.t>=a&&l.t<b);
  const cin=cl.filter(l=>l.n>0).reduce((s,l)=>s+l.n,0), cout=cl.filter(l=>l.n<0).reduce((s,l)=>s-l.n,0);
  const notes=S.notes.filter(x=>x.t>=a&&x.t<b);
  const val={days,D,T,pc:T?Math.round(D/T*100):0,full,bos,mini,cl,bl,cin,cout,notes};
  jdCache={key,val};return val;
}
const rBox=q=>`<div class="c nest"><small>${tx(q.type==='bos'?'r_bt':'r_mt')}</small>${q.reflection?`<p class="note" style="color:var(--ink)">“${esc(q.reflection)}”</p>`:`<p class="note">${tx('j_nonote')}</p>`}<button type="button" class="b s" data-a="refq" data-q="${q.id}">${tx(q.reflection?'j_editn':'j_write')}</button></div>`;
function story(){ // gabungkan seluruh data bulan terpilih menjadi prompt siap tempel ke AI
  const j=jd(), P=S.profile, m=mName(mo);
  const lines=[tx('sy_intro',m,yr),'',tx('sy_prof')];
  if(P.name)lines.push(tx('sy_name')+': '+P.name);
  if(P.bio)lines.push(tx('sy_about')+': '+P.bio);
  if(P.personality.length)lines.push(tx('sy_pers')+': '+P.personality.map(x=>x.label+': '+x.value).join(', '));
  if(P.characteristics.length)lines.push(tx('sy_char')+': '+P.characteristics.map(c=>c.title+(c.traits.length?' ('+c.traits.join(', ')+')':'')).join('; '));
  if(P.hobbies.length)lines.push(tx('sy_hob')+': '+P.hobbies.map(h=>h.name).join(', '));
  if(P.learning.length)lines.push(tx('sy_learn')+': '+P.learning.map(x=>`${x.topic} (${tx('ls_'+x.status)})`).join(', '));
  if(P.skills.length)lines.push(tx('sy_skill')+': '+P.skills.map(s=>`${s.name} [${tx('lv_'+LV.indexOf(s.level))}${s.desc?' - '+s.desc:''}]`).join(', '));
  lines.push('',tx('sy_cons'),j.T?tx('sy_cons1',j.pc,j.D,j.T,j.days.filter(x=>x.r).length):tx('sy_norec'),'');
  lines.push(tx('sy_bos'));
  const bLines=j.bos.map(q=>{const k=S.quests.filter(x=>x.parentId===q.id).map(x=>x.title).join(', ');return tx('sy_bos1',q.title,fmt(q.doneAt),k||tx('sy_none'),q.reflection||tx('sy_nr'))});
  let bCut=0;while(bLines.length&&bLines.join('\n').length>4000){bLines.pop();bCut++}
  lines.push(...(bLines.length?bLines:[tx('sy_none2')]));
  if(bCut)lines.push(tx('sy_qcut',bCut));
  lines.push('',tx('sy_mn'));
  const mLines=j.mini.map(q=>tx('sy_mn1',q.title,fmt(q.doneAt),q.reflection||tx('sy_nr')));
  let mCut=0;while(mLines.length&&mLines.join('\n').length>3000){mLines.pop();mCut++}
  lines.push(...(mLines.length?mLines:[tx('sy_none2')]));
  if(mCut)lines.push(tx('sy_qcut',mCut));
  lines.push('',tx('sy_coin'),tx('sy_coin1',j.cin,j.cout,j.bl.map(b=>b.name).join(', ')||tx('sy_none')));
  const nLines=j.notes.map(x=>`- [${fmt(x.t)}${x.tag?', '+tx('n_'+x.tag):''}] ${x.text.replace(/\s+/g,' ').trim()}`);
  let cut=0;
  while(nLines.length&&(lines.join('\n').length+nLines.join('\n').length+60)>STORY_MAX){nLines.pop();cut++}
  if(nLines.length){lines.push('',tx('sy_notes'),...nLines);if(cut)lines.push(tx('sy_cut',cut))}
  else if(cut)lines.push('',tx('sy_notes'),tx('sy_cut',cut));
  return lines.join('\n');
}
function vJourney(){
  const cur=new Date().getFullYear(), yrs=[cur], j=jd();
  [...Object.keys(S.dayLog).map(k=>+k.slice(0,4)),...S.quests.map(q=>q.doneAt&&new Date(q.doneAt).getFullYear()),...S.coinLog.map(l=>new Date(l.t).getFullYear()),...S.notes.map(x=>new Date(x.t).getFullYear())]
    .filter(y=>y&&!yrs.includes(y)).forEach(y=>yrs.push(y));
  yrs.sort((a,b)=>b-a);
  const mNames=tx('mn').split(',');
  const sel=`<div class="bar2"><select id="mo" aria-label="${tx('month')}">${mNames.map((n,i)=>`<option value="${i}" ${i===mo?'selected':''}>${n}</option>`).join('')}</select>
    <select id="yr" aria-label="${tx('year')}">${yrs.map(y=>`<option value="${y}" ${y===yr?'selected':''}>${y}</option>`).join('')}</select></div>`;
  const tabs=[['daily','jt_daily','calendar'],['bos','jt_bos','trophy'],['mini','jt_mini','award'],['koin','jt_koin','coins'],['shop','jt_shop','bag'],['cerita','jt_cerita','sparkles'],['labos','jt_labos','flame']];
  const bar=`<div class="jg" role="tablist">${tabs.map(([k,t,ic])=>`<button type="button" role="tab" class="jc ${jTab===k?'on':''}" data-a="jt" data-k="${k}" aria-selected="${jTab===k}">${ico(ic)}<span>${tx(t)}</span></button>`).join('')}</div>`;
  let body='';
  if(jTab==='daily'){
    const selD=cbDay&&j.days[cbDay-1]||j.days.find(x=>x.i===new Date().getDate()&&mo===new Date().getMonth()&&yr===cur)||[...j.days].reverse().find(x=>x.r)||j.days[0];
    const bars=j.days.map(x=>{const p=x.r?Math.round(x.r.d/x.r.t*100):0, h=x.r?Math.max(10,p):12, lb=tx('j_day',x.i,x.r?`${x.r.d}/${x.r.t} (${p}%)`:tx('j_nodata'));
      return `<button type="button" class="cb${selD&&selD.i===x.i?' sel':''}" data-a="cb" data-i="${x.i}" aria-label="${esc(lb)}" aria-pressed="${!!(selD&&selD.i===x.i)}"><i class="${x.r?'':'nb'}" style="height:${h}%"></i></button>`}).join('');
    const dCap=selD?tx('j_day',selD.i,selD.r?`${selD.r.d}/${selD.r.t} (${Math.round(selD.r.d/selD.r.t*100)}%)`:tx('j_nodata')):'';
    body=`<div class="c"><small>${tx('j_pct')}</small><div class="big">${j.T?j.pc+'%':'—'}</div>
      <p class="note">${j.T?tx('j_sum',j.D,j.T,j.days.filter(x=>x.r).length):tx('j_norec')}</p>
      <div class="chart">${bars}</div><div class="ax"><small>1</small><small>${j.days.length}</small></div>
      <p class="note" style="margin:8px 0 0"><b id="cbd">${esc(dCap)}</b> · <small>${tx('j_tap')}</small></p></div>
      <div class="stats"><span><b>${j.full}</b><small>${tx('j_s1')}</small></span><span><b>${j.bos.length}</b><small>${tx('j_s2')}</small></span><span><b>${j.mini.length}</b><small>${tx('j_s3')}</small></span>
      <span><b>+${j.cin}</b><small>${tx('j_s4')}</small></span><span><b>-${j.cout}</b><small>${tx('j_s5')}</small></span><span><b>${j.bl.length}</b><small>${tx('j_s6')}</small></span></div>`;
  }else if(jTab==='bos'){
    body=j.bos.length?j.bos.map(q=>{const kids=S.quests.filter(x=>x.parentId===q.id);
      return `<div class="c"><b>${esc(q.title)}</b><small style="display:block">${fmt(q.doneAt)}</small>
        ${photoView(q.photoIds)}${kids.length?`<p class="note">Mini Bos: ${kids.map(k=>esc(k.title)).join(', ')}</p>`:`<p class="note">${tx('j_nomini')}</p>`}${rBox(q)}</div>`}).join(''):`<p class="empty">${tx('j_nobos')}</p>`;
  }else if(jTab==='mini'){
    body=j.mini.length?j.mini.map(q=>`<div class="c"><b>${esc(q.title)}</b><small style="display:block">${fmt(q.doneAt)}</small>${photoView(q.photoIds)}${rBox(q)}</div>`).join(''):`<p class="empty">${tx('j_nomn')}</p>`;
  }else if(jTab==='koin'){
    body=j.cl.length?`<div class="c"><p class="note" style="margin-top:0">${tx('j_inout',j.cin,j.cout)}${j.cl.length>80?' · '+tx('j_more',80,j.cl.length):''}</p>`+j.cl.slice(0,80).map(l=>`<div class="log"><span>${esc(l.why)}<small>${fmt(l.t)}</small></span><b class="${l.n>0?'in':'out'}">${l.n>0?'+':''}${l.n}</b></div>`).join('')+'</div>':`<p class="empty">${tx('j_nocoin')}</p>`;
  }else if(jTab==='shop'){
    body=j.bl.length?`<div class="c">${j.bl.length>80?`<p class="note" style="margin-top:0">${tx('j_more',80,j.bl.length)}</p>`:''}`+j.bl.slice(0,80).map(b=>`<div class="log"><span>${esc(b.name)}<small>${fmt(b.t)}</small></span><b class="out">-${b.price}</b></div>`).join('')+'</div>':`<p class="empty">${tx('j_noshop')}</p>`;
  }else if(jTab==='labos'){
    const L=S.labos, A=[...S.labosArchive].sort((a,b)=>(b.completedAt||b.archivedAt)-(a.completedAt||a.archivedAt));
    body=(L?`<div class="c"><small>${tx('lb_cur')}</small><b style="display:block;font-size:1.05rem;margin-top:2px">✦ ${esc(L.title)}</b><small>${tx('lb_since',fmt(L.startedAt))}</small>`
      +(L.why?`<p class="note" style="color:var(--ink)">${esc(L.why)}</p>`:'')+(L.futureScene?`<p class="note">“${esc(L.futureScene)}”</p>`:'')
      +photoView(L.photoIds)
      +`<div class="acts"><button type="button" class="b s" data-a="labos">${tx('lb_open')}</button></div></div>`:'')
    +`<h3 class="sub">${tx('lb_arc')}</h3>`
    +(A.length?A.map(a=>`<div class="c"><span class="t ${a.status==='completed'?'selesai':''}">${tx(a.status==='completed'?'lb_st_c':'lb_st_a')}</span><b style="display:block;margin-top:4px">${esc(a.title)}</b><small>${fmt(a.startedAt)} — ${fmt(a.completedAt||a.archivedAt)}</small>`
      +(a.why?`<p class="note" style="color:var(--ink)">${esc(a.why)}</p>`:'')+(a.futureScene?`<p class="note">“${esc(a.futureScene)}”</p>`:'')+photoView(a.photoIds)+`</div>`).join(''):`<p class="empty">${tx('lb_arc0')}</p>`);
  }else{
    body=`<div class="c"><b>${tx('g_head')}</b>
      <h3 class="sub">${tx('g_srct')}</h3><p class="note">${tx('g_src')}</p>
      <h3 class="sub">${tx('g_how')}</h3><ol class="gd"><li>${tx('g_s1')}</li><li>${tx('g_s2')}</li><li>${tx('g_s3')}</li></ol>
      <h3 class="sub">${tx('g_prev')}</h3><pre class="pv" id="pv">${esc(story())}</pre>
      <button type="button" class="b p" data-a="copy">${tx('copy')}</button></div>`;
  }
  return sel+bar+body;
}

/* ===== 9b. CATATAN BEBAS (LAYAR PENUH): tulis catatan tanpa judul, saring tag, cari, dan edit ===== */
const NTAGS=['','ide','jurnal','refleksi'], NTGL={get ''(){return tx('n_tag0')},get ide(){return tx('n_ide')},get jurnal(){return tx('n_jurnal')},get refleksi(){return tx('n_refleksi')}};
function vNotesList(){ // daftar catatan di luar form agar mengetik di kotak pencarian tidak kehilangan fokus
  const term=nSearch.trim().toLowerCase(), list=S.notes.filter(x=>(nTagF==='all'||x.tag===nTagF)&&(!term||x.text.toLowerCase().includes(term)));
  if(!list.length)return '<p class="empty">'+tx(term||nTagF!=='all'?'n_nores':'n_empty')+'</p>';
  return list.slice(0,nLim).map(x=>`<div class="c"><div class="row2"><small>${fmt(x.t)}</small>${x.tag?`<span class="t">${NTGL[x.tag]}</span>`:''}</div><p class="nt">${esc(x.text)}</p>${photoView(x.photoIds)}
    <div class="acts"><button type="button" class="b s" data-a="edn" data-i="${x.id}">${tx('edit')}</button><button type="button" class="b s" data-a="deln" data-i="${x.id}">${tx('del')}</button></div></div>`).join('')
    +(list.length>nLim?`<button type="button" class="b s" data-a="nmore" style="width:100%;margin:4px 0 8px">${tx('show_more',list.length-nLim)}</button>`:'');
}
function vFsNotes(){
  const opt=NTAGS.map(k=>`<option value="${k}" ${nd.tag===k?'selected':''}>${NTGL[k]}</option>`).join('');
  return `<div class="fsb"><button type="button" class="b" data-a="fsx">${tx('fs_back')}</button><h2>${tx('jt_catatan')}</h2></div>
    <div class="c"><textarea id="nt" rows="3" maxlength="2000" placeholder="${esc(tx('n_ph'))}">${esc(nd.text)}</textarea>
    ${photoEditor('note-new',nd.photoIds)}
    <div class="bar2"><select id="ntag" aria-label="Tag">${opt}</select><button type="button" class="b p push" data-a="addn">${tx('n_save')}</button></div></div>
    <h3 class="sub">${tx('n_list')}</h3>
    <div class="bar2">${['all',...NTAGS].map(k=>`<button type="button" class="b s ${nTagF===k?'on':''}" data-a="nft" data-k="${k}" aria-pressed="${nTagF===k}">${k==='all'?tx('f_all'):NTGL[k]}</button>`).join('')}</div>
    <div class="srch" style="margin-top:8px"><input type="text" id="ns" maxlength="60" value="${esc(nSearch)}" placeholder="${esc(tx('n_search'))}" aria-label="${esc(tx('n_search'))}" autocomplete="off"><button type="button" class="x" id="nsx" data-a="nsx" aria-label="${esc(tx('q_clear'))}" ${nSearch?'':'hidden'}>✕</button></div>
    <div id="nl">${vNotesList()}</div>`;
}

/* ===== 10. PROFIL (2-kolom ringkas + 5 kartu 2-baris: ketuk kartu untuk melihat lengkap atau mengedit) ===== */
const PF_G={ // konfigurasi 5 bagian Profil: judul, ikon kartu, ikon bawaan item, dan pembuat 1 baris ringkasan
  characteristics:['p_char','brain','brain',c=>[c.icon,c.title]],
  skills:['p_skn','award','award',s=>[s.icon,`${s.name} · ${tx('lv_'+LV.indexOf(s.level))}`]],
  personality:['p_pers','sparkles','sparkles',p=>[p.icon||DI.personality,[p.label,p.value].filter(Boolean).join(': ')]],
  hobbies:['p_hob','palette','palette',h=>[h.icon||DI.hobbies,h.name]],
  learning:['p_lrn','book','book',l=>[l.icon||DI.learning,`${l.topic} (${tx('ls_'+l.status)})`]]};
function vProfile(){
  const P=S.profile, bos=S.quests.filter(q=>q.type==='bos'&&q.status==='selesai').length;
  const card=g=>{const[tk,ic,,fn]=PF_G[g], L=P[g], it=L.slice(0,2).map(fn);
    const body=it.length?`<div class="pcs pil">${it.map(([k,t])=>`<div class="pit">${ico(k)}<span>${esc(t)}</span></div>`).join('')}</div>`:`<small class="pcs">${tx('p_e_'+({characteristics:'char',skills:'skl',personality:'pers',hobbies:'hob',learning:'lrn'}[g]))}</small>`;
    return `<button type="button" class="pc" data-a="pcat" data-g="${g}"><div class="pch">${ico(ic)}<b>${tx(tk)}</b><span class="bdg">${L.length}</span></div>${body}<small class="pcm">${L.length>2?tx('p_more_n',L.length-2):''}</small></button>`};
  return `<div class="c"><b class="nm">${esc(P.name||tx('p_noname'))}</b>
    <p class="note bio${bioOpen?' open':''}" id="bio">${esc(P.bio||tx('p_nobio'))}</p>
    <div class="bar2" style="margin-top:8px"><button type="button" class="b s" id="biox" data-a="biog" hidden>${tx(bioOpen?'p_less':'p_more')}</button>
      <button type="button" class="b s push" data-a="edp">${tx('p_editp')}</button></div></div>
    <div class="stats"><span><b>${S.coins}</b><small>${tx('p_coins')}</small></span><span><b>${bos}</b><small>${tx('p_bosn')}</small></span><span><b>${P.skills.length}</b><small>${tx('p_sks')}</small></span></div>
    <div class="ps">${['characteristics','skills','personality','hobbies','learning'].map(card).join('')}</div>`;
}
function vFsProf(){ // edit Nama dan Bio karakter (layar penuh)
  return `<form id="fsf" novalidate autocomplete="off"><div class="fsb"><button type="button" class="b" data-a="fsx">${tx('fs_back')}</button><h2>${tx('p_editp')}</h2></div>
    <label for="pn">${tx('p_name')}</label><input type="text" id="pn" name="n" maxlength="40" value="${esc(fs.name)}">
    <label for="pb">${tx('p_bio')}</label><textarea id="pb" name="b" rows="4" maxlength="400">${esc(fs.bio)}</textarea>
    <div class="fsa"><button type="button" class="b" data-a="fsx">${tx('cancel')}</button><button class="b p">${tx('save')}</button></div></form>`}
function pcatList(g,q){ // daftar isi kategori Profil dengan pencarian
  const P=S.profile[g], isC=g==='characteristics', isS=g==='skills', tm=q.trim().toLowerCase();
  const hay=r=>isC?[r.title,...r.traits].join(' '):isS?[r.name,tx('lv_'+LV.indexOf(r.level)),r.desc].join(' '):g==='personality'?[r.label,r.value].join(' '):g==='hobbies'?r.name:[r.topic,tx('ls_'+r.status)].join(' ');
  const hit=P.map((r,idx)=>[r,idx]).filter(([r])=>!tm||hay(r).toLowerCase().includes(tm));
  if(!P.length)return `<p class="empty">${tx('p_e_'+({characteristics:'char',skills:'skl',personality:'pers',hobbies:'hob',learning:'lrn'}[g]))}</p>`;
  if(!hit.length)return `<p class="empty">${tx('p_nores')}</p>`;
  return hit.map(([r])=>{
    if(isC)return `<button type="button" class="li" data-a="pv" data-g="${g}" data-i="${r.id}">${ico(r.icon)}<span>${esc(r.title)}</span><span class="bdg">${r.traits.length}</span></button>`;
    if(isS)return `<button type="button" class="li" data-a="pv" data-g="${g}" data-i="${r.id}">${ico(r.icon)}<span>${esc(r.name)}</span><span class="bdg">${tx('lv_'+LV.indexOf(r.level))}</span></button>`;
    if(g==='personality')return `<button type="button" class="li" data-a="edr" data-g="${g}">${ico(r.icon||DI[g])}<span>${esc([r.label,r.value].filter(Boolean).join(': '))}</span></button>`;
    if(g==='hobbies')return `<button type="button" class="li" data-a="edr" data-g="${g}">${ico(r.icon||DI[g])}<span>${esc(r.name)}</span></button>`;
    return `<button type="button" class="li" data-a="edr" data-g="${g}">${ico(r.icon||DI[g])}<span>${esc(r.topic)}</span><span class="bdg">${tx('ls_'+r.status)}</span></button>`}).join('')}
function openPcat(g){pcq='';fsShow({k:'pcat',g})}
function vFsPcat(){ // seluruh isi 1 kategori Profil + pencarian + tombol Tambah / Ubah (layar penuh)
  const g=fs.g, [tk,ic]=PF_G[g], isCS=g==='characteristics'||g==='skills';
  return `<div class="fsb"><button type="button" class="b" data-a="fsx">${tx('fs_back')}</button>${ico(ic)}<h2>${tx(tk)}</h2><button type="button" class="b s p fn" data-a="${isCS?'addp':'edr'}" data-g="${g}">${tx(isCS?'p_add':'edit')}</button></div>
    <div class="srch" style="margin-top:10px"><input type="text" id="pcs" maxlength="40" value="${esc(pcq)}" placeholder="${esc(tx('p_search'))}" aria-label="${esc(tx('p_search'))}" autocomplete="off"><button type="button" class="x" id="pcsx" data-a="pcsx" aria-label="${esc(tx('q_clear'))}" ${pcq?'':'hidden'}>✕</button></div>
    <div class="pls" id="pcl">${pcatList(g,pcq)}</div>`}
function openPview(g,id){fsShow({k:'pview',g,id})}
function vFsPview(){ // tampilan lengkap 1 item Karakteristik atau Keahlian (layar penuh)
  const{g,id}=fs, r=S.profile[g].find(x=>x.id===id);if(!r)return `<div class="fsb"><button type="button" class="b" data-a="fsx">${tx('fs_back')}</button></div>`;
  const isS=g==='skills';
  return `<div class="fsb"><button type="button" class="b" data-a="fsx">${tx('fs_back')}</button><h2>${tx(isS?'p_skn':'p_char')}</h2></div>
    <div class="vw">${ico(r.icon)}<h2>${esc(isS?r.name:r.title)}</h2>`
    +(isS?`<span class="t selesai">${tx('lv_'+LV.indexOf(r.level))}</span><p class="nt">${esc(r.desc||tx('p_nodesc'))}</p>`
    :`<h3 class="sub">${tx('p_traits')}</h3>`+(r.traits.length?`<ul class="tl">${r.traits.map(t=>`<li>${esc(t)}</li>`).join('')}</ul>`:`<p class="note">${tx('p_notr')}</p>`))
    +`</div><div class="fsa"><button type="button" class="b" data-a="delp" data-g="${g}" data-i="${id}">${tx('del')}</button><button type="button" class="b p" data-a="edpi" data-g="${g}" data-i="${id}">${tx('edit')}</button></div>`}
function openPedit(g,id){ // buka layar penuh tambah/ubah Karakteristik atau Keahlian
  const isS=g==='skills', r=id&&S.profile[g].find(x=>x.id===id);
  fsShow({k:'pedit',g,id:r?r.id:null,icon:r?r.icon:PF_G[g][2],title:r?(isS?r.name:r.title):'',level:r&&isS?r.level:'Pemula',desc:r&&isS?r.desc:'',traits:r&&!isS?[...r.traits]:[],traitDraft:''})}
function vFsPedit(){ // form tambah/ubah Karakteristik atau Keahlian (layar penuh)
  const{g,id,icon,title,level,desc,traits,traitDraft}=fs, isS=g==='skills';
  const hd=tx(id?(isS?'p_editsk':'p_editc'):(isS?'p_newsk':'p_newc'));
  return `<form id="fsf" novalidate autocomplete="off"><div class="fsb"><button type="button" class="b" data-a="fsx">${tx('fs_back')}</button><h2>${hd}</h2></div>
    <label>${tx('p_icon')}</label>
    <button type="button" class="ipick" data-a="picki" data-m="pe">${ico(icon)}<span><b>${esc(icl(icon))}</b><small>${tx('p_ic_chg')}</small></span></button>
    <label for="pt">${tx(isS?'p_skname':'p_ntitle')}</label><input type="text" id="pt" name="ti" maxlength="40" value="${esc(title)}" placeholder="${isS?'':esc(tx('p_ph_t'))}">`
    +(isS?`<label for="plv">${tx('p_level')}</label><select id="plv" name="lv">${LV.map((l,i)=>`<option value="${l}" ${level===l?'selected':''}>${tx('lv_'+i)}</option>`).join('')}</select>
      <label for="pds">${tx('p_desc')}</label><textarea id="pds" name="ds" rows="3" maxlength="300">${esc(desc)}</textarea>`
    :`<label for="tn">${tx('p_traits')}</label><div class="chips">${traits.map((t,i)=>`<span class="chip">${esc(t)}<button type="button" data-a="rmtr" data-n="${i}" aria-label="${tx('del')}">✕</button></span>`).join('')}</div>
      <div class="row"><input type="text" id="tn" maxlength="60" value="${esc(traitDraft||'')}" placeholder="${esc(tx('p_trait_ph'))}"><button type="button" class="b s" data-a="addtr">${tx('add')}</button></div>`)
    +`<div class="fsa"><button type="button" class="b" data-a="fsx">${tx('cancel')}</button><button class="b p">${tx('save')}</button></div></form>`}
function openIcon(m,n){ // pemilih ikon: m='pe' (Karakteristik/Keahlian) atau m='rw' (baris ke-n di editor Kepribadian/Hobi/Sedang dipelajari)
  const g=fs.g, cur=m==='pe'?fs.icon:(fs.rows[n]?.icon||DI[g]), grp=g==='skills'?'skl':(IGK[g]||'kog');
  fsShow({k:'picon',m,n:n??0,grp,cur})}
function vFsPicon(){
  const{grp,cur}=fs, tile=k=>`<button type="button" class="ic${cur===k?' sel':''}" data-a="seti" data-ic="${k}" aria-pressed="${cur===k}">${ico(k)}<span>${esc(icl(k))}</span></button>`;
  const body=grp==='pers'?PERS_GRP.map(([tk,L])=>`<h3 class="sub">${tx(tk)}</h3>${L.map(tile).join('')}`).join(''):IG[grp].map(tile).join('');
  return `<div class="fsb"><button type="button" class="b" data-a="fsx">${tx('fs_back')}</button><h2>${tx('p_icon')}</h2></div><div class="ig">${body}</div>`}
function openPfRows(g){fsShow({k:'pfrows',g,rows:S.profile[g].map(x=>({...x}))})}
function vFsPfrows(){ // editor daftar baris Kepribadian, Hobi, atau Sedang dipelajari (layar penuh)
  const g=fs.g, d=`data-g="${g}"`, di=DI[g], b=(n,ic)=>`<button type="button" class="ib" data-a="picki" data-m="rw" data-n="${n}" aria-label="${esc(tx('p_ic_chg'))}">${ico(ic||di)}</button>`;
  const rows=fs.rows.map((r,n)=>g==='hobbies'
    ?`<div class="row">${b(n,r.icon)}<input type="text" maxlength="60" value="${esc(r.name)}" placeholder="${esc(tx('ph_hob'))}" aria-label="${esc(tx('ph_hob'))}" data-pr="name" data-n="${n}"><button type="button" class="b s" data-a="pfrd" data-n="${n}" aria-label="${tx('del')}">✕</button></div>`
    :g==='personality'?`<div class="row">${b(n,r.icon)}<input type="text" maxlength="60" value="${esc(r.label)}" placeholder="${esc(tx('ph_type'))}" aria-label="${esc(tx('ph_type'))}" data-pr="label" data-n="${n}"><input type="text" maxlength="60" value="${esc(r.value)}" placeholder="${esc(tx('ph_res'))}" aria-label="${esc(tx('ph_res'))}" data-pr="value" data-n="${n}"><button type="button" class="b s" data-a="pfrd" data-n="${n}" aria-label="${tx('del')}">✕</button></div>`
    :`<div class="row">${b(n,r.icon)}<input type="text" maxlength="60" value="${esc(r.topic)}" placeholder="${esc(tx('ph_top'))}" aria-label="${esc(tx('ph_top'))}" data-pr="topic" data-n="${n}"><select data-pr="status" data-n="${n}" aria-label="${esc(tx('p_status'))}"><option value="sedang" ${r.status==='sedang'?'selected':''}>${tx('ls_sedang')}</option><option value="selesai" ${r.status==='selesai'?'selected':''}>${tx('ls_selesai')}</option></select><button type="button" class="b s" data-a="pfrd" data-n="${n}" aria-label="${tx('del')}">✕</button></div>`).join('');
  return `<form id="fsf" novalidate autocomplete="off"><div class="fsb"><button type="button" class="b" data-a="fsx">${tx('fs_back')}</button><h2>${tx(PF_G[g][0])}</h2></div>
    <div style="margin-top:10px">${rows}</div>
    <button type="button" class="b s" data-a="pfra" ${d} style="margin-top:8px">+ ${tx(g==='hobbies'?'p_a_hob':g==='learning'?'p_a_lrn':'p_a_pers')}</button>
    <div class="fsa"><button type="button" class="b" data-a="fsx">${tx('cancel')}</button><button class="b p">${tx('save')}</button></div></form>`}

/* ===== 11. PENGATURAN: Preferensi, Aturan GM, Tampilan, Data ===== */
function vSettings(){
  const sub=`<div class="bar2">${[['pref','set_pref'],['gm','set_gm'],['tema','set_th'],['data','set_data']].map(([k,t])=>`<button type="button" class="b s ${setTab===k?'on':''}" data-a="st" data-k="${k}">${tx(t)}${k==='data'&&bkDue()?'<i class="bkd" aria-hidden="true"></i>':''}</button>`).join('')}</div>`;
  if(setTab==='pref'){
    const pm=S.prefs.petMode||'full', pv=S.prefs.petVariant==='dark'?'dark':'light';
    return sub+`<div class="c"><b>${tx('pf_head')}</b>
      <label>${tx('pf_lang')}</label><small>${tx('pf_langs')}</small>
      <div class="bar2">${[['id','Bahasa Indonesia'],['en','English']].map(([k,n])=>`<button type="button" class="b s ${S.lang===k?'on':''}" data-a="lang" data-k="${k}" aria-pressed="${S.lang===k}">${n}</button>`).join('')}</div>
      <label>${tx('pf_petm')}</label><small>${tx('pf_petmd')}</small>
      <div class="bar2">${[['full','pf_pm_full'],['micro','pf_pm_micro'],['static','pf_pm_static']].map(([k,t])=>`<button type="button" class="b s ${pm===k?'on':''}" data-a="petm" data-k="${k}" aria-pressed="${pm===k}">${tx(t)}</button>`).join('')}</div>
      <div id="pf-petvar-row"${pm==='off'?' hidden':''}>
        <label>${tx('pf_petv')}</label><small>${tx('pf_petvd')}</small>
        <div class="bar2" role="group" aria-label="${esc(tx('pf_petv'))}">${[['light','pf_pv_light'],['dark','pf_pv_dark']].map(([k,t])=>`<button type="button" class="b s ${pv===k?'on':''}" data-a="petv" data-k="${k}" data-pet-var="${k}" aria-pressed="${pv===k}">${tx(t)}</button>`).join('')}</div>
      </div></div>`;
  }
  if(setTab==='gm'){
    const lk=locked(), until=new Date(lockedUntil()).toLocaleDateString(loc(),{day:'numeric',month:'long',year:'numeric'}), E=ECO();
    if(!draft)draft={kurs:E.kursGM,shop:S.shop.map(x=>({...x}))};
    const kv=clampN(Math.round(+draft.kurs)||E.kursGM,2,5);
    return sub+`<div class="c"><b>${tx('gm_t')}</b>
      <p class="note">${lk?tx('gm_lk',until):tx('gm_ul',LOCK_DAYS)}</p>
      <label for="gkurs">${tx('gm_kurs')}</label><select id="gkurs" data-sel="gkurs" ${lk?'disabled':''}>${[2,3,4,5].map(k=>`<option value="${k}" ${kv===k?'selected':''}>${k}:1</option>`).join('')}</select>
      <small class="note">${tx('gm_formula')}</small>
      <label>${tx('gm_shop')}</label>${draft.shop.map((x,n)=>{const m=Math.round(+x.minutes), ok=m>=1&&m<=480, b=ok?Math.round(m*kv*(m>60?1.25:1)):0;return`<div class="gmr"><input type="text" maxlength="80" placeholder="${esc(tx('gm_name'))}" aria-label="${esc(tx('gm_name'))}" value="${esc(x.name)}" data-a="sn" data-n="${n}" ${lk?'disabled':''}><div class="row"><input type="number" class="pr" min="1" max="480" step="1" placeholder="${esc(tx('gm_min'))}" aria-label="${esc(tx('gm_min'))}" value="${x.minutes}" data-a="sp" data-n="${n}" ${lk?'disabled':''}><small style="flex:1">${ok?`${tx('s_min',m)} · ${tx('s_price',b)}`:''}</small><button type="button" class="b s" data-a="sdel" data-n="${n}" ${lk?'disabled':''} aria-label="${tx('gm_del')}">✕</button></div></div>`}).join('')}
      <div class="bar2"><button type="button" class="b s" data-a="sadd" ${lk?'disabled':''}>${tx('gm_add')}</button>
        <button type="button" class="b p push" data-a="gmsave" ${lk?'disabled':''}>${tx('gm_save')}</button></div></div>`;
  }
  if(setTab==='tema'){
    const{bg,pri}=S.theme, def=DEF().theme, sw=(a,cur,t)=>a.map(([c,n])=>`<button type="button" class="sw ${cur.toLowerCase()===c.toLowerCase()?'sel':''}" data-a="${t}" data-c="${c}" title="${n}" aria-label="${n}" style="background:${c}"></button>`).join('');
    return sub+`<div class="c"><b>${tx('th_bg')}</b><div class="sws">${sw(BGS,bg,'bg')}<input type="color" id="bgc" value="${bg}" aria-label="${tx('th_own')}"></div>
      <b style="display:block;margin-top:16px">${tx('th_ac')}</b><small>${tx('th_acn')}</small>
      <div class="sws">${sw(PRIS,pri,'pri')}<input type="color" id="pric" value="${pri}" aria-label="${tx('th_own')}"></div>
      <p class="note" style="margin-top:14px">${tx('th_note')}</p>
      <button type="button" class="b s" data-a="th0" ${bg===def.bg&&pri===def.pri?'disabled':''}>${tx('th_reset')}</button></div>`;
  }
  const bk=bkDue()?`<p class="note" role="status" style="color:var(--pri);font-weight:600">${tx('d_rem',bkAge())}</p>`:'';
  return sub+`<div class="c"><b>${tx('d_t')}</b><p class="note">${tx('d_n')}</p>${bk}<small id="data-size" role="status" style="display:block;margin-bottom:10px">${tx('d_sz_loading')}</small>
    <div class="bar2"><button type="button" class="b p" data-a="exp">${tx('d_exp')}</button><button type="button" class="b" data-a="imp">${tx('d_imp')}</button><button type="button" class="b" data-a="cpj">${tx('d_cj')}</button><button type="button" class="b" data-a="shj">${tx('d_sh')}</button></div>
    <label for="pj">${tx('d_pj')}</label><textarea id="pj" rows="3" placeholder="${esc(tx('d_pjh'))}"></textarea>
    <div class="acts"><button type="button" class="b s" data-a="pji">${tx('d_pjb')}</button></div></div>
    <div class="c"><b>${tx('d_z')}</b><p class="note">${tx('d_zn')}</p><button type="button" class="b" data-a="zero">${tx('d_zb')}</button></div>`;
}

/* ===== 11b. TEMA WARNA: ubah satu warna latar dan satu warna aksen, warna lain dihitung otomatis ===== */
const BGS=[['#F6F0EA',tx('bg0')],['#FAF8F5',tx('bg1')],['#EEF4F0',tx('bg2')],['#EEF2F6',tx('bg3')],['#F3EFF7',tx('bg4')],['#1F1C1A',tx('bg5')]];
const PRIS=[['#3F7A5C',tx('ac0')],['#3C6E8C',tx('ac1')],['#2E7D78',tx('ac2')],['#B87624',tx('ac3')],['#6B5B95',tx('ac4')],['#9E4A63',tx('ac5')]];
const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));
const hex=a=>'#'+a.map(v=>Math.round(Math.max(0,Math.min(255,v))).toString(16).padStart(2,'0')).join('');
const mix=(a,b,t)=>{const A=rgb(a),B=rgb(b);return hex(A.map((v,i)=>v+(B[i]-v)*t))}; // campur warna a ke b sebesar t
const lum=h=>{const[r,g,b]=rgb(h).map(v=>{v/=255;return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4)});return .2126*r+.7152*g+.0722*b};
function applyTheme(){
  const{bg,pri}=S.theme, dark=lum(bg)<.22, r=document.documentElement.style, s=(k,v)=>r.setProperty(k,v);
  s('--bg',bg);s('--pri',pri);
  s('--card',dark?mix(bg,'#ffffff',.07):mix(bg,'#ffffff',.72));
  s('--line',dark?mix(bg,'#ffffff',.16):mix(bg,'#000000',.12));
  s('--field',dark?mix(bg,'#ffffff',.1):'#ffffff');
  s('--ink',dark?'#EFE9E3':'#3B312C');
  s('--mut',dark?'#A89E96':'#7F7068');
  s('--onpri',lum(pri)>.42?'#241F1C':'#ffffff');
  s('--sage',mix(pri,dark?'#ffffff':'#2d5a42',dark?.22:.12));
  s('--t-bg',dark?mix(bg,'#ffffff',.14):mix(bg,'#000000',.08));
  s('--t-ink',dark?'#DFD7CF':mix(bg,'#000000',.72));
  s('--bos-bg',mix(bg,pri,dark?.32:.2));
  s('--bos-ink',mix(pri,dark?'#ffffff':'#000000',dark?.55:.32));
  s('--mini-bg',mix(bg,'#E4A93C',dark?.26:.22));
  s('--mini-ink',dark?'#F3D28A':'#6E4B0C');
  s('--daily-bg',mix(bg,'#7B6FA8',dark?.3:.18));
  s('--daily-ink',dark?'#CFC7EE':'#463E6E');
  s('--sel-bg',mix(bg,'#4D8B62',dark?.3:.18));
  s('--sel-ink',dark?'#B9E3C6':'#285237');
  s('--chip-bg',mix(bg,pri,dark?.25:.14));
  s('--hc-act',mix(bg,pri,dark?.2:.1));
  document.querySelector('meta[name=theme-color]')?.setAttribute('content',bg);
}

/* ===== 12. DIALOG: refleksi selesai & konfirmasi (seluruh form lain kini layar penuh di bagian 8 & 10) ===== */
function askNext(){
  if(!ask.length)return;
  const q=Q(ask[0]);if(!q){ask.shift();askNext();return}
  const bos=q.type==='bos', bns=q.bonusState==='pending';
  $('#dlg').innerHTML=`<form id="rf" autocomplete="off"><h2>${tx(bos?'r_bt':'r_mt')}</h2>
    <p class="note">${tx('r_msg',TP[q.type],q.title,bns?tx('r_bonus',q.bonus):tx(bos?'r_qb':'r_qm'))}</p>
    <textarea id="rtxt" rows="3" maxlength="500" ${bns?'required':''} placeholder="${esc(tx(bos?'r_qb':'r_qm'))}">${esc(q.reflection||'')}</textarea>
    <div class="acts">${bns?'':`<button type="button" class="b" data-a="skip">${tx('skip')}</button>`}<button class="b p">${tx('save')}</button></div></form>`;
  showD();
  $('#rf').onsubmit=e=>{e.preventDefault();const v=$('#rtxt').value.trim();if(bns&&!v){toast(tx('r_need'));$('#rtxt')?.focus();return}if(v)q.reflection=v;else delete q.reflection;if(bns)payBonus(q);ask.shift();closeD();save();render();askNext()};
}
document.addEventListener('visibilitychange',()=>{if(document.hidden){flushSave();Pet.stop()}else if(storageReady&&tab==='home'&&!fs)Pet.start()});
window.addEventListener('pagehide',flushSave);

/* ===== 13. EVENT TERPUSAT (satu listener per jenis aksi; ringkas dan mudah diikuti) ===== */
let dlgD=0, cdlgD=0, skip=0, wantF=0, fsDepth=0, qSearch='', nSearch='', nTagF='all', doneOpen=null, doneAuto=true, questLim=PAGE, doneLim=PAGE, nLim=PAGE, qSearchTimer=0, nSearchTimer=0, bkHide=false, cbFn=null;
function showC(){const d=$('#cdlg');if(!d.open){d.showModal();if(skip>0)wantF++;else if(hp({cdlg:1}))cdlgD++}} // tambah riwayat agar tombol Back menutup dialog konfirmasi dulu
function askConfirm(msg,fn,yesLbl){const d=$('#cdlg');cbFn=fn;d.innerHTML=`<p class="cm">${esc(msg)}</p><div class="acts"><button type="button" class="b" data-a="no">${tx('cancel')}</button><button type="button" class="b p" data-a="yes">${esc(yesLbl||tx('yes'))}</button></div>`;showC()}
function closeC(run){const c=$('#cdlg'),f=cbFn;cbFn=null;if(c.open)c.close();if(cdlgD>0){cdlgD--;hback()}else if(wantF>0)wantF--;if(run&&f)f()}
$('#cdlg').addEventListener('close',()=>{if($('#cdlg').open)return;cbFn=null;if(cdlgD>0){cdlgD--;hback()}else if(wantF>0)wantF--});
$('#busyDlg').addEventListener('cancel',e=>e.preventDefault());
const hp=s=>{try{history.pushState(s,'');return true}catch(e){return false}};
function hback(){skip++;try{history.back()}catch(e){skip=Math.max(0,skip-1)}} // mundur 1 langkah riwayat browser tanpa memicu popstate
function showD(){const d=$('#dlg');if(!d.open){d.showModal();if(skip>0)wantF++;else if(hp({dlg:1}))dlgD++}} // tambah riwayat agar tombol Back menutup dialog dulu
function closeD(){const d=$('#dlg');if(d.open)d.close();if(dlgD>0){dlgD--;hback()}else if(wantF>0)wantF--}
$('#dlg').addEventListener('close',()=>{abandonNoteEdit();if(dlgD>0){dlgD--;hback()}else if(wantF>0)wantF--});
$('#phlb').addEventListener('click',e=>{if(e.target.id==='phlb')e.currentTarget.close()});
window.addEventListener('popstate',()=>{
  if(skip>0){skip--;if(wantF>0){wantF--;if($('#cdlg').open){if(hp({cdlg:1}))cdlgD++}else if($('#dlg').open){if(hp({dlg:1}))dlgD++}else if(fsDepth>0){if(hp({fs:fsDepth}))fsDepth++}}return}
  if(cdlgD>0||$('#cdlg').open){cdlgD=0;closeC(0);return}
  if(dlgD>0){dlgD=0;const d=$('#dlg');if(d.open)d.close();return}
  if(fs&&fsDepth>0){fsDepth--;fsPop()}});
function cekInvarianV2(v2State){
  if(!isO(v2State)||v2State.v!==2){
    throw new Error('Migrasi dibatalkan (Invarian Versi v2): versi state akhir harus bernilai 2.');
  }
  if(!Array.isArray(v2State.quests)||!Array.isArray(v2State.chapters)||!Array.isArray(v2State.relik)||!isO(v2State.economy)){
    throw new Error('Migrasi dibatalkan (Invarian Struktur v2): struktur inti v2 tidak lengkap.');
  }
  const questIds=new Set(v2State.quests.map(q=>q.id));
  for(const q of v2State.quests){
    if(q.parentId!==null&&q.parentId!==undefined){
      if(typeof q.parentId!=='string'||!q.parentId||q.parentId===q.id||!questIds.has(q.parentId)){
        throw new Error(`Migrasi dibatalkan (Invarian Induk v2): quest "${q.title||q.id}" memiliki parentId yatim "${q.parentId}".`);
      }
    }
  }
  return true;
}

async function imp(raw){try{
  const o=JSON.parse(raw);if(!isO(o))throw new Error(tx('imp_bad'));
  if('format' in o&&o.format!=='btlb-backup')throw new Error(tx('imp_bad'));
  const wrapped=o.format==='btlb-backup';
  if(wrapped&&(!isO(o.state)||!isO(o.photos)||(o.version!==1&&o.version!==2)))throw new Error(tx('imp_bad'));
  const source=wrapped?o.state:o;
  if(!Array.isArray(source.quests)||!Array.isArray(source.shop)||!isO(source.profile))throw new Error(tx('imp_bad'));

  const rawStateVer=source.v===undefined?(wrapped?o.version:1):Number(source.v);
  if(!Number.isInteger(rawStateVer)||rawStateVer<1||rawStateVer>2)throw new Error(tx('imp_bad'));
  if(wrapped&&o.version===1&&rawStateVer>2)throw new Error(tx('imp_bad'));

  // Jalankan migrasi & pemeriksaan invarian SEBELUM menampilkan konfirmasi atau menyentuh database
  let f;
  if((wrapped&&o.version===1)||rawStateVer<2){
    const v1Source={...source,v:1};
    const migrated=migrasiV1keV2(v1Source);
    f=fix(mg(migrated));
  }else{
    const v2Source={...source,v:2};
    f=fix(mg(v2Source));
  }
  cekInvarianV2(f);

  const photos=[],photoIds=allPhotoIds(f);
  if(wrapped){
    for(const [id,p] of Object.entries(o.photos)){
      if(!photoIds.has(id))continue;
      if(!isO(p))throw new Error(tx('imp_bad'));
      photos.push([id,base64Blob(p.data,p.type)]);
    }
    if([...photoIds].some(id=>!photos.some(([photoId])=>photoId===id)))throw new Error(tx('imp_bad'));
  }
  const candidate={state:f,photos};
  if(!hasData()){await importCandidate(candidate,false);return}
  const c=$('#cdlg');cbFn=null;
  c.innerHTML=`<h3>${tx('imp_mode_t')}</h3><p class="cm">${esc(tx('imp_mode_m'))}</p><div class="acts"><button type="button" class="b" data-a="no">${tx('cancel')}</button><button type="button" class="b" data-a="impo">${tx('imp_over')}</button><button type="button" class="b p" data-a="impm">${tx('imp_merge')}</button></div>`;
  window._impCand=candidate;showC();
}catch(e){
  console.error('BTLB import failed',e);
  toast(e&&typeof e.message==='string'&&e.message.startsWith('Migrasi dibatalkan')?e.message:tx('imp_bad'));
}}

async function remapImportedPhotos(candidate){
  const {state,photos}=candidate, blobs=new Map(photos), remapped=[], idMap=new Map(), existing=new Set(await BTLBDB.photoKeys());
  const swap=list=>(list||[]).map(id=>{
    if(!blobs.has(id))return id;
    if(!idMap.has(id)){
      let next=uid();while(existing.has(next)||blobs.has(next))next=uid();
      existing.add(next);idMap.set(id,next);remapped.push([next,blobs.get(id)]);
    }
    return idMap.get(id)});
  const remapEntity=ent=>{
    if(!isO(ent))return;
    if(Array.isArray(ent.photoIds)&&ent.photoIds.length)ent.photoIds=swap(ent.photoIds);
    if(typeof ent.photoId==='string'&&ent.photoId){
      const[nextId]=swap([ent.photoId]);
      if(nextId)ent.photoId=nextId;
    }
    if(Array.isArray(ent.foto)&&ent.foto.length)ent.foto=swap(ent.foto);
    else if(typeof ent.foto==='string'&&ent.foto){
      const[nextId]=swap([ent.foto]);
      ent.foto=nextId?[nextId]:[];
    }
  };
  remapEntity(state.labos);
  (state.labosArchive||[]).forEach(remapEntity);
  (state.chapters||[]).forEach(remapEntity);
  (state.quests||[]).forEach(remapEntity);
  (state.notes||[]).forEach(remapEntity);
  (state.relik||[]).forEach(remapEntity);
  candidate.photos=remapped;
}

async function importCandidate(candidate,merge){
  if(importing||appOutdated){if(appOutdated)markAppOutdated();return}
  importing=true;
  const busy=$('#busyDlg');
  try{
    if(busy&&!busy.open){busy.innerHTML=`<p>${tx('db_wait')}</p>`;busy.showModal()}
    if(merge)await remapImportedPhotos(candidate);
    const previous=S;
    let next;
    if(merge){
      S=fix(JSON.parse(JSON.stringify(previous)));
      try{applyMerge(candidate.state);next=S}finally{S=previous}
    }else next=candidate.state;
    const state=JSON.parse(JSON.stringify(next)),todayEntry=state.economy.dailyBalanceHistory.find(h=>h.date===today());
    if(todayEntry)todayEntry.closingBalance=state.coins;
    else{state.economy.dailyBalanceHistory.push({date:today(),closingBalance:state.coins,earnedCoins:0,completedMinutes:0});state.economy.dailyBalanceHistory=state.economy.dailyBalanceHistory.slice(-90)}
    const activeIds=allPhotoIds(state);
    const photosToWrite=candidate.photos.filter(([id])=>activeIds.has(id));
    await queueWrite(()=>BTLBDB.atomicUpdate(state,photosToWrite,{replacePhotos:!merge}));
    S=next;rev++;clearStorageFailure('state');
    if(!merge){resetUI();applyTheme()}
    await gcPhotos();render();toast(tx(merge?'imp_merge_ok':'imp_ok'));
  }catch(e){reportStorageFailure(e);toast(tx('d_bkfail'))}
  finally{importing=false;if(busy?.open)busy.close()}}

function applyMerge(f){
  const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
  const norm=v=>typeof v==='string'?v.trim().toLowerCase():'';
  const R=v2Rules();

  // 1. Gabungkan Chapters v2 + bangun peta remapping ID (chapterIdMap)
  if(!Array.isArray(S.chapters))S.chapters=[];
  const chapterIdMap=new Map();
  const chIds=new Set(S.chapters.map(ch=>ch.id));
  let hasActiveChapter=S.chapters.some(ch=>ch.status==='aktif');
  (f.chapters||[]).forEach(ch=>{
    if(!isO(ch)||!norm(ch.title))return;
    const dupById=S.chapters.find(cur=>cur.id===ch.id);
    if(dupById){chapterIdMap.set(ch.id,dupById.id);return}
    const dupByContent=S.chapters.find(cur=>
      norm(cur.title)===norm(ch.title)
      &&norm(cur.why)===norm(ch.why)
      &&norm(cur.futureScene)===norm(ch.futureScene)
    );
    if(dupByContent){chapterIdMap.set(ch.id,dupByContent.id);return}
    const nch={...ch};
    if(nch.status==='aktif'){
      if(hasActiveChapter){
        nch.status='archived';
        if(!(nch.archivedAt>0))nch.archivedAt=Date.now();
      }else{
        hasActiveChapter=true;
      }
    }
    chIds.add(nch.id);
    chapterIdMap.set(ch.id,nch.id);
    S.chapters.push(nch);
  });

  // Sinkronisasi LABOS aktif & arsip lama dengan chapterIdMap
  if(f.labos){
    const mappedLabosId=chapterIdMap.get(f.labos.id);
    if(mappedLabosId){
      chapterIdMap.set(f.labos.id,mappedLabosId);
    }else if(S.labos){
      if(S.labos.id===f.labos.id||(norm(S.labos.title)===norm(f.labos.title)&&norm(S.labos.why)===norm(f.labos.why))){
        chapterIdMap.set(f.labos.id,S.labos.id);
      }
    }else if(!hasActiveChapter){
      S.labos={...f.labos};
    }
  }
  const laIds=new Set(S.labosArchive.map(x=>x.id));
  (f.labosArchive||[]).forEach(x=>{
    if(!isO(x)||!norm(x.title))return;
    if(chapterIdMap.has(x.id))return;
    const dupArc=S.labosArchive.find(cur=>cur.id===x.id||(norm(cur.title)===norm(x.title)&&norm(cur.why)===norm(x.why)));
    if(dupArc){chapterIdMap.set(x.id,dupArc.id);return}
    if(!laIds.has(x.id)){
      laIds.add(x.id);
      chapterIdMap.set(x.id,x.id);
      S.labosArchive.push({...x});
    }
  });

  // 2. Gabungkan Relik v2 + bangun peta remapping ID (relikIdMap)
  if(!Array.isArray(S.relik))S.relik=[];
  const relikIdMap=new Map();
  const rIds=new Set(S.relik.map(r=>r.id));
  (f.relik||[]).forEach(r=>{
    if(!isO(r)||!norm(r.nama))return;
    const dupById=S.relik.find(cur=>cur.id===r.id);
    if(dupById){relikIdMap.set(r.id,dupById.id);return}
    const dupByContent=S.relik.find(cur=>
      norm(cur.nama)===norm(r.nama)
      &&norm(cur.alasan)===norm(r.alasan)
      &&norm(cur.yangDijaga)===norm(r.yangDijaga)
    );
    if(dupByContent){relikIdMap.set(r.id,dupByContent.id);return}
    if(S.relik.length>=R.maxRelik)return;
    rIds.add(r.id);
    relikIdMap.set(r.id,r.id);
    S.relik.push({...r});
  });

  // 3. Gabungkan Quests v2 + remapping parentId & tautan (labos / relik)
  const questIdMap=new Map();
  const qById=new Map(S.quests.map(q=>[q.id,q]));
  const iIds=new Set(S.quests.flatMap(q=>q.items.map(i=>i.id)));
  const addedQuests=[];

  (f.quests||[]).forEach(q=>{
    if(!isO(q)||!norm(q.title))return;
    const dupById=qById.get(q.id);
    if(dupById&&dupById.type===q.type){
      questIdMap.set(q.id,dupById.id);
      if(!dupById.tautan&&isO(q.tautan)){
        const tid=q.tautan.jenis==='labos'?(chapterIdMap.get(q.tautan.id)||q.tautan.id):q.tautan.jenis==='relik'?(relikIdMap.get(q.tautan.id)||q.tautan.id):'';
        if(tid)dupById.tautan={jenis:q.tautan.jenis,id:tid};
      }
      return;
    }
    const dupByContent=S.quests.find(cur=>
      cur.type===q.type
      &&norm(cur.title)===norm(q.title)
      &&norm(cur.note)===norm(q.note)
      &&(cur.parentId||null)===(questIdMap.get(q.parentId)||q.parentId||null)
    );
    if(dupByContent){
      questIdMap.set(q.id,dupByContent.id);
      return;
    }
    let nextQId=q.id;
    while(!nextQId||qById.has(nextQId))nextQId=uid();
    questIdMap.set(q.id,nextQId);
    const nq={
      ...q,
      id:nextQId,
      items:(q.items||[]).map(it=>iIds.has(it.id)?{...it,id:uid()}:it)
    };
    nq.items.forEach(it=>iIds.add(it.id));
    qById.set(nq.id,nq);
    S.quests.push(nq);
    addedQuests.push(nq);
  });

  // Tahap kedua: selesaikan seluruh parentId dan tautan quest baru agar menunjuk ke entitas yang valid
  addedQuests.forEach(nq=>{
    if(nq.parentId){
      const mappedParent=questIdMap.get(nq.parentId)||nq.parentId;
      nq.parentId=qById.has(mappedParent)?mappedParent:null;
    }
    if(isO(nq.tautan)){
      if(nq.tautan.jenis==='labos'){
        const mappedCh=chapterIdMap.get(nq.tautan.id)||nq.tautan.id;
        nq.tautan={jenis:'labos',id:mappedCh};
      }else if(nq.tautan.jenis==='relik'){
        const mappedRel=relikIdMap.get(nq.tautan.id)||nq.tautan.id;
        nq.tautan={jenis:'relik',id:mappedRel};
      }else{
        nq.tautan=null;
      }
    }
  });

  // 4. Gabungkan Shop & remapping shopIdMap
  const shopIdMap=new Map();
  const sIds=new Set(S.shop.map(x=>x.id));
  (f.shop||[]).forEach(x=>{
    if(!isO(x)||!norm(x.name))return;
    const dupShop=S.shop.find(cur=>cur.id===x.id||(norm(cur.name)===norm(x.name)&&cur.minutes===x.minutes));
    if(dupShop){shopIdMap.set(x.id,dupShop.id);return}
    sIds.add(x.id);
    shopIdMap.set(x.id,x.id);
    S.shop.push({...x});
  });

  // 5. Gabungkan Notes (cegah duplikat ID maupun konten identik)
  const nIds=new Set(S.notes.map(x=>x.id));
  (f.notes||[]).forEach(x=>{
    if(!isO(x)||!norm(x.text))return;
    if(nIds.has(x.id))return;
    const dupNote=S.notes.find(cur=>cur.t===x.t&&cur.tag===x.tag&&norm(cur.text)===norm(x.text));
    if(dupNote)return;
    nIds.add(x.id);
    S.notes.push({...x});
  });
  S.notes.sort((a,b)=>b.t-a.t);

  // 6. Gabungkan Profil
  const P=S.profile, FP=f.profile;
  if(!P.name&&FP.name)P.name=FP.name;
  if(!P.bio&&FP.bio)P.bio=FP.bio;
  const cIds=new Set(P.characteristics.map(x=>x.id));
  FP.characteristics.forEach(x=>{if(!cIds.has(x.id)){cIds.add(x.id);P.characteristics.push({...x})}});
  const skIds=new Set(P.skills.map(x=>x.id));
  FP.skills.forEach(x=>{if(!skIds.has(x.id)){skIds.add(x.id);P.skills.push({...x})}});
  FP.personality.forEach(x=>{if(!P.personality.some(y=>eq(x,y)))P.personality.push({...x})});
  FP.hobbies.forEach(x=>{if(!P.hobbies.some(y=>eq(x,y)))P.hobbies.push({...x})});
  FP.learning.forEach(x=>{if(!P.learning.some(y=>eq(x,y)))P.learning.push({...x})});

  // 7. Gabungkan Log (coinLog, buyLog, ledger, menunggu, dayLog) + remapping refId & sid
  const remapRefId=id=>{
    if(typeof id!=='string'||!id)return '';
    return questIdMap.get(id)||chapterIdMap.get(id)||relikIdMap.get(id)||shopIdMap.get(id)||id;
  };
  const mLog=(cur,inc)=>{const k=x=>`${x.t}|${x.n??x.price}|${x.why??x.name}`;const s=new Set(cur.map(k));inc.forEach(x=>{if(!s.has(k(x))){s.add(k(x));cur.push({...x})}});cur.sort((a,b)=>b.t-a.t);cur.length=Math.min(cur.length,LOG_MAX)};
  mLog(S.coinLog,f.coinLog||[]);
  mLog(S.buyLog,(f.buyLog||[]).map(b=>({...b,sid:shopIdMap.get(b.sid)||b.sid})));

  if(!Array.isArray(S.ledger))S.ledger=[];
  const lIds=new Set(S.ledger.map(x=>x.id));
  const lKeys=new Set(S.ledger.map(x=>`${x.t}|${x.jenis}|${x.koin}|${x.refId}|${x.ket}`));
  (f.ledger||[]).forEach(x=>{
    if(!isO(x))return;
    const remapped={...x,refId:remapRefId(x.refId)};
    const key=`${remapped.t}|${remapped.jenis}|${remapped.koin}|${remapped.refId}|${remapped.ket}`;
    if(lKeys.has(key))return;
    if(!remapped.id||lIds.has(remapped.id))remapped.id=uid();
    lIds.add(remapped.id);
    lKeys.add(key);
    S.ledger.push(remapped);
  });
  S.ledger.sort((a,b)=>b.t-a.t);
  S.ledger.length=Math.min(S.ledger.length,LOG_MAX);

  if(!Array.isArray(S.menunggu))S.menunggu=[];
  const mKeys=new Set(S.menunggu.map(x=>`${x.tanggalAsal}|${x.tanggalCair}|${x.hariKe}|${x.koin}`));
  (f.menunggu||[]).forEach(x=>{
    if(!isO(x))return;
    const key=`${x.tanggalAsal}|${x.tanggalCair}|${x.hariKe}|${x.koin}`;
    if(!mKeys.has(key)){mKeys.add(key);S.menunggu.push({...x})}
  });

  Object.entries(f.dayLog||{}).forEach(([k,v])=>{if(!S.dayLog[k]||v.d>S.dayLog[k].d)S.dayLog[k]=v});
  if(f.economy?.migrasiV1Selesai)S.economy.migrasiV1Selesai=true;
  if(!S.economy.pinId&&f.economy?.pinId){
    const mappedPin=shopIdMap.get(f.economy.pinId)||f.economy.pinId;
    if(sIds.has(mappedPin)){
      S.economy.pinId=mappedPin;
      S.economy.pinGantiAt=f.economy.pinGantiAt||today();
    }
  }
  S.v=2;
  S=fix(S);
}

document.addEventListener('click',e=>{
  const b=e.target.closest('[data-a]');if(!b)return;
  const d=b.dataset, q=Q(d.q);
  if(d.a==='reloadApp'){location.reload();return}
  if(bootFailed){if(d.a==='retrydb')boot();return}
  switch(d.a){
    case 'retrySave':save();break;
    case 'home':leave();tab='home';render();break; // tombol menu Beranda
    case 'tab':if(d.k==='pengaturan'&&tab==='pengaturan')return;leave();if(d.k!=='pengaturan')draft=null;tab=d.k;render();break;
    case 'toq':leave();filter=d.f;if(d.q)open.add(d.q);if(q&&(q.type==='bos'||q.type==='mini'))Pet.markFocus();tab='quest';render();break;
    case 'newd':openQ(null,{type:'daily'});break;
    case 'newb':openQ(null,{type:'bos'});break;
    case 'bkx':bkHide=true;render();break;
    case 'bkgo':leave();setTab='data';tab='pengaturan';render();break;
    case 'labos':lbd=null;fsShow({k:'labos',photoIds:[...(S.labos?.photoIds||[])],photoBase:[...(S.labos?.photoIds||[])],photoAdded:[]});break;
    case 'fsx':fsClose();break;
    case 'lbg':lbd=lbRead();fs.conf=d.k;render();break;
    case 'lbn':fs.conf=null;render();break;
    case 'lby':if(S.labos){const v=lbd||lbRead(), cur={...S.labos,...(v.title?v:{})};
      const next=commitPhotoList(fs?.photoBase,cleanPhotoIds(cur.photoIds,3));if(next.length)cur.photoIds=next;else delete cur.photoIds;
      if(d.k==='capai'){S.labosArchive.unshift({...cur,status:'completed',completedAt:Date.now()});S.labos=null;lbd=null;save();fsClose();lbCele(cur.title)}
      else{S.labosArchive.unshift({...cur,status:'archived',archivedAt:Date.now()});S.labos=null;lbd=null;if(fs){fs.photoIds=[];fs.photoBase=[];fs.photoAdded=[]}fs.conf=null;save();render()}}break;
    case 'fst':if(fs&&fs.k==='quest'){fs.d.type=d.k;render()}break;
    case 'flt':filter=d.k;questLim=PAGE;doneLim=PAGE;render();break;
    case 'qsx':clearTimeout(qSearchTimer);qSearchTimer=0;qSearch='';questLim=PAGE;doneLim=PAGE;render();$('#qs')?.focus();break;
    case 'nsx':clearTimeout(nSearchTimer);nSearchTimer=0;nSearch='';nLim=PAGE;render();$('#ns')?.focus();break;
    case 'qmore':questLim+=PAGE;render();break;
    case 'dmore':doneLim+=PAGE;render();break;
    case 'nmore':nLim+=PAGE;render();break;
    case 'dtgl':doneOpen=!(doneOpen===null?doneAuto:doneOpen);render();break;
    case 'tgl':{const opening=!open.has(d.q);if(opening)open.add(d.q);else open.delete(d.q);if(opening&&q&&(q.type==='bos'||q.type==='mini'))Pet.markFocus();render();break}
    case 'atur':aturS.has(d.q)?aturS.delete(d.q):aturS.add(d.q);render();break;
    case 'newq':openQ();break;
    case 'edq':if(q){if(q.type==='bos'||q.type==='mini')Pet.markFocus();openQ(q)}break;
    case 'addm':openQ(null,{type:'mini',parentId:d.q});break;
    case 'delq':askConfirm(tx('d_c1'),()=>{delQuest(d.q);syncTodayLog();commit()});break;
    case 'star':if(q){const it=q.items.find(i=>i.id===d.i);if(it){const used=dItems().filter(i=>i.id!==it.id&&(i.star||i.pri)).length;if(!it.star&&used>=3){toast(tx('star_max'));break}it.star=!it.star;save();render()}}break;
    case 'escr':if(ECO().escrowCoins>0)openEsc();break;
    case 'escy':{const E=ECO();if(E.escrowCoins>0){const v=E.escrowCoins;E.escrowCoins=0;E.escrowLogs=[];earn(v,tx('cl_esc'));closeD();toast(tx('esc_done'));commit()}break}
    case 'bclaim':if(q&&q.bonusState==='pending'){ask=[q.id];askNext()}break;
    case 'mv':if(q){const i=q.items.findIndex(x=>x.id===d.i),j=i+Number(d.d);if(i>=0&&j>=0&&j<q.items.length){[q.items[i],q.items[j]]=[q.items[j],q.items[i]];save();render()}}break;
    case 'deli':if(q){const it=q.items.find(x=>x.id===d.i);q.items=q.items.filter(x=>x.id!==d.i);
      if(q.type==='daily')q.items.filter(x=>x.done&&x.pri).slice(3).forEach(x=>{x.pri=false}); // jaga maks 3 prioritas terpakai jika jumlah item berubah
      syncAll(q);commit()}break;
    case 'skip':ask.shift();closeD();askNext();break;
    case 'close':closeD();break;
    case 'phopen':{const box=$('#phlb'),img=$('#phlbi');if(!box||!img||!d.ph)break;img.dataset.phsrc=d.ph;img.alt=tx('ph_open');img.src=photoUrls.get(d.ph)||'';if(!box.open)box.showModal();hydratePhotos(box);break}
    case 'phx':$('#phlb')?.close();break;
    case 'phdel':detachPhoto(d.slot,d.ph);break;
    case 'yes':closeC(1);break;
    case 'no':closeC(0);break;
    case 'impo':{const f=window._impCand;window._impCand=null;closeC(0);if(f)importCandidate(f,false);break}
    case 'impm':{const f=window._impCand;window._impCand=null;closeC(0);if(f)importCandidate(f,true);break}
    case 'sht':shTab=d.k;render();break;
    case 'buy':{const x=S.shop.find(s=>s.id===d.s), p=x&&price(x);if(!x||S.coins<p||wkLeft(x)<=0)break;
      askConfirm(tx('b_conf',x.name,p),()=>{addCoins(-p,tx('cl_buy')+x.name);S.buyLog.unshift({t:Date.now(),sid:x.id,name:x.name,price:p});S.buyLog.length=Math.min(S.buyLog.length,LOG_MAX);toast(tx('bought',x.name));save();render()});break}
    case 'jt':jTab=d.k;cbDay=0;render();break;
    case 'cb':cbDay=+d.i;render();break;
    case 'to_notes':fsShow({k:'notes',photoAdded:[]});break;
    case 'addn':{const v=($('#nt')?.value||nd.text).trim();if(!v){toast(tx('n_need'));$('#nt')?.focus();break}
      const ph=commitPhotoList([],cleanPhotoIds(nd.photoIds,1));
      S.notes.unshift({id:uid(),t:Date.now(),tag:nd.tag,text:v,...(ph.length?{photoIds:ph}:{})});nd={text:'',tag:'',photoIds:[]};nLim=PAGE;toast(tx('n_saved'));save();fs.noread=true;render();break}
    case 'nft':nTagF=d.k;nLim=PAGE;render();break;
    case 'deln':askConfirm(tx('n_del'),()=>{const n=S.notes.find(x=>x.id===d.i);if(n?.photoIds)dropPhotos(n.photoIds);S.notes=S.notes.filter(x=>x.id!==d.i);save();render()});break;
    case 'edn':{const x=S.notes.find(n=>n.id===d.i);if(!x)break;
      abandonNoteEdit();
      noteEdit={id:x.id,photoIds:[...(x.photoIds||[])],base:[...(x.photoIds||[])],added:[],saved:false};
      $('#dlg').innerHTML=`<form id="enf" autocomplete="off"><h2>${tx('n_edit')}</h2>
        <label for="ent">Tag</label><select id="ent">${NTAGS.map(k=>`<option value="${k}" ${x.tag===k?'selected':''}>${NTGL[k]}</option>`).join('')}</select>
        <label for="enx">${tx('f_note')}</label><textarea id="enx" rows="4" maxlength="2000">${esc(x.text)}</textarea>
        ${photoEditor('note-edit',noteEdit.photoIds)}
        <div class="acts"><button type="button" class="b" data-a="close">${tx('cancel')}</button><button class="b p">${tx('save')}</button></div></form>`;
      showD();$('#enf').onsubmit=ev=>{ev.preventDefault();const v=$('#enx').value.trim();if(!v){toast(tx('n_need'));$('#enx')?.focus();return}
        x.text=v;x.tag=$('#ent').value;
        const next=cleanPhotoIds(noteEdit?.photoIds,1);
        dropPhotos((noteEdit?.base||[]).concat(noteEdit?.added||[]).filter(id=>!next.includes(id)));
        if(next.length)x.photoIds=next;else delete x.photoIds;
        if(noteEdit)noteEdit.saved=true;noteEdit=null;closeD();save();render()};break}
    case 'refq':if(q){ask=[q.id];askNext()}break;
    case 'copy':(async()=>{const t=story();try{await navigator.clipboard.writeText(t);toast(tx('copied'))}catch(e){const a=document.createElement('textarea');a.value=t;document.body.appendChild(a);a.select();const ok=document.execCommand('copy');a.remove();toast(tx(ok?'copied':'copyfail'))}})();break;
    case 'biog':bioOpen=!bioOpen;render();break;
    case 'edp':fsShow({k:'prof',name:S.profile.name,bio:S.profile.bio});break;
    case 'pcat':openPcat(d.g);break;
    case 'pcsx':pcq='';render();$('#pcs')?.focus();break;
    case 'pv':openPview(d.g,d.i);break;
    case 'addp':openPedit(d.g);break;
    case 'edpi':openPedit(d.g,d.i);break;
    case 'delp':askConfirm(tx('p_delq'),()=>{S.profile[d.g]=S.profile[d.g].filter(x=>x.id!==d.i);save();fsClose()});break;
    case 'picki':openIcon(d.m,d.n!==undefined?+d.n:undefined);break;
    case 'seti':{const pv=fsStack[fsStack.length-1];if(pv?.k==='pedit')pv.icon=d.ic;else if(pv?.k==='pfrows'&&pv.rows[fs.n])pv.rows[fs.n].icon=d.ic;fsClose();break}
    case 'addtr':{const el=$('#tn');if(el&&el.value.trim()){fs.traits.push(el.value.trim());fs.traitDraft='';fs.noread=true;render();$('#tn')?.focus()}break}
    case 'rmtr':fs.traits.splice(+d.n,1);render();break;
    case 'edr':openPfRows(d.g);break;
    case 'pfra':{const r=d.g==='hobbies'?{name:'',icon:''}:d.g==='personality'?{label:'',value:'',icon:''}:{topic:'',status:'sedang',icon:''};fs.rows.push(r);render();$('#app [data-pr]:last-of-type')?.focus();break}
    case 'pfrd':fs.rows.splice(+d.n,1);render();break;
    case 'st':if(d.k!=='gm')draft=null;setTab=d.k;render();break;
    case 'lang':S.lang=d.k;save();render();break;
    case 'petm':{
      S.prefs.petMode=d.k;
      const vr=$('#pf-petvar-row');if(vr)vr.hidden=d.k==='off';
      save();render();break;
    }
    case 'petv':{
      const v=d.k==='dark'?'dark':'light';
      S.prefs.petVariant=v;
      document.querySelectorAll('[data-a="petv"]').forEach(btn=>{
        const active=btn.dataset.k===v;
        btn.classList.toggle('on',active);
        btn.setAttribute('aria-pressed',String(active));
      });
      if(typeof Pet!=='undefined'&&Pet.setVariant)Pet.setVariant(v);
      save();render();break;
    }
    case 'bg':S.theme.bg=d.c;applyTheme();save();render();break;
    case 'pri':S.theme.pri=d.c;applyTheme();save();render();break;
    case 'th0':S.theme=DEF().theme;applyTheme();save();render();break;
    case 'sadd':if(!locked()){draft.shop.push({id:uid(),name:tx('gm_new'),minutes:15});render()}break;
    case 'sdel':if(!locked()){draft.shop.splice(+d.n,1);render()}break;
    case 'gmsave':if(!locked())gmSave();else toast(tx('gm_locked'));break;
    case 'exp':(async()=>{let js;try{js=await backupJSON()}catch(e){toast(tx('d_bkfail'));return}
      const fn='labos-'+today()+'.json', a=document.createElement('a'), bl=new Blob([js],{type:'application/json'});
      const done=()=>{S.lastBackup=Date.now();bkHide=false;save();bkDot();if(tab==='pengaturan')render()};
      const fb=async()=>{ // fallback untuk lingkungan tanpa unduhan berkas (mis. WebView Android): share file -> copy JSON
        try{if(navigator.share){const fl=new File([bl],fn,{type:'application/json'});if(!navigator.canShare||navigator.canShare({files:[fl]})){toast(tx('d_exp_sh'));await navigator.share({files:[fl],title:'LABOS'});done();return}}}catch(e){if(e?.name==='AbortError')return}
        try{await navigator.clipboard.writeText(js);done();toast(tx('d_exp_cp'));return}catch(e){}
        const ta=document.createElement('textarea');ta.value=js;document.body.appendChild(ta);ta.select();const ok=document.execCommand('copy');ta.remove();
        if(ok){done();toast(tx('d_exp_cp'))}else toast(tx('d_shfail'))};
      if(typeof a.download!=='string'){fb();return}
      a.href=URL.createObjectURL(bl);a.download=fn;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);done()})();break;
    case 'imp':{const i=document.createElement('input');i.type='file';i.accept='.json,application/json';
      i.onchange=async()=>{if(i.files[0])imp(await i.files[0].text())};i.click();break}
    case 'cpj':(async()=>{try{const t=await backupJSON();await navigator.clipboard.writeText(t);S.lastBackup=Date.now();bkHide=false;save();bkDot();toast(tx('d_cjok'))}catch(e){toast(tx('d_bkfail'))}})();break;
    case 'shj':(async()=>{const fn='labos-'+today()+'.json';try{
      const t=await backupJSON();
      if(navigator.share){const f=new File([t],fn,{type:'application/json'});if(!navigator.canShare||navigator.canShare({files:[f]}))await navigator.share({files:[f],title:'LABOS'});else await navigator.share({title:'LABOS',text:t});S.lastBackup=Date.now();bkHide=false;save();bkDot()}
      else{await navigator.clipboard.writeText(t);S.lastBackup=Date.now();bkHide=false;save();bkDot();toast(tx('d_cjok'))}
    }catch(e){if(e?.name!=='AbortError')toast(tx('d_bkfail'))}})();break;
    case 'pji':{const v=($('#pj')?.value||'').trim();if(v)imp(v);else toast(tx('imp_bad'));break}
    case 'zero':if(appOutdated){markAppOutdated();break}askConfirm(tx('d_c2'),()=>{if(appOutdated)return;S=DEF();applyTheme();resetUI();BTLBDB.clearPhotos();save();render()});break;
  }
});

document.addEventListener('change',e=>{
  const el=e.target, d=el.dataset;
  if(el.classList?.contains('phfile')){onPhotoFile(el);return}
  if(d.a==='chk'){const q=Q(d.q),it=q&&q.items.find(i=>i.id===d.i);if(!it)return;
    it.done=el.checked;
    if(it.done){if(it.paid)toast(tx('chk_paid'));else{it.paid=true;if(q.type==='daily')payDaily(it);else payItem(q,it)}
      if(q.type==='daily'?q.items.length&&q.items.every(i=>i.done):q.type==='bos'||q.type==='mini')Pet.markProud()}
    syncAll(q);commit()}
  if(d.sel)selChange(el,d);
  if(el.id==='ntag')nd.tag=el.value;
  if(el.id==='mo'){mo=+el.value;cbDay=0;render()}
  if(el.id==='yr'){yr=+el.value;cbDay=0;render()}
  if(el.id==='bgc'||el.id==='pric'){flushSave();render()}
});

document.addEventListener('focusout',e=>{
  const el=e.target, d=el.dataset;
  if(el.id==='bgc'||el.id==='pric'){flushSave();render()} // segarkan tombol "Kembalikan warna awal" setelah color picker ditutup
  if(d?.a==='ren'&&!el.value.trim()){const q=Q(d.q),it=q&&q.items.find(x=>x.id===d.i);if(it)el.value=it.text}});
document.addEventListener('input',e=>{
  const el=e.target, d=el.dataset;
  if(el.id==='bgc'){S.theme.bg=el.value;applyTheme();saveSoon()} // pratinjau langsung tanpa menutup color picker
  if(el.id==='pric'){S.theme.pri=el.value;applyTheme();saveSoon()}
  if(el.id==='nt')nd.text=el.value;
  if(el.id==='qs'){
    qSearch=el.value;questLim=PAGE;doneLim=PAGE;clearTimeout(qSearchTimer);
    const x=$('#qsx');if(x)x.hidden=!qSearch;
    qSearchTimer=setTimeout(()=>{qSearchTimer=0;const list=$('#ql');if(list)list.innerHTML=vQList()},140)}
  if(el.id==='ns'){
    nSearch=el.value;nLim=PAGE;clearTimeout(nSearchTimer);
    const x=$('#nsx');if(x)x.hidden=!nSearch;
    nSearchTimer=setTimeout(()=>{nSearchTimer=0;const list=$('#nl');if(list)list.innerHTML=vNotesList()},140)}
  if(el.id==='pcs'){pcq=el.value;const l=$('#pcl'),x=$('#pcsx');if(l&&fs)l.innerHTML=pcatList(fs.g,pcq);if(x)x.hidden=!pcq}
  if(d.a==='ren'){const q=Q(d.q),it=q&&q.items.find(x=>x.id===d.i);if(it&&el.value.trim()){it.text=el.value.trim();saveSoon()}} // judul item kosong tidak menimpa nama lama
  if(d.a==='sn'){if(!draft?.shop?.[+d.n])return;draft.shop[+d.n].name=el.value}
  if(d.a==='sp'){if(!draft?.shop?.[+d.n])return;draft.shop[+d.n].minutes=el.value;const sm=el.parentElement.querySelector('small');if(sm){const v=Math.round(+el.value),kv=clampN(Math.round(+draft.kurs)||ECO().kursGM,2,5);sm.textContent=v>=1&&v<=480?`${tx('s_min',v)} · ${tx('s_price',Math.round(v*kv*(v>60?1.25:1)))}`:''}}
});

document.addEventListener('submit',e=>{
  if(!e.target.matches('form.row'))return;
  e.preventDefault();
  const q=Q(e.target.dataset.q), inp=e.target.querySelector('input'), v=inp.value.trim();
  if(!q||!v)return;
  const it=q.type==='daily'?{id:uid(),text:v,done:false,paid:false,coins:10,star:false,pri:false,sb:false,aturanLama:false}:{id:uid(),text:v,done:false,paid:false,minutes:15,difficulty:'easy',aturanLama:false};
  q.items.push(it);inp.value='';
  syncAll(q);commit();
});

/* ===== 14. JALANKAN ===== */
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&fs&&!$('#dlg').open&&!$('#cdlg').open&&!$('#phlb').open){e.preventDefault();fsClose()} // Esc menutup layar penuh (kecuali saat ada dialog di atasnya)
});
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