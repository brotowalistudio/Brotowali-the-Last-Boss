// @tugas: Isolasi state akun, resolusi konflik guest-cloud, dan batas adapter sinkronisasi akun
const DEFAULT_ACCOUNT={
  uid:null,email:null,displayName:null,avatarUrl:null,isPremium:false,premiumType:null,premiumPurchasedAt:null,premiumPaidUsd:null,premiumQuote:null,
  bestWeeklyWs:0,currentWeeklyWs:0,lastSyncAt:null,gcalConnected:false,gcalReconnectRequired:false,gcalEmail:null,calendarSyncEnabled:false,weeklyWsEvaluatedThrough:''
};
const cleanAvatarUrl=v=>typeof v==='string'&&/^https:\/\//i.test(v.trim())?v.trim().slice(0,500):null;
let accountProvider={
  async connect(){throw new Error('Google OAuth belum dikonfigurasi.')},
  async getRemoteUpdatedAt(){return null},
  async loadState(){throw new Error('Penyedia cloud akun belum dikonfigurasi.')},
  async syncState(){throw new Error('Penyedia cloud akun belum dikonfigurasi.')},
  async getPremiumQuote(){throw new Error('Penyedia quote Premium belum dikonfigurasi.')},
  async startPremiumCheckout(){throw new Error('Penyedia checkout Premium belum dikonfigurasi.')},
  async connectCalendar(){throw new Error('Penyedia Google Calendar belum dikonfigurasi.')},
  async setCalendarSyncEnabled(){throw new Error('Penyedia Google Calendar belum dikonfigurasi.')},
  async disconnect(){}
};
let accountProviderConfigured=false;
let pendingAccountConflict=null;
let pendingSessionConflicts=null;
const accountLoginTasks=new Map();
const CLOUD_CHECK_COOLDOWN_MS=30000;
let accountSyncTimer=0,accountSyncTask=null,accountSyncPreparing=false,accountSyncRequested=false,accountSyncError='';
let accountSyncDirty=false,accountCheckTask=null,lastCloudCheckAt=0;
// Menormalkan peta revisi sesi Monster ({ [questId]: revInt >= 0 }).
function sanitizeSyncedMonsterSessions(raw){
  const out={};
  if(raw&&typeof raw==='object'){
    Object.keys(raw).forEach(k=>{
      const v=Math.floor(Number(raw[k]));
      if(k&&Number.isFinite(v)&&v>=0)out[String(k)]=v;
    });
  }
  return out;
}
// Mengambil snapshot revisi sesi Monster aktif dari state untuk baseline deteksi konflik.
function snapshotMonsterSessions(state){
  const out={};
  (Array.isArray(state?.quests)?state.quests:[]).forEach(q=>{
    if(q&&q.type==='monster'&&q.id!=null)out[String(q.id)]=Math.max(0,Math.floor(Number(q.sessionRev)||0));
  });
  return out;
}
// Menyalin field sesi fokus Monster dengan fallback aman.
function pickMonsterSession(src){
  return{
    statusSesi:['idle','running','paused'].includes(src?.statusSesi)?src.statusSesi:'idle',
    modeSesi:['countdown','countup'].includes(src?.modeSesi)?src.modeSesi:'countdown',
    sisaDetik:Math.max(0,Number(src?.sisaDetik)||0),
    waktuMulai:Math.max(0,Math.round(Number(src?.waktuMulai)||0)),
    waktuSelesai:Math.max(0,Math.round(Number(src?.waktuSelesai)||0)),
    pausedAt:Math.max(0,Math.round(Number(src?.pausedAt)||0)),
    sessionRev:Math.max(0,Math.floor(Number(src?.sessionRev)||0)),
    sessionUpdatedAt:Math.max(0,Math.round(Number(src?.sessionUpdatedAt)||0))
  };
}
// Mengecek apakah dua sisi sesi fokus Monster berbeda secara bermakna.
function monsterSessionsDiffer(r,l){
  if((r?.statusSesi||'idle')!==(l?.statusSesi||'idle'))return true;
  if((r?.modeSesi||'countdown')!==(l?.modeSesi||'countdown'))return true;
  if(Math.abs((Number(r?.sisaDetik)||0)-(Number(l?.sisaDetik)||0))>2)return true;
  if((r?.statusSesi||'idle')==='running'){
    if(Math.abs((Number(r?.waktuMulai)||0)-(Number(l?.waktuMulai)||0))>2000)return true;
    if(Math.abs((Number(r?.waktuSelesai)||0)-(Number(l?.waktuSelesai)||0))>2000)return true;
  }
  return false;
}
// Membaca metadata sinkronisasi akun (timestamp cloud & lokal terakhir yang tersinkron) dengan aman.
function readSyncMeta(uid){
  try{
    if(!uid)return{cloudUpdatedAt:null,syncedLocalAt:null,syncedMonsterSessions:{}};
    const raw=localStorage.getItem('btlb.syncMeta.'+uid);
    const parsed=raw?JSON.parse(raw):null;
    const synced=parsed&&parsed.syncedLocalAt;
    return{
      cloudUpdatedAt:parsed&&typeof parsed.cloudUpdatedAt==='string'?parsed.cloudUpdatedAt:null,
      syncedLocalAt:typeof synced==='number'&&Number.isFinite(synced)?synced:null,
      syncedMonsterSessions:sanitizeSyncedMonsterSessions(parsed&&parsed.syncedMonsterSessions)
    };
  }catch(e){return{cloudUpdatedAt:null,syncedLocalAt:null,syncedMonsterSessions:{}}}
}
// Menulis metadata sinkronisasi akun agar konflik versi bisa dideteksi sebelum unggah.
function writeSyncMeta(uid,meta){
  try{
    if(!uid)return;
    const prev=readSyncMeta(uid);
    const synced=meta&&meta.syncedLocalAt;
    const sessions=meta&&meta.syncedMonsterSessions!==undefined
      ?sanitizeSyncedMonsterSessions(meta.syncedMonsterSessions)
      :prev.syncedMonsterSessions;
    localStorage.setItem('btlb.syncMeta.'+uid,JSON.stringify({
      cloudUpdatedAt:meta&&typeof meta.cloudUpdatedAt==='string'?meta.cloudUpdatedAt:null,
      syncedLocalAt:typeof synced==='number'&&Number.isFinite(synced)?synced:null,
      syncedMonsterSessions:sessions
    }));
  }catch(e){}
}
// Menghapus metadata sinkronisasi akun yang tidak lagi aktif di perangkat.
function clearSyncMeta(uid){
  try{if(uid)localStorage.removeItem('btlb.syncMeta.'+uid)}catch(e){}
}
// Mendaftarkan adapter autentikasi dan cloud yang menyediakan login, pemuatan, sinkronisasi, serta logout.
function configureAccountProvider(provider){
  const methods=['connect','loadState','syncState','getPremiumQuote','startPremiumCheckout','connectCalendar','setCalendarSyncEnabled','disconnect'];
  if(!provider||methods.some(method=>typeof provider[method]!=='function')){
    throw new TypeError('AccountProvider harus menyediakan connect, loadState, syncState, dan disconnect.');
  }
  accountProvider=provider;
  accountProviderConfigured=true;
}
const accountClone=value=>JSON.parse(JSON.stringify(value));
// Merangkum status HTTP, kode, dan pesan sinkronisasi tanpa membocorkan token.
function summarizeAccountSyncError(error){
  const statusValue=Number(error?.status||error?.context?.status||0);
  const status=Number.isFinite(statusValue)&&statusValue>0?Math.round(statusValue):0;
  const code=typeof error?.code==='string'?error.code.trim():'';
  const raw=[error?.message,error?.details,error?.hint].filter(x=>typeof x==='string'&&x.trim()).join(' · ');
  const safeRaw=raw
    .replace(/Bearer\s+[^\s,;]+/gi,'Bearer [redacted]')
    .replace(/\beyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\b/g,'[redacted]')
    .replace(/\s+/g,' ').trim().slice(0,220);
  const networkError=status>=500||(!status&&(/failed to fetch|network|offline|connection|fetch failed|timeout|timed out/i.test(raw)||error?.name==='TypeError'||error?.name==='AbortError'));
  const authError=!networkError&&(error?.syncAuthExpired===true||status===401||status===403||
    code==='PGRST301'||['AUTH_SESSION_MISSING','INVALID_GRANT','REFRESH_TOKEN_NOT_FOUND'].includes(code.toUpperCase())||
    /AUTH_SESSION_MISSING|invalid_grant|refresh_token_not_found|jwt.*expired|token.*expired|session.*(?:missing|expired|invalid)|sesi login.*(?:kedaluwarsa|tidak ditemukan|invalid)/i.test(raw));
  const category=authError?tx('acc_sync_relogin'):networkError?tx('acc_sync_network'):'';
  const http=status?tx('acc_sync_http',status,typeof error?.statusText==='string'?error.statusText:''):'';
  const codeText=code?tx('acc_sync_code',code):'';
  return[category,http,codeText,safeRaw||tx('acc_sync_unknown')].filter(Boolean).join(' · ').slice(0,360)
}
// Menyimpan penyebab kegagalan sinkronisasi dan hanya memperbarui UI untuk alur foreground.
function rememberAccountSyncError(error,{renderStatus=true}={}){
  accountSyncError=summarizeAccountSyncError(error);
  if(renderStatus&&typeof render==='function')render({background:true});
  return accountSyncError
}
// Mendeteksi data pengguna lokal yang tidak boleh dibuang tanpa keputusan eksplisit.
function hasAccountData(state){
  if(!state||typeof state!=='object')return false;
  return Boolean((state.quests||[]).length||(state.events||[]).length||(state.notes||[]).length||(state.relik||[]).length||
    (state.chapters||[]).length||(state.menunggu||[]).length||(state.ledger||[]).length||
    (state.coinLog||[]).length||(state.buyLog||[]).length||Number(state.coins)||
    Object.keys(state.dayLog||{}).length||state.labos||(state.labosArchive||[]).length||
    JSON.stringify(state.profile)!==JSON.stringify(DEF().profile)||
    JSON.stringify(state.theme)!==JSON.stringify(DEF().theme)||
    JSON.stringify(state.prefs)!==JSON.stringify(DEF().prefs)||
    JSON.stringify(state.shop)!==JSON.stringify(DEF().shop)||state.lang!=='id');
}
// Menggabungkan entitas berdasarkan ID, memakai cloud untuk nilai bentrok dan mempertahankan entitas guest yang unik.
function mergeAccountEntities(cloudList,guestList,mergeItem=(cloud,guest)=>({...guest,...cloud})){
  const map=new Map();
  (Array.isArray(guestList)?guestList:[]).forEach(item=>{
    const key=item&&item.id?String(item.id):JSON.stringify(item);
    map.set(key,item);
  });
  (Array.isArray(cloudList)?cloudList:[]).forEach(item=>{
    const key=item&&item.id?String(item.id):JSON.stringify(item);
    map.set(key,map.has(key)?mergeItem(item,map.get(key)):item);
  });
  return[...map.values()]}
