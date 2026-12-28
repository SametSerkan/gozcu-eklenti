# Gizlilik

Eklentinin kendi sunucusu yoktur. Geliştiriciye hiçbir veri gönderilmez; reklam ve izleme kodu içermez.

## Bilgisayarınızda kalanlar

- Gezinirken yapılan kontroller, link işaretleme, QR kod okuma
- Kendi Listem, güvendiğiniz siteler, ayarlar
- API anahtarları (tarayıcı profilinde şifrelenmeden saklanır)
- Koruma özeti: engellenen ve uyarı verilen adresler (en fazla 500 kayıt, Özet sayfasından silinebilir)

## Dışarıya gidenler

| Ne zaman | Nereye | Ne gönderilir |
|---|---|---|
| Liste güncellemesi | siberguvenlik.gov.tr, usom.gov.tr, urlhaus.abuse.ch, malware-filter.gitlab.io, openphish.com, phishing.army | Yalnızca indirme isteği |
| Paneli açtığınızda / sağ tık / QR (açıksa) | rdap.org | Alan adı |
| Aynı durumlarda, anahtar girdiyseniz | VirusTotal | Alan adı |
| Aynı durumlarda, anahtar girdiyseniz | Google Safe Browsing | **Adresin tamamı** |
| Kısa link kontrolü | İlgili kısaltma servisi | Kısa link |

Şifre sıfırlama bağlantısı gibi gizli bilgi içeren adresleri elle kontrol etmeyin.

## İzinler neden gerekli?

| İzin | Neden |
|---|---|
| Sekmeler ve gezinme (`tabs`, `webNavigation`) | Açılan adresi kontrol etmek |
| Tüm sayfalarda çalışma | Şifre uyarısı ve link işaretleme. Şifreniz ve sayfa metni okunup gönderilmez. |
| `declarativeNetRequest` | Listedeki sitelere isteği baştan engellemek |
| `webRequest` | Kısa linkin yönlendirdiği adresi okumak |
| `activeTab` | QR kod için, sağ tıkladığınızda ekran görüntüsü almak |
| `downloads`, `notifications` | İndirme uyarısı |
| `contextMenus` | Sağ tık menüsü |
| `storage`, `unlimitedStorage`, `alarms` | Listeleri saklamak ve günlük güncellemek |
