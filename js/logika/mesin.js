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
// Memeriksa validitas kombinasi tipe induk dan tipe anak (ketat secara default, izinkanLama=true untuk data legacy)
function bolehBerisi(tipeInduk, tipeAnak, izinkanLama=false){
  const tabel=izinkanLama
    ?(typeof INDUK_BOLEH!=='undefined'?INDUK_BOLEH:null)
    :(typeof INDUK_BOLEH_KETAT!=='undefined'?INDUK_BOLEH_KETAT:(typeof INDUK_BOLEH!=='undefined'?INDUK_BOLEH:null));
  const allowed=tabel?tabel[tipeAnak]:null;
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
// Mencari ID quest induk paling atas dari kandidat Monster aktif atau selesai hari ini sesuai prioritas.
function cariIndukMonsterHariIni(){
  if(!Array.isArray(S?.quests))return '';
  const kandidat=S.quests.filter(q=>q&&q.type==='monster'&&(
    q.statusSesi==='running'||
    q.statusSesi==='paused'||
    ((q.status==='selesai'||q.done===true)&&isTodayTs(q.doneAt))
  ));
  if(!kandidat.length)return '';
  const prio=q=>q.statusSesi==='running'?0:q.statusSesi==='paused'?1:2;
  kandidat.sort((a,b)=>{
    const pa=prio(a), pb=prio(b);
    if(pa!==pb)return pa-pb;
    return (b.doneAt||0)-(a.doneAt||0);
  });
  const target=kandidat[0];
  const anc=leluhur(target);
  return anc.length?anc[anc.length-1].id:target.id;
}
// Menutup chapter aktif saat LABOS tercapai atau diganti dan merekam ID Bos, Mini Bos mandiri, serta Relik aktif
function tutupChapter(statusBaru,data){
  const ch=chapterAktif();
  if(!ch)return null;
  if(data){
    if(typeof data.title==='string'&&data.title.trim())ch.title=data.title.trim().slice(0,120);
    if(typeof data.why==='string')ch.why=data.why.trim().slice(0,600);
    if(typeof data.futureScene==='string')ch.futureScene=data.futureScene.trim().slice(0,600);
    if(typeof data.reflection==='string'&&data.reflection.trim())ch.reflection=data.reflection.trim().slice(0,2000);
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
  const bosQuests=S.quests.filter(q=>q.type==='bos'&&(q.status==='selesai'||q.done===true)&&q.tautan?.jenis==='labos'&&q.tautan.id===ch.id);
  const miniQuests=S.quests.filter(q=>q.type==='mini'&&!q.parentId&&(q.status==='selesai'||q.done===true)&&q.tautan?.jenis==='labos'&&q.tautan.id===ch.id);
  const reliks=S.relik||[];
  ch.bosIds=bosQuests.map(q=>q.id);
  ch.miniBosIds=miniQuests.map(q=>q.id);
  ch.relikIds=reliks.map(r=>r.id);
  ch.snapshot={
    bosTitles:bosQuests.map(q=>String(q.title||'').trim().slice(0,120)).filter(Boolean).slice(0,100),
    miniBosTitles:miniQuests.map(q=>String(q.title||'').trim().slice(0,120)).filter(Boolean).slice(0,100),
    relikNames:reliks.map(r=>String(r.nama||'').trim().slice(0,120)).filter(Boolean).slice(0,100)
  };
  if(st==='completed')catatJejakTahunan('chapter',ch,ch.completedAt);
  return ch;
}
// Mencatat riwayat perubahan Relik (tambah/ubah/hapus) ke S.relikHistory maksimal 200 entri terbaru.
function recordRelikHistory(aksi,relik,prevNama){
  if(!['tambah','ubah','hapus'].includes(aksi))return null;
  const nama=typeof relik?.nama==='string'?relik.nama.trim().slice(0,120):'';
  if(!nama)return null;
  const relicId=typeof relik?.id==='string'?relik.id.trim():'';
  const prev=typeof prevNama==='string'?prevNama.trim().slice(0,120):'';
  if(!Array.isArray(S.relikHistory))S.relikHistory=[];
  const entry={ts:Date.now(),aksi,relicId,nama,...(prev?{prevNama:prev}:{})};
  S.relikHistory.push(entry);
  if(S.relikHistory.length>200)S.relikHistory=S.relikHistory.slice(-200);
  return entry;
}
// Memperbarui metadata chapter arsip (title, why, futureScene, reflection) tanpa mengubah status, stempel waktu, ID, atau snapshot.
function updateArchivedChapter(id,data){
  const ch=(S.chapters||[]).find(c=>c&&c.id===id&&c.status!=='aktif');
  if(!ch)return false;
  const title=typeof data?.title==='string'?data.title.trim().slice(0,120):'';
  if(!title)return false;
  ch.title=title;
  if(typeof data?.why==='string')ch.why=data.why.trim().slice(0,600);
  if(typeof data?.futureScene==='string')ch.futureScene=data.futureScene.trim().slice(0,600);
  if(typeof data?.reflection==='string'){
    const refl=data.reflection.trim().slice(0,2000);
    if(refl)ch.reflection=refl;
    else delete ch.reflection;
  }
  return true;
}
// Menghapus chapter arsip dari S.chapters dan melepas tautan quest yang merujuknya tanpa menghapus quest atau relik.
function deleteArchivedChapter(id){
  if(!Array.isArray(S.chapters))return false;
  const idx=S.chapters.findIndex(c=>c&&c.id===id&&c.status!=='aktif');
  if(idx<0)return false;
  S.chapters.splice(idx,1);
  for(const q of (S.quests||[])){
    if(q&&q.tautan?.jenis==='labos'&&q.tautan.id===id)q.tautan=null;
  }
  return true;
}

// Memperbarui objek yearlyStats target untuk satu kejadian berdasarkan jenis dan timestamp.
function rekamEntriTahunan(targetMap,jenis,payload,ts=Date.now()){
  if(!isO(targetMap))return null;
  const dk=v=>typeof v==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(v);
  let tahun='',tgl='';
  if(dk(ts)){
    tgl=ts;tahun=ts.slice(0,4);
  }else{
    const d=new Date(Number.isFinite(Number(ts))&&Number(ts)>0?Number(ts):Date.now());
    tahun=String(d.getFullYear());
    tgl=tahun+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
  }
  if(!isO(targetMap[tahun]))targetMap[tahun]={activeDays:[],moodCounts:{},completedChapters:[],completedBosses:[],favoriteRewards:[]};
  const entri=targetMap[tahun];
  const tambahHari=()=>{if(!entri.activeDays.includes(tgl))entri.activeDays.push(tgl)};
  if(jenis==='monster'||jenis==='daily'){
    tambahHari();
  }else if(jenis==='catatan'||jenis==='note'){
    tambahHari();
    const tags=Array.isArray(payload)?payload:(Array.isArray(payload?.tags)?payload.tags:[]);
    for(const m of new Set(tags)){
      if(NOTE_MOODS.includes(m))entri.moodCounts[m]=(entri.moodCounts[m]||0)+1;
    }
  }else if(jenis==='bos'||jenis==='mini'||jenis==='boss'){
    const judul=String(typeof payload==='string'?payload:(payload?.title||'')).trim().slice(0,120);
    if(judul&&!entri.completedBosses.includes(judul)&&entri.completedBosses.length<500)entri.completedBosses.push(judul);
  }else if(jenis==='chapter'){
    const judul=String(typeof payload==='string'?payload:(payload?.title||'')).trim().slice(0,120);
    if(judul&&!entri.completedChapters.includes(judul)&&entri.completedChapters.length<200)entri.completedChapters.push(judul);
  }else if(jenis==='shop'){
    const nama=String(typeof payload==='string'?payload:(payload?.name||'')).trim().slice(0,80);
    if(nama){
      const key=nama.toLowerCase();
      const ada=entri.favoriteRewards.find(r=>r.name.toLowerCase()===key);
      if(ada)ada.count+=1;
      else entri.favoriteRewards.push({name:nama,count:1});
      entri.favoriteRewards.sort((a,b)=>b.count-a.count||a.name.localeCompare(b.name));
      if(entri.favoriteRewards.length>100)entri.favoriteRewards.length=100;
    }
  }
  return entri;
}

// Mencatat jejak tahunan ke S.yearlyStats secara inkremental tanpa mengubah saldo koin atau riwayat lain.
function catatJejakTahunan(jenis,payload,ts=Date.now()){
  if(!S)return null;
  if(!isO(S.yearlyStats))S.yearlyStats={};
  return rekamEntriTahunan(S.yearlyStats,jenis,payload,ts);
}

// Mengisi ulang yearlyStats secara murni dari jejak historis saat entri tahun berjalan masih kosong.
function isiUlangJejakTahunan(state){
  if(!isO(state))return state;
  const tahunIni=String(new Date().getFullYear());
  const ys=isO(state.yearlyStats)?state.yearlyStats:{};
  const entriKosong=e=>!isO(e)||(!(Array.isArray(e.activeDays)&&e.activeDays.length)&&!(isO(e.moodCounts)&&Object.keys(e.moodCounts).length)&&!(Array.isArray(e.completedChapters)&&e.completedChapters.length)&&!(Array.isArray(e.completedBosses)&&e.completedBosses.length)&&!(Array.isArray(e.favoriteRewards)&&e.favoriteRewards.length));
  if(!entriKosong(ys[tahunIni]))return state;

  const hasil={};
  const tahunSudahAda=new Set();
  for(const[yr,val]of Object.entries(ys)){
    if(/^\d{4}$/.test(yr)&&!entriKosong(val)){
      tahunSudahAda.add(yr);
      hasil[yr]={
        activeDays:[...(val.activeDays||[])],
        moodCounts:{...(val.moodCounts||{})},
        completedChapters:[...(val.completedChapters||[])],
        completedBosses:[...(val.completedBosses||[])],
        favoriteRewards:(val.favoriteRewards||[]).map(r=>({...r}))
      };
    }
  }
  const dk=v=>typeof v==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(v);
  const bolehIsiTahun=yr=>/^\d{4}$/.test(yr)&&!tahunSudahAda.has(yr);
  const tsTahun=t=>{const n=Number(t);return Number.isFinite(n)&&n>0?String(new Date(n).getFullYear()):''};

  (Array.isArray(state.quests)?state.quests:[]).forEach(q=>{
    if(!isO(q))return;
    if(q.type==='monster'&&(q.done===true||q.status==='selesai')){
      const tgl=dk(q.selesai)?q.selesai:(dk(q.paidDay)?q.paidDay:null);
      const yr=tgl?tgl.slice(0,4):tsTahun(q.doneAt);
      if(bolehIsiTahun(yr))rekamEntriTahunan(hasil,'monster',q,tgl||q.doneAt);
    }else if((q.type==='bos'||q.type==='mini')&&q.status==='selesai'){
      const tgl=dk(q.selesai)?q.selesai:null;
      const yr=tgl?tgl.slice(0,4):tsTahun(q.doneAt);
      if(bolehIsiTahun(yr))rekamEntriTahunan(hasil,q.type,q,tgl||q.doneAt);
    }
  });

  (Array.isArray(state.chapters)?state.chapters:[]).forEach(ch=>{
    if(!isO(ch)||ch.status!=='completed')return;
    const tRef=Number(ch.completedAt)>0?ch.completedAt:ch.createdAt;
    const yr=tsTahun(tRef);
    if(bolehIsiTahun(yr))rekamEntriTahunan(hasil,'chapter',ch,tRef);
  });

  (Array.isArray(state.notes)?state.notes:[]).forEach(n=>{
    if(!isO(n))return;
    const yr=tsTahun(n.t);
    if(bolehIsiTahun(yr))rekamEntriTahunan(hasil,'catatan',n,n.t);
  });

  (Array.isArray(state.buyLog)?state.buyLog:[]).forEach(b=>{
    if(!isO(b))return;
    const yr=tsTahun(b.t);
    if(bolehIsiTahun(yr))rekamEntriTahunan(hasil,'shop',b,b.t);
  });

  if(isO(state.dayLog)){
    for(const[tgl,val]of Object.entries(state.dayLog)){
      if(!dk(tgl)||!isO(val)||!(Number(val.d)>0))continue;
      const yr=tgl.slice(0,4);
      if(bolehIsiTahun(yr))rekamEntriTahunan(hasil,'daily',null,tgl);
    }
  }

  for(const entri of Object.values(hasil))entri.activeDays.sort();
  return{...state,yearlyStats:hasil};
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
  if(L.length){const d=L.filter(i=>i.done).length;S.dayLog[k]={t:L.length,d};if(d>0)catatJejakTahunan('daily')}else delete S.dayLog[k]}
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
// Mengembalikan set ID item Daily berbintang atau sudah prioritas hari ini hingga batas maksimal harian
function prio(){const L=dItems(),maxP=Economy.RULES.daily.maxPriority,ids=new Set(L.filter(i=>i.pri).slice(0,maxP).map(i=>i.id));for(const i of L.filter(i=>i.star)){if(ids.size>=maxP)break;ids.add(i.id)}return ids}
// Mengembalikan snapshot Daily kemarin (H-1) jika valid untuk tanggal kemarin
function getYestSnap(){
  const yDate=prevDay(today());
  if(S.dailyYesterday&&S.dailyYesterday.date===yDate)return S.dailyYesterday;
  if(S.lastDaily===today()&&!S.dayLog[yDate]&&dItems().length){
    S.dailyYesterday={date:yDate,items:{}};
    return S.dailyYesterday;
  }
  return null;
}
// Mengembalikan set ID item Daily prioritas untuk mode kemarin (H-1) hingga batas maksimal harian
function yestPrioIds(snap){
  const L=dItems(),maxP=Economy.RULES.daily.maxPriority,ids=new Set();
  if(!snap||!snap.items)return ids;
  for(const i of L){if(snap.items[i.id]?.pri){ids.add(i.id);if(ids.size>=maxP)break}}
  for(const i of L){if(ids.size>=maxP)break;if(i.star)ids.add(i.id)}
  return ids;
}
// Memperbarui ringkasan dayLog untuk tanggal kemarin (H-1) berdasarkan snapshot item
function syncYestLog(snap){
  if(!snap)return;
  const L=dItems(),k=snap.date;
  if(L.length){
    const d=L.filter(i=>snap.items?.[i.id]?.done).length;
    if(d>0||S.dayLog[k])S.dayLog[k]={t:L.length,d};
  }else delete S.dayLog[k];
}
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
      if(b>0){i.sbGot=b;earn(b,tx('st_bonus')+i.text,0,'streak',i.id);tot+=b}
    }
  });
  if(tot>0){
    const m='+'+tot+' '+tx('coin_u')+' ('+tx('st_bonus').replace(/:\s*$/,'')+')';
    if(late)setTimeout(()=>toast(m),900);else toast(m);
  }
}
// Membayar item Daily Quest dengan nilai otomatis 20 koin (prioritas ★) atau 1 koin (non-prioritas) tanpa batas harian non-prioritas
function payDaily(it){
  prosesKoinMenunggu();
  const RD=Economy.RULES.daily;
  const full=prio().has(it.id)&&dItems().filter(i=>i.pri).length<RD.maxPriority;
  const v=full?RD.priorityCoin:RD.nonPriorityCoin;
  if(full){
    it.pri=true;
    it.coins=RD.priorityCoin;
    ECO().streak=Economy.hariBeruntun(ECO().streak,today());
  }else{
    it.coins=RD.nonPriorityCoin;
  }
  it.got=v;
  earn(v,tx('cl_chk')+it.text,0,'daily',it.id);
  catatJejakTahunan('daily');
  toast('+'+v+' '+tx('coin_u'));
  if(full)settleStreak(1);
}
// Mengembalikan koin dan bonus streak saat centang item Daily dibatalkan agar saldo dan log tetap akurat
function unpayDaily(it){
  if(!it||!it.paid)return;
  const RD=Economy.RULES.daily;
  const baseGot=Number.isFinite(Number(it.got))&&Number(it.got)>0?Math.round(Number(it.got)):(it.pri?RD.priorityCoin:RD.nonPriorityCoin);
  if(baseGot>0){
    addCoins(-baseGot,tx('cl_unchk')+it.text);
    tEntry().earnedCoins=Math.max(0,tEntry().earnedCoins-baseGot);
    catatLedger('daily_batal',-baseGot,it.id,tx('cl_unchk')+it.text);
  }
  if(it.sb){
    const sbGot=Number.isFinite(Number(it.sbGot))&&Number(it.sbGot)>0?Math.round(Number(it.sbGot)):0;
    if(sbGot>0){
      addCoins(-sbGot,tx('cl_unchk_st')+it.text);
      tEntry().earnedCoins=Math.max(0,tEntry().earnedCoins-sbGot);
      catatLedger('streak_batal',-sbGot,it.id,tx('cl_unchk_st')+it.text);
    }
    it.sb=false;delete it.sbGot;
  }
  it.paid=false;delete it.got;it.pri=false;it.coins=RD.nonPriorityCoin;
  if(!dItems().some(i=>i.done&&i.pri)&&ECO().streak?.last===today()){
    const n=Math.max(0,Number(ECO().streak.n)||0);
    ECO().streak=n>1?{last:prevDay(today()),n:n-1}:{last:'',n:0};
  }
  if(baseGot>0)toast('-'+baseGot+' '+tx('coin_u'));
}
// Membayar item Daily Quest kemarin (H-1): koin cair (maks 5 prioritas), bonus streak hanya jika kemarin ada Monster tuntas
function payDailyYesterday(snap,it){
  prosesKoinMenunggu();
  const RD=Economy.RULES.daily;
  const yDate=snap.date;
  const usedPri=Object.values(snap.items).filter(x=>x&&x.pri).length;
  const full=yestPrioIds(snap).has(it.id)&&usedPri<RD.maxPriority;
  const v=full?RD.priorityCoin:RD.nonPriorityCoin;
  const cur=snap.items[it.id]||{done:true,paid:false,pri:false,sb:false};
  cur.paid=true;
  cur.pri=full;
  cur.got=v;
  snap.items[it.id]=cur;
  let bonusStreak=0;
  if(full){
    const s=ECO().streak;
    const prevStreak=s&&s.last===yDate?Math.max(0,(Number(s.n)||1)-1):Math.max(0,Economy.hariBeruntun(s,yDate).n-1);
    if(!s||!s.last||s.last<yDate){
      ECO().streak=Economy.hariBeruntun(s,yDate);
    }
    const monsterKemarin=ECO().actDay===yDate||S.quests.some(q=>q.type==='monster'&&q.paidDay===yDate);
    if(monsterKemarin&&!cur.sb){
      cur.sb=true;
      bonusStreak=Economy.hitungBonusStreak(RD.priorityCoin,prevStreak,true);
      if(bonusStreak>0){cur.sbGot=bonusStreak;earn(bonusStreak,tx('st_bonus')+it.text+' ('+yDate+')',0,'streak',it.id)}
    }
  }
  earn(v,tx('cl_chk')+it.text+' ('+yDate+')',0,'daily',it.id);
  catatJejakTahunan('daily',null,new Date(yDate+'T12:00:00').getTime());
  toast('+'+v+' '+tx('coin_u'));
  if(bonusStreak>0)setTimeout(()=>toast('+'+bonusStreak+' '+tx('coin_u')+' ('+tx('st_bonus').replace(/:\s*$/,'')+')'),900);
}
// Mengubah status centang item Daily untuk mode kemarin (H-1) secara aman
function toggleDailyYesterday(q,it,checked){
  if(!q||q.type!=='daily'||!it)return false;
  const snap=getYestSnap();
  if(!snap)return false;
  const prev=snap.items[it.id]||{done:false,paid:false,pri:false,sb:false};
  const next={...prev,done:!!checked};
  snap.items[it.id]=next;
  if(next.done){
    if(next.paid)toast(tx('chk_paid'));
    else payDailyYesterday(snap,it);
  }else if(prev.paid){
    const RD=Economy.RULES.daily;
    const baseGot=Number.isFinite(Number(prev.got))&&Number(prev.got)>0?Math.round(Number(prev.got)):(prev.pri?RD.priorityCoin:RD.nonPriorityCoin);
    if(baseGot>0){
      addCoins(-baseGot,tx('cl_unchk')+it.text+' ('+snap.date+')');
      tEntry().earnedCoins=Math.max(0,tEntry().earnedCoins-baseGot);
      catatLedger('daily_batal',-baseGot,it.id,tx('cl_unchk')+it.text+' ('+snap.date+')');
    }
    if(prev.sb){
      const sbGot=Number.isFinite(Number(prev.sbGot))&&Number(prev.sbGot)>0?Math.round(Number(prev.sbGot)):0;
      if(sbGot>0){
        addCoins(-sbGot,tx('cl_unchk_st')+it.text+' ('+snap.date+')');
        tEntry().earnedCoins=Math.max(0,tEntry().earnedCoins-sbGot);
        catatLedger('streak_batal',-sbGot,it.id,tx('cl_unchk_st')+it.text+' ('+snap.date+')');
      }
    }
    next.paid=false;next.pri=false;next.sb=false;delete next.got;delete next.sbGot;
    if(!Object.values(snap.items).some(x=>x&&x.done&&x.pri)&&ECO().streak?.last===snap.date){
      const n=Math.max(0,Number(ECO().streak.n)||0);
      ECO().streak=n>1?{last:prevDay(snap.date),n:n-1}:{last:'',n:0};
    }
    if(baseGot>0)toast('-'+baseGot+' '+tx('coin_u'));
  }
  syncYestLog(snap);
  if(typeof AccountManager!=='undefined')AccountManager.evaluateWeeklyWs();
  return true;
}
// Membayar quest Monster tuntas sekali secara penuh (100% koin sesuai tingkat kesulitan) ke saldo aktif beserta ledger dan streak
function payMonster(q,minutesOverride){
  if(!q||q.type!=='monster'||q.done!==true||q.paid)return;
  prosesKoinMenunggu();
  const rawMinutes=minutesOverride===undefined?Number(q.menit!==undefined?q.menit:q.minutes)||15:Number(minutesOverride);
  const mnt=Number.isFinite(rawMinutes)?Math.max(0,Math.floor(rawMinutes)):0;
  const rawDif=q.kesulitan!==undefined?q.kesulitan:q.difficulty;
  const dif=['easy','medium','hard'].includes(rawDif)?rawDif:'easy';
  const koin=Economy.koinMonster(mnt,dif);
  q.menitSelesai=mnt;
  q.koinSelesai=koin;
  q.paid=true;
  q.paidDay=today();
  const h=tEntry();
  h.completedMinutes+=mnt;
  if(koin>0){
    earn(koin,tx('cl_chk')+q.title,mnt,'monster',q.id);
    toast('+'+koin+' '+tx('coin_u'));
  }
  ECO().actDay=today();
  settleStreak(1);
}
// Menghitung total detik aktif Monster dari deadline hitung mundur atau timestamp sesi hitung naik.
function durasiAktifMonster(q,now=Date.now()){
  if(!q||q.type!=='monster')return 0;
  if(q.modeSesi==='countup'){
    const accumulated=Math.max(0,Number(q.sisaDetik)||0);
    const started=Number(q.waktuMulai)||0;
    return accumulated+(q.statusSesi==='running'&&started>0?Math.max(0,(now-started)/1000):0);
  }
  const minutes=Number(q.menit!==undefined?q.menit:q.minutes),target=Number.isFinite(minutes)&&minutes>0?minutes*60:0;
  const remaining=q.statusSesi==='running'&&Number(q.waktuSelesai)>0
    ?Math.max(0,(Number(q.waktuSelesai)-now)/1000)
    :q.statusSesi==='paused'?Math.max(0,Number(q.sisaDetik)||0):0;
  return Math.max(0,target-Math.min(target,remaining));
}
// Memulai sesi hitung mundur atau hitung naik dan mengunci kesulitan serta durasi target bila dipilih.
function mulaiMonster(id,menit,kesulitan,mode='countdown'){
  const q=typeof id==='object'&&id!==null?id:Q(id);
  if(!q||q.type!=='monster'||q.done===true||q.status==='selesai'||q.paid)return null;
  const R=defaultRules();
  const modeSesi=mode==='countup'?'countup':'countdown';
  if(!isLocked(q)){
    const rawMin=Number(menit!==undefined&&menit!==null?menit:(q.menit!==undefined?q.menit:q.minutes));
    const storedMin=Number(q.menit!==undefined?q.menit:q.minutes);
    const validMin=Number.isSafeInteger(rawMin)&&rawMin>0?rawMin:(Number.isSafeInteger(storedMin)&&storedMin>0?storedMin:R.monsterDefaultMinutes);
    const rawDif=kesulitan!==undefined?kesulitan:(q.kesulitan!==undefined?q.kesulitan:q.difficulty);
    const validDif=R.monsterDifficulties.includes(rawDif)?rawDif:(R.monsterDifficulties.includes(q.kesulitan)?q.kesulitan:'easy');
    q.menit=validMin;
    q.kesulitan=validDif;
  }
  const durasi=Number(q.menit!==undefined?q.menit:q.minutes)||R.monsterDefaultMinutes;
  q.isLocked=true;
  if(!q.mulaiKerja)q.mulaiKerja=today();
  q.modeSesi=modeSesi;
  q.sisaDetik=modeSesi==='countup'?0:Math.max(0,Math.round(durasi*60));
  q.waktuMulai=modeSesi==='countup'?Date.now():0;
  q.waktuSelesai=modeSesi==='countdown'?Date.now()+durasi*60000:0;
  q.pausedAt=0;
  q.statusSesi='running';
  return q;
}
// Menjeda sesi dan menyimpan detik akumulasi untuk hitung naik atau sisa waktu untuk hitung mundur.
function jedaMonster(id){
  const q=typeof id==='object'&&id!==null?id:Q(id);
  if(!q||q.type!=='monster')return null;
  if(q.statusSesi==='running'){
    if(q.modeSesi==='countup'){
      const started=Number(q.waktuMulai)||0;
      q.sisaDetik=Math.min(MAXN,Math.max(0,(Number(q.sisaDetik)||0)+(started>0?Math.max(0,(Date.now()-started)/1000):0)));
      q.waktuMulai=0;
    }else{
      const sisaMs=Number(q.waktuSelesai)>0?Math.max(0,Number(q.waktuSelesai)-Date.now()):(Number(q.sisaDetik)||0)*1000;
      q.sisaDetik=Math.max(0,sisaMs/1000);
    }
    q.waktuSelesai=0;
    q.pausedAt=Date.now();
    q.statusSesi='paused';
  }
  return q;
}
// Melanjutkan sesi hitung naik dari timestamp baru atau hitung mundur dari deadline baru.
function lanjutkanMonster(id){
  const q=typeof id==='object'&&id!==null?id:Q(id);
  if(!q||q.type!=='monster'||q.done===true||q.status==='selesai')return null;
  if(q.statusSesi==='paused'){
    const sisa=Math.max(0,Number(q.sisaDetik)||0);
    q.sisaDetik=sisa;
    if(q.modeSesi==='countup'){
      q.waktuMulai=Date.now();
      q.waktuSelesai=0;
    }else{
      q.waktuMulai=0;
      q.waktuSelesai=Date.now()+sisa*1000;
    }
    q.pausedAt=0;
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
// Menyelesaikan sesi fokus Monster dan membayar penuh atau berdasarkan menit aktif yang dibulatkan ke bawah.
function selesaikanMonster(id,minutesOverride){
  const q=typeof id==='object'&&id!==null?id:Q(id);
  if(!q||q.type!=='monster')return null;
  q.sisaDetik=0;
  q.waktuMulai=0;
  q.waktuSelesai=0;
  q.pausedAt=0;
  q.statusSesi='idle';
  q.done=true;
  q.isLocked=true;
  if(!q.mulaiKerja)q.mulaiKerja=today();
  payMonster(q,minutesOverride);
  syncAll(q);
  if(!q.doneAt)q.doneAt=Date.now();
  if(!q.selesai)q.selesai=today();
  catatJejakTahunan('monster',q,q.doneAt);
  if(typeof Pet!=='undefined'&&Pet&&typeof Pet.markProud==='function')Pet.markProud();
  if(typeof cancelItemReminder==='function')cancelItemReminder(q.id);
  if(typeof syncItemCalendarSafe==='function')syncItemCalendarSafe(q,'remove');
  if(q.recurrence&&q.recurrence.freq&&q.recurrence.freq!=='none')syncRecurringMonsters();
  fokusMonsterId=null;
  if(typeof tutupLayarFokus==='function')tutupLayarFokus();
  return q;
}
// Mencari Monster aktif yang terjeda pada hari lokal berbeda dari today().
function findStalePausedMonster(nowMs=Date.now()){
  const todayKey=today();
  for(const q of S.quests){
    if(!q||q.type!=='monster'||q.done||q.status==='selesai'||q.statusSesi!=='paused')continue;
    const pa=Number(q.pausedAt);
    if(!(pa>0))continue;
    const dt=new Date(pa);
    const pausedKey=`${dt.getFullYear()}-${String(dt.getMonth()+1).padStart(2,'0')}-${String(dt.getDate()).padStart(2,'0')}`;
    if(pausedKey!==todayKey)return q;
  }
  return null;
}
// Mereset state sesi fokus Monster tanpa mengubah koin, statistik, atau evaluasi WS mingguan.
function discardMonsterSession(id){
  const q=typeof id==='object'&&id!==null?id:Q(id);
  if(!q||q.type!=='monster')return null;
  q.statusSesi='idle';
  q.sisaDetik=0;
  q.waktuMulai=0;
  q.waktuSelesai=0;
  q.pausedAt=0;
  return q;
}
// Menampilkan dialog resolusi bila ada sesi Monster yang terjeda sejak hari berbeda.
function maybePromptStalePause(){
  if($('#dlg')?.open)return false;
  if(document.querySelector('#pomo-ov.on,#pomo-ov.show')||$('#pomo-ov')?.classList?.contains('open'))return false;
  const ov=$('#pomo-ov');
  if(ov&&ov.style&&ov.style.display&&ov.style.display!=='none')return false;
  const q=findStalePausedMonster();
  if(!q)return false;
  const dlg=$('#dlg');
  if(!dlg||typeof showD!=='function')return false;
  dlg.innerHTML=`<h2>${tx('m_stale_title')}</h2><p class="note">${esc(q.title)}</p><div class="acts"><button type="button" class="b p" data-a="mstresume" data-q="${esc(q.id)}">${tx('m_stale_resume')}</button><button type="button" class="b" data-a="mstfinish" data-q="${esc(q.id)}">${tx('m_stale_finish')}</button><button type="button" class="b b-danger-ghost" data-a="mstdiscard" data-q="${esc(q.id)}">${tx('m_stale_discard')}</button></div>`;
  showD();
  return true;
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
const monK=k=>{const[y,m,d]=k.split('-').map(Number);return dayShift(k,-((new Date(y,m-1,d).getDay()+6)%7))}; // Senin pekan ini
const monTs=k=>{const[y,m,d]=k.split('-').map(Number);return new Date(y,m-1,d).getTime()};
// Menghitung Rasio Likuiditas (RL) langsung dari saldo koin terhadap rata-rata pengeluaran harian
function calcRL(){
  const E=ECO(), H=[...E.dailyBalanceHistory].sort((a,b)=>a.date<b.date?-1:1), t=today(), f4=dayShift(t,-28);
  const w=clampN((Date.now()-E.firstUsedAt)/6048e5,1,4);
  const activeDays=H.filter(h=>h.date>=f4&&h.date<=t&&(h.earnedCoins>0||h.completedMinutes>0)).length;
  const denom=Math.min(w*7,Math.max(4,activeDays));
  const totalBelanja=S.buyLog.filter(b=>b.t>=monTs(f4)).reduce((a,b)=>a+(Number(b.price)||0),0);
  const rataPengeluaran=totalBelanja/denom;
  const rl=Economy.hitungRL(S.coins,rataPengeluaran);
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
  save(false,{skipCloudSync:true,preserveTimestamp:true});
  return true;
}
// Menangani perubahan pilihan pada item quest proyek atau pengaturan kurs GM
function selChange(el,d){const q=Q(d.q),it=q&&q.items.find(i=>i.id===d.i),R=defaultRules();
  if(d.sel==='gkurs'){if(draft&&!locked())draft.kurs=el.value;return}
  if(!it)return;
  if(q.type!=='daily'&&!isLk(q)){if(d.sel==='imin'&&MINS.includes(+el.value))it.minutes=+el.value;if(d.sel==='idif'&&R.monsterDifficulties.includes(el.value))it.difficulty=el.value}
  else toast(tx('q_lock'));
  save();render()}
const starB=(q,it)=>`<button type="button" class="b s st${it.star?' on':''}" data-a="star" data-q="${q.id}" data-i="${it.id}" aria-pressed="${!!it.star}" aria-label="${esc(tx(it.star?'star_on':'star_off'))}">${it.star?'★':'☆'}</button>`;
// Mengembalikan nilai koin statis item Daily (got jika sudah dibayar, 20 jika prioritas, 1 jika non-prioritas)
const dv=(it,pr)=>it.paid?(it.got!==undefined?it.got:(it.pri?Economy.RULES.daily.priorityCoin:Economy.RULES.daily.nonPriorityCoin)):(pr.has(it.id)?Economy.RULES.daily.priorityCoin:Economy.RULES.daily.nonPriorityCoin);
const dRow=(q,it,pr)=>`<div class="drw"><label class="ck"><input type="checkbox" data-a="chk" data-q="${q.id}" data-i="${it.id}" ${it.done?'checked':''}><span class="${it.done?'dn':''}">${esc(it.text)}</span><small class="tg">+${dv(it,pr)}</small></label>${starB(q,it)}</div>`;
// Merender baris item Daily Quest untuk mode kemarin (H-1) tanpa tombol bintang prioritas
function dRowYest(q,it,snap,pr){
  const st=snap?.items?.[it.id]||{done:false,paid:false,pri:false};
  const v=st.paid?(st.got!==undefined?st.got:(st.pri?Economy.RULES.daily.priorityCoin:Economy.RULES.daily.nonPriorityCoin)):(pr.has(it.id)?Economy.RULES.daily.priorityCoin:Economy.RULES.daily.nonPriorityCoin);
  return `<div class="drw"><label class="ck"><input type="checkbox" data-a="chky" data-q="${q.id}" data-i="${it.id}" ${st.done?'checked':''}><span class="${st.done?'dn':''}">${esc(it.text)}</span><small class="tg">+${v}</small></label></div>`;
}
// Merender catatan status bonus streak di kartu Daily Quest
function stNote(){const r=sNow();return r>0&&dItems().some(i=>i.done&&i.pri&&!i.sb)&&!act15()?`<p class="note">${tx('st_wait')}</p>`:r>0?`<p class="note">${tx('st_now',Math.round(r*100))}</p>`:''}
// Menandai quest non-Daily selesai dengan tanggal selesai serta antrean bonus dan refleksi
function done(x) {
  if (!x || x.type === 'daily') return;
  x.doneAt = Date.now();
  x.selesai = today();
  if(typeof cancelItemReminder==='function')cancelItemReminder(x.id);
  if(typeof syncItemCalendarSafe==='function')syncItemCalendarSafe(x,'remove');
  if (x.type === 'bos' || x.type === 'mini') catatJejakTahunan(x.type, x, x.doneAt);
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
// Menghasilkan instans Monster berulang (mingguan/bulanan) hingga 35 hari ke depan.
function syncRecurringMonsters(baseToday){
  const todayStr=typeof baseToday==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(baseToday)?baseToday:today(), maxEndStr=dayShift(todayStr,35);
  const seriesMap=new Map();
  S.quests.forEach(q=>{
    if(!q||q.type!=='monster'||!q.recurrence)return;
    const freq=q.recurrence.freq;
    if(freq!=='weekly'&&freq!=='monthly')return;
    if(!q.recurrence.seriesId)q.recurrence.seriesId=q.id;
    const sid=q.recurrence.seriesId;
    if(!seriesMap.has(sid))seriesMap.set(sid,[]);
    seriesMap.get(sid).push(q);
  });
  let created=0;
  seriesMap.forEach((list,seriesId)=>{
    const tpl=list.find(x=>x.status!=='selesai'&&!x.done)||list[list.length-1];
    const rec=tpl.recurrence;
    const limitStr=rec.until&&rec.until<maxEndStr?rec.until:maxEndStr;
    const startStr=tpl.scheduledDate&&tpl.scheduledDate>todayStr?tpl.scheduledDate:todayStr;
    if(startStr>limitStr)return;
    const existingDates=new Set();
    const excludedSet=new Set();
    list.forEach(x=>{
      if(x.scheduledDate)existingDates.add(x.scheduledDate);
      else if(x.selesai)existingDates.add(x.selesai);
      if(Array.isArray(x.excludedDates))x.excludedDates.forEach(d=>excludedSet.add(d));
    });
    const baseDate=tpl.scheduledDate||todayStr;
    const [by,bm,bd]=baseDate.split('-').map(Number);
    const fallbackDow=new Date(by,bm-1,bd).getDay();
    const days=Array.isArray(rec.daysOfWeek)&&rec.daysOfWeek.length?rec.daysOfWeek:[fallbackDow];
    const targetDom=Number.isInteger(rec.dayOfMonth)&&rec.dayOfMonth>=1&&rec.dayOfMonth<=31?rec.dayOfMonth:bd;
    for(let cur=startStr;cur<=limitStr;cur=dayShift(cur,1)){
      if(existingDates.has(cur)||excludedSet.has(cur))continue;
      const [y,m,d]=cur.split('-').map(Number);
      let match=false;
      if(rec.freq==='weekly'){
        match=days.includes(new Date(y,m-1,d).getDay());
      }else if(rec.freq==='monthly'){
        const lastDom=new Date(y,m,0).getDate();
        match=d===Math.min(targetDom,lastDom);
      }
      if(!match)continue;
      const inst={
        id:uid(),
        title:tpl.title,
        note:tpl.note||'',
        type:'monster',
        status:'belum',
        parentId:tpl.parentId||null,
        tautan:tpl.tautan?{...tpl.tautan}:null,
        menit:tpl.menit!==undefined?tpl.menit:(tpl.minutes||15),
        kesulitan:tpl.kesulitan!==undefined?tpl.kesulitan:(tpl.difficulty||'easy'),
        sisaDetik:0,
        waktuSelesai:0,
        waktuMulai:0,
        statusSesi:'idle',
        modeSesi:'countdown',
        done:false,
        paid:false,
        isLocked:false,
        aturanLama:false,
        items:[],
        deadline:'',
        scheduledDate:cur,
        scheduledTime:tpl.scheduledTime||'',
        reminderMinutes:tpl.reminderMinutes!==undefined?tpl.reminderMinutes:null,
        notifiedAt:null,
        recurrence:{
          freq:rec.freq,
          daysOfWeek:[...days],
          dayOfMonth:rec.freq==='monthly'?targetDom:(rec.dayOfMonth??null),
          until:rec.until||'',
          seriesId
        },
        excludedDates:[...excludedSet].sort()
      };
      S.quests.push(inst);
      existingDates.add(cur);
      created++;
    }
  });
  return created;
}
// Menghentikan pengulangan Monster dengan menghapus instans mendatang yang masih belum selesai tanpa menghapus riwayat selesai.
function stopRecurrence(seriesId){
  if(!seriesId)return 0;
  const todayStr=today();
  let removed=0;
  const affectedParents=new Set();
  S.quests=S.quests.filter(q=>{
    if(!q||q.type!=='monster'||q.recurrence?.seriesId!==seriesId)return true;
    const isFuturePending=q.status==='belum'&&!q.done&&q.statusSesi==='idle'&&q.scheduledDate&&q.scheduledDate>todayStr;
    if(isFuturePending){
      if(q.parentId)affectedParents.add(q.parentId);
      removed++;
      return false;
    }
    q.recurrence={freq:'none',daysOfWeek:[],dayOfMonth:null,until:'',seriesId:''};
    return true;
  });
  affectedParents.forEach(pid=>{const p=Q(pid);if(p)upd(p)});
  return removed;
}
// Menghitung harga dan diskon Win Streak Google Calendar Sync user untuk tampilan pratinjau terkunci.
function premiumQuoteInfo(){
  const ws=Math.min(Math.max(Math.floor(Number(S.account?.bestWeeklyWs)||0),0),5);
  const local=typeof WeeklyWS!=='undefined'&&WeeklyWS.lifetimePrice?WeeklyWS.lifetimePrice(ws):{basePrice:3,price:3,discountPct:0};
  const remote=S.account?.premiumQuote;
  const remoteDiscount=Number(remote?.discountPct??remote?.discountPercentage)||0;
  const useRemote=remote&&typeof remote==='object'&&(Number(remote.bestWeeklyWs)||0)>=ws&&remoteDiscount>=local.discountPct;
  const q=useRemote?remote:local;
  const baseUsd=Number(q.baseUsd??q.basePrice??local.basePrice);
  const price=Number(q.finalUsd??q.price??local.price);
  const discountPct=Number(q.discountPct??q.discountPercentage??local.discountPct);
  return{
    basePrice:(Number.isFinite(baseUsd)?baseUsd:local.basePrice).toFixed(2),
    price:(Number.isFinite(price)?price:local.price).toFixed(2),
    discountPct:Number.isFinite(discountPct)?discountPct:local.discountPct,
    bestWeeklyWs:ws
  };
}
// Memeriksa apakah Event muncul pada tanggal YYYY-MM-DD tertentu dengan memperhitungkan recurrence dan excludedDates.
function eventMatchesDate(ev,dateStr){
  if(!ev||!ev.date||!dateStr)return false;
  if(Array.isArray(ev.excludedDates)&&ev.excludedDates.includes(dateStr))return false;
  const rec=ev.recurrence;
  if(!rec||!rec.freq||rec.freq==='none'){
    return ev.date===dateStr||(Boolean(ev.endDate)&&ev.date<=dateStr&&dateStr<=ev.endDate);
  }
  if(dateStr<ev.date)return false;
  if(rec.until&&dateStr>rec.until)return false;
  const[by,bm,bd]=ev.date.split('-').map(Number);
  const[y,m,d]=dateStr.split('-').map(Number);
  if(rec.freq==='weekly'){
    const fallbackDow=new Date(by,bm-1,bd).getDay();
    const days=Array.isArray(rec.daysOfWeek)&&rec.daysOfWeek.length?rec.daysOfWeek:[fallbackDow];
    return days.includes(new Date(y,m-1,d).getDay());
  }
  if(rec.freq==='monthly'){
    const targetDom=Number.isInteger(rec.dayOfMonth)&&rec.dayOfMonth>=1&&rec.dayOfMonth<=31?rec.dayOfMonth:bd;
    const lastDom=new Date(y,m,0).getDate();
    return d===Math.min(targetDom,lastDom);
  }
  return false;
}
// Mengembalikan tanggal kemunculan berikutnya untuk Event mulai dari fromDateStr (melewati excludedDates).
function nextEventOccurrence(ev,fromDateStr){
  if(!ev||!ev.date)return null;
  const rec=ev.recurrence;
  const excluded=Array.isArray(ev.excludedDates)?ev.excludedDates:[];
  if(!rec||!rec.freq||rec.freq==='none'){
    if(ev.endDate&&ev.endDate>=fromDateStr){
      const start=ev.date>fromDateStr?ev.date:fromDateStr;
      for(let cur=start;cur<=ev.endDate;cur=dayShift(cur,1)){
        if(!excluded.includes(cur))return cur;
      }
      return null;
    }
    return ev.date>=fromDateStr&&!excluded.includes(ev.date)?ev.date:null;
  }
  const start=ev.date>fromDateStr?ev.date:fromDateStr;
  const maxStr=dayShift(fromDateStr,60);
  const limit=rec.until&&rec.until<maxStr?rec.until:maxStr;
  for(let cur=start;cur<=limit;cur=dayShift(cur,1)){
    if(eventMatchesDate(ev,cur))return cur;
  }
  return null;
}
// Mengembalikan daftar item kalender (Event, jadwal Monster, tenggat Quest) pada tanggal tertentu.
function agendaForDate(dateStr){
  const todayStr=today(), items=[];
  (S.events||[]).forEach(ev=>{
    if(!eventMatchesDate(ev,dateStr))return;
    const isRec=Boolean(ev.recurrence&&ev.recurrence.freq&&ev.recurrence.freq!=='none');
    items.push({kind:'event',id:ev.id,title:ev.title,date:dateStr,time:ev.allDay?'':(ev.startTime||''),endTime:ev.allDay?'':(ev.endTime||''),allDay:!!ev.allDay,overdue:!isRec&&dateStr<todayStr,isRecurring:isRec,obj:ev});
  });
  (S.quests||[]).forEach(q=>{
    if(!q||q.type==='daily')return;
    const isDone=q.status==='selesai'||q.done===true;
    const dlDate=q.deadline?q.deadline.slice(0,10):'';
    const dlTime=q.deadline&&q.deadline.length>10?q.deadline.slice(11,16):'';
    if(q.type==='monster'&&q.scheduledDate===dateStr){
      if(Array.isArray(q.excludedDates)&&q.excludedDates.includes(dateStr))return;
      items.push({kind:'monster',id:q.id,title:q.title,date:dateStr,time:q.scheduledTime||'',done:isDone,overdue:!isDone&&dateStr<todayStr,isRecurring:Boolean(q.recurrence&&q.recurrence.freq&&q.recurrence.freq!=='none'),obj:q});
    }else if(dlDate===dateStr){
      items.push({kind:'deadline',id:q.id,title:q.title,date:dateStr,time:dlTime,done:isDone,overdue:!isDone&&dateStr<todayStr,obj:q});
    }
  });
  items.sort((a,b)=>(a.time||'99:99').localeCompare(b.time||'99:99'));
  return items;
}
// Mengurutkan item agenda berdasarkan tingkat prioritas waktu (fungsi murni).
function sortAgendaItems(items,nowMs=Date.now()){
  const now=new Date(nowMs);
  const todayStr=`${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}-${String(now.getDate()).padStart(2,'0')}`;
  const toStartMs=it=>{
    if(!it||!it.date||!/^\d{2}:\d{2}$/.test(it.time||''))return null;
    const[y,m,d]=it.date.split('-').map(Number);
    const[hh,mm]=it.time.split(':').map(Number);
    return new Date(y,m-1,d,hh,mm,0,0).getTime();
  };
  const tier=it=>{
    if(it.done===true)return 6;
    if(it.obj?.type==='monster'&&['running','paused'].includes(it.obj.statusSesi)&&it.date===todayStr)return 0;
    const s=toStartMs(it);
    if(s!==null&&it.date===todayStr){
      if(s<nowMs||s<=nowMs+30*60000)return 1;
      return 2;
    }
    if(it.overdue&&it.date<todayStr)return 3;
    if(it.date===todayStr&&!it.time)return 4;
    return 5;
  };
  return (items||[]).slice().sort((a,b)=>{
    const ta=tier(a), tb=tier(b);
    if(ta!==tb)return ta-tb;
    if(ta===0)return ((a.obj?.pausedAt||a.obj?.waktuMulai||0)-(b.obj?.pausedAt||b.obj?.waktuMulai||0));
    if(ta===1||ta===2)return (toStartMs(a)||0)-(toStartMs(b)||0);
    if(ta===3)return a.date<b.date?-1:a.date>b.date?1:0;
    if(ta===4){
      const oa=a.obj?.order??0, ob=b.obj?.order??0;
      if(oa!==ob)return oa-ob;
      return String(a.title||'').localeCompare(String(b.title||''));
    }
    if(ta===5){
      if(a.date!==b.date)return a.date<b.date?-1:1;
      return (a.time||'99:99').localeCompare(b.time||'99:99');
    }
    return (b.obj?.completedAt||0)-(a.obj?.completedAt||0);
  });
}
// Memformat tanggal YYYY-MM-DD menjadi label lokal lengkap atau ringkas — input: dateStr, showYear, nowMs.
function formatAgendaDate(dateStr,showYear=false,nowMs=Date.now()){
  if(!/^\d{4}-\d{2}-\d{2}$/.test(dateStr||''))return String(dateStr||'');
  const[y,m,d]=dateStr.split('-').map(Number);
  const mNames=tx('mn').split(',');
  const name=(mNames[m-1]||'').trim();
  if(showYear)return`${d} ${name} ${y}`;
  const shortName=name.slice(0,3);
  return y!==new Date(nowMs).getFullYear()?`${d} ${shortName} ${y}`:`${d} ${shortName}`;
}
// Mengecek apakah tanggal atau jam item agenda sudah lewat dari waktu acuan — input: dateStr, timeStr, nowMs.
function isAgendaTimePast(dateStr,timeStr,nowMs=Date.now()){
  if(!/^\d{4}-\d{2}-\d{2}$/.test(dateStr||''))return false;
  const now=new Date(nowMs);
  const todayStr=`${now.getFullYear()}-${pad(now.getMonth()+1)}-${pad(now.getDate())}`;
  if(dateStr<todayStr)return true;
  if(dateStr>todayStr)return false;
  if(!/^\d{2}:\d{2}$/.test(timeStr||''))return false;
  const[sh,sm]=timeStr.split(':').map(Number);
  return (sh*60+sm)<(now.getHours()*60+now.getMinutes());
}
// Menghasilkan label waktu relatif untuk baris agenda (fungsi murni).
function agendaRelLabel(it,nowMs=Date.now()){
  const now=new Date(nowMs);
  const todayStr=`${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}-${String(now.getDate()).padStart(2,'0')}`;
  if(it&&it.date===todayStr&&!it.done&&/^\d{2}:\d{2}$/.test(it.time||'')){
    const nowMin=now.getHours()*60+now.getMinutes();
    const[sh,sm]=it.time.split(':').map(Number);
    const deltaMin=(sh*60+sm)-nowMin;
    if(deltaMin<0){
      const late=Math.abs(deltaMin), h=Math.floor(late/60), m=late%60;
      const dur=late<60?(S.lang==='id'?`${m} mnt`:`${m}m`):(S.lang==='id'?`${h}j ${m}mnt`:`${h}h ${m}m`);
      return tx('cal_late_dur',dur);
    }
    if(deltaMin===0)return tx('cal_now_lbl');
    if(deltaMin<60)return tx('cal_in_min',deltaMin);
    if(deltaMin<=720)return deltaMin%60===0?tx('cal_in_h',deltaMin/60):tx('cal_in_hm',Math.floor(deltaMin/60),deltaMin%60);
    return it.time;
  }
  return `${it?.date||''}${it?.time?' · '+it.time:''}`;
}
// Menghasilkan label jadwal ringkas dengan jam dan hitungan hari untuk Beranda — input: item agenda, nowMs.
function agendaHomeLabel(it,nowMs=Date.now()){
  if(!it||!/^\d{4}-\d{2}-\d{2}$/.test(it.date||''))return'';
  const now=new Date(nowMs);
  const[ty,tm,td]=it.date.split('-').map(Number);
  const diffDays=Math.round((Date.UTC(ty,tm-1,td)-Date.UTC(now.getFullYear(),now.getMonth(),now.getDate()))/86400000);
  const hasTime=/^\d{2}:\d{2}$/.test(it.time||'');
  if(diffDays===0){
    if(!hasTime)return tx('cal_today');
    const[sh,sm]=it.time.split(':').map(Number);
    const deltaMin=(sh*60+sm)-(now.getHours()*60+now.getMinutes());
    if(!it.done&&deltaMin<=720)return`${it.time} · ${agendaRelLabel(it,nowMs)}`;
    return`${tx('cal_today')} · ${it.time}`;
  }
  if(diffDays===1)return hasTime?`${tx('cal_tomorrow')} · ${it.time}`:tx('cal_tomorrow');
  if(diffDays>=2)return`${formatAgendaDate(it.date,false,nowMs)} · ${tx('cal_in_days',diffDays)}`;
  return`${formatAgendaDate(it.date,false,nowMs)}${hasTime?' · '+it.time:''}`;
}
// Memeriksa potensi bentrok durasi Monster dengan Event terdekat dalam 180 menit ke depan (fungsi murni).
function checkMonsterEventClash(durationMin,nowMs=Date.now()){
  const now=new Date(nowMs);
  const fmtDate=dt=>`${dt.getFullYear()}-${String(dt.getMonth()+1).padStart(2,'0')}-${String(dt.getDate()).padStart(2,'0')}`;
  const todayStr=fmtDate(now);
  const endWin=new Date(nowMs+180*60000);
  const tomorrowStr=fmtDate(endWin);
  const dates=tomorrowStr!==todayStr?[todayStr,tomorrowStr]:[todayStr];
  let nextEv=null;
  (S.events||[]).forEach(ev=>{
    if(!ev||ev.allDay||ev.done===true||!/^\d{2}:\d{2}$/.test(ev.startTime||''))return;
    const[hh,mm]=ev.startTime.split(':').map(Number);
    dates.forEach(ds=>{
      if(!eventMatchesDate(ev,ds))return;
      const[y,m,d]=ds.split('-').map(Number);
      const startMs=new Date(y,m-1,d,hh,mm,0,0).getTime();
      if(startMs>=nowMs&&startMs-nowMs<=180*60000){
        if(!nextEv||startMs<nextEv.startMs)nextEv={title:ev.title,startMs};
      }
    });
  });
  if(!nextEv)return null;
  const availMin=Math.floor((nextEv.startMs-nowMs)/60000);
  if(durationMin>0&&nowMs+durationMin*60000>nextEv.startMs){
    return{clash:true,title:nextEv.title,startMs:nextEv.startMs,availMin,durationMin};
  }
  if(durationMin===0&&availMin<=30){
    return{clash:false,warn:true,title:nextEv.title,startMs:nextEv.startMs,availMin,durationMin:0};
  }
  return null;
}
// Mengembalikan maksimal N agenda/tenggat terdekat mulai hari ini (termasuk item lewat tenggat).
function upcomingAgenda(limit=3,opts={}){
  const nowMs=Number.isFinite(opts.nowMs)?opts.nowMs:Date.now();
  const now=new Date(nowMs);
  const todayStr=`${now.getFullYear()}-${pad(now.getMonth()+1)}-${pad(now.getDate())}`;
  const upcomingOnly=opts.upcomingOnly===true;
  const out=[], seenMonster=new Set();
  (S.events||[]).forEach(ev=>{
    let nextDate=nextEventOccurrence(ev,todayStr);
    if(upcomingOnly&&nextDate===todayStr&&!ev.allDay&&isAgendaTimePast(nextDate,ev.startTime||'',nowMs)){
      nextDate=nextEventOccurrence(ev,dayShift(todayStr,1));
    }
    if(nextDate)out.push({kind:'event',id:ev.id,title:ev.title,date:nextDate,time:ev.allDay?'':(ev.startTime||''),endTime:ev.allDay?'':(ev.endTime||''),overdue:false,done:false,obj:ev});
  });
  (S.quests||[]).forEach(q=>{
    if(!q||q.type==='daily'||q.status==='selesai'||q.done===true)return;
    const dlDate=q.deadline?q.deadline.slice(0,10):'';
    const dlTime=q.deadline&&q.deadline.length>10?q.deadline.slice(11,16):'';
    if(q.type==='monster'&&q.scheduledDate){
      if(Array.isArray(q.excludedDates)&&q.excludedDates.includes(q.scheduledDate))return;
      if(upcomingOnly&&!['running','paused'].includes(q.statusSesi)&&isAgendaTimePast(q.scheduledDate,q.scheduledTime||'',nowMs))return;
      seenMonster.add(q.id);
      out.push({kind:'monster',id:q.id,title:q.title,date:q.scheduledDate,time:q.scheduledTime||'',endTime:'',overdue:q.scheduledDate<todayStr,done:false,obj:q});
    }else if(q.type==='monster'&&['running','paused'].includes(q.statusSesi)&&!seenMonster.has(q.id)){
      seenMonster.add(q.id);
      out.push({kind:'monster',id:q.id,title:q.title,date:todayStr,time:q.scheduledTime||'',endTime:'',overdue:false,done:false,obj:q});
    }else if(dlDate){
      if(upcomingOnly&&isAgendaTimePast(dlDate,dlTime,nowMs))return;
      out.push({kind:'deadline',id:q.id,title:q.title,date:dlDate,time:dlTime,endTime:'',overdue:dlDate<todayStr,done:false,obj:q});
    }
  });
  return sortAgendaItems(out).slice(0,limit);
}
// Mencatat ID event Google Calendar yang sengaja dihapus agar tidak ditarik ulang saat pullCalendarEvents().
function recordDeletedGcalId(gcalId){
  if(typeof gcalId!=='string'||!gcalId.trim())return;
  if(!Array.isArray(S.deletedGcalIds))S.deletedGcalIds=[];
  const clean=gcalId.trim().slice(0,256);
  if(!S.deletedGcalIds.includes(clean))S.deletedGcalIds.push(clean);
  if(S.deletedGcalIds.length>2000)S.deletedGcalIds=S.deletedGcalIds.slice(-2000);
}
// Mengembalikan semua Event dalam S.events yang tergabung dalam seri yang sama (via gcalRecurringEventId atau seriesId).
function getEventSeriesSiblings(ev){
  if(!ev)return[];
  const recId=ev.gcalRecurringEventId||'';
  const sid=ev.seriesId||ev.recurrence?.seriesId||'';
  if(!recId&&!sid)return[ev];
  return(S.events||[]).filter(x=>{
    if(!x)return false;
    if(recId&&(x.gcalRecurringEventId===recId||x.seriesId==='gcal-'+recId||x.recurrence?.seriesId==='gcal-'+recId))return true;
    if(sid&&(x.seriesId===sid||x.recurrence?.seriesId===sid))return true;
    return false;
  });
}
// Memeriksa apakah Event merupakan bagian dari jadwal berulang (BTLB recurrence atau Google Calendar recurringEventId).
function isEventRecurringSeries(ev){
  if(!ev)return false;
  if(ev.recurrence&&ev.recurrence.freq&&ev.recurrence.freq!=='none')return true;
  if(ev.gcalRecurringEventId)return true;
  if((ev.seriesId||ev.recurrence?.seriesId)&&getEventSeriesSiblings(ev).length>1)return true;
  return false;
}
// Menghitung durasi menit fokus yang wajar dari jam mulai & jam selesai Event.
function calcEventMonsterMinutes(ev){
  let mins=25;
  if(ev&&!ev.allDay&&ev.startTime&&ev.endTime&&(!ev.endDate||ev.endDate===ev.date)){
    const[sh,sm]=ev.startTime.split(':').map(Number);
    const[eh,em]=ev.endTime.split(':').map(Number);
    const diff=(eh*60+em)-(sh*60+sm);
    if(diff>=5&&diff<=180)mins=diff;
  }
  return mins;
}
// Mengonversi 1 kemunculan Event menjadi Monster dan menandainya untuk sinkronisasi Google Calendar.
function convertEventToMonsterSingle(eventId,occDate){
  const ev=(S.events||[]).find(x=>x.id===eventId);
  if(!ev)return null;
  const targetDate=occDate||ev.date;
  const mins=calcEventMonsterMinutes(ev);
  const isBtlbRec=Boolean(ev.recurrence&&ev.recurrence.freq&&ev.recurrence.freq!=='none');
  const mon={
    id:uid(),title:ev.title,note:ev.note||'',type:'monster',status:'belum',
    parentId:null,tautan:null,menit:mins,kesulitan:'easy',
    sisaDetik:0,waktuSelesai:0,waktuMulai:0,statusSesi:'idle',modeSesi:'countdown',
    done:false,paid:false,isLocked:false,aturanLama:false,items:[],
    scheduledDate:targetDate,scheduledTime:ev.allDay?'':(ev.startTime||''),
    reminderMinutes:ev.reminderMinutes!=null?ev.reminderMinutes:null,
    gcalEventId:isBtlbRec?null:(ev.gcalEventId||null),notifiedAt:null,
    needsCalendarSync:true,updatedAt:Date.now(),gcalUpdatedAt:ev.gcalUpdatedAt||null,
    recurrence:{freq:'none',daysOfWeek:[],dayOfMonth:null,until:'',seriesId:''},
    excludedDates:[]
  };
  if(typeof normQuest==='function')normQuest(mon);
  if(isBtlbRec){
    ev.excludedDates=[...new Set([...(Array.isArray(ev.excludedDates)?ev.excludedDates:[]),targetDate])].sort();
  }else{
    if(typeof cancelItemReminder==='function')cancelItemReminder(ev.id);
    S.events=(S.events||[]).filter(x=>x.id!==ev.id);
  }
  S.quests.unshift(mon);
  save();
  if(typeof scheduleItemReminder==='function')scheduleItemReminder(mon);
  if(typeof syncItemCalendarSafe==='function')syncItemCalendarSafe(mon,'sync');
  return mon;
}
// Mengonversi seluruh seri Event menjadi Monster dan menandai jadwal hasil konversi untuk sinkronisasi.
function convertEventToMonsterSeries(eventId){
  const ev=(S.events||[]).find(x=>x.id===eventId);
  if(!ev)return null;
  if(ev.recurrence&&ev.recurrence.freq&&ev.recurrence.freq!=='none'){
    return convertEventToMonster(eventId);
  }
  const siblings=getEventSeriesSiblings(ev);
  const sid=ev.seriesId||ev.recurrence?.seriesId||(ev.gcalRecurringEventId?'gcal-'+ev.gcalRecurringEventId:uid());
  const created=[];
  const siblingIds=new Set(siblings.map(s=>s.id));
  siblings.forEach(s=>{
    if(typeof cancelItemReminder==='function')cancelItemReminder(s.id);
    const mon={
      id:uid(),title:s.title,note:s.note||'',type:'monster',status:'belum',
      parentId:null,tautan:null,menit:calcEventMonsterMinutes(s),kesulitan:'easy',
      sisaDetik:0,waktuSelesai:0,waktuMulai:0,statusSesi:'idle',modeSesi:'countdown',
      done:false,paid:false,isLocked:false,aturanLama:false,items:[],
      scheduledDate:s.date,scheduledTime:s.allDay?'':(s.startTime||''),
      reminderMinutes:s.reminderMinutes!=null?s.reminderMinutes:null,
      gcalEventId:s.gcalEventId||null,gcalRecurringEventId:s.gcalRecurringEventId||'',seriesId:sid,notifiedAt:null,
      needsCalendarSync:true,updatedAt:Date.now(),gcalUpdatedAt:s.gcalUpdatedAt||null,
      recurrence:{freq:'none',daysOfWeek:[],dayOfMonth:null,until:'',seriesId:sid},
      excludedDates:Array.isArray(s.excludedDates)?[...s.excludedDates]:[]
    };
    if(typeof normQuest==='function')normQuest(mon);
    S.quests.unshift(mon);
    created.push(mon);
    if(typeof scheduleItemReminder==='function')scheduleItemReminder(mon);
    if(typeof syncItemCalendarSafe==='function')syncItemCalendarSafe(mon,'sync');
  });
  S.events=(S.events||[]).filter(x=>!siblingIds.has(x.id));
  save();
  return created[0]||null;
}
// Mengonversi Event menjadi Monster berulang sambil mempertahankan jadwal dan menandai perubahan kalender.
function convertEventToMonster(eventId){
  const ev=(S.events||[]).find(x=>x.id===eventId);
  if(!ev)return null;
  if(typeof cancelItemReminder==='function')cancelItemReminder(ev.id);
  let mins=25;
  if(!ev.allDay&&ev.startTime&&ev.endTime&&(!ev.endDate||ev.endDate===ev.date)){
    const[sh,sm]=ev.startTime.split(':').map(Number);
    const[eh,em]=ev.endTime.split(':').map(Number);
    const diff=(eh*60+em)-(sh*60+sm);
    if(diff>=5&&diff<=180)mins=diff;
  }
  const monId=uid();
  const evRec=ev.recurrence&&typeof ev.recurrence==='object'?ev.recurrence:{freq:'none',daysOfWeek:[],dayOfMonth:null,until:'',seriesId:''};
  const isRec=evRec.freq==='weekly'||evRec.freq==='monthly';
  const rec=isRec?{
    freq:evRec.freq,
    daysOfWeek:Array.isArray(evRec.daysOfWeek)?[...evRec.daysOfWeek]:[],
    dayOfMonth:evRec.dayOfMonth??null,
    until:evRec.until||'',
    seriesId:evRec.seriesId||monId
  }:{freq:'none',daysOfWeek:[],dayOfMonth:null,until:'',seriesId:''};
  const excludedDates=Array.isArray(ev.excludedDates)?[...new Set(ev.excludedDates)].sort():[];
  const firstDate=isRec&&excludedDates.includes(ev.date)?(nextEventOccurrence(ev,ev.date)||ev.date):ev.date;
  const mon={
    id:monId,title:ev.title,note:ev.note||'',type:'monster',status:'belum',
    parentId:null,tautan:null,menit:mins,kesulitan:'easy',
    sisaDetik:0,waktuSelesai:0,waktuMulai:0,statusSesi:'idle',modeSesi:'countdown',
    done:false,paid:false,isLocked:false,aturanLama:false,items:[],
    scheduledDate:firstDate,scheduledTime:ev.allDay?'':(ev.startTime||''),
    reminderMinutes:ev.reminderMinutes!=null?ev.reminderMinutes:null,
    gcalEventId:ev.gcalEventId||null,gcalRecurringEventId:ev.gcalRecurringEventId||'',seriesId:rec.seriesId||'',notifiedAt:null,
    needsCalendarSync:true,updatedAt:Date.now(),gcalUpdatedAt:ev.gcalUpdatedAt||null,
    recurrence:rec,excludedDates
  };
  if(typeof normQuest==='function')normQuest(mon);
  S.events=(S.events||[]).filter(x=>x.id!==ev.id);
  S.quests.unshift(mon);
  if(isRec)syncRecurringMonsters();
  save();
  if(typeof scheduleItemReminder==='function')scheduleItemReminder(mon);
  if(typeof syncItemCalendarSafe==='function')syncItemCalendarSafe(mon,'sync');
  return mon;
}
// Mengembalikan semua Monster dalam S.quests yang tergabung dalam seri yang sama.
function getMonsterSeriesSiblings(q){
  if(!q||q.type!=='monster')return[];
  const recId=q.gcalRecurringEventId||'';
  const sid=q.seriesId||q.recurrence?.seriesId||'';
  if(!recId&&!sid)return[q];
  return(S.quests||[]).filter(x=>{
    if(!x||x.type!=='monster')return false;
    if(recId&&(x.gcalRecurringEventId===recId||x.seriesId==='gcal-'+recId||x.recurrence?.seriesId==='gcal-'+recId))return true;
    if(sid&&(x.seriesId===sid||x.recurrence?.seriesId===sid))return true;
    return false;
  });
}
// Memeriksa apakah Monster merupakan bagian dari seri berulang.
function isMonsterRecurringSeries(q){
  if(!q||q.type!=='monster')return false;
  if(q.recurrence&&q.recurrence.freq&&q.recurrence.freq!=='none')return true;
  if((q.seriesId||q.recurrence?.seriesId||q.gcalRecurringEventId)&&getMonsterSeriesSiblings(q).length>1)return true;
  return false;
}
// Membentuk objek Event baru dari Monster terjadwal.
function buildEventFromMonster(q,occDate,overrideRec){
  const date=occDate||q.scheduledDate||today();
  const startTime=q.scheduledTime||'';
  const allDay=!startTime;
  let endTime='';
  if(!allDay){
    const[sh,sm]=startTime.split(':').map(Number);
    const dur=Number(q.menit!==undefined?q.menit:q.minutes)||25;
    const total=sh*60+sm+dur;
    if(total<1440){
      endTime=`${String(Math.floor(total/60)).padStart(2,'0')}:${String(total%60).padStart(2,'0')}`;
    }
  }
  const rec=overrideRec||{freq:'none',daysOfWeek:[],dayOfMonth:null,until:'',seriesId:''};
  return{
    id:uid(),
    title:String(q.title||'Event').slice(0,120),
    date,
    endDate:'',
    allDay,
    startTime,
    endTime,
    note:String(q.note||'').trim().slice(0,500),
    reminderMinutes:q.reminderMinutes!==undefined?q.reminderMinutes:null,
    recurrence:rec,
    seriesId:rec.seriesId||'',
    excludedDates:Array.isArray(q.excludedDates)?[...new Set(q.excludedDates)].sort():[],
    gcalEventId:q.gcalEventId||null,
    gcalRecurringEventId:q.gcalRecurringEventId||'',
    needsCalendarSync:true,
    updatedAt:Date.now(),
    gcalUpdatedAt:q.gcalUpdatedAt||null,
    notifiedAt:null,
    createdAt:Date.now()
  };
}
// Mengonversi hanya 1 instans Monster menjadi Event tunggal di S.events dan menghapus Monster tersebut dari S.quests.
function convertMonsterToEventSingle(questId,occDate){
  const q=Q(questId);
  if(!q||q.type!=='monster'||isProtectedMonster(q))return null;
  const targetDate=occDate||q.scheduledDate||today();
  const isRec=isMonsterRecurringSeries(q);
  const siblings=isRec?getMonsterSeriesSiblings(q):[q];
  const ev=buildEventFromMonster(q,targetDate,{freq:'none',daysOfWeek:[],dayOfMonth:null,until:'',seriesId:''});
  ev.excludedDates=[];
  if(isRec&&q.recurrence?.freq&&q.recurrence.freq!=='none'){
    ev.gcalEventId=null;
    ev.gcalRecurringEventId='';
  }
  if(isRec){
    siblings.forEach(x=>{
      if(x.id!==q.id){
        x.excludedDates=[...new Set([...(Array.isArray(x.excludedDates)?x.excludedDates:[]),targetDate])].sort();
      }
    });
  }
  if(typeof cancelItemReminder==='function')cancelItemReminder(q.id);
  const ancestors=leluhur(q);
  S.quests=S.quests.filter(x=>x.id!==q.id);
  ancestors.forEach(p=>{upd(p);if(p.type==='bos')payBosDiv(p)});
  if(typeof syncAll==='function'&&ancestors.length)syncAll(ancestors[0]);
  if(!Array.isArray(S.events))S.events=[];
  S.events.push(ev);
  save();
  if(typeof scheduleItemReminder==='function')scheduleItemReminder(ev);
  if(typeof syncItemCalendarSafe==='function')syncItemCalendarSafe(ev,'sync');
  return ev;
}
// Mengonversi seluruh instans Monster yang belum selesai/dicicil dalam satu seri menjadi Event di S.events.
function convertMonsterToEventSeries(questId){
  const q=Q(questId);
  if(!q||q.type!=='monster')return null;
  const siblings=getMonsterSeriesSiblings(q);
  const convertible=siblings.filter(x=>!isProtectedMonster(x));
  if(!convertible.length)return null;
  const isBtlbRec=Boolean(q.recurrence&&q.recurrence.freq&&q.recurrence.freq!=='none');
  const affectedParents=new Set();
  const created=[];
  if(!Array.isArray(S.events))S.events=[];
  if(isBtlbRec){
    const sorted=convertible.slice().sort((a,b)=>(a.scheduledDate||'').localeCompare(b.scheduledDate||''));
    const base=sorted[0];
    const sid=q.recurrence.seriesId||q.seriesId||q.id;
    const mergedEx=[...new Set(siblings.flatMap(x=>Array.isArray(x.excludedDates)?x.excludedDates:[]))].sort();
    const ev=buildEventFromMonster(base,base.scheduledDate,{...q.recurrence,seriesId:sid});
    ev.excludedDates=mergedEx;
    S.events.push(ev);
    created.push(ev);
  }else{
    convertible.forEach(m=>{
      const sid=m.seriesId||m.recurrence?.seriesId||(m.gcalRecurringEventId?'gcal-'+m.gcalRecurringEventId:'');
      const ev=buildEventFromMonster(m,m.scheduledDate,{freq:'none',daysOfWeek:[],dayOfMonth:null,until:'',seriesId:sid});
      S.events.push(ev);
      created.push(ev);
    });
  }
  const removeIds=new Set(convertible.map(x=>x.id));
  convertible.forEach(m=>{
    if(typeof cancelItemReminder==='function')cancelItemReminder(m.id);
    leluhur(m).forEach(p=>affectedParents.add(p));
  });
  S.quests=S.quests.filter(x=>!removeIds.has(x.id));
  affectedParents.forEach(p=>{upd(p);if(p.type==='bos')payBosDiv(p)});
  save();
  created.forEach(ev=>{
    if(typeof scheduleItemReminder==='function')scheduleItemReminder(ev);
    if(typeof syncItemCalendarSafe==='function')syncItemCalendarSafe(ev,'sync');
  });
  return created[0]||null;
}
// Mengedit satu Event atau occurrence dan menandai item lokal hasil edit untuk push Calendar.
function applyEventEditSingleDate(eventId,occDate,newData){
  const ev=(S.events||[]).find(x=>x.id===eventId);
  if(!ev)return null;
  const exDate=occDate||newData.date||ev.date;
  const isBtlbRec=Boolean(ev.recurrence&&ev.recurrence.freq&&ev.recurrence.freq!=='none');
  if(!isBtlbRec){
    ev.title=String(newData.title||ev.title).slice(0,120);
    ev.date=newData.date||exDate;
    ev.endDate=newData.endDate&&newData.endDate>=ev.date?newData.endDate:'';
    ev.allDay=!!newData.allDay;
    ev.startTime=ev.allDay?'':(newData.startTime||'');
    ev.endTime=ev.allDay?'':(newData.endTime||'');
    ev.note=String(newData.note||'').slice(0,500);
    ev.reminderMinutes=newData.reminderMinutes!==undefined?newData.reminderMinutes:ev.reminderMinutes;
    ev.notifiedAt=null;
    if(typeof markCalendarItemChanged==='function')markCalendarItemChanged(ev);
    save();
    if(typeof scheduleItemReminder==='function')scheduleItemReminder(ev);
    if(typeof syncItemCalendarSafe==='function')syncItemCalendarSafe(ev,'sync');
    return ev;
  }
  ev.excludedDates=[...new Set([...(Array.isArray(ev.excludedDates)?ev.excludedDates:[]),exDate])].sort();
  if(ev.date===exDate||typeof nextEventOccurrence==='function'){
    const nextOcc=typeof nextEventOccurrence==='function'?nextEventOccurrence(ev,today()):null;
    if(nextOcc){if(typeof scheduleItemReminder==='function')scheduleItemReminder(ev);}
    else{if(typeof cancelItemReminder==='function')cancelItemReminder(ev.id);}
  }
  const single={
    id:uid(),
    title:String(newData.title||ev.title).slice(0,120),
    date:newData.date||exDate,
    endDate:newData.endDate&&newData.endDate>=(newData.date||exDate)?newData.endDate:'',
    allDay:!!newData.allDay,
    startTime:newData.allDay?'':(newData.startTime||''),
    endTime:newData.allDay?'':(newData.endTime||''),
    note:String(newData.note||'').slice(0,500),
    reminderMinutes:newData.reminderMinutes!==undefined?newData.reminderMinutes:ev.reminderMinutes,
    recurrence:{freq:'none',daysOfWeek:[],dayOfMonth:null,until:'',seriesId:''},
    excludedDates:[],
    gcalEventId:null,
    gcalRecurringEventId:'',
    needsCalendarSync:true,
    updatedAt:Date.now(),
    gcalUpdatedAt:null,
    notifiedAt:null,
    createdAt:Date.now()
  };
  S.events.push(single);
  save();
  if(typeof scheduleItemReminder==='function')scheduleItemReminder(single);
  if(typeof syncItemCalendarSafe==='function')syncItemCalendarSafe(single,'sync');
  return single;
}
// Memperbarui seri Event berulang dan menandai setiap occurrence lokal untuk push Calendar.
function applyEventEditSeries(eventId,newData){
  const ev=(S.events||[]).find(x=>x.id===eventId);
  if(!ev)return null;
  const isBtlbRec=Boolean(ev.recurrence&&ev.recurrence.freq&&ev.recurrence.freq!=='none');
  const targets=isBtlbRec?[ev]:getEventSeriesSiblings(ev);
  targets.forEach(t=>{
    t.title=String(newData.title||t.title).slice(0,120);
    if(isBtlbRec&&newData.date&&(!newData.occDate||newData.date!==newData.occDate))t.date=newData.date;
    t.endDate=newData.endDate&&newData.endDate>=t.date?newData.endDate:'';
    t.allDay=!!newData.allDay;
    t.startTime=t.allDay?'':(newData.startTime||'');
    t.endTime=t.allDay?'':(newData.endTime||'');
    t.note=String(newData.note||'').slice(0,500);
    t.reminderMinutes=newData.reminderMinutes!==undefined?newData.reminderMinutes:t.reminderMinutes;
    if(isBtlbRec&&newData.recurrence)t.recurrence=newData.recurrence;
    t.notifiedAt=null;
    if(typeof markCalendarItemChanged==='function')markCalendarItemChanged(t);
    if(typeof scheduleItemReminder==='function')scheduleItemReminder(t);
    if(typeof syncItemCalendarSafe==='function')syncItemCalendarSafe(t,'sync');
  });
  save();
  return ev;
}
// Mengedit satu occurrence Monster berulang dan menandai Monster baru untuk push Calendar.
function applyMonsterEditSingleDate(questId,occDate,newData){
  const q=Q(questId);
  if(!q||q.type!=='monster')return null;
  const exDate=occDate||q.scheduledDate||newData.scheduledDate;
  const sid=q.recurrence?.seriesId;
  if(sid){
    S.quests.forEach(x=>{
      if(x&&x.type==='monster'&&x.recurrence?.seriesId===sid){
        x.excludedDates=[...new Set([...(Array.isArray(x.excludedDates)?x.excludedDates:[]),exDate])].sort();
      }
    });
  }
  const single={
    id:uid(),
    title:String(newData.title||q.title).slice(0,120),
    note:String(newData.note??q.note??'').slice(0,300),
    type:'monster',status:'belum',
    parentId:newData.parentId!==undefined?newData.parentId:(q.parentId||null),
    tautan:newData.tautan!==undefined?newData.tautan:(q.tautan?{...q.tautan}:null),
    menit:q.menit!==undefined?q.menit:(q.minutes||15),
    kesulitan:q.kesulitan!==undefined?q.kesulitan:(q.difficulty||'easy'),
    sisaDetik:0,waktuSelesai:0,waktuMulai:0,statusSesi:'idle',modeSesi:'countdown',
    done:false,paid:false,isLocked:false,aturanLama:false,items:[],
    deadline:newData.deadline!==undefined?newData.deadline:(q.deadline||''),
    scheduledDate:newData.scheduledDate||exDate,
    scheduledTime:newData.scheduledTime!==undefined?newData.scheduledTime:(q.scheduledTime||''),
    reminderMinutes:newData.reminderMinutes!==undefined?newData.reminderMinutes:q.reminderMinutes,
    gcalEventId:null,notifiedAt:null,
    needsCalendarSync:true,updatedAt:Date.now(),gcalUpdatedAt:null,
    recurrence:{freq:'none',daysOfWeek:[],dayOfMonth:null,until:'',seriesId:''},
    excludedDates:[]
  };
  if(typeof normQuest==='function')normQuest(single);
  if(sid&&q.scheduledDate===exDate){
    syncRecurringMonsters();
    const others=S.quests.filter(x=>x.id!==q.id&&x.type==='monster'&&x.recurrence?.seriesId===sid&&x.status!=='selesai'&&!x.done);
    if(others.length)delQuest(q.id);
    else if(typeof cancelItemReminder==='function')cancelItemReminder(q.id);
  }
  S.quests.unshift(single);
  save();
  if(typeof scheduleItemReminder==='function')scheduleItemReminder(single);
  if(typeof syncItemCalendarSafe==='function')syncItemCalendarSafe(single,'sync');
  return single;
}
// Memperbarui instans aktif seri Monster dan menandai perubahan jadwal untuk push Calendar.
function applyMonsterEditSeries(questId,newData){
  const q=Q(questId);
  if(!q||q.type!=='monster')return 0;
  const sid=q.recurrence?.seriesId;
  const targets=sid
    ?S.quests.filter(x=>x&&x.type==='monster'&&x.recurrence?.seriesId===sid&&x.status!=='selesai'&&!x.done)
    :[q];
  targets.forEach(t=>{
    if(newData.title)t.title=String(newData.title).slice(0,120);
    if(newData.note!==undefined)t.note=String(newData.note).slice(0,300);
    if(newData.scheduledTime!==undefined)t.scheduledTime=newData.scheduledTime;
    if(newData.reminderMinutes!==undefined)t.reminderMinutes=newData.reminderMinutes;
    if(newData.recurrence)t.recurrence={...newData.recurrence,seriesId:sid||t.id};
    t.notifiedAt=null;
    if(typeof markCalendarItemChanged==='function')markCalendarItemChanged(t);
    if(typeof normQuest==='function')normQuest(t);
    if(typeof scheduleItemReminder==='function')scheduleItemReminder(t);
    if(typeof syncItemCalendarSafe==='function')syncItemCalendarSafe(t,'sync');
  });
  syncRecurringMonsters();
  save();
  return targets.length;
}
// Menghapus hanya 1 tanggal kemunculan Event berulang (menambah excludedDates atau menghapus 1 instans GCal & mencatat deletedGcalIds).
function deleteEventSingleDate(eventId,occDate){
  const ev=(S.events||[]).find(x=>x.id===eventId);
  if(!ev)return false;
  const isBtlbRec=Boolean(ev.recurrence&&ev.recurrence.freq&&ev.recurrence.freq!=='none');
  if(isBtlbRec){
    if(!occDate)return false;
    ev.excludedDates=[...new Set([...(Array.isArray(ev.excludedDates)?ev.excludedDates:[]),occDate])].sort();
    const nextOcc=typeof nextEventOccurrence==='function'?nextEventOccurrence(ev,today()):null;
    if(nextOcc){if(typeof scheduleItemReminder==='function')scheduleItemReminder(ev);}
    else{if(typeof cancelItemReminder==='function')cancelItemReminder(ev.id);}
  }else{
    if(ev.gcalEventId)recordDeletedGcalId(ev.gcalEventId);
    if(typeof cancelItemReminder==='function')cancelItemReminder(ev.id);
    if(typeof syncItemCalendarSafe==='function')syncItemCalendarSafe(ev,'remove');
    S.events=(S.events||[]).filter(x=>x.id!==ev.id);
  }
  save();
  return true;
}
// Menghapus seluruh seri Event (BTLB recurrence maupun grup gcalRecurringEventId) beserta pengingat dan master/entri Google Calendar-nya.
function deleteEventSeries(eventId){
  const ev=(S.events||[]).find(x=>x.id===eventId);
  if(!ev)return false;
  const siblings=getEventSeriesSiblings(ev);
  const siblingIds=new Set(siblings.map(s=>s.id));
  const masterId=ev.gcalRecurringEventId||'';
  if(masterId){
    recordDeletedGcalId(masterId);
    if(typeof syncItemCalendarSafe==='function')syncItemCalendarSafe({gcalEventId:masterId},'remove');
  }
  siblings.forEach(s=>{
    if(typeof cancelItemReminder==='function')cancelItemReminder(s.id);
    if(s.gcalEventId){
      recordDeletedGcalId(s.gcalEventId);
      if(!masterId&&typeof syncItemCalendarSafe==='function')syncItemCalendarSafe(s,'remove');
    }
  });
  S.events=(S.events||[]).filter(x=>!siblingIds.has(x.id));
  save();
  return true;
}
// Menghapus hanya 1 tanggal kemunculan Monster berulang (menambah excludedDates & menghapus instans tanggal tersebut).
function deleteMonsterSingleDate(questId,occDate){
  const q=Q(questId);
  if(!q||q.type!=='monster')return false;
  const exDate=occDate||q.scheduledDate;
  const sid=q.recurrence?.seriesId;
  if(sid&&exDate){
    S.quests.forEach(x=>{
      if(x&&x.type==='monster'&&x.recurrence?.seriesId===sid){
        x.excludedDates=[...new Set([...(Array.isArray(x.excludedDates)?x.excludedDates:[]),exDate])].sort();
      }
    });
    syncRecurringMonsters();
    const others=S.quests.filter(x=>x.id!==q.id&&x.type==='monster'&&x.recurrence?.seriesId===sid&&x.status!=='selesai'&&!x.done);
    if(others.length)delQuest(q.id);
  }else{
    delQuest(q.id);
  }
  save();
  return true;
}
// Menghapus seluruh seri Monster berulang (instans aktif & mendatang beserta pengingat dan Google Calendar).
function deleteMonsterSeries(seriesId){
  if(!seriesId)return 0;
  const toDelete=S.quests.filter(x=>x&&x.type==='monster'&&x.recurrence?.seriesId===seriesId&&x.status!=='selesai'&&!x.done);
  toDelete.forEach(x=>delQuest(x.id));
  S.quests.forEach(x=>{
    if(x&&x.type==='monster'&&x.recurrence?.seriesId===seriesId){
      x.recurrence={freq:'none',daysOfWeek:[],dayOfMonth:null,until:'',seriesId:''};
    }
  });
  save();
  return toDelete.length;
}
// Memvalidasi tanggal dan jam Event (endDate tidak sebelum date; endTime opsional dan harus setelah startTime jika di hari yang sama).
function validateEventSchedule(d){
  const date=String(d?.date||'').trim();
  const endDate=String(d?.endDate||'').trim();
  if(endDate&&date&&endDate<date)return{ok:false,key:'ev_end_before_start',focus:'#ev_ed'};
  if(!d?.allDay){
    const startTime=String(d?.startTime||'').trim();
    const endTime=String(d?.endTime||'').trim();
    if((!endDate||endDate===date)&&endTime&&(!startTime||endTime<=startTime)){
      return{ok:false,key:'ev_etime_before_start',focus:'#ev_et'};
    }
  }
  return{ok:true};
}
// Menggeser jadwal Event atau quest/monster dan menandai perubahan lokal untuk push Calendar.
function shiftSchedule(kind,id,targetDay){
  const newDate=targetDay==='tmrw'?dayShift(today(),1):today();
  if(kind==='event'){
    const ev=(S.events||[]).find(x=>x.id===id);
    if(!ev)return false;
    ev.date=newDate;
    if(ev.endDate&&ev.endDate<newDate)ev.endDate=newDate;
    ev.notifiedAt=null;
    if(typeof markCalendarItemChanged==='function')markCalendarItemChanged(ev);
    save();
    if(typeof scheduleItemReminder==='function')scheduleItemReminder(ev);
    if(typeof syncItemCalendarSafe==='function')syncItemCalendarSafe(ev,'sync');
    toast(tx('cal_shifted',newDate));return true;
  }
  const q=Q(id);
  if(!q||q.type==='daily')return false;
  if(q.type==='monster'&&q.scheduledDate&&q.scheduledDate<newDate){q.scheduledDate=newDate;q.notifiedAt=null}
  if(q.deadline&&q.deadline.slice(0,10)<newDate){
    q.deadline=q.deadline.length>10?newDate+q.deadline.slice(10):newDate;
    q.notifiedAt=null;
  }else if(q.type==='monster'&&!q.scheduledDate&&!q.deadline){
    q.scheduledDate=newDate;
    q.notifiedAt=null;
  }
  if(typeof markCalendarItemChanged==='function'&&hasSyncableSchedule(q))markCalendarItemChanged(q);
  save();
  if(typeof scheduleItemReminder==='function')scheduleItemReminder(q);
  if(typeof syncItemCalendarSafe==='function')syncItemCalendarSafe(q,'sync');
  toast(tx('cal_shifted',newDate));return true;
}
// Menjalankan pencairan Koin Menunggu, evaluasi inflasi, evaluasi bonus menunggu, dan reset Daily saat ganti hari
function dailyReset(){
  const cair=prosesKoinMenunggu();
  const ev=evalMonday();
  const bns=evaluasiBonusMenunggu();
  const dq=S.quests.filter(q=>q.type==='daily'), L=dq.flatMap(q=>q.items);
  if(S.lastDaily&&today()>S.lastDaily&&L.length)S.dayLog[S.lastDaily]={t:L.length,d:L.filter(i=>i.done).length};
  const wsChanged=typeof AccountManager!=='undefined'&&AccountManager.evaluateWeeklyWs();
  const recCreated=syncRecurringMonsters()>0;
  if(!S.lastDaily){S.lastDaily=today();save(false,{skipCloudSync:true,preserveTimestamp:true});return ev||cair>0||bns||wsChanged||recCreated}
  if(today()<=S.lastDaily){
    let yCleared=false;
    if(S.dailyYesterday&&S.dailyYesterday.date!==prevDay(today())){S.dailyYesterday=null;yCleared=true}
    if(cair>0||bns||wsChanged||yCleared||recCreated)save(false,{skipCloudSync:true,preserveTimestamp:true});
    return ev||cair>0||bns||wsChanged||yCleared||recCreated;
  }
  // Simpan snapshot item Daily kemarin (H-1) sebelum direset agar tidak bisa klaim ganda
  const yDate=prevDay(today()), yItems={};
  if(S.lastDaily===yDate){
    L.forEach(i=>{
      if(i.done||i.paid||i.pri||i.sb||i.got!==undefined){
        yItems[i.id]={done:!!i.done,paid:!!i.paid,pri:!!i.pri,sb:!!i.sb,...(i.got!==undefined?{got:i.got}:{})};
      }
    });
  }
  S.dailyYesterday={date:yDate,items:yItems};
  // Rekam hanya hari terakhir yang dibuka; hari vakum tetap "tanpa data".
  dq.forEach(q=>{q.items.forEach(i=>{i.done=false;i.paid=false;i.pri=false;i.sb=false;delete i.got});q.status='belum'});
  // Jeda otomatis Monster running yang melewati pergantian hari tanpa memicu render().
  const todayStr=today(), nowMs=Date.now();
  (S.quests||[]).forEach(q=>{
    if(!q||q.type!=='monster'||q.statusSesi!=='running')return;
    const endAt=Number(q.waktuSelesai)||0;
    if(endAt>0){
      if(endAt<=nowMs){
        q.sisaDetik=Math.max(0,(endAt-nowMs)/1000);
        q.waktuSelesai=0;
        q.statusSesi='paused';
      }
    }else if(q.modeSesi==='countup'&&fokusMonsterId!==q.id){
      const started=Number(q.waktuMulai)||0;
      if(started>0){
        const dt=new Date(started);
        const startDay=`${dt.getFullYear()}-${String(dt.getMonth()+1).padStart(2,'0')}-${String(dt.getDate()).padStart(2,'0')}`;
        if(startDay<todayStr){
          q.sisaDetik=Math.min(MAXN,Math.max(0,(Number(q.sisaDetik)||0)+Math.max(0,(nowMs-started)/1000)));
          q.waktuMulai=0;
          q.waktuSelesai=0;
          q.statusSesi='paused';
        }
      }
    }
  });
  S.lastDaily=todayStr;homeDailyDay='today';save(false,{skipCloudSync:true,preserveTimestamp:true});return true} // rekaman hari ini baru dibuat saat Daily disentuh (syncTodayLog), bukan di sini
const lockedUntil=()=>ECO().gmLockUntil, locked=()=>Date.now()<lockedUntil(); // kunci kebijakan GM 14 hari
// Menghapus quest, melepas anak langsung menjadi mandiri tanpa mengubah status bayarnya, dan memperbarui seluruh leluhur hingga akar
function delQuest(id) {
  const q = typeof id === 'object' && id !== null ? id : Q(id);
  if (!q) return;
  if(typeof cancelItemReminder==='function')cancelItemReminder(q.id);
  if(typeof syncItemCalendarSafe==='function')syncItemCalendarSafe(q,'remove');
  const daftarLeluhur = leluhur(q);
  if (q.photoIds) dropPhotos(q.photoIds);
  for (const anak of anakDari(q.id)) {
    anak.parentId = null;
  }
  S.quests = S.quests.filter(x => x.id !== q.id);
  if (q.type === 'bos' || q.type === 'mini') {
    for (const list of [S.chapters, S.labos, S.labosArchive]) {
      if (!Array.isArray(list)) continue;
      for (const ch of list) {
        if (!ch) continue;
        if (Array.isArray(ch.bosIds)) ch.bosIds = ch.bosIds.filter(x => x !== q.id);
        if (Array.isArray(ch.miniBosIds)) ch.miniBosIds = ch.miniBosIds.filter(x => x !== q.id);
      }
    }
  }
  for (const induk of daftarLeluhur) {
    upd(induk);
    if (induk.type === 'bos') payBosDiv(induk);
  }
  if (q.type === 'daily') syncTodayLog();
}
// Mempertahankan Monster yang sudah selesai/dicicil saat subtree wadah dihapus.
function isProtectedMonster(q){
  return Boolean(q&&q.type==='monster'&&(
    q.status==='selesai'||Boolean(q.doneAt)||q.done===true||q.paid===true||q.isLocked===true||
    (q.statusSesi&&q.statusSesi!=='idle')||(q.akumulasiDetik||0)>0
  ));
}
// Menghapus satu wadah saja dan melepas semua anak langsungnya menjadi quest mandiri.
function deleteContainerOnly(id){
  const q=Q(id);
  if(!q||!['bos','mini','elite'].includes(q.type))return false;
  const childIds=anakDari(q.id).map(child=>child.id);
  delQuest(q);
  childIds.forEach(childId=>{const child=Q(childId);if(child)child.parentId=''});
  return true;
}
// Menghapus wadah beserta subtree-nya, mempertahankan Monster terlindungi sebagai quest mandiri.
function deleteContainerAndChildren(id){
  const root=Q(id);
  if(!root||!['bos','mini','elite'].includes(root.type))return false;
  const descendants=[],visited=new Set([root.id]);
  const collect=(parentId,depth)=>{
    anakDari(parentId).forEach(child=>{
      if(!child||visited.has(child.id))return;
      visited.add(child.id);
      descendants.push({quest:child,depth});
      collect(child.id,depth+1);
    });
  };
  collect(root.id,1);
  const protectedMonsters=descendants.filter(entry=>isProtectedMonster(entry.quest));
  protectedMonsters.forEach(({quest})=>{quest.parentId=''});
  descendants.filter(entry=>!isProtectedMonster(entry.quest))
    .sort((a,b)=>b.depth-a.depth)
    .forEach(({quest})=>delQuest(quest));
  delQuest(root);
  return true;
}
function commit(){save();render();askNext()}
// Mengecek apakah modal form sedang terbuka atau fokus pengguna berada di elemen input/select/textarea.
function isModalOrInputActive(){
  const dlgOpen=typeof document!=='undefined'&&Boolean(document.getElementById('dlg')?.open);
  const fsOpen=(typeof fs!=='undefined'&&Boolean(fs))||(typeof window!=='undefined'&&Boolean(window.fs));
  const activeTag=typeof document!=='undefined'?String(document.activeElement?.tagName||'').toUpperCase():'';
  const inputFocused=['INPUT','SELECT','TEXTAREA'].includes(activeTag);
  return fsOpen||dlgOpen||inputFocused;
}
let homeDailyDay='today', qTab='list', calMo=new Date().getMonth(), calYr=new Date().getFullYear(), calSel=today();
function resetUI(){
  resetPhotoUrls();clearTimeout(qSearchTimer);clearTimeout(nSearchTimer);qSearchTimer=0;nSearchTimer=0;
  open.clear();if(typeof navStack!=='undefined')navStack.length=0;fokusMonsterId=null;doneOpen=null;ask=[];curQ=null;qSearch='';nSearch='';nTagFs.clear();nTagDraft=null;shTab='etalase';bioOpen=false;pcq='';cbDay=0;questLim=PAGE;doneLim=PAGE;nLim=PAGE;lbd=null;homeDailyDay='today';qTab='list';calMo=new Date().getMonth();calYr=new Date().getFullYear();calSel=today();aturS.clear();fsClear()} // bersihkan state tampilan setelah data diganti
function leave(){qSearch='';nSearch='';questLim=PAGE;doneLim=PAGE;nLim=PAGE} // kata kunci cari direset saat pindah ke Beranda atau menu lain
// Memperbarui draf nama/menit hadiah dan pratinjau harga tanpa merender ulang input yang sedang diketik.
function updateGmShopDraft(el){
  if(!draft||!Array.isArray(draft.shop)||locked())return;
  const index=Number(el.dataset.n),item=draft.shop[index];
  if(!Number.isInteger(index)||!item)return;
  if(el.dataset.a==='sn'){
    item.name=el.value;
    return;
  }
  if(el.dataset.a!=='sp')return;
  item.minutes=el.value;
  const R=defaultRules(),raw=Number(item.minutes),minutes=Math.round(raw),kurs=clampN(Math.round(+draft.kurs)||ECO().kursGM,R.minKurs,R.maxKurs);
  const valid=String(item.minutes).trim()!==''&&Number.isInteger(raw)&&minutes>=1&&minutes<=R.maxShopMinutes;
  const price=valid?Economy.hargaItemShop(minutes,kurs,0).hargaDasar:0;
  const preview=el.closest('.gmr')?.querySelector('[data-shop-preview]');
  if(preview)preview.textContent=valid?`${tx('s_min',minutes)} · ${tx('s_price',price)}`:'';
}
// Memvalidasi dan menyimpan pengaturan GM langsung dengan kunci 14 hari tanpa pendingGmConfig
function gmSave(){
  if(!draft||!Array.isArray(draft.shop))return;
  document.querySelectorAll('.gmr [data-a="sn"],.gmr [data-a="sp"]').forEach(el=>{
    const item=draft.shop[Number(el.dataset.n)];
    if(item)item[el.dataset.a==='sn'?'name':'minutes']=el.value;
  });
  const R=defaultRules();
  const bad=v=>{const n=Number(v);return String(v??'').trim()===''||!Number.isInteger(n)||n<1||n>R.maxShopMinutes};
  if(draft.shop.some(x=>!x.name.trim())){toast(tx('gm_noname'));return}
  if(draft.shop.some(x=>bad(x.minutes))){toast(tx('gm_minerr'));return}
  const kursGM=clampN(Math.round(+draft.kurs)||R.defaultKurs,R.minKurs,R.maxKurs), shop=draft.shop.map(x=>({id:x.id,name:x.name.trim(),minutes:+x.minutes})), E=ECO(), base={kursGM:E.kursGM,shop:S.shop};
  if(JSON.stringify([kursGM,shop])===JSON.stringify([base.kursGM,base.shop.map(x=>({id:x.id,name:x.name,minutes:x.minutes}))])){toast(tx('gm_nochg'));return}
  askConfirm(tx('gm_conf',R.gmLockDays),()=>{const G=ECO();G.kursGM=kursGM;S.shop=shop.map(x=>({...x}));G.gmLockUntil=Date.now()+R.gmLockDays*864e5;S.rules.changedAt=Date.now();draft=null;toast(tx('gm_saved'));commit()})}

/* ===== 8. TAMPILAN: tiap menu satu fungsi (menu bawah: Quest, Shop, Perjalanan, Profil, Pengaturan) ===== */
