// Gözcü – ortak kontrol mantığı
// Arka plan, panel, uyarı ve ayarlar sayfaları bu dosyayı kullanır.

export const ONBELLEK_SAAT = 24;      // listeler bu süreden eskiyse yenilenir
export const YENI_ALAN_GUN = 30;      // bundan genç alan adları "Şüpheli"

export const GUVENLI = "Güvenli";
export const SUPHELI = "Şüpheli";
export const TEHLIKELI = "Güvenli Değil";
export const HATA = "Bilinmiyor";
export const SIMGE = { [GUVENLI]: "✔", [SUPHELI]: "⚠", [TEHLIKELI]: "✖", [HATA]: "?" };

// USOM listesi artık Siber Güvenlik Başkanlığı'nın sayfalı API'sinden alınıyor.
export const USOM_API_TABANLARI = [
  "https://siberguvenlik.gov.tr/api/address/index",
  "https://www.usom.gov.tr/api/address/index",
];

export const KAYNAKLAR = [
  {
    kod: "usom", ad: "USOM", enAz: 1000,
    aciklama: "Türkiye Siber Güvenlik Başkanlığı (USOM) zararlı bağlantı listesi",
    adresler: [
      ...USOM_API_TABANLARI.map((url) => ({ bicim: "usom_api", url })),
      { bicim: "satir", url: "https://www.usom.gov.tr/url-list.txt" },
    ],
  },
  {
    kod: "urlhaus", ad: "URLhaus", enAz: 50,
    aciklama: "abuse.ch – zararlı yazılım dağıtan siteler",
    adresler: [
      { bicim: "hosts", url: "https://urlhaus.abuse.ch/downloads/hostfile/" },
      { bicim: "hosts", url: "https://malware-filter.gitlab.io/malware-filter/urlhaus-filter-hosts.txt" },
    ],
  },
  {
    kod: "openphish", ad: "OpenPhish", enAz: 20,
    aciklama: "Güncel oltalama bağlantıları. Kapalı gelir: openphish.com/terms.html şartları yalnızca kişisel kullanıma izin verir",
    adresler: [{ bicim: "satir", url: "https://openphish.com/feed.txt" }],
  },
  {
    kod: "phishingarmy", ad: "Phishing Army", enAz: 1000,
    aciklama: "Oltalama alan adları engelleme listesi",
    adresler: [{ bicim: "satir", url: "https://phishing.army/download/phishing_army_blocklist.txt" }],
  },
];
export const OZEL_KAYNAK = { kod: "ozel", ad: "Kendi Listem", aciklama: "Sizin eklediğiniz adresler" };

// Kısa link servisleri: yalnızca bu adreslere bağlanılarak gerçek hedef bulunur
// (manifest.json'daki host_permissions ile aynı liste olmalı)
export const KISALTICILAR = new Set([
  "bit.ly", "bitly.com", "j.mp", "tinyurl.com", "t.co", "goo.gl", "g.co", "ow.ly", "is.gd",
  "v.gd", "buff.ly", "cutt.ly", "rebrand.ly", "rb.gy", "t.ly", "tiny.cc", "shorturl.at",
  "s.id", "bl.ink", "lnkd.in", "short.io", "shorturl.gg", "u.to", "clck.ru", "qrco.de",
  "tr.ee", "surl.li", "shorter.me", "y2u.be", "youtu.be", "amzn.to", "amzn.eu", "fb.me",
  "trib.al", "dlvr.it", "ift.tt", "shor.by", "linkd.in", "kisa.link", "kisalink.com",
  "kutt.it", "urlz.fr", "2u.pw", "cli.re", "tiny.one", "rotf.lol", "pse.is", "1url.com",
]);

// Mesaj metninde uzantısız yazılmış adresleri tanımak için bilinen uzantılar
const TLDLER = new Set(`
com net org info biz xyz top site online shop store live link click club icu vip pw cc tk ml ga
cf gq ws me io co app dev ly gl at in ru su cn de uk eu us fr it es nl pl ro az kz ua by ir tr
mobi pro name tv fm am to sh gg la lt lv ee fi se no dk be ch li cz sk hu gr bg rs hr si ba mk
al cy pt ie is jp kr tw hk sg my id th vn ph au nz ca mx br ar cl pe za ng ke eg ma sa ae qa
work space website tech fun art blog cloud digital email family games global group host life
media network news one page plus run social solutions support today world zone buzz cam monster
rest bond cfd sbs quest bar cyou beauty lol mom ink wiki help win bid loan date download review
stream trade party racing science gdn zip mov ai lat bio center city company events guru market
money express agency cash promo sale deals delivery gift tips ltd inc tel asia studio design
academy software services expert team photo video tools systems codes casino bet poker
`.split(/\s+/).filter(Boolean));

