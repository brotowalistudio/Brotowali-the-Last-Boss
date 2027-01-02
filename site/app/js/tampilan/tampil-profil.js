// @tugas: Tampilan catatan layar penuh dan halaman Profil pengguna
// Membuat cuplikan ringkas catatan panjang — input: text — mengembalikan string atau null bila pendek.
function notePreview(text){
  const lines=text.split('\n');
  if(lines.length<=4&&text.length<=240)return null;
  let prev=lines.slice(0,4).join('\n');
  if(prev.length>240){
    prev=prev.slice(0,240);
    const cut=Math.max(prev.lastIndexOf(' '),prev.lastIndexOf('\n'));
    if(cut>140)prev=prev.slice(0,cut);
  }
  return prev.trimEnd()+'…';
}
// Merender daftar catatan di luar form dengan penyaringan multi-label suasana hati dan pencarian teks.
function vNotesList(){
  const term=nSearch.trim().toLowerCase(), list=S.notes.filter(x=>{
    const matchTag=nTagFs.size===0||[...nTagFs].some(k=>k==='unlabeled'?(!Array.isArray(x.tags)||x.tags.length===0):(Array.isArray(x.tags)&&x.tags.includes(k)));
    return matchTag&&(!term||x.text.toLowerCase().includes(term));
  }).sort((a,b)=>(Number(b.t)||0)-(Number(a.t)||0));
  if(!list.length)return '<p class="empty">'+tx(term||nTagFs.size>0?'n_nores':'n_empty')+'</p>';
  return list.slice(0,nLim).map(x=>{
    const prev=notePreview(x.text);
    const body=prev===null?`<p class="nt">${esc(x.text)}</p>`:`<details class="note-fold"${term&&!prev.toLowerCase().includes(term)?' open':''}><summary><span class="nt nt-prev">${esc(prev)}</span><span class="note-fold-btn"><span class="nt-more">${tx('p_more')}</span><span class="nt-less">${tx('p_less')}</span></span></summary><p class="nt">${esc(x.text)}</p></details>`;
    return `<div class="c note-card"><div class="row2"><small>${fmt(x.t)}</small></div>${noteBadges(x)}${body}${photoView(x.photoIds)}
    <div class="acts"><button type="button" class="b s" data-a="edn" data-i="${x.id}">${tx('edit')}</button><button type="button" class="b s b-danger-ghost" data-a="deln" data-i="${x.id}">${tx('del')}</button></div></div>`;
  }).join('')
    +(list.length>nLim?`<button type="button" class="b s" data-a="nmore" style="width:100%;margin:4px 0 8px">${tx('show_more',list.length-nLim)}</button>`:'');
}
// Merender form catatan layar penuh dengan chip multi-pilih 10 suasana hati dan daftar catatan.
function vFsNotes(){
  const selTags=Array.isArray(nd.tags)?nd.tags:[];
  const hasHeavyMood=selTags.some(t=>['tertekan','sedih','kosong'].includes(t));
  const moodPicker=`<details class="info-fold mood-fold"${selTags.length?' open':''}><summary>${tx('n_mood_lbl')}${selTags.length?` (${selTags.length})`:''}</summary><div class="info-fold-body"><div class="mood-chips" role="group" aria-label="${esc(tx('n_mood_lbl'))}">${NOTE_MOODS.map(k=>{const on=selTags.includes(k);return `<button type="button" class="b s mood-chip${on?' on':''}" data-a="ntog" data-k="${k}" aria-pressed="${on}">${tx('n_'+k)}</button>`}).join('')}</div></div></details>`;
  const html=`<div class="fsb"><button type="button" class="b s fs-close-l" data-a="fsx" aria-label="${esc(tx('fs_back'))}">←</button><h2>${tx('jt_catatan')} <button type="button" class="b s" data-a="tutq" data-k="notes" aria-label="?">?</button></h2></div>
    <div class="c note-compose"><textarea id="nt" rows="3" maxlength="50000" placeholder="${esc(tx('n_ph'))}">${esc(nd.text)}</textarea>
    ${moodPicker}
    ${hasHeavyMood?`<p class="note n-support">${tx('n_support_note')}</p>`:''}
    <div class="note-toolbar">${photoEditor('note-new',nd.photoIds)}<button type="button" class="b p push" data-a="addn">${tx('n_save')}</button></div></div>
    <h3 class="sub">${tx('n_list')}</h3>
    <div class="q-tools"><div class="srch"><input type="text" id="ns" maxlength="60" value="${esc(nSearch)}" placeholder="${esc(tx('n_search'))}" aria-label="${esc(tx('n_search'))}" autocomplete="off"><button type="button" class="x" id="nsx" data-a="nsx" aria-label="${esc(tx('q_clear'))}" ${nSearch?'':'hidden'}>✕</button></div>${noteFilterBar()}</div>
    <div id="nl">${vNotesList()}</div>`;
  return html;
}

