// Gözcü – arka plan
// Listeleri indirir/günceller, her gezinmede adresi kontrol eder,
// zararlı sitelerde uyarı sayfasına yönlendirir ve simge rozetini ayarlar.

import {
  KAYNAKLAR, OZEL_KAYNAK, ONBELLEK_SAAT, YENI_ALAN_GUN,
  GUVENLI, SUPHELI, TEHLIKELI, HATA, KISALTICILAR, SB_TURLERI,
  normalize, gecerliMi, yerelMi, kokAlan, ipMi, idnCoz, hedefYap, kisaLinkMi,
  benzerlikUyarilari, satirlariCoz, kumedeAra, webSayfasiMi, riskPuani, linkleriAyikla,
} from "./ortak.js";
import "./jsQR.js"; // self.jsQR (cozmo/jsQR, Apache 2.0)

const VARSAYILAN_AYARLAR = {
  kapaliKaynaklar: ["openphish"], // kapalı listeler (OpenPhish: kullanıcı isterse açar)
  supheliUyari: false,     // şüpheli sitelerde de uyarı sayfası göster
  yasKontrolu: true,       // alan adı yaşı (RDAP) sorgusu
  sifreUyari: true,        // riskli sitede şifre alanı varsa sayfada uyar
  linkIsaretle: true,      // sayfadaki riskli linkleri işaretle
  indirmeUyari: true,      // riskli siteden indirmede uyar
  sbAnahtar: "",           // Google Safe Browsing API anahtarı (isteğe bağlı)
  vtAnahtar: "",           // VirusTotal API anahtarı (isteğe bağlı)
};

// ---------------------------------------------------------------------------
// Depolama
// ---------------------------------------------------------------------------
async function ayarlariAl() {
  const { ayarlar } = await chrome.storage.local.get("ayarlar");
  return { ...VARSAYILAN_AYARLAR, ...(ayarlar || {}) };
}

let kumeler = null;       // { kod: Set }  – servis çalışanı açık kaldıkça bellekte
let kumeYukleme = null;

function kumeleriYukle() {
  if (kumeler) return Promise.resolve(kumeler);
  if (!kumeYukleme) {
    kumeYukleme = (async () => {
      const anahtarlar = KAYNAKLAR.map((k) => "liste_" + k.kod);
      const v = await chrome.storage.local.get([...anahtarlar, "ozel"]);
      const k = {};
      for (const kay of KAYNAKLAR) {
        const metin = v["liste_" + kay.kod];
        if (typeof metin === "string" && metin) k[kay.kod] = new Set(metin.split("\n"));
      }
      k.ozel = new Set((v.ozel || []).map(normalize).filter(Boolean));
      kumeler = k;
      return k;
    })().finally(() => { kumeYukleme = null; });
  }
  return kumeYukleme;
}

chrome.storage.onChanged.addListener((degisen, alan) => {
  if (alan !== "local") return;
  if (Object.keys(degisen).some((a) => a.startsWith("liste_") || a === "ozel" || a === "ayarlar")) {
    kumeler = null;
  }
});

// ---------------------------------------------------------------------------
// Liste indirme
// ---------------------------------------------------------------------------
async function metinGetir(url) {
  const r = await fetch(url, { cache: "no-store" });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  return r.text();
}

async function usomIndir(taban) {
  const satirlar = [];
  const ekle = (veri) => (veri.models || []).forEach((m) => satirlar.push(String(m.url ?? "")));
  for (const tur of ["domain", "ip"]) {
    const adres = `${taban}?type=${tur}&per-page=9999`;
    let ilk;
    try {
      ilk = JSON.parse(await metinGetir(adres + "&page=0"));
    } catch (e) {
      if (tur === "domain") throw e;
      continue; // IP listesi alınamazsa alan adlarıyla devam
    }
    ekle(ilk);
    const sayfa = ilk.pageCount;
    if (Number.isInteger(sayfa) && sayfa > 1) {
      const sayfalar = Array.from({ length: sayfa }, (_, i) => i + 1);
      for (let i = 0; i < sayfalar.length; i += 6) {
        const grup = await Promise.all(
          sayfalar.slice(i, i + 6).map((p) => metinGetir(`${adres}&page=${p}`).then(JSON.parse)));
        grup.forEach(ekle);
      }
    }
  }
  return satirlar;
}

async function kaynakIndir(kay) {
  const hatalar = [];
  for (const { bicim, url } of kay.adresler) {
    try {
      let kume;
      if (bicim === "usom_api") {
        kume = satirlariCoz(await usomIndir(url));
      } else {
        const metin = await metinGetir(url);
        if (webSayfasiMi(metin)) throw new Error("liste yerine bir web sayfası geldi");
        kume = satirlariCoz(metin.split("\n"), bicim === "hosts");
      }
      if (kume.size < kay.enAz) throw new Error(`yalnızca ${kume.size} kayıt geldi`);
      return kume;
    } catch (e) {
      hatalar.push(`${url}: ${e.message || e}`);
    }
  }
  throw new Error(hatalar.join(" | "));
}

