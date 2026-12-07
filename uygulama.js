// CERRAH HOCA TAKİPTE – UYGULAMA
// Akış: Google ile giriş → token arka uca "ben" diye sorulur → rolüne göre ekran açılır.

// Google ile girişte kimlik bu sekmede tutulur; şifreyle girişte 30 günlük oturum cihazda kalır.
var token = sessionStorage.getItem('token') || localStorage.getItem('oturum') || '';
var benim = null;   // "ben" cevabı: { gmail, ad, rol, giris, sifreVar }

function sifreOturumu() { return token.indexOf('cht.') === 0; }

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
  // Alt menü yalnız öğrencinin üç ana ekranında görünür; açık olan ekranın düğmesi parlar.
  var menude = OGRENCI_MENU.indexOf(id) !== -1;
  var menu = document.getElementById('alt-menu');
  menu.classList.toggle('gizli', !menude);
  document.body.classList.toggle('menulu', menude);
  menu.querySelectorAll('button').forEach(function (d) {
    d.classList.toggle('secili', d.dataset.git === id);
  });
}
var OGRENCI_MENU = ['ekran-ogrenci', 'ekran-odevlerim', 'ekran-gecmis'];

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
    benim = k;
    document.getElementById('sifre-ipucu').classList.toggle('gizli', !!k.sifreVar || k.rol !== 'ogrenci');
    if (k.rol === 'ogretmen') {
      document.getElementById('ogretmen-ad').textContent = k.ad;
      ekranaGit('ekran-ogretmen');
    } else if (k.rol === 'kayitsiz') {
      yaz('k-gmail', k.gmail);
      ekranGoster('ekran-kayit');
    } else if (k.rol === 'bekliyor') {
      yaz('b-ad', k.ad);
      yaz('b-gmail', k.gmail);
      ekranGoster('ekran-bekliyor');
    } else {
      document.getElementById('ogrenci-ad').textContent = k.ad;
      ekranaGit('ekran-ogrenci');
    }
  }).catch(function () {
    mesaj('Bağlantı kurulamadı. İnterneti kontrol edip tekrar deneyin.');
  });
}

function cikis() {
  token = '';
  benim = null;
  sessionStorage.removeItem('token');
  localStorage.removeItem('oturum');
  if (window.google) google.accounts.id.disableAutoSelect();
  ekranGoster('ekran-giris');
}

document.querySelectorAll('[data-cikis]').forEach(function (d) {
  d.addEventListener('click', cikis);
});

// data-git="ekran-..." olan düğmeler o ekrana götürür.
document.querySelectorAll('[data-git]').forEach(function (d) {
  d.addEventListener('click', function () { ekranaGit(d.dataset.git); });
});

// Ekranı açar ve o ekranın güncel verisini yükler.
function ekranaGit(id) {
  ekranGoster(id);
  if (id === 'ekran-ogrenci') { bugunuYukle(); odevleriYukle(); kaynaklariYukle(); }
  if (id === 'ekran-odevlerim') odevleriYukle();
  if (id === 'ekran-gecmis') gecmisiYukle();
  if (id === 'ekran-ogretmen') { paneliYukle(); ogretmenOdevleriYukle(); }
  if (id === 'ekran-kaynaklar') kaynaklariListele();
  if (id === 'ekran-kaynak' && acikKaynak) kaynakDetayiYukle();
}


// ─────────── KAYIT OL ───────────

document.getElementById('kayit-formu').addEventListener('submit', function (olay) {
  olay.preventDefault();
  var veri = {
    no: document.getElementById('k-no').value.trim(),
    ad: document.getElementById('k-ad').value.trim(),
    onay: document.getElementById('k-onay').checked
  };
  if (!/^\d{1,6}$/.test(veri.no)) return yaz('k-mesaj', 'Okul numaranı yalnız rakamla yaz.');
  if (veri.ad.length < 3) return yaz('k-mesaj', 'Adını ve soyadını yaz.');
  if (!veri.onay) return yaz('k-mesaj', 'Devam etmek için kutuyu işaretleyip koşulları kabul et.');

  var dugme = document.getElementById('k-gonder');
  dugme.disabled = true;
  dugme.textContent = 'Kontrol ediliyor…';
  yaz('k-mesaj', '');
  arkaUc('kayitOl', veri).then(function (c) {
    if (!c.tamam) { yaz('k-mesaj', c.hata); return; }
    document.getElementById('kayit-formu').reset();
    kimimBen();   // bilgiler uyuştuysa ana sayfaya, şüpheliyse "onay bekleniyor" ekranına
  }).catch(function () {
    yaz('k-mesaj', 'Bağlantı kurulamadı. İnterneti kontrol edip tekrar dene.');
  }).then(function () {
    dugme.disabled = false;
    dugme.textContent = 'Kaydı tamamla';
  });
});

document.getElementById('b-yenile').addEventListener('click', kimimBen);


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

var formOdevi = null;   // ödev teslimi yapılıyorsa o ödev

document.getElementById('soru-ekle-ac').addEventListener('click', function () { formuAc(null); });

// Soru ekle formunu boş açar. Ödev verilirse kaynak ve konu dolu gelir.
function formuAc(odev) {
  formOdevi = odev;
  document.getElementById('soru-formu').reset();
  var serit = document.getElementById('f-odev');
  serit.classList.toggle('gizli', !odev);
  kaynakSeciminiCiz(odev ? odev.kaynak : '');
  if (odev) {
    serit.textContent = 'Ödev teslimi: ' + odev.kaynak + ' · s. ' + odev.sayfalar;
    document.getElementById('f-ders').value = 'Ödev s. ' + odev.sayfalar;
  }
  fotolar = { test: '', anahtar: '' };
  document.querySelectorAll('.foto-kutu').forEach(function (k) { k.classList.remove('dolu'); });
  sayaciGuncelle();
  formMesaj('');
  ekranGoster('ekran-soru');
}

// ─────────── KAYNAK KİTAP HAFIZASI ───────────
// Öğrencinin daha önce girdiği kaynaklar açılır listede gelir. Yeni yazılan ad listedekine
// çok benziyorsa (büyük/küçük harf, Türkçe harf, 1-2 harf hata) kabul edilmez, listeden seçilir.
// Aynı kurallar arka uçta da var (Kod.gs: kaynakAdi).

var kaynakListesi = { benim: [], genel: [] };
var YENI = '__yeni';

function kaynaklariYukle() {
  return arkaUc('kaynaklarim').then(function (c) {
    if (c.tamam) kaynakListesi = c.kaynaklar;
  }).catch(function () {});
}

function kaynakAnahtari(s) {
  var t = String(s || '').replace(/I/g, 'ı').replace(/İ/g, 'i').toLowerCase();
  var cevir = { 'ç': 'c', 'ğ': 'g', 'ı': 'i', 'ö': 'o', 'ş': 's', 'ü': 'u', 'â': 'a', 'î': 'i', 'û': 'u' };
  return t.replace(/[çğıöşüâîû]/g, function (h) { return cevir[h]; }).replace(/[^a-z0-9]/g, '');
}

