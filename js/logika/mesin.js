// @tugas: Logika quest, ekonomi, status, dan reset harian aplikasi
const Q=id=>S.quests.find(q=>q.id===id);
let tt, fokusMonsterId=null;function toast(m){const t=$('#toast');if(!t)return;t.textContent=m;t.classList.add('on');clearTimeout(tt);tt=setTimeout(()=>t.classList.remove('on'),1800)}
// Mengembalikan array quest anak langsung dari quest id yang diberikan
function anakDari(id){
  const qId=typeof id==='object'&&id!==null?id.id:id;
  if(!qId||!Array.isArray(S?.quests))return [];
  return S.quests.filter(q=>q.parentId===qId);
}
// Mengembalikan array quest leluhur dari q ke atas secara berurutan dan aman dari siklus
function leluhur(q){
  const start=typeof q==='string'?Q(q):q;
  if(!start||!start.id||!Array.isArray(S?.quests))return [];
  const res=[];
  const visited=new Set([start.id]);
  let curr=start.parentId?Q(start.parentId):null;
  while(curr&&curr.id&&!visited.has(curr.id)){
    visited.add(curr.id);
    res.push(curr);
    curr=curr.parentId?Q(curr.parentId):null;
  }
  return res;
}
// Memeriksa validitas kombinasi tipe induk dan tipe anak sesuai aturan INDUK_BOLEH
function bolehBerisi(tipeInduk, tipeAnak){
  const allowed=typeof INDUK_BOLEH!=='undefined'&&INDUK_BOLEH?INDUK_BOLEH[tipeAnak]:null;
  return Array.isArray(allowed)&&allowed.includes(tipeInduk);
}
// Memeriksa apakah menetapkan indukBaru sebagai induk dari q akan membentuk siklus
function membuatSiklus(q, indukBaru){
  if(!q||!indukBaru)return false;
  const qId=typeof q==='object'?q.id:q;
  const indukId=typeof indukBaru==='object'?indukBaru.id:indukBaru;
  if(!qId||!indukId)return false;
  if(qId===indukId)return true;
  const targetInduk=typeof indukBaru==='object'?indukBaru:Q(indukId);
  if(!targetInduk)return false;
  return leluhur(targetInduk).some(a=>a.id===qId);
}
// Mengembalikan chapter berstatus 'aktif' sebagai LABOS aktif, atau null jika belum ada
function chapterAktif(state=S){
  const list=state?.chapters;
  if(!Array.isArray(list))return null;
  return list.find(ch=>ch&&ch.status==='aktif')||null;
}
// Mengembalikan info tautan emosional quest (menelusuri leluhur hingga ke akar jika quest berada dalam induk)
function tautanInfo(q){
  if(!q)return null;
  const t=[...leluhur(q)].reverse().concat(q).find(x=>x?.tautan?.id)?.tautan;
  if(!t||!t.id)return null;
  if(t.jenis==='labos'){
    const ch=(S.chapters||[]).find(c=>c&&c.id===t.id);
    if(!ch)return null;
    return{jenis:'labos',icon:'✦',label:ch.title};
  }
  if(t.jenis==='relik'){
    const r=(S.relik||[]).find(x=>x&&x.id===t.id);
    if(!r)return null;
    return{jenis:'relik',icon:'◈',label:r.nama};
  }
  return null;
}
// Menutup chapter aktif saat LABOS tercapai atau diganti dan merekam ID Bos, Mini Bos mandiri, serta Relik aktif
function tutupChapter(statusBaru,data){
  const ch=chapterAktif();
  if(!ch)return null;
  if(data){
    if(typeof data.title==='string'&&data.title.trim())ch.title=data.title.trim().slice(0,120);
    if(typeof data.why==='string')ch.why=data.why.trim().slice(0,600);
    if(typeof data.futureScene==='string')ch.futureScene=data.futureScene.trim().slice(0,600);
    if(Array.isArray(data.photoIds)){
      if(data.photoIds.length)ch.photoIds=data.photoIds;
      else delete ch.photoIds;
    }
  }
  const st=statusBaru==='completed'?'completed':'archived';
  const now=Date.now();
  ch.status=st;
  if(st==='completed'){ch.completedAt=now;ch.archivedAt=0}
  else{ch.archivedAt=now;ch.completedAt=0}
  ch.bosIds=S.quests.filter(q=>q.type==='bos'&&q.tautan?.jenis==='labos'&&q.tautan.id===ch.id).map(q=>q.id);
  ch.miniBosIds=S.quests.filter(q=>q.type==='mini'&&!q.parentId&&q.tautan?.jenis==='labos'&&q.tautan.id===ch.id).map(q=>q.id);
  ch.relikIds=(S.relik||[]).map(r=>r.id);
  return ch;
}