const TOMBSTONE_BUCKETS=['quests','events','notes','relik','chapters','shop'];
// Menggabungkan peta tombstone dari dua perangkat dengan memilih timestamp penghapusan terbaru.
function mergeDeletedItems(cloudMap,guestMap){
  const out={};
  for(const bucket of TOMBSTONE_BUCKETS){
    const c=cloudMap&&typeof cloudMap[bucket]==='object'?cloudMap[bucket]:null;
    const g=guestMap&&typeof guestMap[bucket]==='object'?guestMap[bucket]:null;
    const merged={};
    for(const src of [g,c]){
      if(!src)continue;
      for(const [k,v] of Object.entries(src)){
        const id=String(k||'').trim().slice(0,128);
        const ts=Math.round(Number(v)||0);
        if(!id||id==='__proto__'||id==='constructor'||id==='prototype'||!(ts>0))continue;
        if(!(merged[id]>ts))merged[id]=ts;
      }
    }
    const entries=Object.entries(merged).sort((a,b)=>b[1]-a[1]).slice(0,1000);
    if(entries.length)out[bucket]=Object.fromEntries(entries);
  }
  return out;
}
// Memilih versi entitas yang lebih baru berdasarkan updatedAt.
function mergeByUpdatedAt(remote,local){
  const rAt=Number(remote?.updatedAt)||0,lAt=Number(local?.updatedAt)||0;
  return lAt>rAt?{...remote,...local}:{...local,...remote};
}
// Menghitung timestamp efektif entitas untuk dibandingkan dengan tombstone.
function getEntityTime(bucket,item){
  if(bucket==='quests')return Math.max(Number(item?.updatedAt)||0,Number(item?.sessionUpdatedAt)||0,Number(item?.doneAt)||0);
  return Number(item?.updatedAt)||0;
}
// Membuang item yang telah dihapus berdasarkan tombstone kecuali ada edit lebih baru.
function applyTombstonesToList(list,bucket,tombMap){
  if(!Array.isArray(list)||!tombMap||typeof tombMap!=='object')return list;
  return list.filter(item=>{
    if(!item||item.id==null)return true;
    const key=String(item.id);
    const delAt=Number(tombMap[key])||0;
    if(!(delAt>0))return true;
    if(getEntityTime(bucket,item)>delAt){
      delete tombMap[key];
      return true;
    }
    return false;
  });
}
// Menghitung saldo hasil merge dari delta entri ledger unik saat dua state memiliki jangkar ID bersama — input: cloud, guest
function mergeCoinsByLedger(cloud,guest){
  const maxCoins=typeof MAXN==='number'?MAXN:999999999;
  const logCap=typeof LOG_MAX==='number'?LOG_MAX:2500;
  const cloudCoins=Math.max(0,Number(cloud?.coins)||0);
  const guestCoins=Math.max(0,Number(guest?.coins)||0);
  const validLedger=list=>Array.isArray(list)?list.filter(e=>e&&typeof e==='object'&&typeof e.id==='string'&&e.id.trim()!==''&&Number.isFinite(Number(e.koin))):[];
  const cloudLedger=validLedger(cloud?.ledger);
  const guestLedger=validLedger(guest?.ledger);
  const cloudIds=new Set(cloudLedger.map(e=>String(e.id)));
  const hasCommon=guestLedger.some(e=>cloudIds.has(String(e.id)));
  if(!hasCommon)return Math.min(maxCoins,Math.max(cloudCoins,guestCoins));
  const cloudFull=cloudLedger.length>=logCap;
  let oldestCloudT=null;
  if(cloudFull){
    for(const e of cloudLedger){
      const t=Number(e.t)||0;
      if(t>0&&(oldestCloudT===null||t<oldestCloudT))oldestCloudT=t;
    }
  }
  const seenGuestIds=new Set();
  let deltaGuest=0;
  for(const e of guestLedger){
    const id=String(e.id);
    if(cloudIds.has(id)||seenGuestIds.has(id))continue;
    seenGuestIds.add(id);
    if(!cloudFull||(oldestCloudT!==null&&(Number(e.t)||0)>oldestCloudT)){
      deltaGuest+=Math.round(Number(e.koin)||0);
    }
  }
  return Math.min(maxCoins,Math.max(0,Math.round(cloudCoins+deltaGuest)));
}
// Menggabungkan state tamu ke state cloud tanpa menjumlahkan saldo yang mungkin merupakan salinan akun yang sama.
function mergeAccountStates(cloudState,guestState,options={}){
  const cloud=fix(cloudState),guest=fix(guestState),result={...guest,...cloud};
  const baseSessions=options&&options.baseMonsterSessions&&typeof options.baseMonsterSessions==='object'?options.baseMonsterSessions:null;
  const collectConflicts=Array.isArray(options?.collectSessionConflicts)?options.collectSessionConflicts:null;
  result.deletedItems=mergeDeletedItems(cloud.deletedItems,guest.deletedItems);
  result.deletedGcalIds=[...new Set([...(Array.isArray(guest.deletedGcalIds)?guest.deletedGcalIds:[]),...(Array.isArray(cloud.deletedGcalIds)?cloud.deletedGcalIds:[])])].slice(-2000);
  const cloudDay=cloud.lastDaily||'',guestDay=guest.lastDaily||'';
  const diffDailyDay=Boolean((cloudDay||guestDay)&&cloudDay!==guestDay);
  const newerState=diffDailyDay?(cloudDay>guestDay?cloud:guest):cloud;
  const mergeList=(key,fn)=>{result[key]=mergeAccountEntities(cloud[key],guest[key],fn)};
  mergeList('quests',(remote,local)=>{
    if(diffDailyDay&&(remote.type==='daily'||local.type==='daily')){
      const newerSide=newerState===cloud?remote:local;
      const olderSide=newerState===cloud?local:remote;
      const itemKey=item=>item&&item.id?String(item.id):JSON.stringify(item);
      const items=new Map();
      (Array.isArray(newerSide.items)?newerSide.items:[]).forEach(item=>{
        if(item)items.set(itemKey(item),{...item,done:!!item.done,paid:!!item.paid,pri:!!item.pri,sb:!!item.sb,...(item.got!==undefined?{got:item.got}:{})});
      });
      (Array.isArray(olderSide.items)?olderSide.items:[]).forEach(item=>{
        if(!item||items.has(itemKey(item)))return;
        const base={...item};delete base.got;
        items.set(itemKey(item),{...base,done:false,paid:false,pri:false,sb:false});
      });
      const status=typeof newerSide.status==='string'?newerSide.status:'belum';
      return{...olderSide,...newerSide,items:[...items.values()],status,doneAt:Math.max(Number(remote.doneAt)||0,Number(local.doneAt)||0)};
    }
    const items=mergeAccountEntities(remote.items,local.items,(r,l)=>({...l,...r,done:!!(r.done||l.done),paid:!!(r.paid||l.paid)}));
    const status=remote.status==='selesai'||local.status==='selesai'?'selesai':remote.status==='berjalan'||local.status==='berjalan'?'berjalan':'belum';
    const mergedQuest={...local,...remote,items,status,doneAt:Math.max(Number(remote.doneAt)||0,Number(local.doneAt)||0)};
    const qTombAt=Number(result.deletedItems.quests?.[String(remote.id||local.id)])||0;
    const qIsDeleted=qTombAt>0&&Math.max(getEntityTime('quests',remote),getEntityTime('quests',local))<=qTombAt;
    if(!qIsDeleted&&remote.type==='monster'&&local.type==='monster'&&!remote.done&&!local.done&&remote.status!=='selesai'&&local.status!=='selesai'&&!remote.paid&&!local.paid){
      const rRev=Math.floor(Number(remote.sessionRev)||0);
      const lRev=Math.floor(Number(local.sessionRev)||0);
      let chosenSession;
      if(!monsterSessionsDiffer(remote,local)){
        chosenSession=lRev>rRev?pickMonsterSession(local):pickMonsterSession(remote);
      }else if(baseSessions){
        const qid=String(remote.id||local.id);
        const hasBase=Object.prototype.hasOwnProperty.call(baseSessions,qid);
        const baseRev=hasBase?Math.floor(Number(baseSessions[qid])||0):null;
        const pushConflict=()=>{
          if(collectConflicts){
            collectConflicts.push({
              questId:qid,
              title:local.title||remote.title||'',
              minutes:Number(local.menit||remote.menit)||0,
              local:pickMonsterSession(local),
              remote:pickMonsterSession(remote)
            });
          }
          return pickMonsterSession(local);
        };
        if(hasBase){
          const localChanged=lRev!==baseRev,remoteChanged=rRev!==baseRev;
          if(localChanged&&!remoteChanged)chosenSession=pickMonsterSession(local);
          else if(remoteChanged&&!localChanged)chosenSession=pickMonsterSession(remote);
          else if(localChanged&&remoteChanged)chosenSession=pushConflict();
          else if((local.statusSesi||'idle')==='idle'&&(remote.statusSesi||'idle')!=='idle')chosenSession=pickMonsterSession(remote);
          else if((remote.statusSesi||'idle')==='idle'&&(local.statusSesi||'idle')!=='idle')chosenSession=pickMonsterSession(local);
          else chosenSession=pushConflict();
        }else if((local.statusSesi||'idle')==='idle'&&(remote.statusSesi||'idle')!=='idle'){
          chosenSession=pickMonsterSession(remote);
        }else if((remote.statusSesi||'idle')==='idle'&&(local.statusSesi||'idle')!=='idle'){
          chosenSession=pickMonsterSession(local);
        }else{
          chosenSession=pushConflict();
        }
      }else if((local.statusSesi||'idle')==='idle'&&(remote.statusSesi||'idle')!=='idle'){
        chosenSession=pickMonsterSession(remote);
      }else if((remote.statusSesi||'idle')==='idle'&&(local.statusSesi||'idle')!=='idle'){
        chosenSession=pickMonsterSession(local);
      }else if(lRev!==rRev){
        chosenSession=lRev>rRev?pickMonsterSession(local):pickMonsterSession(remote);
      }else{
        chosenSession=pickMonsterSession(remote);
      }
      return{...mergedQuest,...chosenSession};
    }
    return mergedQuest;
  });
  ['notes','relik','chapters','events','shop'].forEach(key=>mergeList(key,mergeByUpdatedAt));
  ['menunggu','ledger','coinLog','buyLog','labosArchive'].forEach(key=>mergeList(key));
  ['ledger','coinLog','buyLog'].forEach(key=>{if(Array.isArray(result[key]))result[key].sort((a,b)=>(Number(b&&b.t)||0)-(Number(a&&a.t)||0))});
  TOMBSTONE_BUCKETS.forEach(bucket=>{result[bucket]=applyTombstonesToList(result[bucket],bucket,result.deletedItems[bucket])});
  const cloudRulesAt=Number(cloud.rules?.changedAt)||0,guestRulesAt=Number(guest.rules?.changedAt)||0;
  if(guestRulesAt>cloudRulesAt){
    result.rules={...(cloud.rules||{}),...(guest.rules||{})};
    result.economy={
      ...(result.economy||cloud.economy||{}),
      kursGM:guest.economy.kursGM,
      gmLockUntil:guest.economy.gmLockUntil,
      pendingGmConfig:guest.economy.pendingGmConfig
    };
  }
  result.coins=mergeCoinsByLedger(cloud,guest);
  result.dayLog={...(guest.dayLog||{}),...(cloud.dayLog||{})};
  Object.keys(guest.dayLog||{}).forEach(day=>{
    const a=cloud.dayLog&&cloud.dayLog[day],b=guest.dayLog[day];
    if(a&&b)result.dayLog[day]={t:Math.max(a.t,b.t),d:Math.min(Math.max(a.d,b.d),Math.max(a.t,b.t))};
  });
  const hasDailyHistory=Object.keys(result.dayLog).length>0;
  result.account={
    ...guest.account,...cloud.account,
    bestWeeklyWs:Math.max(guest.account.bestWeeklyWs||0,cloud.account.bestWeeklyWs||0),
    currentWeeklyWs:hasDailyHistory?0:Math.max(guest.account.currentWeeklyWs||0,cloud.account.currentWeeklyWs||0),
    weeklyWsEvaluatedThrough:hasDailyHistory?'':cloud.account.weeklyWsEvaluatedThrough||guest.account.weeklyWsEvaluatedThrough||''
  };
  result.yearlyStats={...(guest.yearlyStats||{}),...(cloud.yearlyStats||{})};
  Object.keys(guest.yearlyStats||{}).forEach(year=>{
    const remote=cloud.yearlyStats&&cloud.yearlyStats[year],local=guest.yearlyStats[year];
    if(!remote)return;
    const rewards=new Map();
    [...(local.favoriteRewards||[]),...(remote.favoriteRewards||[])].forEach(reward=>{
      const key=String(reward.name||'').trim().toLowerCase(),previous=rewards.get(key);
      if(!key)return;
      if(!previous)rewards.set(key,{name:reward.name,count:Number(reward.count)||0});
      else previous.count=Math.max(previous.count,Number(reward.count)||0);
    });
    const moodCounts={...(local.moodCounts||{})};
    Object.keys(remote.moodCounts||{}).forEach(key=>{
      moodCounts[key]=Math.max(Number(moodCounts[key])||0,Number(remote.moodCounts[key])||0);
    });
    result.yearlyStats[year]={
      ...local,...remote,
      activeDays:[...new Set([...(local.activeDays||[]),...(remote.activeDays||[])])],
      completedChapters:[...new Set([...(local.completedChapters||[]),...(remote.completedChapters||[])])],
      completedBosses:[...new Set([...(local.completedBosses||[]),...(remote.completedBosses||[])])],
      favoriteRewards:[...rewards.values()],
      moodCounts
    };
  });
  result.profile={...guest.profile,...cloud.profile};
  ['personality','characteristics','hobbies','learning','skills'].forEach(key=>{
    result.profile[key]=mergeAccountEntities(cloud.profile[key],guest.profile[key]);
  });
  result.profile.name=cloud.profile.name||guest.profile.name;
  result.profile.bio=cloud.profile.bio||guest.profile.bio;
  if(diffDailyDay){
    result.lastDaily=newerState.lastDaily;
    result.dailyYesterday=newerState.dailyYesterday;
  }
  const gRec=guest.recovery||{}, cRec=cloud.recovery||{};
  const gRecAt=Number(gRec.updatedAt)||0, cRecAt=Number(cRec.updatedAt)||0;
  const pickRec=gRecAt>cRecAt?gRec:(cRecAt>gRecAt?cRec:(newerState.recovery||cRec));
  const mergedRestDays={...(gRec.restDays||{}),...(cRec.restDays||{})};
  Object.keys(gRec.restDays||{}).forEach(day=>{
    const local=gRec.restDays[day], remote=cRec.restDays&&cRec.restDays[day];
    if(local&&remote){
      mergedRestDays[day]=(Number(local.updatedAt)||0)>(Number(remote.updatedAt)||0)?local:remote;
    }
  });
  result.recovery={
    allowImportantEvents:Boolean(pickRec.allowImportantEvents),
    updatedAt:Math.max(gRecAt,cRecAt),
    restDays:mergedRestDays
  };
  return fix(result)}