export const SB_TURLERI = {
  MALWARE: "Zararlı yazılım",
  SOCIAL_ENGINEERING: "Oltalama / sosyal mühendislik",
  UNWANTED_SOFTWARE: "İstenmeyen yazılım",
  POTENTIALLY_HARMFUL_APPLICATION: "Zararlı uygulama",
};

// Listelerde bu adreslerin tamamı engellenmez (yalnızca içlerindeki tek bir sayfa zararlı olabilir)
const PAYLASIMLI = new Set([
  "localhost", "docs.google.com", "drive.google.com", "sites.google.com", "forms.gle",
  "google.com", "storage.googleapis.com", "firebasestorage.googleapis.com",
  "github.com", "raw.githubusercontent.com", "gitlab.com", "bitbucket.org",
  "dropbox.com", "dl.dropboxusercontent.com", "onedrive.live.com", "1drv.ms",
  "sharepoint.com", "bit.ly", "t.co", "tinyurl.com", "cutt.ly", "linktr.ee",
  "discord.com", "cdn.discordapp.com", "mediafire.com", "telegra.ph", "t.me", "wa.me",
  "ipfs.io", "youtube.com", "facebook.com", "instagram.com", "microsoft.com",
  "live.com", "office.com", "forms.office.com", "yandex.ru", "mail.ru",
  "blogspot.com", "wordpress.com", "wixsite.com", "weebly.com",
]);

// Sık taklit edilen markalar: [aranacak kelimeler, resmi alan adları]
export const MARKALAR = {
  "Garanti BBVA": [["garanti", "garantibbva"], ["garantibbva.com.tr", "garanti.com.tr", "garantibbva.com"]],
  "Ziraat Bankası": [["ziraat", "ziraatbank"], ["ziraatbank.com.tr", "ziraat.com.tr"]],
  "İş Bankası": [["isbank", "isbankasi", "iscep"], ["isbank.com.tr"]],
  "Akbank": [["akbank"], ["akbank.com", "akbank.com.tr"]],
  "Yapı Kredi": [["yapikredi"], ["yapikredi.com.tr"]],
  "Halkbank": [["halkbank"], ["halkbank.com.tr"]],
  "VakıfBank": [["vakifbank"], ["vakifbank.com.tr"]],
  "QNB / Enpara": [["qnbfinansbank", "finansbank", "enpara"], ["qnb.com.tr", "qnbfinansbank.com", "enpara.com", "finansbank.com.tr"]],
  "DenizBank": [["denizbank"], ["denizbank.com"]],
  "Papara": [["papara"], ["papara.com"]],
  "e-Devlet": [["edevlet", "turkiyegov"], ["turkiye.gov.tr"]],
  "PTT": [["ptt", "pttavm"], ["ptt.gov.tr", "pttavm.com"]],
  "Yurtiçi Kargo": [["yurticikargo"], ["yurticikargo.com"]],
  "Aras Kargo": [["araskargo"], ["araskargo.com.tr"]],
  "Trendyol": [["trendyol"], ["trendyol.com"]],
  "Hepsiburada": [["hepsiburada"], ["hepsiburada.com"]],
  "n11": [["n11"], ["n11.com"]],
  "Sahibinden": [["sahibinden"], ["sahibinden.com"]],
  "Getir": [["getir"], ["getir.com"]],
  "Yemeksepeti": [["yemeksepeti"], ["yemeksepeti.com"]],
  "Turkcell": [["turkcell"], ["turkcell.com.tr"]],
  "Vodafone": [["vodafone"], ["vodafone.com.tr", "vodafone.com"]],
  "Türk Telekom": [["turktelekom"], ["turktelekom.com.tr"]],
  "Instagram": [["instagram"], ["instagram.com", "cdninstagram.com"]],
  "WhatsApp": [["whatsapp"], ["whatsapp.com", "whatsapp.net"]],
  "Facebook": [["facebook"], ["facebook.com", "facebook.net", "fbcdn.net"]],
  "Netflix": [["netflix"], ["netflix.com", "netflix.net", "nflxvideo.net"]],
  "PayPal": [["paypal"], ["paypal.com", "paypal.me", "paypalobjects.com"]],
  "Apple / iCloud": [["icloud", "appleid"], ["apple.com", "icloud.com"]],
  "Binance": [["binance"], ["binance.com", "binance.tr"]],
  "Steam": [["steamcommunity", "steampowered"], ["steamcommunity.com", "steampowered.com", "steamstatic.com"]],
  "Epic Games": [["epicgames"], ["epicgames.com"]],
};
const RESMI = new Set(Object.values(MARKALAR).flatMap(([, r]) => r));
// Sıradan kelime olarak da geçen kısa adlar yalnızca tek başına geçtiğinde yakalanır
const TAM_ESLESME = new Set(["getir", "papara", "ptt", "n11", "enpara", "ziraat"]);
const KISITLI = [".gov.tr", ".edu.tr", ".k12.tr", ".bel.tr", ".pol.tr", ".tsk.tr", ".mil.tr", ".gov", ".mil", ".edu"];
const IKILI = new Set([
  "com.tr", "net.tr", "org.tr", "gov.tr", "edu.tr", "k12.tr", "bel.tr", "av.tr",
  "gen.tr", "biz.tr", "info.tr", "web.tr", "tv.tr", "pol.tr", "tsk.tr", "mil.tr",
  "co.uk", "org.uk", "ac.uk", "gov.uk", "com.au", "co.jp", "com.br", "co.za",
  "co.in", "com.cn", "com.ru", "com.ua", "com.az", "co.kr",
]);