/* ===== 10. PROFIL (2-kolom ringkas + 5 kartu 2-baris: ketuk kartu untuk melihat lengkap atau mengedit) ===== */
const PF_G={ // konfigurasi 5 bagian Profil: judul, ikon kartu, ikon bawaan item, dan pembuat 1 baris ringkasan
  characteristics:['p_char','brain','brain',c=>[c.icon,c.title]],
  skills:['p_skn','award','award',s=>[s.icon,`${s.name} · ${tx('lv_'+LV.indexOf(s.level))}`]],
  personality:['p_pers','sparkles','sparkles',p=>[p.icon||DI.personality,[p.label,p.value].filter(Boolean).join(': ')]],
  hobbies:['p_hob','palette','palette',h=>[h.icon||DI.hobbies,h.name]],
  learning:['p_lrn','book','book',l=>[l.icon||DI.learning,`${l.topic} (${tx('ls_'+l.status)})`]]};
// Merender halaman Profil dengan kartu identitas, statistik, dan 5 baris kategori ringkas (1-2 baris)
function vProfile(){
  const P=S.profile, bos=S.quests.filter(q=>q.type==='bos'&&(q.done===true||q.doneAt>0||q.status==='selesai')).length;
  const card=g=>{const[tk,ic,,fn]=PF_G[g], L=P[g], cnt=L.length;
    const summary=cnt>0?`<div class="pcs-line">${L.slice(0,3).map(fn).map(([,t])=>esc(t)).join(' · ')}${cnt>3?` (+${cnt-3})`:''}</div>`:'';
    return `<button type="button" class="pc" data-a="pcat" data-g="${g}"><div class="pch">${ico(ic)}<b>${tx(tk)}</b><span class="bdg">${cnt}</span><span class="pc-arr" aria-hidden="true">›</span></div>${summary}</button>`};
  const init=(P.name||'').trim()?P.name.trim().split(/\s+/).slice(0,2).map(w=>w[0]).join('').toUpperCase():'';
  const mode=['google','pet','initial'].includes(P.avatarMode)?P.avatarMode:'google';
  const gUrl=(S.ownerUid&&typeof S.account?.avatarUrl==='string'&&/^https:\/\//i.test(S.account.avatarUrl))?S.account.avatarUrl:'';
  const petSvg=(typeof Pet!=='undefined'&&typeof Pet.avatarMarkup==='function')?Pet.avatarMarkup():'';
  const initHtml=init?`<span class="pf-init">${esc(init)}</span>`:`<span class="pf-ico">${ico('sparkles')}</span>`;
  const avatarHtml=(mode==='google'&&gUrl)
    ?`<img class="pf-gimg" src="${esc(gUrl)}" alt="" referrerpolicy="no-referrer" onerror="this.hidden=true;if(this.nextElementSibling)this.nextElementSibling.hidden=false"><span class="pf-fb" hidden>${petSvg||initHtml}</span>`
    :mode==='initial'?initHtml:(petSvg||initHtml);
  return `<div class="c pf-card"><div class="pf-card-top"><div class="pf-head"><div class="pf-avatar">${avatarHtml}</div><div class="pf-info"><div class="pf-head-row"><b class="nm">${esc(P.name||tx('p_noname'))}</b><button type="button" class="b s" data-a="edp" style="flex:none">${tx('p_editp')}</button></div>
    <p class="note bio${bioOpen?' open':''}" id="bio">${esc(P.bio||tx('p_nobio'))}</p><button type="button" class="b s" id="biox" data-a="biog" style="margin-top:6px" hidden>${tx(bioOpen?'p_less':'p_more')}</button></div></div></div>
    <div class="pf-stats-row"><span><b>${S.coins}</b><small>${tx('p_coins')}</small></span><span><b>${bos}</b><small>${tx('p_bosn')}</small></span><span><b>${P.skills.length}</b><small>${tx('p_sks')}</small></span></div></div>
    <div class="pf-group">${['characteristics','skills','personality','hobbies','learning'].map(card).join('')}</div>`;
}
function vFsProf(){ // edit Nama dan Bio karakter (layar penuh)
  const curAv=['google','pet','initial'].includes(fs.avatarMode)?fs.avatarMode:(['google','pet','initial'].includes(S.profile.avatarMode)?S.profile.avatarMode:'google');
  const hasG=!!(S.ownerUid&&S.account?.avatarUrl);
  return `<form id="fsf" novalidate autocomplete="off"><div class="fsb"><h2>${tx('p_editp')}</h2></div>
    <fieldset class="pf-av-pick"><legend>${tx('p_av_lbl')}</legend>
      <label class="pf-av-opt"><input type="radio" name="avatarMode" value="google"${curAv==='google'?' checked':''}><span>${tx('p_av_google')}</span></label>
      <label class="pf-av-opt"><input type="radio" name="avatarMode" value="pet"${curAv==='pet'?' checked':''}><span>${tx('p_av_pet')}</span></label>
      <label class="pf-av-opt"><input type="radio" name="avatarMode" value="initial"${curAv==='initial'?' checked':''}><span>${tx('p_av_init')}</span></label>
    </fieldset>${hasG?'':`<p class="note">${tx('p_av_google_hint')}</p>`}
    <label for="pn">${tx('p_name')}</label><input type="text" id="pn" name="n" maxlength="40" value="${esc(fs.name)}">
    <label for="pb">${tx('p_bio')}</label><textarea id="pb" name="b" rows="4" maxlength="2000">${esc(fs.bio)}</textarea>
    <div class="fsa fsa-acts"><button type="button" class="b" data-a="fsx">${tx('cancel')}</button><button class="b p">${tx('save')}</button></div></form>`}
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
  return `<div class="fsb">${ico(ic)}<h2>${tx(tk)}</h2><button type="button" class="b s p fn" data-a="${isCS?'addp':'edr'}" data-g="${g}">${tx(isCS?'p_add':'edit')}</button></div>
    <div class="srch" style="margin-top:10px"><input type="text" id="pcs" maxlength="40" value="${esc(pcq)}" placeholder="${esc(tx('p_search'))}" aria-label="${esc(tx('p_search'))}" autocomplete="off"><button type="button" class="x" id="pcsx" data-a="pcsx" aria-label="${esc(tx('q_clear'))}" ${pcq?'':'hidden'}>✕</button></div>
    <div class="pls" id="pcl">${pcatList(g,pcq)}</div>
    <div class="fsa fsa-back"><button type="button" class="b" data-a="fsx">${tx('fs_back')}</button></div>`}
