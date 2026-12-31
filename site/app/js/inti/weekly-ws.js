// @tugas: Evaluasi WS mingguan berdasarkan rekaman Daily dan menghitung diskon Google Calendar Sync
const WeeklyWS=(()=>{
  const BASE_PRICE=3, MAX_DISCOUNT=50, MIN_DAILIES=5;
  const dayDate=value=>{
    if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(value))return null;
    const[y,m,d]=value.split('-').map(Number),date=new Date(y,m-1,d,12);
    return date.getFullYear()===y&&date.getMonth()===m-1&&date.getDate()===d?date:null};
  const dateKey=date=>date.getFullYear()+'-'+String(date.getMonth()+1).padStart(2,'0')+'-'+String(date.getDate()).padStart(2,'0');
  // Mengembalikan tanggal Senin untuk tanggal ISO lokal, menjaga perhitungan tetap murni terhadap zona waktu perangkat.
  function weekStart(value){
    const date=dayDate(value);
    if(!date)return null;
    date.setDate(date.getDate()-((date.getDay()+6)%7));
    return dateKey(date)}
  function isActiveRest(recovery,key){
    const entry=recovery&&recovery.restDays&&recovery.restDays[key];
    return Boolean(entry&&entry.canceledAt==null)}
  // Menghitung status valid satu minggu dari hitungan Daily dan jumlah yang selesai pada setiap tanggal.
  function isValidWeek(dayLog,start,recovery=null){
    const startDate=dayDate(start);
    if(!startDate)return false;
    let total=0,done=0;
    for(let offset=0;offset<7;offset++){
      const date=new Date(startDate.getTime());
      date.setDate(date.getDate()+offset);
      const key=dateKey(date);
      if(isActiveRest(recovery,key))continue;
      const entry=dayLog&&dayLog[key];
      if(!entry)continue;
      if(!Number.isInteger(entry.t)||!Number.isInteger(entry.d)||entry.t<0||entry.d<0||entry.d>entry.t)return false;
      total+=entry.t;done+=entry.d;
    }
    return total>=MIN_DAILIES&&done===total}
  // Mengevaluasi semua minggu yang sudah berakhir, memperbarui streak beruntun dan mempertahankan rekor tertinggi.
  function evaluate(dayLog,account,now=new Date(),recovery=null){
    const nowDate=now instanceof Date?new Date(now.getTime()):new Date(now);
    if(!Number.isFinite(nowDate.getTime()))throw new TypeError('Waktu evaluasi WS tidak valid.');
    const thisMonday=weekStart(dateKey(nowDate));
    const previousMonday=dayDate(thisMonday);
    previousMonday.setDate(previousMonday.getDate()-7);
    const lastClosedWeek=dateKey(previousMonday);
    const knownDays=Object.keys(dayLog||{}).filter(key=>dayDate(key)).sort();
    let through=weekStart(account&&account.weeklyWsEvaluatedThrough);
    let start;
    if(through){
      start=dayDate(through);
      start.setDate(start.getDate()+7);
    }else{
      start=knownDays.length?dayDate(weekStart(knownDays[0])):dayDate(lastClosedWeek);
    }
    let current=Math.max(0,Math.floor(Number(account&&account.currentWeeklyWs)||0));
    let best=Math.max(current,Math.floor(Number(account&&account.bestWeeklyWs)||0));
    let changed=false;
    for(;dateKey(start)<=lastClosedWeek;start.setDate(start.getDate()+7)){
      const key=dateKey(start);
      current=isValidWeek(dayLog,key,recovery)?current+1:0;
      best=Math.max(best,current);
      through=key;
      changed=true;
    }
    return{
      currentWeeklyWs:current,
      bestWeeklyWs:best,
      weeklyWsEvaluatedThrough:through||account?.weeklyWsEvaluatedThrough||'',
      changed
    }}
  // Menghitung diskon Google Calendar Sync USD dengan batas maksimal lima puluh persen.
  function lifetimePrice(bestWeeklyWs){
    const effectiveWs=Math.min(Math.max(Math.floor(Number(bestWeeklyWs)||0),0),5);
    const discount=Math.min(effectiveWs*10,MAX_DISCOUNT);
    const price=Math.round(BASE_PRICE*(100-discount))/100;
    return{basePrice:BASE_PRICE,discountPct:discount,price}}
  return{weekStart,isValidWeek,evaluate,lifetimePrice,BASE_PRICE,MAX_DISCOUNT,MIN_DAILIES};
})();
