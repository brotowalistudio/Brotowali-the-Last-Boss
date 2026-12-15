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

// Merender form layar penuh Relik dengan nama, alasan terdalam, yang dijaga, dan 1 foto
function vFsRelik(){
  const isNew=fs.isNew;
  return `<form id="fsf" class="lbf" novalidate autocomplete="off"><div class="fsb"><button type="button" class="b" data-a="fsx">${tx('fs_back')}</button><h2>${tx(isNew?'rl_new':'rl_edit')}</h2></div>
  <label for="rl_n">${tx('rl_name')}</label><input type="text" id="rl_n" name="nama" maxlength="120" value="${esc(fs.nama||'')}" placeholder="${esc(tx('rl_ph'))}">
  <label for="rl_a">${tx('rl_alasan')}</label><textarea id="rl_a" name="alasan" rows="4" maxlength="600">${esc(fs.alasan||'')}</textarea>
  <label for="rl_j">${tx('rl_jaga')}</label><textarea id="rl_j" name="yangDijaga" rows="4" maxlength="600">${esc(fs.yangDijaga||'')}</textarea>
  ${photoEditor('relik',fs.photoIds)}
  <div class="fsa">${isNew?'':`<button type="button" class="b" data-a="delrelik" data-i="${esc(fs.id)}">${tx('del')}</button>`}<button type="button" class="b" data-a="fsx">${tx('cancel')}</button><button class="b p">${tx('save')}</button></div></form>`;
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
      slots.push(`<div class="c relik-slot"><b style="display:block">◈ ${esc(r.nama)}</b>${r.alasan?`<p class="note" style="color:var(--ink)">${esc(r.alasan)}</p>`:''}${r.yangDijaga?`<p class="note">“${esc(r.yangDijaga)}”</p>`:''}${photoView(r.foto)}<div class="acts"><button type="button" class="b s" data-a="edrelik" data-i="${esc(r.id)}">${tx('edit')}</button></div></div>`);
    }else{
      slots.push(`<div class="c relik-slot empty"><p class="note" style="margin-top:0">${tx('rt_relik_slot',i+1)}</p><div class="acts"><button type="button" class="b s" data-a="newrelik">${tx('rt_add_relik')}</button></div></div>`);
    }
  }
  return `<div class="lbf"><div class="fsb"><button type="button" class="b" data-a="fsx">${tx('fs_back')}</button><h2>${tx('lb_k')}</h2></div>
  <p class="lbk" style="margin-top:14px">${tx('tt_labos')}</p><p class="note">${tx('rt_q_labos')}</p>${labosHtml}
  <p class="lbk" style="margin-top:18px">${tx('rt_relik_t')}</p><p class="note">${tx('rt_q_relik')}</p>${slots.join('')}</div>`;
}

// Merender layar penuh khusus daftar 3 slot Relik tanpa bagian LABOS di dalamnya
function vFsReliks(){
  const reliks=Array.isArray(S.relik)?S.relik:[];
  const slots=[];
  for(let i=0;i<3;i++){
    const r=reliks[i];
    if(r){
      slots.push(`<div class="c relik-slot"><b style="display:block">◈ ${esc(r.nama)}</b>${r.alasan?`<p class="note" style="color:var(--ink)">${esc(r.alasan)}</p>`:''}${r.yangDijaga?`<p class="note">“${esc(r.yangDijaga)}”</p>`:''}${photoView(r.foto)}<div class="acts"><button type="button" class="b s" data-a="edrelik" data-i="${esc(r.id)}">${tx('edit')}</button></div></div>`);
    }else{
      slots.push(`<div class="c relik-slot empty"><p class="note" style="margin-top:0">${tx('rt_relik_slot',i+1)}</p><div class="acts"><button type="button" class="b s" data-a="newrelik">${tx('rt_add_relik')}</button></div></div>`);
    }
  }
  return `<div class="lbf"><div class="fsb"><button type="button" class="b" data-a="fsx">${tx('fs_back')}</button><h2>${tx('rt_relik_t')}</h2></div>
  <p class="note">${tx('rt_q_relik')}</p>${slots.join('')}</div>`;
}
