const $ = (id) => document.getElementById(id);
const ADLAR = { engel: "Sayfa engellendi", sifre: "Şifre uyarısı", indirme: "İndirme uyarısı" };

async function goster() {
  const { olaylar = [] } = await chrome.storage.local.get("olaylar");
  const ayBasi = new Date(new Date().getFullYear(), new Date().getMonth(), 1).getTime();
  for (const tur of Object.keys(ADLAR)) {
    $(tur).textContent = olaylar.filter((o) => o.tur === tur && o.zaman >= ayBasi).length;
  }
  $("bos").classList.toggle("gizli", olaylar.length > 0);
  $("olaylar").replaceChildren(...olaylar.slice(-30).reverse().map((o) => {
    const tr = document.createElement("tr");
    for (const metin of [new Date(o.zaman).toLocaleString("tr-TR"), ADLAR[o.tur] || o.tur, o.host, o.sonuc]) {
      tr.append(Object.assign(document.createElement("td"), { textContent: metin || "" }));
    }
    return tr;
  }));
}

$("sifirlaBtn").onclick = async () => {
  if (!confirm("Özet sayfasındaki tüm kayıtlar silinsin mi?")) return;
  await chrome.storage.local.set({ olaylar: [] });
  goster();
};

goster();
