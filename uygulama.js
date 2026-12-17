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
    d.classList.toggle('secili', d.dataset.git === (id === 'ekran-odev-panosu' ? 'ekran-odevlerim' : id));
  });
  // Öğretmen panosu: sol menü (telefonda üstte iki sıra); alt ekranlar üst bölümünü parlatır.
  var panoda = !!PANO_EKRANLARI[id];
  var pm = document.getElementById('pano-menu');
  pm.classList.toggle('gizli', !panoda);
  document.body.classList.toggle('panolu', panoda);
  pm.querySelectorAll('button[data-git]').forEach(function (d) {
    d.classList.toggle('secili', d.dataset.git === PANO_EKRANLARI[id]);
  });
  document.body.dataset.zemin = ZEMINLER[panoda ? PANO_EKRANLARI[id] : id] || 'giris';
  if (panoda) window.scrollTo(0, 0);
  gecmiseYaz(id);
}

// ─────────── GERİ TUŞU ───────────
// Telefonun/tarayıcının geri tuşu uygulama içinde geri gider (eskiden sayfadan çıkıp giriş ekranına düşüyordu).
// Kural: bir bölümün alt ekranında (ör. Öğrenciler › sınıf › öğrenci detayı) önce bir önceki ekrana,
// bölümün kendisinde (alt menü / pano menüsü başlıkları) doğrudan Ana sayfa / Genel bakış'a döner.
// Siteden çıkmadan önceki son durak hep Ana sayfa / Genel bakış'tır.
// Uygulama kendi yolunu (gecmis.yol) tutar; tarayıcı geçmişinde yalnız iki kayıt kullanılır:
// sira 0 = ana ekran, sira 1 = şu anki ekran. Geri tuşu sira 1'den 0'a inince yol bir adım kısalır.
var GECMISSIZ = ['ekran-giris', 'ekran-kayit', 'ekran-bekliyor', 'ekran-sinif-kapali'];
var ANA_EKRANLAR = ['ekran-ogrenci', 'ekran-ogretmen'];
var BOLUMLER = ['ekran-odevlerim', 'ekran-denemeler', 'ekran-kitaplar', 'ekran-gecmis',
  'ekran-siniflar', 'ekran-odevler', 'ekran-kaynaklar', 'ekran-o-kitaplar', 'ekran-o-denemeler',
  'ekran-rapor', 'ekran-onaylar', 'ekran-ayarlar'];
var gecmis = { yol: [], bekleyen: false, donuyor: false, k: String(Date.now()) };   // k: bu sayfa açılışının kayıtları

function gecmisKaydi(id, sira) { return { ekran: id, sira: sira, k: gecmis.k }; }

function gecmiseYaz(id) {
  if (gecmis.donuyor || !benim || GECMISSIZ.indexOf(id) !== -1 || !window.history || !history.pushState) return;
  var yol = gecmis.yol;
  if (!yol.length || ANA_EKRANLAR.indexOf(id) !== -1) gecmis.yol = [id];
  else if (BOLUMLER.indexOf(id) !== -1) gecmis.yol = [yol[0], id];
  else if (yol.length >= 2 && yol[yol.length - 2] === id) yol.pop();   // ekrandaki "← Geri" ya da kayıttan sonra listeye dönüş
  else if (yol[yol.length - 1] !== id) yol.push(id);
  if (gecmis.yol.length === 1 && gecmis.yol[0] !== id) gecmis.yol = [id];
  var derin = gecmis.yol.length > 1;
  var st = history.state, ustte = !!(st && st.k === gecmis.k && st.sira === 1);
  if (derin && !ustte) history.pushState(gecmisKaydi(id, 1), '');
  else if (derin) history.replaceState(gecmisKaydi(id, 1), '');
  else if (ustte) { gecmis.bekleyen = true; history.back(); }   // ana ekrana dönüldü: tarayıcıda da ana kayda in
  else history.replaceState(gecmisKaydi(id, 0), '');
}

function gecmisEkraniAc(id) {
  var foto = document.getElementById('foto-buyuk');
  if (foto) foto.classList.add('gizli');
  gecmis.donuyor = true;
  try { ekranaGit(id); } finally { gecmis.donuyor = false; }
}

window.addEventListener('popstate', function (olay) {
  if (!benim) return;
  var st = olay.state;
  if (gecmis.bekleyen) {   // uygulamanın kendi yaptığı geri adımı: ekran zaten açık
    gecmis.bekleyen = false;
    history.replaceState(gecmisKaydi(gecmis.yol[0], 0), '');
    return;
  }
  if (!st || st.k !== gecmis.k) { history.back(); return; }   // önceki açılıştan kalan kayıt: geçip siteden çık
  if (st.sira === 1) {   // ileri tuşu
    gecmis.yol = [gecmis.yol[0], st.ekran];
    gecmisEkraniAc(st.ekran);
    return;
  }
  // Geri tuşu: yolda bir adım geri. Hâlâ alt ekrandaysa üst kayıt yeniden açılır ki sonraki geri de çalışsın.
  if (gecmis.yol.length > 1) gecmis.yol.pop();
  var hedef = gecmis.yol[gecmis.yol.length - 1];
  if (gecmis.yol.length > 1) history.pushState(gecmisKaydi(hedef, 1), '');
  else history.replaceState(gecmisKaydi(hedef, 0), '');
  gecmisEkraniAc(hedef);
});
// Bölüm → arka plan çizimi (stil.css › BÖLÜM ARKA PLANLARI). Listede olmayan ekran giriş çizimini alır.
var ZEMINLER = {
  'ekran-ogrenci': 'ana', 'ekran-odevlerim': 'odev', 'ekran-odev-panosu': 'odev', 'ekran-soru': 'soru',
  'ekran-denemeler': 'deneme', 'ekran-deneme': 'deneme', 'ekran-kitaplar': 'kitap', 'ekran-kitap': 'kitap',
  'ekran-gecmis': 'gecmis', 'ekran-sonuc': 'gecmis',
  'ekran-ogretmen': 'o-genel', 'ekran-siniflar': 'o-ogrenci', 'ekran-odevler': 'o-odev', 'ekran-kaynaklar': 'o-kitap',
  'ekran-o-kitaplar': 'o-kitap', 'ekran-o-denemeler': 'o-deneme', 'ekran-onaylar': 'o-onay', 'ekran-ayarlar': 'o-onay',
  'ekran-rapor': 'o-rapor'
};
// Pano ekranı → menüde hangi bölümün parlayacağı
var PANO_EKRANLARI = {
  'ekran-ogretmen': 'ekran-ogretmen', 'ekran-siniflar': 'ekran-siniflar', 'ekran-sinif': 'ekran-siniflar',
  'ekran-detay': 'ekran-siniflar', 'ekran-odevler': 'ekran-odevler', 'ekran-odev-ver': 'ekran-odevler',
  'ekran-kaynaklar': 'ekran-kaynaklar', 'ekran-kaynak': 'ekran-kaynaklar', 'ekran-o-kitaplar': 'ekran-o-kitaplar',
  'ekran-kitap-listesi': 'ekran-o-kitaplar',
  'ekran-o-denemeler': 'ekran-o-denemeler', 'ekran-rapor': 'ekran-rapor', 'ekran-onaylar': 'ekran-onaylar',
  'ekran-ayarlar': 'ekran-ayarlar'
};
var OGRENCI_MENU = ['ekran-ogrenci', 'ekran-odevlerim', 'ekran-odev-panosu', 'ekran-denemeler', 'ekran-kitaplar', 'ekran-gecmis'];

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
      cikis(c.hata);
      return;
    }
    mesaj('');
    var k = c.kullanici;
    benim = k;
    document.getElementById('sifre-ipucu').classList.toggle('gizli', !!k.sifreVar || k.rol !== 'ogrenci');
    if (k.rol === 'ogretmen') {
      document.getElementById('ogretmen-ad').textContent = k.ad;
      ekranaGit('ekran-ogretmen');
    } else if (k.rol === 'izleyici') {
      izleyiciAc(k);
    } else if (k.rol === 'kayitsiz') {
      yaz('k-gmail', k.gmail);
      if (k.sira) {
        document.getElementById('k-no').value = k.sira.no;
        document.getElementById('k-ad').value = k.sira.ad;
      }
      if (k.sira && k.sira.kapali) sinifKapaliGoster(k.sira);
      else ekranGoster('ekran-kayit');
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

// Öğrencinin sınıfı henüz açılmadıysa giriş yapamaz, bu uyarıyı görür.
function sinifKapaliGoster(s) {
  yaz('sk-ad', s.ad);
  yaz('sk-bilgi', (s.sinif ? s.sinif + ' · ' : '') + 'No ' + s.no);
  yaz('sk-gmail', benim ? benim.gmail : '');
  ekranGoster('ekran-sinif-kapali');
}

// Sayfa baştan yüklenir: önceki kişinin ekranda ya da bellekte kalan hiçbir bilgisi (liste, şifre, fotoğraf) kalmaz.
// not: yeniden açılan giriş ekranında görünecek yazı
function cikis(not) {
  // Şifreyle açılmış oturum sunucuda da kapatılır (sayfa yenilense de istek gider).
  if (sifreOturumu()) {
    var govde = JSON.stringify({ islem: 'cikis', token: token, veri: {} });
    try { if (!navigator.sendBeacon || !navigator.sendBeacon(ARKA_UC, govde)) fetch(ARKA_UC, { method: 'POST', body: govde, keepalive: true }); } catch (e) { /* çevrimdışı */ }
  }
  var acikti = !!token;
  token = '';
  benim = null;
  sessionStorage.removeItem('token');
  localStorage.removeItem('oturum');
  if (acikti) localStorage.setItem('cikis', String(Date.now()));   // öbür sekmeler de çıksın (Google ile girilmiş olsa da)
  document.getElementById('kayit-formu').reset();   // ortak cihazda önceki kişinin bilgisi kalmasın
  if (window.google) google.accounts.id.disableAutoSelect();
  document.getElementById('d-s-sonuc').textContent = '';
  ekranGoster('ekran-giris');
  if (not) sessionStorage.setItem('giris-notu', not);
  location.replace(location.pathname);
}

// Çıkıştan sonra yeniden açılan sayfada nedeni göster.
mesaj(sessionStorage.getItem('giris-notu'));
sessionStorage.removeItem('giris-notu');

document.querySelectorAll('[data-cikis]').forEach(function (d) {
  d.addEventListener('click', function () { cikis(); });
});

// Başka sekmede çıkış yapılınca bu sekme de kapanır (şifreyle ya da Google ile girilmiş olsun).
window.addEventListener('storage', function (olay) {
  if (!token) return;
  if (olay.key === 'cikis' || (sifreOturumu() && (olay.key === 'oturum' || olay.key === null) && !localStorage.getItem('oturum'))) cikis();
});

// data-git="ekran-..." olan düğmeler o ekrana götürür.
document.querySelectorAll('[data-git]').forEach(function (d) {
  d.addEventListener('click', function () { ekranaGit(d.dataset.git); });
});

// Ekranı açar ve o ekranın güncel verisini yükler.
function ekranaGit(id) {
  ekranGoster(id);
  if (id === 'ekran-ogrenci') { yenilikleriGoster('yenilik-ogrenci', 'ogrenci'); bugunuYukle(); odevleriYukle(); kaynaklariYukle(); }
  if (id === 'ekran-odevlerim') odevleriYukle();
  if (id === 'ekran-odev-panosu') { panoFormu(false); odevleriYukle(); }
  if (id === 'ekran-gecmis') gecmisiYukle();
  if (id === 'ekran-denemeler') denemeleriYukle();
  if (id === 'ekran-kitaplar') kitaplariYukle();
  if (id === 'ekran-kitap-listesi') kitapListesiEkrani();
  if (id === 'ekran-rapor') raporSecenekleriYukle();
  if (id === 'ekran-ogretmen') { yenilikleriGoster('yenilik-ogretmen', 'ogretmen'); paneliYukle(); ogretmenOdevleriYukle(); }
  if (id === 'ekran-sinif') { sinifiCiz(); paneliYukle().then(sinifiCiz); }
  if (id === 'ekran-siniflar' || id === 'ekran-o-kitaplar' || id === 'ekran-o-denemeler' || id === 'ekran-onaylar') paneliYukle();
  if (id === 'ekran-odevler') ogretmenOdevleriYukle();
  if (id === 'ekran-ayarlar') ayarlariYukle();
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
    if (c.sinifKapali && c.ogrenci) { sinifKapaliGoster(c.ogrenci); return; }
    if (!c.tamam) { yaz('k-mesaj', c.hata); return; }
    document.getElementById('kayit-formu').reset();
    kimimBen();   // "onay bekleniyor" ekranına
  }).catch(function () {
    yaz('k-mesaj', 'Bağlantı kurulamadı. İnterneti kontrol edip tekrar dene.');
  }).then(function () {
    dugme.disabled = false;
    dugme.textContent = 'Kaydı tamamla';
  });
});

document.getElementById('b-yenile').addEventListener('click', kimimBen);
document.getElementById('sk-yenile').addEventListener('click', kimimBen);
document.getElementById('sk-duzelt').addEventListener('click', function () { ekranGoster('ekran-kayit'); });


// ─────────── ÖĞRENCİ ANA SAYFA ───────────

function yaz(id, deger) { document.getElementById(id).textContent = deger; }

function bugunuYukle() {
  arkaUc('bugun').then(function (c) {
    if (!c.tamam) return;
    yaz('bugun-soru', c.ozet.soru);
    yaz('bugun-d', c.ozet.dogru);
    yaz('bugun-y', c.ozet.yanlis);
    yaz('bugun-b', c.ozet.bos);
    if (c.hedef) hedefiCiz(c.hedef);
  });
}


// ─────────── SORU EKLE ───────────

var fotolar = { test: [], anahtar: '' };   // küçültülmüş fotoğraflar (base64 JPEG); test en çok 4 sayfa
var TEST_EN_FAZLA_SAYFA = 4;   // Kod.gs ile aynı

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
    document.getElementById('f-konu').value = 'Ödev s. ' + odev.sayfalar;
  }
  dersSeciminiCiz();
  gunSeciminiCiz();
  soruTuruSec(false);
  puanlariSifirla();
  fotolar = { test: [], anahtar: '' };
  document.getElementById('f-anahtar-foto').closest('.foto-kutu').classList.remove('dolu');
  testKutulariniCiz();
  sayaciGuncelle();
  formMesaj('');
  ekranGoster('ekran-soru');
}

// Testin çözüldüğü gün: bugün ya da en çok 3 gün öncesi. "Bugün" boş değer gönderir (şimdi yazılır).
var GERIYE_GUN = 3;   // Kod.gs ile aynı
function gunSeciminiCiz() {
  var html = '<option value="">Bugün</option>';
  for (var i = 1; i <= GERIYE_GUN; i++) {
    var t = new Date(Date.now() - i * 864e5);
    var iso = t.toLocaleDateString('en-CA', { timeZone: 'Europe/Istanbul' });   // yyyy-AA-GG
    var ad = t.toLocaleDateString('tr-TR', { timeZone: 'Europe/Istanbul', day: 'numeric', month: 'long', weekday: 'long' });
    html += '<option value="' + iso + '">' + (i === 1 ? 'Dün · ' : i + ' gün önce · ') + ad + '</option>';
  }
  document.getElementById('f-gun').innerHTML = html;
}

// Açık uçlu testte şık ve anahtar yok: öğrenci her soruya D (doğru), Y (yanlış) ya da boş yazar.
var acikUclu = false;
function soruTuruSec(acik) {
  if (acik !== acikUclu) { kCevap.value = ''; kAnahtar.value = ''; }
  acikUclu = acik;
  document.querySelectorAll('#f-tur [data-tur]').forEach(function (d) {
    var secili = (d.dataset.tur === 'acik') === acik;
    d.classList.toggle('secili', secili);
    d.setAttribute('aria-pressed', secili);
  });
  yaz('f-cevap-baslik', acik ? 'Sonuçlarım' : 'Cevaplarım');
  yaz('f-cevap-not', acik ? '(sırayla: doğru D, yanlış Y, boş 0 ya da nokta)' : '(boş bıraktığın soru için 0 ya da nokta)');
  kCevap.placeholder = acik ? 'DDYD-D' : 'ABD-CE';
  document.getElementById('f-anahtar-kutu').classList.toggle('gizli', acik);
  yaz('f-anahtar-foto-yazi', '📷 Anahtar fotoğrafı' + (acik ? ' (isteğe bağlı)' : ''));
  sayaciGuncelle();
}
document.querySelectorAll('#f-tur [data-tur]').forEach(function (d) {
  d.addEventListener('click', function () { soruTuruSec(d.dataset.tur === 'acik'); });
});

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
  if (bosOlabilir) m = m.replace(/[0.,]/g, '-').replace(acikUclu ? /[^DY-]/g : /[^A-E-]/g, '');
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
  if (acikUclu) {
    var d = kCevap.value.split('D').length - 1, y = kCevap.value.split('Y').length - 1;
    s.textContent = '✓ ' + a + ' soru: ' + d + ' doğru, ' + y + ' yanlış, ' + (a - d - y) + ' boş';
    s.classList.add('iyi');
    return;
  }
  if (a === b) { s.textContent = '✓ ' + a + ' soru'; s.classList.add('iyi'); }
  else { s.textContent = 'Cevaplarım ' + a + ' · Anahtar ' + b + ' (eşit olmalı)'; s.classList.add('hata'); }
}

// Fotoğraf seçilince küçült ve önizlemeyi göster.
fotoBagla('f-anahtar-foto', 'on-anahtar', 'anahtar');
testKutulariniCiz();

// Test sayfası kutuları: dolu sayfalar + (sınır dolmadıysa) bir boş kutu. Anahtar kutusu en sonda kalır.
function testKutulariniCiz() {
  var satir = document.getElementById('f-foto-satir');
  var anahtarKutu = document.getElementById('f-anahtar-foto').closest('.foto-kutu');
  satir.querySelectorAll('.test-kutu').forEach(function (k) { k.remove(); });
  var adet = Math.min(TEST_EN_FAZLA_SAYFA, fotolar.test.length + 1);
  for (var i = 0; i < adet; i++) satir.insertBefore(testKutusu(i), anahtarKutu);
}