function openPview(g,id){fsShow({k:'pview',g,id})}
function vFsPview(){ // tampilan lengkap 1 item Karakteristik atau Keahlian (layar penuh)
  const{g,id}=fs, r=S.profile[g].find(x=>x.id===id);if(!r)return `<div class="fsb"></div><div class="fsa fsa-back"><button type="button" class="b" data-a="fsx">${tx('fs_back')}</button></div>`;
  const isS=g==='skills';
  return `<div class="fsb"><h2>${tx(isS?'p_skn':'p_char')}</h2></div>
    <div class="vw">${ico(r.icon)}<h2>${esc(isS?r.name:r.title)}</h2>`
    +(isS?`<span class="t selesai">${tx('lv_'+LV.indexOf(r.level))}</span><p class="nt">${esc(r.desc||tx('p_nodesc'))}</p>`
    :`<h3 class="sub">${tx('p_traits')}</h3>`+(r.traits.length?`<ul class="tl">${r.traits.map(t=>`<li>${esc(t)}</li>`).join('')}</ul>`:`<p class="note">${tx('p_notr')}</p>`))
    +`</div><div class="fsa fsa-pview"><button type="button" class="b" data-a="fsx">${tx('fs_back')}</button><button type="button" class="b b-danger-ghost" style="margin-left:auto" data-a="delp" data-g="${g}" data-i="${id}">${tx('del')}</button><button type="button" class="b p" data-a="edpi" data-g="${g}" data-i="${id}">${tx('edit')}</button></div>`}