let guncelleme = null;

function listeleriGuncelle(zorla = false) {
  if (guncelleme) return guncelleme;
  guncelleme = (async () => {
    const ayarlar = await ayarlariAl();
    const { meta = {} } = await chrome.storage.local.get("meta");
    await chrome.storage.session.set({ guncelleniyor: true });
    await Promise.all(KAYNAKLAR.filter((k) => !ayarlar.kapaliKaynaklar.includes(k.kod)).map(async (kay) => {
      const m = meta[kay.kod] || {};
      const taze = m.tarih && Date.now() - m.tarih < ONBELLEK_SAAT * 3600e3 && m.adet >= kay.enAz;
      if (taze && !zorla) return;
      try {
        const kume = await kaynakIndir(kay);
        await chrome.storage.local.set({ ["liste_" + kay.kod]: [...kume].join("\n") });
        meta[kay.kod] = { tarih: Date.now(), adet: kume.size, durum: "güncel", hata: null };
      } catch (e) {
        console.warn(`${kay.ad} indirilemedi:`, e);
        meta[kay.kod] = { ...m, durum: m.adet ? "eski kopya" : "alınamadı", hata: String(e.message || e) };
      }
    }));
    await chrome.storage.local.set({ meta });
  })().finally(async () => {
    guncelleme = null;
    await chrome.storage.session.set({ guncelleniyor: false });
  });
  return guncelleme;
}

async function durumAl() {
  const [{ meta = {}, ozel = [] }, ayarlar, { guncelleniyor = false }] = await Promise.all([
    chrome.storage.local.get(["meta", "ozel"]), ayarlariAl(), chrome.storage.session.get("guncelleniyor"),
  ]);
  return {
    guncelleniyor,
    kaynaklar: [
      ...KAYNAKLAR.map((k) => ({
        kod: k.kod, ad: k.ad, aciklama: k.aciklama,
        acik: !ayarlar.kapaliKaynaklar.includes(k.kod), ...(meta[k.kod] || { durum: "yüklenmedi" }),
      })),
      { kod: "ozel", ad: OZEL_KAYNAK.ad, aciklama: OZEL_KAYNAK.aciklama, acik: true, adet: ozel.length, durum: "yerel" },
    ],
  };
}

// ---------------------------------------------------------------------------
// Kontrol
// ---------------------------------------------------------------------------
function kararVer(s) {
  // "Güveniyorum" yalnızca uyarıları susturur; tehdit listesindeki site yine engellenir
  if (s.guvenilir && !s.bulunan.length) {
    s.sonuc = GUVENLI;
    s.aciklama = "Güvenilir siteler listenizde";
    s.puan = 0;
    return s;
  }
  if (s.bulunan.length) {
    s.sonuc = TEHLIKELI;
    s.aciklama = "Tehdit listesinde bulundu: " + s.bulunan.map((b) => b.ad).join(", ");
  } else if (s.uyarilar.length) {
    s.sonuc = SUPHELI;
    s.aciklama = s.uyarilar[0];
  } else if (!s.listeVar) {
    s.sonuc = HATA;
    s.aciklama = "Listeler henüz indirilmedi";
  } else {
    s.sonuc = GUVENLI;
    s.aciklama = `${s.bakilan.length} kaynakta kayıt yok`;
  }
  s.puan = s.sonuc === HATA ? null : riskPuani(s.bulunan, s.uyarilar);
  return s;
}

/** Hızlı kontrol: yalnızca yerel listeler ve taklit tespiti (her gezinmede çalışır) */
async function kontrolEt(host, { kisisel = true } = {}) {
  const sonuc = { host, gorunen: idnCoz(host), sonuc: HATA, bulunan: [], bakilan: [], uyarilar: [], listeVar: false };
  if (!host || !gecerliMi(host)) {
    sonuc.aciklama = "Geçersiz adres";
    return sonuc;
  }
  const [k, ayarlar, { guvenilir = [] }] = await Promise.all(
    [kumeleriYukle(), ayarlariAl(), chrome.storage.local.get("guvenilir")]);
  sonuc.guvenilir = kisisel && guvenilir.includes(host);
  for (const kay of [...KAYNAKLAR, OZEL_KAYNAK]) {
    if (ayarlar.kapaliKaynaklar.includes(kay.kod) || !k[kay.kod]) continue;
    if (!kisisel && kay.kod === "ozel") continue;
    if (kay.kod !== "ozel") sonuc.listeVar = true;
    sonuc.bakilan.push(kay.ad);
    const eslesen = kumedeAra(k[kay.kod], host);
    if (eslesen) sonuc.bulunan.push({ ad: kay.ad, eslesen });
  }
  sonuc.uyarilar = benzerlikUyarilari(host);
  return kararVer(sonuc);
}

