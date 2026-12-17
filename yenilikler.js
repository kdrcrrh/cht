// CERRAH HOCA TAKİPTE – YENİ EKLENEN ÖZELLİKLER
// Ana sayfadaki "Yeni eklenen özellikler" bölümü bu listeden dolar.
//
// Yeni özellik eklemek: listenin EN ÜSTÜNE bir satır ekle.
//   tarih : eklendiği gün, 'YYYY-AA-GG'
//   baslik: kısa ad
//   metin : bir cümlelik açıklama
//   kim   : 'herkes' | 'ogrenci' | 'ogretmen' (kimin ana sayfasında görünsün)
//
// Kurallar kendiliğinden işler: eklendikten 7 gün sonra listeden düşer,
// her ana sayfada en yeni 5 tanesi görünür (6. eklenince en eskisi çıkar).
// Eski satırları silmek gerekmez ama listeyi kısa tutmak için silinebilir.
var YENILIKLER = [
  { tarih: '2026-12-17', kim: 'ogrenci', baslik: 'Bireysel denemelerim',
    metin: 'Deneme eklerken artık evde mi okulda mı diye sorulmuyor; bölümün adı Bireysel denemelerim oldu.' },
  { tarih: '2026-12-15', kim: 'ogretmen', baslik: 'Sınıfın rakamları',
    metin: 'Panoda bir sınıfa tıklayınca o sınıfın altı özet kutusu da görünür.' },
  { tarih: '2026-12-15', kim: 'ogretmen', baslik: 'Öğretmen hesapları',
    metin: 'Ayarlar’dan diğer öğretmenlere yalnız görüntüleme hesabı açabilirsiniz.' },
  { tarih: '2026-12-15', kim: 'herkes', baslik: 'Daha güvenli çıkış',
    metin: 'Çıkış yapınca açık öbür sekmeler de kapanır; adres artık sflife.com.tr/cht.' },
  { tarih: '2026-12-14', kim: 'herkes', baslik: 'Denemede soru sayısı',
    metin: 'Yayınlar farklı olabildiği için deneme eklerken her dersin soru sayısı değiştirilebilir.' },
  { tarih: '2026-12-14', kim: 'ogretmen', baslik: 'Yeni kayıtlar onayınızla açılır',
    metin: 'Kendisi kayıt olan her öğrenci artık Onaylar bölümünde bekler; bilgileri okul listesiyle uyuşanlar ✓ ile görünür.' },
  { tarih: '2026-12-13', kim: 'herkes', baslik: 'Yeni adres, daha hızlı sistem',
    metin: 'CHT artık sflife.com.tr/cht adresinde ve kendi sunucusunda çalışıyor; eski adres de açık.' },
  { tarih: '2026-12-12', kim: 'herkes', baslik: 'Yeni logo ve arka planlar',
    metin: 'CHT’nin logosu yenilendi; her bölümün artık kendi konusunu anlatan bir arka planı var.' },
  { tarih: '2026-12-12', kim: 'herkes', baslik: 'Geçmiş günü girme',
    metin: 'Soru eklerken “Ne zaman çözdün?” bölümünden en çok 3 gün öncesi seçilebilir; sorular o güne yazılır.' },
  { tarih: '2026-12-12', kim: 'herkes', baslik: 'Açık uçlu sorular',
    metin: 'Şıkkı olmayan testlerde “Açık uçlu” seçilip doğrular D, yanlışlar Y, boşlar 0 ile yazılır; cevap anahtarı gerekmez.' },
  { tarih: '2026-12-12', kim: 'ogretmen', baslik: 'Daha kolay Genel bakış',
    metin: 'Telefonda bütün bölümler tek bakışta görünür, uyarılar öne alındı; onay bekleyen kitaplar artık ana sayfada ve menüde de yazar.' },
  { tarih: '2026-12-12', kim: 'ogretmen', baslik: 'Sınıf sınıf açılış',
    metin: 'Yalnız açtığınız sınıflar kaydolabilir; diğerlerinden girmeye çalışanlar Onaylar bölümünde birikir, sınıfı açınca onayınızla hatırlatma maili gider.' },
  { tarih: '2026-12-12', kim: 'ogretmen', baslik: 'Tüm sınıf listeleri',
    metin: 'Bütün sınıflar Öğrenciler bölümünde; henüz kaydolmayanlar “Pasif” görünür, kaydolunca listedeki adıyla kendiliğinden aktif olur.' },
  { tarih: '2026-12-12', kim: 'ogretmen', baslik: 'Kitap onayı',
    metin: 'Öğrencinin eklediği kitap bir kez onayınıza gelir; Kitaplar bölümünden “Uygun” ya da “Uygun değil” deyin, karar tüm sınıflar için geçerli olur.' },
  { tarih: '2026-12-12', kim: 'ogrenci', baslik: 'Kitap onayı',
    metin: 'Eklediğin kitap öğretmenin onaylayınca açılır; 100 Temel Eser önerileri onay beklemez.' },
  { tarih: '2026-12-12', kim: 'ogrenci', baslik: 'Kitap eklerken yayınevi',
    metin: 'Kitabının yayınevini listeden seç; listede yoksa öğretmenine tek dokunuşla sor. Ne okuyacağına karar veremezsen 100 Temel Eser de orada.' },
  { tarih: '2026-12-12', kim: 'ogretmen', baslik: 'Kitap ve yayınevi denetimi',
    metin: 'Öğrenciler yalnız izin verilen yayınevlerinden kitap ekleyebiliyor; listeyi Kitaplar bölümünden görüp değiştirebilirsiniz.' },
  { tarih: '2026-12-12', kim: 'ogrenci', baslik: 'Ödev Panosu',
    metin: 'Sınıfına verilen ödevleri panoya ekle; yeterli arkadaşın onaylayınca ödev herkesin ana sayfasında hatırlatma olur.' },
  { tarih: '2026-12-12', kim: 'ogretmen', baslik: 'Ödev Panosu ve ders ödevi',
    metin: 'Öğrencilerin düzeltme istediği ödevler Ödevler bölümüne düşer; ödev verirken artık ders ödevi ya da soru çözme ödevi seçebilirsiniz.' },
  { tarih: '2026-12-11', kim: 'herkes', baslik: 'Teste 4 sayfaya kadar fotoğraf',
    metin: 'Soru eklerken testin fotoğrafı arkalı önlü 2 yaprak, yani 4 sayfaya kadar yüklenebiliyor; cevap anahtarı 1 sayfa.' },
  { tarih: '2026-12-11', kim: 'herkes', baslik: 'Giriş ekranında güvenceler',
    metin: 'Giriş ekranında verilerin nasıl korunduğu ve KVKK ile örtüşen uygulamalar anlatılıyor.' },
  { tarih: '2026-12-10', kim: 'ogretmen', baslik: 'Daha isabetli uyarılar',
    metin: 'Pano artık yalnız 7 gündür soru girmeyen öğrenciyi uyarı listesine alıyor.' },
  { tarih: '2026-12-10', kim: 'ogretmen', baslik: 'Ödev ve soru kaydı düzenleme',
    metin: 'Verilen ödevleri ve öğrencilerin soru kayıtlarını düzenleyebilir ya da silebilirsiniz.' },
  { tarih: '2026-12-08', kim: 'ogretmen', baslik: 'Bölümlü öğretmen panosu',
    metin: 'Yan menü, özet kutuları, haftalık grafik, uyarılar, kitaplar, denemeler ve onaylar tek panoda.' },
  { tarih: '2026-12-08', kim: 'ogrenci', baslik: 'Kitaplığım',
    metin: 'Okuduğun kitapları ve kaçıncı sayfada olduğunu alt menüdeki Kitaplar bölümünden takip et.' },
  { tarih: '2026-12-08', kim: 'ogrenci', baslik: 'Deneme takibi ve günlük hedef',
    metin: 'Deneme netlerini kaydet; günlük soru hedefi koy, kesintisiz çalıştığın günleri 🔥 seri olarak gör.' },
  { tarih: '2026-12-08', kim: 'herkes', baslik: 'Şifreyle giriş',
    metin: 'Şifre belirleyerek başka cihazlarda Google hesabı eklemeden Gmail adresin ve şifrenle girebilirsin.' }
];