/* ===== 7. LOGIKA INTI: koin, status, reset harian, kunci GM ===== */
// Menambah atau mengurangi saldo koin, mencatat coinLog, dan menyelaraskan closingBalance hari ini
function addCoins(n,why){S.coins=Math.min(MAXN,Math.max(0,S.coins+n));S.coinLog.unshift({t:Date.now(),n,why});S.coinLog.length=Math.min(S.coinLog.length,LOG_MAX);if(S?.economy?.dailyBalanceHistory)tEntry().closingBalance=S.coins}
// Mencatat transaksi koin ke buku besar S.ledger dengan batas maksimal LOG_MAX entri
function catatLedger(jenis,koin,refId,ket){if(!Array.isArray(S.ledger))S.ledger=[];S.ledger.unshift({id:uid(),t:Date.now(),date:today(),jenis:String(jenis||'lainnya').slice(0,40),koin:Math.round(Number(koin)||0),saldoSesudah:S.coins,refId:refId?String(refId):'',ket:String(ket||'').slice(0,260)});S.ledger.length=Math.min(S.ledger.length,LOG_MAX)}
// Menghitung progres [selesai, total] dari item daily atau secara rekursif dari seluruh monster turunan
function prog(q, kids) {
  if (!q) return [0, 0];
  if (q.type === 'daily') {
    const L = Array.isArray(q.items) ? q.items : [];
    return [L.filter(i => i.done).length, L.length];
  }
  const isMonsterDone = m => (typeof m.done === 'boolean' ? m.done : m.status === 'selesai');
  if (q.type === 'monster') {
    return [isMonsterDone(q) ? 1 : 0, 1];
  }
  let selesai = 0;
  let total = 0;
  const visited = new Set([q.id]);
  const telusuri = daftarAnak => {
    for (const anak of daftarAnak) {
      if (!anak || visited.has(anak.id)) continue;
      visited.add(anak.id);
      if (anak.type === 'monster') {
        total += 1;
        if (isMonsterDone(anak)) selesai += 1;
      } else if (anak.type === 'bos' || anak.type === 'mini' || anak.type === 'elite') {
        telusuri(anakDari(anak.id));
      }
    }
  };
  telusuri(Array.isArray(kids) ? kids : anakDari(q.id));
  return [selesai, total];
}
// Menyelaraskan status, tanggal mulaiKerja, dan penguncian quest berdasarkan progresnya
function sync(q) {
  if (!q) return;
  const [n, t] = prog(q);
  if (q.type === 'daily') {
    if (t > 0) {
      q.status = n === t ? 'selesai' : n > 0 ? 'berjalan' : 'belum';
    } else {
      q.status = 'belum';
      delete q.doneAt;
    }
    return;
  }
  if (q.type === 'elite') {
    if (n > 0) {
      if (!q.mulaiKerja) q.mulaiKerja = today();
      q.isLocked = true;
    }
    if (t > 0 && n === t) {
      q.status = 'selesai';
    } else {
      q.status = 'belum';
      delete q.doneAt;
      delete q.selesai;
    }
  } else if (q.type === 'mini' || q.type === 'bos') {
    if (n > 0) {
      if (!q.mulaiKerja) q.mulaiKerja = today();
      q.isLocked = true;
    }
    if (t > 0) {
      q.status = n === t ? 'selesai' : n > 0 ? 'berjalan' : 'belum';
      if (q.status !== 'selesai') {
        delete q.doneAt;
        delete q.selesai;
      }
    } else {
      q.status = 'belum';
      delete q.doneAt;
      delete q.selesai;
    }
  } else if (q.type === 'monster') {
    const selesai = typeof q.done === 'boolean' ? q.done : q.status === 'selesai';
    q.status = selesai ? 'selesai' : 'belum';
    if (selesai || q.paid || (q.statusSesi && q.statusSesi !== 'idle') || Boolean(q.doneAt)) q.isLocked = true;
    if (!selesai) {
      delete q.doneAt;
      delete q.selesai;
    }
  }
}
// Menghitung bonus penyelesaian Mini Bos menggunakan Economy.bonusMini atau Economy.bonusMiniLama
function hitungBonusMini(q){
  if(!q||q.type!=='mini')return 0;
  let totalDasar=0;
  const wadahList=[anakDari(q.id).filter(k=>k.type==='monster')];
  anakDari(q.id).filter(k=>k.type==='elite').forEach(el=>{
    wadahList.push(anakDari(el.id).filter(k=>k.type==='monster'));
  });
  for(const wadah of wadahList){
    if(!wadah.length)continue;
    const payload=wadah.map(k=>{const mnt=k.menit!==undefined?k.menit:(k.minutes||15);const dif=k.kesulitan!==undefined?k.kesulitan:(k.difficulty||'easy');return{...k,minutes:mnt,menit:mnt,difficulty:dif,kesulitan:dif}});
    const hasil=Economy.tentukanPengali(payload);
    totalDasar+=hasil.reduce((a,k)=>a+(Number.isFinite(k.legacyKoin)&&k.legacyKoin>0?Math.round(k.legacyKoin):(Number(k.koin)||0)),0);
  }
  if(totalDasar<=0)return 0;
  return q.aturanLama===true?Economy.bonusMiniLama(totalDasar):Economy.bonusMini(totalDasar);
}
// Menghitung nominal dividen Bos selalu dengan Economy.dividenBos dari total koin Monster turunan dan bonus Mini Bos cair
function hitungDividenBos(p){
  if(!p||p.type!=='bos')return 0;
  let koinDasar=0, bonusMiniCair=0;
  const wadahMap=new Map(), visited=new Set([p.id]);
  const telusuri=daftar=>{
    for(const anak of daftar){
      if(!anak||visited.has(anak.id))continue;
      visited.add(anak.id);
      if(anak.type==='monster'){
        const pid=anak.parentId||p.id;
        if(!wadahMap.has(pid))wadahMap.set(pid,[]);
        wadahMap.get(pid).push(anak);
      }else{
        if(anak.type==='mini'&&(anak.bonusState==='paid'||anak.bonusStatus==='cair')){
          bonusMiniCair+=Number(anak.bonusAmount||anak.bonus)||0;
        }
        telusuri(anakDari(anak.id));
      }
    }
  };
  telusuri(anakDari(p.id));
  for(const wadah of wadahMap.values()){
    const payload=wadah.map(m=>{const mnt=m.menit!==undefined?m.menit:(m.minutes||15);const dif=m.kesulitan!==undefined?m.kesulitan:(m.difficulty||'easy');return{...m,minutes:mnt,menit:mnt,difficulty:dif,kesulitan:dif}});
    const hasil=Economy.tentukanPengali(payload);
    koinDasar+=hasil.reduce((a,k)=>a+(Number.isFinite(k.legacyKoin)&&k.legacyKoin>0?Math.round(k.legacyKoin):(Number(k.koin)||0)),0);
  }
  return Economy.dividenBos(koinDasar,bonusMiniCair);
}
// Menghitung jumlah hari kerja kalender UTC secara inklusif antara tanggal mulai dan selesai
function hitungHariKerja(mulai,selesai){
  if(!mulai)return 0;
  const m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(mulai), s=/^(\d{4})-(\d{2})-(\d{2})$/.exec(selesai||today());
  if(!m||!s)return 1;
  const u1=Date.UTC(+m[1],+m[2]-1,+m[3]), u2=Date.UTC(+s[1],+s[2]-1,+s[3]);
  return Math.max(1,Math.round((u2-u1)/864e5)+1);
}
// Mengecek kelayakan bonus Mini Bos atau dividen Bos melalui Economy.cekBonus
function cekBonusWadah(q){
  if(!q||(q.type!=='mini'&&q.type!=='bos'))return{status:'tidakBerlaku',alasan:'',detail:{}};
  let menitTerbayar=0;
  const visited=new Set([q.id]);
  const telusuri=daftar=>{
    for(const anak of daftar){
      if(!anak||visited.has(anak.id))continue;
      visited.add(anak.id);
      if(anak.type==='monster'){
        if(anak.paid||anak.done||anak.status==='selesai')menitTerbayar+=Number(anak.menit!==undefined?anak.menit:anak.minutes)||0;
      }else telusuri(anakDari(anak.id));
    }
  };
  telusuri(anakDari(q.id));
  const hariKerja=hitungHariKerja(q.mulaiKerja||today(),q.selesai||today());
  const prasyaratTuntas=q.type==='bos'?!anakDari(q.id).some(k=>k.type==='mini'&&(k.bonusState==='pending'||k.bonusStatus==='menunggu')):true;
  const punyaRefleksi=Boolean(q.reflection&&q.reflection.trim());
  return Economy.cekBonus(q.type==='bos'?'bos':'mini',{menitTerbayar,hariKerja,prasyaratTuntas,punyaRefleksi});
}
// Menerjemahkan hasil Economy.cekBonus menjadi pesan alasan terlokalisasi
function formatAlasanBonus(cek){
  if(!cek||cek.status==='cair')return '';
  const d=cek.detail||{};
  if(cek.status==='tidakBerlaku')return tx('bns_min_dur',d.menitTerbayar||0,d.minMenit||0);
  if((d.hariKerja||0)<(d.minHari||0))return tx('bns_wait_days',d.hariKerja||0,d.minHari||0);
  if(d.prasyaratTuntas===false)return tx('bns_wait_prereq');
  if(d.punyaRefleksi===false)return tx('bns_wait_refl');
  return cek.alasan||'';
}
// Memperbarui status satu quest dan memicu penyelesaian atau pembatalan status selesai
function upd(x) {
  if (!x) return;
  const was = x.status;
  sync(x);
  if (was !== 'selesai' && x.status === 'selesai') {
    done(x);
  } else if (was === 'selesai' && x.status !== 'selesai') {
    delete x.doneAt;
    delete x.selesai;
    if (x.bonusState === 'pending') {
      delete x.bonusState;
      delete x.bonus;
      x.bonusStatus = 'none';
      x.bonusAmount = 0;
    }
  }
}
function syncTodayLog(){ // rekaman hari berjalan diperbarui langsung (centang, uncheck, tambah, hapus item Daily)
  const L=S.quests.filter(q=>q.type==='daily').flatMap(q=>q.items), k=today();
  if(L.length)S.dayLog[k]={t:L.length,d:L.filter(i=>i.done).length};else delete S.dayLog[k]}