// ---------------------------------------------------------------------------
// Kısa link çözme
// Kısaltıcıya yönlendirmeyi TAKİP ETMEDEN istek atılır; Location başlığı
// webRequest ile okunur. Zincir kısaltıcı olmayan bir adrese ulaşınca o adrese
// hiç bağlanılmaz.
// ---------------------------------------------------------------------------
const yakalanan = new Map();
chrome.webRequest.onHeadersReceived.addListener((d) => {
  if (d.tabId !== -1) return;   // yalnızca eklentinin kendi istekleri
  const konum = (d.responseHeaders || []).find((h) => h.name.toLowerCase() === "location");
  yakalanan.set(d.url, { durum: d.statusCode, konum: konum?.value });
  setTimeout(() => yakalanan.delete(d.url), 30000);
}, { urls: [...KISALTICILAR].map((h) => `*://${h}/*`) }, ["responseHeaders"]);

const bekle = (ms) => new Promise((r) => setTimeout(r, ms));

async function yonlendirmeOku(url) {
  const adres = new URL(url).href;
  yakalanan.delete(adres);
  const yanit = await fetch(adres, { redirect: "manual", credentials: "omit", cache: "no-store" });
  for (let i = 0; i < 40 && !yakalanan.has(adres); i++) await bekle(25);
  const y = yakalanan.get(adres);
  if (y && [301, 302, 303, 307, 308].includes(y.durum) && y.konum) return new URL(y.konum, adres).href;
  if (yanit.type === "basic" && yanit.ok) {   // bazı kısaltıcılar meta yenileme kullanır
    const govde = (await yanit.text()).slice(0, 20000);
    const m = govde.match(/http-equiv=["']?refresh["']?[^>]*?url=['"]?([^'">\s]+)/i);
    if (m) return new URL(m[1], adres).href;
  }
  return null;
}

async function kisaLinkCoz(hedef) {
  let url = hedef.includes("://") ? hedef : "https://" + hedef;
  const zincir = [url];
  try {
    for (let i = 0; i < 8; i++) {
      if (!KISALTICILAR.has(normalize(url))) break;
      const sonraki = await yonlendirmeOku(url);
      if (!sonraki) break;
      url = sonraki;
      zincir.push(url);
    }
  } catch (e) {
    return { zincir, son: null, hata: "Kısa link servisine ulaşılamadı (" + (e.message || e) + ")" };
  }
  const sonHost = normalize(url);
  if (zincir.length === 1 || KISALTICILAR.has(sonHost)) {
    return { zincir, son: null, hata: "Gittiği adres bulunamadı (link geçersiz veya silinmiş olabilir)" };
  }
  return { zincir, son: url, sonHost };
}

// ---------------------------------------------------------------------------
// Google Safe Browsing ve VirusTotal (anahtar girildiyse)
// ---------------------------------------------------------------------------
const SB_V5 = "https://safebrowsing.googleapis.com/v5/urls:search";
const SB_V4 = "https://safebrowsing.googleapis.com/v4/threatMatches:find";

function apiHatasi(servis, durum) {
  if ([400, 401, 403].includes(durum)) return `${servis} anahtarı geçersiz veya yetkisiz (HTTP ${durum})`;
  if (durum === 429) return `${servis} sorgu sınırı doldu, daha sonra tekrar deneyin`;
  return durum ? `${servis} hatası (HTTP ${durum})` : `${servis}'e ulaşılamadı`;
}

async function googleSorgula(url, anahtar, onbellekKullan = true) {
  if (!anahtar) return null;
  const ok = "sb_" + url;
  if (onbellekKullan) {
    const o = (await chrome.storage.session.get(ok))[ok];
    if (o && o.son > Date.now()) return o.sonuc;
  }
  let sonuc;
  try {
    let r = await fetch(`${SB_V5}?${new URLSearchParams({ key: anahtar, urls: url })}`);
    let turler;
    if (r.status === 404 || r.status === 501) {
      r = await fetch(`${SB_V4}?key=${encodeURIComponent(anahtar)}`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          client: { clientId: "site-guvenlik-kontrolu", clientVersion: chrome.runtime.getManifest().version },
          threatInfo: {
            threatTypes: Object.keys(SB_TURLERI), platformTypes: ["ANY_PLATFORM"],
            threatEntryTypes: ["URL"], threatEntries: [{ url }],
          },
        }),
      });
      if (!r.ok) return { hata: apiHatasi("Google Safe Browsing", r.status) };
      turler = ((await r.json()).matches || []).map((m) => m.threatType);
    } else {
      if (!r.ok) return { hata: apiHatasi("Google Safe Browsing", r.status) };
      turler = ((await r.json()).threats || []).flatMap((t) => t.threatTypes || []);
    }
    sonuc = { tehdit: [...new Set(turler)].map((t) => SB_TURLERI[t] || t) };
  } catch {
    return { hata: apiHatasi("Google Safe Browsing", 0) };
  }
  await chrome.storage.session.set({ [ok]: { son: Date.now() + 30 * 60e3, sonuc } });
  return sonuc;
}

