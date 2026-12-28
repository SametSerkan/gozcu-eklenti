# Gözcü

Zararlı ve oltalama (phishing) sitelerine karşı uyaran Chrome / Edge eklentisi. Girdiğiniz adresleri Türkiye'nin USOM listesinde ve diğer tehdit listelerinde arar.

> **Bu eklenti USOM'un ya da başka bir kurumun resmi uygulaması değildir.**
> Ek bir korumadır, garanti vermez. "Güvenli" sonucu yalnızca sitenin bilinen listelerde bulunmadığını ve uyarı tespit edilmediğini gösterir.

## Özellikler

- Listedeki siteye istek gönderilmeden engelleme ve uyarı sayfası
- Marka taklidi yapan adresleri tespit etme, 0–100 risk puanı
- SMS / e-posta metnindeki linkleri ayıklama, kısa linkleri çözme
- QR kodu kontrol etme (sağ tık > **QR kodu kontrol et**)
- Riskli sitede şifre uyarısı, sayfadaki riskli linkleri işaretleme
- Tehlikeli siteden indirmeyi duraklatma
- Kendi engel listeniz, güvendiğiniz siteler, koruma özeti
- İsteğe bağlı VirusTotal ve Google Safe Browsing desteği

## Kurulum

1. Bu sayfada yeşil **Code** düğmesi > **Download ZIP** ile indirin ve açın.
2. `site-kontrol-eklenti` klasörünü kalıcı bir yere (ör. Belgeler) koyun. Eklenti bu klasörden çalışır, silerseniz çalışmaz.
3. Adres çubuğuna `chrome://extensions` yazın (Edge: `edge://extensions`).
4. **Geliştirici modu**'nu açın.
5. **Paketlenmemiş öğe yükle** düğmesine basıp `site-kontrol-eklenti` klasörünü seçin.
6. Açılan ayarlar sayfasında listelerin inmesini bekleyin (1–2 dakika).

Güncelleme kendiliğinden gelmez. Yeni sürümü indirip dosyaları değiştirin ve uzantılar sayfasında ↻ simgesine basın.

## VirusTotal anahtarı ekleme (isteğe bağlı)

Eklenti anahtarsız da çalışır. VirusTotal sonucunu görmek istiyorsanız **kendi** ücretsiz anahtarınızı eklemeniz gerekir.

1. [virustotal.com](https://www.virustotal.com) adresinde ücretsiz hesap açın.
2. Giriş yaptıktan sonra sağ üstte kullanıcı adınıza tıklayıp **API key** sayfasını açın ([doğrudan bağlantı](https://www.virustotal.com/gui/my-apikey)).
3. Anahtarı kopyalayın.
4. Tarayıcıda kalkan simgesi > **Ayarlar** > **VirusTotal API anahtarı** kutusuna yapıştırın.
5. **Kaydet**'e, ardından **Test et**'e basın. "✔ çalışıyor" yazmalı.

**Bilmeniz gerekenler**

- Ücretsiz anahtar dakikada 4, günde 500 sorguyla sınırlıdır.
- VirusTotal'ın ücretsiz anahtarı **ticari ürün ve hizmetlerde kullanılamaz**.
- Anahtarınız bir şifre gibidir: kimseyle paylaşmayın, ekran görüntüsünde göstermeyin.
- Sorgu yalnızca paneli açtığınızda, sağ tık ya da QR ile kontrol ettiğinizde yapılır. VirusTotal'a alan adı gönderilir.
- Sonuç: 2 güvenlik servisi zararlı derse **Şüpheli**, 3 ve üzeri derse **Güvenli Değil**.

## Google Safe Browsing anahtarı ekleme (isteğe bağlı)

1. [Google Cloud Console](https://console.cloud.google.com/apis/library/safebrowsing.googleapis.com)'da bir proje açın.
2. **Safe Browsing API**'yi etkinleştirin.
3. **Kimlik Bilgileri** bölümünden bir API anahtarı oluşturun.
4. Eklentinin Ayarlar sayfasındaki ilgili kutuya yapıştırıp **Kaydet** ve **Test et**'e basın.

Safe Browsing API yalnızca ticari olmayan kullanım içindir. Uyarılar Google tarafından sağlanan bilgiye dayanabilir; Google bu bilginin eksiksiz ve hatasız olduğunu garanti etmez.

## OpenPhish listesi

OpenPhish listesi **kapalı** gelir. [Kullanım şartları](https://openphish.com/terms.html) kişisel kullanıma izin verir, ticari kullanımı ve izinsiz dağıtımı yasaklar. Şartları okuyup kabul ediyorsanız Ayarlar sayfasındaki liste tablosundan açabilirsiniz.

## Gizlilik ve izinler

Ayrıntılar: [GIZLILIK.md](GIZLILIK.md)

## Sınırlar

- Yeni açılmış sahte siteler henüz listelere girmemiş olabilir.
- Google Drive, GitHub gibi ortak sitelerdeki tek bir sahte sayfa listelerden yakalanmaz.
- Sayfa içi uyarıları (şifre şeridi, ⚠ işareti) kötü niyetli bir sayfa silebilir ya da taklit edebilir.
- Alan adı yaşı `.tr` uzantılarında çoğunlukla bulunamaz.

## Kullanılan kaynaklar

| Kaynak | Ne için |
|---|---|
| [USOM / Siber Güvenlik Başkanlığı](https://siberguvenlik.gov.tr) | Zararlı bağlantı listesi |
| [URLhaus](https://urlhaus.abuse.ch) (abuse.ch) | Zararlı yazılım adresleri |
| [OpenPhish](https://openphish.com) | Oltalama adresleri (kapalı gelir) |
| [Phishing Army](https://phishing.army) | Oltalama alan adları |
| [jsQR](https://github.com/cozmo/jsQR) (Apache 2.0) | QR kod okuma |

Listeler her kullanıcının kendi tarayıcısı tarafından sağlayıcıdan indirilir; bu depoda liste verisi yoktur. Her sağlayıcının kendi kullanım şartları geçerlidir.

## Lisans

Bu projenin kodu [MIT lisansı](LICENSE) ile paylaşılır. `jsQR.js` kendi lisansına ([Apache 2.0](site-kontrol-eklenti/jsQR-LICENSE.txt)) tabidir. Tehdit listeleri ve API servisleri bu lisansın kapsamında değildir; sağlayıcıların şartları geçerlidir.

## İndirme uyarısı

Eklentiyi yalnızca bu depodan indirin. Başka yerden indirilen kopyalar değiştirilmiş olabilir.
