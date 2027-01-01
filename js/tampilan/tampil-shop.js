// @tugas: Tampilan Shop, Perjalanan (7 tab termasuk Chapter), dan pembuat prompt Cerita Bulanku
// Menghitung total menit dari satuan jam/menit pada nama item Shop, atau -1 jika tidak ada.
function parseShopNameMinutes(name){
  const s=String(name||'').toLowerCase();
  const h=s.match(/\b(\d+(?:[.,]\d+)?)\s*(?:jam|hours?|hrs?)\b/i);
  const m=s.match(/\b(\d+(?:[.,]\d+)?)\s*(?:menit|mnt|min(?:ute)?s?)\b/i);
  if(!h&&!m)return -1;
  const hMin=h?parseFloat(h[1].replace(',','.'))*60:0;
  const mMin=m?parseFloat(m[1].replace(',','.')):0;
  return Math.round(hMin+mMin);
}
// Merender tampilan Shop dengan info inflasi terlipat agar etalase tetap ringkas
function vShop(){
  const E=ECO(), inf=E.currentInflationPct;
  const interval=Economy.RULES.inflation.evalActiveDays;
  const sisaHariAktif=Math.max(1,interval-((E.hariAktif||0)-(E.siklusEval||0)));
  const infBox=`<p class="note">${inf>0?tx('s_infl_v2',inf,E.lastRL)+' · ':''}${tx('s_eval_next',sisaHariAktif)} <button type="button" class="b s" data-a="tutq" data-k="shop_infl" aria-label="?">?</button></p>`;
  const saran=Economy.cekSaranKurs(Array(E.saranBeruntun||0).fill(E.lastRL||0),E.kursGM);
  const saranBox=saran.tampilkanSaran?`<div class="c c-advice"><p class="note" style="margin-top:0">${tx('s_kurs_advice',E.kursGM,saran.kursDisarankan)} <button type="button" class="b s" data-a="tutq" data-k="kurs_advice" aria-label="?">?</button></p><div class="acts"><button type="button" class="b s" data-a="kurs_dismiss">${tx('s_kurs_dismiss')}</button><button type="button" class="b s p" data-a="kurs_up" data-k="${saran.kursDisarankan}">${tx('s_kurs_accept',saran.kursDisarankan)}</button></div></div>`:'';
  const infoFold=`<details class="info-fold shop-info-fold"><summary>${tx('s_info_tgl')}</summary><div class="info-fold-body">${infBox}</div></details>`;
  const tabA=tx('s_tab_a')==='s_tab_a'?'Manage Shop':tx('s_tab_a');
  const sub=`<div class="seg" style="grid-template-columns:repeat(3,minmax(0,1fr));margin-bottom:12px" role="tablist">${[['etalase',tx('s_tab_e')],['riwayat',tx('s_tab_h',S.buyLog.length)],['atur',tabA]].map(([k,l])=>`<button type="button" class="b s ${shTab===k?'on':''}" data-a="sht" data-k="${k}" aria-pressed="${shTab===k}">${l}</button>`).join('')}</div>`;
  if(shTab==='atur'){
    const R=defaultRules(), lk=locked(), until=new Date(lockedUntil()).toLocaleDateString(loc(),{day:'numeric',month:'long',year:'numeric'});
    if(!draft)draft={kurs:E.kursGM,shop:S.shop.map(x=>({...x}))};
    const kv=clampN(Math.round(+draft.kurs)||E.kursGM,R.minKurs,R.maxKurs);
    const gmBox=`<div class="c"><b>${tx('gm_t')} <button type="button" class="b s" data-a="tutq" data-k="shop_manage" aria-label="?">?</button></b>
      <p class="note">${lk?tx('gm_lk',until):tx('gm_ul',R.gmLockDays)}</p>
      <label for="gkurs">${tx('gm_kurs')}</label><select id="gkurs" data-sel="gkurs" ${lk?'disabled':''}>${R.kursOptions.map(k=>`<option value="${k}" ${kv===k?'selected':''}>${k}:1</option>`).join('')}</select>
      ${kv===R.minKurs?`<p class="note" style="margin-top:6px">${tx('gm_kurs2_warn',kv)}</p>`:''}
      <label>${tx('gm_shop')}</label>${draft.shop.map((x,n)=>{const raw=Number(x.minutes), m=Math.round(raw), ok=Number.isInteger(raw)&&m>=1&&m<=R.maxShopMinutes, b=ok?Economy.hargaItemShop(m,kv,0).hargaDasar:0;return`<div class="gmr"><input type="text" maxlength="80" placeholder="${esc(tx('gm_name'))}" aria-label="${esc(tx('gm_name'))}" value="${esc(x.name)}" data-a="sn" data-n="${n}" style="width:100%;min-height:44px" ${lk?'disabled':''}><div class="gmr-row2"><input type="number" class="pr" min="1" max="${R.maxShopMinutes}" step="1" placeholder="${esc(tx('gm_min'))}" aria-label="${esc(tx('gm_min'))}" value="${x.minutes}" data-a="sp" data-n="${n}" ${lk?'disabled':''}><small data-shop-preview="${n}">${ok?`${tx('s_min',m)} · ${tx('s_price',b)}`:''}</small><button type="button" class="b s b-danger-ghost gmr-del" data-a="sdel" data-n="${n}" ${lk?'disabled':''} aria-label="${tx('gm_del')}">✕</button></div></div>`}).join('')}
      <div class="bar2"><button type="button" class="b s" data-a="sadd" ${lk?'disabled':''}>${tx('gm_add')}</button>
        <button type="button" class="b p push" data-a="gmsave" ${lk?'disabled':''}>${tx('gm_save')}</button></div></div>`;
    return `${saranBox}${sub}${gmBox}`;
  }
  if(shTab==='riwayat'){
    const hist=S.buyLog.length?`<div class="c">${S.buyLog.slice(0,20).map(b=>`<div class="log"><span>${esc(b.name)}<small>${fmt(b.t)}</small></span><b class="out">-${b.price}</b></div>`).join('')}</div>`:`<p class="empty">${tx('s_nohist')}</p>`;
    return `${saranBox}${sub}${hist}`;
  }
  const grid=S.shop.length?`<div class="shop-list">${S.shop.map(x=>{const p=price(x),bp=basePrice(x),ok=S.coins>=p,minTxt=tx('s_min',x.minutes),hasMinInName=parseShopNameMinutes(x.name)===Number(x.minutes),buyAria=tx('s_buy_aria',x.name,p);return`<div class="shop-row"><div class="shop-row-info"><b>${esc(x.name)}</b>${hasMinInName?'':`<small>${minTxt}</small>`}</div><button type="button" class="b s p shop-buy" data-a="buy" data-s="${x.id}" aria-label="${esc(buyAria)}" ${ok?'':'disabled'}><i class="shop-coin" aria-hidden="true"></i><span>${p}</span>${p>bp?`<s style="opacity:.75;margin-left:2px">${bp}</s>`:''}</button></div>`}).join('')}</div>`:`<p class="empty">${tx('s_empty')}</p>`;
  const relaxedNote=`<p class="note shop-relaxed" style="font-size:0.78rem;color:var(--mut);margin:6px 0 10px">${tx('shop_relaxed_note').replace(/\s*—\s*/g,', ')}</p>`;
  return `${saranBox}${sub}${infoFold}${relaxedNote}${grid}`}