function openPedit(g,id){ // buka layar penuh tambah/ubah Karakteristik atau Keahlian
  const isS=g==='skills', r=id&&S.profile[g].find(x=>x.id===id);
  fsShow({k:'pedit',g,id:r?r.id:null,icon:r?r.icon:PF_G[g][2],title:r?(isS?r.name:r.title):'',level:r&&isS?r.level:'Pemula',desc:r&&isS?r.desc:'',traits:r&&!isS?[...r.traits]:[],traitDraft:''})}
function vFsPedit(){ // form tambah/ubah Karakteristik atau Keahlian (layar penuh)
  const{g,id,icon,title,level,desc,traits,traitDraft}=fs, isS=g==='skills';
  const hd=tx(id?(isS?'p_editsk':'p_editc'):(isS?'p_newsk':'p_newc'));
  return `<form id="fsf" novalidate autocomplete="off"><div class="fsb"><h2>${hd}</h2></div>
    <label>${tx('p_icon')}</label>
    <button type="button" class="ipick" data-a="picki" data-m="pe">${ico(icon)}<span><b>${esc(icl(icon))}</b><small>${tx('p_ic_chg')}</small></span></button>
    <label for="pt">${tx(isS?'p_skname':'p_ntitle')}</label><input type="text" id="pt" name="ti" maxlength="40" value="${esc(title)}" placeholder="${isS?'':esc(tx('p_ph_t'))}">`
    +(isS?`<label for="plv">${tx('p_level')}</label><select id="plv" name="lv">${LV.map((l,i)=>`<option value="${l}" ${level===l?'selected':''}>${tx('lv_'+i)}</option>`).join('')}</select>
      <label for="pds">${tx('p_desc')}</label><textarea id="pds" name="ds" rows="3" maxlength="300">${esc(desc)}</textarea>`
    :`<label for="tn">${tx('p_traits')}</label><div class="chips">${traits.map((t,i)=>`<span class="chip">${esc(t)}<button type="button" data-a="rmtr" data-n="${i}" aria-label="${tx('del')}">✕</button></span>`).join('')}</div>
      <div class="row"><input type="text" id="tn" maxlength="60" value="${esc(traitDraft||'')}" placeholder="${esc(tx('p_trait_ph'))}"><button type="button" class="b s" data-a="addtr">${tx('add')}</button></div>`)
    +`<div class="fsa fsa-acts"><button type="button" class="b" data-a="fsx">${tx('cancel')}</button><button class="b p">${tx('save')}</button></div></form>`}
function openIcon(m,n){ // pemilih ikon: m='pe' (Karakteristik/Keahlian) atau m='rw' (baris ke-n di editor Kepribadian/Hobi/Sedang dipelajari)
  const g=fs.g, cur=m==='pe'?fs.icon:(fs.rows[n]?.icon||DI[g]), grp=g==='skills'?'skl':(IGK[g]||'kog');
  fsShow({k:'picon',m,n:n??0,grp,cur})}