function duzenlemeFarki(a, b) {
  var onceki = [], i, j;
  for (j = 0; j <= b.length; j++) onceki[j] = j;
  for (i = 1; i <= a.length; i++) {
    var simdiki = [i];
    for (j = 1; j <= b.length; j++) {
      simdiki[j] = Math.min(onceki[j] + 1, simdiki[j - 1] + 1, onceki[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    onceki = simdiki;
  }
  return onceki[b.length];
}

function benzerKaynak(yazilan, liste) {
  var a = kaynakAnahtari(yazilan), enIyi = null, enAz = 99;
  liste.forEach(function (ad) {
    var b = kaynakAnahtari(ad);
    var uzun = Math.max(a.length, b.length);
    var esik = uzun >= 8 ? 2 : (uzun >= 4 ? 1 : 0);
    var f = a === b ? 0 : duzenlemeFarki(a, b);
    if (f <= esik && f < enAz) { enAz = f; enIyi = ad; }
  });
  return enIyi;
}

var KISALTMALAR = ['tyt', 'ayt', 'yks', 'lgs', 'kpss', 'ydt', 'msü', 'meb', 'ösym', 'tm', 'mf', 'ea'];
function kaynakDuzelt(s) {
  return String(s || '').replace(/\s+/g, ' ').trim().split(' ').map(function (k, sira) {
    var kucuk = k.replace(/I/g, 'ı').replace(/İ/g, 'i').toLowerCase();
    if (sira > 0 && ['ve', 'ile', 'de', 'da', 'için', 'veya'].indexOf(kucuk) !== -1) return kucuk;
    if (/\d/.test(k) || KISALTMALAR.indexOf(kucuk) !== -1) return kucuk.replace(/i/g, 'İ').replace(/ı/g, 'I').toUpperCase();
    var ilk = kucuk.charAt(0);
    ilk = ilk === 'i' ? 'İ' : (ilk === 'ı' ? 'I' : ilk.toUpperCase());
    return ilk + kucuk.slice(1);
  }).join(' ');
}

// Açılır listeyi doldurur. secilecek: listede varsa seçilir, yoksa "yeni" kutusuna yazılır.
function kaynakSeciminiCiz(secilecek) {
  var sec = document.getElementById('f-kaynak-sec');
  var liste = kaynakListesi.benim;
  sec.innerHTML = '<option value="">Kaynak seç…</option>' +
    liste.map(function (ad) { return '<option>' + guvenli(ad) + '</option>'; }).join('') +
    '<option value="' + YENI + '">＋ Yeni kaynak ekle</option>';
  document.getElementById('f-kaynak').value = '';
  document.getElementById('f-kaynak-sec-kutu').classList.toggle('gizli', !liste.length);
  var var_olan = secilecek ? benzerKaynak(secilecek, liste) : null;
  if (var_olan) sec.value = var_olan;
  else if (secilecek || !liste.length) { sec.value = YENI; document.getElementById('f-kaynak').value = secilecek || ''; }
  else sec.value = '';
  kaynakKutusunuGuncelle();
}

function kaynakKutusunuGuncelle() {
  var yeni = document.getElementById('f-kaynak-sec').value === YENI;
  document.getElementById('f-kaynak-yeni-kutu').classList.toggle('gizli', !yeni);
  kaynakKontrol();
}

// Yeni yazılan adı kontrol eder. { ad, engel } döner ve altına not yazar.
function kaynakKontrol() {
  var not = document.getElementById('f-kaynak-not');
  var sec = document.getElementById('f-kaynak-sec');
  not.classList.add('gizli');
  if (sec.value !== YENI) return { ad: sec.value, engel: false };

  var yazilan = document.getElementById('f-kaynak').value.trim();
  if (!yazilan) return { ad: '', engel: false };
  var listede = benzerKaynak(yazilan, kaynakListesi.benim);
  if (listede) {
    not.innerHTML = '“' + guvenli(listede) + '” zaten listende. Aynı kaynağı yeniden yazamazsın, listeden seç. ' +
      '<button type="button" class="kucuk-dugme" id="f-kaynak-sec-dugme">Onu seç</button>';
    not.classList.remove('gizli');
    document.getElementById('f-kaynak-sec-dugme').addEventListener('click', function () {
      sec.value = listede;
      kaynakKutusunuGuncelle();
    });
    return { ad: listede, engel: true };
  }
  var ad = benzerKaynak(yazilan, kaynakListesi.genel) || kaynakDuzelt(yazilan);
  if (ad !== yazilan) {
    not.textContent = 'Şöyle kaydedilecek: ' + ad;
    not.classList.remove('gizli');
  }
  return { ad: ad, engel: false };
}

document.getElementById('f-kaynak-sec').addEventListener('change', kaynakKutusunuGuncelle);
document.getElementById('f-kaynak').addEventListener('input', kaynakKontrol);


// Harf kutularında yalnız A–E kalsın, büyük harfe çevrilsin.
// Cevaplarda boş soru için 0, nokta (.) ya da tire (-) yazılabilir; hepsi "-" olarak görünür.
// (Türkçe klavyede "ı/i" vb. yanlışlıkla girilirse silinir.)
function harfleriTemizle(kutu, bosOlabilir) {
  var m = kutu.value.toLocaleUpperCase('en');
  if (bosOlabilir) m = m.replace(/[0.,]/g, '-').replace(/[^A-E-]/g, '');
  else m = m.replace(/[^A-E]/g, '');
  kutu.value = m;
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
  var kaynak = kaynakKontrol();
  if (kaynak.engel) return formMesaj('Bu kaynak listende var; listeden seç.');
  var veri = {
    kaynak: kaynak.ad,
    ders: document.getElementById('f-ders').value.trim(),
    cevaplar: kCevap.value,
    anahtar: kAnahtar.value,
    testFoto: fotolar.test,
    anahtarFoto: fotolar.anahtar,
    odevNo: formOdevi ? formOdevi.no : '',
    onay: document.getElementById('f-onay').checked
  };
  if (!veri.kaynak) return formMesaj('Kaynak kitabı seç ya da yeni kaynak ekle.');
  if (!veri.ders) return formMesaj('Ders/konu yazın.');
  if (!veri.cevaplar || !veri.anahtar) return formMesaj('Cevaplarınızı ve cevap anahtarını yazın.');
  if (veri.cevaplar.length !== veri.anahtar.length) return formMesaj('Cevaplarınız ile anahtar aynı sayıda olmalı.');
  if (!veri.testFoto) return formMesaj('Test fotoğrafını ekleyin.');
  if (!veri.anahtarFoto) return formMesaj('Cevap anahtarı fotoğrafını ekleyin.');
  if (!veri.onay) return formMesaj('Kaydetmek için fotoğrafların sorumluluğunu kabul eden kutuyu işaretle.');

  if (!tokenTaze() && sifreOturumu()) {
    cikis();
    mesaj('Oturum süren doldu. Tekrar giriş yap.');
    return;
  }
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
    kaynaklariYukle();   // yeni kaynak eklendiyse listeye girsin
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


// ─────────── ÖDEVLERİM (öğrenci) ───────────

var DURUM_YAZI = { bekliyor: 'Bekliyor', teslim: 'Teslim edildi', gec: 'Geç teslim', gecti: 'Süresi geçti' };

// Metni HTML'e güvenle koymak için (tablodaki yazı kod gibi çalışmasın).
function guvenli(m) {
  return String(m).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
}

function odevleriYukle() {
  arkaUc('odevlerim').then(function (c) {
    if (!c.tamam) return;
    var bekleyen = c.odevler.filter(function (o) { return o.durum === 'bekliyor'; });
    yaz('bekleyen-sayi', bekleyen.length);
    odevleriCiz(c.odevler);
  });
}

function odevleriCiz(odevler) {
  var kutu = document.getElementById('odev-listesi');
  if (!odevler.length) { kutu.innerHTML = '<p class="soluk">Henüz ödev yok. 🎉</p>'; return; }
  // Sıra: bekleyen, süresi geçen, teslim edilenler
  var sira = { bekliyor: 0, gecti: 1, gec: 2, teslim: 3 };
  odevler.sort(function (a, b) { return sira[a.durum] - sira[b.durum]; });
  kutu.innerHTML = '';
  odevler.forEach(function (o) {
    var kart = document.createElement('section');
    kart.className = 'kart odev ' + o.durum;
    kart.innerHTML =
      '<div class="odev-ust"><b>' + guvenli(o.kaynak) + '</b><span class="etiket ' + o.durum + '">' + DURUM_YAZI[o.durum] + '</span></div>' +
      '<p>Sayfa ' + guvenli(o.sayfalar) + '</p>' +
      '<p class="soluk">Son tarih: ' + o.sonTarih + '</p>' +
      (o.not ? '<p class="soluk">Not: ' + guvenli(o.not) + '</p>' : '');
    if (o.durum === 'bekliyor' || o.durum === 'gecti') {
      var d = document.createElement('button');
      d.className = 'kucuk-dugme';
      d.textContent = 'Teslim et';
      d.addEventListener('click', function () { formuAc(o); });
      kart.appendChild(d);
    }
    kutu.appendChild(kart);
  });
}


// ─────────── ÖĞRETMEN: ÖDEV LİSTESİ ───────────

function ogretmenOdevleriYukle() {
  arkaUc('odevListesi').then(function (c) {
    var kutu = document.getElementById('ogretmen-odevler');
    if (!c.tamam) { kutu.innerHTML = '<p class="mesaj">' + guvenli(c.hata) + '</p>'; return; }
    if (!c.odevler.length) { kutu.innerHTML = '<p class="soluk">Henüz ödev verilmedi.</p>'; return; }
    kutu.innerHTML = '';
    c.odevler.forEach(function (o) {
      var tamam = o.kisi > 0 && o.teslim === o.kisi;
      var kart = document.createElement('section');
      kart.className = 'kart odev';
      kart.innerHTML =
        '<div class="odev-ust"><b>' + guvenli(o.kaynak) + '</b>' +
        '<span class="etiket ' + (tamam ? 'teslim' : (o.gecti ? 'gecti' : 'bekliyor')) + '">' +
        o.teslim + ' / ' + o.kisi + ' teslim</span></div>' +
        '<p>Sayfa ' + guvenli(o.sayfalar) + '</p>' +
        '<p class="soluk">Son tarih: ' + o.sonTarih + (o.gecti ? ' (geçti)' : '') + '</p>' +
        (o.eksikler.length ? '<p class="eksik">Teslim etmeyen: ' + o.eksikler.map(guvenli).join(', ') + '</p>' : '');
      kutu.appendChild(kart);
    });
  });
}


// ─────────── ÖĞRETMEN: ÖDEV VER ───────────

function odevMesaj(m) { yaz('o-mesaj', m || ''); }

document.getElementById('odev-ver-ac').addEventListener('click', function () {
  document.getElementById('odev-formu').reset();
  document.getElementById('o-ogrenciler').classList.add('gizli');
  // Varsayılan son tarih: 1 hafta sonra; geçmiş tarih seçilemesin.
  var bugun = new Date();
  var hafta = new Date(Date.now() + 7 * 864e5);
  document.getElementById('o-son').min = isoGun(bugun);
  document.getElementById('o-son').value = isoGun(hafta);
  odevMesaj('');
  ekranGoster('ekran-odev-ver');
  ogrencileriYukle();
});

function isoGun(t) {
  return t.getFullYear() + '-' + String(t.getMonth() + 1).padStart(2, '0') + '-' + String(t.getDate()).padStart(2, '0');
}

function ogrencileriYukle() {
  var kutu = document.getElementById('o-ogrenciler');
  kutu.innerHTML = '<p class="soluk">Yükleniyor…</p>';
  arkaUc('ogrenciler').then(function (c) {
    if (!c.tamam) { kutu.innerHTML = '<p class="mesaj">' + guvenli(c.hata) + '</p>'; return; }
    kutu.innerHTML = '';
    c.ogrenciler.forEach(function (s) {
      var l = document.createElement('label');
      l.className = 'satir';
      l.innerHTML = '<input type="checkbox" value="' + guvenli(s.gmail) + '"> ' + guvenli(s.ad);
      kutu.appendChild(l);
    });
  });
}

document.querySelectorAll('input[name="kime"]').forEach(function (r) {
  r.addEventListener('change', function () {
    document.getElementById('o-ogrenciler').classList.toggle('gizli', r.value !== 'SEC' || !r.checked);
  });
});

document.getElementById('odev-formu').addEventListener('submit', function (olay) {
  olay.preventDefault();
  var secim = document.querySelector('input[name="kime"]:checked').value;
  var veri = {
    kaynak: document.getElementById('o-kaynak').value.trim(),
    sayfalar: document.getElementById('o-sayfalar').value.trim(),
    sonTarih: document.getElementById('o-son').value,
    not: document.getElementById('o-not').value.trim(),
    kime: secim === 'TÜMÜ' ? 'TÜMÜ' :
      Array.prototype.map.call(document.querySelectorAll('#o-ogrenciler input:checked'), function (k) { return k.value; })
  };
  if (!veri.kaynak) return odevMesaj('Kaynak kitabı yazın.');
  if (!veri.sayfalar) return odevMesaj('Sayfa aralığını yazın.');
  if (!veri.sonTarih) return odevMesaj('Son tarihi seçin.');
  if (veri.kime !== 'TÜMÜ' && !veri.kime.length) return odevMesaj('En az bir öğrenci seçin.');

  var dugme = document.getElementById('o-gonder');
  dugme.disabled = true;
  dugme.textContent = 'Gönderiliyor…';
  arkaUc('odevVer', veri).then(function (c) {
    if (!c.tamam) { odevMesaj(c.hata); return; }
    ekranaGit('ekran-ogretmen');
  }).catch(function () {
    odevMesaj('Bağlantı kurulamadı. İnterneti kontrol edip tekrar deneyin.');
  }).then(function () {
    dugme.disabled = false;
    dugme.textContent = 'Ödevi gönder';
  });
});

// ─────────── ÖĞRETMEN PANELİ: ÖĞRENCİ LİSTESİ ───────────

function paneliYukle() {
  arkaUc('panel').then(function (c) {
    var kutu = document.getElementById('p-ogrenciler');
    if (!c.tamam) { kutu.innerHTML = '<p class="mesaj">' + guvenli(c.hata) + '</p>'; return; }
    var p = c.panel;
    yaz('p-giren', p.bugunGiren);
    yaz('p-toplam', p.ogrenciSayisi);
    yaz('p-soru', p.bugunSoru);
    bekleyenleriCiz(p.bekleyenler || []);
    if (!p.ogrenciler.length) {
      kutu.innerHTML = '<p class="soluk">Listede öğrenci yok. Yukarıdaki + Öğrenci ekle ile ekleyebilirsin.</p>';
      return;
    }
    kutu.innerHTML = '';
    p.ogrenciler.forEach(function (s) {
      var satir = document.createElement('button');
      satir.className = 'kart ogrenci-satir';
      if (s.kapali) satir.className += ' kapali';
      var alt = [];
      if (s.sinif) alt.push(s.sinif);
      if (s.kapali) alt.push('Kapalı');
      else alt.push(s.bugunKayit ? 'Bugün ' + s.bugunSoru + ' soru' : 'Bugün kayıt yok');
      if (s.geciken && !s.kapali) alt.push(s.geciken + ' ödev gecikti');
      satir.innerHTML =
        '<span class="nokta' + (s.kapali ? ' kapali' : s.uyari ? ' uyari' : '') + '"></span>' +
        '<span class="og-ad"><b>' + guvenli(s.ad) + '</b><small class="' + (s.uyari ? 'eksik' : 'soluk') + '">' + alt.join(' · ') + '</small></span>' +
        '<span class="og-sag"><b class="neon">' + (s.haftaYuzde === null ? '–' : '%' + s.haftaYuzde) + '</b><small class="soluk">7 gün · ' + s.haftaSoru + ' soru</small></span>';
      satir.addEventListener('click', function () { detayiAc(s.gmail, s.ad); });
      kutu.appendChild(satir);
    });
  });
}


// Üyelik onayı bekleyenler: bilgiler okul listesiyle uyuşmadı ya da başka Gmail'de kayıtlı.
function bekleyenleriCiz(liste) {
  var kutu = document.getElementById('p-bekleyenler');
  document.getElementById('p-bekleyen-kutu').classList.toggle('gizli', !liste.length);
  yaz('p-bekleyen-sayi', liste.length);
  kutu.innerHTML = '';
  liste.forEach(function (b) {
    var kart = document.createElement('section');
    kart.className = 'kart bekleyen';
    kart.innerHTML =
      '<b>' + guvenli(b.ad) + '</b>' +
      '<small class="soluk">' + guvenli([b.sinif || 'Sınıf yok', 'No ' + (b.no || '—'), b.gmail].join(' · ')) + '</small>' +
      (b.tarih ? '<small class="soluk">Başvuru: ' + guvenli(b.tarih) + '</small>' : '') +
      '<small class="eksik">⚠ ' + guvenli(b.not || 'Şüpheli kayıt') + '</small>' +
      '<div class="dugme-satir">' +
      '<button type="button" class="kucuk-dugme" data-is="uyelikOnayla">✓ Onayla</button>' +
      '<button type="button" class="kucuk-dugme tehlike" data-is="uyelikReddet">✕ Reddet</button></div>' +
      '<p class="mesaj"></p>';
    kart.querySelectorAll('[data-is]').forEach(function (d) {
      d.addEventListener('click', function () {
        var m = kart.querySelector('.mesaj');
        kart.querySelectorAll('button').forEach(function (x) { x.disabled = true; });
        m.textContent = 'İşleniyor…';
        arkaUc(d.dataset.is, { gmail: b.gmail }).then(function (c) {
          if (!c.tamam) { m.textContent = c.hata; kart.querySelectorAll('button').forEach(function (x) { x.disabled = false; }); return; }
          paneliYukle();
        }).catch(function () {
          m.textContent = 'Bağlantı kurulamadı.';
          kart.querySelectorAll('button').forEach(function (x) { x.disabled = false; });
        });
      });
    });
    kutu.appendChild(kart);
  });
}


// ─────────── ÖĞRENCİ DETAYI ───────────

var GUN_ADI = ['Paz', 'Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt'];

// Öğrenci detayından geri: nereden gelindiyse oraya (panel ya da kaynak detayı).
var detayGeri = 'ekran-ogretmen';
document.getElementById('d-geri').addEventListener('click', function () { ekranaGit(detayGeri); });

function detayiAc(gmail, ad, geri) {
  detayGeri = geri || 'ekran-ogretmen';
  yaz('d-ad', ad);
  var kutu = document.getElementById('d-icerik');
  kutu.innerHTML = '<p class="soluk">Yükleniyor…</p>';
  ekranGoster('ekran-detay');
  window.scrollTo(0, 0);
  yonetimiKapat();
  document.getElementById('d-yonet').classList.add('gizli');
  arkaUc('ogrenciDetay', { gmail: gmail }).then(function (c) {
    if (!c.tamam) { kutu.innerHTML = '<p class="mesaj">' + guvenli(c.hata) + '</p>'; return; }
    yonetimiDoldur(c.detay);
    detayiCiz(c.detay, kutu);
  });
}

// ─────────── ÖĞRETMEN: ÖĞRENCİ DÜZENLE / SİL ───────────

var acikOgrenci = null;

function yonetimiDoldur(d) {
  acikOgrenci = d;
  yaz('d-ad', d.ad);
  var bilgi = [d.sinif || 'Sınıf yok', d.no ? 'No ' + d.no : 'No yok', d.gmail];
  yaz('d-bilgi', bilgi.join(' · '));
  var durum = document.getElementById('d-durum');
  durum.className = 'etiket ' + (d.aktif ? 'teslim' : 'gecti');
  durum.textContent = d.aktif ? 'Açık' : 'Kapalı';
  yaz('d-sifre-durum', d.sifre ? 'Şifre: var (' + d.sifre.tarih + ')' : 'Şifre: yok (yalnız Google ile girer)');
  document.getElementById('d-sifre-sil').classList.toggle('gizli', !d.sifre);
  document.getElementById('d-yonet').classList.remove('gizli');
}

function yonetimiKapat() {
  document.getElementById('d-sifre').classList.add('gizli');
  document.getElementById('d-duzenle').classList.add('gizli');
  document.getElementById('d-sil').classList.add('gizli');
  yaz('d-f-mesaj', '');
  yaz('d-sil-mesaj', '');
}

document.getElementById('d-duzenle-ac').addEventListener('click', function () {
  if (!acikOgrenci) return;
  yonetimiKapat();
  document.getElementById('d-f-ad').value = acikOgrenci.ad;
  document.getElementById('d-f-no').value = acikOgrenci.no || '';
  document.getElementById('d-f-sinif').value = acikOgrenci.sinif || '';
  document.getElementById('d-f-aktif').checked = !!acikOgrenci.aktif;
  document.getElementById('d-duzenle').classList.remove('gizli');
});
document.getElementById('d-f-vazgec').addEventListener('click', yonetimiKapat);

document.getElementById('d-duzenle').addEventListener('submit', function (e) {
  e.preventDefault();
  var veri = {
    gmail: acikOgrenci.gmail,
    ad: document.getElementById('d-f-ad').value.trim(),
    no: document.getElementById('d-f-no').value.trim(),
    sinif: document.getElementById('d-f-sinif').value.trim().toLocaleUpperCase('tr'),
    aktif: document.getElementById('d-f-aktif').checked
  };
  if (veri.ad.length < 3) { yaz('d-f-mesaj', 'Ad soyad yazın.'); return; }
  if (veri.no && !/^\d{1,6}$/.test(veri.no)) { yaz('d-f-mesaj', 'Okul numarası yalnız rakam olmalı.'); return; }
  if (veri.sinif && !/^\d{1,2}\/[A-ZÇĞİÖŞÜ]$/.test(veri.sinif)) { yaz('d-f-mesaj', 'Sınıfı 9/A biçiminde yazın.'); return; }
  var dugme = document.getElementById('d-f-kaydet');
  dugme.disabled = true;
  yaz('d-f-mesaj', 'Kaydediliyor…');
  arkaUc('ogrenciGuncelle', veri).then(function (c) {
    dugme.disabled = false;
    if (!c.tamam) { yaz('d-f-mesaj', c.hata); return; }
    acikOgrenci.ad = c.ogrenci.ad; acikOgrenci.no = c.ogrenci.no;
    acikOgrenci.sinif = c.ogrenci.sinif; acikOgrenci.aktif = c.ogrenci.aktif;
    yonetimiKapat();
    yonetimiDoldur(acikOgrenci);
  }).catch(function () { dugme.disabled = false; yaz('d-f-mesaj', 'Bağlantı kurulamadı.'); });
});

document.getElementById('d-sil-ac').addEventListener('click', function () {
  if (!acikOgrenci) return;
  yonetimiKapat();
  document.getElementById('d-sil').classList.remove('gizli');
});
document.getElementById('d-sil-vazgec').addEventListener('click', yonetimiKapat);

document.getElementById('d-sil-evet').addEventListener('click', function () {
  var dugme = this;
  dugme.disabled = true;
  yaz('d-sil-mesaj', 'Siliniyor…');
  arkaUc('ogrenciSil', { gmail: acikOgrenci.gmail, onay: 'SİL' }).then(function (c) {
    dugme.disabled = false;
    if (!c.tamam) { yaz('d-sil-mesaj', c.hata); return; }
    acikOgrenci = null;
    yonetimiKapat();
    ekranaGit('ekran-ogretmen');
  }).catch(function () { dugme.disabled = false; yaz('d-sil-mesaj', 'Bağlantı kurulamadı.'); });
});

// Öğrencinin kendi geçmişi: öğretmenin gördüğü detayın aynısı.
function gecmisiYukle() {
  var kutu = document.getElementById('g-icerik');
  kutu.innerHTML = '<p class="soluk">Yükleniyor…</p>';
  window.scrollTo(0, 0);
  arkaUc('gecmisim').then(function (c) {
    if (!c.tamam) { kutu.innerHTML = '<p class="mesaj">' + guvenli(c.hata) + '</p>'; return; }
    detayiCiz(c.detay, kutu);
  }).catch(function () {
    kutu.innerHTML = '<p class="mesaj">Bağlantı kurulamadı.</p>';
  });
}

function detayiCiz(d, kutu) {
  kutu.innerHTML = '';

  // 1) Son 7 gün grafiği: çubuk boyu = soru, neon kısım = doğru
  var enCok = Math.max.apply(null, d.hafta.map(function (g) { return g.soru; }).concat([1]));
  var grafik = d.hafta.map(function (g) {
    var gunAd = GUN_ADI[new Date(g.gun + 'T12:00:00').getDay()];
    var boy = Math.round(g.soru / enCok * 100);
    var dogruOran = g.soru ? Math.round(g.dogru / g.soru * 100) : 0;
    return '<div class="cubuk-sutun"><small>' + (g.soru || '') + '</small>' +
      '<div class="cubuk" style="height:' + boy + '%"><div class="cubuk-dogru" style="height:' + dogruOran + '%"></div></div>' +
      '<small class="soluk">' + gunAd + '</small></div>';
  }).join('');
  var t = d.haftaToplam;
  var ozet = document.createElement('section');
  ozet.className = 'kart';
  ozet.innerHTML =
    '<div class="odev-ust"><span class="soluk">Son 7 gün</span><b class="neon">%' + t.yuzde + '</b></div>' +
    '<div class="grafik">' + grafik + '</div>' +
    '<div class="cipler"><span class="cip">' + t.soru + ' soru</span>' +
    '<span class="cip dogru">D <b>' + t.dogru + '</b></span>' +
    '<span class="cip yanlis">Y <b>' + t.yanlis + '</b></span>' +
    '<span class="cip">B <b>' + t.bos + '</b></span></div>';
  kutu.appendChild(ozet);

  // 2) Ödevler
  if (d.odevler.length) {
    var od = document.createElement('section');
    od.className = 'kart';
    od.innerHTML = '<span class="soluk">Ödevler</span>' + d.odevler.map(function (o) {
      return '<div class="odev-ust"><span>' + guvenli(o.kaynak) + ' · s. ' + guvenli(o.sayfalar) + '</span>' +
        '<span class="etiket ' + o.durum + '">' + DURUM_YAZI[o.durum] + '</span></div>';
    }).join('');
    kutu.appendChild(od);
  }

  // 3) Kayıtlar (en yeni üstte, son 30)
  var baslik = document.createElement('h3');
  baslik.textContent = 'Kayıtlar';
  kutu.appendChild(baslik);
  if (!d.kayitlar.length) {
    var bos = document.createElement('p');
    bos.className = 'soluk';
    bos.textContent = 'Henüz kayıt yok.';
    kutu.appendChild(bos);
  }
  d.kayitlar.forEach(function (k) {
    var kart = document.createElement('section');
    kart.className = 'kart';
    kart.innerHTML =
      '<div class="odev-ust"><b>' + guvenli(k.kaynak) + '</b><b class="neon">%' + k.yuzde + '</b></div>' +
      '<p class="soluk">' + guvenli(k.ders) + (k.odevNo ? ' · <span class="neon">Ödev</span>' : '') + '</p>' +
      '<p class="soluk kucuk">' + k.tarih + '</p>' +
      '<div class="cipler"><span class="cip">' + k.soru + ' soru</span>' +
      '<span class="cip dogru">D <b>' + k.dogru + '</b></span>' +
      '<span class="cip yanlis">Y <b>' + k.yanlis + '</b></span>' +
      '<span class="cip">B <b>' + k.bos + '</b></span></div>' +
      (k.yanlisNolar ? '<p class="eksik">Yanlışlar: ' + guvenli(k.yanlisNolar.split(' ').join(', ')) + '</p>' : '');
    var fotoKutu = document.createElement('div');
    fotoKutu.className = 'foto-satir';
    var d1 = document.createElement('button');
    d1.className = 'kucuk-dugme ikincil';
    d1.textContent = '📷 Fotoğrafları göster';
    d1.addEventListener('click', function () {
      d1.remove();
      [k.testFoto, k.anahtarFoto].forEach(function (id, i) {
        var kap = document.createElement('div');
        kap.className = 'foto-kutu dolu';
        kap.innerHTML = '<img alt=""><span>' + (i ? 'Anahtar' : 'Test') + '</span>';
        fotoKutu.appendChild(kap);
        fotoyuYukle(id, kap);
      });
    });
    kart.appendChild(d1);
    kart.appendChild(fotoKutu);
    kutu.appendChild(kart);
  });
}

function fotoyuYukle(id, kap) {
  var img = kap.querySelector('img');
  var etiket = kap.querySelector('span');
  if (!id) { etiket.textContent = 'Fotoğraf yok'; return; }
  var ad = etiket.textContent;
  etiket.textContent = 'Yükleniyor…';
  arkaUc('foto', { id: id }).then(function (c) {
    if (!c.tamam) { etiket.textContent = c.hata; return; }
    img.src = c.foto;
    etiket.textContent = ad;
    kap.addEventListener('click', function () { buyukGoster(c.foto); });
  });
}

function buyukGoster(adres) {
  var k = document.getElementById('foto-buyuk');
  k.querySelector('img').src = adres;
  k.classList.remove('gizli');
}
document.getElementById('foto-buyuk').addEventListener('click', function () {
  this.classList.add('gizli');
});

// ─────────── ÖĞRETMEN: KAYNAK KİTAPLAR ───────────

var kaynakSeviyeleri = [];
var seciliSeviye = null;
var acikKaynak = null;   // { ad, seviye }

function seviyeYazi(s) { return s === '?' ? 'Sınıfı yok' : s + '. sınıf'; }

function kaynaklariListele() {
  var kutu = document.getElementById('ky-liste');
  kutu.innerHTML = '<p class="soluk">Yükleniyor…</p>';
  arkaUc('kaynakListesi').then(function (c) {
    if (!c.tamam) { kutu.innerHTML = '<p class="mesaj">' + guvenli(c.hata) + '</p>'; return; }
    kaynakSeviyeleri = c.seviyeler;
    if (!kaynakSeviyeleri.some(function (s) { return s.seviye === seciliSeviye; })) {
      seciliSeviye = kaynakSeviyeleri.length ? kaynakSeviyeleri[0].seviye : null;
    }
    seviyeleriCiz();
  }).catch(function () { kutu.innerHTML = '<p class="mesaj">Bağlantı kurulamadı.</p>'; });
}

function seviyeleriCiz() {
  var ciplar = document.getElementById('ky-duzeyler');
  var kutu = document.getElementById('ky-liste');
  ciplar.innerHTML = '';
  kutu.innerHTML = '';
  if (!kaynakSeviyeleri.length) { kutu.innerHTML = '<p class="soluk">Henüz kaynakla girilmiş kayıt yok.</p>'; return; }
  kaynakSeviyeleri.forEach(function (s) {
    var d = document.createElement('button');
    d.type = 'button';
    d.className = 'cip secilebilir' + (s.seviye === seciliSeviye ? ' secili' : '');
    d.innerHTML = guvenli(seviyeYazi(s.seviye)) + ' <b>' + s.kaynaklar.length + '</b>';
    d.addEventListener('click', function () { seciliSeviye = s.seviye; seviyeleriCiz(); });
    ciplar.appendChild(d);
  });
  var grup = kaynakSeviyeleri.filter(function (s) { return s.seviye === seciliSeviye; })[0];
  grup.kaynaklar.forEach(function (k) {
    var satir = document.createElement('button');
    satir.className = 'kart ogrenci-satir';
    satir.innerHTML =
      '<span class="og-ad"><b>' + guvenli(k.ad) + '</b><small class="soluk">' +
      k.ogrenci + ' öğrenci · ' + k.kayit + ' kayıt · son ' + guvenli(k.son) + '</small></span>' +
      '<span class="og-sag"><b class="neon">%' + k.yuzde + '</b><small class="soluk">' + k.soru + ' soru</small></span>';
    satir.addEventListener('click', function () {
      acikKaynak = { ad: k.ad, seviye: grup.seviye };
      ekranaGit('ekran-kaynak');
    });
    kutu.appendChild(satir);
  });
}

function kaynakYonetimiKapat() {
  ['kd-duzenle', 'kd-sil'].forEach(function (id) { document.getElementById(id).classList.add('gizli'); });
  yaz('kd-f-mesaj', ''); yaz('kd-sil-mesaj', '');
}

function kaynakDetayiYukle(not) {
  kaynakYonetimiKapat();
  yaz('kd-ad', acikKaynak.ad);
  yaz('kd-bilgi', seviyeYazi(acikKaynak.seviye));
  yaz('kd-yuzde', '');
  var kutu = document.getElementById('kd-ogrenciler');
  kutu.innerHTML = '<p class="soluk">Yükleniyor…</p>';
  window.scrollTo(0, 0);
  arkaUc('kaynakDetay', { ad: acikKaynak.ad, seviye: acikKaynak.seviye === '?' ? '?' : acikKaynak.seviye }).then(function (c) {
    if (!c.tamam) { kutu.innerHTML = '<p class="mesaj">' + guvenli(c.hata) + '</p>'; return; }
    var d = c.detay;
    acikKaynak.ad = d.ad;
    acikKaynak.tumKayit = d.tumKayit;
    yaz('kd-ad', d.ad);
    yaz('kd-bilgi', seviyeYazi(acikKaynak.seviye) + ' · ' + d.ogrenciler.length + ' öğrenci · ' + d.soru + ' soru' +
      (d.odevSayisi ? ' · ' + d.odevSayisi + ' ödev' : '') + (typeof not === 'string' ? ' — ' + not : ''));
    yaz('kd-yuzde', '%' + d.yuzde);
    kutu.innerHTML = '';
    if (!d.ogrenciler.length) { kutu.innerHTML = '<p class="soluk">Bu düzeyde kayıt yok.</p>'; return; }
    d.ogrenciler.forEach(function (o) { kutu.appendChild(kaynakOgrenciKarti(o)); });
  }).catch(function () { kutu.innerHTML = '<p class="mesaj">Bağlantı kurulamadı.</p>'; });
}

// Öğrencinin bu kaynaktaki durumu: toplamlar, ilk→son yüzde, son kayıtların küçük grafiği.
function kaynakOgrenciKarti(o) {
  var kart = document.createElement('button');
  kart.className = 'kart kaynak-ogrenci';
  var ilerleme = '';
  if (o.ilk !== null && o.sonra !== null) {
    var fark = o.sonra - o.ilk;
    var sinif = fark > 2 ? 'artis' : fark < -2 ? 'dusus' : 'sabit';
    var ok = fark > 2 ? '▲' : fark < -2 ? '▼' : '■';
    ilerleme = '<span class="ilerleme ' + sinif + '">%' + o.ilk + ' → %' + o.sonra + ' ' + ok + '</span>';
  } else {
    ilerleme = '<span class="ilerleme sabit">Tek kayıt</span>';
  }
  var cubuklar = o.seri.map(function (y) {
    return '<i style="height:' + Math.max(6, y) + '%" class="' + (y >= 70 ? 'iyi' : y < 50 ? 'zayif' : '') + '"></i>';
  }).join('');
  var alt = [o.sinif || 'Sınıf yok', o.kayit + ' kayıt', o.soru + ' soru', 'son ' + o.sonTarih];
  if (o.odev) alt.push('ödev ' + o.odevTeslim + '/' + o.odev);
  kart.innerHTML =
    '<div class="odev-ust"><b>' + guvenli(o.ad) + '</b><b class="neon">%' + o.yuzde + '</b></div>' +
    '<small class="soluk">' + guvenli(alt.join(' · ')) + '</small>' +
    '<div class="odev-ust">' + ilerleme + '<span class="mini-grafik">' + cubuklar + '</span></div>' +
    (o.dersler.length ? '<small class="soluk">Son konular: ' + guvenli(o.dersler.join(', ')) + '</small>' : '') +
    '<div class="cipler"><span class="cip dogru">D <b>' + o.dogru + '</b></span><span class="cip yanlis">Y <b>' + o.yanlis + '</b></span></div>';
  kart.addEventListener('click', function () { detayiAc(o.gmail, o.ad, 'ekran-kaynak'); });
  return kart;
}

document.getElementById('kd-duzenle-ac').addEventListener('click', function () {
  kaynakYonetimiKapat();
  document.getElementById('kd-f-ad').value = acikKaynak.ad;
  document.getElementById('kd-duzenle').classList.remove('gizli');
});
document.getElementById('kd-f-vazgec').addEventListener('click', kaynakYonetimiKapat);

document.getElementById('kd-duzenle').addEventListener('submit', function (e) {
  e.preventDefault();
  var yeni = document.getElementById('kd-f-ad').value.trim();
  if (yeni.length < 2) { yaz('kd-f-mesaj', 'Yeni adı yazın.'); return; }
  var dugme = document.getElementById('kd-f-kaydet');
  dugme.disabled = true;
  yaz('kd-f-mesaj', 'Kaydediliyor…');
  arkaUc('kaynakGuncelle', { eski: acikKaynak.ad, yeni: yeni }).then(function (c) {
    dugme.disabled = false;
    if (!c.tamam) { yaz('kd-f-mesaj', c.hata); return; }
    acikKaynak.ad = c.sonuc.ad;
    kaynakDetayiYukle((c.sonuc.birlesti ? '“' + c.sonuc.ad + '” ile birleştirildi' : 'Ad değişti') +
      ': ' + c.sonuc.kayit + ' kayıt, ' + c.sonuc.odev + ' ödev güncellendi');
  }).catch(function () { dugme.disabled = false; yaz('kd-f-mesaj', 'Bağlantı kurulamadı.'); });
});

document.getElementById('kd-sil-ac').addEventListener('click', function () {
  kaynakYonetimiKapat();
  yaz('kd-sil-sayi', acikKaynak.tumKayit || 0);
  document.getElementById('kd-sil').classList.remove('gizli');
});
document.getElementById('kd-sil-vazgec').addEventListener('click', kaynakYonetimiKapat);

document.getElementById('kd-sil-evet').addEventListener('click', function () {
  var dugme = this;
  dugme.disabled = true;
  yaz('kd-sil-mesaj', 'Siliniyor…');
  arkaUc('kaynakSil', { ad: acikKaynak.ad, onay: 'SİL' }).then(function (c) {
    dugme.disabled = false;
    if (!c.tamam) { yaz('kd-sil-mesaj', c.hata); return; }
    acikKaynak = null;
    kaynakYonetimiKapat();
    ekranaGit('ekran-kaynaklar');
  }).catch(function () { dugme.disabled = false; yaz('kd-sil-mesaj', 'Bağlantı kurulamadı.'); });
});


// ─────────── ŞİFREYLE GİRİŞ ───────────

document.getElementById('sifre-formu').addEventListener('submit', function (e) {
  e.preventDefault();
  var gmail = document.getElementById('s-gmail').value.trim();
  var sifre = document.getElementById('s-sifre').value;
  if (!gmail || !sifre) { mesaj('Gmail adresini ve şifreni yaz.'); return; }
  var dugme = document.getElementById('s-gonder');
  dugme.disabled = true;
  mesaj('Kontrol ediliyor…');
  arkaUc('sifreGiris', { gmail: gmail, sifre: sifre }).then(function (c) {
    if (!c.tamam) { mesaj(c.hata); return; }
    token = c.token;
    localStorage.setItem('oturum', token);
    sessionStorage.removeItem('token');
    document.getElementById('s-sifre').value = '';
    kimimBen();
  }).catch(function () {
    mesaj('Bağlantı kurulamadı. İnterneti kontrol edip tekrar dene.');
  }).then(function () { dugme.disabled = false; });
});

document.getElementById('s-unuttum').addEventListener('click', function () {
  mesaj('Yukarıdaki "Google ile oturum açın" düğmesiyle gir, sonra 🔑 düğmesinden yeni şifre belirle.');
});


// ─────────── ŞİFRE BELİRLE / DEĞİŞTİR ───────────

var sifreGeri = 'ekran-ogrenci';

document.querySelectorAll('[data-sifre]').forEach(function (d) {
  d.addEventListener('click', function () {
    if (!benim) return;
    sifreGeri = benim.rol === 'ogretmen' ? 'ekran-ogretmen' : 'ekran-ogrenci';
    var eskiLazim = benim.giris === 'sifre';
    document.getElementById('sf-eski-kutu').classList.toggle('gizli', !eskiLazim);
    yaz('sf-baslik', benim.sifreVar ? 'Şifreni değiştir' : 'Şifre belirle');
    yaz('sf-gmail', benim.gmail);
    document.getElementById('sf-kullanici').value = benim.gmail;
    document.getElementById('sifre-belirle').reset();
    document.getElementById('sf-kullanici').value = benim.gmail;
    yaz('sf-mesaj', '');
    ekranGoster('ekran-sifre');
  });
});
document.getElementById('sf-geri').addEventListener('click', function () { ekranaGit(sifreGeri); });

document.getElementById('sifre-belirle').addEventListener('submit', function (e) {
  e.preventDefault();
  var yeni = document.getElementById('sf-yeni').value;
  var yeni2 = document.getElementById('sf-yeni2').value;
  var eski = document.getElementById('sf-eski').value;
  if (yeni.length < 8) { yaz('sf-mesaj', 'Şifre en az 8 karakter olmalı.'); return; }
  if (!/\d/.test(yeni) || !/\D/.test(yeni)) { yaz('sf-mesaj', 'Şifrede en az bir harf ve bir rakam olsun.'); return; }
  if (yeni !== yeni2) { yaz('sf-mesaj', 'İki şifre aynı değil.'); return; }
  if (benim.giris === 'sifre' && !eski) { yaz('sf-mesaj', 'Mevcut şifreni yaz.'); return; }
  var dugme = document.getElementById('sf-kaydet');
  dugme.disabled = true;
  yaz('sf-mesaj', 'Kaydediliyor…');
  arkaUc('sifreBelirle', { yeni: yeni, eski: eski }).then(function (c) {
    if (!c.tamam) { yaz('sf-mesaj', c.hata); return; }
    if (sifreOturumu()) { token = c.token; localStorage.setItem('oturum', token); }
    benim.sifreVar = true;
    document.getElementById('sifre-ipucu').classList.add('gizli');
    document.getElementById('sifre-belirle').reset();
    yaz('sf-baslik', 'Şifreni değiştir');
    yaz('sf-mesaj', '✓ Şifren kaydedildi. Artık ' + benim.gmail + ' ve bu şifreyle girebilirsin.');
  }).catch(function () {
    yaz('sf-mesaj', 'Bağlantı kurulamadı.');
  }).then(function () { dugme.disabled = false; });
});


// ─────────── ÖĞRETMEN: ŞİFRE VER / KALDIR, ÖĞRENCİ EKLE ───────────

document.getElementById('d-sifre-ac').addEventListener('click', function () {
  if (!acikOgrenci) return;
  yonetimiKapat();
  document.getElementById('d-s-yeni').value = '';
  yaz('d-s-mesaj', '');
  document.getElementById('d-s-sonuc').classList.add('gizli');
  document.getElementById('d-sifre').classList.remove('gizli');
});
document.getElementById('d-s-vazgec').addEventListener('click', yonetimiKapat);

document.getElementById('d-sifre').addEventListener('submit', function (e) {
  e.preventDefault();
  var sifre = document.getElementById('d-s-yeni').value.trim();
  if (sifre && (sifre.length < 8 || !/\d/.test(sifre) || !/\D/.test(sifre))) {
    yaz('d-s-mesaj', 'Şifre en az 8 karakter olmalı, harf ve rakam içermeli. Boş bırakırsan otomatik üretilir.');
    return;
  }
  var dugme = document.getElementById('d-s-kaydet');
  dugme.disabled = true;
  yaz('d-s-mesaj', 'Kaydediliyor…');
  arkaUc('ogretmenSifreVer', { gmail: acikOgrenci.gmail, sifre: sifre }).then(function (c) {
    if (!c.tamam) { yaz('d-s-mesaj', c.hata); return; }
    yaz('d-s-mesaj', 'Öğrenciye ilet: ' + acikOgrenci.gmail + ' ve şu şifre');
    var sonuc = document.getElementById('d-s-sonuc');
    sonuc.textContent = c.sonuc.sifre;
    sonuc.classList.remove('gizli');
    document.getElementById('d-s-yeni').value = '';
    acikOgrenci.sifre = { tarih: c.sonuc.tarih };
    yaz('d-sifre-durum', 'Şifre: var (' + c.sonuc.tarih + ')');
    document.getElementById('d-sifre-sil').classList.remove('gizli');
  }).catch(function () { yaz('d-s-mesaj', 'Bağlantı kurulamadı.'); })
    .then(function () { dugme.disabled = false; });
});

// İki adım: ilk basışta sorar, ikincide kaldırır.
document.getElementById('d-sifre-sil').addEventListener('click', function () {
  var d = this;
  if (!d.dataset.emin) {
    d.dataset.emin = '1';
    d.textContent = 'Emin misin? Tekrar bas';
    setTimeout(function () { delete d.dataset.emin; d.textContent = 'Şifreyi kaldır'; }, 4000);
    return;
  }
  delete d.dataset.emin;
  d.disabled = true;
  arkaUc('ogretmenSifreSil', { gmail: acikOgrenci.gmail }).then(function (c) {
    d.disabled = false;
    d.textContent = 'Şifreyi kaldır';
    if (!c.tamam) { yaz('d-sifre-durum', c.hata); return; }
    acikOgrenci.sifre = null;
    yaz('d-sifre-durum', 'Şifre kaldırıldı (yalnız Google ile girer)');
    d.classList.add('gizli');
  }).catch(function () { d.disabled = false; d.textContent = 'Şifreyi kaldır'; });
});

document.getElementById('p-ekle-ac').addEventListener('click', function () {
  document.getElementById('p-ekle').reset();
  yaz('p-e-mesaj', '');
  document.getElementById('p-ekle').classList.remove('gizli');
});
document.getElementById('p-e-vazgec').addEventListener('click', function () {
  document.getElementById('p-ekle').classList.add('gizli');
});
document.getElementById('p-ekle').addEventListener('submit', function (e) {
  e.preventDefault();
  var veri = {
    ad: document.getElementById('p-e-ad').value.trim(),
    gmail: document.getElementById('p-e-gmail').value.trim().toLowerCase(),
    no: document.getElementById('p-e-no').value.trim(),
    sinif: document.getElementById('p-e-sinif').value.trim().toLocaleUpperCase('tr')
  };
  if (veri.ad.length < 3) return yaz('p-e-mesaj', 'Ad soyad yazın.');
  if (!veri.gmail) return yaz('p-e-mesaj', 'Gmail adresini yazın.');
  if (veri.no && !/^\d{1,6}$/.test(veri.no)) return yaz('p-e-mesaj', 'Okul numarası yalnız rakam olmalı.');
  if (veri.sinif && !/^\d{1,2}\/[A-ZÇĞİÖŞÜ]$/.test(veri.sinif)) return yaz('p-e-mesaj', 'Sınıfı 9/A biçiminde yazın.');
  var dugme = document.getElementById('p-e-kaydet');
  dugme.disabled = true;
  yaz('p-e-mesaj', 'Ekleniyor…');
  arkaUc('ogrenciEkle', veri).then(function (c) {
    if (!c.tamam) { yaz('p-e-mesaj', c.hata); return; }
    document.getElementById('p-ekle').classList.add('gizli');
    paneliYukle();
  }).catch(function () { yaz('p-e-mesaj', 'Bağlantı kurulamadı.'); })
    .then(function () { dugme.disabled = false; });
});