/* ===== 9. PERJALANAN: catatan harian otomatis + 7 tab (Ringkasan & Daily, Bos, Mini Bos, Koin, Shop, Cerita AI, LABOS) ===== */
const mRange=(y,m)=>[new Date(y,m,1).getTime(),new Date(y,m+1,1).getTime()];
const mName=m=>tx('mn').split(',')[m];
let jdCache=null;
function jd(){ // ringkasan data 1 bulan (cached sampai S berubah atau mo/yr ganti)
  const key=rev+'|'+yr+'-'+mo;if(jdCache&&jdCache.key===key)return jdCache.val;
  const[a,b]=mRange(yr,mo), n=new Date(yr,mo+1,0).getDate(), days=[];
  let D=0,T=0,full=0,restCount=0;
  for(let i=1;i<=n;i++){
    const k=yr+'-'+pad(mo+1)+'-'+pad(i), r=S.dayLog[k];
    const isRest=typeof isActiveRestDay==='function'&&isActiveRestDay(k,S.recovery);
    if(isRest){restCount++}
    else if(r){D+=r.d;T+=r.t;if(r.d===r.t)full++}
    days.push({i,k,r,isRest});
  }
  const isQDone=q=>q.done===true||q.doneAt>0||q.status==='selesai';
  const done=S.quests.filter(q=>isQDone(q)&&q.doneAt>=a&&q.doneAt<b);
  const bos=done.filter(q=>q.type==='bos'), mini=done.filter(q=>q.type==='mini'&&!q.parentId), monster=done.filter(q=>q.type==='monster');
  const cl=S.coinLog.filter(l=>l.t>=a&&l.t<b), bl=S.buyLog.filter(l=>l.t>=a&&l.t<b);
  const cin=cl.filter(l=>l.n>0).reduce((s,l)=>s+l.n,0), cout=cl.filter(l=>l.n<0).reduce((s,l)=>s-l.n,0);
  const notes=S.notes.filter(x=>x.t>=a&&x.t<b);
  const val={days,D,T,pc:T?Math.round(D/T*100):0,full,restCount,bos,mini,monster,cl,bl,cin,cout,notes};
  jdCache={key,val};return val;
}
const rBox=q=>`<div class="c nest"><small>${tx(q.type==='bos'?'r_bt':'r_mt')}</small>${q.reflection?`<p class="note" style="color:var(--ink)">“${esc(q.reflection)}”</p>`:`<p class="note">${tx('j_nonote')}</p>`}<button type="button" class="b s" data-a="refq" data-q="${q.id}">${tx(q.reflection?'j_editn':'j_write')}</button></div>`;
// Merender lencana suasana hati dan quest induk terkait pada kartu catatan.
function noteBadges(x){
  const tags=Array.isArray(x?.tags)?x.tags.filter(k=>NOTE_MOODS.includes(k)):[];
  const lq=x?.linkedQuestId?Q(x.linkedQuestId):null;
  if(!tags.length&&!lq)return '';
  return `<div class="note-tags">${tags.map(k=>`<span class="t">${tx('n_'+k)}</span>`).join('')}${lq?`<span class="t nq-badge" title="${esc(lq.title)}">⚑ ${esc(lq.title)}</span>`:''}</div>`;
}
// Merender bar tombol filter catatan berdasarkan opsi Semua dan 10 suasana hati.
function noteFilterBar(){
  return `<button type="button" class="b picker-btn" data-a="nftm" aria-haspopup="dialog"><span class="picker-btn-l"><span>${nTagFs.size===0?tx('n_flt_all'):tx('n_flt_cnt',nTagFs.size)}</span></span><svg class="picker-chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg></button>`;
}
function storyFilename(){
  return `monthly-chronicle-${yr}-${pad(mo+1)}.md`;
}
function storyTitle(){
  return `${tx('jt_cerita')} — ${mName(mo)} ${yr}`;
}
function formatMonsterLines(list,maxChars=0){
  const named=[];
  let unnamed=0;
  for(const q of (list||[])){
    const t=String(q?.title||'').trim();
    if(t)named.push(`- ${t}`);
    else unnamed++;
  }
  const lines=[...named];
  if(unnamed>0)lines.push(`- ${tx('sy_mon_unnamed',unnamed)}`);
  let cut=0;
  if(maxChars>0){
    while(lines.length&&lines.join('\n').length>maxChars){
      lines.pop();
      cut++;
    }
  }
  return{lines,cut};
}
// Menghitung ringkasan arsip chapter (Boss, Mini Boss, Relic) dengan snapshot dan fallback per-bidang.
function chapterArchiveSummary(ch,ctx){
  const c=ctx||{};
  const validBosIds=c.validBosIds||new Set((S.quests||[]).filter(q=>q.type==='bos'&&(q.status==='selesai'||q.done===true)).map(q=>q.id));
  const validMiniIds=c.validMiniIds||new Set((S.quests||[]).filter(q=>q.type==='mini'&&(q.status==='selesai'||q.done===true)).map(q=>q.id));
  const validRelikIds=c.validRelikIds||new Set((S.relik||[]).map(r=>r.id));
  const questMap=c.questMap||new Map((S.quests||[]).map(q=>[q.id,q]));
  const relikMap=c.relikMap||new Map((S.relik||[]).map(r=>[r.id,r]));
  const snap=ch?.snapshot&&typeof ch.snapshot==='object'?ch.snapshot:null;
  const fromSnap=k=>Array.isArray(snap?.[k])?snap[k].map(v=>String(v??'').trim()).filter(Boolean):[];
  const resolve=(snapKey,ids,valid,map,namaKey)=>{
    const s=fromSnap(snapKey);
    if(s.length)return s;
    return(Array.isArray(ids)?ids:[]).filter(id=>valid.has(id)).map(id=>String(map.get(id)?.[namaKey]||'').trim()).filter(Boolean);
  };
  const bosNames=resolve('bosTitles',ch?.bosIds,validBosIds,questMap,'title');
  const miniNames=resolve('miniBosTitles',ch?.miniBosIds,validMiniIds,questMap,'title');
  const relikNames=resolve('relikNames',ch?.relikIds,validRelikIds,relikMap,'nama');
  const showSum=!!snap||Array.isArray(ch?.bosIds)||Array.isArray(ch?.miniBosIds)||Array.isArray(ch?.relikIds);
  return{bosNames,miniNames,relikNames,showSum};
}
// Membangun teks rangkuman Babak Hidup (prompt AI & Markdown) untuk satu chapter berdasarkan ID.
function chapterStory(chapterId){
  const ch=(S.chapters||[]).find(c=>c&&c.id===chapterId);
  if(!ch)return null;
  const isComp=ch.status==='completed';
  const start=ch.startedAt||0;
  const end=ch.completedAt||ch.archivedAt||Date.now();
  const stLabel=tx(isComp?'lb_st_c':'lb_st_a');
  const reflLabel=tx(isComp?'ch_refl_lbl':'ch_reason_lbl');

  const {bosNames,miniNames,relikNames}=chapterArchiveSummary(ch);

  const rh=(S.relikHistory||[]).filter(x=>x&&x.ts>=start&&x.ts<=end);
  const rhLines=rh.map(x=>{
    const act=tx('ch_sy_relik_'+x.aksi);
    const detail=x.prevNama?`${x.prevNama} -> ${x.nama}`:x.nama;
    return `- [${fmt(x.ts)}] ${act}: ${detail}`;
  });

  const moodLbl=n=>{
    const parts=(Array.isArray(n.tags)?n.tags:[]).filter(k=>NOTE_MOODS.includes(k)).map(k=>tx('n_'+k));
    if(!parts.length&&['ide','jurnal','refleksi'].includes(n.tag))parts.push(n.tag);
    return parts.join(', ');
  };
  const noteList=(S.notes||[]).filter(x=>x&&x.t>=start&&x.t<=end).sort((a,b)=>(Number(b.t)||0)-(Number(a.t)||0));
  const noteLines=noteList.map(x=>{
    const m=moodLbl(x);
    return `- [${fmt(x.t)}${m?', '+m:''}] ${x.text.replace(/\s+/g,' ').trim()}`;
  });

  const buyList=(S.buyLog||[]).filter(b=>b&&b.t>=start&&b.t<=end);
  const buyNames=buyList.map(b=>b.name).filter(Boolean);

  const title=tx('ch_sy_title',ch.title);
  const filename=`chapter-${ch.id}.md`;

  const pLines=[
    tx('ch_sy_prompt_head'),
    '',
    `${tx('ch_ed_name')}: ${ch.title}`,
    `Status: ${stLabel}`,
    `${tx('ch_sy_period')}: ${fmt(start)} — ${fmt(end)}`
  ];
  if(ch.why)pLines.push(`${tx('ch_ed_why')}: ${ch.why}`);
  if(ch.futureScene)pLines.push(`${tx('ch_ed_scene')}: ${ch.futureScene}`);
  if(ch.reflection)pLines.push(`${reflLabel}: ${ch.reflection}`);
  pLines.push('');
  pLines.push(`${tx('ch_ep_bos')}: ${bosNames.join(', ')||tx('sy_none')}`);
  pLines.push(`${tx('ch_ep_mini')}: ${miniNames.join(', ')||tx('sy_none')}`);
  pLines.push(`${tx('ch_ep_relik')}: ${relikNames.join(', ')||tx('sy_none')}`);
  if(rhLines.length){pLines.push('');pLines.push(`${tx('ch_sy_relik_hist')}:`);pLines.push(...rhLines)}
  if(buyNames.length){pLines.push('');pLines.push(tx('sy_rewards1',formatGroupedRewards(buyNames)))}
  if(noteLines.length){
    pLines.push('');
    pLines.push(`${tx('sy_notes')}:`);
    let cut=0;
    const baseLen=pLines.join('\n').length;
    const nArr=[...noteLines];
    if(baseLen>=STORY_MAX){
      cut=nArr.length;
      nArr.length=0;
    }else{
      while(nArr.length&&(baseLen+nArr.join('\n').length+60)>STORY_MAX){nArr.pop();cut++}
    }
    pLines.push(...nArr);
    if(cut>0)pLines.push(tx('sy_cut',cut));
  }
  const prompt=pLines.join('\n');

  const mLines=[
    `# ${title}`,
    '',
    `- **Status:** ${stLabel}`,
    `- **${tx('ch_sy_period')}:** ${fmt(start)} — ${fmt(end)}`
  ];
  if(ch.why)mLines.push(`- **${tx('ch_ed_why')}:** ${ch.why}`);
  if(ch.futureScene)mLines.push(`- **${tx('ch_ed_scene')}:** ${ch.futureScene}`);
  if(ch.reflection)mLines.push(`- **${reflLabel}:** ${ch.reflection}`);
  mLines.push('',`## ${tx('ch_ep_bos')}`,...(bosNames.length?bosNames.map(b=>`- ${b}`):[`- ${tx('sy_none')}`]));
  mLines.push('',`## ${tx('ch_ep_mini')}`,...(miniNames.length?miniNames.map(m=>`- ${m}`):[`- ${tx('sy_none')}`]));
  mLines.push('',`## ${tx('ch_ep_relik')}`,...(relikNames.length?relikNames.map(r=>`- ${r}`):[`- ${tx('sy_none')}`]));
  if(rhLines.length)mLines.push('',`## ${tx('ch_sy_relik_hist')}`,...rhLines);
  if(buyNames.length)mLines.push('',`## ${tx('sy_rewards')}`,tx('sy_rewards1',formatGroupedRewards(buyNames)));
  if(noteLines.length)mLines.push('',`## ${tx('sy_notes')}`,...noteLines);
  const md=mLines.join('\n');

  return {title,prompt,md,filename};
}
const MONTHLY_CHRONICLE_PROMPT={
  id:`# PERSONAL CHRONICLE — CERITA MENTAH

Baris 1 WAJIB tepat:
> Benang merah: [1 kalimat konflik atau tarikan batin]
Dilarang menulis pengantar, penutup, atau komentar AI di luar cerita. Jangan menyalin kata kunci/frasa dari \`Benang merah\` ke paragraf penutup.

Tulis ulang catatan di bawah menjadi monolog orang pertama yang mentah, jujur, dan **terdengar persis seperti penulisnya**—bukan esai motivasi atau laporan.

## ATURAN UTAMA
1. **Satu alur kronologis & Aturan 1× Bahas.**
   Urutkan kejadian dari **terlama ke terbaru** (jangan lempar awal bulan ke akhir). Jika data >1 bulan, tetap jalan kronologis lurus lintas bulan. Dilarang memakai judul bertanggal atau pembuka mekanis (\`"Tanggal satu..."\`, \`"Pada tanggal..."\`); pakai penanda waktu alami (\`awal bulan\`, \`malam itu\`, \`besoknya\`, \`minggu berikutnya\`, \`ujung bulan\`). Pakai \`## Judul Singkat\` (bukan tanggal) hanya bila loncatan fase jelas (0–3 bagian), atau \`***\` bila tajam. **Aturan 1× Bahas:** tiap tema/konflik berulang (hyperfokus, metafora mesin, Soliter, masa lalu, nilai produk vs diri, kuliah/ujian, kelola energi) dibahas penuh **satu kali saja** di momen terkuatnya. Muncul lagi? Cukup 1 kalimat *callback* singkat atau langsung ke fakta baru.
2. **Detail konkret wajib utuh.**
   Jangan merangkum fakta menjadi kalimat kabur (\`"beberapa pembaruan"\`, \`"sejumlah orang"\`, \`"kegiatan hiburan"\`). Pertahankan angka, durasi, tempat, nama fitur/mata kuliah, dan kejadian nyata (antrean medis/psikiatri, jumlah pengguna/login, perubahan target, jam tidur/energi ekstrem, sakit, ibadah/qadha, tugas, rilisan fitur). Bedakan rencana (\`mau\`, \`ingin\`, \`rencana\`) dari aksi nyata. Dilarang mengarang dialog, cuaca, properti fisik, atau emosi di luar sumber; abaikan *keyboard mash*, entri uji, dan biodata \`PROFILE\`.
3. **Kunci suara asli penulis.**
   Jangan menyeragamkan campuran \`aku\`/\`gw\` bila sumber campur-campur. Pertahankan partikel, slang, istilah khas, dan *self-talk* asli (rapikan hanya salah ketik murni). Wajib selipkan beberapa ungkapan pendek asli dari sumber (keluhan spontan, celetukan lega, doa pendek) tanpa menambah umpatan/sarkasme baru. Catatan berat (putus asa/menyakiti diri) ditulis pendek, polos, tenang—tanpa dramatisasi atau ceramah.
4. **Larangan frasa & pola struktur AI.**
   Dilarang memakai: \`setidaknya\`, \`pada akhirnya\`, \`di sisi lain\`, \`sementara itu\`, \`sementara [klausa penutup]\`, \`sayangnya\`, \`beberapa hari kemudian\`, \`di tengah semua\`, \`namun, untuk sekarang\`, \`bukan hanya... tetapi...\`, \`secara perlahan\`, \`yang jelas\`, \`lucunya\`, \`anehnya\`, \`aneh, ya\`, \`rupanya\`, \`sepertinya aku mulai\`, \`ini membuktikan\`, \`aku pernah mengira bahwa\`. Minimalkan \`namun\`/\`tetapi\`. Larang 4 pola esai AI: (a) pembuka reflektif abstrak (\`"Aku pernah mengira bahwa..."\`), (b) *disclaimer* moral (\`"Aku tahu itu tidak membenarkan..."\`), (c) penutup motivator/penenang (\`"Tetapi aku masih bisa..."\`, \`"Aku belajar bahwa..."\`), (d) deret kalimat sejajar (\`"Aku ingin... Aku ingin..."\`) dan *bookend* pembuka di akhir. Akhiri di momen nyata terakhir dari sumber, boleh menggantung.

## CONTOH KONTRAS (NETRAL — JANGAN JIPLAK ISI)
- *Lelah/gagal — Hindari:* "Pada tanggal lima rencanaku gagal. Setidaknya aku belajar menerima." | *Tiru:* "Rencana berantakan lagi. Ya sudah lah, capek juga ngelawan."
- *Disclaimer/motivasi — Hindari:* "Aku tahu itu tidak membenarkan rasa malasku, tetapi aku masih bisa bangkit." | *Tiru:* "Malam itu aku cuma rebahan sampai subuh, nggak nyentuh apa-apa."
- *Detail & suara campur — Hindari:* "Aku melakukan beberapa perbaikan setelah beraktivitas." | *Tiru:* "Habis antre 3 jam, gw langsung benerin 2 bug tombol simpan. Capek banget tapi kelar."

## MODE POSISI & CEK MANDIRI
Panjang mengikuti isi bulan (±900–1.500 kata untuk bulan padat; jangan dipanjangkan paksa). Bila diminta \`Prolog\`, \`Akhir bab\`, atau \`Epilog\`, aturan anti-esai, anti-ulang, dan detail konkret **tetap berlaku penuh**.

**Cek diam-diam sebelum mengirim (JANGAN dicetak):**
1. Baris 1 tepat \`> Benang merah:\` tanpa basa-basi.
2. Urutan waktu lurus lintas bulan & tiap tema dibahas 1×.
3. Detail/angka konkret tidak terbuang.
4. Nol frasa/struktur AI terlarang & suara asli utuh.`,
  en:`# PERSONAL CHRONICLE — RAW STORY

Line 1 MUST be exactly:
> Red thread: [1 sentence naming the core conflict or inner pull]
Output no intro, closing, or AI commentary outside the story. Do not copy keywords/phrases from \`Red thread\` into the closing paragraph.

Rewrite the notes below into a raw, honest first-person monologue that **sounds genuinely like the writer**—not a motivational essay or report.

## CORE RULES
1. **One chronological flow & 1× Topic Rule.**
   Order events **oldest to newest** (never push early-month events to the end). If data spans >1 month, keep running strictly chronologically across months. Ban dated headings and mechanical openers (\`"On the first..."\`, \`"On day..."\`); use natural time markers (\`early in the month\`, \`that night\`, \`the next day\`, \`the following week\`, \`end of the month\`). Use \`## Short Title\` (not dates) only for clear phase shifts (0–3 parts), or \`***\` for sharp cuts. **1× Topic Rule:** develop each recurring theme/conflict (hyperfocus, machine metaphors, solitude, past relationships, product vs self-worth, classes/exams, energy management) **once** at its strongest moment. If it returns later, use a 1-line callback or jump straight to new facts.
2. **Keep concrete details intact.**
   Never blur specifics into vague phrases (\`"several updates"\`, \`"a few people"\`, \`"entertainment activities"\`). Keep numbers, durations, places, feature/course names, and real events (medical/psychiatry queues, user/login counts, target changes, sleep/energy extremes, illness, prayer/makeup obligations, concrete tasks, shipped features). Separate plans (\`want to\`, \`plan to\`, \`intend to\`) from actual actions. Never invent dialogue, weather, physical props, or emotions outside the source; ignore keyboard mash, test entries, and raw \`PROFILE\` bios.
3. **Lock the writer's real voice.**
   Do not sanitize or flatten mixed register from the source. Keep particles, slang, signature terms, and self-talk intact (fix only clear typos). Weave in a few short original phrases from the notes (spontaneous complaints, quick relief, short prayers) without adding new swearing or sarcasm. Write heavy entries (despair/self-harm) short, plain, and calm—no dramatizing or lecturing.
4. **Ban AI phrases & essay structures.**
   Banned: \`at least\`, \`in the end\`, \`on the other hand\`, \`meanwhile\`, \`while [closing clause]\`, \`unfortunately\`, \`a few days later\`, \`amidst all\`, \`for now, however\`, \`not only... but...\`, \`slowly\`, \`clearly\`, \`funnily enough\`, \`strangely\`, \`weirdly\`, \`turns out\`, \`it seems I'm starting to\`, \`this proves\`, \`I used to think that\`. Keep \`however\`/\`but\` minimal. Ban 4 AI essay patterns: (a) abstract reflective openers (\`"I used to think that..."\`), (b) moral disclaimers (\`"I know that doesn't justify..."\`), (c) reassuring/motivational closers (\`"But I can still..."\`, \`"I learned that..."\`), (d) parallel sentence lists (\`"I want... I want..."\`) and bookends echoing the opening metaphor. End on the last real moment from the source, unresolved if needed.

## CONTRAST EXAMPLES (NEUTRAL — NEVER COPY CONTENT)
- *Tired/failed — Avoid:* "On day five my plan failed. At least I learned to accept it." | *Match:* "Plan blew up again. Whatever, too tired to fight it."
- *Disclaimer/motivation — Avoid:* "I know it doesn't excuse my laziness, but I can still bounce back." | *Match:* "That night I just lay there till dawn, didn't touch a thing."
- *Concrete detail & voice — Avoid:* "I made several fixes after some errands." | *Match:* "After a 3-hour queue, fixed 2 save-button bugs. Wiped out, still done."

## PLACEMENT & SILENT CHECK
Length follows the month (±900–1,500 words for a packed month; never pad). Even if asked for \`Prologue\`, \`Chapter ending\`, or \`Epilogue\`, anti-essay, 1× topic, and concrete-detail rules **still apply in full**.

**Silent check before outputting (DO NOT print):**
1. Line 1 is exactly \`> Red thread:\` with no fluff.
2. Strict chronological order & each theme developed 1×.
3. Concrete details/numbers preserved.
4. Zero banned AI phrases/patterns & original voice intact.`
};
function monthlyChroniclePrompt(){
  return (S.lang==='id'?MONTHLY_CHRONICLE_PROMPT.id:MONTHLY_CHRONICLE_PROMPT.en).trim();
}
// Menggabungkan seluruh data bulan terpilih menjadi prompt siap tempel ke AI termasuk catatan tanpa/multi label.
function story(){
  const j=jd(), P=S.profile, m=mName(mo);
  const periodLbl=S.lang==='id'?`Periode: ${m} ${yr}`:`Period: ${m} ${yr}`;
  const promptBlock=[monthlyChroniclePrompt(),'','---','',periodLbl].join('\n');
  const lines=[tx('sy_prof')];
  if(P.name)lines.push(tx('sy_name')+': '+P.name);
  if(P.bio)lines.push(tx('sy_about')+': '+P.bio);
  if(P.personality.length)lines.push(tx('sy_pers')+': '+P.personality.map(x=>x.label+': '+x.value).join(', '));
  if(P.characteristics.length)lines.push(tx('sy_char')+': '+P.characteristics.map(c=>c.title+(c.traits.length?' ('+c.traits.join(', ')+')':'')).join('; '));
  if(P.hobbies.length)lines.push(tx('sy_hob')+': '+P.hobbies.map(h=>h.name).join(', '));
  if(P.learning.length)lines.push(tx('sy_learn')+': '+P.learning.map(x=>`${x.topic} (${tx('ls_'+x.status)})`).join(', '));
  if(P.skills.length)lines.push(tx('sy_skill')+': '+P.skills.map(s=>`${s.name} [${tx('lv_'+LV.indexOf(s.level))}${s.desc?' - '+s.desc:''}]`).join(', '));
  const energyHead=S.lang==='id'?'SINYAL ENERGI HARIAN (KONTEKS SAJA)':'DAILY ENERGY SIGNAL (CONTEXT ONLY)';
  const energyNote=S.lang==='id'
    ?'Gunakan daftar ini hanya untuk membaca naik-turunnya energi dan ritme harian di balik layar. Jangan dikutip sebagai laporan angka di dalam cerita, kecuali angka tersebut disebut sendiri di catatan jurnal.'
    :'Use this list only to read shifts in daily energy and pace behind the scenes. Do not quote it as a numeric report inside the story, unless a number is explicitly mentioned in the journal entries.';
  const eLines=[energyHead,energyNote,j.T?tx('sy_cons1',j.pc,j.D,j.T,j.days.filter(x=>x.r).length):tx('sy_norec')];
  j.days.filter(x=>x.r).forEach(({i,r})=>{
    const total=Math.max(0,Math.round(Number(r.t)||0)), done=Math.min(total,Math.max(0,Math.round(Number(r.d)||0)));
    eLines.push(tx('sy_cons_day',`${yr}-${pad(mo+1)}-${pad(i)}`,done,total,total?Math.round(done/total*100):0));
  });
  const tailLines=[];
  const mLines=j.mini.map(q=>tx('sy_mn1',q.title,fmt(q.doneAt),q.reflection||tx('sy_nr')));
  let mCut=0;while(mLines.length&&mLines.join('\n').length>3000){mLines.pop();mCut++}
  tailLines.push('',tx('sy_mn'),...(mLines.length?mLines:[tx('sy_none2')]));
  if(mCut)tailLines.push(tx('sy_qcut',mCut));
  const bLines=j.bos.map(q=>{const k=S.quests.filter(x=>x.parentId===q.id).map(x=>x.title).join(', ');return tx('sy_bos1',q.title,fmt(q.doneAt),k||tx('sy_none'),q.reflection||tx('sy_nr'))});
  let bCut=0;while(bLines.length&&bLines.join('\n').length>4000){bLines.pop();bCut++}
  tailLines.push('',tx('sy_bos'),...(bLines.length?bLines:[tx('sy_none2')]));
  if(bCut)tailLines.push(tx('sy_qcut',bCut));
  const chAktif=chapterAktif();
  if(chAktif)tailLines.push('',tx('sy_labos')+': '+chAktif.title+` (${tx('ch_sy_status_start')}: ${fmt(chAktif.startedAt)})`+(chAktif.why?' — '+chAktif.why:''));
  const[mA,mB]=mRange(yr,mo);
  const chEvents=(S.chapters||[]).filter(c=>c&&(
    (c.startedAt>=mA&&c.startedAt<mB)||
    (c.completedAt>=mA&&c.completedAt<mB)||
    (c.archivedAt>=mA&&c.archivedAt<mB)
  ));
  if(chEvents.length){
    tailLines.push('');
    chEvents.forEach(c=>{
      const isC=c.status==='completed';
      const tEv=c.completedAt||c.archivedAt||c.startedAt;
      const lblEv=tx(isC?'ch_sy_status_comp':'ch_sy_status_arch');
      const reflLbl=tx(isC?'ch_refl_lbl':'ch_reason_lbl');
      tailLines.push(`- [${fmt(tEv)}] ${lblEv}: ${c.title}`+(c.reflection?` (${reflLbl}: ${c.reflection})`:''));
    });
  }
  if(Array.isArray(S.relik)&&S.relik.length){
    tailLines.push('',tx('sy_relik')+': '+S.relik.map(r=>r.nama+(r.createdAt?` [${fmt(r.createdAt)}]`:'')+(r.yangDijaga?' ('+r.yangDijaga+')':'')).join('; '));
  }
  const rhM=(S.relikHistory||[]).filter(x=>x&&x.ts>=mA&&x.ts<mB);
  if(rhM.length){
    tailLines.push('',`${tx('ch_sy_relik_hist')}: ${rhM.map(x=>`[${fmt(x.ts)}] ${tx('ch_sy_relik_'+x.aksi)}: ${x.prevNama?`${x.prevNama} -> ${x.nama}`:x.nama}`).join('; ')}`);
  }
  tailLines.push('',tx('sy_mon_h'));
  if(j.monster.length){
    tailLines.push(tx('sy_mon',j.monster.length));
    const mon=formatMonsterLines(j.monster,3000);
    tailLines.push(...mon.lines);
    if(mon.cut)tailLines.push(tx('sy_qcut',mon.cut));
  }else{
    tailLines.push(tx('sy_mon_none'));
  }
  tailLines.push('',...eLines);
  const moodLbl=n=>{
    const parts=(Array.isArray(n.tags)?n.tags:[]).filter(k=>NOTE_MOODS.includes(k)).map(k=>tx('n_'+k));
    if(!parts.length&&['ide','jurnal','refleksi'].includes(n.tag))parts.push(n.tag);
    return parts.join(', ');
  };
  const nLines=j.notes.slice().sort((a,b)=>(a.t||0)-(b.t||0)).map(x=>{const m=moodLbl(x);return `- [${fmt(x.t)}${m?', '+m:''}] ${x.text.replace(/\s+/g,' ').trim()}`});
  let cut=0;
  const fixedLen=lines.join('\n').length+tailLines.join('\n').length+60;
  while(nLines.length&&(fixedLen+nLines.join('\n').length)>STORY_MAX){nLines.pop();cut++}
  if(nLines.length){lines.push('',tx('sy_notes'),...nLines);if(cut)lines.push(tx('sy_cut',cut))}
  else if(cut)lines.push('',tx('sy_notes'),tx('sy_cut',cut));
  lines.push(...tailLines);
  return promptBlock+'\n\n'+lines.join('\n');
}
// Helper untuk mengelompokkan nama item hadiah dengan format Nama (xN)
function formatGroupedRewards(names){
  if(!names||!names.length)return '';
  const counts=new Map();
  for(const n of names){
    counts.set(n,(counts.get(n)||0)+1);
  }
  return Array.from(counts.entries()).map(([n,c])=>c>1?`${n} (x${c})`:n).join(', ');
}

