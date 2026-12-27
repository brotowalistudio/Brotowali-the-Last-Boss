// @tugas: Resolver plugin native Capacitor (Filesystem, Share, LocalNotifications) dengan cache aman.
(function(global){
  let cachedCapacitor=null;
  const cachedPlugins={};

  // Mengambil instance plugin Capacitor ter-cache — input: nama plugin — efek: mengisi cache
  function getPlugin(name){
    const capacitor=global.Capacitor;
    if(!capacitor)return null;
    if(cachedCapacitor!==capacitor){
      cachedCapacitor=capacitor;
      cachedPlugins.Filesystem=null;
      cachedPlugins.Share=null;
      cachedPlugins.LocalNotifications=null;
    }

    let plugin=capacitor.Plugins?.[name]||cachedPlugins[name];
    if(!plugin&&typeof capacitor.registerPlugin==='function'){
      plugin=capacitor.registerPlugin(name);
      cachedPlugins[name]=plugin;
    }
    if(!plugin)return null;
    if(typeof capacitor.isPluginAvailable==='function'&&!capacitor.isPluginAvailable(name))return null;
    return plugin;
  }

  global.getFilesystemPlugin=()=>getPlugin('Filesystem');
  global.getSharePlugin=()=>getPlugin('Share');
  global.getLocalNotificationsPlugin=()=>getPlugin('LocalNotifications');
})(window);