function testKutusu(i) {
  var dolu = i < fotolar.test.length;
  var kutu = document.createElement('label');
  kutu.className = 'foto-kutu test-kutu' + (dolu ? ' dolu' : '');
  var girdi = document.createElement('input');
  girdi.type = 'file'; girdi.accept = 'image/*'; girdi.hidden = true;
  if (!dolu) girdi.multiple = true;   // boş kutudan birden çok sayfa birden seçilebilir
  var img = document.createElement('img');
  img.alt = '';
  if (dolu) img.src = 'data:image/jpeg;base64,' + fotolar.test[i];
  var yazi = document.createElement('span');
  yazi.textContent = '📷 Test ' + (i + 1) + '. sayfa' + (i > 0 && !dolu ? ' (isteğe bağlı)' : '');
  kutu.appendChild(girdi); kutu.appendChild(img); kutu.appendChild(yazi);
  if (dolu) {
    var sil = document.createElement('button');
    sil.type = 'button'; sil.className = 'foto-sil'; sil.textContent = '✕';
    sil.setAttribute('aria-label', 'Bu sayfayı kaldır');
    sil.addEventListener('click', function (olay) {
      olay.preventDefault(); olay.stopPropagation();
      fotolar.test.splice(i, 1);
      testKutulariniCiz();
    });
    kutu.appendChild(sil);
  }
  girdi.addEventListener('change', function () {
    var dosyalar = Array.prototype.slice.call(girdi.files || []);
    if (!dosyalar.length) return;
    if (dosyalar.some(function (d) { return !/^image\//.test(d.type); })) { formMesaj('Lütfen yalnız fotoğraf seçin.'); return; }
    var yer = dolu ? 1 : TEST_EN_FAZLA_SAYFA - fotolar.test.length;
    var fazla = dosyalar.length > yer;
    dosyalar = dosyalar.slice(0, yer);
    formMesaj('Fotoğraf hazırlanıyor…');
    var sira = Promise.resolve(), sonuclar = [];
    dosyalar.forEach(function (d) {
      sira = sira.then(function () { return kucult(d); }).then(function (v) { sonuclar.push(v.split(',')[1]); });
    });
    sira.then(function () {
      if (dolu) fotolar.test[i] = sonuclar[0];
      else fotolar.test = fotolar.test.concat(sonuclar);
      testKutulariniCiz();
      formMesaj(fazla ? 'Test için en çok ' + TEST_EN_FAZLA_SAYFA + ' sayfa eklenebilir; fazlası alınmadı.' : '');
    }).catch(function () {
      formMesaj('Bu fotoğraf açılamadı, başka bir tane deneyin.');
    });
  });
  return kutu;
}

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
    dersAd: document.getElementById('f-ders-sec').value,
    konu: document.getElementById('f-konu').value.trim(),
    puan: puanlariOku(),
    ders: document.getElementById('f-ders-sec').value + ' – ' + document.getElementById('f-konu').value.trim(),  // eski arka uç uyumu
    gun: document.getElementById('f-gun').value,
    acikUclu: acikUclu,
    cevaplar: kCevap.value,
    anahtar: acikUclu ? '' : kAnahtar.value,
    testFotolar: fotolar.test.slice(),
    testFoto: fotolar.test[0] || '',   // eski arka uç uyumu
    anahtarFoto: fotolar.anahtar,
    odevNo: formOdevi ? formOdevi.no : '',
    onay: document.getElementById('f-onay').checked
  };
  if (!veri.kaynak) return formMesaj('Kaynak kitabı seç ya da yeni kaynak ekle.');
  if (!veri.dersAd) return formMesaj('Dersi seç.');
  if (!veri.konu) return formMesaj('Test konusunu yaz.');
  if (acikUclu && !veri.cevaplar) return formMesaj('Her soru için D (doğru), Y (yanlış) ya da boşsa 0 yaz.');
  if (!acikUclu && (!veri.cevaplar || !veri.anahtar)) return formMesaj('Cevaplarınızı ve cevap anahtarını yazın.');
  if (!acikUclu && veri.cevaplar.length !== veri.anahtar.length) return formMesaj('Cevaplarınız ile anahtar aynı sayıda olmalı.');
  if (!veri.testFoto) return formMesaj('Test fotoğrafını ekleyin (en az 1 sayfa).');
  if (!acikUclu && !veri.anahtarFoto) return formMesaj('Cevap anahtarı fotoğrafını ekleyin.');
  if (!veri.onay) return formMesaj('Kaydetmek için fotoğrafların sorumluluğunu kabul eden kutuyu işaretle.');

  if (!tokenTaze() && sifreOturumu()) {
    cikis('Oturum süren doldu. Tekrar giriş yap.');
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
  yaz('s-gun', s.gun ? s.gun + ' gününe yazıldı' : '');
  document.getElementById('s-gun').classList.toggle('gizli', !s.gun);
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

// Öğretmenin verdiği soru çözme ödevleri ile panodaki ders ödevlerini birlikte yükler.
function odevleriYukle() {
  var sorular = arkaUc('odevlerim');
  var pano = arkaUc('odevPanosu').catch(function () { return { tamam: false, hata: 'Bağlantı kurulamadı.' }; });
  return Promise.all([sorular, pano]).then(function (c) {
    if (!c[0].tamam) return;
    sinifPanosu = c[1].tamam ? c[1].pano : null;
    var yayinda = sinifPanosu ? sinifPanosu.odevler.filter(function (o) { return o.durum === 'yayinda'; }) : [];
    var bekleyen = yayinda.filter(function (o) { return !o.yaptim && !o.gecti; });
    yaz('bekleyen-sayi', c[0].odevler.filter(function (o) { return o.durum === 'bekliyor'; }).length + bekleyen.length);
    odevleriCiz(c[0].odevler);
    hatirlatmalariCiz(bekleyen);
    panodakiOdevleriCiz(bekleyen, yayinda.filter(function (o) { return o.yaptim || o.gecti; }));
    panoyuCiz(c[1].hata);
  }).catch(function () {
    var m = '<p class="mesaj">Bağlantı kurulamadı.</p>';
    document.getElementById('odev-listesi').innerHTML = m;
    document.getElementById('op-liste').innerHTML = m;
  });
}

function odevleriCiz(odevler) {
  var kutu = document.getElementById('odev-listesi');
  var gecmis = document.getElementById('gecmis-odevler');
  gecmis.innerHTML = '';
  if (!odevler.length) { kutu.innerHTML = ''; return; }
  // Sıra: bekleyen, süresi geçen; teslim edilenler "Geçmiş ödevler"de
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
    (o.durum === 'teslim' || o.durum === 'gec' ? gecmis : kutu).appendChild(kart);
  });
}


// ─────────── ÖDEV PANOSU (öğrenci) ───────────

var sinifPanosu = null;   // { sinif, esik, dersler, icerikler, odevler }

function panoKarti(o, sinif, etiket, etiketSinif) {
  var kart = document.createElement('section');
  kart.className = 'kart odev ' + (sinif || '');
  kart.innerHTML = '<div class="odev-ust"><b>' + guvenli(o.ders) + ' · ' + guvenli(o.icerik) + '</b>' +
    (etiket ? '<span class="etiket ' + etiketSinif + '">' + guvenli(etiket) + '</span>' : '') + '</div>' +
    '<p class="aciklama">' + guvenli(o.aciklama) + '</p>' +
    '<p class="soluk">Teslim tarihi: ' + guvenli(o.teslim) + '</p>';
  return kart;
}

// Karta düğme ve altına mesaj ekler; basınca isteği gönderir, olursa listeyi yeniler.
function panoDugmeleri(kart, dugmeler) {
  var satir = document.createElement('div');
  satir.className = 'dugme-satir';
  var m = document.createElement('p');
  m.className = 'mesaj';
  var hepsi = dugmeler.map(function (x) {
    var d = kucukDugme(x.yazi, x.sinif);
    d.addEventListener('click', function () {
      m.textContent = '';
      hepsi.forEach(function (y) { y.disabled = true; });
      d.textContent = 'Kaydediliyor…';
      arkaUc(x.islem, x.veri).then(function (c) {
        if (!c.tamam) throw new Error(c.hata);
        return odevleriYukle();
      }).catch(function (e) {
        m.textContent = e instanceof TypeError ? 'Bağlantı kurulamadı.' : e.message;
        hepsi.forEach(function (y) { y.disabled = false; });
        d.textContent = x.yazi;
      });
    });
    satir.appendChild(d);
    return d;
  });
  kart.appendChild(satir);
  kart.appendChild(m);
}

function yaptimDugmesi(kart, o) {
  panoDugmeleri(kart, [{ yazi: '✓ Ödevi yaptım', islem: 'panoOdevYaptim', veri: { no: o.no, yaptim: true } }]);
}

// Ana sayfa: yayındaki ödevler, "Ödevi yaptım" denilene ya da günü geçene kadar.
function hatirlatmalariCiz(liste) {
  var kutu = document.getElementById('pano-hatirlatma');
  kutu.innerHTML = '';
  liste.forEach(function (o) {
    var gunler = Math.round((new Date(o.teslimGun + 'T12:00:00') - new Date(isoGun(new Date()) + 'T12:00:00')) / 864e5);
    var kart = panoKarti(o, 'hatirlatma', gunler <= 0 ? 'Bugün' : (gunler === 1 ? 'Yarın' : gunler + ' gün kaldı'), gunler <= 1 ? 'gec' : 'bekliyor');
    yaptimDugmesi(kart, o);
    kutu.appendChild(kart);
  });
}

// Ödevlerim ekranı: yayındaki ders ödevleri üste, yapılan ya da günü geçenler "Geçmiş ödevler"e.
function panodakiOdevleriCiz(bekleyen, gecmisler) {
  var kutu = document.getElementById('odev-listesi'), gecmis = document.getElementById('gecmis-odevler');
  var ilk = kutu.firstChild;
  bekleyen.forEach(function (o) {
    var kart = panoKarti(o, '', 'Bekliyor', 'bekliyor');
    yaptimDugmesi(kart, o);
    kutu.insertBefore(kart, ilk);
  });
  if (!kutu.children.length) kutu.innerHTML = '<p class="soluk">Bekleyen ödevin yok. 🎉</p>';
  gecmisler.slice().reverse().forEach(function (o) {
    var kart = panoKarti(o, 'gecmis', o.yaptim ? 'Yapıldı' : 'Süresi geçti', o.yaptim ? 'teslim' : 'gecti');
    if (o.yaptim && !o.gecti) {
      panoDugmeleri(kart, [{ yazi: 'Geri al', sinif: 'ikincil', islem: 'panoOdevYaptim', veri: { no: o.no, yaptim: false } }]);
    } else if (!o.yaptim) yaptimDugmesi(kart, o);
    gecmis.appendChild(kart);
  });
  document.getElementById('gecmis-odev-baslik').classList.toggle('gizli', !gecmis.children.length);
}

// Pano ekranı: oylaması süren ve öğretmenin incelediği ödevler.
function panoyuCiz(hata) {
  var kutu = document.getElementById('op-liste'), p = sinifPanosu;
  document.getElementById('op-ekle-ac').disabled = !p || !p.sinif;
  if (!p || !p.sinif) {
    kutu.innerHTML = '<p class="mesaj">' + guvenli(p ? 'Sınıfın kayıtlı değil. Öğretmeninden hesabına sınıfını yazmasını iste.' : hata || 'Pano açılamadı.') + '</p>';
    yaz('pano-ozet', 'Sınıfının ortak ödev alanı');
    return;
  }
  yaz('op-sinif', p.sinif);
  yaz('op-aciklama', 'Buradaki ödevleri sınıfındaki herkes görür. ' + p.esik + ' kişi onaylarsa ödev herkesin ödevlerine eklenir, ' +
    p.esik + ' kişi düzeltme isterse öğretmene gider.');
  var liste = p.odevler.filter(function (o) { return o.durum !== 'yayinda'; });
  var oysuz = liste.filter(function (o) { return o.durum === 'onayda' && !o.benim && !o.oyum; });
  yaz('pano-ozet', oysuz.length ? oysuz.length + ' ödev onayını bekliyor' : 'Sınıfının ortak ödev alanı');
  kutu.innerHTML = liste.length ? '' : '<p class="soluk">Onay bekleyen ödev yok.</p>';
  // Önce oy bekleyenler
  liste.sort(function (a, b) { return (oysuz.indexOf(b) !== -1) - (oysuz.indexOf(a) !== -1); });
  liste.forEach(function (o) {
    var inceleniyor = o.durum === 'ogretmende';
    var kart = panoKarti(o, '', inceleniyor ? 'Öğretmen inceliyor' : 'Onay bekliyor', inceleniyor ? 'gec' : 'bekliyor');
    if (!inceleniyor) {
      kart.insertAdjacentHTML('beforeend', '<div class="cipler"><span class="cip dogru">Onay <b>' + o.onay + ' / ' + p.esik + '</b></span>' +
        '<span class="cip yanlis">Düzeltme <b>' + o.duzeltme + ' / ' + p.esik + '</b></span></div>');
      if (o.benim) {
        kart.insertAdjacentHTML('beforeend', '<p class="soluk kucuk">Bu ödevi sen ekledin; arkadaşlarının onayı bekleniyor.</p>');
      } else {
        kart.insertAdjacentHTML('beforeend', '<p class="soluk kucuk">' + (o.oyum === 'onay' ? 'Onayladın.' :
          o.oyum === 'duzeltme' ? 'Düzeltme talep ettin.' : 'Bu ödev doğru mu? Birini seç:') + '</p>');
        panoDugmeleri(kart, [
          { yazi: '✓ Onayla', islem: 'panoOdevOy', veri: { no: o.no, oy: 'onay' }, oy: 'onay' },
          { yazi: 'Düzeltme talep et', sinif: 'tehlike', islem: 'panoOdevOy', veri: { no: o.no, oy: 'duzeltme' }, oy: 'duzeltme' }
        ].filter(function (d) { return d.oy !== o.oyum; }));
      }
    }
    kutu.appendChild(kart);
  });
}

function secenekleriDoldur(id, liste, ilkYazi, deger) {
  var sec = document.getElementById(id);
  sec.innerHTML = '<option value="">' + ilkYazi + '</option>' +
    liste.map(function (x) { return '<option>' + guvenli(x) + '</option>'; }).join('');
  sec.value = deger || '';
}

function panoFormu(acik) {
  document.getElementById('op-formu').classList.toggle('gizli', !acik);
  document.getElementById('op-ekle-ac').classList.toggle('gizli', acik);
}

// Ders ödevi alanlarını okur; ek: 'op' (öğrenci) | 'do' (öğretmen). Eksikse mesajı yazar, null döner.
function dersOdeviAlanlari(ek) {
  var v = {
    ders: document.getElementById(ek + '-ders').value,
    icerik: document.getElementById(ek + '-icerik').value,
    teslim: document.getElementById(ek + '-teslim').value,
    aciklama: document.getElementById(ek + '-metin').value.trim()
  };
  var eksik = !v.ders ? 'Dersi seç.' : !v.icerik ? 'Ödevin içeriğini seç.' : !v.teslim ? 'Teslim tarihini seç.' :
    v.teslim < isoGun(new Date()) ? 'Teslim tarihi bugünden önce olamaz.' : !v.aciklama ? 'Açıklama yaz.' : '';
  yaz(ek + '-mesaj', eksik);
  return eksik ? null : v;
}

document.getElementById('op-ekle-ac').addEventListener('click', function () {
  if (!sinifPanosu) return;
  document.getElementById('op-formu').reset();
  secenekleriDoldur('op-ders', sinifPanosu.dersler, 'Ders seç…');
  secenekleriDoldur('op-icerik', sinifPanosu.icerikler, 'İçerik seç…');
  document.getElementById('op-teslim').min = isoGun(new Date());
  yaz('op-mesaj', '');
  panoFormu(true);
});
document.getElementById('op-vazgec').addEventListener('click', function () { panoFormu(false); });

document.getElementById('op-formu').addEventListener('submit', function (olay) {
  olay.preventDefault();
  var veri = dersOdeviAlanlari('op');
  if (!veri) return;
  var dugme = document.getElementById('op-gonder');
  dugme.disabled = true;
  dugme.textContent = 'Ekleniyor…';
  arkaUc('panoOdevEkle', veri).then(function (c) {
    if (!c.tamam) { yaz('op-mesaj', c.hata); return; }
    panoFormu(false);
    return odevleriYukle();
  }).catch(function () {
    yaz('op-mesaj', 'Bağlantı kurulamadı. İnterneti kontrol edip tekrar dene.');
  }).then(function () {
    dugme.disabled = false;
    dugme.textContent = 'Panoya ekle';
  });
});


// ─────────── ÖĞRETMEN: ÖDEV LİSTESİ ───────────

var ogretmenPanosu = null;   // { esik, dersler, icerikler, siniflar, odevler }

// Öğrencilerin panoya eklediği ve öğretmenin verdiği ders ödevleri.
function ogretmenPanosuYukle() {
  return arkaUc('ogretmenOdevPanosu').then(function (c) {
    if (!c.tamam) throw new Error(c.hata);
    ogretmenPanosu = c.pano;
    ogretmenPanosunuCiz();
  }).catch(function () {
    document.getElementById('ogretmen-pano').innerHTML = '<p class="mesaj">Ders ödevleri yüklenemedi.</p>';
  });
}

function ogretmenPanosunuCiz() {
  var liste = ogretmenPanosu.odevler;
  function sec(durum, gecti) {
    return liste.filter(function (o) { return o.durum === durum && (gecti === undefined || o.gecti === gecti); });
  }
  var istenen = sec('ogretmende');
  yaz('m-odev-sayi', istenen.length);
  document.getElementById('m-odev-sayi').classList.toggle('gizli', !istenen.length);
  yaz('p-pano-sayi', istenen.length);
  document.getElementById('p-pano-kutu').classList.toggle('gizli', !istenen.length);

  var kutu = document.getElementById('ogretmen-pano');
  kutu.innerHTML = '';
  function bolum(baslik, odevler, kapali) {
    var ic = document.createElement('div');
    ic.className = 'liste iki-sutun';
    odevler.forEach(function (o) { ic.appendChild(ogretmenPanoKarti(o)); });
    var dis = document.createElement(kapali ? 'details' : 'div');
    if (!kapali) dis.className = 'liste';
    dis.innerHTML = kapali ? '<summary>' + baslik + ' (' + odevler.length + ')</summary>' : '<h3>' + baslik + '</h3>';
    if (!odevler.length) ic.innerHTML = '<p class="soluk">Yayında ders ödevi yok.</p>';
    dis.appendChild(ic);
    kutu.appendChild(dis);
  }
  if (istenen.length) bolum('⚠ Düzeltme istenen ödevler', istenen);
  bolum('Ders ödevleri', sec('yayinda', false));
  if (sec('onayda').length) bolum('Öğrenci onayı bekleyenler', sec('onayda'), true);
  if (sec('yayinda', true).length) bolum('Günü geçen ders ödevleri', sec('yayinda', true), true);
}

function ogretmenPanoKarti(o) {
  var etiket = o.durum === 'yayinda' ? o.yapan + ' / ' + o.kisi + ' yaptı' : (o.durum === 'ogretmende' ? 'Düzeltme istendi' : 'Onay bekliyor');
  var kart = panoKarti(o, '', etiket, o.durum === 'ogretmende' ? 'gecti' : 'bekliyor');
  kart.insertAdjacentHTML('beforeend', '<p class="soluk kucuk">' + guvenli(o.sinif) + ' · Ekleyen: ' + guvenli(o.ekleyen) +
    (o.durum === 'yayinda' ? '' : ' · Onay ' + o.onay + ' · Düzeltme ' + o.duzeltme) + '</p>');
  var satir = document.createElement('div');
  satir.className = 'dugme-satir';
  var duz = kucukDugme(o.durum === 'yayinda' ? '✏️ Düzenle' : '✏️ Düzenle ve yayınla', 'ikincil');
  duz.addEventListener('click', function () { dersOdeviFormunuAc(o); });
  var sil = kucukDugme('Sil', 'tehlike');
  var m = document.createElement('p');
  m.className = 'mesaj';
  emin(sil, 'Sil', function () {
    sil.disabled = true;
    sil.textContent = 'Siliniyor…';
    arkaUc('dersOdeviSil', { no: o.no, onay: 'SİL' }).then(function (c) {
      if (!c.tamam) { sil.disabled = false; sil.textContent = 'Sil'; m.textContent = c.hata; return; }
      return ogretmenPanosuYukle();
    }).catch(function () { sil.disabled = false; sil.textContent = 'Sil'; m.textContent = 'Bağlantı kurulamadı.'; });
  });
  satir.appendChild(duz);
  satir.appendChild(sil);
  kart.appendChild(satir);
  kart.appendChild(m);
  return kart;
}

function ogretmenOdevleriYukle() {
  ogretmenPanosuYukle();
  return arkaUc('odevListesi').then(function (c) {
    var kutu = document.getElementById('ogretmen-odevler');
    if (!c.tamam) { kutu.innerHTML = '<p class="mesaj">' + guvenli(c.hata) + '</p>'; return false; }
    acikOdevlerCiz(c.odevler);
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
        (o.eksikler.length ? '<p class="eksik">Teslim etmeyen: ' + o.eksikler.map(guvenli).join(', ') + '</p>' : '') +
        (o.not ? '<p class="soluk kucuk">Not: ' + guvenli(o.not) + '</p>' : '');
      var dugmeler = document.createElement('div');
      dugmeler.className = 'dugme-satir';
      var duz = kucukDugme('✏️ Düzenle', 'ikincil');
      duz.addEventListener('click', function () { odevFormunuAc(o); });
      var sil = kucukDugme('Sil', 'tehlike');
      var sMesaj = document.createElement('p');
      sMesaj.className = 'mesaj';
      sil.addEventListener('click', function () {   // ilk basışta (emin sormadan önce) uyarı
        if (!sil.dataset.emin) sMesaj.textContent = o.teslim ?
          'Ödev silinir; teslim edilen ' + o.teslim + ' kayıt silinmez, normal soru kaydı olarak kalır.' : '';
      });
      emin(sil, 'Sil', function () {
        sil.disabled = true;
        sil.textContent = 'Siliniyor…';
        arkaUc('odevSil', { no: o.no, onay: 'SİL' }).then(function (c) {
          if (!c.tamam) { sil.disabled = false; sil.textContent = 'Sil'; sMesaj.textContent = c.hata; return; }
          ogretmenOdevleriYukle();
        }).catch(function () { sil.disabled = false; sil.textContent = 'Sil'; sMesaj.textContent = 'Bağlantı kurulamadı.'; });
      });
      dugmeler.appendChild(duz);
      dugmeler.appendChild(sil);
      kart.appendChild(dugmeler);
      kart.appendChild(sMesaj);
      kutu.appendChild(kart);
    });
  });
}


// Genel bakış › Açık ödevler: süresi geçmemişler, son tarihi en yakın üstte; teslim oranı çubuğu.
function acikOdevlerCiz(odevler) {
  var kutu = document.getElementById('w-odevler');
  var acik = odevler.filter(function (o) { return !o.gecti; });
  kutu.innerHTML = '';
  if (!acik.length) { kutu.innerHTML = '<p class="soluk">Açık ödev yok.</p>'; return; }
  acik.slice(0, 5).forEach(function (o) {
    var oran = o.kisi ? Math.round(o.teslim / o.kisi * 100) : 0;
    var d = document.createElement('button');
    d.type = 'button';
    d.className = 'mini-satir dikey';
    d.innerHTML = '<div class="odev-ust"><b>' + guvenli(o.kaynak) + '</b><small class="soluk">' + o.teslim + '/' + o.kisi + '</small></div>' +
      '<div class="cubuk-yatay"><i class="' + (oran >= 100 ? 'tamam' : '') + '" style="width:' + oran + '%"></i></div>' +
      '<small class="soluk">s. ' + guvenli(o.sayfalar) + ' · son gün ' + o.sonTarih + '</small>';
    d.addEventListener('click', function () { ekranaGit('ekran-odevler'); });
    kutu.appendChild(d);
  });
}


// ─────────── ÖĞRETMEN: ÖDEV VER ───────────

function odevMesaj(m) { yaz('o-mesaj', m || ''); }

var duzenlenenOdev = null;   // ödev düzenleniyorsa o ödev, yeni ödevde null

document.getElementById('odev-ver-ac').addEventListener('click', function () {
  odevFormunuAc(null);
  dersOdeviFormunuAc(null);
});

// Yeni ödevde tür seçilir (ders ödevi / soru çözme ödevi); düzenlemede yalnız ilgili form açılır.
function odevTuruSec(tur, secimAcik) {
  document.getElementById('o-tur-secim').classList.toggle('gizli', !secimAcik);
  document.getElementById('ders-odevi-formu').classList.toggle('gizli', tur !== 'ders');
  document.getElementById('odev-formu').classList.toggle('gizli', tur !== 'soru');
  document.querySelectorAll('[data-odev-tur]').forEach(function (d) {
    d.classList.toggle('secili', d.dataset.odevTur === tur);
    d.setAttribute('aria-pressed', d.dataset.odevTur === tur);
  });
}
document.querySelectorAll('[data-odev-tur]').forEach(function (d) {
  d.addEventListener('click', function () { odevTuruSec(d.dataset.odevTur, true); });
});

var duzenlenenDersOdevi = null;

function dersOdeviFormunuAc(odev) {
  duzenlenenDersOdevi = odev;
  document.getElementById('ders-odevi-formu').reset();
  odevTuruSec('ders', !odev);
  yaz('o-baslik', odev ? 'Ödevi düzenle' : 'Ödev ver');
  yaz('do-gonder', !odev ? 'Ödevi gönder' : (odev.durum === 'yayinda' ? 'Değişiklikleri kaydet' : 'Kaydet ve yayınla'));
  yaz('do-bilgi', odev ? odev.sinif + ' · Ekleyen: ' + odev.ekleyen : '');
  yaz('do-mesaj', '');
  var t = document.getElementById('do-teslim');
  t.min = isoGun(new Date());
  t.value = odev ? odev.teslimGun : isoGun(new Date(Date.now() + 7 * 864e5));
  document.getElementById('do-metin').value = odev ? odev.aciklama : '';
  document.getElementById('do-sinif-alani').classList.toggle('gizli', !!odev);
  ekranGoster('ekran-odev-ver');
  window.scrollTo(0, 0);
  function doldur() {
    var p = ogretmenPanosu;
    if (!p) { yaz('do-mesaj', 'Dersler ve sınıflar yüklenemedi. Geri dönüp tekrar açın.'); return; }
    secenekleriDoldur('do-ders', p.dersler, 'Ders seçin…', odev && odev.ders);
    secenekleriDoldur('do-icerik', p.icerikler, 'İçerik seçin…', odev && odev.icerik);
    var kutu = document.getElementById('do-siniflar');
    kutu.innerHTML = p.siniflar.length ? '' : '<p class="soluk">Sınıfı kayıtlı öğrenci yok.</p>';
    p.siniflar.forEach(function (s) {
      var d = document.createElement('button');
      d.type = 'button';
      d.className = 'cip secilebilir';
      d.dataset.sinif = s.ad;
      d.setAttribute('aria-pressed', 'false');
      d.innerHTML = guvenli(s.ad) + ' <b>' + s.kisi + '</b>';
      d.addEventListener('click', function () { d.setAttribute('aria-pressed', d.classList.toggle('secili')); });
      kutu.appendChild(d);
    });
  }
  if (ogretmenPanosu) doldur(); else ogretmenPanosuYukle().then(doldur);
}

