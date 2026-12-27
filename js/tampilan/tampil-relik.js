// @tugas: Tampilan layar penuh daftar 3 slot Relik, form Relik, dan Ruang Ritual

// Membuka layar penuh form pembuatan atau pengubahan Relik
function openRelik(r){
  const item=r||null;
  const foto=Array.isArray(item?.foto)?[...item.foto]:[];
  fsShow({
    k:'relik',
    id:item?.id||null,
    isNew:!item,
    nama:item?.nama||'',
    alasan:item?.alasan||'',
    yangDijaga:item?.yangDijaga||'',
    photoIds:[...foto],
    photoBase:[...foto],
    photoAdded:[]
  });
}

// Merender panel 3 kartu contoh lengkap untuk form LABOS atau Relic saat dibuka.
function vFsExamples(kind){
  const rows=kind==='labos'
    ?[1,2,3].map(i=>[[tx('lb_name'),tx(`lb_ex${i}_t`)],[tx('lb_why'),tx(`lb_ex${i}_w`)],[tx('lb_scene'),tx(`lb_ex${i}_s`)]])
    :[1,2,3].map(i=>[[tx('rl_name'),tx(`rl_ex${i}_t`)],[tx('rl_alasan'),tx(`rl_ex${i}_w`)]]);
  return `<div class="ex-box">${rows.map(fields=>`<div class="c ex-card">${fields.map(([lbl,val])=>`<div class="ex-row"><small>${esc(lbl)}</small><p>${esc(val)}</p></div>`).join('')}</div>`).join('')}</div>`;
}

// Merender form layar penuh Relic dengan pembuka, nama, alasan terdalam, dan 1 foto
function vFsRelik(){
  const isNew=fs.isNew;
  return `<form id="fsf" class="lbf" novalidate autocomplete="off"><div class="fsb"><h2>${tx(isNew?'rl_new':'rl_edit')}</h2></div>
  <p class="note">${tx('rt_q_relik')}</p>
  <p class="note">${tx('rt_relik_info')}</p>
  <button type="button" class="b s" data-a="fsex" aria-expanded="${!!fs.exOpen}">${tx(fs.exOpen?'ex_hide':'ex_show')}</button>
  ${fs.exOpen?vFsExamples('relik'):''}
  <label for="rl_n">${tx('rl_name')}</label><input type="text" id="rl_n" name="nama" maxlength="120" value="${esc(fs.nama||'')}" placeholder="${esc(tx('rl_ph'))}">
  <label for="rl_a">${tx('rl_alasan')}</label><textarea id="rl_a" name="alasan" rows="4" maxlength="600">${esc(fs.alasan||'')}</textarea>
  ${photoEditor('relik',fs.photoIds)}
  <div class="fsa fsa-acts">${isNew?'':`<button type="button" class="b b-danger-ghost" style="margin-right:auto" data-a="delrelik" data-i="${esc(fs.id)}">${tx('del')}</button>`}<button type="button" class="b" data-a="fsx">${tx('cancel')}</button><button class="b p">${tx('save')}</button></div></form>`;
}

// Merender layar Ruang Ritual dua kutub berisi LABOS aktif dan tiga slot Relik yang tenang
function vFsRitual(){
  const ch=chapterAktif();
  const reliks=Array.isArray(S.relik)?S.relik:[];
  const labosHtml=ch
    ?`<div class="c"><b style="display:block;font-size:1.05rem">✦ ${esc(ch.title)}</b><small>${tx('lb_since',fmt(ch.startedAt))}</small>${ch.why?`<p class="note" style="color:var(--ink)">${esc(ch.why)}</p>`:''}${ch.futureScene?`<p class="note">“${esc(ch.futureScene)}”</p>`:''}${photoView(ch.photoIds)}<div class="acts"><button type="button" class="b s" data-a="edlabos">${tx('edit')}</button></div></div>`
    :`<div class="c"><p class="note" style="margin-top:0">${tx('lb_empty')}</p><div class="acts"><button type="button" class="b s" data-a="edlabos">${tx('rt_set_labos')}</button></div></div>`;
  const slots=[];
  for(let i=0;i<3;i++){
    const r=reliks[i];
    if(r){
      slots.push(`<div class="c relik-slot"><b style="display:block">◈ ${esc(r.nama)}</b>${r.alasan?`<p class="note" style="color:var(--ink)">${esc(r.alasan)}</p>`:''}${photoView(r.foto)}<div class="acts"><button type="button" class="b s" data-a="edrelik" data-i="${esc(r.id)}">${tx('edit')}</button></div></div>`);
    }else{
      slots.push(`<button type="button" class="relik-slot empty" data-a="newrelik"><small style="color:var(--mut)">${tx('rt_relik_slot',i+1)}</small><b style="color:var(--pri)">+ ${tx('rt_add_relik')}</b></button>`);
    }
  }
  return `<div class="lbf"><div class="fsb"><h2>${tx('lb_t')}</h2></div>
  <p class="lbk" style="margin-top:14px">${tx('tt_labos')}</p><p class="note">${tx('rt_q_labos')}</p><p class="note">${tx('lb_info')}</p>${labosHtml}
  <p class="lbk" style="margin-top:18px">${tx('rt_relik_t')}</p><p class="note">${tx('rt_q_relik')}</p><p class="note">${tx('rt_relik_info')}</p><div class="relik-grid">${slots.join('')}</div><div class="fsa fsa-back"><button type="button" class="b" data-a="fsx">${tx('fs_back')}</button></div></div>`;
}

// Merender layar penuh khusus daftar 3 slot Relik tanpa bagian LABOS di dalamnya
function vFsReliks(){
  const reliks=Array.isArray(S.relik)?S.relik:[];
  const slots=[];
  for(let i=0;i<3;i++){
    const r=reliks[i];
    if(r){
      slots.push(`<div class="c relik-slot"><b style="display:block">◈ ${esc(r.nama)}</b>${r.alasan?`<p class="note" style="color:var(--ink)">${esc(r.alasan)}</p>`:''}${photoView(r.foto)}<div class="acts"><button type="button" class="b s" data-a="edrelik" data-i="${esc(r.id)}">${tx('edit')}</button></div></div>`);
    }else{
      slots.push(`<button type="button" class="relik-slot empty" data-a="newrelik"><small style="color:var(--mut)">${tx('rt_relik_slot',i+1)}</small><b style="color:var(--pri)">+ ${tx('rt_add_relik')}</b></button>`);
    }
  }
  return `<div class="lbf"><div class="fsb"><h2>${tx('rt_relik_t')}</h2></div>
  <p class="note">${tx('rt_q_relik')}</p><p class="note">${tx('rt_relik_info')}</p><div class="relik-grid">${slots.join('')}</div><div class="fsa fsa-back"><button type="button" class="b" data-a="fsx">${tx('fs_back')}</button></div></div>`;
}