// Memperbarui quest x beserta seluruh leluhurnya hingga akar dan menyinkronkan log harian
function syncAll(x) {
  if (!x) return;
  upd(x);
  for (const induk of leluhur(x)) {
    upd(induk);
  }
  syncTodayLog();
}
/* ===== 7b. EKONOMI: nilai item, bonus, streak, Koin Menunggu, harga Shop, inflasi RL ===== */
const ECO=()=>S.economy;
// Memeriksa apakah quest atau salah satu leluhurnya terkunci, termasuk monster yang sudah dimulai atau selesai
function isLocked(qOrId){
  const q=typeof qOrId==='string'?Q(qOrId):qOrId;
  if(!q)return false;
  if(q.isLocked)return true;
  if(q.type==='monster'&&((q.statusSesi&&q.statusSesi!=='idle')||Boolean(q.doneAt)||q.done===true||q.paid===true))return true;
  return leluhur(q).some(p=>p.isLocked);
}
// Alias singkat untuk memeriksa status kunci quest atau leluhurnya
const isLk=q=>isLocked(q);
// Mengambil atau membuat entri riwayat saldo dan menit harian untuk tanggal hari ini
function tEntry(){const H=ECO().dailyBalanceHistory,k=today();let h=H.find(x=>x.date===k);if(!h){h={date:k,closingBalance:S.coins,earnedCoins:0,completedMinutes:0};H.push(h);if(H.length>90)H.shift()}return h}
// Satu-satunya pintu masuk koin langsung ke saldo aktif, coinLog, dailyBalanceHistory, dan ledger
function earn(n,why,mins,jenis,refId){if(!(n>0))return;addCoins(n,why);tEntry().earnedCoins+=n;catatLedger(jenis||'lainnya',n,refId||'',why)}
// Memperbarui maxSeen dan mencairkan cicilan Koin Menunggu yang jatuh tempo lewat Economy.cairkanKoinMenunggu
function prosesKoinMenunggu(){
  const E=ECO(), tgl=today();
  if(!E.maxSeen||tgl>E.maxSeen)E.maxSeen=tgl;
  if(!Array.isArray(S.menunggu)||!S.menunggu.length)return 0;
  const hasil=Economy.cairkanKoinMenunggu(S.menunggu,E.maxSeen);
  if(hasil.itemCair.length>0){
    S.menunggu=hasil.sisaAntrean;
    if(hasil.koinCair>0){
      earn(hasil.koinCair,tx('cl_esc'),0,'menunggu_cair','');
      toast(tx('esc_done_amt',hasil.koinCair));
    }
    return hasil.koinCair;
  }
  return 0;
}
const dItems=()=>S.quests.filter(q=>q.type==='daily').flatMap(q=>q.items);
// Mengembalikan set ID item Daily yang mendapat jatah prioritas hari ini
function prio(){const L=dItems(),maxP=Economy.RULES.daily.maxPriority,ids=new Set(L.filter(i=>i.pri).slice(0,maxP).map(i=>i.id));for(const i of L.filter(i=>i.star)){if(ids.size>=maxP)break;ids.add(i.id)}for(const i of L){if(ids.size>=maxP)break;ids.add(i.id)}return ids}
// Menghitung rasio bonus streak saat ini menggunakan Economy.rasioStreak dan Economy.hariBeruntun
function sNow(){
  const s=ECO().streak, t=today();
  if(!s||!s.last)return 0;
  const nHari=s.last===t?Math.max(0,(Number(s.n)||1)-1):Math.max(0,Economy.hariBeruntun(s,t).n-1);
  return Economy.rasioStreak(nHari);
}
// Memeriksa apakah hari ini sudah ada minimal 1 Monster tuntas
const act15=()=>ECO().actDay===today();
// Mencairkan bonus streak untuk Daily prioritas jika hari ini ada minimal 1 Monster tuntas
function settleStreak(late){
  if(!act15())return;
  const s=ECO().streak, t=today();
  const hariSebelumnya=s&&s.last===t?Math.max(0,(Number(s.n)||1)-1):0;
  let tot=0;
  dItems().forEach(i=>{
    if(i.done&&i.pri&&!i.sb){
      i.sb=true;
      const b=Economy.hitungBonusStreak(i.coins,hariSebelumnya,true);
      if(b>0){earn(b,tx('st_bonus')+i.text,0,'streak',i.id);tot+=b}
    }
  });
  if(tot>0){
    const m='+'+tot+' '+tx('coin_u')+' ('+tx('st_bonus').replace(/:\s*$/,'')+')';
    if(late)setTimeout(()=>toast(m),900);else toast(m);
  }
}
// Membayar item Daily Quest dengan batas prioritas dan batas harian non-prioritas dari Economy.RULES.daily
function payDaily(it){
  prosesKoinMenunggu();
  const RD=Economy.RULES.daily;
  const full=prio().has(it.id)&&dItems().filter(i=>i.pri).length<RD.maxPriority;
  const nonPriPaidToday=dItems().filter(i=>i.paid&&!i.pri).reduce((a,i)=>a+(Number(i.got)||0),0);
  const v=full?it.coins:(nonPriPaidToday<RD.maxNonPriorityDaily?RD.nonPriorityCoin:0);
  if(full){
    it.pri=true;
    ECO().streak=Economy.hariBeruntun(ECO().streak,today());
  }
  it.got=v;
  if(v>0){
    earn(v,tx('cl_chk')+it.text,0,'daily',it.id);
    toast('+'+v+' '+tx('coin_u'));
  }else{
    toast(tx('dly_cap_reached'));
  }
  if(full)settleStreak(1);
}
// Membayar quest Monster tuntas sekali dengan plafon 600 menit, penjadwalan Koin Menunggu, ledger, dan streak
function payMonster(q){
  if(!q||q.type!=='monster'||q.done!==true||q.paid)return;
  prosesKoinMenunggu();
  const wadah=q.parentId
    ?S.quests.filter(k=>k.type==='monster'&&k.parentId===q.parentId)
    :S.quests.filter(k=>k.type==='monster'&&!k.parentId);
  const payload=wadah.map(m=>{const mnt=m.menit!==undefined?m.menit:(m.minutes||15);const dif=m.kesulitan!==undefined?m.kesulitan:(m.difficulty||'easy');return{...m,minutes:mnt,menit:mnt,difficulty:dif,kesulitan:dif}});
  const hasil=Economy.tentukanPengali(payload);
  const idx=wadah.findIndex(m=>m.id===q.id);
  const info=idx>=0?hasil[idx]:null;
  const dalamKuota=info?info.dalamKuota!==false:true;
  const mnt=Number(q.menit!==undefined?q.menit:q.minutes)||15;
  const rawDif=q.kesulitan!==undefined?q.kesulitan:q.difficulty;
  const dif=['easy','medium','hard'].includes(rawDif)?rawDif:'easy';
  const koin=Economy.koinMonster(mnt,dif,dalamKuota);
  q.paid=true;
  q.paidDay=today();
  const h=tEntry();
  const plafon=Economy.hitungPlafonHarian(h.completedMinutes,mnt,koin);
  h.completedMinutes=plafon.totalMenitBaru;
  if(plafon.koinLangsung>0)earn(plafon.koinLangsung,tx('cl_chk')+q.title,mnt,'monster',q.id);
  if(plafon.koinMenunggu>0){
    const jadwal=Economy.jadwalkanKoinMenunggu(plafon.koinMenunggu,today());
    if(!Array.isArray(S.menunggu))S.menunggu=[];
    S.menunggu.push(...jadwal);
  }
  if(plafon.koinLangsung>0&&plafon.koinMenunggu>0){
    toast('+'+plafon.koinLangsung+' '+tx('coin_u')+' · '+tx('esc_toast',plafon.koinMenunggu));
  }else if(plafon.koinLangsung>0){
    toast('+'+plafon.koinLangsung+' '+tx('coin_u'));
  }else if(plafon.koinMenunggu>0){
    toast(tx('esc_toast',plafon.koinMenunggu));
  }
  ECO().actDay=today();
  settleStreak(1);
}
// Memulai sesi fokus Monster, mengunci menit dan kesulitan jika belum terkunci, serta mengatur timer berjalan
function mulaiMonster(id,menit,kesulitan){
  const q=typeof id==='object'&&id!==null?id:Q(id);
  if(!q||q.type!=='monster'||q.done===true||q.status==='selesai'||q.paid)return null;
  const R=defaultRules();
  if(!isLocked(q)){
    const rawMin=Number(menit!==undefined?menit:(q.menit!==undefined?q.menit:q.minutes));
    const validMin=R.monsterMinutes.includes(rawMin)?rawMin:(q.legacy&&R.monsterLegacyMinutes.includes(rawMin)?rawMin:(R.monsterMinutes.includes(Number(q.menit))?Number(q.menit):R.monsterDefaultMinutes));
    const rawDif=kesulitan!==undefined?kesulitan:(q.kesulitan!==undefined?q.kesulitan:q.difficulty);
    const validDif=R.monsterDifficulties.includes(rawDif)?rawDif:(R.monsterDifficulties.includes(q.kesulitan)?q.kesulitan:'easy');
    q.menit=validMin;
    q.kesulitan=validDif;
  }
  const durasi=Number(q.menit!==undefined?q.menit:q.minutes)||R.monsterDefaultMinutes;
  q.isLocked=true;
  if(!q.mulaiKerja)q.mulaiKerja=today();
  q.sisaDetik=Math.max(0,Math.round(durasi*60));
  q.waktuSelesai=Date.now()+durasi*60000;
  q.statusSesi='running';
  return q;
}
// Menjeda sesi fokus Monster yang sedang berjalan dengan menyimpan sisaDetik dan mereset waktuSelesai
function jedaMonster(id){
  const q=typeof id==='object'&&id!==null?id:Q(id);
  if(!q||q.type!=='monster')return null;
  if(q.statusSesi==='running'){
    const sisaMs=Number(q.waktuSelesai)>0?Math.max(0,Number(q.waktuSelesai)-Date.now()):(Number(q.sisaDetik)||0)*1000;
    q.sisaDetik=Math.max(0,Math.ceil(sisaMs/1000));
    q.waktuSelesai=0;
    q.statusSesi='paused';
  }
  return q;
}
// Melanjutkan sesi fokus Monster yang dijeda dari sisaDetik tersimpan dengan menghitung waktuSelesai baru
function lanjutkanMonster(id){
  const q=typeof id==='object'&&id!==null?id:Q(id);
  if(!q||q.type!=='monster'||q.done===true||q.status==='selesai')return null;
  if(q.statusSesi==='paused'){
    const sisa=Math.max(0,Number(q.sisaDetik)||0);
    q.sisaDetik=sisa;
    q.waktuSelesai=Date.now()+sisa*1000;
    q.statusSesi='running';
  }
  return q;
}
// Menjeda sesi jika berjalan lalu menutup layar fokus aktif tanpa menandai Monster selesai atau mencairkan koin
function lanjutNantiMonster(id){
  const q=typeof id==='object'&&id!==null?id:Q(id);
  if(!q||q.type!=='monster')return null;
  if(q.statusSesi==='running')jedaMonster(q.id);
  fokusMonsterId=null;
  if(typeof tutupLayarFokus==='function')tutupLayarFokus();
  return q;
}
// Menyelesaikan sesi fokus Monster, membayar koin sekali, memperbarui progres induk hingga akar, dan memanggil Pet.markProud()
function selesaikanMonster(id){
  const q=typeof id==='object'&&id!==null?id:Q(id);
  if(!q||q.type!=='monster')return null;
  q.sisaDetik=0;
  q.waktuSelesai=0;
  q.statusSesi='idle';
  q.done=true;
  q.isLocked=true;
  if(!q.mulaiKerja)q.mulaiKerja=today();
  payMonster(q);
  syncAll(q);
  if(!q.doneAt)q.doneAt=Date.now();
  if(!q.selesai)q.selesai=today();
  if(typeof Pet!=='undefined'&&Pet&&typeof Pet.markProud==='function')Pet.markProud();
  fokusMonsterId=null;
  if(typeof tutupLayarFokus==='function')tutupLayarFokus();
  return q;
}
// Mengevaluasi dan mencairkan dividen Bos lewat Economy.cekBonus dan Economy.dividenBos
function payBosDiv(p){
  if(!p||p.type!=='bos'||p.status!=='selesai'||p.divPaid||p.bonusSnapshotPaid)return;
  const v=hitungDividenBos(p);
  if(!(v>0))return;
  const cek=cekBonusWadah(p);
  p.bonus=v;p.bonusAmount=v;
  if(cek.status==='tidakBerlaku'){
    p.bonusStatus='tidakBerlaku';p.bonusAmount=0;p.bonus=0;delete p.bonusState;
    return;
  }
  if(cek.status==='menunggu'){
    p.bonusState='pending';p.bonusStatus='menunggu';
    return;
  }
  p.divPaid=true;p.bonusState='paid';p.bonusStatus='cair';p.bonusSnapshotPaid=true;
  earn(v,tx('cl_div')+p.title,0,'dividen_bos',p.id);
  setTimeout(()=>toast(tx('r_div',v)),900);
}
// Mengevaluasi dan mencairkan bonus Mini Bos jika seluruh syarat Economy.cekBonus terpenuhi
function payBonus(x){
  if(!x)return;
  if(x.type==='bos'){payBosDiv(x);return}
  if(x.bonusState!=='pending'||x.bonusSnapshotPaid)return;
  const cek=cekBonusWadah(x);
  if(cek.status==='tidakBerlaku'){
    x.bonusStatus='tidakBerlaku';x.bonusAmount=0;x.bonus=0;delete x.bonusState;
    return;
  }
  if(cek.status==='menunggu'){
    x.bonusStatus='menunggu';
    toast(tx('bns_wait_msg',formatAlasanBonus(cek)));
    return;
  }
  x.bonusState='paid';x.bonusStatus='cair';x.bonusSnapshotPaid=true;
  earn(x.bonus,tx('cl_bonus')+x.title,0,'bonus_mini',x.id);
  toast(tx('r_paid',x.bonus));
  if(x.parentId)payBosDiv(Q(x.parentId));
}
// Mengevaluasi ulang seluruh bonus Mini Bos dan dividen Bos yang masih berstatus menunggu
function evaluasiBonusMenunggu(){
  let berubah=false;
  for(const q of S.quests){
    if((q.type==='mini'||q.type==='bos')&&q.status==='selesai'&&(q.bonusState==='pending'||q.bonusStatus==='menunggu')&&!q.bonusSnapshotPaid){
      const was=q.bonusStatus;
      if(q.type==='mini')payBonus(q);
      else payBosDiv(q);
      if(q.bonusStatus!==was)berubah=true;
    }
  }
  return berubah;
}
// Menghitung harga dasar item Shop tanpa inflasi menggunakan Economy.hargaItemShop
const basePrice=x=>Economy.hargaItemShop(x.minutes,ECO().kursGM,0).hargaDasar;
// Menghitung harga akhir item Shop termasuk inflasi aktif menggunakan Economy.hargaItemShop
const price=x=>Economy.hargaItemShop(x.minutes,ECO().kursGM,ECO().currentInflationPct).hargaAkhir;
// Menghitung batas kuota pembelian mingguan item Shop dari Economy.kuotaMingguanShop
const wkLimit=x=>Economy.kuotaMingguanShop(x.minutes);
const monK=k=>{const[y,m,d]=k.split('-').map(Number);return dayShift(k,-((new Date(y,m-1,d).getDay()+6)%7))}; // Senin pekan ini
const monTs=k=>{const[y,m,d]=k.split('-').map(Number);return new Date(y,m-1,d).getTime()};
// Menghitung sisa kuota pembelian mingguan item Shop melalui Economy.cekKuotaShop
const wkLeft=x=>Economy.cekKuotaShop(x.minutes,S.buyLog.filter(b=>b.sid===x.id&&b.t>=monTs(monK(today()))).length).sisaKuota;
// Mengembalikan harga akhir Hadiah Tersemat saat ini untuk pengecualian perhitungan RL
function nilaiHadiahTersemat(){const E=ECO();if(!E.pinId)return 0;const it=S.shop.find(x=>x.id===E.pinId);return it?price(it):0}
// Menghitung Rasio Likuiditas (RL) melalui Economy.hitungRL dengan mengecualikan saldo Hadiah Tersemat
function calcRL(){
  const E=ECO(), H=[...E.dailyBalanceHistory].sort((a,b)=>a.date<b.date?-1:1), t=today(), f4=dayShift(t,-28);
  const w=clampN((Date.now()-E.firstUsedAt)/6048e5,1,4);
  const activeDays=H.filter(h=>h.date>=f4&&h.date<=t&&(h.earnedCoins>0||h.completedMinutes>0)).length;
  const denom=Math.min(w*7,Math.max(4,activeDays));
  const totalBelanja=S.buyLog.filter(b=>b.t>=monTs(f4)).reduce((a,b)=>a+(Number(b.price)||0),0);
  const rataPengeluaran=totalBelanja/denom;
  const rl=Economy.hitungRL(S.coins,nilaiHadiahTersemat(),rataPengeluaran);
  return Number.isFinite(rl)?rl:0;
}
// Menghitung hari sejak aplikasi mulai digunakan
function hariSejakMulaiApp(){return Math.max(0,Math.floor((Date.now()-(ECO().firstUsedAt||Date.now()))/864e5))}
// Menurunkan persentase inflasi seketika apabila target inflasi RL turun akibat saldo berkurang
function turunkanInflasiJikaSaldoTurun(){
  const E=ECO(), rl=calcRL(), hari=hariSejakMulaiApp();
  E.lastRL=Math.round(rl*10)/10;
  const target=Economy.targetInflasiRL(rl,hari);
  if(target<E.currentInflationPct){E.currentInflationPct=target;return true}
  return false;
}
// Mengevaluasi inflasi RL setiap 2 hari aktif melalui Economy.evaluasiInflasi dan mencatat Saran Kurs
function evalMonday(){
  const E=ECO(), tgl=today();
  if(!E.maxSeen||tgl>E.maxSeen){E.maxSeen=tgl;E.hariAktif=(E.hariAktif||0)+1}
  else if(!(E.hariAktif>0)){E.hariAktif=1}
  const interval=Economy.RULES.inflation.evalActiveDays;
  const perluEval=(E.hariAktif-(E.siklusEval||0))>=interval||E.rlv!==RLV;
  if(!perluEval)return false;
  const rl=calcRL(), hari=hariSejakMulaiApp();
  E.lastRL=Math.round(rl*10)/10;
  const hasil=Economy.evaluasiInflasi(E.currentInflationPct,rl,hari);
  E.currentInflationPct=hasil.inflasiBaru;
  E.siklusEval=E.hariAktif;
  E.lastMondayEval=monK(tgl);
  E.rlv=RLV;
  if(rl>=Economy.RULES.inflation.kursAdviceRlThreshold){E.saranBeruntun=(E.saranBeruntun||0)+1}
  else{E.saranBeruntun=0}
  save();
  return true;
}
// Menangani perubahan pilihan pada kartu Daily atau pengaturan kurs GM
function selChange(el,d){const q=Q(d.q),it=q&&q.items.find(i=>i.id===d.i),R=defaultRules();
  if(d.sel==='gkurs'){if(draft&&!locked())draft.kurs=el.value;return}
  if(!it)return;
  if(d.sel==='icoin'&&q.type==='daily')it.coins=clampN(Math.round(+el.value)||R.dailyDefaultCoins,R.dailyMinCoins,R.dailyMaxCoins);
  else if(q.type!=='daily'&&!isLk(q)){if(d.sel==='imin'&&MINS.includes(+el.value))it.minutes=+el.value;if(d.sel==='idif'&&R.monsterDifficulties.includes(el.value))it.difficulty=el.value}
  else toast(tx('q_lock'));
  save();render()}
