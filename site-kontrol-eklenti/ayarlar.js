import { normalize, sayi, oncesi } from "./ortak.js";

const $ = (id) => document.getElementById(id);
const gonder = (mesaj) => chrome.runtime.sendMessage(mesaj);

if (new URLSearchParams(location.search).get("ilk")) $("ilkKurulum").classList.remove("gizli");

async function ayarlariAl() {
  const { ayarlar = {} } = await chrome.storage.local.get("ayarlar");
  return {
    kapaliKaynaklar: ["openphish"], supheliUyari: false, yasKontrolu: true,
    sifreUyari: true, linkIsaretle: true, indirmeUyari: true, ...ayarlar,
  };
}
async function ayarKaydet(degisiklik) {
  await chrome.storage.local.set({ ayarlar: { ...(await ayarlariAl()), ...degisiklik } });
}

async function listeTablosu() {
  const d = await gonder({ tur: "durum" });
  if (!d?.kaynaklar) return;
  const govde = $("listeTablosu");
  govde.replaceChildren();
  for (const k of d.kaynaklar) {
    const tr = document.createElement("tr");

    const tdSec = document.createElement("td");
    if (k.kod !== "ozel") {
      const kutu = Object.assign(document.createElement("input"), { type: "checkbox", checked: k.acik });
      kutu.onchange = async () => {
        const a = await ayarlariAl();
        const kapali = new Set(a.kapaliKaynaklar);
        kutu.checked ? kapali.delete(k.kod) : kapali.add(k.kod);
        await ayarKaydet({ kapaliKaynaklar: [...kapali] });
        if (kutu.checked) gonder({ tur: "guncelle" }).then(listeTablosu);
      };
      tdSec.append(kutu);
    }

    const tdAd = document.createElement("td");
    tdAd.innerHTML = "<strong></strong><div class='soluk kucuk'></div>";
    tdAd.querySelector("strong").textContent = k.ad;
    tdAd.querySelector("div").textContent = k.aciklama;
    if (k.hata) {
      const h = Object.assign(document.createElement("div"), { className: "hata", textContent: "Hata: " + k.hata });
      tdAd.append(h);
    }

    const tdAdet = Object.assign(document.createElement("td"), {
      className: "sayi", textContent: k.adet != null ? sayi(k.adet) : "–",
    });
    const tdTarih = Object.assign(document.createElement("td"), {
      className: "kucuk",
      textContent: k.kod === "ozel" ? "yerel" : k.tarih ? `${oncesi(k.tarih)} · ${k.durum}` : k.durum,
    });
    tr.append(tdSec, tdAd, tdAdet, tdTarih);
    govde.append(tr);
  }
  $("guncelleBtn").disabled = d.guncelleniyor;
  $("guncelleDurum").textContent = d.guncelleniyor ? "Güncelleniyor… (USOM listesi büyük, biraz sürebilir)" : "";
  if (d.guncelleniyor) setTimeout(listeTablosu, 2000);
}

$("guncelleBtn").onclick = async () => {
  $("guncelleBtn").disabled = true;
  $("guncelleDurum").textContent = "Güncelleniyor… (USOM listesi büyük, biraz sürebilir)";
  setTimeout(listeTablosu, 500);
  await gonder({ tur: "guncelle" });
  listeTablosu();
};

// Kendi Listem
async function ozelYukle() {
  const { ozel = [] } = await chrome.storage.local.get("ozel");
  $("ozelListe").value = ozel.join("\n");
}
$("ozelKaydetBtn").onclick = async () => {
  const satirlar = $("ozelListe").value.split(/\s+/).map(normalize).filter(Boolean);
  const ozel = [...new Set(satirlar)];
  await chrome.storage.local.set({ ozel });
  $("ozelListe").value = ozel.join("\n");
  $("ozelDurum").textContent = `${ozel.length} adres kaydedildi.`;
  listeTablosu();
};

// Güvendiğim siteler
async function guvenYukle() {
  const { guvenilir = [] } = await chrome.storage.local.get("guvenilir");
  $("guvenListe").value = guvenilir.join("\n");
}
$("guvenKaydetBtn").onclick = async () => {
  const guvenilir = [...new Set($("guvenListe").value.split(/\s+/).map(normalize).filter(Boolean))];
  await chrome.storage.local.set({ guvenilir });
  $("guvenListe").value = guvenilir.join("\n");
  $("guvenDurum").textContent = `${guvenilir.length} adres kaydedildi.`;
};
guvenYukle();

// Davranış
(async () => {
  const a = await ayarlariAl();
  $("supheliUyari").checked = a.supheliUyari;
  $("yasKontrolu").checked = a.yasKontrolu;
  for (const id of ["sifreUyari", "linkIsaretle", "indirmeUyari"]) {
    $(id).checked = a[id];
    $(id).onchange = (e) => ayarKaydet({ [id]: e.target.checked });
  }
})();
$("supheliUyari").onchange = (e) => ayarKaydet({ supheliUyari: e.target.checked });
$("yasKontrolu").onchange = (e) => ayarKaydet({ yasKontrolu: e.target.checked });
$("izinTemizleBtn").onclick = async () => {
  await chrome.storage.session.set({ izinli: [] });
  $("izinDurum").textContent = "İzinler sıfırlandı.";
};

// Google Safe Browsing / VirusTotal anahtarları
(async () => {
  const a = await ayarlariAl();
  $("sbAnahtar").value = a.sbAnahtar || "";
  $("vtAnahtar").value = a.vtAnahtar || "";
})();
$("anahtarGoster").onchange = (e) => {
  for (const id of ["sbAnahtar", "vtAnahtar"]) $(id).type = e.target.checked ? "text" : "password";
};
$("apiKaydetBtn").onclick = async () => {
  const sbAnahtar = $("sbAnahtar").value.trim(), vtAnahtar = $("vtAnahtar").value.trim();
  await ayarKaydet({ sbAnahtar, vtAnahtar });
  const etkin = [sbAnahtar && "Google Safe Browsing", vtAnahtar && "VirusTotal"].filter(Boolean);
  $("apiSonuc").textContent = etkin.length ? `Kaydedildi. Etkin: ${etkin.join(", ")}` : "Kaydedildi. Ek servisler kapalı.";
};
$("apiTestBtn").onclick = async () => {
  $("apiSonuc").textContent = "Test ediliyor…";
  $("apiSonuc").textContent = await gonder({
    tur: "apiTest", sbAnahtar: $("sbAnahtar").value.trim(), vtAnahtar: $("vtAnahtar").value.trim(),
  });
};

listeTablosu();
ozelYukle();
