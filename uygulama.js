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
    if (k.rol === 'ogretmen') {
      document.getElementById('ogretmen-ad').textContent = k.ad;
      ekranaGit('ekran-ogretmen');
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
  sessionStorage.removeItem('token');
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
  if (id === 'ekran-ogrenci') { bugunuYukle(); odevleriYukle(); }
  if (id === 'ekran-odevlerim') odevleriYukle();
  if (id === 'ekran-gecmis') gecmisiYukle();
  if (id === 'ekran-ogretmen') { paneliYukle(); ogretmenOdevleriYukle(); }
}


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
  if (odev) {
    serit.textContent = 'Ödev teslimi: ' + odev.kaynak + ' · s. ' + odev.sayfalar;
    document.getElementById('f-kaynak').value = odev.kaynak;
    document.getElementById('f-ders').value = 'Ödev s. ' + odev.sayfalar;
  }
  fotolar = { test: '', anahtar: '' };
  document.querySelectorAll('.foto-kutu').forEach(function (k) { k.classList.remove('dolu'); });
  sayaciGuncelle();
  formMesaj('');
  ekranGoster('ekran-soru');
}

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
  var veri = {
    kaynak: document.getElementById('f-kaynak').value.trim(),
    ders: document.getElementById('f-ders').value.trim(),
    cevaplar: kCevap.value,
    anahtar: kAnahtar.value,
    testFoto: fotolar.test,
    anahtarFoto: fotolar.anahtar,
    odevNo: formOdevi ? formOdevi.no : ''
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
    if (!p.ogrenciler.length) {
      kutu.innerHTML = '<p class="soluk">Listede öğrenci yok. E-Tablo › Öğrenciler sayfasına ekleyin.</p>';
      return;
    }
    kutu.innerHTML = '';
    p.ogrenciler.forEach(function (s) {
      var satir = document.createElement('button');
      satir.className = 'kart ogrenci-satir';
      var alt = [];
      alt.push(s.bugunKayit ? 'Bugün ' + s.bugunSoru + ' soru' : 'Bugün kayıt yok');
      if (s.geciken) alt.push(s.geciken + ' ödev gecikti');
      satir.innerHTML =
        '<span class="nokta' + (s.uyari ? ' uyari' : '') + '"></span>' +
        '<span class="og-ad"><b>' + guvenli(s.ad) + '</b><small class="' + (s.uyari ? 'eksik' : 'soluk') + '">' + alt.join(' · ') + '</small></span>' +
        '<span class="og-sag"><b class="neon">' + (s.haftaYuzde === null ? '–' : '%' + s.haftaYuzde) + '</b><small class="soluk">7 gün · ' + s.haftaSoru + ' soru</small></span>';
      satir.addEventListener('click', function () { detayiAc(s.gmail, s.ad); });
      kutu.appendChild(satir);
    });
  });
}


// ─────────── ÖĞRENCİ DETAYI ───────────

var GUN_ADI = ['Paz', 'Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt'];

function detayiAc(gmail, ad) {
  yaz('d-ad', ad);
  var kutu = document.getElementById('d-icerik');
  kutu.innerHTML = '<p class="soluk">Yükleniyor…</p>';
  ekranGoster('ekran-detay');
  window.scrollTo(0, 0);
  arkaUc('ogrenciDetay', { gmail: gmail }).then(function (c) {
    if (!c.tamam) { kutu.innerHTML = '<p class="mesaj">' + guvenli(c.hata) + '</p>'; return; }
    detayiCiz(c.detay, kutu);
  });
}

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