// Menyimpan snapshot akun aktif sebelum perpindahan dan menunggu seluruh antrean IndexedDB selesai.
async function flushAccountState(){
  if(typeof flushSave==='function')flushSave();
  if(typeof saveQ!=='undefined')await saveQ;
  if(typeof saveFailed!=='undefined'&&saveFailed)throw new Error('State aktif belum berhasil disimpan ke perangkat.');
  if(typeof storageReady!=='undefined'&&!storageReady)throw new Error('Penyimpanan lokal belum siap.')}
// Mengaktifkan akun setelah resolusi konflik — input: user dan opsi state cloud — efek: simpan state ber-owner
async function switchAccount(user,{cloudState=null,cloudUpdatedAt=null,strategy=null}={}){
  const uid=typeof user?.uid==='string'?user.uid.trim():'';
  if(!uid)throw new TypeError('Akun harus memiliki UID yang valid.');
  await flushAccountState();
  const previous=accountClone(S),cached=await BTLBDB.loadOwnerState(uid);
  const remote=cloudState&&typeof cloudState==='object'?fix(cloudState):null;
  const known=remote||cached;
  const localUpdatedAt=Number(previous.localUpdatedAt)||0;
  const cloudTimestamp=typeof cloudUpdatedAt==='number'?cloudUpdatedAt:Date.parse(cloudUpdatedAt||'');
  const sameAccount=previous.ownerUid===uid&&previous.account?.uid===uid;
  const meta=readSyncMeta(uid);
  const keepLocal=sameAccount&&localUpdatedAt>0&&
    (!Number.isFinite(cloudTimestamp)||localUpdatedAt>cloudTimestamp);
  const hasGuest=previous.ownerUid==null&&hasAccountData(previous);
  const knownHasData=known&&hasAccountData(known);
  if(!keepLocal&&knownHasData&&hasGuest&&!['merge','replace'].includes(strategy)){
    return{needsResolution:true,user:{...user,uid},guestState:previous,cloudState:known};
  }
  let next,mergedWithLocal=false;
  if(keepLocal){
    next=previous;
  }else if(known){
    let hasUnsyncedLocal=false;
    if(sameAccount){
      if(accountSyncDirty)hasUnsyncedLocal=true;
      else if(Number.isFinite(meta.syncedLocalAt))hasUnsyncedLocal=localUpdatedAt>meta.syncedLocalAt;
      else if(localUpdatedAt>0&&hasAccountData(previous)&&Number.isFinite(cloudTimestamp)&&localUpdatedAt!==cloudTimestamp)hasUnsyncedLocal=true;
    }
    if(hasUnsyncedLocal){
      next=mergeAccountStates(known,previous,{baseMonsterSessions:meta.syncedMonsterSessions||{}});
      mergedWithLocal=true;
    }else{
      next=strategy==='merge'||(hasGuest&&!knownHasData)?mergeAccountStates(known,previous):known;
      mergedWithLocal=strategy==='merge'||(hasGuest&&!knownHasData);
    }
  }else{
    next=hasGuest?previous:DEF();
  }
  next=fix({...next,ownerUid:uid,account:{
    ...DEFAULT_ACCOUNT,...(next.account||{}),uid,
    email:typeof user.email==='string'?user.email:null,
    displayName:typeof user.displayName==='string'?user.displayName:null,
    avatarUrl:cleanAvatarUrl(user.avatarUrl)||cleanAvatarUrl(next.account?.avatarUrl)||null
  }});
  const moveGuestData=hasGuest&&(strategy==='merge'||strategy!=='replace'&&!knownHasData);
  const photoIds=moveGuestData?[...allPhotoIds(previous)]:[];
  for(const id of photoIds){
    const photo=await BTLBDB.getPhoto(id,previous.ownerUid||null);
    if(photo instanceof Blob)await BTLBDB.putPhoto(id,photo,uid);
  }
  S=next;
  accountSyncError='';
  evaluateAccountWeeklyWs();
  if(typeof resetUI==='function')resetUI();
  if(typeof applyTheme==='function')applyTheme();
  if(keepLocal){
    writeSyncMeta(uid,{cloudUpdatedAt:typeof cloudUpdatedAt==='string'?cloudUpdatedAt:null,syncedLocalAt:meta.syncedLocalAt});
    save();
    accountSyncDirty=true;
  }else if(known&&!mergedWithLocal&&sameAccount){
    S.localUpdatedAt=Number.isFinite(cloudTimestamp)?cloudTimestamp:S.localUpdatedAt;
    save(false,{skipCloudSync:true,preserveTimestamp:true});
    writeSyncMeta(uid,{cloudUpdatedAt:typeof cloudUpdatedAt==='string'?cloudUpdatedAt:(Number.isFinite(cloudTimestamp)?new Date(cloudTimestamp).toISOString():null),syncedLocalAt:Number(S.localUpdatedAt)||0,syncedMonsterSessions:snapshotMonsterSessions(S)});
    accountSyncDirty=false;
  }else{
    save();
    if(mergedWithLocal){
      writeSyncMeta(uid,{cloudUpdatedAt:typeof cloudUpdatedAt==='string'?cloudUpdatedAt:null,syncedLocalAt:meta.syncedLocalAt});
      accountSyncDirty=true;
    }
  }
  if(typeof dailyReset==='function')dailyReset();
  await flushAccountState();
  if(typeof render==='function')render();
  return{needsResolution:false,state:S,keptLocal:keepLocal,mergedWithLocal}}
