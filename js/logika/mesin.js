// @tugas: Logika quest, ekonomi, status, dan reset harian aplikasi
const Q=id=>S.quests.find(q=>q.id===id);
let tt;function toast(m){const t=$('#toast');t.textContent=m;t.classList.add('on');clearTimeout(tt);tt=setTimeout(()=>t.classList.remove('on'),1800)}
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
// Mengembalikan info tautan emosional quest (Mini Bos dalam Bos mewarisi tampilan induknya)
function tautanInfo(q){
  if(!q)return null;
  const src=(q.type==='mini'&&q.parentId)?Q(q.parentId):q;
  const t=src?.tautan;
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
function addCoins(n,why){S.coins=Math.min(MAXN,Math.max(0,S.coins+n));S.coinLog.unshift({t:Date.now(),n,why});S.coinLog.length=Math.min(S.coinLog.length,LOG_MAX)}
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
    if (selesai || q.paid) q.isLocked = true;
    if (!selesai) {
      delete q.doneAt;
      delete q.selesai;
    }
  }
}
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
  const R=defaultRules();
  return pakaiAturanLama
    ?clampN(Math.round(totalDasar*0.2),20,R.maxMiniBonus)
    :Math.min(R.maxMiniBonus,Math.round(totalDasar*0.15));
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
/* ===== 7b. EKONOMI: nilai item, bonus, streak, escrow, harga Shop, inflasi mingguan ===== */
const DIF={easy:1,medium:1.5,hard:2}, ECO=()=>S.economy;
const hq=q=>{const t=q.items.length;return t>=3?Math.max(1,Math.floor(t*.3)):Math.floor(t*.3)}; // kuota item Sulit per Bos/Mini Bos (maks 30%)
function mult(q,it){if(it.difficulty!=='hard')return DIF[it.difficulty]||1;let n=0;for(const x of q.items)if(x.difficulty==='hard'&&++n&&x===it)return n<=hq(q)?2:1.5;return 1.5} // Sulit melebihi kuota dihitung Sedang
const koinItem=(q,it)=>Math.round(clampN((it.minutes||15)*mult(q,it),5,90));
// Memeriksa apakah quest q atau salah satu leluhurnya di pohon hierarki sedang terkunci
const isLk=q=>!!(q&&(q.isLocked||leluhur(q).some(p=>p.isLocked)));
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
  // Membayar quest Monster tuntas sekali tanpa plafon harian atau ledger sementara
function payMonster(q) {
  if (!q || q.type !== 'monster' || q.done !== true || q.paid) return;
  const wadah = q.parentId
    ? S.quests.filter(k => k.type === 'monster' && k.parentId === q.parentId)
    : S.quests.filter(k => k.type === 'monster' && !k.parentId);
  const payload = wadah.map(m => ({ ...m, minutes: m.minutes || 15, menit: m.minutes || 15, difficulty: m.difficulty || 'easy', kesulitan: m.difficulty || 'easy' }));
  const hasil = (typeof Economy !== 'undefined' && Economy && typeof Economy.tentukanPengali === 'function')
    ? Economy.tentukanPengali(payload)
    : [];
  const idx = wadah.findIndex(m => m.id === q.id);
  const info = idx >= 0 ? hasil[idx] : null;
  const dalamKuota = info ? info.dalamKuota !== false : true;
  const mnt = Number(q.minutes) || 15;
  const dif = ['easy', 'medium', 'hard'].includes(q.difficulty) ? q.difficulty : 'easy';
  const koin = (typeof Economy !== 'undefined' && Economy && typeof Economy.koinMonster === 'function')
    ? Economy.koinMonster(mnt, dif, dalamKuota)
    : koinItem(q, { minutes: mnt, difficulty: dif });
  q.paid = true;
  earn(koin, q.title, mnt);
  if (koin > 0) toast('+' + koin + ' ' + tx('coin_u'));
}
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
// Menandai quest non-Daily selesai dengan tanggal selesai serta antrean bonus dan refleksi
function done(x) {
  if (!x || x.type === 'daily') return;
  x.doneAt = Date.now();
  x.selesai = today();
  Pet.markProud();
  if (x.type === 'mini' && !x.bonusState) {
    const b = hitungBonusMini(x);
    x.bonus = b;
    if (b > 0) {
      x.bonusState = 'pending';
      x.bonusStatus = 'menunggu';
      x.bonusAmount = b;
    }
  }
  if (x.type === 'bos') payBosDiv(x);
  if (x.type !== 'monster' && (x.type === 'bos' || x.bonusState === 'pending' || !Q(x.parentId))) {
    if (!ask.includes(x.id)) ask.push(x.id);
  }
}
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
