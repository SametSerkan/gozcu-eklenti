import {
  GUVENLI, SUPHELI, TEHLIKELI, SIMGE, metindenHostlar, linkleriAyikla, yasMetni, sayi, oncesi, riskPuani,
} from "./ortak.js";

const $ = (id) => document.getElementById(id);
const gonder = (mesaj) => chrome.runtime.sendMessage(mesaj);
const UYARI_SAYFASI = chrome.runtime.getURL("uyari.html");

const SINIF = { [GUVENLI]: "guvenli", [SUPHELI]: "supheli", [TEHLIKELI]: "tehlikeli" };
const TAVSIYE = {
  [TEHLIKELI]: "Bu siteye girmeyin; şifre, kart veya kimlik bilgisi paylaşmayın.",
  [SUPHELI]: "Dikkatli olun. Adresi resmi kaynaktan teyit etmeden kişisel bilgi girmeyin.",
  [GUVENLI]: "Bilinen bir tehdit bulunamadı. Bu, sitenin kesinlikle güvenli olduğu anlamına gelmez.",
};

let gecerliHost = "";
let istekNo = 0;

function goster_gizle(id, gorunsun) { $(id).classList.toggle("gizli", !gorunsun); }
function satir(baslikId, degerId, gorunsun) { goster_gizle(baslikId, gorunsun); goster_gizle(degerId, gorunsun); }

// ---------------------------------------------------------------------------
// Tek site ayrıntısı
// ---------------------------------------------------------------------------
function durumGoster({ sonuc, puan }) {
  $("durum").className = "durum " + (SINIF[sonuc] || "bilinmiyor");
  $("durumSimge").textContent = SIMGE[sonuc] || "?";
  $("durumBaslik").textContent = sonuc;
  $("durumPuan").textContent = puan == null ? "" : `Risk puanı: ${puan} / 100`;
  $("tavsiye").textContent = TAVSIYE[sonuc] || "";
}

function uyarilariGoster(uyarilar) {
  satir("uyariBaslik", "uyarilar", uyarilar.length > 0);
  $("uyarilar").replaceChildren();
  if (!uyarilar.length) return;
  const ul = document.createElement("ul");
  ul.className = "uyari-metin";
  uyarilar.forEach((u) => ul.append(Object.assign(document.createElement("li"), { textContent: u })));
  $("uyarilar").append(ul);
}