// Menggabungkan metadata profil Supabase ke snapshot state yang akan diproses akun.
function hydrateCloudAccount(loaded,user){
  const wrapped=loaded&&typeof loaded==='object'&&Object.prototype.hasOwnProperty.call(loaded,'state');
  const profile=wrapped&&loaded.profile&&typeof loaded.profile==='object'?loaded.profile:{};
  const quote=wrapped&&loaded.quote&&typeof loaded.quote==='object'?loaded.quote:null;
  const cloudState=wrapped?loaded.state:loaded;
  if(!cloudState||typeof cloudState!== 'object'){
    if(!profile.id)return null;
    return fix({...DEF(),account:{
      uid:user.uid,
      email:typeof user.email==='string'?user.email:null,
      displayName:typeof profile.display_name==='string'?profile.display_name.trim():typeof user.displayName==='string'?user.displayName:null,
      avatarUrl:cleanAvatarUrl(user.avatarUrl)||null,
      bestWeeklyWs:Number(profile.best_weekly_ws)||0,
      currentWeeklyWs:Number(profile.current_weekly_ws)||0,
      isPremium:profile.is_premium===true,
      premiumType:profile.is_premium===true?'lifetime':null,
      premiumPurchasedAt:typeof profile.premium_purchased_at==='string'?profile.premium_purchased_at:null,
      premiumPaidUsd:Number(profile.premium_paid_usd)||null,
      premiumQuote:quote,
      gcalConnected:profile.calendar_sync_enabled===true,
      gcalReconnectRequired:false,
      gcalEmail:null,
      calendarSyncEnabled:profile.calendar_sync_enabled===true
    }});
  }
  const account=cloudState.account&&typeof cloudState.account==='object'?cloudState.account:{};
  return fix({...cloudState,account:{
    ...account,
    uid:user.uid,
    email:typeof user.email==='string'?user.email:null,
    displayName:typeof profile.display_name==='string'&&profile.display_name.trim()
      ?profile.display_name.trim()
      :typeof user.displayName==='string'?user.displayName:null,
    avatarUrl:cleanAvatarUrl(user.avatarUrl)||cleanAvatarUrl(account.avatarUrl)||null,
    bestWeeklyWs:Math.max(Number(profile.best_weekly_ws)||0,Number(account.bestWeeklyWs)||0),
    currentWeeklyWs:Number(profile.current_weekly_ws)||Number(account.currentWeeklyWs)||0,
    isPremium:profile.is_premium===true,
    premiumType:profile.is_premium===true?'lifetime':account.premiumType,
    premiumPurchasedAt:typeof profile.premium_purchased_at==='string'?profile.premium_purchased_at:account.premiumPurchasedAt,
    premiumPaidUsd:Number(profile.premium_paid_usd)||account.premiumPaidUsd,
    premiumQuote:quote||account.premiumQuote,
    gcalConnected:profile.calendar_sync_enabled===true,
    gcalReconnectRequired:account.gcalReconnectRequired===true,
    gcalEmail:typeof account.gcalEmail==='string'&&account.gcalEmail.trim()?account.gcalEmail.trim():null,
    calendarSyncEnabled:profile.calendar_sync_enabled===true
  }});
}
// Memperbarui metadata Premium dan Calendar dari profil Supabase tanpa mengganti state aplikasi.
function applyPremiumProfile(loaded){
  if(!S.account)return null;
  const profile=loaded&&typeof loaded==='object'&&loaded.profile&&typeof loaded.profile==='object'?loaded.profile:loaded;
  const quote=loaded&&typeof loaded==='object'&&loaded.quote&&typeof loaded.quote==='object'?loaded.quote:S.account.premiumQuote;
  if(!profile||typeof profile!== 'object')return null;
  Object.assign(S.account,{
    isPremium:profile.is_premium===true,
    premiumType:profile.is_premium===true?'lifetime':null,
    premiumPurchasedAt:typeof profile.premium_purchased_at==='string'?profile.premium_purchased_at:null,
    premiumPaidUsd:Number(profile.premium_paid_usd)||null,
    premiumQuote:quote,
    bestWeeklyWs:Math.max(Number(profile.best_weekly_ws)||0,Number(S.account.bestWeeklyWs)||0),
    gcalConnected:profile.calendar_sync_enabled===true,
    gcalReconnectRequired:S.account.gcalReconnectRequired===true,
    gcalEmail:S.account.gcalEmail||null,
    calendarSyncEnabled:profile.calendar_sync_enabled===true
  });
  return S.account;
}
// Menyelesaikan sesi pengguna yang sudah terautentikasi tanpa memulai OAuth ulang.
async function completeAccountLogin(user){
  const uid=typeof user?.uid==='string'?user.uid.trim():'';
  if(!uid)throw new TypeError('Akun harus memiliki UID yang valid.');
  if(accountLoginTasks.has(uid))return accountLoginTasks.get(uid);
  const task=(async()=>{
    const loaded=await accountProvider.loadState(uid);
    const cloudState=hydrateCloudAccount(loaded,user);
    const result=await switchAccount(user,{cloudState,cloudUpdatedAt:loaded?.stateUpdatedAt||null});
    if(result.needsResolution)pendingAccountConflict=result;
    if(result.keptLocal||result.mergedWithLocal)await syncAccountNow({background:true});
    return result;
  })();
  accountLoginTasks.set(uid,task);
  try{
    return await task;
  }finally{
    accountLoginTasks.delete(uid);
  }
}
// Memulai login OAuth dan menyelesaikan sesi melalui kontrak provider akun.
async function loginGoogleAccount(){
  const user=await accountProvider.connect();
  return completeAccountLogin(user)}