// VirusTotal ücretsiz anahtar: dakikada 4, günde 500 sorgu
let vtSira = Promise.resolve();
function vtSiraAl() {
  const is = vtSira.then(async () => {
    const bugun = new Date().toISOString().slice(0, 10);
    const { vtGun = {} } = await chrome.storage.local.get("vtGun");
    if (vtGun.tarih !== bugun) { vtGun.tarih = bugun; vtGun.adet = 0; }
    if (vtGun.adet >= 490) return "VirusTotal günlük sorgu sınırına ulaşıldı (yarın sıfırlanır)";
    let { vtZaman = [] } = await chrome.storage.session.get("vtZaman");
    vtZaman = vtZaman.filter((z) => Date.now() - z < 60e3);
    if (vtZaman.length >= 4) {
      const kalan = 60500 - (Date.now() - vtZaman[0]);
      if (kalan > 20000) return "VirusTotal dakika sınırı (dakikada 4 sorgu) – biraz sonra tekrar deneyin";
      await bekle(kalan);
      vtZaman.shift();
    }
    vtZaman.push(Date.now());
    vtGun.adet++;
    await chrome.storage.session.set({ vtZaman });
    await chrome.storage.local.set({ vtGun });
    return null;
  });
  vtSira = is.catch(() => null);
  return is;
}

async function vtSorgula(host, anahtar, onbellekKullan = true) {
  if (!anahtar) return null;
  const ok = "vt_" + host;
  if (onbellekKullan) {
    const o = (await chrome.storage.local.get(ok))[ok];
    if (o && Date.now() - o.zaman < 12 * 3600e3) return o;
  }
  const engel = await vtSiraAl();
  if (engel) return { hata: engel };
  let sonuc;
  try {
    const r = await fetch(`https://www.virustotal.com/api/v3/domains/${encodeURIComponent(host)}`,
      { headers: { "x-apikey": anahtar } });
    if (r.status === 404) {
      sonuc = { bulunamadi: true };
    } else if (!r.ok) {
      return { hata: apiHatasi("VirusTotal", r.status) };
    } else {
      const ozl = (await r.json()).data?.attributes || {};
      const ist = ozl.last_analysis_stats || {};
      sonuc = {
        zararli: ist.malicious || 0, supheli: ist.suspicious || 0,
        temiz: ist.harmless || 0, tespitsiz: ist.undetected || 0, itibar: ozl.reputation,
      };
    }
  } catch {
    return { hata: apiHatasi("VirusTotal", 0) };
  }
  sonuc.zaman = Date.now();
  sonuc.link = `https://www.virustotal.com/gui/domain/${host}`;
  await chrome.storage.local.set({ [ok]: sonuc });
  return sonuc;
}

/** Tam kontrol (panel / sağ tık): kısa link çözme + listeler + Google + VirusTotal */
async function tamKontrol(adres, { vt = true } = {}) {
  const hedef = hedefYap(adres);
  let host = normalize(hedef);
  let tamUrl = /^https?:\/\//i.test(adres) ? adres : "http://" + hedef;
  let kisaLink = null;
  if (kisaLinkMi(hedef)) {
    kisaLink = await kisaLinkCoz(hedef);
    if (kisaLink.son) { host = kisaLink.sonHost; tamUrl = kisaLink.son; }
  }
  const s = await kontrolEt(host);
  s.kaynak = hedef;
  s.kisaLink = kisaLink;
  if (kisaLink && !kisaLink.son) s.guvenilir = false;
  if (kisaLink && !kisaLink.son) s.uyarilar.unshift(`Kısa link çözülemedi: ${kisaLink.hata} – nereye gittiği bilinmiyor`);
  if (!gecerliMi(host)) return s;

  const ayar = await ayarlariAl();
  s.google = await googleSorgula(tamUrl, ayar.sbAnahtar);
  if (s.google && !s.google.hata) {
    s.bakilan.push("Google Safe Browsing");
    s.listeVar = true;
    if (s.google.tehdit.length) s.bulunan.push({ ad: `Google Safe Browsing (${s.google.tehdit.join(", ")})`, eslesen: host });
  }
  if (vt && !s.bulunan.length && !ipMi(host)) {
    s.virustotal = await vtSorgula(host, ayar.vtAnahtar);
    const v = s.virustotal;
    if (v && !v.hata && !v.bulunamadi) {
      s.bakilan.push("VirusTotal");
      s.listeVar = true;
      if (v.zararli >= 3) s.bulunan.push({ ad: `VirusTotal (${v.zararli} güvenlik servisi zararlı diyor)`, eslesen: host });
      // Tek bir servisin bildirimi çoğunlukla yanlış alarmdır; uyarı için en az 2 gerekir
      else if (v.zararli >= 2 || v.supheli >= 2) s.uyarilar.push(`VirusTotal: ${v.zararli} zararlı, ${v.supheli} şüpheli bildirim`);
    }
  }
  return kararVer(s);
}