async function goster(adres, { listedenGeldi = false } = {}) {
  const no = ++istekNo;
  goster_gizle("liste", false);
  goster_gizle("geriBtn", listedenGeldi);
  goster_gizle("bos", false);
  goster_gizle("sonuc", true);
  $("durum").className = "durum bilinmiyor";
  $("durumSimge").textContent = "…";
  $("durumBaslik").textContent = "Kontrol ediliyor…";
  $("durumHost").textContent = adres;
  $("durumGorunen").textContent = "";
  $("durumPuan").textContent = "";

  const s = await gonder({ tur: "tamKontrol", adres });
  if (no !== istekNo) return;
  if (!s || !s.host) {
    goster_gizle("sonuc", false);
    goster_gizle("bos", true);
    $("bos").textContent = "Geçerli bir adres bulunamadı.";
    return;
  }
  gecerliHost = s.host;

  durumGoster(s);
  $("durumHost").textContent = s.kisaLink?.son ? `${s.kaynak}  →  ${s.host}` : s.host;
  $("durumGorunen").textContent = s.gorunen !== s.host ? `Görünen hali: ${s.gorunen}` : "";

  // Kısa link zinciri
  satir("kisaBaslik", "kisaLink", !!s.kisaLink);
  if (s.kisaLink) {
    const kutu = $("kisaLink");
    kutu.replaceChildren();
    if (s.kisaLink.son) {
      const z = document.createElement("div");
      z.className = "zincir";
      s.kisaLink.zincir.forEach((u, i) => {
        if (i) z.append(Object.assign(document.createElement("span"), { className: "ok", textContent: "→" }));
        z.append(document.createTextNode(u));
      });
      kutu.append(z, Object.assign(document.createElement("div"), {
        className: "kucuk soluk", textContent: `Siteye girilmeden çözüldü. Kontrol edilen adres: ${s.host}`,
      }));
    } else {
      kutu.append(Object.assign(document.createElement("div"), { className: "uyari-metin", textContent: s.kisaLink.hata }));
    }
  }

  // Listeler
  const listeler = $("listeler");
  listeler.className = "";
  const yerel = s.bulunan.filter((b) => !/^(Google|VirusTotal)/.test(b.ad));
  if (yerel.length) {
    listeler.className = "kirmizi-metin";
    listeler.textContent = "Bulundu: " + yerel
      .map((b) => b.eslesen === s.host ? b.ad : `${b.ad} (üst alan adı ${b.eslesen})`).join(", ");
  } else if (s.bakilan.length) {
    listeler.textContent = `Kayıt yok (${s.bakilan.filter((b) => !/^(Google|VirusTotal)/.test(b)).join(", ")})`;
  } else {
    listeler.textContent = s.aciklama || "Listeler henüz indirilmedi";
  }

  uyarilariGoster(s.uyarilar);

  // Google Safe Browsing
  satir("sbBaslik", "sb", !!s.google);
  if (s.google) {
    $("sb").className = s.google.tehdit?.length ? "kirmizi-metin" : s.google.hata ? "soluk" : "";
    $("sb").textContent = s.google.hata || (s.google.tehdit.length
      ? "Tehlikeli: " + s.google.tehdit.join(", ") : "Tehdit bulunamadı");
  }

  // VirusTotal
  satir("vtBaslik", "vt", !!s.virustotal);
  if (s.virustotal) {
    const v = s.virustotal, kutu = $("vt");
    kutu.replaceChildren();
    kutu.className = v.zararli >= 2 ? "kirmizi-metin" : v.supheli >= 2 ? "uyari-metin" : v.hata ? "soluk" : "";
    if (v.hata) kutu.textContent = v.hata;
    else if (v.bulunamadi) kutu.textContent = "VirusTotal'da bu alan adının kaydı yok";
    else {
      const toplam = v.zararli + v.supheli + v.temiz + v.tespitsiz;
      kutu.append(`${v.zararli} zararlı, ${v.supheli} şüpheli / ${toplam} güvenlik servisi  `);
      const a = Object.assign(document.createElement("a"), { href: v.link, target: "_blank", textContent: "raporu aç ↗" });
      a.className = "kucuk";
      kutu.append(a);
    }
  }

  const ozelde = s.bulunan.some((b) => b.ad === "Kendi Listem");
  $("ozelBtn").textContent = ozelde ? "Kendi listemden çıkar" : "Kendi listeme ekle";
  $("ozelBtn").onclick = async () => {
    await gonder({ tur: ozelde ? "ozelCikar" : "ozelEkle", host: s.host });
    goster(s.kaynak, { listedenGeldi });
    listeDurumu();
  };

  // "Güveniyorum": yalnızca uyarı alan (listede olmayan) sitelerde
  const guvenGoster = (gorunsun) => goster_gizle("guvenBtn", gorunsun);
  $("guvenBtn").textContent = s.guvenilir ? "Güveni geri al" : "Bu siteye güveniyorum";
  guvenGoster(!s.bulunan.length && !(s.kisaLink && !s.kisaLink.son) && (s.guvenilir || s.sonuc === SUPHELI));
  $("guvenBtn").onclick = async () => {
    await gonder({ tur: s.guvenilir ? "guvenCikar" : "guvenEkle", host: s.host });
    goster(s.kaynak, { listedenGeldi });
  };

  // Alan adı yaşı (ayrı istek; yavaş olabilir)
  $("yas").className = "soluk";
  $("yas").textContent = "Sorgulanıyor…";
  const yas = await gonder({ tur: "yas", host: s.host });
  if (no !== istekNo) return;
  if (yas?.kapali) {
    $("yas").textContent = "Kapalı (Ayarlar'dan açılabilir)";
  } else if (yas?.gun != null) {
    $("yas").className = yas.yeni ? "uyari-metin" : "";
    $("yas").textContent = `${yas.alan} · ${yas.tarih} tarihinde kaydedilmiş (${yasMetni(yas.gun)} önce)` +
      (yas.yeni ? " – çok yeni bir alan adı!" : "");
    // Yeni alan adı: masaüstü programındaki gibi uyarı sayılır ve puana eklenir
    if (yas.yeni && s.sonuc !== TEHLIKELI && !s.guvenilir) {
      const uyarilar = [...s.uyarilar, `Alan adı çok yeni: ${yas.gun} gün önce kaydedilmiş`];
      durumGoster({ sonuc: SUPHELI, puan: riskPuani([], uyarilar) });
      uyarilariGoster(uyarilar);
      guvenGoster(true);
    }
  } else {
    $("yas").textContent = yas?.hata || "Bilinmiyor";
  }
}

// ---------------------------------------------------------------------------
// Birden fazla link (SMS / e-posta metni)
// ---------------------------------------------------------------------------
let sonListe = [];