document.getElementById('ders-odevi-formu').addEventListener('submit', function (olay) {
  olay.preventDefault();
  var odev = duzenlenenDersOdevi, veri = dersOdeviAlanlari('do');
  if (!veri) return;
  if (odev) veri.no = odev.no;
  else {
    veri.siniflar = Array.prototype.map.call(document.querySelectorAll('#do-siniflar .secili'), function (d) { return d.dataset.sinif; });
    if (!veri.siniflar.length) return yaz('do-mesaj', 'En az bir sınıf seçin.');
  }
  var dugme = document.getElementById('do-gonder'), yazi = dugme.textContent;
  dugme.disabled = true;
  dugme.textContent = 'Kaydediliyor…';
  arkaUc(odev ? 'dersOdeviGuncelle' : 'dersOdeviVer', veri).then(function (c) {
    if (!c.tamam) { yaz('do-mesaj', c.hata); return; }
    ekranaGit('ekran-odevler');
  }).catch(function () {
    yaz('do-mesaj', 'Bağlantı kurulamadı. İnterneti kontrol edip tekrar deneyin.');
  }).then(function () {
    dugme.disabled = false;
    dugme.textContent = yazi;
  });
});

// Ödev formu: odev verilirse düzenleme (alanlar dolu gelir), verilmezse yeni ödev.
function odevFormunuAc(odev) {
  duzenlenenOdev = odev;
  document.getElementById('odev-formu').reset();
  yaz('o-baslik', odev ? 'Ödevi düzenle' : 'Ödev ver');
  yaz('o-gonder', odev ? 'Değişiklikleri kaydet' : 'Ödevi gönder');
  var son = document.getElementById('o-son');
  if (odev) {
    document.getElementById('o-kaynak').value = odev.kaynak;
    document.getElementById('o-sayfalar').value = odev.sayfalar;
    document.getElementById('o-not').value = odev.not || '';
    son.removeAttribute('min');
    son.value = odev.sonTarihIso;
  } else {
    // Varsayılan son tarih: 1 hafta sonra; geçmiş tarih seçilemesin.
    son.min = isoGun(new Date());
    son.value = isoGun(new Date(Date.now() + 7 * 864e5));
  }
  var secerek = odev && odev.kime !== 'TÜMÜ';
  document.querySelector('input[name="kime"][value="' + (secerek ? 'SEC' : 'TÜMÜ') + '"]').checked = true;
  document.getElementById('o-ogrenciler').classList.toggle('gizli', !secerek);
  odevMesaj('');
  odevTuruSec('soru', !odev);
  ekranGoster('ekran-odev-ver');
  window.scrollTo(0, 0);
  ogrencileriYukle(secerek ? odev.kime : []);
}

function isoGun(t) {
  return t.getFullYear() + '-' + String(t.getMonth() + 1).padStart(2, '0') + '-' + String(t.getDate()).padStart(2, '0');
}