function vFsPicon(){
  const{grp,cur}=fs, tile=k=>`<button type="button" class="ic${cur===k?' sel':''}" data-a="seti" data-ic="${k}" aria-pressed="${cur===k}">${ico(k)}<span>${esc(icl(k))}</span></button>`;
  const body=grp==='pers'?PERS_GRP.map(([tk,L])=>`<h3 class="sub">${tx(tk)}</h3>${L.map(tile).join('')}`).join(''):IG[grp].map(tile).join('');
  return `<div class="fsb"><h2>${tx('p_icon')}</h2></div><div class="ig">${body}</div><div class="fsa fsa-back"><button type="button" class="b" data-a="fsx">${tx('fs_back')}</button></div>`}
function openPfRows(g){fsShow({k:'pfrows',g,rows:S.profile[g].map(x=>({...x}))})}
function vFsPfrows(){ // editor daftar baris Kepribadian, Hobi, atau Sedang dipelajari (layar penuh)
  const g=fs.g, d=`data-g="${g}"`, di=DI[g], b=(n,ic)=>`<button type="button" class="ib" data-a="picki" data-m="rw" data-n="${n}" aria-label="${esc(tx('p_ic_chg'))}">${ico(ic||di)}</button>`;
  const delBtn=n=>`<button type="button" class="b s b-danger-ghost pfr-del" data-a="pfrd" data-n="${n}" aria-label="${tx('del')}">✕</button>`;
  const rows=fs.rows.map((r,n)=>g==='hobbies'
    ?`<div class="pfr-card"><div class="pfr-head">${b(n,r.icon)}${delBtn(n)}</div><div class="pfr-fields"><input type="text" maxlength="60" value="${esc(r.name)}" placeholder="${esc(tx('ph_hob'))}" aria-label="${esc(tx('ph_hob'))}" data-pr="name" data-n="${n}"></div></div>`
    :g==='personality'?`<div class="pfr-card"><div class="pfr-head">${b(n,r.icon)}${delBtn(n)}</div><div class="pfr-fields pfr-pers"><input type="text" maxlength="60" value="${esc(r.label)}" placeholder="${esc(tx('ph_type'))}" aria-label="${esc(tx('ph_type'))}" data-pr="label" data-n="${n}"><input type="text" maxlength="60" value="${esc(r.value)}" placeholder="${esc(tx('ph_res'))}" aria-label="${esc(tx('ph_res'))}" data-pr="value" data-n="${n}"></div></div>`
    :`<div class="pfr-card"><div class="pfr-head">${b(n,r.icon)}${delBtn(n)}</div><div class="pfr-fields"><input type="text" maxlength="60" value="${esc(r.topic)}" placeholder="${esc(tx('ph_top'))}" aria-label="${esc(tx('ph_top'))}" data-pr="topic" data-n="${n}"><select data-pr="status" data-n="${n}" aria-label="${esc(tx('p_status'))}"><option value="sedang" ${r.status==='sedang'?'selected':''}>${tx('ls_sedang')}</option><option value="selesai" ${r.status==='selesai'?'selected':''}>${tx('ls_selesai')}</option></select></div></div>`).join('');
  return `<form id="fsf" novalidate autocomplete="off"><div class="fsb"><h2>${tx(PF_G[g][0])}</h2></div>
    <div style="margin-top:10px">${rows}</div>
    <button type="button" class="b s" data-a="pfra" ${d} style="margin-top:8px">+ ${tx(g==='hobbies'?'p_a_hob':g==='learning'?'p_a_lrn':'p_a_pers')}</button>
    <div class="fsa fsa-acts"><button type="button" class="b" data-a="fsx">${tx('cancel')}</button><button class="b p">${tx('save')}</button></div></form>`}

/* ===== 11. PENGATURAN: Preferensi, Aturan GM, Tampilan, Data ===== */