// Mengambil quote resmi server dan memperbarui rincian Google Calendar Sync pada akun aktif.
async function getPremiumQuote(){
  if(!S.ownerUid||S.ownerUid!==S.account?.uid)throw new Error('Quote Premium memerlukan akun aktif.');
  const quote=await accountProvider.getPremiumQuote(S.ownerUid);
  S.account.premiumQuote=quote;
  save();render();
  return quote;
}
// Memulai alur checkout eksternal Google Calendar Sync melalui server/Edge Function.
async function startPremiumCheckout(){
  if(!S.ownerUid||S.ownerUid!==S.account?.uid)throw new Error('Pembelian Premium memerlukan akun aktif.');
  let checkoutUrl=S.account?.premiumQuote?.checkoutUrl||null;
  if(!checkoutUrl){
    const result=await accountProvider.startPremiumCheckout(S.ownerUid);
    checkoutUrl=typeof result==='string'?result:(result?.checkoutUrl||result?.checkout_url||result?.url||null);
  }
  if(typeof checkoutUrl==='string'&&/^https?:\/\/.+/i.test(checkoutUrl.trim())){
    const url=checkoutUrl.trim();
    const browserPlugin=typeof window!=='undefined'&&window.Capacitor?.Plugins?.Browser;
    if(browserPlugin&&typeof browserPlugin.open==='function'){
      await browserPlugin.open({url});
    }else if(typeof window!=='undefined'&&typeof window.open==='function'){
      window.open(url,'_blank','noopener');
    }
    return{opened:true,checkoutUrl:url};
  }
  return{opened:false,unavailable:true,checkoutUrl:null};
}
// Memuat ulang profil akun dari cloud dan langsung membuka fitur Premium jika sudah aktif.
async function checkPremiumStatus(){
  if(!S.ownerUid||S.ownerUid!==S.account?.uid)throw new Error('Pemeriksaan status Premium memerlukan akun aktif.');
  const loaded=await accountProvider.loadState(S.ownerUid);
  applyPremiumProfile(loaded);
  save();render();
  return{isPremium:S.account?.isPremium===true,account:S.account};
}
// Menyimpan status sinkronisasi Google Calendar dan memperbarui akun aktif.
async function setCalendarSyncEnabled(enabled){
  if(!S.ownerUid||S.ownerUid!==S.account?.uid)throw new Error('Google Calendar memerlukan akun aktif.');
  if(S.account.isPremium!==true)throw new Error('Google Calendar memerlukan akun Premium.');
  await accountProvider.setCalendarSyncEnabled(S.ownerUid,enabled===true);
  S.account.gcalConnected=enabled===true;
  S.account.calendarSyncEnabled=enabled===true;
  save();render();
}
// Memulai OAuth server-side Google Calendar melalui CalendarProvider atau provider akun.
async function connectCalendar(){
  if(S.account?.isPremium!==true)throw new Error('Google Calendar memerlukan akun Premium.');
  if(typeof CalendarProvider!=='undefined'&&typeof CalendarProvider.connect==='function'){
    return CalendarProvider.connect();
  }
  return accountProvider.connectCalendar(S.ownerUid);
}
// Memutus koneksi Google Calendar melalui CalendarProvider.
async function disconnectCalendar(){
  if(typeof CalendarProvider!=='undefined'&&typeof CalendarProvider.disconnect==='function'){
    return CalendarProvider.disconnect();
  }
  return setCalendarSyncEnabled(false);
}
// Mengambil status koneksi Google Calendar terkini dari Edge Function.
async function getCalendarStatus(){
  if(!S.ownerUid||S.ownerUid!==S.account?.uid)throw new Error('Google Calendar memerlukan akun aktif.');
  if(typeof CalendarProvider!=='undefined'&&typeof CalendarProvider.refreshStatus==='function'){
    return CalendarProvider.refreshStatus();
  }
  return null;
}
// Meneruskan panggilan Edge Function google-calendar ke provider Supabase aktif.
async function invokeCalendarFunction(payload){
  if(typeof accountProvider.invokeCalendarFunction!=='function'){
    throw new Error('Penyedia Google Calendar belum dikonfigurasi.');
  }
  return accountProvider.invokeCalendarFunction(payload);
}
// Menjadwalkan sinkronisasi akun aktif setelah perubahan lokal berhenti selama 800 ms.
function scheduleAccountSync(){
  if(accountSyncPreparing)return;
  if(!S.ownerUid||!S.account?.uid||S.ownerUid!==S.account.uid||!accountProviderConfigured)return;
  accountSyncDirty=true;
  if(accountSyncTask){accountSyncRequested=true;return}
  clearTimeout(accountSyncTimer);
  accountSyncTimer=setTimeout(()=>{
    accountSyncTimer=0;
    syncAccountNow({background:true}).catch(error=>console.warn('BTLB automatic account sync failed',error));
  },800)}
