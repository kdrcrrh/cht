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
  // Form doluyken giriş yenilendiyse ekranı değiştirme, kaldığı yerden devam etsin.
  if (document.getElementById('ekran-giris').classList.contains('gizli')) {
    formMesaj('Giriş yenilendi. Tekrar "Kaydet"e bas.');
  } else {
    kimimBen();
  }
}

// Google kimliği 1 saat geçerlidir. Süresine 2 dakikadan az kaldıysa yenilenmeli.
function tokenTaze() {
  try {
    var govde = JSON.parse(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')));
    return govde.exp * 1000 - Date.now() > 2 * 60 * 1000;
  } catch (e) { return false; }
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
      bugunuYukle();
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

// data-git="ekran-..." olan düğmeler o ekrana götürür.
document.querySelectorAll('[data-git]').forEach(function (d) {
  d.addEventListener('click', function () {
    ekranGoster(d.dataset.git);
    if (d.dataset.git === 'ekran-ogrenci') bugunuYukle();
  });
});


// ─────────── ÖĞRENCİ ANA SAYFA ───────────

function yaz(id, deger) { document.getElementById(id).textContent = deger; }

function bugunuYukle() {
  arkaUc('bugun').then(function (c) {
    if (!c.tamam) return;
    yaz('bugun-soru', c.ozet.soru);
    yaz('bugun-d', c.ozet.dogru);
    yaz('bugun-y', c.ozet.yanlis);
    yaz('bugun-b', c.ozet.bos);
  });
}


// ─────────── SORU EKLE ───────────

var fotolar = { test: '', anahtar: '' };   // küçültülmüş fotoğraflar (base64 JPEG)

function formMesaj(metin) { yaz('f-mesaj', metin || ''); }

document.getElementById('soru-ekle-ac').addEventListener('click', function () {
  document.getElementById('soru-formu').reset();
  fotolar = { test: '', anahtar: '' };
  document.querySelectorAll('.foto-kutu').forEach(function (k) { k.classList.remove('dolu'); });
  sayaciGuncelle();
  formMesaj('');
  ekranGoster('ekran-soru');
});

// Harf kutularında yalnız A–E ve - kalsın, büyük harfe çevrilsin.
// (Türkçe klavyede "ı/i" vb. yanlışlıkla girilirse silinir.)
function harfleriTemizle(kutu, bosOlabilir) {
  var izin = bosOlabilir ? /[^A-E-]/g : /[^A-E]/g;
  kutu.value = kutu.value.toLocaleUpperCase('en').replace(izin, '');
}

var kCevap = document.getElementById('f-cevaplar');
var kAnahtar = document.getElementById('f-anahtar');
kCevap.addEventListener('input', function () { harfleriTemizle(kCevap, true); sayaciGuncelle(); });
kAnahtar.addEventListener('input', function () { harfleriTemizle(kAnahtar, false); sayaciGuncelle(); });

function sayaciGuncelle() {
  var s = document.getElementById('f-sayac');
  var a = kCevap.value.length, b = kAnahtar.value.length;
  s.className = 'soluk sayac';
  formMesaj('');
  if (!a && !b) { s.textContent = ''; return; }
  if (a === b) { s.textContent = '✓ ' + a + ' soru'; s.classList.add('iyi'); }
  else { s.textContent = 'Cevaplarım ' + a + ' · Anahtar ' + b + ' (eşit olmalı)'; s.classList.add('hata'); }
}

// Fotoğraf seçilince küçült ve önizlemeyi göster.
fotoBagla('f-test-foto', 'on-test', 'test');
fotoBagla('f-anahtar-foto', 'on-anahtar', 'anahtar');

function fotoBagla(girdiId, onizlemeId, ad) {
  var girdi = document.getElementById(girdiId);
  girdi.addEventListener('change', function () {
    var dosya = girdi.files[0];
    if (!dosya) return;
    if (!/^image\//.test(dosya.type)) { formMesaj('Lütfen bir fotoğraf seçin.'); return; }
    formMesaj('Fotoğraf hazırlanıyor…');
    kucult(dosya).then(function (veriAdresi) {
      fotolar[ad] = veriAdresi.split(',')[1];
      document.getElementById(onizlemeId).src = veriAdresi;
      girdi.closest('.foto-kutu').classList.add('dolu');
      formMesaj('');
    }).catch(function () {
      formMesaj('Bu fotoğraf açılamadı, başka bir tane deneyin.');
    });
  });
}

// Fotoğrafı uzun kenarı en çok 1600 px olan JPEG'e çevirir (≈ 200–600 KB).
function kucult(dosya) {
  return new Promise(function (tamam, hata) {
    var resim = new Image();
    var adres = URL.createObjectURL(dosya);
    resim.onload = function () {
      var oran = Math.min(1, 1600 / Math.max(resim.width, resim.height));
      var tuval = document.createElement('canvas');
      tuval.width = Math.round(resim.width * oran);
      tuval.height = Math.round(resim.height * oran);
      tuval.getContext('2d').drawImage(resim, 0, 0, tuval.width, tuval.height);
      URL.revokeObjectURL(adres);
      var sonuc = tuval.toDataURL('image/jpeg', 0.8);
      if (sonuc.length > 1.8 * 1024 * 1024 * 4 / 3) sonuc = tuval.toDataURL('image/jpeg', 0.6);
      tamam(sonuc);
    };
    resim.onerror = function () { URL.revokeObjectURL(adres); hata(); };
    resim.src = adres;
  });
}

// Kaydet: önce telefonda kontrol, sonra arka uca gönder.
document.getElementById('soru-formu').addEventListener('submit', function (olay) {
  olay.preventDefault();
  var veri = {
    kaynak: document.getElementById('f-kaynak').value.trim(),
    ders: document.getElementById('f-ders').value.trim(),
    cevaplar: kCevap.value,
    anahtar: kAnahtar.value,
    testFoto: fotolar.test,
    anahtarFoto: fotolar.anahtar
  };
  if (!veri.kaynak) return formMesaj('Kaynak kitabı yazın.');
  if (!veri.ders) return formMesaj('Ders/konu yazın.');
  if (!veri.cevaplar || !veri.anahtar) return formMesaj('Cevaplarınızı ve cevap anahtarını yazın.');
  if (veri.cevaplar.length !== veri.anahtar.length) return formMesaj('Cevaplarınız ile anahtar aynı sayıda olmalı.');
  if (!veri.testFoto) return formMesaj('Test fotoğrafını ekleyin.');
  if (!veri.anahtarFoto) return formMesaj('Cevap anahtarı fotoğrafını ekleyin.');

  if (!tokenTaze()) {
    formMesaj('Girişin yenilenmesi gerekiyor…');
    google.accounts.id.prompt();
    return;
  }

  var dugme = document.getElementById('f-kaydet');
  dugme.disabled = true;
  dugme.textContent = 'Kaydediliyor…';
  formMesaj('');

  arkaUc('kayitEkle', veri).then(function (c) {
    if (!c.tamam) { formMesaj(c.hata); return; }
    sonucuGoster(c.sonuc);
  }).catch(function () {
    formMesaj('Bağlantı kurulamadı. İnterneti kontrol edip tekrar deneyin.');
  }).then(function () {
    dugme.disabled = false;
    dugme.textContent = 'Kaydet ve kontrol et';
  });
});


// ─────────── SONUÇ ───────────

function sonucuGoster(s) {
  yaz('s-yuzde', '%' + s.yuzde);
  yaz('s-soru', s.soru + ' soru');
  yaz('s-d', s.dogru);
  yaz('s-y', s.yanlis);
  yaz('s-b', s.bos);
  var kutu = document.getElementById('s-yanlislar');
  kutu.innerHTML = '';
  s.yanlisNolar.forEach(function (no) {
    var c = document.createElement('span');
    c.className = 'cip no';
    c.textContent = no + '. soru';
    kutu.appendChild(c);
  });
  document.getElementById('s-yanlis-kart').classList.toggle('gizli', !s.yanlisNolar.length);
  ekranGoster('ekran-sonuc');
}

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
