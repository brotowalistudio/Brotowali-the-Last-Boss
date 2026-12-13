// @tugas: Kontrak adapter Google Calendar untuk koneksi, sinkronisasi pengingat, dan penghapusan acara
const unavailableCalendarProvider={
  async connect(){throw new Error('Google Calendar adapter belum dikonfigurasi.')},
  async disconnect(){throw new Error('Google Calendar adapter belum dikonfigurasi.')},
  async syncTaskReminder(){throw new Error('Google Calendar adapter belum dikonfigurasi.')},
  async removeReminder(){throw new Error('Google Calendar adapter belum dikonfigurasi.')}
};
let calendarProvider=unavailableCalendarProvider;
// Menolak sinkronisasi kalender sebelum akun Premium aktif agar placeholder tidak membuka akses bagi akun gratis.
function requirePremiumCalendar(){
  if(typeof S==='undefined'||!S.account?.isPremium)throw new Error('Google Calendar memerlukan akun Premium.')}
// Mendaftarkan adapter kalender yang memenuhi seluruh kontrak tanpa mengikat aplikasi pada Google API.
function configureCalendarProvider(provider){
  const methods=['connect','disconnect','syncTaskReminder','removeReminder'];
  if(!provider||methods.some(method=>typeof provider[method]!=='function')){
    throw new TypeError('CalendarProvider harus menyediakan connect, disconnect, syncTaskReminder, dan removeReminder.');
  }
  calendarProvider=provider;
}
const CalendarProvider={
  connect(...args){requirePremiumCalendar();return calendarProvider.connect(...args)},
  disconnect(...args){return calendarProvider.disconnect(...args)},
  syncTaskReminder(...args){requirePremiumCalendar();return calendarProvider.syncTaskReminder(...args)},
  removeReminder(...args){return calendarProvider.removeReminder(...args)}
};
