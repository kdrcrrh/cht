// CERRAH HOCA TAKİPTE – AYARLAR
// Bu iki değer değişirse yalnız burayı düzeltin.

// Google Cloud > Google Auth Platform > İstemciler > Web istemcisi kimliği
var GOOGLE_CLIENT_ID = '660142167156-9q1ojnci41gkurk8798pf8ocl8qoc714.apps.googleusercontent.com';

// Eski adres (github.io) aynı hesabın başka projeleriyle aynı kökü paylaşır: oturum orada tutulmaz,
// sayfa yeni adrese taşınır. Oradaki eski oturum silinir.
if (location.hostname === 'kdrcrrh.github.io') {
  try { localStorage.removeItem('oturum'); sessionStorage.removeItem('token'); } catch (e) { /* depolama kapalı */ }
  location.replace('https://sflife.com.tr' + location.pathname + location.search + location.hash);
}

// Arka uç Cloudflare'de: sflife.com.tr/cht/api
// Site eski adresten (github.io) açıldıysa: yeni sunucuya gerçekten ulaşılıyorsa doğrudan o kullanılır,
// ulaşılamıyorsa istekler aşağıdaki Google köprüsünden geçer (aynı veri, biraz daha yavaş).
var ARKA_UC = 'https://script.google.com/macros/s/AKfycbxyyNsf97h4OuzzzMqGzc3ANXdjlC-ce_EZLd1r2Y1d64yO42gnbCJBDYf_c41SjfGkbQ/exec';
if (location.hostname === 'sflife.com.tr') {
  ARKA_UC = '/cht/api';
} else {
  fetch('https://sflife.com.tr/cht/api').then(function (c) { return c.json(); }).then(function (y) {
    if (y.mesaj === 'CHT arka ucu çalışıyor.') ARKA_UC = 'https://sflife.com.tr/cht/api';
  }).catch(function () { /* köprüyle devam */ });
}