function storyMarkdown(){
  const j=jd(), P=S.profile, m=mName(mo);
  const periodLbl=S.lang==='id'?`Periode: ${m} ${yr}`:`Period: ${m} ${yr}`;
  const lines=[`# ${storyTitle()}`,'',monthlyChroniclePrompt(),'','---','',periodLbl,'',`## ${tx('sy_prof')}`];
  if(P.name)lines.push(`- ${tx('sy_name')}: ${P.name}`);
  if(P.bio)lines.push(`- ${tx('sy_about')}: ${P.bio}`);
  if(P.personality.length)lines.push(`- ${tx('sy_pers')}: ${P.personality.map(x=>x.label+': '+x.value).join(', ')}`);
  if(P.characteristics.length)lines.push(`- ${tx('sy_char')}: ${P.characteristics.map(c=>c.title+(c.traits.length?' ('+c.traits.join(', ')+')':'')).join('; ')}`);
  if(P.hobbies.length)lines.push(`- ${tx('sy_hob')}: ${P.hobbies.map(h=>h.name).join(', ')}`);
  if(P.learning.length)lines.push(`- ${tx('sy_learn')}: ${P.learning.map(x=>`${x.topic} (${tx('ls_'+x.status)})`).join(', ')}`);
  if(P.skills.length)lines.push(`- ${tx('sy_skill')}: ${P.skills.map(s=>`${s.name} [${tx('lv_'+LV.indexOf(s.level))}${s.desc?' - '+s.desc:''}]`).join(', ')}`);
  const moodLbl=n=>{
    const parts=(Array.isArray(n.tags)?n.tags:[]).filter(k=>NOTE_MOODS.includes(k)).map(k=>tx('n_'+k));
    if(!parts.length&&['ide','jurnal','refleksi'].includes(n.tag))parts.push(n.tag);
    return parts.join(', ');
  };
  const nLines=j.notes.slice().sort((a,b)=>(a.t||0)-(b.t||0)).map(x=>{const m=moodLbl(x);return `- [${fmt(x.t)}${m?', '+m:''}] ${x.text.replace(/\s+/g,' ').trim()}`});
  if(nLines.length)lines.push('',`## ${tx('sy_notes')}`,...nLines);
  lines.push('',`## ${tx('sy_mn')}`);
  const mLines=j.mini.map(q=>tx('sy_mn1',q.title,fmt(q.doneAt),q.reflection||tx('sy_nr')));
  lines.push(...(mLines.length?mLines:[tx('sy_none2')]));
  lines.push('',`## ${tx('sy_bos')}`);
  const bLines=j.bos.map(q=>{const k=S.quests.filter(x=>x.parentId===q.id).map(x=>x.title).join(', ');return tx('sy_bos1',q.title,fmt(q.doneAt),k||tx('sy_none'),q.reflection||tx('sy_nr'))});
  lines.push(...(bLines.length?bLines:[tx('sy_none2')]));
  const chAktif=chapterAktif();
  if(chAktif)lines.push('',`## ${tx('sy_labos')}`,`- ${chAktif.title} (${tx('ch_sy_status_start')}: ${fmt(chAktif.startedAt)})${chAktif.why?' — '+chAktif.why:''}`);
  const[mA,mB]=mRange(yr,mo);
  const chEvents=(S.chapters||[]).filter(c=>c&&(
    (c.startedAt>=mA&&c.startedAt<mB)||
    (c.completedAt>=mA&&c.completedAt<mB)||
    (c.archivedAt>=mA&&c.archivedAt<mB)
  ));
  if(chEvents.length){
    chEvents.forEach(c=>{
      const isC=c.status==='completed';
      const tEv=c.completedAt||c.archivedAt||c.startedAt;
      const lblEv=tx(isC?'ch_sy_status_comp':'ch_sy_status_arch');
      const reflLbl=tx(isC?'ch_refl_lbl':'ch_reason_lbl');
      lines.push(`- [${fmt(tEv)}] ${lblEv}: ${c.title}`+(c.reflection?` (${reflLbl}: ${c.reflection})`:''));
    });
  }
  if(Array.isArray(S.relik)&&S.relik.length)lines.push('',`## ${tx('sy_relik')}`,...S.relik.map(r=>`- ${r.nama}${r.createdAt?` [${fmt(r.createdAt)}]`:''}${r.yangDijaga?' ('+r.yangDijaga+')':''}`));
  const rhM=(S.relikHistory||[]).filter(x=>x&&x.ts>=mA&&x.ts<mB);
  if(rhM.length){
    lines.push('',`## ${tx('ch_sy_relik_hist')}`,...rhM.map(x=>`- [${fmt(x.ts)}] ${tx('ch_sy_relik_'+x.aksi)}: ${x.prevNama?`${x.prevNama} -> ${x.nama}`:x.nama}`));
  }
  lines.push('',`## ${tx('sy_mon_h')}`);
  if(j.monster.length){
    lines.push(tx('sy_mon',j.monster.length),...formatMonsterLines(j.monster,0).lines);
  }else{
    lines.push(tx('sy_mon_none'));
  }
  const energyHead=S.lang==='id'?'SINYAL ENERGI HARIAN (KONTEKS SAJA)':'DAILY ENERGY SIGNAL (CONTEXT ONLY)';
  const energyNote=S.lang==='id'
    ?'Gunakan daftar ini hanya untuk membaca naik-turunnya energi dan ritme harian di balik layar. Jangan dikutip sebagai laporan angka di dalam cerita, kecuali angka tersebut disebut sendiri di catatan jurnal.'
    :'Use this list only to read shifts in daily energy and pace behind the scenes. Do not quote it as a numeric report inside the story, unless a number is explicitly mentioned in the journal entries.';
  lines.push('',`## ${energyHead}`,energyNote,j.T?tx('sy_cons1',j.pc,j.D,j.T,j.days.filter(x=>x.r).length):tx('sy_norec'));
  j.days.filter(x=>x.r).forEach(({i,r})=>{
    const total=Math.max(0,Math.round(Number(r.t)||0)), done=Math.min(total,Math.max(0,Math.round(Number(r.d)||0)));
    lines.push(tx('sy_cons_day',`${yr}-${pad(mo+1)}-${pad(i)}`,done,total,total?Math.round(done/total*100):0));
  });
  return lines.join('\n');
}
// Daftar 7 sub-tab Perjalanan agar vJourney() dan bottom sheet mobile tetap sinkron
const JOURNEY_TABS=[['daily','jt_daily','calendar'],['bos','jt_bos','trophy'],['mini','jt_mini','award'],['koin','jt_koin','coins'],['shop','jt_shop','bag'],['cerita','jt_cerita','sparkles'],['labos','jt_labos','flame']];
let jMenuOpen=false;
// Merender log Perjalanan dengan tujuh sub-tab; state lama 'catatan' diarahkan ke Daily.
function vJourney(){
  if(jTab==='catatan')jTab='daily';
  const cur=new Date().getFullYear(), yrs=[cur], j=jd();
  [...Object.keys(S.dayLog).map(k=>+k.slice(0,4)),...S.quests.map(q=>q.doneAt&&new Date(q.doneAt).getFullYear()),...S.coinLog.map(l=>new Date(l.t).getFullYear()),...S.notes.map(x=>new Date(x.t).getFullYear())]
    .filter(y=>y&&!yrs.includes(y)).forEach(y=>yrs.push(y));
  yrs.sort((a,b)=>b-a);
  const mNames=tx('mn').split(',');
  const sel=`<div class="j-ym"><select id="mo" aria-label="${tx('month')}">${mNames.map((n,i)=>`<option value="${i}" ${i===mo?'selected':''}>${n}</option>`).join('')}</select>
    <select id="yr" aria-label="${tx('year')}">${yrs.map(y=>`<option value="${y}" ${y===yr?'selected':''}>${y}</option>`).join('')}</select></div>`;
  const curTab=JOURNEY_TABS.find(([k])=>k===jTab)||JOURNEY_TABS[0];
  const bar=`<aside class="j-menu"><button type="button" class="b picker-btn j-toggle" data-a="jtm" aria-haspopup="dialog"><span class="picker-btn-l">${ico(curTab[2])}<span>${tx(curTab[1])}</span></span><svg class="picker-chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg></button><div class="jg" id="j-tablist" role="tablist">${JOURNEY_TABS.map(([k,t,ic])=>`<button type="button" role="tab" class="jc ${jTab===k?'on':''}" data-a="jt" data-k="${k}" aria-selected="${jTab===k}">${ico(ic)}<span>${tx(t)}</span></button>`).join('')}</div></aside>`;
  let body='';
  if(jTab==='daily'){
    const selD=cbDay&&j.days[cbDay-1]||j.days.find(x=>x.i===new Date().getDate()&&mo===new Date().getMonth()&&yr===cur)||[...j.days].reverse().find(x=>x.r||x.isRest)||j.days[0];
    const barDesc=x=>x.isRest?tx('rc_j_rest_tag'):(x.r&&x.r.t>0?`${x.r.d}/${x.r.t} (${Math.round(x.r.d/x.r.t*100)}%)`:tx('j_nodata'));
    const bars=j.days.map(x=>{const p=!x.isRest&&x.r&&x.r.t>0?Math.round(x.r.d/x.r.t*100):0, h=x.isRest?26:(x.r&&x.r.t>0?Math.max(10,p):12), lb=tx('j_day',x.i,barDesc(x));
      return `<button type="button" class="cb${selD&&selD.i===x.i?' sel':''}" data-a="cb" data-i="${x.i}" aria-label="${esc(lb)}" aria-pressed="${!!(selD&&selD.i===x.i)}"><i class="${x.isRest?'rest':(x.r&&x.r.t>0?'':'nb')}" style="height:${h}%"></i></button>`}).join('');
    const dCap=selD?tx('j_day',selD.i,barDesc(selD)):'';
    const monthPrefix=yr+'-'+pad(mo+1)+'-';
    const rdEntries=Object.entries((S.recovery&&S.recovery.restDays)||{}).filter(([k])=>k.startsWith(monthPrefix)).sort((a,b)=>b[0].localeCompare(a[0]));
    const rdHist=rdEntries.length?`<div class="c" style="margin-top:10px"><b>${tx('rc_j_rest_hist')}</b>${rdEntries.map(([k,v])=>`<div class="rc-hist-item"><div style="display:flex;justify-content:space-between;align-items:center;gap:6px"><small><b>${esc(k)}</b></small>${v&&v.canceledAt!=null?`<span class="rc-rest-badge">${tx('rc_j_canceled')}</span>`:`<span class="rc-rest-badge">${tx('rc_j_rest_tag')}</span>`}</div><p class="note" style="margin:4px 0 0;color:var(--ink)">${esc(v&&v.note?v.note:'')}</p></div>`).join('')}</div>`:'';
    body=`<div class="c"><small>${tx('j_pct')}</small><div class="big">${j.T?j.pc+'%':'—'}</div>
      <p class="note" style="margin-bottom:8px">${j.T?tx('j_sum',j.D,j.T,j.days.filter(x=>!x.isRest&&x.r&&x.r.t>0).length):tx('j_norec')}${j.restCount>0?' · <span class="rc-rest-badge">'+tx('rc_j_rest_cnt',j.restCount)+'</span>':''}</p>
      <div class="chart" style="height:108px;margin-top:6px">${bars}</div><div class="ax"><small>1</small><small>${j.days.length}</small></div>
      <p class="note" style="margin:6px 0 0"><b id="cbd">${esc(dCap)}</b> · <small>${tx('j_tap')}</small></p>
      <div class="j-chart-foot"><small>${tx('j_s1')}</small><b>${j.full}</b></div>
      <div class="acts" style="margin-top:8px"><button type="button" class="b s" onclick="if(typeof openRecoveryCamp==='function')openRecoveryCamp()">${tx('rc_open_btn')}</button></div></div>
      <div class="j-stats-grid"><div><b>${j.bos.length}</b><small>${tx('j_s2')}</small></div><div><b>${j.mini.length}</b><small>${tx('j_s3')}</small></div>
      <div><b>${j.monster.length}</b><small>${tx('j_s7')}</small></div><div><b>+${j.cin}</b><small>${tx('j_s4')}</small></div><div><b>-${j.cout}</b><small>${tx('j_s5')}</small></div><div><b>${j.bl.length}</b><small>${tx('j_s6')}</small></div></div>${rdHist}`;
  }else if(jTab==='bos'){
    body=j.bos.length?j.bos.map(q=>{const kids=S.quests.filter(x=>x.parentId===q.id), tt=tautanInfo(q);
      return `<div class="c">${tt?`<span class="lbm" title="${esc(tt.label)}">${tt.icon} ${esc(tt.label)}</span> `:''}<b>${esc(q.title)}</b><small style="display:block">${fmt(q.doneAt)}</small>
        ${photoView(q.photoIds)}${kids.length?`<p class="note">${tx('tp_mini')}: ${kids.map(k=>esc(k.title)).join(', ')}</p>`:`<p class="note">${tx('j_nomini')}</p>`}${rBox(q)}</div>`}).join(''):`<p class="empty">${tx('j_nobos')}</p>`;
  }else if(jTab==='mini'){
    body=j.mini.length?j.mini.map(q=>{const tt=tautanInfo(q), kids=S.quests.filter(x=>x.parentId===q.id);
      return `<div class="c">${tt?`<span class="lbm" title="${esc(tt.label)}">${tt.icon} ${esc(tt.label)}</span> `:''}<b>${esc(q.title)}</b><small style="display:block">${fmt(q.doneAt)}</small>${photoView(q.photoIds)}${kids.length?`<p class="note">${kids.map(k=>esc(k.title)).join(', ')}</p>`:''}${rBox(q)}</div>`}).join(''):`<p class="empty">${tx('j_nomn')}</p>`;
  }else if(jTab==='koin'){
    body=j.cl.length?`<div class="c"><p class="note" style="margin-top:0">${tx('j_inout',j.cin,j.cout)}${j.cl.length>80?' · '+tx('j_more',80,j.cl.length):''}</p>`+j.cl.slice(0,80).map(l=>`<div class="log"><span>${esc(l.why)}<small>${fmt(l.t)}</small></span><b class="${l.n>0?'in':'out'}">${l.n>0?'+':''}${l.n}</b></div>`).join('')+'</div>':`<p class="empty">${tx('j_nocoin')}</p>`;
  }else if(jTab==='shop'){
    body=j.bl.length?`<div class="c">${j.bl.length>80?`<p class="note" style="margin-top:0">${tx('j_more',80,j.bl.length)}</p>`:''}`+j.bl.slice(0,80).map(b=>`<div class="log"><span>${esc(b.name)}<small>${fmt(b.t)}</small></span><b class="out">-${b.price}</b></div>`).join('')+'</div>':`<p class="empty">${tx('j_noshop')}</p>`;
  }else if(jTab==='labos'){
    const L=chapterAktif(), A=(S.chapters||[]).filter(c=>c.status!=='aktif').sort((a,b)=>(b.completedAt||b.archivedAt||b.startedAt)-(a.completedAt||a.archivedAt||a.startedAt));
    const ctx={
      validBosIds:new Set((S.quests||[]).filter(q=>q.type==='bos'&&(q.status==='selesai'||q.done===true)).map(q=>q.id)),
      validMiniIds:new Set((S.quests||[]).filter(q=>q.type==='mini'&&(q.status==='selesai'||q.done===true)).map(q=>q.id)),
      validRelikIds:new Set((S.relik||[]).map(r=>r.id)),
      questMap:new Map((S.quests||[]).map(q=>[q.id,q])),
      relikMap:new Map((S.relik||[]).map(r=>[r.id,r]))
    };
    body=(L?`<div class="c"><small>${tx('lb_cur')}</small><b style="display:block;font-size:1.05rem;margin-top:2px">✦ ${esc(L.title)}</b><small>${tx('lb_since',fmt(L.startedAt))}</small>`
      +(L.why?`<p class="note" style="color:var(--ink)">${esc(L.why)}</p>`:'')+(L.futureScene?`<p class="note">“${esc(L.futureScene)}”</p>`:'')
      +photoView(L.photoIds)
      +`<div class="acts"><button type="button" class="b s" data-a="edlabos">${tx('lb_edit_btn')}</button></div></div>`:'')
    +(A.length?A.map(a=>{
      const {bosNames,miniNames,relikNames,showSum}=chapterArchiveSummary(a,ctx);
      const epilog=[bosNames.length?`${tx('ch_ep_bos')}: ${bosNames.map(esc).join(', ')}`:'',miniNames.length?`${tx('ch_ep_mini')}: ${miniNames.map(esc).join(', ')}`:'',relikNames.length?`${tx('ch_ep_relik')}: ${relikNames.map(esc).join(', ')}`:''].filter(Boolean).join(' · ');
      const isComp=a.status==='completed';
      const reflLbl=tx(isComp?'ch_refl_lbl':'ch_reason_lbl');
      return `<div class="c"><span class="t ${isComp?'selesai':''}">${tx(isComp?'lb_st_c':'lb_st_a')}</span><b style="display:block;margin-top:4px">${esc(a.title)}</b><small>${fmt(a.startedAt)} — ${fmt(a.completedAt||a.archivedAt||a.startedAt)}</small>`
      +(a.why?`<p class="note" style="color:var(--ink)">${esc(a.why)}</p>`:'')+(a.futureScene?`<p class="note">“${esc(a.futureScene)}”</p>`:'')
      +(showSum?`<p class="note">${tx('ch_sum',bosNames.length,miniNames.length,relikNames.length)}</p>`:'')
      +(epilog?`<p class="note">${epilog}</p>`:'')
      +(a.reflection?`<p class="note" style="color:var(--ink)"><b>${reflLbl}:</b> ${esc(a.reflection)}</p>`:'')
      +photoView(a.photoIds)
      +`<div class="acts j-arch-acts"><button type="button" class="b s" data-a="chstory" data-i="${esc(a.id)}">${tx('ch_story_btn')}</button><button type="button" class="b s" data-a="edch" data-i="${esc(a.id)}">${tx('edit')}</button><button type="button" class="b s b-danger-ghost" data-a="delch" data-i="${esc(a.id)}">${tx('del')}</button></div></div>`;
    }).join(''):`<p class="empty">${tx('lb_arc0')}</p>`);
  }else{
    body=`<div class="c"><b>${tx('g_head')} <button type="button" class="b s" data-a="tutq" data-k="story" aria-label="?">?</button></b>
      <h3 class="sub">${tx('g_how')}</h3><p class="note" style="margin:6px 0 0">${tx('g_guide')}</p>
      <p class="note" style="margin:6px 0 0">${tx('g_lim_tip')}</p>
      <h3 class="sub">${tx('g_prev')}</h3><pre class="pv" id="pv">${esc(story())}</pre>
      <div class="acts j-story-acts"><button type="button" class="b p" data-a="dlstory">${tx('st_dl_md')}</button><button type="button" class="b" data-a="shstory">${tx('st_share')}</button></div></div>`;
  }
  return sel+`<div class="j-split">${bar}<section class="j-pane" role="tabpanel">${body}</section></div>`;
}

/* ===== 9b. CATATAN BEBAS (LAYAR PENUH): tulis catatan tanpa judul, saring tag, cari, dan edit ===== */
