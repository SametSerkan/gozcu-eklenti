// Gözcü – sayfa içi
// 1) Riskli sitede şifre alanı varsa uyarı şeridi  2) Riskli linklerin yanına işaret
// Şifre ya da sayfa metni okunmaz; arka plana yalnızca link adresleri gönderilir.

(() => {
  const gonder = async (mesaj) => {
    try { return await chrome.runtime.sendMessage(mesaj); } catch { return null; } // eklenti yenilenmiş olabilir
  };

  // --- Şifre uyarısı ----------------------------------------------------------
  let soruldu = false;
  async function sifreKontrol() {
    if (soruldu || !document.querySelector('input[type="password"]')) return;
    soruldu = true;
    const d = await gonder({ tur: "sayfaDurumu" });
    if (d?.uyar) seritGoster(d);
  }

  function seritGoster(d) {
    const kap = document.createElement("div");
    const golge = kap.attachShadow({ mode: "closed" });
    golge.innerHTML = `
      <style>
        div { position: fixed; top: 0; left: 0; right: 0; z-index: 2147483647; display: flex; gap: 12px;
              align-items: center; justify-content: center; padding: 12px 16px; color: #fff;
              font: 600 15px/1.4 "Segoe UI", system-ui, sans-serif; box-shadow: 0 4px 14px rgba(0,0,0,.35); }
        button { font: inherit; background: transparent; color: #fff; border: 1px solid #fff;
                 border-radius: 6px; padding: 3px 10px; cursor: pointer; }
      </style>
      <div role="alert"><span></span><button type="button">Kapat</button></div>`;
    const serit = golge.querySelector("div");
    serit.style.background = d.sonuc === "Şüpheli" ? "#8a5a00" : "#b3261e";
    golge.querySelector("span").textContent =
      `⚠ Dikkat: ${d.host} ${d.sonuc === "Şüpheli" ? "şüpheli" : "tehlikeli"} görünüyor. ` +
      `Şifrenizi yazmadan önce adresi kontrol edin. (${d.neden})`;
    golge.querySelector("button").onclick = () => kap.remove();
    document.documentElement.append(kap);
  }

  // --- Link işaretleme --------------------------------------------------------
  const islenen = new WeakMap(); // link -> { adres, isaret }

  async function linkleriTara() {
    const yeni = [];
    for (const a of document.querySelectorAll("a[href]")) {
      if (!/^https?:/i.test(a.href) || islenen.get(a)?.adres === a.href) continue;
      islenen.get(a)?.isaret?.remove();
      islenen.set(a, { adres: a.href });
      yeni.push(a);
      if (yeni.length === 500) { planla(); break; }
    }
    if (!yeni.length) return;
    const riskli = await gonder({ tur: "linkKontrol", adresler: [...new Set(yeni.map((a) => a.href))] });
    if (!riskli) return;
    for (const a of yeni) {
      const r = riskli[a.href];
      if (!r) continue;
      const isaret = document.createElement("span");
      isaret.textContent = "⚠";
      isaret.title = `${r.sonuc} – ayrıntı için linke sağ tıklayıp kontrol edin`;
      isaret.style.cssText = "all:initial;display:inline-block;margin-left:3px;padding:0 4px;border-radius:4px;" +
        "font:700 12px/16px sans-serif;color:#fff;cursor:help;background:" +
        (r.sonuc === "Şüpheli" ? "#b07800" : "#c62828");
      a.after(isaret);
      islenen.get(a).isaret = isaret;
    }
  }

  // --- QR: sağ tıklanan resmin ekrandaki yeri ---------------------------------
  chrome.runtime.onMessage?.addListener((m, _gonderen, cevapla) => {
    if (m?.tur !== "resimYeri") return;
    const resim = [...document.images].find((r) => r.currentSrc === m.adres || r.src === m.adres);
    if (!resim) return cevapla(null);
    const k = resim.getBoundingClientRect(), oran = window.devicePixelRatio, pay = 12;
    cevapla({ x: (k.left - pay) * oran, y: (k.top - pay) * oran, en: (k.width + 2 * pay) * oran, boy: (k.height + 2 * pay) * oran });
  });

  // --- Sonradan eklenen içerik (webmail vb.) ----------------------------------
  let zamanlayici = 0;
  function planla() {
    if (zamanlayici) return;
    zamanlayici = setTimeout(() => { zamanlayici = 0; sifreKontrol(); linkleriTara(); }, 800);
  }
  new MutationObserver(planla).observe(document.documentElement, {
    childList: true, subtree: true, attributes: true, attributeFilter: ["href", "type"],
  });
  sifreKontrol();
  linkleriTara();
})();