async function apiTest({ sbAnahtar, vtAnahtar }) {
  const satirlar = [];
  if (sbAnahtar) {
    // Google'ın resmi deneme adresi: oltalama olarak işaretli olmalı
    const r = await googleSorgula("http://testsafebrowsing.appspot.com/s/phishing.html", sbAnahtar, false);
    satirlar.push("Google Safe Browsing: " + (r.hata ? r.hata : r.tehdit.length ? "✔ çalışıyor" : "yanıt geldi ama deneme adresi işaretlenmedi"));
  }
  if (vtAnahtar) {
    const r = await vtSorgula("google.com", vtAnahtar, false);
    satirlar.push("VirusTotal: " + (r.hata ? r.hata : "✔ çalışıyor"));
  }
  return satirlar.join("\n") || "Test için en az bir anahtar girin.";
}

/** RDAP ile alan adının kayıt tarihi (oturum boyunca önbellekli) */
async function alanYasi(host) {
  if (ipMi(host)) return { hata: "IP adresi" };
  const alan = kokAlan(host);
  const anahtar = "yas_" + alan;
  const onbellek = (await chrome.storage.session.get(anahtar))[anahtar];
  if (onbellek) return onbellek;
  let sonuc;
  try {
    const r = await fetch(`https://rdap.org/domain/${alan}`, { headers: { Accept: "application/rdap+json" } });
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    const veri = await r.json();
    const olay = (veri.events || []).find((e) => e.eventAction === "registration");
    const t = olay ? new Date(olay.eventDate) : null;
    if (!t || isNaN(t)) throw new Error("kayıt tarihi yok");
    const gun = Math.max(Math.floor((Date.now() - t) / 864e5), 0);
    sonuc = { alan, tarih: t.toLocaleDateString("tr-TR"), gun, yeni: gun < YENI_ALAN_GUN };
  } catch (e) {
    sonuc = { alan, hata: "Kayıt tarihi bulunamadı" + (alan.endsWith(".tr") ? " (.tr alan adları RDAP'ta yer almıyor)" : "") };
  }
  await chrome.storage.session.set({ [anahtar]: sonuc });
  return sonuc;
}

// ---------------------------------------------------------------------------
// Gezinme kontrolü ve rozet
// ---------------------------------------------------------------------------
const UYARI_SAYFASI = chrome.runtime.getURL("uyari.html");

function adrestenHost(url) {
  if (!/^https?:/i.test(url || "")) return "";
  const h = normalize(url);
  return h && !yerelMi(h) ? h : "";
}

async function izinliMi(host) {
  const { izinli = [] } = await chrome.storage.session.get("izinli");
  return izinli.includes(host);
}

const ROZET = {
  [TEHLIKELI]: ["✖", "#c62828"],
  [SUPHELI]: ["!", "#e0a100"],
  [GUVENLI]: ["", "#1b7f3b"],
  [HATA]: ["", "#777777"],
};

async function rozetAyarla(tabId, sonuc) {
  try {
    const [metin, renk] = ROZET[sonuc] || ["", "#777"];
    await chrome.action.setBadgeBackgroundColor({ tabId, color: renk });
    await chrome.action.setBadgeText({ tabId, text: metin });
    await chrome.action.setTitle({ tabId, title: `Gözcü – ${sonuc}` });
  } catch { /* sekme kapanmış olabilir */ }
}

const sonKontrol = new Map();   // tabId -> { host, sonuc } (rozet için)

/** Adresi kontrol eder; gerekiyorsa uyarı sayfasına yönlendirir. Engellendiyse true döner. */
async function gezinmeKontrol(tabId, url) {
  const host = adrestenHost(url);
  if (!host) return false;
  const [s, ayarlar, izinli] = await Promise.all([kontrolEt(host), ayarlariAl(), izinliMi(host)]);
  sonKontrol.set(tabId, { host, sonuc: s.sonuc });
  const engelle = !izinli && (s.sonuc === TEHLIKELI || (s.sonuc === SUPHELI && ayarlar.supheliUyari));
  if (engelle) {
    olayKaydet("engel", host, s.sonuc);
    await chrome.tabs.update(tabId, { url: `${UYARI_SAYFASI}?u=${encodeURIComponent(url)}` });
  } else {
    rozetAyarla(tabId, s.sonuc);
  }
  return engelle;
}

chrome.webNavigation.onBeforeNavigate.addListener((d) => {
  if (d.frameId === 0) gezinmeKontrol(d.tabId, d.url);
});

chrome.webNavigation.onCommitted.addListener(async (d) => {
  if (d.frameId !== 0) return;
  const host = adrestenHost(d.url);
  if (!host) {
    chrome.action.setBadgeText({ tabId: d.tabId, text: "" }).catch(() => {});
    return;
  }
  const onceki = sonKontrol.get(d.tabId);
  // Kısa link ya da sunucu yönlendirmesiyle başka bir adrese gelindiyse onu da kontrol et
  if (!onceki || onceki.host !== host) {
    await gezinmeKontrol(d.tabId, d.url);
  } else {
    rozetAyarla(d.tabId, onceki.sonuc);
  }
});