const starB=(q,it)=>`<button type="button" class="b s st${it.star?' on':''}" data-a="star" data-q="${q.id}" data-i="${it.id}" aria-pressed="${!!it.star}" aria-label="${esc(tx(it.star?'star_on':'star_off'))}">${it.star?'★':'☆'}</button>`;
const dv=(it,pr)=>it.paid?(it.got!==undefined?it.got:(it.pri?it.coins:1)):(pr.has(it.id)?it.coins:Economy.RULES.daily.nonPriorityCoin);
const dRow=(q,it,pr)=>`<div class="drw"><label class="ck"><input type="checkbox" data-a="chk" data-q="${q.id}" data-i="${it.id}" ${it.done?'checked':''}><span class="${it.done?'dn':''}">${esc(it.text)}</span><small class="tg">+${dv(it,pr)}</small></label>${starB(q,it)}</div>`;
// Merender catatan status bonus streak di kartu Daily Quest
function stNote(){const r=sNow();return r>0&&dItems().some(i=>i.done&&i.pri&&!i.sb)&&!act15()?`<p class="note">${tx('st_wait')}</p>`:r>0?`<p class="note">${tx('st_now',Math.round(r*100))}</p>`:''}
// Merender kartu netral jadwal pencairan Koin Menunggu di Beranda dan Quest tanpa tombol/warna peringatan
function escBar(){
  if(!Array.isArray(S.menunggu)||!S.menunggu.length)return '';
  const total=S.menunggu.reduce((a,x)=>a+(Number(x.koin)||0),0);
  if(total<=0)return '';
  const minDate=S.menunggu.reduce((m,x)=>!m||x.tanggalCair<m?x.tanggalCair:m,'');
  const koinBerikutnya=S.menunggu.filter(x=>x.tanggalCair===minDate).reduce((a,x)=>a+(Number(x.koin)||0),0);
  const besok=dayShift(today(),1);
  const teks=minDate===besok
    ?(koinBerikutnya===total?tx('esc_next_tomorrow_only',koinBerikutnya):tx('esc_next_tomorrow',koinBerikutnya,total))
    :tx('esc_next_date',minDate,koinBerikutnya,total);
  return `<div class="c c-waiting" role="status"><p class="note" style="margin:0">${teks}</p></div>`;
}
// Menandai quest non-Daily selesai dengan tanggal selesai serta antrean bonus dan refleksi
function done(x) {
  if (!x || x.type === 'daily') return;
  x.doneAt = Date.now();
  x.selesai = today();
  Pet.markProud();
  if (x.type === 'mini' && !x.bonusSnapshotPaid && !x.bonusState) {
    const b = hitungBonusMini(x);
    if (b > 0) {
      const cek = cekBonusWadah(x);
      x.bonus = b;
      x.bonusAmount = b;
      if (cek.status === 'tidakBerlaku') {
        x.bonusStatus = 'tidakBerlaku';
        x.bonusAmount = 0;
        x.bonus = 0;
      } else {
        x.bonusState = 'pending';
        x.bonusStatus = 'menunggu';
        if (cek.status === 'cair') payBonus(x);
      }
    }
  }
  if (x.type === 'bos') payBosDiv(x);
  if (x.type !== 'monster' && (x.type === 'bos' || x.bonusState === 'pending' || !Q(x.parentId))) {
    if (!ask.includes(x.id)) ask.push(x.id);
  }
}
  const dayShift=(k,n)=>{const[y,m,d]=k.split('-').map(Number),t=new Date(y,m-1,d+n);return t.getFullYear()+'-'+pad(t.getMonth()+1)+'-'+pad(t.getDate())}, prevDay=k=>dayShift(k,-1);