async function listeGoster(hedefler) {
  const no = ++istekNo;
  sonListe = hedefler;
  goster_gizle("sonuc", false);
  goster_gizle("bos", false);
  goster_gizle("liste", true);
  $("listeBaslik").textContent = `Metinde ${hedefler.length} link bulundu · ayrıntı için birine tıklayın`;
  const ul = $("listeOgeler");
  ul.replaceChildren();
  const ogeler = hedefler.map((h) => {
    const li = document.createElement("li");
    li.innerHTML = `<div class="rozet">…</div><div class="metin"><div class="adres"></div><div class="neden">Kontrol ediliyor…</div></div>`;
    li.querySelector(".adres").textContent = h;
    li.onclick = () => goster(h, { listedenGeldi: true });
    ul.append(li);
    return li;
  });
  // VirusTotal sınırı nedeniyle listede yalnızca hızlı kontroller; VT ayrıntıda yapılır
  let tehlikeli = 0, supheli = 0;
  await Promise.all(hedefler.map(async (h, i) => {
    const s = await gonder({ tur: "tamKontrol", adres: h, vt: false });
    if (no !== istekNo || !s) return;
    const li = ogeler[i];
    li.querySelector(".rozet").className = "rozet " + (SINIF[s.sonuc] || "");
    li.querySelector(".rozet").textContent = SIMGE[s.sonuc] || "?";
    if (s.kisaLink?.son) li.querySelector(".adres").textContent = `${h}  →  ${s.host}`;
    li.querySelector(".neden").textContent = `${s.sonuc}${s.puan == null ? "" : ` (${s.puan}/100)`} · ${s.aciklama || ""}`;
    if (s.sonuc === TEHLIKELI) tehlikeli++;
    if (s.sonuc === SUPHELI) supheli++;
  }));
  if (no !== istekNo) return;
  const ozet = [tehlikeli && `${tehlikeli} tehlikeli`, supheli && `${supheli} şüpheli`].filter(Boolean).join(", ");
  $("listeBaslik").textContent = `Metinde ${hedefler.length} link bulundu` +
    (ozet ? ` · ${ozet}` : " · hepsi temiz görünüyor") + " · ayrıntı için tıklayın";
}

function kontrolEt(metin) {
  const hedefler = metindenHostlar(metin);
  if (!hedefler.length) return;
  if (hedefler.length === 1) goster(hedefler[0]);
  else listeGoster(hedefler);
}

// ---------------------------------------------------------------------------
// Liste durumu ve başlangıç
// ---------------------------------------------------------------------------
async function listeDurumu() {
  const d = await gonder({ tur: "durum" });
  if (!d?.kaynaklar) return;
  const acik = d.kaynaklar.filter((k) => k.acik && k.kod !== "ozel");
  const toplam = acik.reduce((t, k) => t + (k.adet || 0), 0);
  const hatali = acik.filter((k) => !k.adet).map((k) => k.ad);
  const enEski = Math.min(...acik.filter((k) => k.tarih).map((k) => k.tarih));
  let metin = d.guncelleniyor ? "Listeler güncelleniyor…" :
    `${acik.length} liste · ${sayi(toplam)} kayıt` + (isFinite(enEski) ? ` · ${oncesi(enEski)}` : "");
  if (hatali.length && !d.guncelleniyor) metin += ` · ${hatali.join(", ")} alınamadı`;
  $("listeDurumu").textContent = metin;
  $("guncelleBtn").disabled = d.guncelleniyor;
}

async function baslangicAdresi() {
  const parametre = new URLSearchParams(location.search).get("u");
  if (parametre) {
    document.body.classList.add("pencere");
    return parametre;
  }
  const [sekme] = await chrome.tabs.query({ active: true, currentWindow: true });
  let url = sekme?.url || "";
  if (url.startsWith(UYARI_SAYFASI)) url = new URL(url).searchParams.get("u") || "";
  return /^https?:/i.test(url) ? url : "";
}

const giris = $("adres");
giris.addEventListener("input", () => {
  const metin = giris.value;
  giris.classList.toggle("genis", metin.includes("\n") || metin.length > 60);
  const n = metin.trim() ? metindenHostlar(metin).length : 0;
  $("girisBilgi").textContent = metin.trim()
    ? (n ? `${n} link bulundu` : "Geçerli bir adres bulunamadı")
    : "Kısa linklerin gittiği yer siteye girmeden bulunur.";
});
giris.addEventListener("keydown", (e) => {
  if (e.key === "Enter" && !e.shiftKey && !giris.value.includes("\n")) { e.preventDefault(); $("kontrolBtn").click(); }
  if (e.key === "Enter" && e.ctrlKey) { e.preventDefault(); $("kontrolBtn").click(); }
});
$("kontrolBtn").onclick = () => kontrolEt(giris.value);
$("geriBtn").onclick = () => listeGoster(sonListe);
$("kopyalaBtn").onclick = () => navigator.clipboard.writeText(gecerliHost);
$("ayarlarBtn").onclick = () => chrome.runtime.openOptionsPage();
$("ozetBtn").onclick = () => chrome.tabs.create({ url: chrome.runtime.getURL("istatistik.html") });
$("guncelleBtn").onclick = async () => {
  $("guncelleBtn").disabled = true;
  $("listeDurumu").textContent = "Listeler güncelleniyor…";
  await gonder({ tur: "guncelle" });
  await listeDurumu();
};

(async () => {
  listeDurumu();
  if (new URLSearchParams(location.search).get("qr")) {
    document.body.classList.add("pencere");
    const { qrNot } = await chrome.storage.session.get("qrNot");
    $("bos").textContent = qrNot || "QR kod okunamadı.";
    goster_gizle("bos", true);
    return;
  }
  const adres = await baslangicAdresi();
  if (!adres) {
    goster_gizle("bos", true);
    return;
  }
  // Sağ tıkla seçilen metin birden fazla link içerebilir
  const bulunan = linkleriAyikla(adres);
  if (bulunan.length > 1) listeGoster(bulunan);
  else goster(bulunan[0] || adres);
})();