// Menyinkronkan snapshot akun aktif, menarik Calendar lebih dulu, lalu mengirim perubahan lokal.
function syncAccountNow({background=false,_conflictRetried=false}={}){
  if(!S.ownerUid||!S.account?.uid||S.ownerUid!==S.account.uid){
    const error=new Error('Sinkronisasi memerlukan akun pemilik state yang cocok.');
    rememberAccountSyncError(error,{renderStatus:!background});
    throw error
  }
  if(!accountProviderConfigured){
    const error=new Error('Penyedia sinkronisasi cloud belum dikonfigurasi.');
    rememberAccountSyncError(error,{renderStatus:!background});
    throw error
  }
  if(pendingSessionConflicts&&pendingSessionConflicts.uid===S.ownerUid&&pendingSessionConflicts.items.length>0){
    if(!background&&typeof maybeShowSessionConflict==='function')maybeShowSessionConflict();
    return{saved:false,sessionConflict:true};
  }
  clearTimeout(accountSyncTimer);accountSyncTimer=0;
  if(accountSyncTask)return accountSyncTask;
  accountSyncPreparing=true;
  accountSyncTask=(async()=>{
    let uploadedLocalAt=0;
    try{
      await flushAccountState();
      if(evaluateAccountWeeklyWs()){
        save(false,{skipCloudSync:true});
        await flushAccountState();
      }
      accountSyncPreparing=false;

      uploadedLocalAt=Number(S.localUpdatedAt)||0;
      const uploadedSessions=snapshotMonsterSessions(S);
      const meta=readSyncMeta(S.ownerUid);
      const result=await accountProvider.syncState(S.ownerUid,accountClone(S),accountClone(S.profile),{expectedCloudUpdatedAt:meta.cloudUpdatedAt||null});
      accountSyncError='';
      S.account.lastSyncAt=Date.now();
      writeSyncMeta(S.ownerUid,{cloudUpdatedAt:result?.updatedAt||meta.cloudUpdatedAt||null,syncedLocalAt:uploadedLocalAt,syncedMonsterSessions:uploadedSessions});
      lastCloudCheckAt=Date.now();
      if((Number(S.localUpdatedAt)||0)===uploadedLocalAt)accountSyncDirty=false;
      await queueWrite(()=>BTLBDB.persistState(accountClone(S))).catch(error=>{
        reportStorageFailure(error);
        throw error;
      });
      if(typeof render==='function')render({background:true});
      // Untuk sinkronisasi manual, picu kalender secara non-blocking setelah unggah state selesai.
      if(!background&&typeof isCalendarPremium==='function'&&isCalendarPremium()&&S.account?.gcalConnected&&S.account?.calendarSyncEnabled&&typeof CalendarProvider!=='undefined'&&typeof CalendarProvider.syncCalendarIfReady==='function'){
        Promise.resolve().then(()=>CalendarProvider.syncCalendarIfReady()).catch(calErr=>{
          console.warn('BTLB Google Calendar sync after manual account sync skipped',calErr?.status||calErr?.message||'');
        });
      }
      return result;
    }catch(error){
      if(error?.code==='SYNC_CONFLICT'&&!_conflictRetried&&S.ownerUid&&S.ownerUid===S.account?.uid){
        const activeUid=S.ownerUid,activeEmail=S.account?.email||null,activeDisplayName=S.account?.displayName||null,activeAvatarUrl=cleanAvatarUrl(S.account?.avatarUrl)||null;
        let shouldRetry=false;
        try{
          const loaded=await accountProvider.loadState(activeUid);
          const cloudState=hydrateCloudAccount(loaded,{uid:activeUid,email:activeEmail,displayName:activeDisplayName,avatarUrl:activeAvatarUrl});
          if(cloudState){
            const metaAtConflict=readSyncMeta(activeUid);
            const hasLocalChanges=uploadedLocalAt>(metaAtConflict.syncedLocalAt||0)||accountSyncDirty;
            if(hasLocalChanges){
              const sessionConflicts=[];
              S=mergeAccountStates(cloudState,accountClone(S),{baseMonsterSessions:metaAtConflict.syncedMonsterSessions||{},collectSessionConflicts:sessionConflicts});
              S=fix({...S,ownerUid:activeUid,account:{...DEFAULT_ACCOUNT,...(S.account||{}),uid:activeUid,email:activeEmail,displayName:activeDisplayName,avatarUrl:activeAvatarUrl}});
              if(sessionConflicts.length>0){
                writeSyncMeta(activeUid,{cloudUpdatedAt:metaAtConflict.cloudUpdatedAt||null,syncedLocalAt:metaAtConflict.syncedLocalAt,syncedMonsterSessions:metaAtConflict.syncedMonsterSessions||{}});
                save(false,{skipCloudSync:true});
                await flushAccountState();
                pendingSessionConflicts={uid:activeUid,items:sessionConflicts,cloudUpdatedAt:loaded?.stateUpdatedAt||error.remoteUpdatedAt||null};
                shouldRetry=false;
                accountSyncError='';
                if(typeof maybeShowSessionConflict==='function')maybeShowSessionConflict();
                return{saved:false,sessionConflict:true};
              }
              writeSyncMeta(activeUid,{cloudUpdatedAt:loaded?.stateUpdatedAt||error.remoteUpdatedAt||null,syncedLocalAt:metaAtConflict.syncedLocalAt});
              save(false,{skipCloudSync:true});
              await flushAccountState();
              shouldRetry=true;
            }else{
              S=fix({...cloudState,ownerUid:activeUid,account:{...DEFAULT_ACCOUNT,...(cloudState.account||{}),uid:activeUid,email:activeEmail,displayName:activeDisplayName,avatarUrl:activeAvatarUrl}});
              const cloudTs=Date.parse(loaded?.stateUpdatedAt||error.remoteUpdatedAt||'');
              if(Number.isFinite(cloudTs))S.localUpdatedAt=cloudTs;
              writeSyncMeta(activeUid,{cloudUpdatedAt:loaded?.stateUpdatedAt||error.remoteUpdatedAt||null,syncedLocalAt:Number(S.localUpdatedAt)||0,syncedMonsterSessions:snapshotMonsterSessions(S)});
              if(typeof dailyReset==='function')dailyReset();
              save(false,{skipCloudSync:true,preserveTimestamp:true});
              await flushAccountState();
              accountSyncDirty=false;
              accountSyncError='';
              if(typeof render==='function')render({background:true});
              return{saved:false,adoptedCloud:true};
            }
          }
        }catch(reconcileError){
          console.warn('BTLB conflict reconciliation failed; keeping local state',reconcileError?.message||'');
        }
        if(shouldRetry){accountSyncTask=null;accountSyncPreparing=false;return await syncAccountNow({background,_conflictRetried:true});}
      }
      rememberAccountSyncError(error,{renderStatus:!background});
      throw error;
    }finally{
      accountSyncPreparing=false;
      accountSyncTask=null;
      if(accountSyncRequested){
        accountSyncRequested=false;
        scheduleAccountSync();
      }
    }
  })();
  return accountSyncTask}
