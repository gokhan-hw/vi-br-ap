/* =====================================================================
   Benim Viski Barım — hepsiviski.com
   Static, vanilla JS. No backend. GitHub Pages friendly.
   ===================================================================== */

(() => {
  "use strict";

  const STORAGE_KEY = "benim-viski-barim:v1";
  const BRAND = "hepsiviski.com/bar";

  /* ---------- i18n ---------- */
  const LANG_KEY = "benim-viski-barim:lang:v1";
  let lang = "tr";
  const THEME_KEY = "benim-viski-barim:theme:v1";
  let storyTheme = "dark";   // story poster background: dark | light
  const I18N = {
    tr: {
      intro_title: "Kendi viski<br>barını oluştur.",
      intro_sub: "Sahip olduğun viskileri ekle; otomatik istatistiklerle premium bir Instagram Story görseli üret ve paylaş.",
      add_group: "Viski Ekle",
      add_manual_title: "Elle ekle",
      m_name: "İsim", m_country: "Ülke", m_region: "Bölge", m_style: "Stil",
      m_name_ph: "Viski adı", m_country_ph: "İskoçya",
      m_add: "Barıma ekle", m_cancel: "Vazgeç",
      bar_group: "Barım", clear: "Temizle",
      empty: "Henüz viski eklemedin. Yukarıdan arayıp ekle.",
      summary_group: "Barımın Özeti",
      generate: "Story oluştur",
      modal_back: "Geri", modal_preview: "Önizleme", modal_download: "PNG indir",
      theme_dark: "Koyu", theme_light: "Açık",
      res_add: "Barımda var", res_added: "Eklendi ✓",
      no_results: "Bulunamadı. + ile elle ekleyebilirsin.",
      st_countries: "Ülkeler", st_style: "Favori tarzım", st_whisky: "Favori viskim", st_total: "Toplam şişe",
      toast_added: "Barına eklendi", toast_png: "PNG indirildi", toast_err: "Bir sorun oluştu, tekrar dene",
      toast_lib: "Export kütüphanesi yüklenemedi", preparing: "Hazırlanıyor…",
      story_eyebrow: "Benim Viski Barım", story_title: "Koleksiyonum",
      story_cta: "Sen de kendi viski barını oluştur."
    },
    en: {
      intro_title: "Build your own<br>whisky bar.",
      intro_sub: "Add the whiskies you own; generate and share a premium Instagram Story with automatic stats.",
      add_group: "Add Whisky",
      add_manual_title: "Add manually",
      m_name: "Name", m_country: "Country", m_region: "Region", m_style: "Style",
      m_name_ph: "Whisky name", m_country_ph: "Scotland",
      m_add: "Add to bar", m_cancel: "Cancel",
      bar_group: "My Bar", clear: "Clear",
      empty: "No whiskies yet — search above to add.",
      summary_group: "Bar Summary",
      generate: "Create Story",
      modal_back: "Back", modal_preview: "Preview", modal_download: "Download PNG",
      theme_dark: "Dark", theme_light: "Light",
      res_add: "Add to bar", res_added: "Added ✓",
      no_results: "No results. Use + to add manually.",
      st_countries: "Countries", st_style: "Favorite Style", st_whisky: "Favorite Whisky", st_total: "Total Bottles",
      toast_added: "Added to your bar", toast_png: "PNG downloaded", toast_err: "Something went wrong, try again",
      toast_lib: "Export library failed to load", preparing: "Preparing…",
      story_eyebrow: "My Whisky Bar", story_title: "My Collection",
      story_cta: "Build your own whisky bar, too."
    }
  };
  const t = (k) => (I18N[lang] && I18N[lang][k]) || I18N.tr[k] || k;

  /* ---------- modular image provider stub (add a real source later) ---
     A future provider just needs: async getImage(whisky) -> url | null.
     Keep it null-safe; the MVP is intentionally text-only.            */
  const ImageProvider = {
    enabled: false,
    async getImage(/* whisky */) { return null; }
  };

  /* ---------- state ---------- */
  let CATALOG = [];          // all whiskies from whiskies.json + manual
  let selected = [];         // array of whisky objects (the user's bar)
  let favoriteId = null;     // user-starred "favori viskim"
  const FAV_KEY = "benim-viski-barim:fav:v1";

  /* ---------- dom ---------- */
  const $ = (s) => document.querySelector(s);
  const el = {
    search: $("#search-input"),
    results: $("#results"),
    manualToggle: $("#manual-toggle"),
    manualForm: $("#manual-form"),
    manualCancel: $("#manual-cancel"),
    selectedList: $("#selected-list"),
    selectedCount: $("#selected-count"),
    emptyBar: $("#empty-bar"),
    clearBtn: $("#clear-btn"),
    statsPanel: $("#stats-panel"),
    statsGrid: $("#stats-grid"),
    generateBtn: $("#generate-btn"),
    modal: $("#story-modal"),
    modalClose: $("#modal-close"),
    downloadBtn: $("#download-btn"),
    storyCanvas: $("#story-canvas"),
    scaler: $("#stage-scaler"),
    langSwitch: $("#lang-switch"),
    themeSwitch: $("#theme-switch"),
    toast: $("#toast")
  };

  /* =========================================================
     DATA
     ========================================================= */
  async function loadCatalog() {
    try {
      const res = await fetch("whiskies.json", { cache: "no-cache" });
      if (!res.ok) throw new Error(res.status);
      CATALOG = await res.json();
    } catch (e) {
      console.warn("whiskies.json yüklenemedi, gömülü örnek kullanılıyor.", e);
      CATALOG = FALLBACK_DATA.slice();
    }
  }

  function loadSelected() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) selected = JSON.parse(raw) || [];
    } catch { selected = []; }
  }

  function saveSelected() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(selected)); } catch {}
    try { localStorage.setItem(FAV_KEY, favoriteId || ""); } catch {}
  }

  function loadFavorite() {
    try { favoriteId = localStorage.getItem(FAV_KEY) || null; } catch { favoriteId = null; }
  }

  const isSelected = (id) => selected.some((w) => w.id === id);

  /* Geniş tip (sayım bunun üzerinden yapılır → 5 single malt > 3 bourbon) */
  function typeOf(w) {
    const s = w.style || "";
    if (/Single Malt/i.test(s)) return "Single Malt";
    if (/Blended Malt/i.test(s)) return "Blended Malt";
    if (/Tennessee/i.test(s)) return "Tennessee Whiskey";
    if (/Bourbon/i.test(s)) return "Bourbon";
    if (/Rye/i.test(s)) return "Rye";
    if (/Pot Still/i.test(s)) return "Single Pot Still";
    if (/Single Grain/i.test(s)) return "Single Grain";
    if (/Blended/i.test(s)) return "Blended";
    return s || "Whisky";
  }

  /* ülke → bayrak emoji (kullanıcının cihazında PNG'ye render edilir) */
  const FLAG = {
    "İskoçya": "🏴󠁧󠁢󠁳󠁣󠁴󠁿", "İngiltere": "🏴󠁧󠁢󠁥󠁮󠁧󠁿", "Galler": "🏴󠁧󠁢󠁷󠁬󠁳󠁿",
    "İrlanda": "🇮🇪", "ABD": "🇺🇸", "Japonya": "🇯🇵", "Hindistan": "🇮🇳", "Kanada": "🇨🇦",
    "Tayvan": "🇹🇼", "İsveç": "🇸🇪", "Finlandiya": "🇫🇮", "Almanya": "🇩🇪", "Hollanda": "🇳🇱",
    "Fransa": "🇫🇷", "İsviçre": "🇨🇭", "İtalya": "🇮🇹", "Danimarka": "🇩🇰", "Avustralya": "🇦🇺",
    "Norveç": "🇳🇴", "İzlanda": "🇮🇸", "Çin": "🇨🇳"
  };

  const ORIGIN_ADJ = {
    "İskoçya": "Scotch", "Japonya": "Japanese", "Hindistan": "Indian", "İrlanda": "Irish",
    "ABD": "American", "Kanada": "Canadian", "Tayvan": "Taiwanese", "İngiltere": "English",
    "Galler": "Welsh", "İsveç": "Swedish", "Finlandiya": "Finnish", "Almanya": "German",
    "Hollanda": "Dutch", "Fransa": "French", "İsviçre": "Swiss", "İtalya": "Italian",
    "Danimarka": "Danish", "Avustralya": "Australian",
    "Norveç": "Norwegian", "İzlanda": "Icelandic", "Çin": "Chinese"
  };

  /* Tipi baskın köken ile etiketle → "Single Malt Scotch", "Japanese Single Malt", "Bourbon"… */
  function labelFor(type, country) {
    const adj = ORIGIN_ADJ[country] || "";
    switch (type) {
      case "Single Malt":
        return country === "İskoçya" ? "Single Malt Scotch" : `${adj} Single Malt`.trim();
      case "Blended Malt":
        return country === "İskoçya" ? "Blended Malt Scotch" : `${adj} Blended Malt`.trim();
      case "Blended":
        return country === "İskoçya" ? "Blended Scotch" : `${adj} Blended Whisky`.trim();
      case "Single Grain":
        return country === "İskoçya" ? "Single Grain Scotch" : `${adj} Single Grain`.trim();
      case "Single Pot Still":
        return "Irish Single Pot Still";
      case "Bourbon":
        return "Bourbon";
      case "Tennessee Whiskey":
        return "Tennessee Whiskey";
      case "Rye":
        return "Rye Whiskey";
      default:
        return adj ? `${adj} ${type}`.trim() : type;
    }
  }

  /* =========================================================
     SEARCH + RESULTS
     ========================================================= */
  function normalize(s) {
    return (s || "")
      .toLocaleLowerCase("tr")
      .replace(/ı/g, "i").replace(/ş/g, "s").replace(/ğ/g, "g")
      .replace(/ü/g, "u").replace(/ö/g, "o").replace(/ç/g, "c");
  }

  function renderResults() {
    const q = normalize(el.search.value.trim());
    let list;
    if (!q) {
      list = CATALOG.slice(0, 8);
    } else {
      list = CATALOG.filter((w) =>
        normalize(w.name).includes(q) ||
        normalize(w.brand).includes(q) ||
        normalize(w.region).includes(q) ||
        normalize(w.country).includes(q) ||
        normalize(w.style).includes(q)
      ).slice(0, 30);
    }

    if (list.length === 0) {
      el.results.innerHTML =
        `<div class="no-results">${t("no_results")}</div>`;
      return;
    }

    el.results.innerHTML = list.map((w) => {
      const added = isSelected(w.id);
      return `
        <div class="result">
          <div class="result-info">
            <div class="result-name">${esc(w.name)}</div>
            <div class="result-meta">${esc(w.region || w.country)}<span class="dot">·</span>${esc(w.style)}</div>
          </div>
          <button class="add-btn ${added ? "added" : ""}" data-id="${esc(w.id)}">
            ${added ? t("res_added") : t("res_add")}
          </button>
        </div>`;
    }).join("");
  }

  el.results.addEventListener("click", (e) => {
    const btn = e.target.closest(".add-btn");
    if (!btn) return;
    const w = CATALOG.find((x) => x.id === btn.dataset.id);
    if (!w) return;
    if (isSelected(w.id)) removeWhisky(w.id);
    else addWhisky(w);
    renderResults();
  });

  /* =========================================================
     ADD / REMOVE
     ========================================================= */
  function addWhisky(w) {
    if (isSelected(w.id)) return;
    selected.push(w);
    saveSelected();
    renderSelected();
    renderStats();
    updateGenerate();
  }

  function removeWhisky(id) {
    selected = selected.filter((w) => w.id !== id);
    if (favoriteId === id) favoriteId = null;
    saveSelected();
    renderSelected();
    renderStats();
    renderResults();
    updateGenerate();
  }

  function renderSelected() {
    el.selectedCount.textContent = selected.length;
    el.emptyBar.hidden = selected.length > 0;
    el.clearBtn.hidden = selected.length === 0;

    el.selectedList.innerHTML = selected.map((w) => {
      const fav = favoriteId === w.id;
      return `
      <div class="chip ${fav ? "is-fav" : ""}">
        <button class="chip-fav ${fav ? "on" : ""}" data-fav="${esc(w.id)}" aria-label="Favori viskim" title="Favori viskim">${fav ? "★" : "☆"}</button>
        <div class="chip-info">
          <div class="chip-name">${esc(w.name)}</div>
          <div class="chip-meta">${esc(w.region || w.country)}<span class="dot">·</span>${esc(w.style)}</div>
        </div>
        <button class="chip-remove" data-id="${esc(w.id)}" aria-label="Kaldır">×</button>
      </div>`;
    }).join("");
  }

  el.selectedList.addEventListener("click", (e) => {
    const rm = e.target.closest(".chip-remove");
    if (rm) { removeWhisky(rm.dataset.id); return; }
    const fv = e.target.closest(".chip-fav");
    if (fv) {
      favoriteId = (favoriteId === fv.dataset.fav) ? null : fv.dataset.fav;
      saveSelected();
      renderSelected();
      renderStats();
    }
  });

  el.clearBtn.addEventListener("click", () => {
    selected = [];
    saveSelected();
    renderSelected(); renderStats(); renderResults(); updateGenerate();
  });

  /* =========================================================
     MANUAL ADD
     ========================================================= */
  el.manualToggle.addEventListener("click", () => {
    el.manualForm.hidden = !el.manualForm.hidden;
    el.manualToggle.classList.toggle("open", !el.manualForm.hidden);
    if (!el.manualForm.hidden) {
      const nameField = el.manualForm.querySelector('[name="name"]');
      // aratırken yazılan metni isim alanına taşı
      const typed = el.search.value.trim();
      if (typed) nameField.value = typed;
      nameField.focus();
    }
  });
  el.manualCancel.addEventListener("click", () => {
    el.manualForm.hidden = true;
    el.manualToggle.classList.remove("open");
    el.manualForm.reset();
  });

  el.manualForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const fd = new FormData(el.manualForm);
    const name = (fd.get("name") || "").toString().trim();
    if (!name) return;
    const w = {
      id: "manual-" + Date.now().toString(36),
      name,
      brand: name,
      country: (fd.get("country") || "").toString().trim() || "—",
      region: (fd.get("region") || "").toString().trim() || "",
      style: (fd.get("style") || "").toString().trim() || "Diğer",
      abv: null,
      image_url: "",
      manual: true
    };
    CATALOG.unshift(w);
    addWhisky(w);
    el.manualForm.reset();
    el.manualForm.hidden = true;
    el.manualToggle.classList.remove("open");
    toast(t("toast_added"));
  });

  /* =========================================================
     STATS
     ========================================================= */
  function computeStats(bar) {
    const total = bar.length;
    // country breakdown as percentages, sorted desc
    const cc = {};
    bar.forEach((w) => { const c = w.country || "—"; cc[c] = (cc[c] || 0) + 1; });
    // yüzdeleri "en büyük kalan" yöntemiyle yuvarla → toplam her zaman %100
    const entries = Object.entries(cc).map(([country, n]) => ({ country, n }));
    let countries;
    if (total > 0) {
      const raw = entries.map((e) => ({ ...e, exact: (e.n / total) * 100 }));
      raw.forEach((e) => { e.pct = Math.floor(e.exact); e.rem = e.exact - e.pct; });
      let used = raw.reduce((s, e) => s + e.pct, 0);
      let left = 100 - used;
      // kalan puanları en büyük ondalık kalana sahip ülkelere dağıt
      raw.slice().sort((a, b) => b.rem - a.rem || b.n - a.n)
        .forEach((e) => { if (left > 0) { e.pct += 1; left -= 1; } });
      countries = raw.map(({ country, n, pct }) => ({ country, n, pct }))
        .sort((a, b) => b.n - a.n);
    } else {
      countries = entries.map((e) => ({ ...e, pct: 0 }));
    }
    // favori tarzım: önce baskın TİP (5 single malt > 3 bourbon), sonra o tipin baskın kökeni
    const topType = mode(bar.map(typeOf).filter(Boolean));
    let topCategory = "—";
    if (topType) {
      const ofType = bar.filter((w) => typeOf(w) === topType);
      const topOrigin = mode(ofType.map((w) => w.country).filter(Boolean));
      topCategory = labelFor(topType, topOrigin);
    }
    // favori viskim: kullanıcının yıldızladığı; yoksa en çok şişesi olan markadan biri
    let favorite = bar.find((w) => w.id === favoriteId);
    if (!favorite) {
      const topBrand = mode(bar.map((w) => w.brand).filter(Boolean));
      favorite = bar.find((w) => w.brand === topBrand) || bar[0];
    }
    return {
      countries,
      topCategory: topCategory || "—",
      favorite: favorite ? favorite.name : "—",
      total
    };
  }

  function mode(arr) {
    if (!arr.length) return null;
    const counts = {};
    let best = arr[0], bestN = 0;
    for (const v of arr) {
      counts[v] = (counts[v] || 0) + 1;
      if (counts[v] > bestN) { bestN = counts[v]; best = v; }
    }
    return best;
  }

  function renderStats() {
    el.statsPanel.hidden = selected.length === 0;
    if (selected.length === 0) return;
    const s = computeStats(selected);
    const ctry = s.countries
      .map((c) => `<div class="ctry"><span>${esc(c.country)}</span><strong>%${c.pct}</strong></div>`)
      .join("");
    el.statsGrid.innerHTML = `
      <div class="stat stat-wide">
        <div class="label">${t("st_countries")}</div>
        <div class="ctry-list">${ctry}</div>
      </div>
      ${statCard(t("st_style"), s.topCategory)}
      ${statCard(t("st_whisky"), s.favorite)}
      ${statCard(t("st_total"), s.total)}`;
  }
  const statCard = (label, value) =>
    `<div class="stat"><div class="label">${esc(label)}</div><div class="value">${esc(value)}</div></div>`;

  function updateGenerate() {
    el.generateBtn.disabled = selected.length === 0;
  }

  /* =========================================================
     STORY RENDER
     ========================================================= */
  function buildStory() {
    const s = computeStats(selected);
    const n = selected.length;
    const compact = n > 12 ? "compact" : "";   // tablo görünümü için bölge alt-etiketini gizle

    const names = selected.map((w) => {
      const reg = w.region || w.country || "";
      return `<div class="sc-name">${esc(w.name)}${reg ? `<span class="reg">${esc(reg)}</span>` : ""}</div>`;
    }).join("");

    el.storyCanvas.innerHTML = `
      <div class="sc-border"></div>
      <div class="sc-head">
        <div class="sc-eyebrow">${t("story_eyebrow")}</div>
        <h2 class="sc-title">${t("story_title")}</h2>
        <div class="sc-rule"></div>
      </div>
      <div class="sc-names ${compact}" id="sc-names">${names}</div>
      <div class="sc-stats">
        <div class="sc-countries">
          <div class="sc-block-label">${t("st_countries")}</div>
          <div class="sc-ctry-row">
            ${s.countries.slice(0, 4).map((c) =>
              `<div class="sc-ctry"><div class="sc-flag">${FLAG[c.country] || ""}</div><div class="sc-ctry-pct">%${c.pct}</div><div class="sc-ctry-name">${esc(c.country)}</div></div>`
            ).join("")}
          </div>
          ${s.countries.length > 4 ? `<div class="sc-ctry-row more">
            ${s.countries.slice(4).map((c) =>
              `<div class="sc-ctry"><div class="sc-flag">${FLAG[c.country] || ""}</div><div class="sc-ctry-pct">%${c.pct}</div><div class="sc-ctry-name">${esc(c.country)}</div></div>`
            ).join("")}
          </div>` : ""}
        </div>
        <div class="sc-stat-grid">
          ${scStat(t("st_style"), s.topCategory)}
          ${scStat(t("st_whisky"), s.favorite)}
          ${scStat(t("st_total"), s.total)}
        </div>
      </div>
      <div class="sc-foot">
        <div class="sc-cta">${esc(t("story_cta"))}</div>
        <div class="sc-brand">${esc(BRAND)}</div>
      </div>`;
  }

  const scStat = (label, value) =>
    `<div class="sc-stat"><div class="sc-stat-label">${esc(label)}</div><div class="sc-stat-value">${esc(value)}</div></div>`;

  /* Story alt özet: 3 değeri tek uyumlu boyuta getir (en uzun isim hücresine ≤2 satıra sığacak şekilde) */
  function fitStatValues() {
    const vals = el.storyCanvas.querySelectorAll(".sc-stat-value");
    if (!vals.length) return;
    const MAX = 48, MIN = 22, LH = 1.08;
    let uniform = MAX;
    vals.forEach((v) => {
      let size = MAX;
      v.style.fontSize = size + "px";
      let guard = 80;
      while (guard-- > 0 && size > MIN &&
        (v.scrollHeight > size * LH * 2 + 1 || v.scrollWidth > v.clientWidth + 1)) {
        size -= 1;
        v.style.fontSize = size + "px";
      }
      if (size < uniform) uniform = size;
    });
    vals.forEach((v) => { v.style.fontSize = uniform + "px"; });
  }

  // kaç sütun: her sütun ~25 isim, en fazla 5 sütun (kolon-dolum)
  function colsFor(n) {
    return Math.min(5, Math.max(1, Math.ceil(n / 25)));
  }

  /* Dynamic scaling: tablo gibi hizalı sütunlar; sığana kadar küçült. */
  function fitNames() {
    const box = el.storyCanvas.querySelector("#sc-names");
    if (!box) return;
    const n = selected.length;
    const cols = colsFor(n);
    const rows = Math.ceil(n / cols);

    // tablo düzeni: kolon-dolum (her sütun yukarıdan aşağı dolar), satırlar hizalı
    box.style.display = "grid";
    box.style.gridAutoFlow = "column";
    box.style.gridTemplateColumns = `repeat(${cols}, minmax(0, 1fr))`;
    box.style.gridTemplateRows = `repeat(${rows}, auto)`;
    box.style.alignContent = "center";
    box.style.alignItems = "center";
    box.style.justifyItems = "center";
    const gapPx = 30;
    box.style.columnGap = cols > 1 ? gapPx + "px" : "0";
    box.style.rowGap = "0.45em";
    const padX = cols >= 5 ? 44 : cols >= 4 ? 54 : cols >= 3 ? 66 : cols >= 2 ? 80 : 90;
    box.style.paddingLeft = box.style.paddingRight = padX + "px";

    let size = n <= 3 ? 120 : n <= 6 ? 92 : n <= 10 ? 68 : n <= 16 ? 52
            : n <= 25 ? 42 : n <= 50 ? 34 : n <= 75 ? 26 : n <= 100 ? 20 : 14;
    const min = 8;
    box.style.fontSize = size + "px";

    // her ismin tek satırda kendi sütununa sığmasını sağla → komşu sütunla çakışma yok
    const contentW = box.clientWidth - padX * 2;
    const cellW = cols > 1 ? (contentW - gapPx * (cols - 1)) / cols : contentW;
    const widestName = () => {
      let m = 0;
      for (const c of box.children) { if (c.scrollWidth > m) m = c.scrollWidth; }
      return m;
    };
    // sığana kadar küçült (yükseklik & en geniş ismin sütun genişliği) — alt özete asla binmez
    let guard = 600;
    while (guard-- > 0 && size > min &&
      (box.scrollHeight > box.clientHeight + 1 || widestName() > cellW + 0.5)) {
      size -= 1;
      box.style.fontSize = size + "px";
    }
  }

  /* =========================================================
     PREVIEW MODAL + SCALING
     ========================================================= */
  function openStory() {
    el.modal.hidden = false;          // show first so the canvas can lay out
    document.body.style.overflow = "hidden";
    buildStory();
    // fit names + stage only once the now-visible modal has real layout dimensions
    const settle = () => { fitNames(); fitStatValues(); fitStage(); };
    requestAnimationFrame(() => requestAnimationFrame(settle));
    setTimeout(settle, 120);
  }
  function closeStory() {
    el.modal.hidden = true;
    document.body.style.overflow = "";
  }

  function fitStage() {
    const wrap = el.scaler.parentElement; // .stage-wrap
    const cs = getComputedStyle(wrap);
    const padX = parseFloat(cs.paddingLeft) + parseFloat(cs.paddingRight);
    const padY = parseFloat(cs.paddingTop) + parseFloat(cs.paddingBottom);
    const availW = wrap.clientWidth - padX;
    const availH = wrap.clientHeight - padY;
    if (availW <= 0 || availH <= 0) return;
    const scale = Math.min(availW / 1080, availH / 1920);
    // size the frame to the SCALED dims, then scale the canvas from its top-left
    // → layout box matches the visual, so flex centering can't clip it
    el.scaler.style.width = Math.round(1080 * scale) + "px";
    el.scaler.style.height = Math.round(1920 * scale) + "px";
    el.storyCanvas.style.transformOrigin = "top left";
    el.storyCanvas.style.transform = `scale(${scale})`;
  }
  window.addEventListener("resize", () => { if (!el.modal.hidden) fitStage(); });

  el.generateBtn.addEventListener("click", openStory);
  el.modalClose.addEventListener("click", closeStory);

  /* =========================================================
     EXPORT PNG  (html-to-image)
     ========================================================= */
  async function downloadPng() {
    if (!window.htmlToImage) { toast(t("toast_lib")); return; }
    const node = el.storyCanvas;
    el.downloadBtn.disabled = true;
    el.downloadBtn.textContent = t("preparing");
    try {
      // ensure fonts are ready so text renders crisply
      if (document.fonts && document.fonts.ready) await document.fonts.ready;
      const dataUrl = await window.htmlToImage.toPng(node, {
        width: 1080,
        height: 1920,
        pixelRatio: 2,
        cacheBust: true,
        backgroundColor: storyTheme === "light" ? "#f4eee1" : "#0a0908",
        style: { transform: "none", margin: "0" }
      });
      const a = document.createElement("a");
      a.download = "benim-viski-barim.png";
      a.href = dataUrl;
      a.click();
      toast(t("toast_png"));
    } catch (err) {
      console.error(err);
      toast(t("toast_err"));
    } finally {
      el.downloadBtn.disabled = false;
      el.downloadBtn.textContent = t("modal_download");
    }
  }
  el.downloadBtn.addEventListener("click", downloadPng);

  /* =========================================================
     UTIL
     ========================================================= */
  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;")
      .replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  let toastTimer;
  function toast(msg) {
    el.toast.textContent = msg;
    el.toast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { el.toast.hidden = true; }, 2200);
  }

  /* tiny embedded fallback so the app still works on file:// or if fetch fails */
  const FALLBACK_DATA = [
    { id: "lagavulin-16", name: "Lagavulin 16", brand: "Lagavulin", country: "İskoçya", region: "Islay", style: "Single Malt", abv: 43, image_url: "" },
    { id: "macallan-12-sherry", name: "Macallan 12 Sherry Oak", brand: "The Macallan", country: "İskoçya", region: "Speyside", style: "Single Malt", abv: 40, image_url: "" },
    { id: "talisker-10", name: "Talisker 10", brand: "Talisker", country: "İskoçya", region: "Islands", style: "Single Malt", abv: 45.8, image_url: "" },
    { id: "jameson", name: "Jameson", brand: "Jameson", country: "İrlanda", region: "Irish", style: "Blended Irish", abv: 40, image_url: "" },
    { id: "makers-mark", name: "Maker's Mark", brand: "Maker's Mark", country: "ABD", region: "Kentucky", style: "Bourbon", abv: 45, image_url: "" },
    { id: "nikka-from-the-barrel", name: "Nikka From The Barrel", brand: "Nikka", country: "Japonya", region: "Japanese", style: "Blended", abv: 51.4, image_url: "" }
  ];

  /* =========================================================
     i18n APPLY
     ========================================================= */
  function loadLang() {
    try { const l = localStorage.getItem(LANG_KEY); if (l === "en" || l === "tr") lang = l; } catch {}
  }
  function setLang(l) {
    lang = l;
    try { localStorage.setItem(LANG_KEY, l); } catch {}
    applyI18n();
  }

  /* ---------- story theme (light / dark) ---------- */
  function loadTheme() {
    try { const v = localStorage.getItem(THEME_KEY); if (v === "light" || v === "dark") storyTheme = v; } catch {}
  }
  function applyTheme() {
    el.storyCanvas.classList.toggle("light", storyTheme === "light");
    if (el.themeSwitch) {
      el.themeSwitch.querySelectorAll("[data-theme]").forEach((b) =>
        b.classList.toggle("active", b.dataset.theme === storyTheme));
    }
  }
  function setTheme(v) {
    storyTheme = v;
    try { localStorage.setItem(THEME_KEY, v); } catch {}
    applyTheme();
  }
  function applyI18n() {
    document.documentElement.lang = lang;
    document.querySelectorAll("[data-i18n]").forEach((e) => { e.textContent = t(e.dataset.i18n); });
    document.querySelectorAll("[data-i18n-html]").forEach((e) => { e.innerHTML = t(e.dataset.i18nHtml); });
    document.querySelectorAll("[data-i18n-ph]").forEach((e) => { e.placeholder = t(e.dataset.i18nPh); });
    document.querySelectorAll("[data-i18n-title]").forEach((e) => {
      const v = t(e.dataset.i18nTitle); e.title = v; e.setAttribute("aria-label", v);
    });
    if (el.langSwitch) {
      el.langSwitch.querySelectorAll("[data-lang]").forEach((b) =>
        b.classList.toggle("active", b.dataset.lang === lang));
    }
    el.downloadBtn.textContent = t("modal_download");
    // re-render dynamic content in the new language
    renderResults();
    renderSelected();
    renderStats();
    if (el.modal && !el.modal.hidden) { buildStory(); requestAnimationFrame(() => { fitNames(); fitStatValues(); }); }
  }

  /* =========================================================
     INIT
     ========================================================= */
  async function init() {
    await loadCatalog();
    loadSelected();
    loadFavorite();
    loadLang();
    loadTheme();
    applyI18n();          // sets static strings + renders results/selected/stats
    applyTheme();
    updateGenerate();

    el.search.addEventListener("input", renderResults);
    el.langSwitch.querySelectorAll("[data-lang]").forEach((b) =>
      b.addEventListener("click", () => setLang(b.dataset.lang)));
    el.themeSwitch.querySelectorAll("[data-theme]").forEach((b) =>
      b.addEventListener("click", () => setTheme(b.dataset.theme)));
  }

  init();
})();