chrome.tabs.onRemoved.addListener((tabId) => sonKontrol.delete(tabId));

// ---------------------------------------------------------------------------
// Erken engelleme: listedeki adreslere giden sayfa isteğini tarayıcı kendisi
// durdurur; ardından gezinmeKontrol uyarı sayfasını açar.
// ---------------------------------------------------------------------------
const ENGEL_KURALI = 1, IZIN_KURALI = 2;
// Tek etiketli girdi (ör. "com") her şeyi engelleyeceğinden alınmaz
const KURAL_ALANI = /^(?=.{1,253}$)([a-z0-9_-]{1,63}\.)+[a-z0-9-]{2,63}$/;
let engelSirasi = Promise.resolve(), engelZamani = 0;

function engelKurallariniYaz() {
  engelSirasi = engelSirasi.then(async () => {
    const [k, ayarlar] = await Promise.all([kumeleriYukle(), ayarlariAl()]);
    const alanlar = new Set();
    for (const kay of [...KAYNAKLAR, OZEL_KAYNAK]) {
      if (ayarlar.kapaliKaynaklar.includes(kay.kod)) continue;
      for (const h of k[kay.kod] || []) if (KURAL_ALANI.test(h)) alanlar.add(h);
    }
    await chrome.declarativeNetRequest.updateDynamicRules({
      removeRuleIds: [ENGEL_KURALI],
      addRules: alanlar.size ? [{
        id: ENGEL_KURALI, priority: 1, action: { type: "block" },
        condition: { requestDomains: [...alanlar], resourceTypes: ["main_frame"] },
      }] : [],
    });
  }).catch((e) => console.warn("engelleme kuralı yazılamadı:", e));
  return engelSirasi;
}

/** "Yine de devam et" denen adresler, oturum boyunca engelin dışında kalır */
async function izinKuraliniYaz() {
  const { izinli = [] } = await chrome.storage.session.get("izinli");
  const alanlar = izinli.filter((h) => KURAL_ALANI.test(h));
  await chrome.declarativeNetRequest.updateSessionRules({
    removeRuleIds: [IZIN_KURALI],
    addRules: alanlar.length ? [{
      id: IZIN_KURALI, priority: 2, action: { type: "allow" },
      condition: { requestDomains: alanlar, resourceTypes: ["main_frame"] },
    }] : [],
  });
}

chrome.storage.onChanged.addListener((degisen, alan) => {
  if (alan === "session" && degisen.izinli) izinKuraliniYaz();
  if (alan !== "local") return;
  const liste = Object.keys(degisen).some((a) => a.startsWith("liste_") || a === "ozel");
  const kapali = (d) => String(d?.kapaliKaynaklar ?? "");
  if (liste || (degisen.ayarlar && kapali(degisen.ayarlar.oldValue) !== kapali(degisen.ayarlar.newValue))) {
    clearTimeout(engelZamani);
    engelZamani = setTimeout(engelKurallariniYaz, 1000);
  }
});

// ---------------------------------------------------------------------------
// Özet sayfası için olay kaydı (yalnızca bu bilgisayarda tutulur)
// ---------------------------------------------------------------------------
let olaySirasi = Promise.resolve();
function olayKaydet(tur, host, sonuc) {
  olaySirasi = olaySirasi.then(async () => {
    const { olaylar = [] } = await chrome.storage.local.get("olaylar");
    const son = olaylar[olaylar.length - 1];
    if (son && son.tur === tur && son.host === host && Date.now() - son.zaman < 10e3) return;
    olaylar.push({ tur, host, sonuc, zaman: Date.now() });
    await chrome.storage.local.set({ olaylar: olaylar.slice(-500) });
  }).catch((e) => console.warn("olay kaydedilemedi:", e));
  return olaySirasi;
}

// ---------------------------------------------------------------------------
// Sayfa içi: şifre uyarısı ve link işaretleme (icerik.js)
// ---------------------------------------------------------------------------
const RISKLI = [SUPHELI, TEHLIKELI];
const sifreKaydedilen = new Set();

async function sayfaDurumu(gonderen) {
  const host = adrestenHost(gonderen?.url);
  if (!host || !(await ayarlariAl()).sifreUyari) return { uyar: false };
  const s = await kontrolEt(host);
  if (!RISKLI.includes(s.sonuc)) return { uyar: false };
  const anahtar = `${gonderen.tab?.id}|${host}`;
  if (!sifreKaydedilen.has(anahtar)) {
    sifreKaydedilen.add(anahtar);
    olayKaydet("sifre", host, s.sonuc);
  }
  return { uyar: true, host, sonuc: s.sonuc, neden: s.aciklama };
}

