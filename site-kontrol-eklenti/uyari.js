import { SUPHELI, normalize } from "./ortak.js";

const $ = (id) => document.getElementById(id);
const hedef = new URLSearchParams(location.search).get("u") || "";
const host = normalize(hedef);

$("adres").textContent = hedef || "(adres yok)";

(async () => {
  const s = await chrome.runtime.sendMessage({ tur: "kontrol", adres: host });
  if (s?.gorunen && s.gorunen !== s.host) $("gorunen").textContent = `Görünen hali: ${s.gorunen}`;

  const neden = [];
  if (s?.bulunan?.length) {
    neden.push("Şu tehdit listelerinde kayıtlı: " + s.bulunan
      .map((b) => b.eslesen === s.host ? b.ad : `${b.ad} (üst alan adı ${b.eslesen})`).join(", ") + ".");
  }
  (s?.uyarilar || []).forEach((u) => neden.push(u + "."));
  if (s?.puan != null) neden.push(`Risk puanı: ${s.puan} / 100`);
  $("neden").replaceChildren(...neden.map((n) => Object.assign(document.createElement("div"), { textContent: n })));

  if (s?.sonuc === SUPHELI) {
    document.body.className = "supheli";
    $("simge").textContent = "!";
    $("baslik").textContent = "Bu site şüpheli görünüyor";
    document.title = "Uyarı: Şüpheli site";
    $("guvenBtn").classList.remove("gizli");
  } else {
    document.body.className = "tehlikeli";
  }
})();

$("donBtn").onclick = async () => {
  const sekme = await chrome.tabs.getCurrent();
  // Geçmişte güvenli bir sayfa varsa oraya, yoksa yeni sekme sayfasına
  if (history.length > 1) {
    history.back();
    setTimeout(() => chrome.tabs.update(sekme.id, { url: "chrome://newtab/" }), 400);
  } else {
    chrome.tabs.update(sekme.id, { url: "chrome://newtab/" });
  }
};

$("guvenBtn").onclick = async () => {
  if (!confirm(`${host} güvenilir siteler listenize eklensin mi? Bu site için bir daha uyarı gösterilmez.`)) return;
  await chrome.runtime.sendMessage({ tur: "guvenEkle", host });
  location.replace(hedef);
};

$("devamBtn").onclick = async () => {
  if (!confirm(`${host} adresini bu oturum boyunca açmaya izin verilsin mi?`)) return;
  await chrome.runtime.sendMessage({ tur: "izinVer", host });
  location.replace(hedef);
};
