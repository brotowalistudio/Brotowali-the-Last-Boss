// @tugas: Adapter autentikasi dan sinkronisasi akun Supabase dengan fallback offline
(()=>{
  const supabaseApi=window.supabase;
  let client=null;
  let bootComplete=false;
  let sessionPromise=null;
  let sessionHydrationPromise=null;
  let sessionRefreshPromise=null;
  let nativeGoogleInitialized=false;
  let handledSessionToken='';
  const SESSION_REFRESH_LOCK=`btlb-supabase-session-refresh:${SUPABASE_URL}`;

  // Menormalisasi bentuk quote RPC agar UI menerima nama field yang konsisten.
  function normalizePremiumQuote(value){
    if(!value||typeof value!== 'object')throw new Error('Quote Lifetime Premium tidak valid.');
    const quote=Array.isArray(value)?value[0]:value;
    const rawUrl=quote.checkout_url??quote.checkoutUrl??quote.url;
    const checkoutUrl=typeof rawUrl==='string'&&/^https?:\/\/.+/i.test(rawUrl.trim())?rawUrl.trim():null;
    return{
      baseUsd:Number(quote.base_usd??quote.baseUsd??quote.base_price_usd??3),
      discountPct:Number(quote.discount_pct??quote.discountPct??quote.discount_percentage??0),
      finalUsd:Number(quote.final_usd??quote.finalUsd??quote.final_price_usd??3),
      bestWeeklyWs:Number(quote.best_weekly_ws??quote.bestWeeklyWs??0),
      checkoutUrl
    };
  }

  // Membuat klien Supabase hanya ketika bundel lokal berhasil dimuat.
  function createClient(){
    if(client)return client;
    if(!supabaseApi||typeof supabaseApi.createClient!== 'function')return null;
    client=supabaseApi.createClient(SUPABASE_URL,SUPABASE_ANON_KEY,{
      auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}
    });
    return client;
  }

  // Menunggu Supabase selesai memulihkan sesi tersimpan sebelum pemanggil memakainya.
  function getHydratedSession(activeClient){
    if(!sessionHydrationPromise){
      sessionHydrationPromise=Promise.resolve().then(()=>activeClient.auth.getSession())
        .finally(()=>{sessionHydrationPromise=null});
    }
    return sessionHydrationPromise
  }

  // Mengenali hanya error autentikasi permanen, bukan timeout atau kegagalan jaringan sementara.
  function isPermanentSessionAuthError(error){
    const status=Number(error?.status||error?.context?.status||0);
    const code=String(error?.code||'').toLowerCase();
    const message=typeof error?.message==='string'?error.message:'';
    return status===401||status===403||
      ['invalid_grant','refresh_token_not_found'].includes(code)||
      /\b(?:invalid_grant|refresh_token_not_found)\b/i.test(message)
  }

  // Mempertahankan rincian error Supabase dan menandai hanya kegagalan autentikasi permanen.
  function preserveSessionError(error){
    const preserved=new Error(error?.message||'Permintaan sesi Supabase gagal.');
    preserved.name=error?.name||'AuthApiError';
    preserved.code=error?.code||'';
    preserved.status=Number(error?.status||error?.context?.status||0);
    preserved.statusText=error?.statusText||'';
    preserved.details=error?.details||'';
    preserved.hint=error?.hint||'';
    if(error?.syncAuthExpired===true||isPermanentSessionAuthError(error))preserved.syncAuthExpired=true;
    return preserved
  }

  // Membuat error khusus hanya ketika hidrasi Supabase benar-benar tidak menemukan sesi.
  function missingSessionError(){
    const missing=new Error('Sesi login tidak ditemukan. Login ulang diperlukan.');
    missing.code='AUTH_SESSION_MISSING';
    missing.syncAuthExpired=true;
    return missing
  }

  // Menjalankan operasi sesi dalam Web Lock bersama agar tab lain tidak memakai token rotasi yang sama.
  function withSessionRefreshLock(task){
    const locks=window.navigator?.locks;
    if(locks&&typeof locks.request==='function'){
      return locks.request(SESSION_REFRESH_LOCK,{mode:'exclusive'},task);
    }
    return Promise.resolve().then(task)
  }

  // Memeriksa ulang sesi di dalam lock sebelum memutar refresh token.
  async function refreshSessionUnderLock(activeClient,uid){
    const {data,error}=await getHydratedSession(activeClient);
    if(error)throw preserveSessionError(error);
    let session=data?.session;
    if(!session){
      throw missingSessionError();
    }
    if(session.user?.id!==uid)throw new Error('Sesi login tidak cocok dengan pemilik state.');
    const expiresAt=Number(session.expires_at);
    if(Number.isFinite(expiresAt)&&expiresAt*1000>Date.now()+60000)return session;
    const {data:refreshData,error:refreshError}=await activeClient.auth.refreshSession(
      session.refresh_token?{refresh_token:session.refresh_token}:undefined
    );
    if(refreshError)throw preserveSessionError(refreshError);
    session=refreshData?.session;
    if(!session){
      const {data:hydratedData,error:hydratedError}=await getHydratedSession(activeClient);
      if(hydratedError)throw preserveSessionError(hydratedError);
      session=hydratedData?.session;
      if(!session)throw missingSessionError();
    }
    if(session.user?.id!==uid)throw new Error('Sesi login tidak cocok dengan pemilik state.');
    return session
  }

  // Mengunci refresh per tab dan lintas tab, lalu membagikan promise yang sedang berjalan.
  async function refreshSessionWithLock(activeClient,uid){
    if(sessionRefreshPromise)return sessionRefreshPromise;
    const pending=withSessionRefreshLock(()=>refreshSessionUnderLock(activeClient,uid));
    sessionRefreshPromise=pending;
    try{
      return await pending;
    }finally{
      if(sessionRefreshPromise===pending)sessionRefreshPromise=null;
    }
  }

  // Memastikan sesi pemilik sudah terhidrasi dan valid sebelum permintaan sinkronisasi.
  async function ensureSyncSession(activeClient,uid){
    const {data,error}=await getHydratedSession(activeClient);
    if(error)throw preserveSessionError(error);
    let session=data?.session;
    if(!session)throw missingSessionError();
    if(session.user?.id!==uid)throw new Error('Sesi login tidak cocok dengan pemilik state.');
    const expiresAt=Number(session.expires_at);
    if(!Number.isFinite(expiresAt)||expiresAt*1000<=Date.now()+60000){
      session=await refreshSessionWithLock(activeClient,uid);
    }
    return session
  }

  // Mempertahankan status HTTP PostgREST bersama kode dan pesan validasinya.
  function throwPostgrestError(result){
    const source=result?.error;
    if(!source)return;
    const error=new Error(source.message||'Permintaan sinkronisasi ditolak.');
    error.name=source.name||'PostgrestError';
    error.code=source.code||'';
    error.details=source.details||'';
    error.hint=source.hint||'';
    error.status=Number(result.status)||0;
    error.statusText=result.statusText||'';
    throw error
  }

  // Mengambil plugin Google Sign-In yang telah dibundel oleh Capacitor.
  function getNativeGooglePlugin(){
    return window.Capacitor?.Plugins?.SocialLogin||null;
  }

  // Menginisialisasi Google Sign-In native dengan Web Client ID sebagai audience Supabase.
  async function initializeNativeGoogle(){
    const plugin=getNativeGooglePlugin();
    if(!plugin||typeof plugin.initialize!=='function'||typeof plugin.login!=='function'){
      throw new Error('Plugin Google Sign-In native belum tersedia.');
    }
    if(!nativeGoogleInitialized){
      await plugin.initialize({
        google:{
          webClientId:GOOGLE_WEB_CLIENT_ID,
          skipAuthOnlyAuthorizationAfterSignIn:true
        }
      });
      nativeGoogleInitialized=true;
    }
    return plugin;
  }

  // Memulai OAuth web atau menukar ID token Google native menjadi sesi Supabase.
  async function connect(){
    const activeClient=createClient();
    if(!activeClient)throw new Error('Supabase belum tersedia. Periksa bundel lokal.');
    if(!window.Capacitor?.isNativePlatform()){
      const {data,error}=await activeClient.auth.signInWithOAuth({
        provider:'google',
        options:{redirectTo:window.location.origin+window.location.pathname}
      });
      if(error)throw error;
      return new Promise(()=>{});
    }
    const plugin=await initializeNativeGoogle();
    const login=await plugin.login({provider:'google',options:{}});
    const idToken=login?.result?.idToken;
    if(typeof idToken!== 'string'||!idToken.trim())throw new Error('Google Sign-In native tidak mengembalikan ID token.');
    const {data,error}=await activeClient.auth.signInWithIdToken({provider:'google',token:idToken});
    if(error)throw error;
    if(!data?.user)throw new Error('Supabase tidak membuat sesi akun dari ID token Google.');
    return data.user;
  }

  // Membaca profil dan snapshot state milik UID dari tabel Supabase.
  async function loadState(uid){
    const activeClient=createClient();
    if(!activeClient)throw new Error('Supabase belum tersedia.');
    const [profileResult,stateResult,quoteResult]=await Promise.all([
      activeClient.from('profiles').select('*').eq('id',uid).maybeSingle(),
      activeClient.from('user_states').select('*').eq('user_id',uid).maybeSingle(),
      activeClient.rpc('get_lifetime_premium_quote',{target_uid:uid})
    ]);
    let profile=profileResult.data;
    if(!profile&&(profileResult.error?.code==='PGRST116'||!profileResult.error)){
      const now=new Date().toISOString();
      const createdProfile=await activeClient.from('profiles').upsert({
        id:uid,
        display_name:null,
        best_weekly_ws:0,
        current_weekly_ws:0,
        updated_at:now
      },{onConflict:'id'}).select('*').single();
      if(createdProfile.error)throw createdProfile.error;
      profile=createdProfile.data;
    }else if(profileResult.error){
      throw profileResult.error;
    }
    if(stateResult.error)throw stateResult.error;
    let quote=null;
    if(quoteResult.error){
      console.warn('BTLB premium quote RPC unavailable, falling back to local calculation',quoteResult.error);
    }else if(quoteResult.data){
      try{quote=normalizePremiumQuote(quoteResult.data)}catch(_){quote=null}
    }
    return{
      profile,
      state:stateResult.data?.state_json||null,
      stateUpdatedAt:stateResult.data?.updated_at||null,
      quote
    };
  }

  // Mengambil quote Lifetime Premium resmi dari RPC Supabase.
  async function getPremiumQuote(uid){
    const activeClient=createClient();
    if(!activeClient)throw new Error('Supabase belum tersedia.');
    const {data,error}=await activeClient.rpc('get_lifetime_premium_quote',{target_uid:uid});
    if(error)throw error;
    return normalizePremiumQuote(data);
  }

  // Memanggil Edge Function create-polar-checkout dengan token sesi aktif untuk memperoleh URL checkout Polar.
  async function startPremiumCheckout(uid){
    const activeClient=createClient();
    if(!activeClient)throw new Error('Supabase belum tersedia.');
    const {data:sessionData,error:sessionError}=await activeClient.auth.getSession();
    if(sessionError)throw sessionError;
    const accessToken=sessionData?.session?.access_token;
    if(!accessToken)throw new Error('Sesi login tidak ditemukan.');
    try{
      const resp=await fetch(`${SUPABASE_URL}/functions/v1/create-polar-checkout`,{
        method:'POST',
        headers:{
          'Content-Type':'application/json',
          Authorization:`Bearer ${accessToken}`,
          apikey:SUPABASE_ANON_KEY
        },
        body:JSON.stringify({
          uid,
          best_weekly_ws:Number(S.account?.bestWeeklyWs)||0,
          win_streak:Number(S.account?.bestWeeklyWs)||0
        })
      });
      if(!resp.ok){
        const errBody=await resp.text().catch(()=>'');
        console.error('BTLB create-polar-checkout error:',resp.status,errBody);
        return{checkoutUrl:null,unavailable:true,status:resp.status,error:errBody};
      }
      const data=await resp.json().catch(()=>null);
      const rawUrl=data?.checkoutUrl??data?.checkout_url??data?.url;
      const checkoutUrl=typeof rawUrl==='string'&&/^https?:\/\/.+/i.test(rawUrl.trim())?rawUrl.trim():null;
      if(!checkoutUrl)console.error('BTLB create-polar-checkout invalid response:',data);
      return checkoutUrl?{checkoutUrl}:{checkoutUrl:null,unavailable:true};
    }catch(error){
      console.error('BTLB create-polar-checkout request failed:',error);
      return{checkoutUrl:null,unavailable:true};
    }
  }

  // Memanggil Edge Function google-calendar dengan JWT sesi Supabase aktif dan apikey.
  async function invokeCalendarFunction(payload){
    const activeClient=createClient();
    if(!activeClient)throw new Error('Supabase belum tersedia.');
    const {data:sessionData,error:sessionError}=await getHydratedSession(activeClient);
    if(sessionError)throw preserveSessionError(sessionError);
    let session=sessionData?.session;
    if(!session)throw missingSessionError();
    const expiresAt=Number(session.expires_at);
    if(Number.isFinite(expiresAt)&&expiresAt*1000<=Date.now()+60000&&session.user?.id){
      session=await refreshSessionWithLock(activeClient,session.user.id);
    }
    const accessToken=session?.access_token;
    if(!accessToken)throw missingSessionError();
    return fetch(`${SUPABASE_URL}/functions/v1/google-calendar`,{
      method:'POST',
      headers:{
        'Content-Type':'application/json',
        'Authorization':`Bearer ${accessToken}`,
        'apikey':SUPABASE_ANON_KEY
      },
      body:JSON.stringify(payload)
    });
  }

  // Memulai OAuth server-side Google Calendar melalui CalendarProvider.
  async function connectCalendar(){
    if(typeof CalendarProvider!=='undefined'&&typeof CalendarProvider.connect==='function'){
      return CalendarProvider.connect();
    }
    throw new Error('Penyedia Google Calendar belum tersedia.');
  }

  // Menyimpan status sinkronisasi Google Calendar pada profil akun.
  async function setCalendarSyncEnabled(uid,enabled){
    const activeClient=createClient();
    if(!activeClient)throw new Error('Supabase belum tersedia.');
    const {error}=await activeClient.from('profiles').update({
      calendar_sync_enabled:enabled,
      updated_at:new Date().toISOString()
    }).eq('id',uid);
    if(error)throw error;
  }

  // Menyimpan snapshot aplikasi dan ringkasan profil akun ke Supabase.
  async function syncState(uid,snapshot,profile,options={}){
    const activeClient=createClient();
    if(!activeClient)throw new Error('Supabase belum tersedia.');
    await ensureSyncSession(activeClient,uid);
    const existing=await activeClient.from('user_states').select('updated_at').eq('user_id',uid).maybeSingle();
    if(existing.error)throwPostgrestError(existing);
    const remoteMs=Date.parse(existing.data?.updated_at||'');
    const expectedMs=Date.parse(options?.expectedCloudUpdatedAt||'');
    const localMs=Number(snapshot?.localUpdatedAt)||0;
    if(Number.isFinite(remoteMs)&&((Number.isFinite(expectedMs)&&remoteMs>expectedMs)||
      (!Number.isFinite(expectedMs)&&localMs>0&&remoteMs>localMs))){
      const error=new Error('Konflik versi sinkronisasi.');
      error.code='SYNC_CONFLICT';
      error.remoteUpdatedAt=existing.data.updated_at;
      throw error;
    }
    const localTimestamp=Number(snapshot?.localUpdatedAt);
    const updatedAt=Number.isFinite(localTimestamp)&&localTimestamp>0
      ?new Date(localTimestamp).toISOString()
      :new Date().toISOString();
    const [stateResult,profileResult]=await Promise.all([
      activeClient.from('user_states').upsert({
        user_id:uid,
        state_json:snapshot,
        updated_at:updatedAt
      },{onConflict:'user_id'}),
      activeClient.from('profiles').upsert({
        id:uid,
        best_weekly_ws:Number(snapshot?.account?.bestWeeklyWs)||0,
        current_weekly_ws:Number(snapshot?.account?.currentWeeklyWs)||0,
        display_name:typeof profile?.name==='string'?profile.name.trim():null,
        updated_at:updatedAt
      },{onConflict:'id'})
    ]);
    if(stateResult.error)throwPostgrestError(stateResult);
    if(profileResult.error)throwPostgrestError(profileResult);
    return{saved:true,updatedAt};
  }

  // Mengakhiri sesi Supabase dan membersihkan referensi sesi aktif adapter.
  async function disconnect(){
    const activeClient=createClient();
    if(!activeClient)return;
    if(sessionRefreshPromise)await sessionRefreshPromise.catch(()=>{});
    return withSessionRefreshLock(async()=>{
      try{
        const {error}=await activeClient.auth.signOut();
        if(error)throw error;
      }finally{
        handledSessionToken='';
      }
    })
  }

  // Menyelesaikan sesi Supabase melalui kontrak akun tanpa memulai OAuth ulang.
  async function restoreSession(session){
    const user=session?.user;
    if(!user?.id)return;
    const token=session.access_token||user.id;
    if(handledSessionToken===token)return;
    handledSessionToken=token;
    try{
      const result=await AccountManager.completeLogin({
        uid:user.id,
        email:typeof user.email==='string'?user.email:null,
        displayName:typeof user.user_metadata?.full_name==='string'?user.user_metadata.full_name:null
      });
      if(result?.needsResolution&&typeof showAccountConflict==='function')showAccountConflict(result);
      if(typeof CalendarProvider!=='undefined'){
        const callbackRes=typeof CalendarProvider.processPendingCallback==='function'
          ?await CalendarProvider.processPendingCallback()
          :null;
        if(!callbackRes&&S.account?.isPremium&&typeof CalendarProvider.refreshStatus==='function'){
          await CalendarProvider.refreshStatus().catch(()=>{});
        }
      }
      const params=new URLSearchParams(window.location.search||'');
      if(params.get('checkout')==='success'){
        params.delete('checkout');
        const nextQuery=params.toString();
        window.history.replaceState(null,'',window.location.pathname+(nextQuery?'?'+nextQuery:''));
        let unlocked=S.account?.isPremium===true;
        if(!unlocked&&typeof AccountManager.checkPremiumStatus==='function'){
          if(typeof toast==='function')toast(tx('acc_checkout_verifying'));
          for(let attempt=0;attempt<5&&!unlocked;attempt++){
            await new Promise(r=>setTimeout(r,2000));
            try{
              const status=await AccountManager.checkPremiumStatus();
              if(status?.isPremium){unlocked=true;break}
            }catch(_){}
          }
        }
        if(typeof toast==='function'){
          toast(tx(unlocked?'acc_premium_unlocked':'acc_premium_pending'));
        }
      }
      if(window.location.hash){
        window.history.replaceState(null,'',window.location.pathname+window.location.search);
      }
      if(typeof render==='function')render();
    }catch(error){
      handledSessionToken='';
      console.warn('BTLB account session restore unavailable',error);
    }
  }

  // Memeriksa sesi setelah boot dan menjaga pemrosesan event auth tetap tunggal.
  async function recoverSession(){
    const activeClient=createClient();
    if(!activeClient)return;
    if(sessionPromise)return sessionPromise;
    sessionPromise=(async()=>{
      const {data,error}=await getHydratedSession(activeClient);
      if(error)throw preserveSessionError(error);
      if(data?.session)await restoreSession(data.session);
    })();
    try{
      await sessionPromise;
    }catch(error){
      console.warn('BTLB account session recovery unavailable',error);
    }finally{
      sessionPromise=null;
    }
  }

  // Menunggu event boot agar pemulihan tidak memotong proses state lokal.
  function startRecovery(){
    bootComplete=true;
    recoverSession();
  }

  // Menyimpan langganan Web Push pengguna ke tabel Supabase web_push_subscriptions.
  async function saveWebPushSubscription(uid,sub){
    const activeClient=createClient();
    if(!activeClient||!uid||!sub?.endpoint)return false;
    const {error}=await activeClient.from('web_push_subscriptions').upsert({
      user_id:uid,
      endpoint:sub.endpoint,
      p256dh:sub.p256dh,
      auth:sub.auth,
      updated_at:new Date().toISOString()
    },{onConflict:'endpoint'});
    if(error)throw error;
    return true;
  }

  // Menyinkronkan jadwal pengingat Web Push ke tabel Supabase web_push_reminders.
  async function upsertWebPushReminder(uid,rem){
    const activeClient=createClient();
    if(!activeClient||!uid||!rem?.item_id)return false;
    const {error}=await activeClient.from('web_push_reminders').upsert({
      user_id:uid,
      item_id:String(rem.item_id),
      title:String(rem.title||'BTLB'),
      body:String(rem.body||''),
      fire_at:rem.fire_at,
      sent:false
    },{onConflict:'user_id,item_id'});
    if(error)throw error;
    return true;
  }

  // Menghapus jadwal pengingat Web Push dari Supabase saat dibatalkan atau item selesai.
  async function deleteWebPushReminder(uid,itemId){
    const activeClient=createClient();
    if(!activeClient||!uid||!itemId)return false;
    const {error}=await activeClient.from('web_push_reminders')
      .delete()
      .eq('user_id',uid)
      .eq('item_id',String(itemId));
    if(error)throw error;
    return true;
  }

  window.BTLBWebPushSync={
    saveSubscription:saveWebPushSubscription,
    upsertReminder:upsertWebPushReminder,
    deleteReminder:deleteWebPushReminder
  };

  const activeClient=createClient();
  if(activeClient){
    AccountManager.configureProvider({
      connect,loadState,syncState,getPremiumQuote,startPremiumCheckout,
      connectCalendar,setCalendarSyncEnabled,invokeCalendarFunction,disconnect
    });
    activeClient.auth.onAuthStateChange((event,session)=>{
      if(!session||!['SIGNED_IN','INITIAL_SESSION'].includes(event))return;
      if(bootComplete)restoreSession(session);
    });
    const flushPendingSync=()=>{
      AccountManager.flushPendingSync().catch(error=>console.warn('BTLB pending account sync failed',error));
    };
    document.addEventListener('visibilitychange',()=>{
      if(document.visibilityState==='hidden')flushPendingSync();
    });
    window.addEventListener('pagehide',flushPendingSync);
    window.addEventListener('btlb:boot-complete',startRecovery,{once:true});
  }
})();