/**
 * Sayfadaki linkleri yalnızca genel listeler ve taklit tespitiyle kontrol eder.
 * İşaretleri sayfa da görebildiği için "Kendi Listem" ve "Güvendiğim siteler"
 * burada kullanılmaz ve açıklama gönderilmez.
 */
async function linkKontrol(adresler, gonderen) {
  if (!(await ayarlariAl()).linkIsaretle) return {};
  const sayfa = adrestenHost(gonderen?.url);
  const onbellek = new Map(), riskli = {};
  for (const adres of adresler.slice(0, 500)) {
    const host = adrestenHost(adres);
    if (!host || host === sayfa) continue;
    if (!onbellek.has(host)) onbellek.set(host, await kontrolEt(host, { kisisel: false }));
    const s = onbellek.get(host);
    if (RISKLI.includes(s.sonuc)) riskli[adres] = { sonuc: s.sonuc };
  }
  return riskli;
}

// ---------------------------------------------------------------------------
// İndirme uyarısı
// ---------------------------------------------------------------------------
async function indirmeKontrol(oge) {
  if (oge.state !== "in_progress" || !(await ayarlariAl()).indirmeUyari) return;
  let kotu = null;
  for (const adres of [oge.finalUrl || oge.url, oge.referrer]) {
    const host = adrestenHost(adres);
    if (!host) continue;
    const s = await kontrolEt(host);
    if (s.sonuc === TEHLIKELI) { kotu = s; break; }
    if (s.sonuc === SUPHELI) kotu ??= s;
  }
  if (!kotu) return;
  let durduruldu = false;
  if (kotu.sonuc === TEHLIKELI) {
    try { await chrome.downloads.pause(oge.id); durduruldu = true; } catch { /* çoktan bitmiş olabilir */ }
  }
  olayKaydet("indirme", kotu.host, kotu.sonuc);
  chrome.notifications.create(`indirme_${oge.id}`, {
    type: "basic",
    iconUrl: "simgeler/simge128.png",
    title: kotu.sonuc === TEHLIKELI ? "Tehlikeli siteden indirme" : "Şüpheli siteden indirme",
    message: `${kotu.host}: ${durduruldu ? "indirme duraklatıldı." : "indirilen dosyayı açmadan önce dikkat edin."}`,
    requireInteraction: true,
    ...(durduruldu ? { buttons: [{ title: "İndirmeyi iptal et" }, { title: "Yine de indir" }] } : {}),
  });
}

chrome.downloads.onCreated.addListener(indirmeKontrol);
chrome.notifications.onButtonClicked.addListener(async (kimlik, dugme) => {
  if (!kimlik.startsWith("indirme_")) return;
  const id = Number(kimlik.slice("indirme_".length));
  try { await (dugme === 0 ? chrome.downloads.cancel(id) : chrome.downloads.resume(id)); } catch { /* indirme artık yok */ }
  chrome.notifications.clear(kimlik);
});

// ---------------------------------------------------------------------------
// Sağ tık menüsü, kurulum, zamanlayıcı
// ---------------------------------------------------------------------------
function panelPenceresi(adres) {
  chrome.windows.create({
    url: chrome.runtime.getURL(`panel.html?u=${encodeURIComponent(adres)}`),
    type: "popup", width: 420, height: 640,
  });
}

// ---------------------------------------------------------------------------
// QR kod: görünen ekranın görüntüsü alınır ve burada okunur (dışarı gönderilmez)
// ---------------------------------------------------------------------------
/** Görüntüdeki QR kodun metni; alan verilmişse önce yalnızca o bölüme bakılır */
async function qrOku(veriAdresi, alan) {
  const resim = await createImageBitmap(await (await fetch(veriAdresi)).blob());
  const tamami = { x: 0, y: 0, en: resim.width, boy: resim.height };
  for (const a of alan ? [alan, tamami] : [tamami]) {
    const x = Math.max(0, Math.floor(a.x)), y = Math.max(0, Math.floor(a.y));
    const en = Math.min(resim.width - x, Math.ceil(a.en)), boy = Math.min(resim.height - y, Math.ceil(a.boy));
    if (en < 20 || boy < 20) continue;
    const tuval = new OffscreenCanvas(en, boy).getContext("2d");
    tuval.drawImage(resim, x, y, en, boy, 0, 0, en, boy);
    const kod = self.jsQR(tuval.getImageData(0, 0, en, boy).data, en, boy);
    if (kod?.data) return kod.data.trim();
  }
  return "";
}