// Mengirim simpanan yang tertunda saat halaman disembunyikan atau ditutup.
function flushPendingAccountSync(){
  if(!accountProviderConfigured||!S.ownerUid||S.ownerUid!==S.account?.uid)return Promise.resolve(null);
  if(typeof flushSave==='function')flushSave();
  if(!accountSyncDirty&&!accountSyncTimer&&!accountSyncTask)return Promise.resolve(null);
  return syncAccountNow({background:true})}
// Menyimpan state terakhir, mencoba sinkronisasi, lalu melepas akun tanpa membuang progres lokal.
async function logoutAccount(){
  if(!S.ownerUid||S.ownerUid!==S.account?.uid)throw new Error('Tidak ada akun pemilik state yang cocok untuk keluar.');
  clearTimeout(accountSyncTimer);accountSyncTimer=0;accountSyncRequested=false;
  await flushAccountState();
  evaluateAccountWeeklyWs();
  save();
  await flushAccountState();
  if(accountProviderConfigured){
    try{
      await syncAccountNow({background:true});
    }catch(error){
      console.warn('BTLB pre-logout cloud sync failed; continuing logout',error);
    }
    clearTimeout(accountSyncTimer);accountSyncTimer=0;accountSyncRequested=false;
    try{
      await accountProvider.disconnect();
    }catch(error){
      const sessionMissing=error?.code==='AUTH_SESSION_MISSING'||Number(error?.status)===401||
        /auth session missing|session.*(missing|not found)/i.test(error?.message||'');
      if(!sessionMissing)console.warn('BTLB cloud sign-out failed; continuing local logout',error);
    }
  }
  const logoutUid=S.ownerUid;
  S=fix({...S,ownerUid:null,account:DEF().account});
  accountSyncDirty=false;
  clearSyncMeta(logoutUid);
  accountSyncError='';
  pendingAccountConflict=null;
  pendingSessionConflicts=null;
  if(typeof resetUI==='function')resetUI();
  if(typeof applyTheme==='function')applyTheme();
  save();
  await flushAccountState();
  if(typeof render==='function')render();
  return S}
// Mengevaluasi minggu yang sudah berakhir dan menyimpan streak serta rekor pada profil akun aktif.
function evaluateAccountWeeklyWs(now=new Date()){
  if(!S||!S.account)return false;
  const result=WeeklyWS.evaluate(S.dayLog,S.account,now,S.recovery);
  const changed=result.changed||result.currentWeeklyWs!==S.account.currentWeeklyWs||
    result.bestWeeklyWs!==S.account.bestWeeklyWs||
    result.weeklyWsEvaluatedThrough!==S.account.weeklyWsEvaluatedThrough;
  if(changed){
    const prevBest=Number(S.account.bestWeeklyWs)||0;
    Object.assign(S.account,{
      currentWeeklyWs:result.currentWeeklyWs,
      bestWeeklyWs:result.bestWeeklyWs,
      weeklyWsEvaluatedThrough:result.weeklyWsEvaluatedThrough
    });
    if(result.bestWeeklyWs>prevBest)S.account.premiumQuote=null;
  }
  return changed}