// Menjalankan pencairan Koin Menunggu, evaluasi inflasi, evaluasi bonus menunggu, dan reset Daily saat ganti hari
function dailyReset(){
  const cair=prosesKoinMenunggu();
  const ev=evalMonday();
  const bns=evaluasiBonusMenunggu();
  if(!S.lastDaily){S.lastDaily=today();save();return ev||cair>0||bns}
  if(today()<=S.lastDaily){if(cair>0||bns)save();return ev||cair>0||bns}
  const dq=S.quests.filter(q=>q.type==='daily'), L=dq.flatMap(q=>q.items); // rekam hasil hari yang baru berakhir
  if(L.length)S.dayLog[S.lastDaily]={t:L.length,d:L.filter(i=>i.done).length}; // hanya hari terakhir yang dibuka dicatat; hari vakum tetap "tanpa data" agar konsistensi bulanan tidak anjlok
  dq.forEach(q=>{q.items.forEach(i=>{i.done=false;i.paid=false;i.pri=false;i.sb=false;delete i.got});q.status='belum'});
  S.lastDaily=today();save();return true} // rekaman hari ini baru dibuat saat Daily disentuh (syncTodayLog), bukan di sini
const lockedUntil=()=>ECO().gmLockUntil, locked=()=>Date.now()<lockedUntil(); // kunci kebijakan GM 14 hari
// Menghapus quest, melepas anak langsung menjadi mandiri tanpa mengubah status bayarnya, dan memperbarui seluruh leluhur hingga akar
function delQuest(id) {
  const q = typeof id === 'object' && id !== null ? id : Q(id);
  if (!q) return;
  const daftarLeluhur = leluhur(q);
  if (q.photoIds) dropPhotos(q.photoIds);
  for (const anak of anakDari(q.id)) {
    anak.parentId = null;
  }
  S.quests = S.quests.filter(x => x.id !== q.id);
  for (const induk of daftarLeluhur) {
    upd(induk);
    if (induk.type === 'bos') payBosDiv(induk);
  }
  if (q.type === 'daily') syncTodayLog();
}
function commit(){save();render();askNext()}
function resetUI(){
  resetPhotoUrls();clearTimeout(qSearchTimer);clearTimeout(nSearchTimer);qSearchTimer=0;nSearchTimer=0;
  open.clear();if(typeof navStack!=='undefined')navStack.length=0;fokusMonsterId=null;doneOpen=null;ask=[];curQ=null;qSearch='';nSearch='';nTagF='all';shTab='etalase';bioOpen=false;pcq='';cbDay=0;questLim=PAGE;doneLim=PAGE;nLim=PAGE;lbd=null;aturS.clear();fsClear()} // bersihkan state tampilan setelah data diganti