async function qrKontrol(bilgi, sekme) {
  let metin = "", not = "";
  try {
    const goruntu = await chrome.tabs.captureVisibleTab(sekme.windowId, { format: "png" });
    let alan = null;
    if (bilgi.srcUrl) {   // resme sağ tıklandıysa yerini sayfadan öğren
      try { alan = await chrome.tabs.sendMessage(sekme.id, { tur: "resimYeri", adres: bilgi.srcUrl }); }
      catch { /* sayfada içerik betiği yok: tüm ekrana bakılır */ }
    }
    metin = await qrOku(goruntu, alan);
    if (!metin) not = "Ekranda okunabilen bir QR kod bulunamadı. Kodun tamamı görünür olsun, üzerine sağ tıklayıp tekrar deneyin.";
  } catch (e) {
    console.warn("QR okunamadı:", e);
    not = "Bu sayfanın görüntüsü alınamadı.";
  }
  if (metin && linkleriAyikla(metin).length) return panelPenceresi(metin);
  if (metin) {
    not = /^WIFI:/i.test(metin) ? "Bu QR kodda link yok: Wi-Fi bağlantı bilgisi içeriyor."
      : `Bu QR kodda link yok. İçeriği: ${metin.slice(0, 200)}`;
  }
  await chrome.storage.session.set({ qrNot: not });
  chrome.windows.create({ url: chrome.runtime.getURL("panel.html?qr=1"), type: "popup", width: 420, height: 640 });
}

chrome.contextMenus.onClicked.addListener((bilgi, sekme) => {
  if (bilgi.menuItemId === "qr") qrKontrol(bilgi, sekme);
  if (bilgi.menuItemId === "baglanti" && bilgi.linkUrl) panelPenceresi(bilgi.linkUrl);
  if (bilgi.menuItemId === "secim" && bilgi.selectionText) panelPenceresi(bilgi.selectionText.trim());
});

async function kur() {
  chrome.contextMenus.removeAll(() => {
    chrome.contextMenus.create({ id: "qr", title: "QR kodu kontrol et", contexts: ["page", "image", "link"] });
    chrome.contextMenus.create({ id: "baglanti", title: "Bu bağlantıyı kontrol et", contexts: ["link"] });
    chrome.contextMenus.create({ id: "secim", title: "Seçili metindeki linkleri kontrol et", contexts: ["selection"] });
  });
  await chrome.alarms.create("guncelle", { periodInMinutes: 60 });
  await engelKurallariniYaz(); // eldeki listelerle hemen; indirme bitince yenilenir
  listeleriGuncelle(false);
}

chrome.runtime.onInstalled.addListener((ayrinti) => {
  kur();
  if (ayrinti.reason === "install") chrome.tabs.create({ url: chrome.runtime.getURL("ayarlar.html?ilk=1") });
});
chrome.runtime.onStartup.addListener(kur);
chrome.alarms.onAlarm.addListener((a) => { if (a.name === "guncelle") listeleriGuncelle(false); });

// ---------------------------------------------------------------------------
// Sayfalardan gelen istekler
// ---------------------------------------------------------------------------
const ISLEYICILER = {
  kontrol: async ({ adres }) => kontrolEt(normalize(adres)),
  tamKontrol: async ({ adres, vt }) => tamKontrol(adres, { vt: vt !== false }),
  apiTest: async (m) => apiTest(m),
  yas: async ({ host }) => ((await ayarlariAl()).yasKontrolu ? alanYasi(host) : { kapali: true }),
  durum: async () => durumAl(),
  guncelle: async () => { await listeleriGuncelle(true); return durumAl(); },
  izinVer: async ({ host }) => {
    const { izinli = [] } = await chrome.storage.session.get("izinli");
    if (!izinli.includes(host)) izinli.push(host);
    await chrome.storage.session.set({ izinli });
    await izinKuraliniYaz(); // sayfa yeniden açılmadan önce izin yürürlükte olsun
    return true;
  },
  sayfaDurumu: async (_m, gonderen) => sayfaDurumu(gonderen),
  linkKontrol: async ({ adresler }, gonderen) => linkKontrol(adresler, gonderen),
  guvenEkle: async ({ host }) => {
    const { guvenilir = [] } = await chrome.storage.local.get("guvenilir");
    if (!guvenilir.includes(host)) guvenilir.push(host);
    await chrome.storage.local.set({ guvenilir });
    return true;
  },
  guvenCikar: async ({ host }) => {
    const { guvenilir = [] } = await chrome.storage.local.get("guvenilir");
    await chrome.storage.local.set({ guvenilir: guvenilir.filter((h) => h !== host) });
    return true;
  },
  ozelEkle: async ({ host }) => {
    const { ozel = [] } = await chrome.storage.local.get("ozel");
    if (!ozel.includes(host)) ozel.push(host);
    await chrome.storage.local.set({ ozel });
    return true;
  },
  ozelCikar: async ({ host }) => {
    const { ozel = [] } = await chrome.storage.local.get("ozel");
    await chrome.storage.local.set({ ozel: ozel.filter((h) => h !== host) });
    return true;
  },
};

chrome.runtime.onMessage.addListener((mesaj, gonderen, cevapla) => {
  const isle = ISLEYICILER[mesaj?.tur];
  if (!isle) return false;
  isle(mesaj, gonderen).then(cevapla, (e) => cevapla({ hata: String(e?.message || e) }));
  return true; // cevap eşzamansız gelecek
});
