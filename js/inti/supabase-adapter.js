// @tugas: Adapter autentikasi dan sinkronisasi akun Supabase dengan fallback offline
(()=>{
  const supabaseApi=window.supabase;
  let client=null;
  let bootComplete=false;
  let sessionPromise=null;
  let nativeGoogleInitialized=false;
  let handledSessionToken='';

  // Membuat klien Supabase hanya ketika bundel lokal berhasil dimuat.
  function createClient(){
    if(client)return client;
    if(!supabaseApi||typeof supabaseApi.createClient!== 'function')return null;
    client=supabaseApi.createClient(SUPABASE_URL,SUPABASE_ANON_KEY,{
      auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}
    });
    return client;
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
        options:{redirectTo:window.location.origin}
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
    const [profileResult,stateResult]=await Promise.all([
      activeClient.from('profiles').select('*').eq('id',uid).maybeSingle(),
      activeClient.from('user_states').select('*').eq('user_id',uid).maybeSingle()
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
    return{profile,state:stateResult.data?.state_json||null};
  }

  // Menyimpan snapshot aplikasi dan ringkasan profil akun ke Supabase.
  async function syncState(uid,snapshot,profile){
    const activeClient=createClient();
    if(!activeClient)throw new Error('Supabase belum tersedia.');
    const now=new Date().toISOString();
    const [stateResult,profileResult]=await Promise.all([
      activeClient.from('user_states').upsert({
        user_id:uid,
        state_json:snapshot,
        updated_at:now
      },{onConflict:'user_id'}),
      activeClient.from('profiles').upsert({
        id:uid,
        best_weekly_ws:Number(snapshot?.account?.bestWeeklyWs)||0,
        current_weekly_ws:Number(snapshot?.account?.currentWeeklyWs)||0,
        display_name:typeof profile?.name==='string'?profile.name.trim():null,
        updated_at:now
      },{onConflict:'id'})
    ]);
    if(stateResult.error)throw stateResult.error;
    if(profileResult.error)throw profileResult.error;
    return{saved:true};
  }

  // Mengakhiri sesi Supabase dan membersihkan referensi sesi aktif adapter.
  async function disconnect(){
    const activeClient=createClient();
    if(!activeClient)return;
    const {error}=await activeClient.auth.signOut();
    if(error)throw error;
    handledSessionToken='';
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
      const {data,error}=await activeClient.auth.getSession();
      if(error)throw error;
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

  const activeClient=createClient();
  if(activeClient){
    AccountManager.configureProvider({connect,loadState,syncState,disconnect});
    activeClient.auth.onAuthStateChange((event,session)=>{
      if(!session||!['SIGNED_IN','INITIAL_SESSION'].includes(event))return;
      if(bootComplete)restoreSession(session);
    });
    window.addEventListener('btlb:boot-complete',startRecovery,{once:true});
  }
})();
