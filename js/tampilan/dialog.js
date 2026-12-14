let dlgD=0, cdlgD=0, skip=0, wantF=0, fsDepth=0, qSearch='', nSearch='', nTagF='all', doneOpen=null, doneAuto=true, questLim=PAGE, doneLim=PAGE, nLim=PAGE, qSearchTimer=0, nSearchTimer=0, bkHide=false, cbFn=null;
function showC(){const d=$('#cdlg');if(!d.open){d.showModal();if(skip>0)wantF++;else if(hp({cdlg:1}))cdlgD++}} // tambah riwayat agar tombol Back menutup dialog konfirmasi dulu
function askConfirm(msg,fn,yesLbl){const d=$('#cdlg');cbFn=fn;d.innerHTML=`<p class="cm">${esc(msg)}</p><div class="acts"><button type="button" class="b" data-a="no">${tx('cancel')}</button><button type="button" class="b p" data-a="yes">${esc(yesLbl||tx('yes'))}</button></div>`;showC()}
function closeC(run){const c=$('#cdlg'),f=cbFn;cbFn=null;if(c.open)c.close();if(cdlgD>0){cdlgD--;hback()}else if(wantF>0)wantF--;if(run&&f)f()}
$('#cdlg').addEventListener('close',()=>{if($('#cdlg').open)return;cbFn=null;if(cdlgD>0){cdlgD--;hback()}else if(wantF>0)wantF--});
$('#busyDlg').addEventListener('cancel',e=>e.preventDefault());
const hp=s=>{try{history.pushState(s,'');return true}catch(e){return false}};
function hback(){skip++;try{history.back()}catch(e){skip=Math.max(0,skip-1)}} // mundur 1 langkah riwayat browser tanpa memicu popstate
function showD(){const d=$('#dlg');if(!d.open){d.showModal();if(skip>0)wantF++;else if(hp({dlg:1}))dlgD++}} // tambah riwayat agar tombol Back menutup dialog dulu
function closeD(){const d=$('#dlg');if(d.open)d.close();if(dlgD>0){dlgD--;hback()}else if(wantF>0)wantF--;if(typeof pendingBackgroundRender!=='undefined'&&pendingBackgroundRender&&typeof isModalOrInputActive==='function'&&!isModalOrInputActive())render()}
$('#dlg').addEventListener('close',()=>{abandonNoteEdit();if(dlgD>0){dlgD--;hback()}else if(wantF>0)wantF--});
$('#phlb').addEventListener('click',e=>{if(e.target.id==='phlb')e.currentTarget.close()});
window.addEventListener('popstate',()=>{
  if(skip>0){skip--;if(wantF>0){wantF--;if($('#cdlg').open){if(hp({cdlg:1}))cdlgD++}else if($('#dlg').open){if(hp({dlg:1}))dlgD++}else if(fsDepth>0){if(hp({fs:fsDepth}))fsDepth++}}return}
  if(cdlgD>0||$('#cdlg').open){cdlgD=0;closeC(0);return}
  if(dlgD>0){dlgD=0;const d=$('#dlg');if(d.open)d.close();return}
  if(fs&&fsDepth>0){fsDepth--;fsPop()}});