function leave(){qSearch='';nSearch='';questLim=PAGE;doneLim=PAGE;nLim=PAGE} // kata kunci cari direset saat pindah ke Beranda atau menu lain
// Memvalidasi dan menyimpan pengaturan GM langsung dengan kunci 14 hari tanpa pendingGmConfig
function gmSave(){
  const R=defaultRules();
  const bad=v=>{const n=Number(v);return String(v??'').trim()===''||!Number.isInteger(n)||n<1||n>R.maxShopMinutes};
  if(draft.shop.some(x=>!x.name.trim())){toast(tx('gm_noname'));return}
  if(draft.shop.some(x=>bad(x.minutes))){toast(tx('gm_minerr'));return}
  const kursGM=clampN(Math.round(+draft.kurs)||R.defaultKurs,R.minKurs,R.maxKurs), shop=draft.shop.map(x=>({id:x.id,name:x.name.trim(),minutes:+x.minutes})), E=ECO(), base={kursGM:E.kursGM,shop:S.shop};
  if(JSON.stringify([kursGM,shop])===JSON.stringify([base.kursGM,base.shop.map(x=>({id:x.id,name:x.name,minutes:x.minutes}))])){toast(tx('gm_nochg'));return}
  askConfirm(tx('gm_conf',R.gmLockDays),()=>{const G=ECO();G.kursGM=kursGM;S.shop=shop.map(x=>({...x}));G.gmLockUntil=Date.now()+R.gmLockDays*864e5;S.rules.changedAt=Date.now();draft=null;toast(tx('gm_saved'));commit()})}

/* ===== 8. TAMPILAN: tiap menu satu fungsi (menu bawah: Quest, Shop, Perjalanan, Profil, Pengaturan) ===== */
