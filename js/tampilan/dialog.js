let dlgD=0, cdlgD=0, skip=0, wantF=0, fsDepth=0, qSearch='', nSearch='', nTagF='all', doneOpen=null, doneAuto=true, questLim=PAGE, doneLim=PAGE, nLim=PAGE, qSearchTimer=0, nSearchTimer=0, bkHide=false, cbFn=null, historyBackCallbacks=[];
function showC(){const d=$('#cdlg');if(!d.open){d.showModal();if(skip>0)wantF++;else if(hp({cdlg:1}))cdlgD++}} // tambah riwayat agar tombol Back menutup dialog konfirmasi dulu
function askConfirm(msg,fn,yesLbl){const d=$('#cdlg');d.classList.remove('tut');cbFn=fn;d.innerHTML=`<p class="cm">${esc(msg)}</p><div class="acts"><button type="button" class="b" data-a="no">${tx('cancel')}</button><button type="button" class="b p" data-a="yes">${esc(yesLbl||tx('yes'))}</button></div>`;showC()}
// Menutup dialog konfirmasi dan menjalankan aksi setelah riwayat browser tersinkron.
function closeC(run){const c=$('#cdlg'),f=cbFn;cbFn=null;c.classList.remove('tut');c.oncancel=null;if(c.open)c.close();if(cdlgD>0){cdlgD--;hback()}else if(wantF>0)wantF--;if(run&&f)afterHistoryBack(f)}
$('#cdlg').addEventListener('close',()=>{const c=$('#cdlg');if(c.open)return;cbFn=null;c.classList.remove('tut');c.oncancel=null;if(cdlgD>0){cdlgD--;hback()}else if(wantF>0)wantF--});
$('#busyDlg').addEventListener('cancel',e=>e.preventDefault());
const hp=s=>{try{history.pushState(s,'');return true}catch(e){return false}};
// Menjadwalkan satu langkah mundur pada riwayat browser sambil menandai popstate yang tertunda.
function hback(){skip++;try{history.back()}catch(e){skip=Math.max(0,skip-1);flushHistoryBackCallbacks()}}
// Menjalankan callback langsung atau menahannya hingga seluruh popstate penutupan selesai.
function afterHistoryBack(fn){if(typeof fn!=='function')return;if(skip>0)historyBackCallbacks.push(fn);else fn()}
// Mengosongkan callback navigasi setelah semua langkah riwayat tertunda selesai.
function flushHistoryBackCallbacks(){if(skip!==0||!historyBackCallbacks.length)return;const callbacks=historyBackCallbacks;historyBackCallbacks=[];callbacks.forEach(fn=>fn())}
function showD(){const d=$('#dlg');if(!d.open){d.showModal();if(skip>0)wantF++;else if(hp({dlg:1}))dlgD++}} // tambah riwayat agar tombol Back menutup dialog dulu
// Menutup dialog utama dan menjalankan callback opsional setelah popstate penutupan selesai.
function closeD(onAfterClose){const d=$('#dlg');if(d.open)d.close();if(dlgD>0){dlgD--;hback()}else if(wantF>0)wantF--;if(typeof pendingBackgroundRender!=='undefined'&&pendingBackgroundRender&&typeof isModalOrInputActive==='function'&&!isModalOrInputActive())render();if(typeof onAfterClose==='function')afterHistoryBack(onAfterClose)}
$('#dlg').addEventListener('close',()=>{abandonNoteEdit();if(dlgD>0){dlgD--;hback()}else if(wantF>0)wantF--});
$('#phlb').addEventListener('click',e=>{if(e.target.id==='phlb')e.currentTarget.close()});
window.addEventListener('popstate',()=>{
  if(skip>0){skip--;if(wantF>0){wantF--;if($('#cdlg').open){if(hp({cdlg:1}))cdlgD++}else if($('#dlg').open){if(hp({dlg:1}))dlgD++}else if(fsDepth>0){if(hp({fs:fsDepth}))fsDepth++}}if(skip===0)flushHistoryBackCallbacks();return}
  if(cdlgD>0||$('#cdlg').open){cdlgD=0;closeC(0);return}
  if(dlgD>0){dlgD=0;const d=$('#dlg');if(d.open)d.close();return}
  if(fs&&fsDepth>0){fsDepth--;fsPop()}});

const TUTORIAL_TIPS=['home','quest','shop','perjalanan','profil','pengaturan','labos','relik','coin','gm'];
// Menampilkan kartu tutorial sekali saja, mencatat kuncinya, dan menjalankan tindakan lanjutan setelah ditutup.
function maybeShowTutorial(key,onAfterClose,opts={}){
  if(!key||typeof S==='undefined'||!S?.prefs)return false;
  if(typeof TUTORIAL_KEYS!=='undefined'&&!TUTORIAL_KEYS.includes(key))return false;
  if(!Array.isArray(S.prefs.tutSeen))S.prefs.tutSeen=[];
  if(S.prefs.tutSeen.includes(key))return false;
  const c=$('#cdlg'), d=$('#dlg');
  if(!c||c.open||d?.open||typeof fs!=='undefined'&&fs&&opts.allowFs!==true)return false;
  S.prefs.tutSeen=[...new Set([...S.prefs.tutSeen,key])];
  if(typeof saveSoon==='function')saveSoon();else if(typeof save==='function')save();
  let closed=false;
  const finish=()=>{if(closed)return;closed=true;if(typeof onAfterClose==='function')onAfterClose()};
  cbFn=finish;
  c.classList.add('tut');
  c.innerHTML=`<div class="tut-box"><h2 style="margin:0 0 8px;font-size:1.1rem">${esc(tx('tut_'+key+'_t'))}</h2><p class="cm" style="margin:0 0 12px">${esc(tx('tut_'+key+'_b'))}</p><div class="acts"><button type="button" class="b p" data-a="yes">${esc(tx('tut_ok'))}</button></div></div>`;
  c.oncancel=e=>{e.preventDefault();closeC(1)};
  showC();
  return true;
}
// Panggilan lama dipertahankan sebagai alias agar kode lama tetap kompatibel.
function triggerTip(tipId){return maybeShowTutorial(tipId==='gear'?'pengaturan':tipId)}