// Memeriksa pembaruan cloud ringan lewat updated_at dan hanya mengunduh jika lokal benar-benar bersih.
async function checkForCloudUpdate({force=false,cooldownMs=CLOUD_CHECK_COOLDOWN_MS}={}){
  if(!accountProviderConfigured||typeof accountProvider.getRemoteUpdatedAt!=='function')return{skipped:'unconfigured'};
  if(!S.ownerUid||!S.account?.uid||S.ownerUid!==S.account.uid)return{skipped:'no-account'};
  if(pendingSessionConflicts&&pendingSessionConflicts.items.length>0)return{skipped:'session-conflict'};
  if(accountSyncTask||accountSyncPreparing||accountSyncDirty||accountSyncTimer)return{skipped:'sync-busy'};
  if(accountCheckTask)return accountCheckTask;
  const now=Date.now();
  if(!force&&lastCloudCheckAt>0&&now-lastCloudCheckAt<cooldownMs)return{skipped:'cooldown'};
  lastCloudCheckAt=now;
  const activeUid=S.ownerUid,activeEmail=S.account?.email||null,activeDisplayName=S.account?.displayName||null,activeAvatarUrl=cleanAvatarUrl(S.account?.avatarUrl)||null;
  const isCleanLocal=()=>{
    const metaNow=readSyncMeta(activeUid);
    return S.ownerUid===activeUid&&S.account?.uid===activeUid&&
      !accountSyncTask&&!accountSyncPreparing&&!accountSyncDirty&&!accountSyncTimer&&
      Number.isFinite(metaNow.syncedLocalAt)&&(Number(S.localUpdatedAt)||0)<=metaNow.syncedLocalAt;
  };
  accountCheckTask=(async()=>{
    try{
      const remoteUpdatedAt=await accountProvider.getRemoteUpdatedAt(activeUid);
      const remoteMs=Date.parse(remoteUpdatedAt||'');
      const meta=readSyncMeta(activeUid);
      const knownCloudMs=Date.parse(meta.cloudUpdatedAt||'');
      if(!Number.isFinite(remoteMs)||(Number.isFinite(knownCloudMs)&&remoteMs<=knownCloudMs))return{updated:false};
      if(!isCleanLocal())return{skipped:'local-dirty'};
      const loaded=await accountProvider.loadState(activeUid);
      const cloudState=hydrateCloudAccount(loaded,{uid:activeUid,email:activeEmail,displayName:activeDisplayName,avatarUrl:activeAvatarUrl});
      if(!isCleanLocal())return{skipped:'local-changed'};
      if(!cloudState)return{updated:false};
      S=fix({...cloudState,ownerUid:activeUid,account:{...DEFAULT_ACCOUNT,...(cloudState.account||{}),uid:activeUid,email:activeEmail,displayName:activeDisplayName,avatarUrl:activeAvatarUrl}});
      const cloudTs=Date.parse(loaded?.stateUpdatedAt||remoteUpdatedAt||'');
      if(Number.isFinite(cloudTs))S.localUpdatedAt=cloudTs;
      writeSyncMeta(activeUid,{cloudUpdatedAt:loaded?.stateUpdatedAt||remoteUpdatedAt||null,syncedLocalAt:Number(S.localUpdatedAt)||0,syncedMonsterSessions:snapshotMonsterSessions(S)});
      save(false,{skipCloudSync:true,preserveTimestamp:true});
      await flushAccountState();
      if(typeof dailyReset==='function')dailyReset();
      accountSyncDirty=false;
      accountSyncError='';
      lastCloudCheckAt=Date.now();
      if(typeof render==='function')render({background:true});
      return{updated:true};
    }catch(error){
      console.warn('BTLB cloud update check failed',error?.message||'');
      return{updated:false};
    }finally{
      accountCheckTask=null;
    }
  })();
  return accountCheckTask;
}
// Menyelesaikan satu konflik sesi fokus Monster dengan pilihan lokal atau cloud lalu melanjutkan sinkronisasi.
async function resolveSessionConflict(questId,choice){
  if(!pendingSessionConflicts||pendingSessionConflicts.uid!==S.ownerUid)return;
  const idx=pendingSessionConflicts.items.findIndex(x=>String(x.questId)===String(questId));
  if(idx<0)return;
  const item=pendingSessionConflicts.items[idx];
  const chosen=choice==='remote'?item.remote:item.local;
  const q=(Array.isArray(S.quests)?S.quests:[]).find(x=>x&&String(x.id)===String(questId));
  if(q){
    Object.assign(q,chosen);
    q.sessionRev=Math.max(Number(item.local.sessionRev)||0,Number(item.remote.sessionRev)||0)+1;
    q.sessionUpdatedAt=Date.now();
  }
  pendingSessionConflicts.items.splice(idx,1);
  save(false,{skipCloudSync:true});
  await flushAccountState();
  if(pendingSessionConflicts.items.length>0){
    if(typeof maybeShowSessionConflict==='function')maybeShowSessionConflict();
  }else{
    const activeUid=S.ownerUid;
    const prevMeta=readSyncMeta(activeUid);
    const resolvedCloudAt=pendingSessionConflicts.cloudUpdatedAt||prevMeta.cloudUpdatedAt||null;
    writeSyncMeta(activeUid,{cloudUpdatedAt:resolvedCloudAt,syncedLocalAt:prevMeta.syncedLocalAt,syncedMonsterSessions:prevMeta.syncedMonsterSessions});
    pendingSessionConflicts=null;
    accountSyncDirty=true;
    syncAccountNow({background:true}).catch(e=>console.warn('BTLB post-conflict sync failed',e?.message||''));
  }
  if(typeof render==='function')render();
}
const AccountManager={configureProvider:configureAccountProvider,loginGoogle:loginGoogleAccount,switchAccount,
  completeLogin:completeAccountLogin,getPremiumQuote,startPremiumCheckout,checkPremiumStatus,
  connectCalendar,disconnectCalendar,getCalendarStatus,invokeCalendarFunction,setCalendarSyncEnabled,
  syncNow:syncAccountNow,scheduleSync:scheduleAccountSync,flushPendingSync:flushPendingAccountSync,
  checkForCloudUpdate,
  getPendingSessionConflict:()=>(pendingSessionConflicts&&pendingSessionConflicts.uid===S.ownerUid&&pendingSessionConflicts.items.length>0)?pendingSessionConflicts.items[0]:null,
  resolveSessionConflict,
  getSyncError:()=>accountSyncError,
  logout:logoutAccount,evaluateWeeklyWs:evaluateAccountWeeklyWs,
  getActiveAccount:()=>S?.ownerUid&&S.account?.uid===S.ownerUid?S.account:null,
  hasData:hasAccountData,mergeStates:mergeAccountStates};
// Mengembalikan true hanya jika akun aktif saat ini berstatus Premium.
function isCalendarPremium(){
  return typeof AccountManager!=='undefined'&&AccountManager.getActiveAccount()?.isPremium===true;
}
