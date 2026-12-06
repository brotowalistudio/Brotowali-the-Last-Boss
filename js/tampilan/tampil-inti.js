// @tugas: Perenderan inti layar penuh, Beranda, navigasi, dan indikator cadangan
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
    const FV={notes:vFsNotes,ritual:vFsRitual,labos:vFsLabos,relik:vFsRelik,quest:vFsQuest,prof:vFsProf,pcat:vFsPcat,pview:vFsPview,pedit:vFsPedit,picon:vFsPicon,pfrows:vFsPfrows};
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
// Merender halaman Beranda berisi ritual harian, fokus Bos berjalan, dan daftar Monster cepat
function vHome(){
  const old=bkDue()&&!bkHide;
  const bk=old?`<div class="c" role="status"><p class="note" style="margin-top:0">${tx('d_rem',bkAge())}</p><div class="acts"><button type="button" class="b s" data-a="bkx">${tx('bk_later')}</button><button type="button" class="b s p" data-a="bkgo">${tx('bk_go')}</button></div></div>`:'';
  const lastN=S.notes.reduce((a,x)=>!a||x.t>a.t?x:a,null);
  const zl=`<button type="button" class="c hcard hpet pet-btn" data-a="petc" aria-label="${esc(tx('pet_a'))}">${Pet.markup()}</button>`;
  const zr=`<button type="button" class="c hcard" data-a="to_notes" aria-label="${esc(tx('jt_catatan'))}"><span class="hch">${ico('pen')}<b>${tx('hn_note')}</b>${S.notes.length>0?`<span class="bdg">${S.notes.length}</span>`:''}</span>`
    +(lastN?`<span class="hcb">${esc(lastN.text)}</span><span class="hcf">${fmt(lastN.t)}</span>`
    :`<span class="hcb" style="color:var(--mut)">${tx('n_ph')}</span><span class="hcf"><b style="color:var(--pri)">+ ${tx('j_write')}</b></span>`)+`</button>`;
  const z1=`<div class="htop2">${zl}${zr}</div>`;
  const ds=S.quests.filter(q=>q.type==='daily'), all=ds.flatMap(q=>q.items), dn=all.filter(i=>i.done).length, pr=prio(), sn=stNote();
  const z2=`<section class="c"><div class="zt"><h3>${tx('hz_daily')}</h3>${all.length?`<small>${dn}/${all.length}</small>`:''}</div>${sn}`
    +(ds.length?ds.map(q=>(ds.length>1?`<b class="sub">${esc(q.title)}</b>`:'')+(q.items.length?q.items.map(it=>dRow(q,it,pr)).join(''):`<p class="note">${tx('hz_noit')}</p><button type="button" class="b s" data-a="toq" data-f="daily" data-q="${q.id}">${tx('hz_open')}</button>`)).join('')
    :`<p class="note">${tx('hz_nod')}</p><button type="button" class="b s p" data-a="newd">${tx('hz_newd')}</button>`)+`</section>`;
  const isMonsterDone=m=>typeof m.done==='boolean'?m.done:m.status==='selesai';
  const bo=S.quests.filter(q=>q.type==='bos'&&q.status!=='selesai').sort((a,b)=>(b.status==='berjalan'?1:0)-(a.status==='berjalan'?1:0)||(b.tautan?1:0)-(a.tautan?1:0))[0];
  let z3=`<section class="c"><div class="zt"><h3>${tx('hz_boss')}</h3>`;
  if(bo){
    const[pn,pt]=prog(bo), tt=tautanInfo(bo);
    const steps=S.quests.filter(m=>m.type==='monster'&&!isMonsterDone(m)&&leluhur(m).some(a=>a.id===bo.id)).slice(0,3);
    z3+=`<button type="button" class="b s" data-a="toq" data-f="bos" data-q="${bo.id}">${tx('hz_open')}</button></div><b class="bt">${tt?`<span class="lbm" title="${esc(tt.label)}">${tt.icon}</span>`:''}${esc(bo.title)}</b> <small>${tx('q_prog',pn,pt,pt?Math.round(pn/pt*100):0)}</small><div class="bar"><i style="width:${pt?pn/pt*100:0}%"></i></div>${photoView(bo.photoIds)}`
      +(steps.length?`<h4 class="sub">${tx('hz_next')}</h4>`+steps.map(m=>`<label class="ck"><input type="checkbox" data-a="chk" data-q="${m.id}"><span>${esc(m.title)}</span><small class="tg">${m.minutes||15}${tx('d_min')}</small></label>`).join(''):`<p class="note">${tx(pt?'hz_nost':'hz_nost0')}</p>`)+`</section>`;
  }else{
    z3+=`</div><p class="note">${tx('hz_nob')}</p><button type="button" class="b s p" data-a="newb">${tx('hz_newb')}</button></section>`;
  }
  const mandiri=S.quests.filter(m=>m.type==='monster'&&!m.parentId&&!isMonsterDone(m)).slice(0,5);
  const z4=`<section class="c"><div class="zt"><h3>${tx('hz_monster')}</h3><button type="button" class="b s p" data-a="newm">${tx('hz_newm')}</button></div>`
    +(mandiri.length?mandiri.map(m=>`<label class="ck"><input type="checkbox" data-a="chk" data-q="${m.id}"><span>${esc(m.title)}</span><small class="tg">${m.minutes||15}${tx('d_min')}</small></label>`).join(''):`<p class="note">${tx('hz_nomon')}</p>`)+`</section>`;
  return '<div class="home">'+escBar()+bk+z1+z2+z3+z4+'</div>'}

/* ===== LABOS & LAYAR PENUH BERTINGKAT (fs + fsStack): menggantikan <dialog> untuk form LABOS, Quest, Catatan, dan seluruh alur Profil ===== */