function ogrencileriYukle(secili) {
  secili = secili || [];
  var kutu = document.getElementById('o-ogrenciler');
  kutu.innerHTML = '<p class="soluk">Yükleniyor…</p>';
  arkaUc('ogrenciler').then(function (c) {
    if (!c.tamam) { kutu.innerHTML = '<p class="mesaj">' + guvenli(c.hata) + '</p>'; return; }
    kutu.innerHTML = '';
    c.ogrenciler.forEach(function (s) {
      var l = document.createElement('label');
      l.className = 'satir';
      l.innerHTML = '<input type="checkbox" value="' + guvenli(s.gmail) + '"' +
        (secili.indexOf(s.gmail) !== -1 ? ' checked' : '') + '> ' + guvenli(s.ad);
      kutu.appendChild(l);
    });
    // Ödeve atanmış ama artık kapalı olan öğrenci de listede kalsın (işaretli).
    secili.forEach(function (g) {
      if (c.ogrenciler.some(function (s) { return s.gmail === g; })) return;
      var l = document.createElement('label');
      l.className = 'satir';
      l.innerHTML = '<input type="checkbox" value="' + guvenli(g) + '" checked> ' + guvenli(g) + ' <small class="soluk">(kapalı)</small>';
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
  var yazi = dugme.textContent;
  dugme.disabled = true;
  dugme.textContent = duzenlenenOdev ? 'Kaydediliyor…' : 'Gönderiliyor…';
  if (duzenlenenOdev) veri.no = duzenlenenOdev.no;
  arkaUc(duzenlenenOdev ? 'odevGuncelle' : 'odevVer', veri).then(function (c) {
    if (!c.tamam) { odevMesaj(c.hata); return; }
    duzenlenenOdev = null;
    ekranaGit('ekran-odevler');
  }).catch(function () {
    odevMesaj('Bağlantı kurulamadı. İnterneti kontrol edip tekrar deneyin.');
  }).then(function () {
    dugme.disabled = false;
    dugme.textContent = yazi;
  });
});

// ─────────── ÖĞRETMEN PANELİ: ÖĞRENCİ LİSTESİ ───────────

var panelVerisi = null;   // son yüklenen panel (sınıf ekranı da kullanır)
var acikSinif = null;     // sınıf ekranında açık olan sınıf adı

// Panel verisi tek istekle gelir; önce eldeki veriyle hemen çizilir, sonra tazelenir.
function paneliYukle() {
  if (panelVerisi) paneliCiz();
  return arkaUc('panel').then(function (c) {
    if (!c.tamam) {
      document.getElementById('p-son').innerHTML = '<p class="mesaj">' + guvenli(c.hata) + '</p>';
      return false;
    }
    panelVerisi = c.panel;
    paneliCiz();
  });
}

function paneliCiz() {
  var p = panelVerisi;
  var acik = p.ogrenciler.filter(function (s) { return !s.kapali; });
  yaz('p-tarih', new Date().toLocaleDateString('tr-TR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }));
  yaz('p-giren', p.bugunGiren);
  yaz('p-toplam', p.ogrenciSayisi);
  yaz('p-soru', p.bugunSoru);
  var hafta = p.hafta || [];
  var hSoru = hafta.reduce(function (t, g) { return t + g.soru; }, 0);
  var hDogru = hafta.reduce(function (t, g) { return t + g.dogru; }, 0);
  yaz('k-hafta-soru', hSoru);
  yaz('k-hafta-yuzde', hSoru ? '%' + Math.round(hDogru / hSoru * 100) : '–');
  yaz('k-uyari', acik.filter(function (s) { return s.uyari; }).length);
  yaz('k-kitap', (p.kitaplar || []).filter(function (k) { return k.durum === 'Okuyor'; }).length);
  bekleyenleriCiz(p.bekleyenler || []);
  sirayiCiz(p.sira);
  sonIslemleriCiz(p.ogrenciler);
  siniflariCiz('p-siniflar');
  siniflariCiz('o-sinif-kutular');
  okulGrafigiCiz(hafta);
  uyarilariCiz(acik);
  kitapWidgetCiz(p.kitaplar || []);
  denemeWidgetCiz(p.denemeler || []);
  panelKitaplariCiz();
  denemeListesiCiz();
  ogrenciListesiCiz();
}

document.getElementById('pano-logo').addEventListener('click', function () { ekranaGit('ekran-ogretmen'); });

// Yenile: öğrenciler yeni kayıt girdiyse sayfayı kapatmadan son hali getirir; bittiğini düğmede gösterir.
document.getElementById('p-yenile').addEventListener('click', function () {
  var dugme = document.getElementById('p-yenile');
  dugme.disabled = true;
  dugme.classList.add('donuyor');
  yaz('p-yenile-yazi', 'Yenileniyor…');
  Promise.all([paneliYukle(), ogretmenOdevleriYukle()]).then(function (s) {
    return s[0] === false || s[1] === false ? 'Yenilenemedi' : 'Güncellendi ✓';
  }, function () { return 'Yenilenemedi'; }).then(function (sonuc) {
    dugme.disabled = false;
    dugme.classList.remove('donuyor');
    yaz('p-yenile-yazi', sonuc);
    setTimeout(function () { if (!dugme.disabled) yaz('p-yenile-yazi', 'Yenile'); }, 2500);
  });
});
document.getElementById('odev-ver-ac2').addEventListener('click', function () { document.getElementById('odev-ver-ac').click(); });

// Okul geneli son 7 gün: çubuk = soru, içi neon = doğru, üstte soru, altta gün ve kişi.
function okulGrafigiCiz(hafta) {
  var kutu = document.getElementById('w-grafik');
  var enCok = Math.max.apply(null, hafta.map(function (g) { return g.soru; }).concat([1]));
  kutu.innerHTML = hafta.map(function (g) {
    var boy = Math.max(3, Math.round(g.soru / enCok * 100));
    var dogruOran = g.soru ? Math.round(g.dogru / g.soru * 100) : 0;
    var t = new Date(g.gun + 'T12:00:00');
    return '<div class="cubuk-sutun" title="' + g.gun + ': ' + g.soru + ' soru, ' + g.kisi + ' kişi"><small>' + (g.soru || '') + '</small>' +
      '<div class="cubuk" style="--boy:' + boy + '"><div class="cubuk-dogru" style="height:' + dogruOran + '%"></div></div>' +
      '<small class="soluk">' + GUN_ADI[t.getDay()] + '</small><small class="neon">' + g.kisi + ' 👤</small></div>';
  }).join('');
}

// Uyarı nedeni: son N günde hiç soru kaydı yok (günlük değil) ya da ödev gecikmiş.
function sessizYazi(s) {
  var n = (panelVerisi && panelVerisi.uyariGun) || 7;
  if (s.sessizGun === null || s.sessizGun === undefined) return 'Hiç soru kaydı yok';
  return Math.max(s.sessizGun, n) + ' gündür soru yok';
}

// Uyarı alan açık hesaplar (son 7 günde soru yok ya da ödevi gecikmiş): önce geciken ödevliler.
function uyarilariCiz(acik) {
  var kutu = document.getElementById('w-uyarilar');
  var liste = acik.filter(function (s) { return s.uyari; })
    .sort(function (a, b) { return (b.geciken || 0) - (a.geciken || 0) || (a.sonIslem || 0) - (b.sonIslem || 0); });
  kutu.innerHTML = '';
  if (!liste.length) { kutu.innerHTML = '<p class="soluk">Herkes yolunda. 🎉</p>'; return; }
  liste.slice(0, 8).forEach(function (s) {
    var neden = [s.geciken ? s.geciken + ' ödev gecikti' : '', s.sessiz ? sessizYazi(s) : ''].filter(Boolean).join(' · ');
    var son = s.sonIslem ? 'son: ' + kisaZaman(s.sonIslem) : 'hiç işlem yok';
    kutu.appendChild(miniSatir(s.ad, [s.sinif, neden, son].filter(Boolean).join(' · '), '', function () { detayiAc(s.gmail, s.ad, 'ekran-ogretmen'); }, true));
  });
  if (liste.length > 8) kutu.appendChild(bilgiSatiri('+' + (liste.length - 8) + ' öğrenci daha · Öğrenciler › Uyarı alanlar'));
}

// Widget'larda kullanılan sık satır
function miniSatir(baslik, alt, sag, tikla, uyari) {
  var d = document.createElement('button');
  d.type = 'button';
  d.className = 'mini-satir';
  d.innerHTML = '<span class="nokta' + (uyari ? ' uyari' : '') + '"></span><span class="og-ad"><b>' + guvenli(baslik) + '</b><small class="soluk">' + guvenli(alt) + '</small></span>' +
    (sag ? '<span class="mini-sag">' + sag + '</span>' : '');
  if (tikla) d.addEventListener('click', tikla);
  return d;
}
function bilgiSatiri(metin) {
  var p = document.createElement('p');
  p.className = 'soluk kucuk';
  p.textContent = metin;
  return p;
}

function kitapWidgetCiz(kitaplar) {
  var kutu = document.getElementById('w-kitaplar');
  var okuyor = kitaplar.filter(function (k) { return k.durum === 'Okuyor'; });
  kutu.innerHTML = '';
  if (!okuyor.length) { kutu.innerHTML = '<p class="soluk">Şu an okunan kitap yok.</p>'; return; }
  okuyor.slice(0, 5).forEach(function (x) {
    kutu.appendChild(miniSatir(x.kitap, x.ad + (x.sinif ? ' · ' + x.sinif : '') + ' · s. ' + x.okunan + '/' + x.toplam,
      '<b class="neon">%' + x.yuzde + '</b>', function () { detayiAc(x.gmail, x.ad, 'ekran-ogretmen'); }));
  });
}

function denemeWidgetCiz(denemeler) {
  var kutu = document.getElementById('w-denemeler');
  kutu.innerHTML = '';
  if (!denemeler.length) { kutu.innerHTML = '<p class="soluk">Henüz deneme girilmedi.</p>'; return; }
  denemeler.slice(0, 5).forEach(function (x) {
    kutu.appendChild(miniSatir(x.ad, [x.sinif, x.tur, x.adi, x.tarih].filter(Boolean).join(' · '),
      '<b class="neon">' + x.net + '</b><small class="soluk"> net</small>', function () { detayiAc(x.gmail, x.ad, 'ekran-ogretmen'); }));
  });
}

// ── Pano › Denemeler ──
var denemeTur = '';
document.querySelectorAll('#od-filtre [data-tur]').forEach(function (d) {
  d.addEventListener('click', function () {
    denemeTur = d.dataset.tur;
    document.querySelectorAll('#od-filtre .cip').forEach(function (x) { x.classList.toggle('secili', x === d); });
    denemeListesiCiz();
  });
});
function denemeListesiCiz() {
  var kutu = document.getElementById('od-liste');
  var hepsi = (panelVerisi && panelVerisi.denemeler) || [];
  var liste = denemeTur ? hepsi.filter(function (x) { return x.tur === denemeTur; }) : hepsi;
  kutu.innerHTML = '';
  if (!liste.length) { kutu.innerHTML = '<p class="soluk">' + (hepsi.length ? 'Bu türde deneme yok.' : 'Henüz deneme girilmedi.') + '</p>'; return; }
  liste.forEach(function (x) {
    var kart = document.createElement('button');
    kart.type = 'button';
    kart.className = 'kart kitap-satir';
    var dersler = (x.dersler || []).map(function (d) {
      return '<span class="cip">' + guvenli(d.ad || d.ders || '') + ' <b>' + (d.net !== undefined ? d.net : '') + '</b></span>';
    }).join('');
    kart.innerHTML = '<div class="odev-ust"><b>' + guvenli(x.ad) + '</b><b class="neon">' + x.net + ' net</b></div>' +
      '<small class="soluk">' + guvenli([x.sinif, x.tur, x.adi, x.tarih].filter(Boolean).join(' · ')) + '</small>' +
      (dersler ? '<div class="cipler">' + dersler + '</div>' : '');
    kart.addEventListener('click', function () { detayiAc(x.gmail, x.ad, 'ekran-o-denemeler'); });
    kutu.appendChild(kart);
  });
}

// ── Pano › Öğrenciler: arama + sınıf + durum süzgeci ──
['ol-ara', 'ol-sinif', 'ol-durum'].forEach(function (id) {
  document.getElementById(id).addEventListener('input', ogrenciListesiCiz);
});
function ogrenciListesiCiz() {
  if (!panelVerisi) return;
  var hepsi = listedekiler();
  // sınıf seçeneklerini tazele (seçili olanı koru)
  var sec = document.getElementById('ol-sinif');
  var secili = sec.value;
  var adlar = {};
  hepsi.forEach(function (s) { adlar[sinifAdi(s)] = 1; });
  sec.innerHTML = '<option value="">Tüm sınıflar</option>' + Object.keys(adlar).sort(sinifSirasi).map(function (a) {
    return '<option' + (a === secili ? ' selected' : '') + '>' + guvenli(a) + '</option>';
  }).join('');
  var ara = document.getElementById('ol-ara').value.trim().toLocaleLowerCase('tr');
  var durum = document.getElementById('ol-durum').value;
  var liste = hepsi.filter(function (s) {
    if (secili && sinifAdi(s) !== secili) return false;
    if (durum === 'aktif' && (s.gelmedi || s.kapali)) return false;
    if (durum === 'gelmedi' && !s.gelmedi) return false;
    if (durum === 'uyari' && !(s.uyari && !s.kapali)) return false;
    if (durum === 'bugun' && !s.bugunKayit) return false;
    if (durum === 'kapali' && !s.kapali) return false;
    if (ara && (s.ad + ' ' + s.gmail + ' ' + (s.sinif || '') + ' ' + (s.no || '')).toLocaleLowerCase('tr').indexOf(ara) === -1) return false;
    return true;
  });
  var aktif = liste.filter(function (s) { return !s.gelmedi; }).length;
  yaz('ol-sayi', liste.length + ' öğrenci · ' + aktif + ' kayıtlı · ' + (liste.length - aktif) + ' henüz gelmedi');
  var kutu = document.getElementById('ol-liste');
  kutu.innerHTML = '';
  liste.forEach(function (s) { kutu.appendChild(ogrenciSatiri(s, 'ekran-siniflar')); });
  if (!liste.length) kutu.innerHTML = '<p class="soluk">Bu süzgeçle öğrenci yok.</p>';
}

// ── Pano › Ayarlar ──
function ayarlariYukle(deneme) {
  deneme = deneme || 0;
  if (!deneme) ogretmenHesaplariYukle();
  arkaUc('panoAyarlari').then(function (c) {
    var kutu = document.getElementById('ay-liste');
    if (!c.tamam) { kutu.innerHTML = '<p class="mesaj">' + guvenli(c.hata) + '</p>'; return; }
    var a = c.sonuc;
    kutu.innerHTML = '';
    a.ayarlar.forEach(function (x) { kutu.appendChild(ayarSatiri(x)); });
    var b = a.bilgi;
    var bilgi = document.getElementById('ay-bilgi');
    bilgi.innerHTML =
      '<p class="kucuk"><span class="soluk">Öğretmen hesabı</span><br><b>' + guvenli(b.ogretmen) + '</b></p>' +
      '<a class="kucuk-dugme ikincil" target="_blank" rel="noopener" href="' + guvenli(b.tablo) + '">📄 Veri tablosunu aç</a>' +
      (b.klasor ? '<a class="kucuk-dugme ikincil" target="_blank" rel="noopener" href="' + guvenli(b.klasor) + '">🖼 Fotoğraf klasörünü aç</a>' : '');
    yaz('ay-konu', b.hatirlatmaKonusu);
    yaz('ay-metin', b.hatirlatmaMetni);
  }).catch(function (h) {
    console.error('panoAyarlari', h);
    // Bir kez kendiliğinden yeniden dene; olmazsa gerçek nedeni ve "Tekrar dene" düğmesini göster.
    if (deneme < 1) { setTimeout(function () { ayarlariYukle(deneme + 1); }, 1500); return; }
    var kutu = document.getElementById('ay-liste');
    kutu.innerHTML = '<p class="mesaj">Ayarlar yüklenemedi.<br><small class="soluk">' + guvenli(String(h && h.message || h)) + '</small></p>';
    var d = document.createElement('button');
    d.type = 'button'; d.className = 'kucuk-dugme ikincil'; d.textContent = '⟳ Tekrar dene';
    d.addEventListener('click', function () { kutu.innerHTML = '<p class="soluk">Yükleniyor…</p>'; ayarlariYukle(0); });
    kutu.appendChild(d);
  });
}

function ayarSatiri(x) {
  var satir = document.createElement('div');
  satir.className = 'ayar-satir';
  var sol = '<div class="ayar-ad"><b>' + guvenli(x.ad) + '</b><small class="soluk">' + guvenli(x.aciklama) + '</small></div>';
  if (x.tur === 'kilitli') {
    satir.innerHTML = sol + '<span class="etiket ' + (x.deger === 'EVET' ? 'teslim' : 'gecti') + '">🔒 ' + (x.deger === 'EVET' ? 'Açık' : 'Kapalı') + '</span>';
    return satir;
  }
  var mesajYeri = document.createElement('small');
  mesajYeri.className = 'ayar-mesaj';
  satir.innerHTML = sol;
  var sag = document.createElement('div');
  sag.className = 'ayar-sag';
  function kaydet(deger, geriAl) {
    mesajYeri.textContent = 'Kaydediliyor…';
    mesajYeri.className = 'ayar-mesaj soluk';
    arkaUc('ayarKaydet', { ad: x.ad, deger: deger }).then(function (c) {
      if (!c.tamam) { mesajYeri.textContent = c.hata; mesajYeri.className = 'ayar-mesaj eksik'; geriAl(); return; }
      x.deger = c.sonuc.deger;
      mesajYeri.textContent = '✓ Kaydedildi';
      mesajYeri.className = 'ayar-mesaj neon';
    }).catch(function () { mesajYeri.textContent = 'Bağlantı kurulamadı.'; mesajYeri.className = 'ayar-mesaj eksik'; geriAl(); });
  }
  if (x.tur === 'evetHayir') {
    var anahtar = document.createElement('button');
    anahtar.type = 'button';
    anahtar.className = 'anahtar' + (x.deger === 'EVET' ? ' acik' : '');
    anahtar.setAttribute('aria-pressed', x.deger === 'EVET');
    anahtar.innerHTML = '<i></i>';
    anahtar.addEventListener('click', function () {
      var yeni = x.deger === 'EVET' ? 'HAYIR' : 'EVET';
      anahtar.classList.toggle('acik', yeni === 'EVET');
      kaydet(yeni, function () { anahtar.classList.toggle('acik', x.deger === 'EVET'); });
    });
    sag.appendChild(anahtar);
  } else {
    var giris = document.createElement('input');
    giris.type = 'number';
    giris.min = x.enAz; giris.max = x.enCok;
    giris.inputMode = 'numeric';
    giris.value = x.deger;
    giris.addEventListener('change', function () {
      var n = Number(giris.value);
      if (!(Math.round(n) === n && n >= x.enAz && n <= x.enCok)) {
        mesajYeri.textContent = x.enAz + '–' + x.enCok + ' arası bir sayı yazın.';
        mesajYeri.className = 'ayar-mesaj eksik';
        giris.value = x.deger;
        return;
      }
      kaydet(n, function () { giris.value = x.deger; });
    });
    sag.appendChild(giris);
    var aralik = document.createElement('small');
    aralik.className = 'soluk';
    aralik.textContent = x.enAz + '–' + x.enCok;
    sag.appendChild(aralik);
  }
  satir.appendChild(sag);
  satir.querySelector('.ayar-ad').appendChild(mesajYeri);
  return satir;
}

// ── Panel › Okunan kitaplar ──
var kitapFiltre = 'Okuyor';
var kitapHepsi = false;   // "Tümünü göster" açık mı

document.querySelectorAll('#p-kitap-filtre [data-filtre]').forEach(function (d) {
  d.addEventListener('click', function () {
    kitapFiltre = d.dataset.filtre;
    kitapHepsi = false;
    document.querySelectorAll('#p-kitap-filtre .cip').forEach(function (x) { x.classList.toggle('secili', x === d); });
    panelKitaplariCiz();
  });
});

// Onay bekleyen kitap ve yayınevleri: ana sayfadaki bant, menüdeki rozet ve Kitaplar'daki düğme birlikte güncellenir.
function kitapOnaylariniCiz() {
  var istek = (panelVerisi && panelVerisi.yayineviIstegi) || 0;
  var kitapOnay = (panelVerisi && panelVerisi.kitapIstegi) || 0;
  var toplam = istek + kitapOnay;
  var metin = [kitapOnay ? kitapOnay + ' kitap' : '', istek ? istek + ' yayınevi' : ''].filter(Boolean).join(', ') + ' onayınızı bekliyor';
  var ac = document.getElementById('p-kitap-listesi-ac');
  ac.textContent = toplam ? '🔔 ' + metin : '📋 Kitap ve yayınevi listesi';
  ac.classList.toggle('ikincil', !toplam);
  document.getElementById('p-kitap-onay-kutu').classList.toggle('gizli', !toplam);
  yaz('p-kitap-onay-yazi', metin);
  document.getElementById('m-kitap-sayi').classList.toggle('gizli', !toplam);
  yaz('m-kitap-sayi', toplam);
}

function panelKitaplariCiz() {
  var kutu = document.getElementById('p-kitaplar');
  var ozet = document.getElementById('p-kitap-ozet');
  var hepsi = (panelVerisi && panelVerisi.kitaplar) || [];
  kitapOnaylariniCiz();
  var okuyor = hepsi.filter(function (k) { return k.durum === 'Okuyor'; });
  var ayBasi = new Date(); ayBasi.setDate(1); ayBasi.setHours(0, 0, 0, 0);
  var buAyBiten = hepsi.filter(function (k) { return k.durum === 'Bitti' && k.bitisMs >= ayBasi.getTime(); });
  var okuyanlar = {};
  okuyor.forEach(function (k) { okuyanlar[k.gmail] = 1; });
  ozet.innerHTML =
    '<span class="cip">Şu an okunan <b>' + okuyor.length + '</b></span>' +
    '<span class="cip">Okuyan öğrenci <b>' + Object.keys(okuyanlar).length + '</b></span>' +
    '<span class="cip dogru">Bu ay biten <b>' + buAyBiten.length + '</b></span>';

  var liste = kitapFiltre ? hepsi.filter(function (k) { return k.durum === kitapFiltre; }) : hepsi;
  if (kitapFiltre === 'Bitti') liste = liste.slice().sort(function (a, b) { return b.bitisMs - a.bitisMs; });
  kutu.innerHTML = '';
  if (!liste.length) {
    kutu.innerHTML = '<p class="soluk">' + (hepsi.length ? 'Bu grupta kitap yok.' : 'Henüz kitap ekleyen öğrenci yok.') + '</p>';
    return;
  }
  var gorunen = kitapHepsi ? liste : liste.slice(0, 10);
  gorunen.forEach(function (x) {
    var satir = document.createElement('button');
    satir.type = 'button';
    satir.className = 'kart kitap-satir';
    var sag = x.durum === 'Bitti' ? (x.puan ? '<span class="yildiz">' + yildizlar(x.puan) + '</span>' : '<span class="etiket teslim">Bitti</span>')
      : x.durum === 'Bıraktı' ? '<span class="etiket gecti">Bıraktı</span>'
      : '<b class="neon">%' + x.yuzde + '</b>';
    var alt = x.durum === 'Bitti'
      ? (x.bitis ? x.bitis + ' bitirdi' : 'Bitirdi') + (x.gun ? ' · ' + x.gun + ' günde' : '') + ' · ' + x.toplam + ' s.'
      : 'Sayfa ' + x.okunan + ' / ' + x.toplam + (x.guncellemeMs ? ' · ' + kisaZaman(x.guncellemeMs) : '');
    satir.innerHTML =
      '<div class="odev-ust"><b>' + guvenli(x.kitap) + '</b>' + sag + '</div>' +
      '<small class="soluk">' + guvenli(x.ad) + (x.sinif ? ' · ' + guvenli(x.sinif) : '') + (x.yazar ? ' · ' + guvenli(x.yazar) : '') + (x.yayinevi ? ' · ' + guvenli(x.yayinevi) : '') + '</small>' +
      kitapKontrolHtml(x.kontrol) +
      (x.durum === 'Okuyor' ? '<div class="cubuk-yatay"><i style="width:' + x.yuzde + '%"></i></div>' : '') +
      '<small class="soluk">' + guvenli(alt) + '</small>' +
      (x.yorum ? '<small>“' + guvenli(x.yorum) + '”</small>' : '');
    satir.addEventListener('click', function () { detayiAc(x.gmail, x.ad, 'ekran-o-kitaplar'); });
    kutu.appendChild(satir);
  });
  if (liste.length > 10) {
    var d = document.createElement('button');
    d.type = 'button';
    d.className = 'kucuk-dugme ikincil';
    d.textContent = kitapHepsi ? 'Daha az göster' : 'Tümünü göster (' + liste.length + ')';
    d.addEventListener('click', function () { kitapHepsi = !kitapHepsi; panelKitaplariCiz(); });
    kutu.appendChild(d);
  }
}

// Öğretmenin gördüğü denetim satırı.
function kitapKontrolHtml(k) {
  if (!k || !k.durum) return '';
  if (k.durum === 'tavsiye') return '<small class="neon">⭐ ' + guvenli(k.not) + '</small>';
  if (k.durum === 'onayli') return '<small class="neon">✓ ' + guvenli(k.not) + '</small>';
  if (k.durum === 'bekliyor') return '<small class="soluk">⏳ Onayınızı bekliyor. ' + guvenli(k.not) + '</small>';
  return '<small class="eksik">⚠ ' + guvenli(k.not) + '</small>';
}

function sinifAdi(s) { return s.sinif || 'Sınıfsız'; }

// "9/A" < "9/B" < "10/A" … ; sınıfsızlar en sonda
function sinifSirasi(a, b) {
  if (a === 'Sınıfsız') return 1;
  if (b === 'Sınıfsız') return -1;
  var x = a.split('/'), y = b.split('/');
  return (parseInt(x[0], 10) || 99) - (parseInt(y[0], 10) || 99) || a.localeCompare(b, 'tr');
}

// Kayıtlı öğrenciler + okul listesinde olup henüz kaydolmayanlar (pasif, en altta, ada göre).
// Arka uç listeyi göndermezse yalnız kayıtlılar.
function listedekiler() {
  var pasif = (panelVerisi.gelmeyenler || []).map(function (s) {
    return { ad: s.ad, no: s.no, sinif: s.sinif, gmail: '', gelmedi: true, bekliyor: s.bekliyor };
  }).sort(function (a, b) { return sinifSirasi(a.sinif, b.sinif) || a.ad.localeCompare(b.ad, 'tr'); });
  return panelVerisi.ogrenciler.concat(pasif);
}

// Pasif öğrenci satırı: dokununca Gmail'i yazılıp eklenebilir; üyeliği bekliyorsa Onaylar'a gider.
function pasifSatiri(s) {
  var satir = document.createElement('button');
  satir.type = 'button';
  satir.className = 'kart ogrenci-satir pasif';
  satir.innerHTML = '<span class="nokta kapali"></span>' +
    '<span class="og-ad"><b>' + guvenli(s.ad) + '</b><small class="soluk">' + guvenli(s.sinif + ' · No ' + s.no) + '</small></span>' +
    '<span class="pasif-etiket">' + (s.bekliyor ? 'Onay bekliyor' : 'Pasif') + '</span>';
  satir.addEventListener('click', function () {
    if (s.bekliyor) return ekranaGit('ekran-onaylar');
    ekranaGit('ekran-siniflar');
    document.getElementById('p-ekle-ac').click();
    document.getElementById('p-e-ad').value = s.ad;
    document.getElementById('p-e-no').value = s.no;
    document.getElementById('p-e-sinif').value = s.sinif;
    yaz('p-e-mesaj', 'Henüz kaydolmadı. Kendisi kaydolunca burada aktif olur; beklemeden eklemek istersen Gmail adresini yaz.');
    window.scrollTo(0, 0);
  });
  return satir;
}

// Öğrenci satırı (panel ve sınıf ekranında ortak). ek: alt satıra eklenecek bilgi
function ogrenciSatiri(s, geri, ek) {
  if (s.gelmedi) return pasifSatiri(s);
  var satir = document.createElement('button');
  satir.className = 'kart ogrenci-satir';
  if (s.kapali) satir.className += ' kapali';
  var alt = [];
  if (ek) alt.push(ek);
  else if (s.sinif) alt.push(s.sinif);
  if (s.kapali) alt.push('Kapalı');
  else if (s.bugunKayit) alt.push('Bugün ' + s.bugunSoru + ' soru');
  else if (s.sessiz) alt.push(sessizYazi(s));
  else alt.push(s.haftaSoru ? '7 günde ' + s.haftaSoru + ' soru' : 'Bugün kayıt yok');
  if (s.geciken && !s.kapali) alt.push(s.geciken + ' ödev gecikti');
  satir.innerHTML =
    '<span class="nokta' + (s.kapali ? ' kapali' : s.uyari ? ' uyari' : '') + '"></span>' +
    '<span class="og-ad"><b>' + guvenli(s.ad) + '</b><small class="' + (s.uyari ? 'eksik' : 'soluk') + '">' + guvenli(alt.join(' · ')) + '</small></span>' +
    '<span class="og-sag"><b class="neon">' + (s.haftaYuzde === null ? '–' : '%' + s.haftaYuzde) + '</b><small class="soluk">7 gün · ' + s.haftaSoru + ' soru</small></span>';
  satir.addEventListener('click', function () { detayiAc(s.gmail, s.ad, geri); });
  return satir;
}

// Son işlem yapan 10 öğrenci (soru, ödev, deneme ya da kitap), en yeni üstte.
function sonIslemleriCiz(ogrenciler) {
  var kutu = document.getElementById('p-son');
  var son = ogrenciler.filter(function (s) { return s.sonIslem; })
    .sort(function (a, b) { return b.sonIslem - a.sonIslem; }).slice(0, 10);
  if (!son.length) {
    kutu.innerHTML = '<p class="soluk">' + (ogrenciler.length ? 'Henüz işlem yapan öğrenci yok.'
      : 'Listede öğrenci yok. Yukarıdaki + Öğrenci ekle ile ekleyebilirsin.') + '</p>';
    return;
  }
  kutu.innerHTML = '';
  son.forEach(function (s) {
    kutu.appendChild(miniSatir(s.ad, [s.sinif, s.sonIslemNe].filter(Boolean).join(' · '),
      '<b class="soluk">' + kisaZaman(s.sonIslem) + '</b>', function () { detayiAc(s.gmail, s.ad, 'ekran-ogretmen'); }, s.uyari && !s.kapali));
  });
}

// "14:05" (bugün), "Dün 21:30", "06.12 18:00"
function kisaZaman(ms) {
  var t = new Date(ms), simdi = new Date();
  var saat = ('0' + t.getHours()).slice(-2) + ':' + ('0' + t.getMinutes()).slice(-2);
  var gunFark = Math.round((new Date(simdi.toDateString()) - new Date(t.toDateString())) / 864e5);
  if (gunFark === 0) return saat;
  if (gunFark === 1) return 'Dün ' + saat;
  return ('0' + t.getDate()).slice(-2) + '.' + ('0' + (t.getMonth() + 1)).slice(-2) + ' ' + saat;
}

// Sınıf kutuları: kaydolan / mevcut, bugün kayıt giren, uyarılı öğrenci.
function siniflariCiz(kutuId) {
  var ogrenciler = listedekiler();
  var kutu = document.getElementById(kutuId);
  var gruplar = {};
  ogrenciler.forEach(function (s) { (gruplar[sinifAdi(s)] = gruplar[sinifAdi(s)] || []).push(s); });
  var adlar = Object.keys(gruplar).sort(sinifSirasi);
  kutu.innerHTML = '';
  adlar.forEach(function (ad) {
    var g = gruplar[ad];
    var gelen = g.filter(function (s) { return !s.gelmedi; });
    var acik = gelen.filter(function (s) { return !s.kapali; });
    var giren = acik.filter(function (s) { return s.bugunKayit; }).length;
    var uyari = acik.filter(function (s) { return s.uyari; }).length;
    var d = document.createElement('button');
    d.type = 'button';
    d.className = 'kart sinif-kutu' + (gelen.length ? '' : ' pasif');
    d.innerHTML = '<b>' + guvenli(ad) + '</b>' +
      '<small class="soluk">' + (gelen.length === g.length ? g.length + ' öğrenci' : gelen.length + ' / ' + g.length + ' geldi') + '</small>' +
      (!gelen.length ? '' : '<small><span class="neon">' + giren + '</span><span class="soluk"> bugün</span>' +
      (uyari ? ' · <span class="eksik">' + uyari + ' ⚠</span>' : '') + '</small>');
    d.addEventListener('click', function () { acikSinif = ad; sinifiCiz(); ekranGoster('ekran-sinif'); window.scrollTo(0, 0); });
    kutu.appendChild(d);
  });
}

// Panodaki altı kutunun rakamları, bir öğrenci grubu için (panel biçimindeki öğrenciler).
function sinifRakamlari(ogrenciler, kitaplar) {
  var hSoru = 0, hDogru = 0;
  ogrenciler.forEach(function (s) {
    hSoru += s.haftaSoru || 0;
    hDogru += s.haftaDogru !== undefined ? s.haftaDogru : Math.round((s.haftaSoru || 0) * (s.haftaYuzde || 0) / 100);
  });
  return { ogrenciSayisi: ogrenciler.length,
           bugunGiren: ogrenciler.filter(function (s) { return s.bugunKayit > 0; }).length,
           bugunSoru: ogrenciler.reduce(function (t, s) { return t + (s.bugunSoru || 0); }, 0),
           haftaSoru: hSoru, haftaYuzde: hSoru ? Math.round(hDogru / hSoru * 100) : null,
           uyari: ogrenciler.filter(function (s) { return s.uyari; }).length,
           kitap: kitaplar.filter(function (k) { return k.durum === 'Okuyor'; }).length };
}

// Altı kutu (o: sinifRakamlari ya da sunucunun kpi nesnesi)
function kpiHtml(o) {
  function kutu(baslik, deger, sinif) {
    return '<div class="kart kpi"><small class="soluk">' + baslik + '</small><p class="buyuk' + (sinif ? ' ' + sinif : '') + '">' + deger + '</p></div>';
  }
  return kutu('Bugün kayıt giren', '<span class="neon">' + Number(o.bugunGiren) + '</span><span class="soluk kucuk"> / ' + Number(o.ogrenciSayisi) + '</span>') +
    kutu('Bugün çözülen soru', Number(o.bugunSoru), 'neon') +
    kutu('7 gün soru', Number(o.haftaSoru)) +
    kutu('7 gün doğruluk', o.haftaYuzde === null || o.haftaYuzde === undefined ? '–' : '%' + Number(o.haftaYuzde), 'neon') +
    kutu('Uyarı alan öğrenci', Number(o.uyari), 'eksik') +
    kutu('Şu an okunan kitap', Number(o.kitap));
}

// Sınıf ekranı: o sınıfın öğrencileri (uyarılılar üstte, kapalılar altta — panel sırası; gelmeyenler en sonda).
// Panodaki altı kutunun rakamları, bir öğrenci grubu için (panel biçimindeki öğrenciler).
function sinifRakamlari(ogrenciler, kitaplar) {
  var hSoru = 0, hDogru = 0;
  ogrenciler.forEach(function (s) {
    hSoru += s.haftaSoru || 0;
    hDogru += s.haftaDogru !== undefined ? s.haftaDogru : Math.round((s.haftaSoru || 0) * (s.haftaYuzde || 0) / 100);
  });
  return { ogrenciSayisi: ogrenciler.length,
           bugunGiren: ogrenciler.filter(function (s) { return s.bugunKayit > 0; }).length,
           bugunSoru: ogrenciler.reduce(function (t, s) { return t + (s.bugunSoru || 0); }, 0),
           haftaSoru: hSoru, haftaYuzde: hSoru ? Math.round(hDogru / hSoru * 100) : null,
           uyari: ogrenciler.filter(function (s) { return s.uyari; }).length,
           kitap: kitaplar.filter(function (k) { return k.durum === 'Okuyor'; }).length };
}

// Altı kutu (o: sinifRakamlari ya da sunucunun kpi nesnesi)
function kpiHtml(o) {
  function kutu(baslik, deger, sinif) {
    return '<div class="kart kpi"><small class="soluk">' + baslik + '</small><p class="buyuk' + (sinif ? ' ' + sinif : '') + '">' + deger + '</p></div>';
  }
  return kutu('Bugün kayıt giren', '<span class="neon">' + Number(o.bugunGiren) + '</span><span class="soluk kucuk"> / ' + Number(o.ogrenciSayisi) + '</span>') +
    kutu('Bugün çözülen soru', Number(o.bugunSoru), 'neon') +
    kutu('7 gün soru', Number(o.haftaSoru)) +
    kutu('7 gün doğruluk', o.haftaYuzde === null || o.haftaYuzde === undefined ? '–' : '%' + Number(o.haftaYuzde), 'neon') +
    kutu('Uyarı alan öğrenci', Number(o.uyari), 'eksik') +
    kutu('Şu an okunan kitap', Number(o.kitap));
}

function sinifiCiz() {
  if (!panelVerisi || !acikSinif) return;
  var g = listedekiler().filter(function (s) { return sinifAdi(s) === acikSinif; });
  yaz('s-baslik', acikSinif);
  var gelen = g.filter(function (s) { return !s.gelmedi; });
  var acik = gelen.filter(function (s) { return !s.kapali; });
  document.getElementById('s-kpi').innerHTML = kpiHtml(sinifRakamlari(acik, (panelVerisi.kitaplar || []).filter(function (k) { return (k.sinif || 'Sınıfsız') === acikSinif; })));
  yaz('s-ozet', g.length + ' öğrenci · ' + gelen.length + ' kayıtlı · ' + (g.length - gelen.length) + ' henüz gelmedi · bugün ' + acik.filter(function (s) { return s.bugunKayit; }).length +
    ' kişi kayıt girdi · ' + acik.reduce(function (t, s) { return t + (s.bugunSoru || 0); }, 0) + ' soru');
  var kutu = document.getElementById('s-ogrenciler');
  kutu.innerHTML = '';
  if (!g.length) { kutu.innerHTML = '<p class="soluk">Bu sınıfta öğrenci kalmadı.</p>'; return; }
  gelen.forEach(function (s) { kutu.appendChild(ogrenciSatiri(s, 'ekran-sinif')); });
  if (gelen.length === g.length) return;
  var ara = document.createElement('h3');
  ara.className = 'liste-ara';
  ara.textContent = 'Henüz gelmeyenler (' + (g.length - gelen.length) + ')';
  kutu.appendChild(ara);
  g.forEach(function (s) { if (s.gelmedi) kutu.appendChild(pasifSatiri(s)); });
}


// Üyelik onayı bekleyenler: her yeni kayıt. b.uyusuyor: bilgiler okul listesiyle aynı, başka Gmail'de kayıtlı değil.
function bekleyenleriCiz(liste) {
  var kutu = document.getElementById('p-bekleyenler');
  document.getElementById('p-bekleyen-kutu').classList.toggle('gizli', !liste.length);
  document.getElementById('p-bekleyen-yok').classList.toggle('gizli', !!liste.length);
  document.getElementById('m-onay-sayi').classList.toggle('gizli', !liste.length);
  yaz('m-onay-sayi', liste.length);
  yaz('p-bekleyen-sayi', liste.length);
  kutu.innerHTML = '';
  liste.forEach(function (b) {
    var kart = document.createElement('section');
    kart.className = 'kart bekleyen';
    kart.innerHTML =
      '<b>' + guvenli(b.ad) + '</b>' +
      '<small class="soluk">' + guvenli([b.sinif || 'Sınıf yok', 'No ' + (b.no || '—'), b.gmail].join(' · ')) + '</small>' +
      (b.tarih ? '<small class="soluk">Başvuru: ' + guvenli(b.tarih) + '</small>' : '') +
      (b.uyusuyor ? '<small class="neon">✓ ' : '<small class="eksik">⚠ ') + guvenli(b.not || 'Şüpheli kayıt') + '</small>' +
      (b.resmi ? '<small class="soluk">Onaylarsan listedeki adıyla açılır: <b>' + guvenli(b.resmi) + '</b></small>' : '') +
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


// ─────────── SINIFI AÇILMAYI BEKLEYENLER ───────────

var siraTaslak = null;   // açık mail formu: { sinif, konu, metin }; panel tazelenince yazılan kaybolmasın

function sinifSirasi(a, b) {
  var x = a.split('/'), y = b.split('/');
  return x[0] - y[0] || String(x[1]).localeCompare(String(y[1]), 'tr');
}

// Bir pano işlemi yapar, sonucu yazar, paneli tazeler.
function siraIsi(islem, veri, dugme, bitince) {
  dugme.disabled = true;
  yaz('p-sira-mesaj', '');
  function bildir(h, hata) {
    var m = document.getElementById('p-sira-mesaj');
    m.textContent = h;
    m.classList.toggle('iyi', !hata);
    m.scrollIntoView({ block: 'center' });
  }
  function olmadi(h) { dugme.disabled = false; bildir(h, true); }
  arkaUc(islem, veri).then(function (c) {
    if (!c.tamam) { olmadi(c.hata); return; }
    paneliYukle().then(function () { if (bitince) bildir(bitince(c.sonuc)); });
  }).catch(function () { olmadi('Bağlantı kurulamadı.'); });
}

function sirayiCiz(sira) {
  document.getElementById('p-sira').classList.toggle('gizli', !sira);
  if (!sira) return;
  yaz('p-sira-sayi', sira.bekleyen.length);
  postaKutusuCiz(sira.posta);

  var liste = document.getElementById('p-sira-liste');
  liste.innerHTML = '';
  if (!sira.bekleyen.length) liste.innerHTML = '<p class="soluk">Bekleyen öğrenci yok.</p>';
  var gruplar = {};
  sira.bekleyen.forEach(function (b) { (gruplar[b.sinif] = gruplar[b.sinif] || []).push(b); });
  Object.keys(gruplar).sort(sinifSirasi).forEach(function (sinif) { liste.appendChild(siraKarti(sinif, gruplar[sinif], sira)); });

  var kutu = document.getElementById('p-sira-siniflar');
  kutu.innerHTML = '';
  sira.siniflar.slice().sort(sinifSirasi).forEach(function (s) {
    var acik = sira.acik.indexOf(s) !== -1;
    var d = kucukDugme((acik ? '✓ ' : '🔒 ') + s, acik ? '' : 'ikincil');
    d.setAttribute('aria-pressed', acik ? 'true' : 'false');
    emin(d, d.textContent, function () {
      siraIsi('sinifAc', { sinif: s, acik: !acik }, d, function () { return s + (acik ? ' kapatıldı.' : ' açıldı.'); });
    });
    kutu.appendChild(d);
  });
}

function siraKarti(sinif, kisiler, sira) {
  var acik = sira.acik.indexOf(sinif) !== -1;
  var mailsiz = kisiler.filter(function (b) { return !b.mail; }).length;
  var kart = document.createElement('section');
  kart.className = 'kart bekleyen';
  kart.innerHTML = '<h3>' + guvenli(sinif) + ' <small class="soluk">' + kisiler.length + ' kişi · sınıf ' + (acik ? 'açık' : 'kapalı') + '</small></h3>';

  kisiler.forEach(function (b) {
    var satir = document.createElement('div');
    satir.className = 'sira-kisi';
    satir.innerHTML = '<div><b>' + guvenli(b.ad) + '</b>' +
      '<small class="soluk">' + guvenli('No ' + b.no + ' · ' + b.gmail) + '</small>' +
      '<small class="soluk">' + guvenli('Son deneme: ' + b.son + (b.sayi > 1 ? ' · ' + b.sayi + ' kez denedi' : '')) + '</small>' +
      (b.not ? '<small class="eksik">⚠ ' + guvenli(b.not) + '</small>' : '') +
      (b.mail ? '<small class="neon">✉ Hatırlatıldı: ' + guvenli(b.mail) + '</small>' : '') + '</div>';
    var sil = kucukDugme('Listeden çıkar', 'ikincil');
    emin(sil, 'Listeden çıkar', function () { siraIsi('siraSil', { gmail: b.gmail, onay: 'SİL' }, sil); });
    satir.appendChild(sil);
    kart.appendChild(satir);
  });

  var dugmeler = document.createElement('div');
  dugmeler.className = 'dugme-satir';
  kart.appendChild(dugmeler);
  if (!acik) {
    var ac = kucukDugme('🔓 ' + sinif + ' sınıfını aç');
    emin(ac, '🔓 ' + sinif + ' sınıfını aç', function () {
      siraIsi('sinifAc', { sinif: sinif, acik: true }, ac, function () { return sinif + ' açıldı. Şimdi hatırlatma maili gönderebilirsiniz.'; });
    });
    dugmeler.appendChild(ac);
  } else if (mailsiz) {
    if (siraTaslak && siraTaslak.sinif === sinif) {
      kart.appendChild(siraMailFormu(sinif, mailsiz, sira));
    } else {
      var m = kucukDugme('✉ Hatırlatma maili (' + mailsiz + ')');
      m.disabled = !sira.posta.bagli;
      m.addEventListener('click', function () {
        siraTaslak = { sinif: sinif, konu: sira.konu, metin: sira.metin };
        sirayiCiz(sira);
      });
      dugmeler.appendChild(m);
      if (m.disabled) dugmeler.insertAdjacentHTML('afterend', '<p class="soluk kucuk">Mail için önce yukarıdan ' + guvenli(sira.posta.adres) + ' hesabını bağlayın.</p>');
    }
  }
  return kart;
}

function siraMailFormu(sinif, adet, sira) {
  var form = document.createElement('div');
  form.className = 'form';
  form.innerHTML = '<label>Konu<input maxlength="150"></label><label>Metin<textarea rows="9" maxlength="3000"></textarea></label>' +
    '<p class="soluk kucuk">{ad}, {sinif} ve {baglanti} her öğrenciye göre kendiliğinden dolar. Gönderen: ' + guvenli(sira.posta.adres) + '</p>' +
    '<div class="dugme-satir"></div>';
  var konu = form.querySelector('input'), metin = form.querySelector('textarea');
  konu.value = siraTaslak.konu;
  metin.value = siraTaslak.metin;
  konu.addEventListener('input', function () { siraTaslak.konu = konu.value; });
  metin.addEventListener('input', function () { siraTaslak.metin = metin.value; });
  var yazi = '✉ ' + adet + ' kişiye gönder', gonder = kucukDugme(yazi), vazgec = kucukDugme('Vazgeç', 'ikincil');
  emin(gonder, yazi, function () {
    siraIsi('siraHatirlat', { sinif: sinif, konu: konu.value, metin: metin.value, onay: 'GÖNDER' }, gonder, function (s) {
      siraTaslak = null;
      sirayiCiz(panelVerisi.sira);
      return s.giden + ' kişiye mail gitti.' + (s.kalan ? ' ' + s.kalan + ' kişiye gidemedi, yeniden deneyebilirsiniz.' : '');
    });
  });
  vazgec.addEventListener('click', function () { siraTaslak = null; sirayiCiz(sira); });
  form.lastChild.appendChild(gonder);
  form.lastChild.appendChild(vazgec);
  return form;
}

// Mailleri gönderen hesabın bağlantısı (bir kez yapılır)
function postaKutusuCiz(posta) {
  var kutu = document.getElementById('p-sira-posta');
  if (posta.bagli) { kutu.innerHTML = '<p class="kucuk"><span class="neon">✓</span> Mailler ' + guvenli(posta.adres) + ' adresinden gider.</p>'; return; }
  if (kutu.querySelector('input')) return;   // adres yazılırken silinmesin
  kutu.innerHTML = '<section class="kart form"><label>' + guvenli(posta.adres) + ' henüz bağlı değil' +
    '<input type="url" autocomplete="off" placeholder="https://script.google.com/…/exec"></label>' +
    '<p class="soluk kucuk">O hesapta kurulan postacının adresini yapıştırın. Bağlanana kadar hiçbir mail gitmez.</p></section>';
  var d = kucukDugme('Bağla');
  d.addEventListener('click', function () {
    siraIsi('postaBagla', { adres: kutu.querySelector('input').value.trim() }, d, function () { return 'Mail hesabı bağlandı.'; });
  });
  kutu.firstChild.appendChild(d);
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
  document.getElementById('d-s-sonuc').textContent = '';   // verilen şifre sayfada kalmasın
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
    ekranaGit(detayGeri === 'ekran-detay' ? 'ekran-siniflar' : detayGeri);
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
      '<div class="cubuk" style="--boy:' + boy + '"><div class="cubuk-dogru" style="height:' + dogruOran + '%"></div></div>' +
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
  if (d.hedef) {
    var cip = document.createElement('div');
    cip.className = 'cipler';
    cip.innerHTML = '<span class="cip">🔥 Seri <b>' + d.hedef.seri + ' gün</b></span>' +
      '<span class="cip">En uzun <b>' + d.hedef.enUzun + ' gün</b></span>' +
      (d.hedef.hedef ? '<span class="cip">🎯 Hedef <b>' + d.hedef.hedef + ' soru/gün</b></span>' : '');
    ozet.appendChild(cip);
  }

  // 1b) Denemeler: bütün kayıtlar; öğretmen hatalı bir kaydı silebilir (öğrenci yeniden girer)
  if (d.denemeler && d.denemeler.liste.length) {
    var dk = document.createElement('section');
    dk.className = 'kart';
    dk.innerHTML = '<span class="soluk">Denemeler (' + d.denemeler.liste.length + ')</span>';
    d.denemeler.liste.forEach(function (x) {
      var satir = document.createElement('div');
      satir.className = 'odev-ust';
      satir.innerHTML = '<span>' + guvenli(x.tur) + ' · ' + guvenli(x.adi) + ' <small class="soluk">' + guvenli(x.tarih) + '</small></span><b class="neon">' + x.net + '</b>';
      var sil = kucukDugme('Sil', 'tehlike');
      emin(sil, 'Sil', function () {
        sil.disabled = true;
        sil.textContent = 'Siliniyor…';
        arkaUc('denemeSilOgretmen', { no: x.no, gmail: d.gmail }).then(function (c) {
          if (!c.tamam) { sil.disabled = false; sil.textContent = 'Sil'; window.alert(c.hata); return; }
          detayiYenile();
        }).catch(function () { sil.disabled = false; sil.textContent = 'Sil'; window.alert('Bağlantı kurulamadı.'); });
      });
      satir.appendChild(sil);
      dk.appendChild(satir);
    });
    kutu.appendChild(dk);
  }

  // 1c) Kitap okuma
  if (d.kitaplar && (d.kitaplar.okuyor.length || d.kitaplar.biten.length || d.kitaplar.birakilan.length)) {
    var kk = document.createElement('section');
    kk.className = 'kart';
    kk.innerHTML = kitapKartiHtml(d.kitaplar);
    kutu.appendChild(kk);
  }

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
      '<p class="soluk">' + guvenli(k.ders) + (k.odevNo ? ' · <span class="neon">Ödev</span>' : '') + (k.acikUclu ? ' · Açık uçlu' : '') + '</p>' +
      '<p class="soluk kucuk">' + k.tarih + (k.sonradan ? ' · sonradan girildi: ' + k.sonradan : '') + '</p>' +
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
      var testler = (k.testFotolar && k.testFotolar.length) ? k.testFotolar : [k.testFoto];
      testler.concat(k.acikUclu && !k.anahtarFoto ? [] : [k.anahtarFoto]).forEach(function (id, i) {
        var kap = document.createElement('div');
        kap.className = 'foto-kutu dolu';
        kap.innerHTML = '<img alt=""><span>' + (i >= testler.length ? 'Anahtar' : 'Test' + (testler.length > 1 ? ' ' + (i + 1) : '')) + '</span>';
        fotoKutu.appendChild(kap);
        fotoyuYukle(id, kap);
      });
    });
    kart.appendChild(d1);
    kart.appendChild(fotoKutu);
    if (benim && benim.rol === 'ogretmen') kayitYonetimi(kart, k);
    kutu.appendChild(kart);
  });
}

// ─────────── ÖĞRETMEN: SORU KAYDINI DÜZENLE / SİL ───────────

function detayiYenile() {
  if (acikOgrenci) detayiAc(acikOgrenci.gmail, acikOgrenci.ad, detayGeri);
}

function kayitYonetimi(kart, k) {
  var dugmeler = document.createElement('div');
  dugmeler.className = 'dugme-satir';
  var duz = kucukDugme('✏️ Düzenle', 'ikincil');
  var sil = kucukDugme('Sil', 'tehlike');
  var mesaj = document.createElement('p');
  mesaj.className = 'mesaj';
  dugmeler.appendChild(duz);
  dugmeler.appendChild(sil);
  kart.appendChild(dugmeler);
  kart.appendChild(mesaj);

  emin(sil, 'Sil', function () {
    sil.disabled = true;
    sil.textContent = 'Siliniyor…';
    arkaUc('kayitSil', { no: k.no, onay: 'SİL' }).then(function (c) {
      if (!c.tamam) { sil.disabled = false; sil.textContent = 'Sil'; mesaj.textContent = c.hata; return; }
      detayiYenile();
    }).catch(function () { sil.disabled = false; sil.textContent = 'Sil'; mesaj.textContent = 'Bağlantı kurulamadı.'; });
  });

  duz.addEventListener('click', function () {
    dugmeler.classList.add('gizli');
    var form = document.createElement('form');
    form.className = 'form kayit-duzenle';
    form.noValidate = true;
    var dersSecenek = DERSLER.map(function (x) {
      return '<option' + (x === k.dersAd ? ' selected' : '') + '>' + x + '</option>';
    }).join('');
    form.innerHTML =
      '<label>Kaynak kitap<input name="kaynak" maxlength="100" autocomplete="off"></label>' +
      '<label>Ders<select name="dersAd"><option value="">Ders seç…</option>' + dersSecenek + '</select></label>' +
      '<label>Konu<input name="konu" maxlength="100" autocomplete="off"></label>' +
      '<label>' + (k.acikUclu ? 'Sonuçlar <small class="soluk">(doğru D, yanlış Y, boş için - ya da 0)</small>' : 'Öğrencinin cevapları <small class="soluk">(boş için - ya da 0)</small>') +
      '<input name="cevaplar" maxlength="200" autocomplete="off" autocapitalize="characters" spellcheck="false"></label>' +
      '<label' + (k.acikUclu ? ' class="gizli"' : '') + '>Cevap anahtarı<input name="anahtar" maxlength="200" autocomplete="off" autocapitalize="characters" spellcheck="false"></label>' +
      '<p class="soluk kucuk sayac"></p>' +
      '<p class="mesaj"></p>' +
      '<div class="dugme-satir iki"><button type="button" class="kucuk-dugme ikincil vazgec">Vazgeç</button>' +
      '<button type="submit" class="kucuk-dugme">Kaydet</button></div>';
    var el = form.elements;
    el.kaynak.value = k.kaynak;
    el.konu.value = k.konu || '';
    el.cevaplar.value = k.cevaplar || '';
    el.anahtar.value = k.anahtar || '';
    var sayac = form.querySelector('.sayac');
    function say() {
      var c = el.cevaplar.value.replace(/\s/g, '').length, a = el.anahtar.value.replace(/\s/g, '').length;
      sayac.textContent = (k.acikUclu ? c + ' soru' : c + ' cevap · ' + a + ' anahtar' + (c !== a ? ' — sayılar eşit olmalı' : '')) +
        '. Doğru/yanlış ve yüzde yeniden hesaplanır.';
    }
    el.cevaplar.addEventListener('input', say);
    el.anahtar.addEventListener('input', say);
    say();
    form.querySelector('.vazgec').addEventListener('click', function () {
      form.remove();
      dugmeler.classList.remove('gizli');
    });
    form.addEventListener('submit', function (olay) {
      olay.preventDefault();
      var fMesaj = form.querySelector('.mesaj');
      var veri = { no: k.no, acikUclu: !!k.acikUclu, kaynak: el.kaynak.value.trim(), dersAd: el.dersAd.value, konu: el.konu.value.trim(),
                   cevaplar: el.cevaplar.value.trim(), anahtar: el.anahtar.value.trim() };
      if (!veri.kaynak) { fMesaj.textContent = 'Kaynak kitabı yazın.'; return; }
      if (!veri.dersAd) { fMesaj.textContent = 'Dersi seçin.'; return; }
      if (!veri.konu) { fMesaj.textContent = 'Konuyu yazın.'; return; }
      var kaydet = form.querySelector('button[type="submit"]');
      kaydet.disabled = true;
      kaydet.textContent = 'Kaydediliyor…';
      arkaUc('kayitGuncelle', veri).then(function (c) {
        if (!c.tamam) { fMesaj.textContent = c.hata; kaydet.disabled = false; kaydet.textContent = 'Kaydet'; return; }
        detayiYenile();
      }).catch(function () { fMesaj.textContent = 'Bağlantı kurulamadı.'; kaydet.disabled = false; kaydet.textContent = 'Kaydet'; });
    });
    kart.insertBefore(form, mesaj);
    el.kaynak.focus();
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
  if (!gmail || !sifre) { mesaj('Gmail adresini (ya da kullanıcı adını) ve şifreni yaz.'); return; }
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


// ─────────── ÖĞRETMEN HESABI (yalnız görüntüleme) ───────────

// Rolü "izleyici" olan öğretmen: önce taahhüt (+ ilk şifre değişimi), sonra pano.
function izleyiciAc(k) {
  if (!k.onayli || k.ilkSifre) {
    yaz('oo-ad', k.ad);
    document.getElementById('oo-sifre-alani').classList.toggle('gizli', !k.ilkSifre);
    document.getElementById('oo-formu').reset();
    yaz('oo-mesaj', '');
    ekranGoster('ekran-oo');
    return;
  }
  ekranGoster('ekran-izleyici');
  izleyiciYukle();
}

// Google ile girip listede olmayan Gmail: öğretmense hesabını bağlar.
document.getElementById('k-ogretmenim').addEventListener('click', function () {
  yaz('ob-gmail', benim ? benim.gmail : '');
  document.getElementById('ob-formu').reset();
  yaz('ob-mesaj', sifreOturumu() ? 'Kullanıcı adınızla girdiniz; bu adım yalnız Google ile girişte gerekir.' : '');
  ekranGoster('ekran-ob');
});

document.getElementById('ob-formu').addEventListener('submit', function (e) {
  e.preventDefault();
  var kadi = document.getElementById('ob-kadi').value.trim(), sifre = document.getElementById('ob-sifre').value;
  if (!kadi || !sifre) { yaz('ob-mesaj', 'Kullanıcı adını ve şifreyi yazın.'); return; }
  var dugme = document.getElementById('ob-gonder');
  dugme.disabled = true;
  yaz('ob-mesaj', 'Kontrol ediliyor…');
  arkaUc('ogretmenBagla', { kadi: kadi, sifre: sifre }).then(function (c) {
    if (!c.tamam) { yaz('ob-mesaj', c.hata); return; }
    document.getElementById('ob-formu').reset();
    kimimBen();
  }).catch(function () {
    yaz('ob-mesaj', 'Bağlantı kurulamadı.');
  }).then(function () { dugme.disabled = false; });
});

document.getElementById('oo-formu').addEventListener('submit', function (e) {
  e.preventDefault();
  var ilk = benim && benim.ilkSifre;
  var yeni = document.getElementById('oo-yeni').value, yeni2 = document.getElementById('oo-yeni2').value;
  if (!document.getElementById('oo-onay').checked) { yaz('oo-mesaj', 'Devam etmek için taahhüdü kabul edin.'); return; }
  if (ilk && (yeni.length < 8 || !/[A-Za-zÇĞİÖŞÜçğıöşü]/.test(yeni) || !/\d/.test(yeni))) { yaz('oo-mesaj', 'Yeni şifre en az 8 karakter olmalı, harf ve rakam içermeli.'); return; }
  if (ilk && yeni !== yeni2) { yaz('oo-mesaj', 'İki şifre aynı değil.'); return; }
  var dugme = document.getElementById('oo-gonder');
  dugme.disabled = true;
  yaz('oo-mesaj', 'Kaydediliyor…');
  arkaUc('ogretmenOnayla', { onay: true, yeni: ilk ? yeni : '' }).then(function (c) {
    if (!c.tamam) { yaz('oo-mesaj', c.hata); return; }
    if (c.sonuc && c.sonuc.token && sifreOturumu()) { token = c.sonuc.token; localStorage.setItem('oturum', token); }
    document.getElementById('oo-formu').reset();
    kimimBen();
  }).catch(function () {
    yaz('oo-mesaj', 'Bağlantı kurulamadı.');
  }).then(function () { dugme.disabled = false; });
});

document.getElementById('iz-yenile').addEventListener('click', izleyiciYukle);

function izleyiciYukle() {
  yaz('iz-mesaj', 'Yükleniyor…');
  arkaUc('ogretmenPanosu').then(function (c) {
    if (!c.tamam) { yaz('iz-mesaj', c.hata); return; }
    yaz('iz-mesaj', '');
    izleyiciCiz(c.pano);
  }).catch(function () {
    yaz('iz-mesaj', 'Bağlantı kurulamadı.');
  });
}

function yuzde(y) { return y === null || y === undefined ? '–' : '%' + Number(y); }

function izleyiciCiz(p) {
  yaz('iz-ad', p.ad);
  var so = p.sinifOzeti;
  document.getElementById('iz-sinif').classList.toggle('gizli', !so);
  if (so) {
    yaz('iz-sinif-baslik', 'Sınıfım · ' + so.sinif);
    document.getElementById('iz-kpi').innerHTML = kpiHtml(so.kpi);
    yaz('iz-sinif-not', 'Son 7 gün. Liste ada göre sıralıdır; sıralama ya da karşılaştırma değildir.');
    var liste = so.ogrenciler.slice().sort(function (a, b) { return String(a.ad).localeCompare(String(b.ad), 'tr'); });
    document.getElementById('iz-ogrenciler').innerHTML = liste.length ? liste.map(function (s) {
      var durum = s.sessiz ? (s.sessizGun ? s.sessizGun + ' gündür kayıt yok' : 'Henüz kayıt yok') : (s.bugunKayit ? 'Bugün ' + Number(s.bugunSoru) + ' soru' : 'Bugün kayıt yok');
      return '<div class="kart"><b>' + guvenli(s.ad) + '</b> <span class="soluk kucuk">No ' + guvenli(s.no) + '</span>' +
        '<p class="soluk kucuk">' + durum + ' · 7 gün: ' + Number(s.haftaSoru || 0) + ' soru, doğruluk ' + yuzde(s.haftaYuzde) +
        (s.geciken ? ' · <span class="eksik">' + Number(s.geciken) + ' geciken ödev</span>' : '') +
        (s.uyari ? ' · <span class="eksik">uyarı</span>' : '') + '</p></div>';
    }).join('') : '<p class="soluk">Bu sınıfta kayıtlı öğrenci yok.</p>';
  }
  var bo = p.bransOzeti;
  document.getElementById('iz-brans').classList.toggle('gizli', !bo);
  if (bo) {
    yaz('iz-brans-baslik', 'Branşım · ' + bo.dersler.map(function (d) { return d.ders; }).join(', '));
    var t = bo.toplam;
    document.getElementById('iz-brans-toplam').innerHTML =
      '<p class="etiket">OKUL GENELİ · SON 7 GÜN</p>' +
      '<p><b class="neon">' + Number(t.haftaSoru) + '</b> soru · doğruluk <b class="neon">' + yuzde(t.haftaYuzde) + '</b> · bugün ' + Number(t.bugunSoru) + ' soru · ' + Number(t.calisan) + ' öğrenci çalıştı</p>' +
      (bo.dersler.length > 1 ? '<p class="soluk kucuk">' + bo.dersler.map(function (d) { return guvenli(d.ders) + ': ' + Number(d.haftaSoru) + ' soru, ' + yuzde(d.haftaYuzde); }).join(' · ') + '</p>' : '');
    document.getElementById('iz-brans-tablo').innerHTML = '<tr><th>Sınıf</th><th>Öğrenci</th><th>Çalışan</th><th>7 gün soru</th><th>Doğruluk</th></tr>' +
      bo.siniflar.map(function (s) {
        if (s.az) return '<tr><td>' + guvenli(s.sinif) + '</td><td>' + Number(s.ogrenci) + '</td><td colspan="3" class="soluk">az öğrenci, gösterilmez</td></tr>';
        return '<tr><td>' + guvenli(s.sinif) + '</td><td>' + Number(s.ogrenci) + '</td><td>' + Number(s.calisan) + '</td><td>' + Number(s.haftaSoru) + '</td><td>' + yuzde(s.haftaYuzde) + '</td></tr>';
      }).join('');
    yaz('iz-brans-not', 'Yalnız toplamlar görünür, öğrenci adı yoktur. ' + bo.esik + ' öğrenciden az olan sınıfların rakamı gizlidir. Sınıflar arası sıralama yapmayın.');
    var kk = document.getElementById('iz-konular');
    kk.classList.toggle('gizli', !bo.konular.length);
    kk.innerHTML = '<p class="etiket">EN ÇOK ZORLANILAN KONULAR · SON 30 GÜN</p>' + bo.konular.map(function (k) {
      return '<p>' + guvenli(k.konu) + ' <span class="soluk kucuk">(' + guvenli(k.ders) + ') · ' + Number(k.soru) + ' soru · doğruluk ' + yuzde(k.yuzde) + '</span></p>';
    }).join('');
  }
  if (!so && !bo) yaz('iz-mesaj', 'Hesabınıza henüz sınıf ya da ders tanımlanmadı.');
}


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


// ─────────── DERS / KONU VE GERİ BİLDİRİM (soru ekle) ───────────
// Ders listesi arka uçtaki DERSLER ile aynı olmalı (Kod.gs).
var DERSLER = ['Türkçe', 'Edebiyat', 'Matematik', 'Geometri', 'Fizik', 'Kimya', 'Biyoloji',
               'Tarih', 'Coğrafya', 'Felsefe', 'Din Kültürü', 'İngilizce', 'Diğer'];

function dersSeciminiCiz() {
  var sec = document.getElementById('f-ders-sec');
  var once = sec.value;
  sec.innerHTML = '<option value="">Ders seç…</option>' +
    DERSLER.map(function (d) { return '<option>' + d + '</option>'; }).join('');
  sec.value = once && DERSLER.indexOf(once) !== -1 ? once : '';
  konuOnerileriniCiz();
}

// Seçili dersin daha önce yazılan konuları öneri olarak çıkar.
function konuOnerileriniCiz() {
  var ders = document.getElementById('f-ders-sec').value;
  var liste = (kaynakListesi.konular || {})[ders] || [];
  document.getElementById('f-konu-liste').innerHTML =
    liste.map(function (k) { return '<option value="' + guvenli(k) + '">'; }).join('');
}
document.getElementById('f-ders-sec').addEventListener('change', konuOnerileriniCiz);

// 1–5 puan düğmeleri. Seçileni tekrar basınca kalkar.
document.querySelectorAll('.puan').forEach(function (p) {
  var kutu = p.querySelector('.puan-dugmeler');
  for (var i = 1; i <= 5; i++) {
    var d = document.createElement('button');
    d.type = 'button';
    d.textContent = i;
    d.dataset.deger = i;
    kutu.appendChild(d);
  }
  kutu.addEventListener('click', function (e) {
    var d = e.target.closest('button');
    if (!d) return;
    var secili = p.dataset.deger === d.dataset.deger;
    p.dataset.deger = secili ? '' : d.dataset.deger;
    kutu.querySelectorAll('button').forEach(function (x) {
      x.classList.toggle('secili', !secili && Number(x.dataset.deger) <= Number(d.dataset.deger));
    });
  });
});

function puanlariSifirla() {
  document.querySelectorAll('.puan').forEach(function (p) {
    p.dataset.deger = '';
    p.querySelectorAll('button').forEach(function (x) { x.classList.remove('secili'); });
  });
}

function puanlariOku() {
  var o = {};
  document.querySelectorAll('.puan').forEach(function (p) { o[p.dataset.puan] = Number(p.dataset.deger) || 0; });
  return o;
}


// ─────────── GÜNLÜK HEDEF VE SERİ ───────────

function hedefiCiz(h) {
  yaz('seri', '🔥 ' + h.seri + ' gün');
  document.getElementById('seri').classList.toggle('sicak', h.seri >= 3);
  var cubuk = document.getElementById('hedef-cubuk');
  if (h.hedef) {
    var oran = Math.min(100, Math.round(h.bugunSoru / h.hedef * 100));
    yaz('hedef-yazi', h.bugunSoru >= h.hedef ? '🎉 Bugünkü hedef tamam: ' + h.bugunSoru + ' / ' + h.hedef
                                              : 'Hedef: ' + h.bugunSoru + ' / ' + h.hedef + ' soru');
    cubuk.style.width = oran + '%';
    cubuk.classList.toggle('tamam', oran >= 100);
    yaz('hedef-ac', '🎯 Hedefi değiştir');
  } else {
    yaz('hedef-yazi', h.seri ? 'Serini bozma, bugün de çöz!' : 'Günlük hedefin yok');
    cubuk.style.width = '0';
    yaz('hedef-ac', '🎯 Günlük hedef koy');
  }
  document.getElementById('hedef-sayi').value = h.hedef || '';
}

document.getElementById('hedef-ac').addEventListener('click', function () {
  document.getElementById('hedef-form').classList.toggle('gizli');
  yaz('hedef-mesaj', '');
  document.getElementById('hedef-sayi').focus();
});

document.getElementById('hedef-form').addEventListener('submit', function (e) {
  e.preventDefault();
  var deger = document.getElementById('hedef-sayi').value.trim();
  var h = deger === '' ? 0 : Number(deger);
  if (!(h >= 0 && h <= 500 && Math.round(h) === h)) return yaz('hedef-mesaj', '0 ile 500 arasında bir sayı yaz (0 = hedef yok).');
  yaz('hedef-mesaj', 'Kaydediliyor…');
  arkaUc('hedefBelirle', { hedef: h }).then(function (c) {
    if (!c.tamam) return yaz('hedef-mesaj', c.hata);
    yaz('hedef-mesaj', '');
    document.getElementById('hedef-form').classList.add('gizli');
    hedefiCiz(c.hedef);
  }).catch(function () { yaz('hedef-mesaj', 'Bağlantı kurulamadı.'); });
});


// ─────────── DENEME SINAVLARI (öğrenci) ───────────

var denemeTurleri = {};

function denemeleriYukle() {
  var kutu = document.getElementById('dn-liste');
  kutu.innerHTML = '<p class="soluk">Yükleniyor…</p>';
  arkaUc('denemelerim').then(function (c) {
    if (!c.tamam) { kutu.innerHTML = '<p class="mesaj">' + guvenli(c.hata) + '</p>'; return; }
    denemeTurleri = c.denemeler.turler;
    denemeleriCiz(c.denemeler.liste);
  }).catch(function () { kutu.innerHTML = '<p class="mesaj">Bağlantı kurulamadı.</p>'; });
}

function denemeleriCiz(liste) {
  var kutu = document.getElementById('dn-liste');
  var ozet = document.getElementById('dn-ozet');
  ozet.innerHTML = '';
  if (!liste.length) {
    kutu.innerHTML = '<p class="soluk">Henüz deneme yok. Çözdüğün her denemeyi ekle, netlerinin nasıl yükseldiğini burada gör.</p>';
    return;
  }
  // Tür başına net grafiği (eskiden yeniye, son 10)
  Object.keys(denemeTurleri).forEach(function (tur) {
    var l = liste.filter(function (x) { return x.tur === tur; }).slice(0, 10).reverse();
    if (!l.length) return;
    var varsayilan = denemeTurleri[tur].reduce(function (t, d) { return t + d[1]; }, 0);
    var toplamSoru = function (x) { return x.dersler.reduce(function (t, d) { return t + (d.soru || 0); }, 0) || varsayilan; };
    var son = l[l.length - 1].net, ilk = l[0].net, fark = Math.round((son - ilk) * 100) / 100;
    var kart = document.createElement('section');
    kart.className = 'kart';
    kart.innerHTML = '<div class="odev-ust"><b>' + guvenli(tur) + '</b><span class="soluk kucuk">' + l.length + ' deneme</span></div>' +
      '<div class="odev-ust"><span>Son net <b class="neon">' + son + '</b></span>' +
      (l.length > 1 ? '<span class="ilerleme ' + (fark > 0 ? 'artis' : fark < 0 ? 'dusus' : 'sabit') + '">' +
        (fark > 0 ? '▲ +' : fark < 0 ? '▼ ' : '= ') + fark + ' net</span>' : '') + '</div>' +
      '<div class="grafik">' + l.map(function (x) {
        return '<div class="cubuk-sutun"><small>' + Math.round(x.net) + '</small>' +
          '<div class="cubuk" style="--boy:' + Math.max(3, Math.round(Math.max(0, x.net) / toplamSoru(x) * 100)) + '"><div class="cubuk-dogru" style="height:100%"></div></div>' +
          '<small class="soluk">' + x.tarih.slice(0, 5) + '</small></div>';
      }).join('') + '</div>';
    ozet.appendChild(kart);
  });

  kutu.innerHTML = '<h3>Tüm denemeler</h3>';
  liste.forEach(function (x) {
    var kart = document.createElement('section');
    kart.className = 'kart';
    kart.innerHTML = '<div class="odev-ust"><b>' + guvenli(x.adi) + '</b><b class="neon">' + x.net + ' net</b></div>' +
      '<p class="soluk kucuk">' + guvenli(x.tur) + ' · ' + x.tarih + '</p>' +
      '<div class="cipler">' + x.dersler.map(function (d) {
        return '<span class="cip">' + guvenli(d.ad) + ' <b>' + d.net + '</b></span>';
      }).join('') + '</div>';
    // Öğretmenin eklediği denemede Sil düğmesi yok (arka uç da izin vermez). Ekranda ayrıca yazı gösterilmez.
    if (x.ogretmen) {
      kutu.appendChild(kart);
      return;
    }
    var sil = document.createElement('button');
    sil.type = 'button';
    sil.className = 'kucuk-dugme tehlike';
    sil.textContent = 'Sil';
    sil.addEventListener('click', function () {
      if (!sil.dataset.emin) {
        sil.dataset.emin = '1';
        sil.textContent = 'Emin misin? Tekrar bas';
        setTimeout(function () { delete sil.dataset.emin; sil.textContent = 'Sil'; }, 4000);
        return;
      }
      sil.disabled = true;
      arkaUc('denemeSil', { no: x.no }).then(function (c) {
        if (!c.tamam) { sil.disabled = false; sil.textContent = c.hata; return; }
        denemeleriYukle();
      }).catch(function () { sil.disabled = false; });
    });
    kart.appendChild(sil);
    kutu.appendChild(kart);
  });
}

document.getElementById('deneme-ekle-ac').addEventListener('click', function () {
  var form = document.getElementById('deneme-formu');
  form.reset();
  var tur = document.getElementById('dn-tur');
  tur.innerHTML = Object.keys(denemeTurleri).map(function (t) { return '<option>' + guvenli(t) + '</option>'; }).join('');
  var bugun = isoGun(new Date());
  document.getElementById('dn-tarih').value = bugun;
  document.getElementById('dn-tarih').max = bugun;
  yaz('dn-mesaj', '');
  denemeDersleriniCiz();
  ekranGoster('ekran-deneme');
  window.scrollTo(0, 0);
});

document.getElementById('dn-tur').addEventListener('change', denemeDersleriniCiz);

function denemeDersleriniCiz() {
  var dersler = denemeTurleri[document.getElementById('dn-tur').value] || [];
  document.getElementById('dn-dersler').innerHTML =
    '<p class="soluk kucuk">Soru sayıları en sık görülen değerlerle gelir; yayının farklıysa değiştir.</p>' +
    '<div class="dn-satir baslik"><span>Ders</span><span>Soru</span><span>Doğru</span><span>Yanlış</span><span>Net</span></div>' +
    dersler.map(function (d, i) {
      return '<div class="dn-satir"><span>' + guvenli(d[0]) + '</span>' +
        '<input type="number" min="1" max="100" inputmode="numeric" value="' + d[1] + '" data-i="' + i + '" data-tur="s" aria-label="' + guvenli(d[0]) + ' soru sayısı">' +
        '<input type="number" min="0" max="' + d[1] + '" inputmode="numeric" data-i="' + i + '" data-tur="d">' +
        '<input type="number" min="0" max="' + d[1] + '" inputmode="numeric" data-i="' + i + '" data-tur="y">' +
        '<b class="neon" id="dn-net-' + i + '">0</b></div>';
    }).join('');
  denemeNetleriniGuncelle();
}

function denemeGirdileri() {
  var dersler = denemeTurleri[document.getElementById('dn-tur').value] || [];
  return dersler.map(function (d, i) {
    var al = function (t) { return Number(document.querySelector('#dn-dersler input[data-i="' + i + '"][data-tur="' + t + '"]').value) || 0; };
    return { ad: d[0], soru: al('s'), d: al('d'), y: al('y') };
  });
}

function denemeNetleriniGuncelle() {
  var toplamNet = 0;
  denemeGirdileri().forEach(function (x, i) {
    ['d', 'y'].forEach(function (t) { document.querySelector('#dn-dersler input[data-i="' + i + '"][data-tur="' + t + '"]').max = x.soru; });
    var net = Math.round((x.d - x.y / 4) * 100) / 100;
    toplamNet += net;
    var hucre = document.getElementById('dn-net-' + i);
    hucre.textContent = net;
    hucre.classList.toggle('hata-yazi', x.d + x.y > x.soru);
  });
  yaz('dn-toplam', Math.round(toplamNet * 100) / 100);
}
document.getElementById('dn-dersler').addEventListener('input', denemeNetleriniGuncelle);

document.getElementById('deneme-formu').addEventListener('submit', function (e) {
  e.preventDefault();
  var veri = {
    tur: document.getElementById('dn-tur').value,
    ad: document.getElementById('dn-ad').value.trim(),
    tarih: document.getElementById('dn-tarih').value,
    dersler: denemeGirdileri().map(function (x) { return { soru: x.soru, d: x.d, y: x.y }; })
  };
  if (!veri.ad) return yaz('dn-mesaj', 'Denemenin adını yaz (ör. yayın adı).');
  if (!veri.tarih) return yaz('dn-mesaj', 'Tarihi seç.');
  var gecersiz = denemeGirdileri().filter(function (x) { return !(Number.isInteger(x.soru) && x.soru >= 1 && x.soru <= 100); })[0];
  if (gecersiz) return yaz('dn-mesaj', gecersiz.ad + ': soru sayısı 1 ile 100 arasında olmalı.');
  var asan = denemeGirdileri().filter(function (x) { return x.d + x.y > x.soru; })[0];
  if (asan) return yaz('dn-mesaj', asan.ad + ': doğru + yanlış en çok ' + asan.soru + ' olabilir.');
  var dugme = document.getElementById('dn-kaydet');
  dugme.disabled = true;
  yaz('dn-mesaj', 'Kaydediliyor…');
  arkaUc('denemeEkle', veri).then(function (c) {
    if (!c.tamam) return yaz('dn-mesaj', c.hata);
    ekranaGit('ekran-denemeler');
  }).catch(function () { yaz('dn-mesaj', 'Bağlantı kurulamadı.'); })
    .then(function () { dugme.disabled = false; });
});


// ─────────── KİTAPLIĞIM (öğrenci) ───────────

function yildizlar(puan) {
  var s = '';
  for (var i = 1; i <= 5; i++) s += i <= puan ? '★' : '☆';
  return s;
}

// İki kez basılınca çalışan düğme (yanlışlıkla silmeyi önler).
function emin(dugme, yazi, is) {
  dugme.addEventListener('click', function () {
    if (!dugme.dataset.emin) {
      dugme.dataset.emin = '1';
      dugme.textContent = 'Emin misin? Tekrar bas';
      setTimeout(function () { delete dugme.dataset.emin; dugme.textContent = yazi; }, 4000);
      return;
    }
    is();
  });
}

function kucukDugme(yazi, sinif) {
  var d = document.createElement('button');
  d.type = 'button';
  d.className = 'kucuk-dugme' + (sinif ? ' ' + sinif : '');
  d.textContent = yazi;
  return d;
}

var kitapKutlama = false;

function kitaplariYukle() {
  var kutu = document.getElementById('kt-liste');
  kutu.innerHTML = '<p class="soluk">Yükleniyor…</p>';
  arkaUc('kitaplarim').then(function (c) {
    if (!c.tamam) { kutu.innerHTML = '<p class="mesaj">' + guvenli(c.hata) + '</p>'; return; }
    kitaplariCiz(c.kitaplar);
  }).catch(function () { kutu.innerHTML = '<p class="mesaj">Bağlantı kurulamadı.</p>'; });
}

function kitapGuncelleIstegi(veri, dugme, mesajYeri) {
  if (dugme) dugme.disabled = true;
  return arkaUc('kitapGuncelle', veri).then(function (c) {
    if (!c.tamam) { if (dugme) dugme.disabled = false; if (mesajYeri) mesajYeri.textContent = c.hata; return; }
    if (c.kitap.durum === 'Bitti' && (veri.durum === 'Bitti' || veri.okunan !== undefined)) kitapKutlama = true;
    kitaplariYukle();
  }).catch(function () { if (dugme) dugme.disabled = false; if (mesajYeri) mesajYeri.textContent = 'Bağlantı kurulamadı.'; });
}

// Öğretmen onayı bekleyen ya da uygun bulunmayan kitabın öğrenciye görünen notu; sorun yoksa ''.
function kitapOnayNotu(x) {
  if (x.onay === 'bekliyor') return '<p class="kucuk"><span class="etiket bekliyor">⏳ Öğretmen onayı bekliyor</span></p><p class="soluk kucuk">Onaylanınca kaldığın sayfayı yazabilirsin.</p>';
  if (x.onay === 'uygunDegil') return '<p class="kucuk"><span class="etiket gecti">Uygun bulunmadı</span></p><p class="soluk kucuk">Bu kitap okul kitaplığı ölçütüne uymuyor. Silip başka bir kitap ekleyebilirsin.</p>';
  return '';
}

function kitaplariCiz(k) {
  var o = k.ozet;
  document.getElementById('kt-ozet').innerHTML =
    '<span class="cip dogru">📚 Bitirdiğin <b>' + o.biten + '</b></span>' +
    '<span class="cip">Bu yıl <b>' + o.buYil + '</b></span>' +
    '<span class="cip">Okunan sayfa <b>' + o.sayfa + '</b></span>' +
    '<span class="cip">Son 7 gün <b>' + o.buHafta + ' sayfa</b></span>';

  var kutu = document.getElementById('kt-liste');
  kutu.innerHTML = kitapKutlama ? '<p class="kutlama">🎉 Tebrikler, bir kitap daha bitirdin! Aşağıdan puan verip bir cümle yazabilirsin.</p>' : '';
  kitapKutlama = false;
  if (!k.okuyor.length && !k.biten.length && !k.birakilan.length) {
    kutu.innerHTML = '<p class="soluk">Kitaplığın boş. Başladığın kitabı ekle, okudukça kaçıncı sayfada olduğunu yaz; bitirdiğin kitaplar burada birikir.</p>';
    return;
  }

  // Okuduklarım
  if (k.okuyor.length) {
    var b1 = document.createElement('h3');
    b1.textContent = '📖 Okuduklarım';
    kutu.appendChild(b1);
  }
  k.okuyor.forEach(function (x) {
    var kart = document.createElement('section');
    kart.className = 'kart kitap-kart';
    kart.innerHTML = '<div class="odev-ust"><b>' + guvenli(x.kitap) + '</b><b class="neon">%' + x.yuzde + '</b></div>' +
      (x.yazar || x.yayinevi ? '<p class="soluk kucuk">' + guvenli([x.yazar, x.yayinevi].filter(Boolean).join(' · ')) + '</p>' : '') +
      '<div class="cubuk-yatay"><i style="width:' + x.yuzde + '%"></i></div>' +
      '<p class="soluk kucuk">Sayfa ' + x.okunan + ' / ' + x.toplam + ' · ' + x.baslama + ' tarihinde başladın' +
      (x.guncelleme ? ' · son güncelleme ' + x.guncelleme : '') + '</p>' + kitapOnayNotu(x);
    if (x.onay === 'bekliyor' || x.onay === 'uygunDegil') {   // ilerleme yazılamaz, yalnız silinebilir
      var kaldir = kucukDugme('Sil', 'tehlike');
      emin(kaldir, 'Sil', function () { kitapSilIstegi(x.no, kaldir); });
      kart.appendChild(kaldir);
      kutu.appendChild(kart);
      return;
    }
    var form = document.createElement('form');
    form.className = 'satir-form';
    form.noValidate = true;
    form.innerHTML = '<input type="number" min="0" max="' + x.toplam + '" inputmode="numeric" placeholder="Kaçıncı sayfadasın?">' +
      '<button type="submit" class="kucuk-dugme">Kaydet</button>';
    var giris = form.querySelector('input');
    var mesajYeri = document.createElement('p');
    mesajYeri.className = 'mesaj kucuk';
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var s = Number(giris.value);
      if (giris.value === '' || !(s >= 0 && s <= x.toplam && Math.round(s) === s)) {
        mesajYeri.textContent = '0 ile ' + x.toplam + ' arasında bir sayfa yaz.';
        return;
      }
      kitapGuncelleIstegi({ no: x.no, okunan: s }, form.querySelector('button'), mesajYeri);
    });
    kart.appendChild(form);
    kart.appendChild(mesajYeri);
    var dugmeler = document.createElement('div');
    dugmeler.className = 'dugme-satir';
    var bitir = kucukDugme('🎉 Bitirdim');
    bitir.addEventListener('click', function () { kitapGuncelleIstegi({ no: x.no, durum: 'Bitti' }, bitir, mesajYeri); });
    var birak = kucukDugme('Yarım bıraktım');
    emin(birak, 'Yarım bıraktım', function () { kitapGuncelleIstegi({ no: x.no, durum: 'Bıraktı' }, birak, mesajYeri); });
    var sil = kucukDugme('Sil', 'tehlike');
    emin(sil, 'Sil', function () { kitapSilIstegi(x.no, sil); });
    dugmeler.appendChild(bitir); dugmeler.appendChild(birak); dugmeler.appendChild(sil);
    kart.appendChild(dugmeler);
    kutu.appendChild(kart);
  });

  // Bitirdiklerim
  if (k.biten.length) {
    var b2 = document.createElement('h3');
    b2.textContent = '✅ Bitirdiklerim (' + k.biten.length + ')';
    kutu.appendChild(b2);
  }
  k.biten.forEach(function (x) {
    var kart = document.createElement('section');
    kart.className = 'kart kitap-kart';
    kart.innerHTML = '<div class="odev-ust"><b>' + guvenli(x.kitap) + '</b><span class="yildiz">' + yildizlar(x.puan) + '</span></div>' +
      '<p class="soluk kucuk">' + (x.yazar ? guvenli(x.yazar) + ' · ' : '') + x.toplam + ' sayfa · ' +
      x.baslama + ' – ' + x.bitis + (x.gun ? ' (' + x.gun + ' gün)' : '') + '</p>' +
      (x.yorum ? '<p class="kucuk">“' + guvenli(x.yorum) + '”</p>' : '') + kitapOnayNotu(x).replace('Onaylanınca kaldığın sayfayı yazabilirsin.', 'Onaylanınca puan verebilirsin.');
    var ac = document.createElement('details');
    ac.innerHTML = '<summary class="soluk kucuk">' + (x.puan ? 'Puanı / yorumu değiştir' : 'Puan ver, yorum yaz') + '</summary>' +
      '<div class="yildiz-sec">' + [1, 2, 3, 4, 5].map(function (i) {
        return '<button type="button" data-p="' + i + '"' + (i <= x.puan ? ' class="dolu"' : '') + '>★</button>';
      }).join('') + '</div>' +
      '<form class="satir-form"><input maxlength="300" placeholder="Bu kitap hakkında bir cümle…"><button type="submit" class="kucuk-dugme">Kaydet</button></form>';
    var puan = x.puan;
    var yildizDugmeleri = ac.querySelectorAll('.yildiz-sec button');
    yildizDugmeleri.forEach(function (d) {
      d.addEventListener('click', function () {
        puan = Number(d.dataset.p);
        yildizDugmeleri.forEach(function (y) { y.classList.toggle('dolu', Number(y.dataset.p) <= puan); });
      });
    });
    var yf = ac.querySelector('form');
    yf.querySelector('input').value = x.yorum;
    yf.addEventListener('submit', function (e) {
      e.preventDefault();
      kitapGuncelleIstegi({ no: x.no, puan: puan, yorum: yf.querySelector('input').value.trim() }, yf.querySelector('button'));
    });
    if (x.onay !== 'bekliyor' && x.onay !== 'uygunDegil') kart.appendChild(ac);
    var sil = kucukDugme('Sil', 'tehlike');
    emin(sil, 'Sil', function () { kitapSilIstegi(x.no, sil); });
    kart.appendChild(sil);
    kutu.appendChild(kart);
  });

  // Yarım bıraktıklarım
  if (k.birakilan.length) {
    var b3 = document.createElement('h3');
    b3.textContent = '⏸ Yarım bıraktıklarım (' + k.birakilan.length + ')';
    kutu.appendChild(b3);
  }
  k.birakilan.forEach(function (x) {
    var kart = document.createElement('section');
    kart.className = 'kart kitap-kart';
    kart.innerHTML = '<div class="odev-ust"><b>' + guvenli(x.kitap) + '</b><span class="soluk">%' + x.yuzde + '</span></div>' +
      '<p class="soluk kucuk">' + (x.yazar ? guvenli(x.yazar) + ' · ' : '') + 'Sayfa ' + x.okunan + ' / ' + x.toplam +
      (x.bitis ? ' · ' + x.bitis + ' tarihinde bıraktın' : '') + '</p>';
    var dugmeler = document.createElement('div');
    dugmeler.className = 'dugme-satir';
    var devam = kucukDugme('▶ Yeniden okumaya başla');
    devam.addEventListener('click', function () { kitapGuncelleIstegi({ no: x.no, durum: 'Okuyor' }, devam); });
    var sil = kucukDugme('Sil', 'tehlike');
    emin(sil, 'Sil', function () { kitapSilIstegi(x.no, sil); });
    dugmeler.appendChild(devam); dugmeler.appendChild(sil);
    kart.appendChild(dugmeler);
    kutu.appendChild(kart);
  });
}

function kitapSilIstegi(no, dugme) {
  dugme.disabled = true;
  arkaUc('kitapSil', { no: no }).then(function (c) {
    if (!c.tamam) { dugme.disabled = false; dugme.textContent = c.hata; return; }
    kitaplariYukle();
  }).catch(function () { dugme.disabled = false; });
}

// ── Yayınevi seçimi: yalnız izin verilenler ──
var kitapListesi = null;

// Arama için: büyük/küçük harf ve Türkçe harf farkı gözetilmez.
function aramaSade(m) {
  return String(m || '').toLocaleLowerCase('tr').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ı/g, 'i').trim();
}

function cipDugme(yazi, is) {
  var d = document.createElement('button');
  d.type = 'button';
  d.className = 'cip secilebilir';
  d.textContent = yazi;
  d.addEventListener('click', is);
  return d;
}

function yayineviHazirla() {
  document.getElementById('kt-yayinevi-liste').innerHTML = '';
  arkaUc('kitapListesi').then(function (c) {
    if (!c.tamam) return yaz('kt-mesaj', c.hata);
    kitapListesi = c.liste;
    yayineviOner();
    var kutu = document.getElementById('kt-oneriler');
    kutu.innerHTML = '';
    kitapListesi.tavsiye.forEach(function (t) {
      kutu.appendChild(cipDugme(t[0] + (t[1] ? ' · ' + t[1] : ''), function () {
        document.getElementById('kt-ad').value = t[0];
        document.getElementById('kt-yazar').value = t[1];
        window.scrollTo(0, 0);
      }));
    });
  }).catch(function () { yaz('kt-mesaj', 'Yayınevi listesi yüklenemedi. Geri dönüp yeniden dene.'); });
}

// Yazılan ad listede birebir varsa listedeki yazımını verir.
function seciliYayinevi() {
  var a = aramaSade(document.getElementById('kt-yayinevi').value);
  return ((kitapListesi && kitapListesi.yayinevleri) || []).filter(function (y) { return aramaSade(y) === a; })[0] || '';
}

function yayineviOner() {
  var giris = document.getElementById('kt-yayinevi'), kutu = document.getElementById('kt-yayinevi-liste');
  var a = aramaSade(giris.value);
  kutu.innerHTML = '';
  if (!kitapListesi || !a) return;
  if (seciliYayinevi()) { kutu.innerHTML = '<span class="cip dogru">✓ İzin verilen yayınevi</span>'; return; }
  // Önce adı böyle başlayanlar, sonra içinde geçenler
  var uyan = kitapListesi.yayinevleri.filter(function (y) { return aramaSade(y).indexOf(a) !== -1; })
    .sort(function (x, y) { return (aramaSade(x).indexOf(a) ? 1 : 0) - (aramaSade(y).indexOf(a) ? 1 : 0); });
  uyan.slice(0, 8).forEach(function (y) {
    kutu.appendChild(cipDugme(y, function () { giris.value = y; yaz('kt-mesaj', ''); yayineviOner(); }));
  });
  if (a.length < 2 || uyan.length > 8) return;
  var ad = giris.value.trim();
  var sor = kucukDugme('Listede yok, öğretmenime sor', 'ikincil');
  sor.addEventListener('click', function () {
    sor.disabled = true;
    arkaUc('yayineviIste', { ad: ad }).then(function (c) {
      if (!c.tamam) { sor.disabled = false; return yaz('kt-mesaj', c.hata); }
      if (c.sonuc.durum === 'İZİNLİ') { yaz('kt-mesaj', 'Bu yayınevine izin var. Listeden seçebilirsin.'); return yayineviHazirla(); }
      sor.textContent = 'Öğretmenine soruldu ✓';
      yaz('kt-mesaj', '“' + ad + '” öğretmenine soruldu. İzin verince kitabı ekleyebilirsin.');
    }).catch(function () { sor.disabled = false; yaz('kt-mesaj', 'Bağlantı kurulamadı.'); });
  });
  kutu.appendChild(sor);
}
document.getElementById('kt-yayinevi').addEventListener('input', yayineviOner);

document.getElementById('kitap-ekle-ac').addEventListener('click', function () {
  document.getElementById('kitap-formu').reset();
  var bugun = isoGun(new Date());
  document.getElementById('kt-baslama').value = bugun;
  document.getElementById('kt-baslama').max = bugun;
  yaz('kt-mesaj', '');
  ekranGoster('ekran-kitap');
  yayineviHazirla();
  window.scrollTo(0, 0);
});

document.getElementById('kitap-formu').addEventListener('submit', function (e) {
  e.preventDefault();
  var veri = {
    kitap: document.getElementById('kt-ad').value.trim(),
    yazar: document.getElementById('kt-yazar').value.trim(),
    yayinevi: seciliYayinevi(),
    toplam: Number(document.getElementById('kt-toplam').value),
    baslama: document.getElementById('kt-baslama').value,
    okunan: Number(document.getElementById('kt-okunan').value) || 0
  };
  if (veri.kitap.length < 2) return yaz('kt-mesaj', 'Kitabın adını yaz.');
  if (veri.yazar.length < 2) return yaz('kt-mesaj', 'Kitabın yazarını yaz.');
  if (!veri.yayinevi) return yaz('kt-mesaj', 'Yayınevini yazıp çıkan listeden seç.');
  if (!(veri.toplam >= 1 && veri.toplam <= 5000 && Math.round(veri.toplam) === veri.toplam)) return yaz('kt-mesaj', 'Kitabın toplam sayfa sayısını yaz.');
  if (!veri.baslama) return yaz('kt-mesaj', 'Başlama tarihini seç.');
  if (veri.okunan < 0 || veri.okunan > veri.toplam) return yaz('kt-mesaj', 'Bulunduğun sayfa 0 ile ' + veri.toplam + ' arasında olmalı.');
  var dugme = document.getElementById('kt-kaydet');
  dugme.disabled = true;
  yaz('kt-mesaj', 'Kaydediliyor…');
  arkaUc('kitapEkle', veri).then(function (c) {
    if (!c.tamam) return yaz('kt-mesaj', c.hata);
    ekranaGit('ekran-kitaplar');
  }).catch(function () { yaz('kt-mesaj', 'Bağlantı kurulamadı.'); })
    .then(function () { dugme.disabled = false; });
});

// Öğretmen ekranları için kitap özeti kartı (öğrenci detayı).
function kitapKartiHtml(k) {
  var h = '<span class="soluk">📚 Kitap okuma</span><div class="cipler">' +
    '<span class="cip dogru">Bitirdiği <b>' + k.ozet.biten + '</b></span>' +
    '<span class="cip">Okunan sayfa <b>' + k.ozet.sayfa + '</b></span>' +
    '<span class="cip">Son 7 gün <b>' + k.ozet.buHafta + ' sayfa</b></span></div>';
  h += k.okuyor.map(function (x) {
    return '<div class="kitap-satir"><div class="odev-ust"><span>📖 ' + guvenli(x.kitap) + ' <small class="soluk">' + x.okunan + '/' + x.toplam +
      ' · başladı ' + x.baslama + '</small></span><b class="neon">%' + x.yuzde + '</b></div>' +
      '<div class="cubuk-yatay"><i style="width:' + x.yuzde + '%"></i></div></div>';
  }).join('');
  h += k.biten.slice(0, 10).map(function (x) {
    return '<div class="odev-ust"><span>✅ ' + guvenli(x.kitap) + ' <small class="soluk">' + x.toplam + ' s. · ' + x.bitis +
      (x.gun ? ' · ' + x.gun + ' gün' : '') + '</small>' + (x.yorum ? '<br><small>“' + guvenli(x.yorum) + '”</small>' : '') +
      '</span><span class="yildiz">' + (x.puan ? yildizlar(x.puan) : '') + '</span></div>';
  }).join('');
  h += k.birakilan.slice(0, 5).map(function (x) {
    return '<div class="odev-ust"><span class="soluk">⏸ ' + guvenli(x.kitap) + ' <small>' + x.okunan + '/' + x.toplam + '</small></span><span class="soluk kucuk">bıraktı</span></div>';
  }).join('');
  return h;
}

// ── Öğretmen › Kitap ve yayınevi listesi ──
var KITAP_KAYNAKLARI = [
  ['MEB Okul Kütüphaneleri Yönetmeliği (23.11.2024): kitap seçme ölçütleri', 'https://resmigazete.gov.tr/eskiler/2024/11/20241123-1.htm'],
  ['MEB 100 Temel Eser uygulamasını kaldırdı (2018)', 'https://bianet.org/haber/milli-egitim-bakanligi-100-temel-eser-uygulamasini-sona-erdirdi-203702'],
  ['MEB: kapatılan yayınevlerinin okullardan ayıklanması (2016)', 'https://www.gazeteduvar.com.tr/gundem/2016/08/14/meb-29-yayinevine-ait-tum-kitaplari-yasakladi'],
  ['Türkiye Yayıncılar Birliği üye listesi', 'https://turkyaybir.org.tr/uyelerimiz/'],
  ['Yayınlama Özgürlüğü Raporları (yıl yıl kitap yasakları, kurul kararları, tepkiler)', 'https://turkyaybir.org.tr/documents/yayinlama-ozgurlugu-raporlari/']
];

function kitapListesiEkrani() {
  yaz('kl-mesaj', '');
  arkaUc('kitapListesi').then(function (c) {
    if (!c.tamam) return yaz('kl-mesaj', c.hata);
    kitapListesiCiz(c.liste);
  }).catch(function () { yaz('kl-mesaj', 'Bağlantı kurulamadı.'); });
}

function yayineviKararIstegi(ad, izin, dugme) {
  if (dugme) dugme.disabled = true;
  arkaUc('yayineviKarar', { ad: ad, izin: izin }).then(function (c) {
    if (dugme) dugme.disabled = false;
    if (!c.tamam) return yaz('kl-mesaj', c.hata);
    document.getElementById('kl-ad').value = '';
    yaz('kl-mesaj', '“' + ad + '” ' + (izin ? 'izin verilenlere eklendi.' : 'kapatıldı; öğrenciler seçemez.'));
    kitapListesiCiz(c.liste);
  }).catch(function () { if (dugme) dugme.disabled = false; yaz('kl-mesaj', 'Bağlantı kurulamadı.'); });
}

function kitapKararIstegi(kitap, yazar, uygun, dugme) {
  if (dugme) dugme.disabled = true;
  arkaUc('kitapKarar', { kitap: kitap, yazar: yazar, uygun: uygun }).then(function (c) {
    if (dugme) dugme.disabled = false;
    if (!c.tamam) return yaz('kl-kitap-mesaj', c.hata);
    document.getElementById('kl-kitap').value = '';
    document.getElementById('kl-yazar').value = '';
    yaz('kl-kitap-mesaj', '“' + kitap + '” ' + (uygun ? 'uygun bulundu.' : 'kapatıldı; öğrenciler ekleyemez.'));
    kitapListesiCiz(c.liste);
  }).catch(function () { if (dugme) dugme.disabled = false; yaz('kl-kitap-mesaj', 'Bağlantı kurulamadı.'); });
}

function listeBolumu(baslik, aciklama, satirlar) {
  return '<details class="kart liste-kart"><summary>' + baslik + ' <span class="soluk">(' + satirlar.length + ')</span></summary>' +
    '<p class="soluk kucuk">' + aciklama + '</p><ul>' + satirlar.map(function (s) { return '<li>' + s + '</li>'; }).join('') + '</ul></details>';
}

function kaynakBagi(adres) {
  return /^https:\/\//.test(adres || '') ? ' <a href="' + guvenli(adres) + '" target="_blank" rel="noopener">kaynak</a>' : '';
}

function kitapListesiCiz(l) {
  if (panelVerisi) {   // karar verilince rozet ve bant da hemen düşsün
    panelVerisi.kitapIstegi = (l.bekleyenKitap || []).length;
    panelVerisi.yayineviIstegi = (l.bekleyen || []).length;
    kitapOnaylariniCiz();
  }
  var bek = document.getElementById('kl-bekleyen');
  bek.innerHTML = '';
  (l.bekleyenKitap || []).forEach(function (b) {
    var kart = document.createElement('section');
    kart.className = 'kart';
    var kim = b.isteyen.slice(0, 3).join(', ') + (b.isteyen.length > 3 ? ' ve ' + (b.isteyen.length - 3) + ' kişi daha' : '');
    kart.innerHTML = '<b>📖 ' + guvenli(b.kitap) + '</b><p class="soluk kucuk">' + guvenli([b.yazar || 'yazarı yazılmamış', b.yayinevi].filter(Boolean).join(' · ')) +
      '<br>Ekleyen: ' + guvenli(kim) + '</p>' + (b.not ? '<p class="eksik kucuk">⚠ ' + guvenli(b.not) + '</p>' : '');
    var satir = document.createElement('div');
    satir.className = 'dugme-satir';
    var evet = kucukDugme('Uygun'), hayir = kucukDugme('Uygun değil', 'tehlike');
    evet.addEventListener('click', function () { kitapKararIstegi(b.kitap, b.yazar, true, evet); });
    hayir.addEventListener('click', function () { kitapKararIstegi(b.kitap, b.yazar, false, hayir); });
    satir.appendChild(evet);
    satir.appendChild(hayir);
    var ara = document.createElement('a');
    ara.className = 'kucuk';
    ara.href = 'https://www.google.com/search?q=' + encodeURIComponent(b.kitap + ' ' + b.yazar + ' kitap konusu yaş');
    ara.target = '_blank';
    ara.rel = 'noopener';
    ara.textContent = 'İnternette bak';
    satir.appendChild(ara);
    kart.appendChild(satir);
    bek.appendChild(kart);
  });
  (l.bekleyen || []).forEach(function (b) {
    var kart = document.createElement('section');
    kart.className = 'kart';
    kart.innerHTML = '<b>' + guvenli(b.ad) + '</b><p class="soluk kucuk">' + guvenli(b.isteyen) + ' bu yayınevinden kitap eklemek istiyor.</p>' +
      (b.neden ? '<p class="eksik kucuk">⚠ Listeden çıkarılmıştı: ' + guvenli(b.neden) + '</p>' : '');
    var satir = document.createElement('div');
    satir.className = 'dugme-satir';
    var ver = kucukDugme('İzin ver'), verme = kucukDugme('İzin verme', 'ikincil');
    ver.addEventListener('click', function () { yayineviKararIstegi(b.ad, true, ver); });
    verme.addEventListener('click', function () { yayineviKararIstegi(b.ad, false, verme); });
    satir.appendChild(ver);
    satir.appendChild(verme);
    kart.appendChild(satir);
    bek.appendChild(kart);
  });

  var kitapSatiri = function (m) {
    return '<b>' + guvenli(m.ad) + '</b>' + (m.yazar ? ' · ' + guvenli(m.yazar) : '') + (m.yayinevi ? ' · ' + guvenli(m.yayinevi) : '') +
      '<br><small class="soluk">' + guvenli(m.tarih) + '</small>' + kaynakBagi(m.kaynak);
  };
  var html = listeBolumu('✅ İzin verilen yayınevleri', 'Kamu kurumlarının yayınları, aşağıda çıkarılanlar dışındaki Türkiye Yayıncılar Birliği üyeleri ve sizin izin verdikleriniz. Üyelik bakanlık onayı anlamına gelmez.', l.yayinevleri.map(guvenli));
  if (l.kapatilan && l.kapatilan.length) html += listeBolumu('🚫 Sizin kapattıklarınız', 'Öğrenciler seçemez. Yeniden açmak için adını yukarıya yazıp “İzin ver”e basın.', l.kapatilan.map(guvenli));
  var cikan = function (tur) {
    return (l.cikarilan || []).filter(function (x) { return x.tur === tur; }).map(function (x) {
      return '<b>' + guvenli(x.ad) + '</b><br><small class="soluk">' + guvenli(x.neden) + '</small>' + kaynakBagi(x.kaynak) +
        ' <button type="button" class="kucuk-dugme ikincil" data-izin="' + guvenli(x.ad) + '">İzin ver</button>';
    });
  };
  if (l.cikarilan) {
    html += listeBolumu('🚫 Çıkarılanlar: karar ya da toplu tepki', 'Mahkeme, kurul ya da bakanlık işlemine veya basına yansıyan toplu tepkiye konu olanlar. Bilgi amaçlıdır, yayınevinin suçlu olduğu anlamına gelmez; çoğunda tek bir kitap söz konusudur.', cikan('olay'));
    html += listeBolumu('🚫 Çıkarılanlar: yayın çizgisi', 'Haklarında resmî karar yok. Yayınlarının ağırlığı okul kitaplığı ölçütüne uymadığı için çıkarıldı; bu bir değerlendirmedir, katılmadığınıza izin verebilirsiniz.', cikan('icerik'));
  }
  if (l.kitapKararlari && l.kitapKararlari.length) {
    html += listeBolumu('📝 Kitap kararlarınız', 'Kararı değiştirmek için kitabı yukarıdaki kutuya aynı ad ve yazarla yazın.', l.kitapKararlari.map(function (k) {
      return (k.uygun ? '✓ ' : '✗ ') + guvenli(k.kitap) + (k.yazar ? ' <small class="soluk">' + guvenli(k.yazar) + '</small>' : '');
    }));
  }
  html += listeBolumu('⭐ MEB 100 Temel Eser', 'Bu kitaplar onayınızı beklemeden eklenir; konusu ölçüte değen 23 eser listeden ayrıldı, eklenirse size sorulur. MEB 2004’te liselere önerdi, 2018’de listeyi yürürlükten kaldırdı. Yasak değil; bugün yalnız eski bir öneri. “Anayurt Oteli” (Yusuf Atılgan) 2008’de listeden çıkarıldı.',
    l.tavsiye.map(function (t) { return guvenli(t[0]) + (t[1] ? ' <small class="soluk">' + guvenli(t[1]) + '</small>' : ''); }));
  html += listeBolumu('🔞 18 yaş altına uygun bulunmayan kitaplar', 'Muzır Neşriyat Kurulu kararları. Yetişkine satışı serbest, okula giremez; öğrenci ekleyemez. Basına yansıyanlardan derlendi, tam liste değildir.', l.muzir.map(kitapSatiri));
  html += listeBolumu('⛔ Kapatılan yayınevleri', '2016’da KHK ile kapatıldı; MEB yayınlarının okullardan ayıklanmasını istedi. “Kaynak Yayınları” adıyla bugün çalışan başka bir yayınevi de var; ona izin vermek isterseniz adını “Kaynak Yayınları Analiz” gibi ayırt edici yazın.', l.kapaliYayinevleri.map(guvenli));
  html += listeBolumu('⛔ Kapatılan dergiler', '2016’da aynı kararla kapatılan dergiler. Öğrenci dergi ekleyemediği için yalnız bilgi amaçlıdır.', l.kapaliDergiler.map(guvenli));
  html += listeBolumu('⚖️ Kararı mahkemece iptal edilenler', 'Önce uygunsuz bulundu, sonra mahkeme kararı kaldırdı. Serbesttir, engellenmez.', l.iptal.map(kitapSatiri));
  html += listeBolumu('🔗 Kaynaklar', 'Tarama tarihi: 12.12.2026.', KITAP_KAYNAKLARI.map(function (k) { return guvenli(k[0]) + kaynakBagi(k[1]); }));
  // Açık bölümler, izin verince yeniden çizilirken kapanmasın
  var kutu = document.getElementById('kl-listeler'), acik = [];
  kutu.querySelectorAll('details').forEach(function (d) { if (d.open) acik.push(d.querySelector('summary').firstChild.textContent); });
  kutu.innerHTML = html;
  kutu.querySelectorAll('[data-izin]').forEach(function (d) {
    emin(d, 'İzin ver', function () { yayineviKararIstegi(d.dataset.izin, true, d); });
  });
  kutu.querySelectorAll('details').forEach(function (d) { d.open = acik.indexOf(d.querySelector('summary').firstChild.textContent) !== -1; });
}

document.getElementById('kl-formu').addEventListener('submit', function (e) {
  e.preventDefault();
  var ad = document.getElementById('kl-ad').value.trim();
  if (ad.length < 2) return yaz('kl-mesaj', 'Yayınevinin adını yazın.');
  yayineviKararIstegi(ad, true, e.target.querySelector('[type=submit]'));
});
function kitapFormuKarari(uygun, dugme) {
  var kitap = document.getElementById('kl-kitap').value.trim(), yazar = document.getElementById('kl-yazar').value.trim();
  if (kitap.length < 2 || yazar.length < 2) return yaz('kl-kitap-mesaj', 'Kitabın adını ve yazarını yazın.');
  kitapKararIstegi(kitap, yazar, uygun, dugme);
}
document.getElementById('kl-kitap-formu').addEventListener('submit', function (e) {
  e.preventDefault();
  kitapFormuKarari(true, e.target.querySelector('[type=submit]'));
});
document.getElementById('kl-kitap-kapat').addEventListener('click', function () { kitapFormuKarari(false, this); });
document.getElementById('kl-kapat').addEventListener('click', function () {
  var ad = document.getElementById('kl-ad').value.trim();
  if (ad.length < 2) return yaz('kl-mesaj', 'Yayınevinin adını yazın.');
  yayineviKararIstegi(ad, false, this);
});


// ─────────── RAPORLAR (öğretmen) ───────────

var raporSecenek = null, sonRapor = null, sonRaporIstegi = null;

function raporSecenekleriYukle() {
  if (raporSecenek) return raporSeciminiCiz();
  arkaUc('raporSecenekleri').then(function (c) {
    if (!c.tamam) return yaz('r-mesaj', c.hata);
    raporSecenek = c.secenekler;
    raporSeciminiCiz();
  }).catch(function () { yaz('r-mesaj', 'Bağlantı kurulamadı.'); });
}

function raporSeciminiCiz() {
  var kapsam = document.getElementById('r-kapsam').value;
  var kutu = document.getElementById('r-sec-kutu');
  var sec = document.getElementById('r-sec');
  kutu.classList.toggle('gizli', kapsam === 'tumu');
  if (!raporSecenek || kapsam === 'tumu') return;
  if (kapsam === 'sinif') {
    yaz('r-sec-ad', 'Sınıf');
    sec.innerHTML = raporSecenek.siniflar.map(function (s) { return '<option>' + guvenli(s) + '</option>'; }).join('') ||
      '<option value="">Sınıfı yazılı öğrenci yok</option>';
  } else {
    yaz('r-sec-ad', 'Öğrenci');
    sec.innerHTML = raporSecenek.ogrenciler.map(function (s) {
      return '<option value="' + guvenli(s.gmail) + '">' + guvenli(s.ad) + (s.sinif ? ' · ' + guvenli(s.sinif) : '') + '</option>';
    }).join('');
  }
}
document.getElementById('r-kapsam').addEventListener('change', raporSeciminiCiz);

function raporIstegi() {
  var kapsam = document.getElementById('r-kapsam').value;
  var v = { kapsam: kapsam, gun: Number(document.getElementById('r-gun').value) };
  if (kapsam === 'sinif') v.sinif = document.getElementById('r-sec').value;
  if (kapsam === 'ogrenci') v.gmail = document.getElementById('r-sec').value;
  return v;
}

document.getElementById('rapor-formu').addEventListener('submit', function (e) {
  e.preventDefault();
  var istek = raporIstegi();
  if (istek.kapsam !== 'tumu' && !(istek.sinif || istek.gmail)) return yaz('r-mesaj', 'Seçim yapın.');
  var dugme = document.getElementById('r-olustur');
  dugme.disabled = true;
  yaz('r-mesaj', 'Rapor hazırlanıyor…');
  arkaUc('rapor', istek).then(function (c) {
    if (!c.tamam) return yaz('r-mesaj', c.hata);
    yaz('r-mesaj', '');
    sonRapor = c.rapor;
    sonRaporIstegi = istek;
    raporuCiz(c.rapor);
    document.getElementById('r-dugmeler').classList.remove('gizli');
  }).catch(function () { yaz('r-mesaj', 'Bağlantı kurulamadı.'); })
    .then(function () { dugme.disabled = false; });
});

function yuzdeYazi(y) { return y === null || y === undefined ? '–' : '%' + y; }
function puanYazi(p) { return p === null || p === undefined ? '–' : String(p).replace('.', ','); }

function raporuCiz(r) {
  var kutu = document.getElementById('r-icerik');
  var g = r.genel, tekKisi = r.kapsam === 'ogrenci';
  var html = '<section class="kart rapor-baslik"><h2>' + guvenli(r.baslik) + '</h2>' +
    '<p class="soluk">' + guvenli(r.aralik) + ' · Oluşturma: ' + guvenli(r.olusturma) + '</p>' +
    '<div class="cipler">' +
    (tekKisi ? '' : '<span class="cip">Kayıt giren <b>' + g.calisan + ' / ' + g.ogrenci + '</b></span>') +
    '<span class="cip">Soru <b>' + g.soru + '</b></span><span class="cip dogru">Başarı <b>' + yuzdeYazi(g.yuzde) + '</b></span>' +
    '<span class="cip">Deneme <b>' + g.deneme + '</b></span>' +
    (g.okunanSayfa !== undefined ? '<span class="cip">📚 Okunan sayfa <b>' + g.okunanSayfa + '</b></span><span class="cip dogru">Biten kitap <b>' + g.bitenKitap + '</b></span>' : '') +
    (g.odevGeciken ? '<span class="cip yanlis">Geciken ödev <b>' + g.odevGeciken + '</b></span>' : '') + '</div></section>';

  // Günlük grafik
  var enCok = Math.max.apply(null, r.gunluk.map(function (x) { return x.soru; }).concat([1]));
  html += '<section class="kart"><span class="soluk">Günlük çözülen soru</span><div class="grafik ince">' +
    r.gunluk.map(function (x) {
      return '<div class="cubuk-sutun" title="' + x.gun + ': ' + x.soru + ' soru"><small>' + (r.gunluk.length <= 14 && x.soru ? x.soru : '') + '</small>' +
        '<div class="cubuk" style="--boy:' + Math.round(x.soru / enCok * 100) + '"><div class="cubuk-dogru" style="height:' + (x.yuzde || 0) + '%"></div></div>' +
        '<small class="soluk">' + (r.gunluk.length <= 14 ? x.gun.slice(8) : '') + '</small></div>';
    }).join('') + '</div></section>';

  // Öğrenci tablosu
  var s0 = r.ogrenciler[0];
  if (tekKisi) {
    html += '<section class="kart"><span class="soluk">Özet</span><div class="cipler">' +
      '<span class="cip">Çalıştığı gün <b>' + s0.aktifGun + '</b></span><span class="cip">Günlük ort. <b>' + s0.gunlukOrt + ' soru</b></span>' +
      '<span class="cip">🔥 Seri <b>' + s0.seri + '</b></span><span class="cip">En uzun seri <b>' + s0.enUzunSeri + '</b></span>' +
      (s0.hedef ? '<span class="cip">🎯 Hedefi tuttuğu gün <b>' + s0.hedefGun + '</b> (' + s0.hedef + ' soru)</span>' : '') +
      '<span class="cip">Ödev <b>' + (s0.odev.teslim + s0.odev.gec) + ' / ' + s0.odev.verilen + '</b></span>' +
      (s0.odev.gec ? '<span class="cip">Geç <b>' + s0.odev.gec + '</b></span>' : '') +
      (s0.odev.gecti ? '<span class="cip yanlis">Teslim etmedi <b>' + s0.odev.gecti + '</b></span>' : '') +
      (s0.kitap ? '<span class="cip">📚 Okuduğu sayfa <b>' + s0.kitap.sayfa + '</b></span><span class="cip">Biten kitap <b>' + s0.kitap.biten + '</b></span>' : '') +
      '</div></section>';
  } else {
    html += '<h3>Öğrenciler</h3><div class="tablo-kap"><table class="tablo"><thead><tr><th>Öğrenci</th><th>Soru</th><th>%</th><th>Gün</th><th>Seri</th><th>Ödev</th><th>Son TYT</th><th>Kitap</th></tr></thead><tbody>' +
      r.ogrenciler.map(function (s) {
        var od = s.odev.verilen ? (s.odev.teslim + s.odev.gec) + '/' + s.odev.verilen + (s.odev.gecti ? ' <span class="eksik">(' + s.odev.gecti + '!)</span>' : '') : '–';
        return '<tr' + (s.kayit === 0 ? ' class="uyari-satir"' : '') + '><td>' + guvenli(s.ad) + '<small class="soluk"> ' + guvenli(s.sinif || '') + '</small></td>' +
          '<td>' + s.soru + '</td><td>' + yuzdeYazi(s.yuzde) + '</td><td>' + s.aktifGun + '</td><td>' + (s.seri ? '🔥' + s.seri : '–') + '</td>' +
          '<td>' + od + '</td><td>' + (s.sonNet['TYT'] !== undefined ? s.sonNet['TYT'] : '–') + '</td>' +
          '<td>' + (s.kitap && (s.kitap.sayfa || s.kitap.okuyor || s.kitap.biten) ? s.kitap.sayfa + ' s.' + (s.kitap.biten ? ' · ✅' + s.kitap.biten : '') +
            (s.kitap.okuyor ? ' · 📖' + s.kitap.okuyor : '') : '–') + '</td></tr>';
      }).join('') + '</tbody></table></div>';
  }

  // Dersler
  if (r.dersler.length) {
    html += '<section class="kart"><span class="soluk">Derslere göre başarı</span>' + r.dersler.map(function (x) {
      return '<div class="cubuk-satir"><span>' + guvenli(x.ders) + ' <small class="soluk">' + x.soru + ' soru</small></span>' +
        '<div class="cubuk-yatay"><i style="width:' + (x.yuzde || 0) + '%"></i></div><b>' + yuzdeYazi(x.yuzde) + '</b></div>';
    }).join('') + '</section>';
  }

  // Zayıf konular
  var zayif = r.konular.filter(function (x) { return x.soru >= 5; }).slice(0, 8);
  if (zayif.length) {
    html += '<section class="kart"><span class="soluk">En zayıf konular <small>(en az 5 soru)</small></span>' + zayif.map(function (x) {
      return '<div class="odev-ust"><span>' + guvenli(x.ders) + ' – ' + guvenli(x.konu) + ' <small class="soluk">' + x.soru + ' soru</small></span>' +
        '<b class="' + (x.yuzde < 50 ? 'eksik' : 'neon') + '">' + yuzdeYazi(x.yuzde) + '</b></div>';
    }).join('') + '</section>';
  }

  // Kaynak geri bildirimleri
  var oylu = r.kaynaklar.filter(function (x) { return x.oy > 0; });
  if (oylu.length) {
    html += '<section class="kart"><span class="soluk">Öğrenciler kaynakları nasıl buldu? (1–5 ortalama)</span>' +
      '<div class="tablo-kap"><table class="tablo"><thead><tr><th>Kaynak</th><th>Zorluk</th><th>Anlaşılır</th><th>Eğlenceli</th><th>Oy</th><th>%</th></tr></thead><tbody>' +
      oylu.map(function (x) {
        return '<tr><td>' + guvenli(x.kaynak) + '</td><td>' + puanYazi(x.zorluk) + '</td><td>' + puanYazi(x.anlasilir) + '</td><td>' +
          puanYazi(x.eglence) + '</td><td>' + x.oy + '</td><td>' + yuzdeYazi(x.yuzde) + '</td></tr>';
      }).join('') + '</tbody></table></div><p class="soluk kucuk">Zorluk: 1 kolay – 5 zor · Anlaşılır: 1 karmaşık – 5 anlaşılır · Eğlenceli: 1 sıkıcı – 5 eğlenceli</p></section>';
  }

  // Denemeler
  r.denemeTurleri.forEach(function (x) {
    html += '<section class="kart"><div class="odev-ust"><b>' + guvenli(x.tur) + ' denemeleri</b><span class="soluk kucuk">' + x.sayi + ' deneme</span></div>' +
      '<div class="cipler"><span class="cip">Ortalama <b>' + x.ortalama + '</b></span><span class="cip dogru">En yüksek <b>' + x.enYuksek + '</b></span>' +
      '<span class="cip">İlk → son <b>' + x.ilk + ' → ' + x.son + '</b></span>' +
      '</div>' +
      '<div class="cipler">' + x.dersler.map(function (d) { return '<span class="cip">' + guvenli(d.ad) + ' <b>' + d.net + '</b>/' + d.soru + '</span>'; }).join('') + '</div></section>';
  });
  if (tekKisi && r.denemeler.length) {
    html += '<section class="kart"><span class="soluk">Deneme listesi</span>' + r.denemeler.map(function (x) {
      return '<div class="odev-ust"><span>' + x.tarih + ' · ' + guvenli(x.tur) + ' · ' + guvenli(x.adi) + '</span><b class="neon">' + x.net + '</b></div>';
    }).join('') + '</section>';
  }
  if (r.kitaplar && r.kitaplar.length) {
    html += '<section class="kart"><span class="soluk">📚 Kitap okuma</span>' + r.kitaplar.map(function (x) {
      var durum = x.durum === 'Bitti' ? '✅ ' + x.bitis : x.durum === 'Bıraktı' ? '⏸ bıraktı' : '📖 %' + x.yuzde;
      return '<div class="kitap-satir"><div class="odev-ust"><span>' + (tekKisi ? '' : guvenli(x.ad) + ' · ') + '<b>' + guvenli(x.kitap) + '</b>' +
        ' <small class="soluk">' + x.okunan + '/' + x.toplam + ' s.' + (x.aralikSayfa ? ' · bu dönem ' + x.aralikSayfa + ' s.' : '') +
        (x.puan ? ' · ' + yildizlar(x.puan) : '') + '</small></span><span class="kucuk">' + durum + '</span></div>' +
        (x.durum === 'Okuyor' ? '<div class="cubuk-yatay"><i style="width:' + x.yuzde + '%"></i></div>' : '') + '</div>';
    }).join('') + '</section>';
  }
  if (!g.kayit && !g.deneme && !(r.kitaplar && r.kitaplar.length)) html += '<p class="soluk">Bu dönemde kayıt yok.</p>';
  kutu.innerHTML = html;
}

document.getElementById('r-yazdir').addEventListener('click', function () { window.print(); });

document.getElementById('r-excel').addEventListener('click', function () {
  if (!sonRaporIstegi) return;
  var dugme = this;
  dugme.disabled = true;
  dugme.textContent = 'Hazırlanıyor…';
  arkaUc('raporExcel', sonRaporIstegi).then(function (c) {
    if (!c.tamam) return yaz('r-mesaj', c.hata);
    var ham = atob(c.dosya.base64), baytlar = new Uint8Array(ham.length);
    for (var i = 0; i < ham.length; i++) baytlar[i] = ham.charCodeAt(i);
    var bag = document.createElement('a');
    bag.href = URL.createObjectURL(new Blob([baytlar], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }));
    bag.download = c.dosya.ad;
    document.body.appendChild(bag);
    bag.click();
    setTimeout(function () { URL.revokeObjectURL(bag.href); bag.remove(); }, 1000);
  }).catch(function () { yaz('r-mesaj', 'Bağlantı kurulamadı.'); })
    .then(function () { dugme.disabled = false; dugme.textContent = '⬇️ Excel'; });
});

// "Yeni eklenen özellikler": liste yenilikler.js'te. Eklendikten 7 gün sonra düşer,
// role uyanların en yeni 5 tanesi görünür; hiç yoksa bölüm gizlenir.
var YENILIK_GUN = 7, YENILIK_EN_FAZLA = 5;
function gunAnahtari(t) { return t.getFullYear() * 10000 + (t.getMonth() + 1) * 100 + t.getDate(); }
function yenilikSec(liste, rol, bugun) {
  var b = bugun || new Date();
  var sinir = gunAnahtari(new Date(b.getFullYear(), b.getMonth(), b.getDate() - YENILIK_GUN + 1));
  var bugunA = gunAnahtari(b);
  return (liste || []).filter(function (y) {
    var p = String(y.tarih || '').split('-');
    if (p.length !== 3) return false;
    var a = (+p[0]) * 10000 + (+p[1]) * 100 + (+p[2]);
    return a >= sinir && a <= bugunA && (y.kim === 'herkes' || y.kim === rol);
  }).map(function (y, i) { return { y: y, i: i }; }).sort(function (x, z) {
    return x.y.tarih < z.y.tarih ? 1 : x.y.tarih > z.y.tarih ? -1 : x.i - z.i;
  }).slice(0, YENILIK_EN_FAZLA).map(function (x) { return x.y; });
}
function yenilikleriGoster(kutuId, rol) {
  var kutu = document.getElementById(kutuId);
  if (!kutu) return;
  var secilen = yenilikSec(typeof YENILIKLER === 'undefined' ? [] : YENILIKLER, rol);
  kutu.classList.toggle('gizli', !secilen.length);
  kutu.querySelector('.yenilik-liste').innerHTML = secilen.map(function (y) {
    var p = y.tarih.split('-');
    return '<div class="yenilik"><span class="yenilik-tarih">' + guvenli(p[2] + '.' + p[1]) + '</span>' +
      '<div><b>' + guvenli(y.baslik) + '</b><small class="soluk">' + guvenli(y.metin) + '</small></div></div>';
  }).join('');
}


// ─────────── AYARLAR: ÖĞRETMEN HESAPLARI (yönetici) ───────────

function ogretmenHesaplariYukle() {
  var kutu = document.getElementById('oh-liste');
  arkaUc('ogretmenHesaplari').then(function (c) {
    if (!c.tamam) { kutu.innerHTML = '<p class="mesaj">' + guvenli(c.hata) + '</p>'; return; }
    kutu.innerHTML = c.liste.length ? '' : '<p class="soluk kucuk">Henüz öğretmen hesabı yok.</p>';
    c.liste.forEach(function (o) {
      var satir = document.createElement('div');
      satir.className = 'kart';
      satir.innerHTML = '<p><b>' + guvenli(o.ad) + '</b> <span class="soluk kucuk">' + guvenli(o.kadi) + '</span>' + (o.aktif ? '' : ' <span class="eksik kucuk">kapalı</span>') + '</p>' +
        '<p class="soluk kucuk">' + (o.sinif ? 'Sınıf öğretmeni: ' + guvenli(o.sinif) + ' · ' : '') + (o.dersler.length ? 'Branş: ' + guvenli(o.dersler.join(', ')) : 'Branş yok') +
        ' · ' + (o.onay ? 'Taahhüt verdi' : 'Henüz girmedi') + (o.gmailBagli ? ' · Gmail bağlı' : '') + '</p>';
      var dugmeler = document.createElement('div');
      dugmeler.className = 'dugme-satir';
      var sinifD = kucukDugme('Sınıf', 'ikincil'), sifreD = kucukDugme('Yeni şifre', 'ikincil'),
          acD = kucukDugme(o.aktif ? 'Kapat' : 'Aç', 'ikincil'), silD = kucukDugme('Sil', 'tehlike');
      sinifD.addEventListener('click', function () {
        var yeni = prompt(o.ad + ' hangi sınıfın öğretmeni? (ör. 9/A, değilse boş bırakın)', o.sinif || '');
        if (yeni === null) return;
        ohIslem('ogretmenHesabiGuncelle', { kadi: o.kadi, sinif: yeni.trim() });
      });
      sifreD.addEventListener('click', function () {
        arkaUc('ogretmenHesabiSifre', { kadi: o.kadi }).then(function (c) {
          if (!c.tamam) { yaz('oh-mesaj', c.hata); return; }
          sifreleriGoster([c.sonuc]);
          ogretmenHesaplariYukle();
        }).catch(function () { yaz('oh-mesaj', 'Bağlantı kurulamadı.'); });
      });
      acD.addEventListener('click', function () { ohIslem('ogretmenHesabiGuncelle', { kadi: o.kadi, aktif: !o.aktif }); });
      emin(silD, 'Sil', function () { ohIslem('ogretmenHesabiSil', { kadi: o.kadi, onay: 'SİL' }); });
      [sinifD, sifreD, acD, silD].forEach(function (d) { dugmeler.appendChild(d); });
      satir.appendChild(dugmeler);
      kutu.appendChild(satir);
    });
  }).catch(function () { kutu.innerHTML = '<p class="mesaj">Öğretmen hesapları yüklenemedi.</p>'; });
}

function ohIslem(islem, veri) {
  yaz('oh-mesaj', 'Kaydediliyor…');
  arkaUc(islem, veri).then(function (c) {
    yaz('oh-mesaj', c.tamam ? '✓ Kaydedildi.' : c.hata);
    if (c.tamam) ogretmenHesaplariYukle();
  }).catch(function () { yaz('oh-mesaj', 'Bağlantı kurulamadı.'); });
}

function sifreleriGoster(liste) {
  document.getElementById('oh-sifreler').classList.toggle('gizli', !liste.length);
  yaz('oh-sifre-metni', liste.map(function (x) { return x.ad + '\tKullanıcı adı: ' + x.kadi + '\tŞifre: ' + x.sifre; }).join('\n'));
}

document.getElementById('oh-formu').addEventListener('submit', function (e) {
  e.preventDefault();
  var satirlar = document.getElementById('oh-satirlar').value.split('\n').map(function (l) {
    var p = l.split(/[;\t]/);
    return { ad: (p[0] || '').trim(), brans: (p[1] || '').trim(), sinif: (p[2] || '').trim() };
  }).filter(function (x) { return x.ad; });
  if (!satirlar.length) { yaz('oh-mesaj', 'En az bir satır yazın.'); return; }
  var dugme = document.getElementById('oh-ekle');
  dugme.disabled = true;
  yaz('oh-mesaj', 'Oluşturuluyor…');
  arkaUc('ogretmenHesabiEkle', { satirlar: satirlar }).then(function (c) {
    if (!c.tamam) { yaz('oh-mesaj', c.hata); return; }
    var s = c.sonuc;
    sifreleriGoster(s.eklenen);
    yaz('oh-mesaj', s.eklenen.length + ' hesap oluşturuldu.' + (s.atlanan.length ? ' Atlanan: ' + s.atlanan.map(function (a) { return a.ad + ' (' + a.neden + ')'; }).join('; ') : ''));
    document.getElementById('oh-satirlar').value = '';
    ogretmenHesaplariYukle();
  }).catch(function () {
    yaz('oh-mesaj', 'Bağlantı kurulamadı.');
  }).then(function () { dugme.disabled = false; });
});
