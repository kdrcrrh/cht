// CERRAH HOCA TAKİPTE – UYGULAMA
// Akış: Google ile giriş → token arka uca "ben" diye sorulur → rolüne göre ekran açılır.

var token = sessionStorage.getItem('token') || '';

// Arka uca istek gönderir. Sonuç: { tamam: true/false, ... }
// Not: Content-Type yazılmıyor (text/plain), böylece tarayıcı ek izin isteği yapmaz.
function arkaUc(islem, veri) {
  return fetch(ARKA_UC, {
    method: 'POST',
    body: JSON.stringify({ islem: islem, token: token, veri: veri || {} })
  }).then(function (c) { return c.json(); });
}

// Yalnız istenen ekranı gösterir.
function ekranGoster(id) {
  document.querySelectorAll('.ekran').forEach(function (e) {
    e.classList.toggle('gizli', e.id !== id);
  });
}

function mesaj(metin) {
  document.getElementById('giris-mesaj').textContent = metin || '';
}

// Google girişten sonra burayı çağırır.
function girisYapildi(cevap) {
  token = cevap.credential;
  sessionStorage.setItem('token', token);
  kimimBen();
}

// Arka uca "ben kimim" diye sorar, rolüne göre ekranı açar.
function kimimBen() {
  mesaj('Kontrol ediliyor…');
  arkaUc('ben').then(function (c) {
    if (!c.tamam) {
      cikis();
      mesaj(c.hata);
      return;
    }
    mesaj('');
    var k = c.kullanici;
    if (k.rol === 'ogretmen') {
      document.getElementById('ogretmen-ad').textContent = k.ad;
      ekranGoster('ekran-ogretmen');
    } else {
      document.getElementById('ogrenci-ad').textContent = k.ad;
      ekranGoster('ekran-ogrenci');
    }
  }).catch(function () {
    mesaj('Bağlantı kurulamadı. İnterneti kontrol edip tekrar deneyin.');
  });
}

function cikis() {
  token = '';
  sessionStorage.removeItem('token');
  if (window.google) google.accounts.id.disableAutoSelect();
  ekranGoster('ekran-giris');
}

document.querySelectorAll('[data-cikis]').forEach(function (d) {
  d.addEventListener('click', cikis);
});

// Google kütüphanesi yüklenince düğmeyi çizer.
window.onload = function () {
  google.accounts.id.initialize({
    client_id: GOOGLE_CLIENT_ID,
    callback: girisYapildi,
    auto_select: true
  });
  google.accounts.id.renderButton(document.getElementById('google-dugme'), {
    theme: 'filled_black', size: 'large', shape: 'pill', text: 'signin_with', locale: 'tr'
  });
  if (token) kimimBen();
};

// Ana ekrana eklenebilir uygulama (çevrimdışı önbellek yok, yalnız kurulum için).
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js');