// ---------------------------------------------------------------------------
// Alan adı yardımcıları
// ---------------------------------------------------------------------------
export const ipMi = (h) => /^\d{1,3}(\.\d{1,3}){3}$/.test(h);

/** 'https://www.Example.com/yol' -> 'example.com'  (Unicode adresler punycode'a çevrilir) */
export function normalize(metin) {
  let m = String(metin ?? "").trim().replace(/^["'<>()[\]]+|["'<>()[\]]+$/g, "").toLowerCase();
  if (!m || "#!;".includes(m[0])) return "";
  if (!m.includes("://")) m = "http://" + m;
  let h;
  try { h = new URL(m).hostname; } catch { return ""; }
  h = h.replace(/^\.+|\.+$/g, "");
  if (!h || h.startsWith("[")) return "";
  if (h.startsWith("www.")) h = h.slice(4);
  return h;
}

export function gecerliMi(h) {
  return /^(?=.{1,253}$)([a-z0-9_-]{1,63}\.)+[a-z0-9-]{2,63}$/.test(h) || ipMi(h);
}

/** Yerel ağ / özel adresler kontrol edilmez */
export function yerelMi(h) {
  return h === "localhost" || h.endsWith(".localhost") || h.endsWith(".local") ||
    /^(10\.|127\.|192\.168\.|169\.254\.|172\.(1[6-9]|2\d|3[01])\.)/.test(h) || !h.includes(".");
}

export function kokAlan(h) {
  if (ipMi(h)) return h;
  const p = h.split(".");
  if (p.length >= 3 && IKILI.has(p.slice(-2).join("."))) return p.slice(-3).join(".");
  return p.slice(-2).join(".");
}

// ---------------------------------------------------------------------------
// Metinden link ayıklama
// ---------------------------------------------------------------------------
const SEMALI = /(?:https?|hxxps?):\/\/[^\s<>"'`]+/gi;
const CIPLAK = /(?<![@\p{L}\p{N}_.\-/])((?:[\p{L}\p{N}](?:[\p{L}\p{N}-]){0,62}\.)+\p{L}[\p{L}\p{N}-]{1,62})(:\d{2,5})?(\/[^\s<>"'`]*)?/gu;
const SON_NOKTALAMA = /[.,;:!?)\]}'"»”’…]+$/u;

function savunmayiKaldir(metin) {
  return String(metin)
    .replace(/\[\s*(?:\.|dot|nokta)\s*\]|\(\s*(?:\.|dot|nokta)\s*\)|\{\.\}/gi, ".")
    .replace(/\bhxxp/gi, "http");
}

/** Kısa linklerde yolu da korur (bit.ly/abc), diğerlerinde yalnızca alan adı döner */
export function hedefYap(url) {
  const host = normalize(url);
  if (!host) return "";
  if (KISALTICILAR.has(host)) {
    try {
      const u = new URL(String(url).includes("://") ? String(url).trim() : "http://" + String(url).trim());
      const yol = u.pathname + u.search;
      if (yol.replace(/\//g, "")) return host + yol;
    } catch { /* yok say */ }
  }
  return host;
}

export const kisaLinkMi = (hedef) => {
  const h = String(hedef);
  return KISALTICILAR.has(normalize(h)) && /\/[^/\s]/.test(h.replace(/^[a-z]+:\/\//i, ""));
};

/** SMS / e-posta gibi serbest metindeki bağlantılar (sıra korunur, tekrarlar atılır) */
export function linkleriAyikla(metin) {
  const m = savunmayiKaldir(metin);
  const bulunan = [], dolu = [];
  for (const e of m.matchAll(SEMALI)) {
    bulunan.push([e.index, e[0].replace(SON_NOKTALAMA, "")]);
    dolu.push([e.index, e.index + e[0].length]);
  }
  for (const e of m.matchAll(CIPLAK)) {
    if (dolu.some(([b, s]) => e.index >= b && e.index < s)) continue;
    const alan = e[1].toLowerCase();
    if (!TLDLER.has(alan.split(".").pop()) && !alan.startsWith("www.")) continue;
    bulunan.push([e.index, e[0].replace(SON_NOKTALAMA, "")]);
  }
  const sonuc = [], gorulen = new Set();
  for (const [, url] of bulunan.sort((a, b) => a[0] - b[0])) {
    const h = hedefYap(url);
    if (h && !gorulen.has(h) && gecerliMi(normalize(h))) { gorulen.add(h); sonuc.push(h); }
  }
  return sonuc;
}

/** Giriş kutusu: yalnızca adreslerden oluşuyorsa liste say, değilse metinden ayıkla */
export function metindenHostlar(metin) {
  const parcalar = String(metin).trim().split(/[,\s;|]+/).filter((p) => p && !p.startsWith("#"));
  const listeMi = parcalar.length && parcalar.every((p) => p.includes(".") && gecerliMi(normalize(p)));
  if (!listeMi) {
    const b = linkleriAyikla(metin);
    if (b.length) return b;
  }
  const sonuc = [], gorulen = new Set();
  for (const p of parcalar) {
    const h = hedefYap(p);
    if (h && !gorulen.has(h)) { gorulen.add(h); sonuc.push(h); }
  }
  return sonuc;
}

// --- Punycode çözme (RFC 3492): 'xn--...' -> görünen Unicode hali -----------
function punycodeCoz(girdi) {
  const base = 36, tMin = 1, tMax = 26, skew = 38, damp = 700;
  const uyarla = (delta, sayi, ilk) => {
    delta = ilk ? Math.floor(delta / damp) : delta >> 1;
    delta += Math.floor(delta / sayi);
    let k = 0;
    while (delta > ((base - tMin) * tMax) >> 1) { delta = Math.floor(delta / (base - tMin)); k += base; }
    return k + Math.floor(((base - tMin + 1) * delta) / (delta + skew));
  };
  const cikti = [];
  let n = 128, bias = 72, i = 0;
  const ayrac = girdi.lastIndexOf("-");
  for (let j = 0; j < Math.max(ayrac, 0); j++) cikti.push(girdi.charCodeAt(j));
  for (let idx = ayrac > 0 ? ayrac + 1 : 0; idx < girdi.length;) {
    const eski = i;
    for (let w = 1, k = base; ; k += base) {
      if (idx >= girdi.length) throw new Error("geçersiz punycode");
      const c = girdi.charCodeAt(idx++);
      const rakam = c >= 48 && c <= 57 ? c - 22 : c >= 65 && c <= 90 ? c - 65 : c >= 97 && c <= 122 ? c - 97 : base;
      if (rakam >= base) throw new Error("geçersiz punycode");
      i += rakam * w;
      const t = k <= bias ? tMin : k >= bias + tMax ? tMax : k - bias;
      if (rakam < t) break;
      w *= base - t;
    }
    bias = uyarla(i - eski, cikti.length + 1, eski === 0);
    n += Math.floor(i / (cikti.length + 1));
    i %= cikti.length + 1;
    cikti.splice(i++, 0, n);
  }
  return String.fromCodePoint(...cikti);
}

export function idnCoz(h) {
  return h.split(".").map((e) => {
    if (!e.startsWith("xn--")) return e;
    try { return punycodeCoz(e.slice(4)); } catch { return e; }
  }).join(".");
}

// ---------------------------------------------------------------------------
// Taklit (benzer alan adı) tespiti
// ---------------------------------------------------------------------------
const BENZER_HARF = {
  "ı": "i", "ö": "o", "ü": "u", "ç": "c", "ş": "s", "ğ": "g", "â": "a", "î": "i", "û": "u",
  "а": "a", "е": "e", "о": "o", "р": "p", "с": "c", "у": "y", "х": "x", "і": "i",
  "ј": "j", "ԁ": "d", "һ": "h", "ѕ": "s", "ԛ": "q", "ԝ": "w", "ɡ": "g", "ο": "o",
  "α": "a", "ν": "v", "τ": "t", "ρ": "p", "ε": "e", "κ": "k", "ι": "i",
  "0": "o", "3": "e", "4": "a", "5": "s", "7": "t", "8": "b", "$": "s", "@": "a",
};

function varyantlar(metin) {
  const temel = [...metin].map((c) => BENZER_HARF[c] ?? c).join("");
  const s = new Set([metin, temel.replaceAll("1", "l"), temel.replaceAll("1", "i")]);
  for (const v of [...s]) s.add(v.replaceAll("rn", "m").replaceAll("vv", "w"));
  return s;
}

const ALFABELER = ["Latin", "Cyrillic", "Greek", "Armenian", "Arabic", "Hebrew", "Han", "Hangul", "Thai"];
function alfabeSayisi(metin) {
  const bulunan = new Set();
  for (const c of metin) {
    if (!/\p{L}/u.test(c)) continue;
    bulunan.add(ALFABELER.find((a) => new RegExp(`\\p{Script=${a}}`, "u").test(c)) ?? "Diger");
  }
  return bulunan.size;
}

function levenshtein(a, b) {
  if (Math.abs(a.length - b.length) > 2) return 99;
  let onceki = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const simdiki = [i];
    for (let j = 1; j <= b.length; j++) {
      simdiki.push(Math.min(onceki[j] + 1, simdiki[j - 1] + 1, onceki[j - 1] + (a[i - 1] !== b[j - 1] ? 1 : 0)));
    }
    onceki = simdiki;
  }
  return onceki[b.length];
}

export function benzerlikUyarilari(host) {
  if (ipMi(host)) return [];
  const kok = kokAlan(host);
  if (RESMI.has(kok) || KISITLI.some((s) => kok.endsWith(s))) return [];

  const uyarilar = [];
  const gorunen = idnCoz(host);
  if (gorunen !== host && alfabeSayisi(gorunen) > 1) {
    uyarilar.push("Farklı alfabelerden harfler karışık kullanılmış (sahte harf hilesi olabilir)");
  }
  const kokG = idnCoz(kok);
  const sonekUz = kokG.includes(".") ? kokG.split(".").slice(1).join(".").length + 1 : 0;
  const govde = sonekUz ? gorunen.slice(0, -sonekUz) : gorunen;   // uzantısız kısım
  const ana = kokG.split(".")[0];                                // asıl ad

  const bulunan = new Set();
  // 1) Marka adını içeriyor mu?
  for (const v of varyantlar(govde)) {
    const jetonlar = new Set();
    for (const etiket of v.split(".")) {
      jetonlar.add(etiket.replace(/[-_]/g, ""));
      etiket.split(/[-_]/).filter(Boolean).forEach((t) => jetonlar.add(t));
    }
    for (const [marka, [kelimeler, resmi]] of Object.entries(MARKALAR)) {
      if (bulunan.has(marka)) continue;
      for (const kw of kelimeler) {
        const onekOlur = kw.length >= 5 && !TAM_ESLESME.has(kw);
        if ([...jetonlar].some((t) => t === kw || (onekOlur && t.startsWith(kw)))) {
          bulunan.add(marka);
          uyarilar.push(`“${marka}” adını kullanıyor ama resmi adresi değil (resmi: ${resmi[0]})`);
          break;
        }
      }
    }
  }
  // 2) Resmi adrese çok mu benziyor?
  for (const [marka, [, resmi]] of Object.entries(MARKALAR)) {
    if (bulunan.has(marka)) continue;
    dis: for (const r of resmi) {
      const rm = r.split(".")[0];
      if (rm.length < 6) continue;
      const esik = rm.length < 9 ? 1 : 2;
      for (const v of varyantlar(ana)) {
        if (v === rm && ana !== rm) {
          uyarilar.push(`Benzer görünen karakterlerle ${r} taklit ediliyor`);
        } else {
          const d = levenshtein(v, rm);
          if (d < 1 || d > esik) continue;
          uyarilar.push(`${r} adresine çok benziyor (harf hilesi olabilir)`);
        }
        bulunan.add(marka);
        break dis;
      }
    }
  }
  return uyarilar;
}

// ---------------------------------------------------------------------------
// Risk puanı (0-100): listede kayıtlı 90-100, yalnızca uyarı en fazla 89
// ---------------------------------------------------------------------------
const UYARI_PUANLARI = [
  ["taklit ediliyor", 50],
  ["Farklı alfabelerden", 40],
  ["resmi adresi değil", 40],
  ["çok benziyor", 40],
  ["Alan adı çok yeni", 30],
  ["VirusTotal", 30],
  ["Kısa link çözülemedi", 20],
];

export function riskPuani(listeler, uyarilar) {
  if (listeler.length) return Math.min(90 + 5 * (listeler.length - 1), 100);
  const toplam = uyarilar.reduce((t, u) => t + (UYARI_PUANLARI.find(([ifade]) => u.includes(ifade))?.[1] ?? 20), 0);
  return Math.min(toplam, 89);
}

// ---------------------------------------------------------------------------
// Liste ayrıştırma ve arama
// ---------------------------------------------------------------------------
export function webSayfasiMi(metin) {
  const bas = metin.slice(0, 3000).toLowerCase();
  return bas.includes("<html") || bas.includes("<!doctype") || bas.includes("<head");
}

export function satirlariCoz(satirlar, hostsBicimi = false) {
  const kume = new Set();
  for (let s of satirlar) {
    s = String(s).trim();
    if (!s || "#!;".includes(s[0])) continue;
    if (hostsBicimi) { const p = s.split(/\s+/); s = p[p.length - 1]; }
    const h = normalize(s);
    if (h && !PAYLASIMLI.has(h) && !h.startsWith("127.") && h !== "0.0.0.0") kume.add(h);
  }
  return kume;
}

/** Host ya da üst alan adlarından kümede olanı döndürür */
export function kumedeAra(kume, host) {
  if (!kume || !kume.size) return null;
  const p = host.split(".");
  for (let i = 0; i < p.length - 1; i++) {
    const aday = p.slice(i).join(".");
    if (kume.has(aday)) return aday;
  }
  return kume.has(host) ? host : null;
}

// ---------------------------------------------------------------------------
// Biçimlendirme
// ---------------------------------------------------------------------------
export const sayi = (n) => Number(n).toLocaleString("tr-TR");

export function yasMetni(gun) {
  if (gun < 1) return "bugün";
  if (gun < 60) return `${gun} gün`;
  if (gun < 365) return `${Math.floor(gun / 30)} ay`;
  const yil = Math.floor(gun / 365), ay = Math.floor((gun % 365) / 30);
  return `${yil} yıl` + (ay && yil < 5 ? ` ${ay} ay` : "");
}

export function oncesi(zaman) {
  const dk = Math.round((Date.now() - zaman) / 60000);
  if (dk < 1) return "az önce";
  if (dk < 60) return `${dk} dk önce`;
  const sa = Math.round(dk / 60);
  return sa < 48 ? `${sa} saat önce` : `${Math.round(sa / 24)} gün önce`;
}
