// Mendaftarkan plugin native yang dipakai oleh aplikasi berbasis skrip tanpa bundler.
var NativeFilesystem=typeof Capacitor!=='undefined'&&typeof Capacitor.registerPlugin==='function'
  ?Capacitor.registerPlugin('Filesystem'):null;
var NativeShare=typeof Capacitor!=='undefined'&&typeof Capacitor.registerPlugin==='function'
  ?Capacitor.registerPlugin('Share'):null;
