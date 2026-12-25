/**
 * Asociația Artpulse — 4-Tab Non-Technical Admin Studio
 * Manages data/events.json, data/site.json (texts, donations, links, artists),
 * live preview (?draft=1 across all pages), and 1-click GitHub Pages publish.
 */
(function () {
  "use strict";

  const THEMES = window.ARTPULSE_THEMES || {};
  const { esc, fold, normalizeUrl, facebookUrl, isValidIban, generatedFiles, contentTexts, setLang, localizeEvent } = window.ArtpulseUtils;
  const { poster, shareImage } = window.ArtpulseArt;
  const DEFAULT_IMAGES = ["assets/images/hero-gradina.jpg", "assets/images/artpulse-ensemble.jpg"];
  const DRAFT_EVENTS_KEY = "artpulse_admin_events_draft_v1";
  const DRAFT_SITE_KEY = "artpulse_admin_site_draft_v1";
  const DRAFT_EN_KEY = "artpulse_admin_en_draft_v1";
  const BASE_KEY = "artpulse_admin_base_v1"; // the published version the drafts started from
  const GH_CONFIG_KEY = "artpulse_admin_gh_config_v1";

  const MONTHS_SHORT = ["IAN", "FEB", "MAR", "APR", "MAI", "IUN", "IUL", "AUG", "SEP", "OCT", "NOI", "DEC"];
  const MONTHS_LONG = [
    "Ianuarie", "Februarie", "Martie", "Aprilie", "Mai", "Iunie",
    "Iulie", "August", "Septembrie", "Octombrie", "Noiembrie", "Decembrie"
  ];

  let events = [];
  let siteData = null;
  let english = {}; // Romanian text -> English text
  let selectedEventId = null;
  let selectedArtistId = null;
  let adminFilter = "all";
  let searchQuery = "";
  let selectedThemeId = "gradina-vara";
  let pendingImages = {};
  let gallery = []; // photos of the event in the form
  let artistImage = [];
  let loadFailed = false;

  function showToast(msg) {
    const el = document.getElementById("toast");
    if (!el) return;
    el.textContent = msg;
    el.classList.add("is-visible");
    window.clearTimeout(el._t);
    el._t = window.setTimeout(() => el.classList.remove("is-visible"), 3000);
  }

  function getStatus(ev) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const d = new Date((ev.endDate || ev.date) + "T23:59:59");
    return d >= today ? "upcoming" : "past";
  }

  function formatDisplayDate(startIso, endIso) {
    if (!startIso) return "";
    const [y, m, d] = startIso.split("-").map(Number);
    if (!y || !m || !d) return startIso;
    if (endIso && endIso !== startIso) {
      const [ey, em, ed] = endIso.split("-").map(Number);
      if (ey === y && em === m) return `${d} – ${ed} ${MONTHS_LONG[m - 1]} ${y}`;
      return `${d} ${MONTHS_LONG[m - 1]} – ${ed} ${MONTHS_LONG[em - 1]} ${ey}`;
    }
    return `${d} ${MONTHS_LONG[m - 1]} ${y}`;
  }

  function slugify(str) {
    return (str || "artpulse")
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "")
      .slice(0, 36);
  }

  function saveDrafts() {
    try {
      localStorage.setItem(DRAFT_EVENTS_KEY, JSON.stringify(events));
      localStorage.setItem(DRAFT_SITE_KEY, JSON.stringify(siteData));
      localStorage.setItem(DRAFT_EN_KEY, JSON.stringify(english));
      renderEnglish();
      return true;
    } catch (_e) {
      window.alert("Browserul nu a putut salva draftul. Descarcă fișierele din tab-ul „Publicare & Domeniu” înainte să închizi pagina.");
      return false;
    }
  }

  function readJson(key) {
    try { return JSON.parse(localStorage.getItem(key) || "null"); } catch (_e) { return null; }
  }

  function sortEvents(list) {
    return list.sort((a, b) => new Date(b.date) - new Date(a.date));
  }

  function uniqueId(base, list) {
    let id = base;
    for (let n = 2; list.some((x) => x.id === id); n++) id = `${base}-${n}`;
    return id;
  }

  // Forms with edits that were not saved to the draft yet.
  const dirtyForms = new Set();

  function confirmUnsaved(formId) {
    const dirty = formId ? dirtyForms.has(formId) : dirtyForms.size > 0;
    return !dirty || window.confirm("Ai modificări nesalvate în formular, care nu vor fi incluse. Continui fără ele?");
  }

  const realOrEmpty = (value) => (String(value || "").startsWith("#") || /XXX/i.test(value || "") ? "" : value || "");

  function getGhConfig() {
    try {
      return JSON.parse(localStorage.getItem(GH_CONFIG_KEY) || "null") || {
        owner: "GainaOctavian",
        repo: "artpulse",
        branch: "main",
        token: ""
      };
    } catch (_e) {
      return { owner: "GainaOctavian", repo: "artpulse", branch: "main", token: "" };
    }
  }

  function updateSyncBadge() {
    const cfg = getGhConfig();
    const badge = document.getElementById("sync-status");
    if (!badge) return;
    if (cfg.token) {
      badge.textContent = `Conectat: ${cfg.owner}/${cfg.repo}`;
      badge.classList.add("is-connected");
    } else {
      badge.textContent = "Mod Demo (local)";
      badge.classList.remove("is-connected");
    }
  }

  /* ======================= TAB SWITCHING ======================= */
  function switchTab(tabName) {
    ["events", "content", "artists", "extras", "english", "publish"].forEach((name) => {
      const panel = document.getElementById(`panel-${name}`);
      if (panel) panel.hidden = name !== tabName;
    });
    document.querySelectorAll("[data-tab]").forEach((btn) => {
      const active = btn.getAttribute("data-tab") === tabName;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-selected", active ? "true" : "false");
    });
  }

  /* ======================= TAB 1: EVENTS ======================= */
  function renderThemePicker() {
    const box = document.getElementById("theme-options");
    if (!box) return;
    box.innerHTML = Object.values(THEMES)
      .map((t) => `
        <button type="button" class="theme-option-btn ${t.id === selectedThemeId ? "is-selected" : ""}" role="radio" aria-checked="${t.id === selectedThemeId}" data-pick-theme="${t.id}">
          <div class="theme-swatches-row">
            <span style="background:${t.vars["--primary"]}"></span>
            <span style="background:${t.vars["--block-mint"]}"></span>
            <span style="background:${t.vars["--block-peach"]}"></span>
            <span style="background:${t.vars["--block-lavender"]}"></span>
          </div>
          <span class="theme-option-name">${t.name}</span>
        </button>
      `).join("");

    box.querySelectorAll("[data-pick-theme]").forEach((btn) => {
      btn.addEventListener("click", () => {
        selectedThemeId = btn.getAttribute("data-pick-theme");
        dirtyForms.add("event-form");
        renderThemePicker();
        updateLivePreview();
        box.querySelector(".is-selected").focus();
      });
    });
  }

  function renderEventList() {
    const listEl = document.getElementById("admin-event-list");
    const countEl = document.getElementById("events-count");
    if (!listEl) return;

    const q = fold(searchQuery.trim());
    const filtered = events.filter((ev) => {
      const st = getStatus(ev);
      const okFilter = adminFilter === "all" || st === adminFilter;
      const okSearch = !q ||
        fold([ev.title, ev.where, ev.who].join(" ")).includes(q);
      return okFilter && okSearch;
    });

    if (countEl) countEl.textContent = String(events.length);
    if (!filtered.length) {
      listEl.innerHTML = `<div class="form-hint" style="padding:12px;">Niciun eveniment găsit.</div>`;
      return;
    }

    listEl.innerHTML = filtered.map((ev) => {
      const st = getStatus(ev);
      const active = ev.id === selectedEventId;
      const themeObj = THEMES[ev.theme] || THEMES["gradina-vara"];
      return `
        <button type="button" class="admin-event-item ${active ? "is-selected" : ""}" data-admin-id="${esc(ev.id)}">
          <div class="admin-event-item-top">
            <span class="font-label" style="color:var(--on-surface-variant);">
              ${st === "upcoming" ? "VIITOR" : `ARHIVĂ ${esc(ev.year)}`} · ${esc(ev.displayDate)}
            </span>
            <span class="theme-dot-inline" style="background:${themeObj.vars["--primary"]}"></span>
          </div>
          <div class="admin-event-item-title">${esc(ev.title)}</div>
        </button>
      `;
    }).join("");

    listEl.querySelectorAll("[data-admin-id]").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (confirmUnsaved("event-form")) loadEventIntoForm(btn.getAttribute("data-admin-id"));
      });
    });
  }

  function loadEventIntoForm(id) {
    const ev = events.find((e) => e.id === id);
    if (!ev) return;
    dirtyForms.delete("event-form");
    selectedEventId = ev.id;
    selectedThemeId = ev.theme || "gradina-vara";

    document.getElementById("form-mode-label").textContent = "Editezi eveniment";
    document.getElementById("form-heading").textContent = ev.title;
    document.getElementById("btn-qr").hidden = false;
    document.getElementById("btn-duplicate").hidden = false;
    document.getElementById("btn-delete").hidden = false;

    document.getElementById("f-title").value = ev.title || "";
    document.getElementById("f-date").value = ev.date || "";
    document.getElementById("f-end-date").value = ev.endDate || "";
    document.getElementById("f-end-date").min = ev.date || "";
    document.getElementById("f-time").value = ev.time || "19:00";
    document.getElementById("f-category").value = ev.category || "";
    document.getElementById("f-major").checked = Boolean(ev.major);
    document.getElementById("f-what").value = ev.what || "";
    document.getElementById("f-who").value = ev.who || "";
    document.getElementById("f-where").value = ev.where || "";
    document.getElementById("f-partner").value = ev.partner || "";

    const imgSelect = document.getElementById("f-image");
    const imgVal = ev.image || "assets/images/hero-gradina.jpg";
    if (!Array.from(imgSelect.options).some((o) => o.value === imgVal)) {
      const opt = document.createElement("option");
      opt.value = imgVal;
      opt.textContent = imgVal.split("/").pop();
      imgSelect.appendChild(opt);
    }
    imgSelect.value = imgVal;
    document.getElementById("f-link").value = realOrEmpty(getStatus(ev) === "upcoming" ? ev.ticketUrl : ev.archiveUrl);
    document.getElementById("upload-label").textContent = "Încarcă poză nouă (.jpg / .png / .webp)";

    document.getElementById("f-status").value = ev.status || "";
    showPrice(ev.price);
    document.getElementById("f-facebook").value = ev.facebookUrl || "";
    gallery = [...(ev.gallery || [])];
    renderThumbs("f-gallery", gallery, "event-form");

    renderThemePicker();
    renderEventList();
    updateLivePreview();
  }

  const photoSrc = (path) => (pendingImages[path] ? `data:image/jpeg;base64,${pendingImages[path]}` : `../${path}`);

  // Photos as buttons: clicking one takes it out of the list.
  function renderThumbs(boxId, list, formId) {
    const box = document.getElementById(boxId);
    box.innerHTML = list.map((path, i) => `
      <button type="button" data-i="${i}" aria-label="Scoate fotografia ${i + 1}"><img src="${esc(photoSrc(path))}" alt="" /><span>Scoate</span></button>`).join("");
    box.querySelectorAll("button").forEach((btn) => btn.addEventListener("click", () => {
      list.splice(Number(btn.dataset.i), 1);
      dirtyForms.add(formId);
      renderThumbs(boxId, list, formId);
    }));
  }

  function bindUpload(inputId, formId, onPhoto) {
    document.getElementById(inputId).addEventListener("change", async (e) => {
      const files = [...e.target.files];
      e.target.value = "";
      for (const file of files) {
        try {
          const { path, base64 } = await preparePhoto(file);
          pendingImages[path] = base64;
          dirtyForms.add(formId);
          onPhoto(path);
          showToast("Poză pregătită. Salvează, apoi publică înainte să închizi pagina.");
        } catch (_e) {
          showToast(`„${file.name}” nu a putut fi citită. Încearcă un fișier .jpg, .png sau .webp.`);
        }
      }
    });
  }

  // One text in the data ("Intrare liberă" or "50 lei"), a choice in the form.
  function showPrice(price) {
    const entry = document.getElementById("f-entry");
    entry.value = !price || price === "Intrare liberă" ? price || "" : "price";
    document.getElementById("f-price").value = entry.value === "price" ? price : "";
    syncPrice();
  }
  function syncPrice() {
    const paid = document.getElementById("f-entry").value === "price";
    document.getElementById("f-price-field").hidden = !paid;
    document.getElementById("f-price").required = paid;
  }
  function readPrice() {
    const entry = document.getElementById("f-entry").value;
    return entry === "price" ? document.getElementById("f-price").value.trim() : entry;
  }

  function startNewEvent() {
    dirtyForms.delete("event-form");
    selectedEventId = null;
    selectedThemeId = "gradina-vara";
    const nextMonth = new Date();
    nextMonth.setMonth(nextMonth.getMonth() + 1);

    document.getElementById("form-mode-label").textContent = "Eveniment nou";
    document.getElementById("form-heading").textContent = "Adaugă în calendar";
    document.getElementById("btn-qr").hidden = true;
    document.getElementById("btn-duplicate").hidden = true;
    document.getElementById("btn-delete").hidden = true;

    document.getElementById("f-title").value = "";
    document.getElementById("f-date").value = nextMonth.toISOString().slice(0, 10);
    document.getElementById("f-end-date").value = "";
    document.getElementById("f-end-date").min = document.getElementById("f-date").value;
    document.getElementById("f-time").value = "19:00";
    document.getElementById("f-category").value = "Festival";
    document.getElementById("f-major").checked = false;
    document.getElementById("f-what").value = "";
    document.getElementById("f-who").value = "";
    document.getElementById("f-where").value = "Grădina Casei Filipescu-Cesianu, Calea Victoriei 151, București";
    document.getElementById("f-partner").value = "";
    document.getElementById("f-image").value = "assets/images/hero-gradina.jpg";
    document.getElementById("f-link").value = "";
    document.getElementById("f-status").value = "";
    showPrice("");
    document.getElementById("f-facebook").value = "";
    gallery = [];
    renderThumbs("f-gallery", gallery, "event-form");

    renderThemePicker();
    renderEventList();
    updateLivePreview();
    document.getElementById("f-title").focus();
  }

  function readEventForm() {
    const dateVal = document.getElementById("f-date").value;
    const endVal = document.getElementById("f-end-date").value;
    const [y, m, d] = (dateVal || "2027-07-01").split("-").map(Number);
    const themeObj = THEMES[selectedThemeId] || THEMES["gradina-vara"];
    const title = document.getElementById("f-title").value.trim();
    const linkVal = normalizeUrl(document.getElementById("f-link").value);
    const saved = events.find((ev) => ev.id === selectedEventId) || {};
    const sameDates = saved.date === dateVal && (saved.endDate || "") === endVal;

    // Start from the saved event, so fields without an input here are kept.
    const obj = Object.assign({}, saved, {
      id: selectedEventId || uniqueId(`${slugify(title) || "eveniment"}-${y || 2027}`, events),
      title: title || "Eveniment fără titlu",
      date: dateVal,
      displayDate: (sameDates && saved.displayDate) || formatDisplayDate(dateVal, endVal),
      monthShort: MONTHS_SHORT[(m || 1) - 1] || "IAN",
      dayLabel: String(d || 1).padStart(2, "0"),
      year: y || 2027,
      time: document.getElementById("f-time").value.trim() || "19:00",
      category: document.getElementById("f-category").value.trim() || "Concert",
      major: document.getElementById("f-major").checked,
      theme: themeObj.id,
      themeLabel: themeObj.name,
      what: document.getElementById("f-what").value.trim(),
      who: document.getElementById("f-who").value.trim(),
      where: document.getElementById("f-where").value.trim(),
      partner: document.getElementById("f-partner").value.trim(),
      image: document.getElementById("f-image").value
    });
    if (endVal) obj.endDate = endVal;
    else delete obj.endDate;
    const optional = { facebookUrl: facebookUrl(document.getElementById("f-facebook").value), status: document.getElementById("f-status").value, price: readPrice(), gallery: gallery.length ? [...gallery] : "" };
    for (const [key, value] of Object.entries(optional)) {
      if (value) obj[key] = value;
      else delete obj[key];
    }
    obj[getStatus(obj) === "upcoming" ? "ticketUrl" : "archiveUrl"] = linkVal;
    return obj;
  }

  function updateLivePreview() {
    const ev = readEventForm();
    const themeObj = THEMES[ev.theme] || THEMES["gradina-vara"];
    const status = getStatus(ev);

    document.getElementById("pv-art").innerHTML = DEFAULT_IMAGES.includes(ev.image)
      ? poster(ev.id, themeObj, 900, 300)
      : `<img class="poster-art" src="${esc(photoSrc(ev.image))}" alt="" />`;

    const surface = document.getElementById("pv-surface");
    surface.style.backgroundColor = themeObj.vars["--block-cream"];
    surface.style.color = themeObj.vars["--on-surface"];

    const badge = document.getElementById("pv-badge");
    badge.textContent = themeObj.name;
    badge.style.backgroundColor = themeObj.vars["--primary"];
    badge.style.color = themeObj.vars["--on-primary"];

    document.getElementById("pv-status").textContent = status === "upcoming" ? "Eveniment Viitor" : `Arhivă ${ev.year}`;
    document.getElementById("pv-date").textContent = `${ev.displayDate || "Data"} · Ora ${ev.time}`;
    document.getElementById("pv-title").textContent = ev.title || "Titlu eveniment";
    document.getElementById("pv-what").textContent = ev.what || "Descrierea evenimentului va apărea aici...";

    document.getElementById("pv-who-box").style.backgroundColor = themeObj.vars["--block-mint"];
    document.getElementById("pv-who").textContent = ev.who || "Artiști / ansambluri...";

    document.getElementById("pv-where-box").style.backgroundColor = themeObj.vars["--block-peach"];
    document.getElementById("pv-where").textContent = ev.where || "Locație...";
  }

  /* ======================= TAB 2: SITE CONTENT ======================= */
  function loadSiteContentForm() {
    if (!siteData) return;
    const hero = siteData.hero || {};
    const story = siteData.story || {};
    const org = siteData.org || {};
    const don = siteData.donations || {};
    const links = siteData.links || {};

    document.getElementById("s-hero-headline").value = hero.headline || "";
    document.getElementById("s-hero-cta").value = hero.ctaLabel || "";
    document.getElementById("s-story-headline").value = story.headline || "";
    document.getElementById("s-story-body").value = story.body || "";

    document.getElementById("s-org-cif").value = org.cif || "";
    document.getElementById("s-org-iban").value = realOrEmpty(org.iban);
    document.getElementById("s-org-email").value = org.email || "";
    document.getElementById("s-org-phone").value = realOrEmpty(org.phone);
    document.getElementById("s-don-230-url").value = realOrEmpty(don.form230Url);
    document.getElementById("s-don-online-url").value = realOrEmpty(don.onlineUrl);
    document.getElementById("s-don-sponsors-url").value = realOrEmpty(don.sponsorsUrl);
    document.getElementById("s-don-230-body").value = don.form230Body || "";

    document.getElementById("s-link-ig").value = realOrEmpty(links.instagram);
    document.getElementById("s-link-fb").value = realOrEmpty(links.facebook);
    document.getElementById("s-link-yt").value = realOrEmpty(links.youtube);
    document.getElementById("s-link-news").value = realOrEmpty(links.newsletter);
    document.getElementById("s-link-vol").value = realOrEmpty(links.volunteer);
    document.getElementById("s-link-art").value = realOrEmpty(links.artistApply);
    document.getElementById("s-link-rep25").value = realOrEmpty(links.report2025);
    document.getElementById("s-link-rep24").value = realOrEmpty(links.report2024);
    dirtyForms.delete("site-content-form");
  }

  /* ======================= PAGES & FEATURES ======================= */
  const REPEATERS = {
    editions: [["label", "ex. Ed. V · iulie 2028"], ["title", "Titlu"], ["theme", "Culori"], ["body", "Ce a fost în program"]],
    partners: [["name", "Nume"], ["note", "Rolul lui"]]
  };

  function addRow(name, item, index) {
    const row = document.createElement("div");
    row.className = "repeater-row";
    row.dataset.index = index;
    row.innerHTML = REPEATERS[name].map(([key, label]) => {
      const attrs = `class="admin-input" data-key="${key}" aria-label="${label}"`;
      if (key === "theme") {
        return `<select ${attrs}>${Object.values(THEMES).map((t) => `<option value="${t.id}" ${t.id === item.theme ? "selected" : ""}>${t.name}</option>`).join("")}</select>`;
      }
      if (key === "body") return `<textarea ${attrs} rows="3" placeholder="${label}">${esc(item[key])}</textarea>`;
      return `<input ${attrs} type="text" placeholder="${label}" value="${esc(item[key])}" ${["title", "name"].includes(key) ? "required" : ""} />`;
    }).join("") + `<button type="button" class="btn-danger admin-btn-sm">Șterge</button>`;
    row.querySelector("button").addEventListener("click", () => {
      row.remove();
      dirtyForms.add("extras-form");
    });
    document.getElementById(`rep-${name}`).append(row);
    return row;
  }

  function readRows(name) {
    return [...document.querySelectorAll(`#rep-${name} .repeater-row`)].map((row) => {
      const saved = (siteData[name] || [])[row.dataset.index] || {};
      return Object.assign({}, saved, Object.fromEntries([...row.querySelectorAll("[data-key]")].map((el) => [el.dataset.key, el.value.trim()])));
    });
  }

  function loadExtrasForm() {
    const ann = siteData.announcement || {};
    const camp = siteData.campaign || {};
    const features = siteData.features || {};
    document.getElementById("x-ann").checked = Boolean(ann.enabled);
    document.getElementById("x-ann-text").value = ann.text || "";
    document.getElementById("x-ann-url").value = ann.url || "";
    document.getElementById("x-camp").checked = Boolean(camp.enabled);
    document.getElementById("x-camp-title").value = camp.title || "";
    document.getElementById("x-camp-goal").value = camp.goal || "";
    document.getElementById("x-camp-raised").value = camp.raised || "";
    document.getElementById("x-feed").checked = Boolean(features.calendarFeed);
    document.getElementById("x-gallery").checked = Boolean(features.gallery);
    document.getElementById("x-privacy").checked = Boolean(features.privacyPage);
    for (const name of Object.keys(REPEATERS)) {
      document.getElementById(`rep-${name}`).innerHTML = "";
      (siteData[name] || []).forEach((item, i) => addRow(name, item, i));
    }
    dirtyForms.delete("extras-form");
  }

  function saveExtrasForm() {
    const camp = {
      enabled: document.getElementById("x-camp").checked,
      title: document.getElementById("x-camp-title").value.trim(),
      goal: Number(document.getElementById("x-camp-goal").value),
      raised: Number(document.getElementById("x-camp-raised").value)
    };
    const ann = {
      enabled: document.getElementById("x-ann").checked,
      text: document.getElementById("x-ann-text").value.trim(),
      url: normalizeUrl(document.getElementById("x-ann-url").value)
    };
    if (ann.enabled && !ann.text) return showToast("Scrie textul anunțului sau debifează-l.");
    if (camp.enabled && !(camp.title && camp.goal > 0)) return showToast("Campania are nevoie de un titlu și de o țintă în lei.");
    Object.assign(siteData, {
      announcement: ann,
      campaign: camp,
      features: Object.assign({}, siteData.features, {
        calendarFeed: document.getElementById("x-feed").checked,
        gallery: document.getElementById("x-gallery").checked,
        privacyPage: document.getElementById("x-privacy").checked
      }),
      editions: readRows("editions"),
      partners: readRows("partners")
    });
    loadExtrasForm();
    if (saveDrafts()) showToast("Paginile și funcțiile au fost salvate în draft!");
  }

  /* ======================= ENGLISH ======================= */
  const missingEnglish = () => contentTexts(events, siteData).filter((text) => !english[text]);

  // Texts without a translation come first. What is being typed is never redrawn.
  function renderEnglish() {
    const missing = missingEnglish();
    document.getElementById("en-count").textContent = missing.length ? `${missing.length} de tradus` : "Totul este tradus";
    document.getElementById("en-badge").textContent = missing.length || "";
    if (dirtyForms.has("english-form")) return;
    const texts = [...missing, ...contentTexts(events, siteData).filter((text) => english[text])];
    document.getElementById("en-rows").innerHTML = texts.map((text, i) => `
      <div class="en-row ${english[text] ? "" : "is-missing"}">
        <label for="en-${i}">${esc(text)}</label>
        <div>
          <textarea id="en-${i}" class="admin-input" rows="${Math.min(6, Math.ceil(text.length / 55))}" lang="en">${esc(english[text])}</textarea>
          ${english[text] ? "" : `<a href="https://translate.google.com/?sl=ro&amp;tl=en&amp;op=translate&amp;text=${encodeURIComponent(text)}" target="_blank" rel="noopener">Propunere Google Translate</a>`}
        </div>
      </div>`).join("");
    document.querySelectorAll("#en-rows textarea").forEach((el, i) => { el.dataset.ro = texts[i]; });
  }

  function saveEnglish() {
    document.querySelectorAll("#en-rows textarea").forEach((el) => {
      const value = el.value.trim();
      if (value) english[el.dataset.ro] = value;
      else delete english[el.dataset.ro];
    });
    dirtyForms.delete("english-form");
    if (saveDrafts()) showToast("Traducerile au fost salvate în draft!");
  }

  /* ======================= TAB 3: ARTISTS ======================= */
  function renderArtistsList() {
    const listEl = document.getElementById("admin-artist-list");
    const countEl = document.getElementById("artists-count");
    const artists = (siteData && siteData.artists) || [];
    if (countEl) countEl.textContent = String(artists.length);
    if (!listEl) return;

    listEl.innerHTML = artists.map((a) => `
      <button type="button" class="admin-event-item ${a.id === selectedArtistId ? "is-selected" : ""}" data-artist-id="${esc(a.id)}">
        <span class="font-label" style="color:var(--on-surface-variant);">${esc(a.tag || "Ansamblu")}</span>
        <div class="admin-event-item-title">${esc(a.name)}</div>
      </button>
    `).join("");

    listEl.querySelectorAll("[data-artist-id]").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (confirmUnsaved("artist-form")) loadArtistIntoForm(btn.getAttribute("data-artist-id"));
      });
    });
  }

  function loadArtistIntoForm(id) {
    const artists = (siteData && siteData.artists) || [];
    const a = artists.find((x) => x.id === id);
    if (!a) return;
    dirtyForms.delete("artist-form");
    selectedArtistId = a.id;
    document.getElementById("artist-form-heading").textContent = a.name;
    document.getElementById("btn-delete-artist").hidden = false;
    document.getElementById("a-name").value = a.name || "";
    document.getElementById("a-role").value = a.role || "";
    document.getElementById("a-tag").value = a.tag || "";
    document.getElementById("a-accent").value = a.accent || "mint";
    document.getElementById("a-bio").value = a.bio || "";
    artistImage = a.image ? [a.image] : [];
    renderThumbs("a-image", artistImage, "artist-form");
    renderArtistsList();
  }

  function startNewArtist() {
    dirtyForms.delete("artist-form");
    selectedArtistId = null;
    document.getElementById("artist-form-heading").textContent = "Ansamblu / Artist nou";
    document.getElementById("btn-delete-artist").hidden = true;
    document.getElementById("a-name").value = "";
    document.getElementById("a-role").value = "";
    document.getElementById("a-tag").value = "Invitat";
    document.getElementById("a-accent").value = "mint";
    document.getElementById("a-bio").value = "";
    artistImage = [];
    renderThumbs("a-image", artistImage, "artist-form");
    renderArtistsList();
    document.getElementById("a-name").focus();
  }

  /* ======================= TAB 4: PUBLISH ======================= */
  function utf8ToBase64(str) {
    const bytes = new TextEncoder().encode(str);
    let bin = "";
    bytes.forEach((b) => { bin += String.fromCharCode(b); });
    return btoa(bin);
  }

  // Phone photos are large and carry GPS data; redrawing them as a 1920px JPEG solves both.
  async function preparePhoto(file) {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, 1920 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const name = slugify(file.name.replace(/\.[^.]+$/, "")) || "poza";
    // The time suffix keeps a new photo from replacing an existing file.
    return {
      path: `assets/images/${name}-${Date.now().toString(36)}.jpg`,
      base64: canvas.toDataURL("image/jpeg", 0.85).split(",")[1]
    };
  }

  // With a body it writes, without one it reads. Returns null for something that does not exist.
  async function gh(cfg, path, body, method) {
    const res = await fetch(`https://api.github.com/repos/${cfg.owner}/${cfg.repo}/${path}`, {
      method: method || (body ? "POST" : "GET"),
      cache: "no-store",
      headers: {
        Authorization: `Bearer ${cfg.token}`,
        Accept: "application/vnd.github+json",
        "Content-Type": "application/json"
      },
      body: body && JSON.stringify(body)
    });
    if (res.ok) return res.json();
    if (res.status === 404 && !body) return null;
    if (res.status === 401) throw new Error("tokenul GitHub este greșit sau a expirat.");
    if (method === "PATCH") throw new Error("site-ul s-a schimbat chiar acum din altă parte. Încearcă din nou.");
    const err = await res.json().catch(() => ({}));
    throw new Error(err.message || `HTTP ${res.status}`);
  }

  async function ghGetJson(cfg, path, ref) {
    const file = await gh(cfg, `contents/${path}?ref=${ref}`);
    if (!file) return null;
    const bytes = Uint8Array.from(atob(file.content.replace(/\s/g, "")), (c) => c.charCodeAt(0));
    return JSON.parse(new TextDecoder().decode(bytes));
  }

  // The share picture is drawn again only when something visible on it changed.
  const shareKey = (ev) => ev && JSON.stringify([ev.title, ev.date, ev.endDate, ev.displayDate, ev.theme, ev.image]);

  /** Publishes everything as one commit: either all of it reaches the site or nothing does. */
  async function publishAllToGitHub() {
    const cfg = getGhConfig();
    if (!cfg.token) {
      switchTab("publish");
      showToast("Conectează mai întâi tokenul GitHub în tab-ul „Publicare & Domeniu”.");
      return;
    }
    if (loadFailed) {
      showToast("Datele site-ului nu s-au încărcat. Reîncarcă pagina înainte să publici.");
      return;
    }
    if (!confirmUnsaved()) return;
    const btn = document.getElementById("btn-publish");
    btn.disabled = true;
    showToast("Se publică pe site...");

    try {
      const mine = { events: JSON.stringify(events), site: JSON.stringify(siteData), en: JSON.stringify(english) };
      const branch = encodeURI(cfg.branch);
      const ref = await gh(cfg, `git/ref/heads/${branch}`);
      if (!ref) throw new Error("nu găsesc repository-ul sau branch-ul din setări.");
      const head = ref.object.sha;
      const commit = await gh(cfg, `git/commits/${head}`);
      const remoteEvents = sortEvents((await ghGetJson(cfg, "data/events.json", head)) || []);
      const remoteEnglish = (await ghGetJson(cfg, "data/en.json", head)) || {};
      const remote = {
        events: JSON.stringify(remoteEvents),
        site: JSON.stringify(await ghGetJson(cfg, "data/site.json", head)),
        en: JSON.stringify(remoteEnglish)
      };

      const base = readJson(BASE_KEY) || {};
      const conflict = ["events", "site", "en"].some((f) => mine[f] !== remote[f] && remote[f] !== base[f]);
      if (conflict && !window.confirm("Site-ul a fost modificat din altă parte de când ai început să editezi. Dacă publici acum, acele modificări se pierd. Publici oricum?")) {
        showToast("Publicare oprită. Nimic nu s-a schimbat pe site.");
        return;
      }

      // A new photo waits in this tab only: closing it loses the photo, but the draft still asks for it.
      const published = remote.events + remote.site;
      for (const path of new Set((mine.events + mine.site).match(/assets\/images\/[^"]+/g) || [])) {
        if (pendingImages[path] || published.includes(path) || (await gh(cfg, `contents/${path}?ref=${head}`))) continue;
        const owner = events.find((ev) => JSON.stringify(ev).includes(path));
        throw new Error(`fotografia ${owner ? `de la „${owner.title}”` : path.split("/").pop()} s-a pierdut la închiderea paginii. Încarc-o din nou, salvează, apoi publică.`);
      }

      const files = [];
      const addText = (path, content) => files.push({ path, mode: "100644", type: "blob", content });
      const addImage = async (path, base64) => {
        const blob = await gh(cfg, "git/blobs", { content: base64, encoding: "base64" });
        files.push({ path, mode: "100644", type: "blob", sha: blob.sha });
      };
      if (mine.events !== remote.events) addText("data/events.json", `${JSON.stringify(events, null, 2)}\n`);
      if (mine.site !== remote.site) addText("data/site.json", `${JSON.stringify(siteData, null, 2)}\n`);
      if (mine.en !== remote.en) addText("data/en.json", `${JSON.stringify(english, null, 2)}\n`);
      for (const [path, base64] of Object.entries(pendingImages)) {
        if (mine.events.includes(path) || mine.site.includes(path)) await addImage(path, base64);
      }

      if (siteData.org && siteData.org.siteUrl) {
        const generated = generatedFiles(events, siteData, english);
        Object.entries(generated).forEach(([path, content]) => addText(path, content));
        const existing = ((await gh(cfg, `contents/e?ref=${head}`)) || []).map((f) => f.path);
        for (const ev of events) {
          if (!generated[`e/${ev.id}.html`]) continue;
          const old = remoteEvents.find((x) => x.id === ev.id);
          const photo = DEFAULT_IMAGES.includes(ev.image) ? "" : photoSrc(ev.image);
          const theme = THEMES[ev.theme] || THEMES["gradina-vara"];
          for (const [suffix, code] of [["", "ro"], [".en", "en"]]) {
            const path = `e/${ev.id}${suffix}.jpg`;
            const same = shareKey(ev) === shareKey(old) && (code === "ro" || english[ev.title] === remoteEnglish[ev.title]);
            if (same && existing.includes(path)) continue;
            setLang(code, english);
            const shown = localizeEvent(ev);
            await addImage(path, await shareImage(shown, theme, photo).catch(() => shareImage(shown, theme)));
          }
        }
        setLang("ro");
        // Events that were deleted lose their pages too.
        const kept = new Set(events.map((ev) => ev.id));
        existing.filter((p) => !kept.has(p.slice(2).replace(/(\.en)?\.\w+$/, "")))
          .forEach((path) => files.push({ path, mode: "100644", type: "blob", sha: null }));
      }

      const tree = files.length ? await gh(cfg, "git/trees", { base_tree: commit.tree.sha, tree: files }) : commit.tree;
      const changed = tree.sha !== commit.tree.sha;
      if (changed) {
        const next = await gh(cfg, "git/commits", { message: "Admin: actualizare site", tree: tree.sha, parents: [head] });
        await gh(cfg, `git/refs/heads/${branch}`, { sha: next.sha, force: false }, "PATCH");
      }
      pendingImages = {};
      localStorage.setItem(BASE_KEY, JSON.stringify({ ...mine, publishedAt: Date.now() }));
      showToast(changed ? "Publicat cu succes! Site-ul se actualizează în aproximativ un minut." : "Nu există modificări de publicat.");
    } catch (err) {
      showToast(`Eroare publicare: ${err.message}`);
    } finally {
      setLang("ro");
      btn.disabled = false;
    }
  }

  function downloadJson(obj, filename) {
    const blob = new Blob([JSON.stringify(obj, null, 2) + "\n"], { type: "application/json;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    showToast(`Descărcat ${filename}.`);
  }

  function bindAll() {
    // Tabs
    document.querySelectorAll("[data-tab]").forEach((btn) => {
      btn.addEventListener("click", () => switchTab(btn.getAttribute("data-tab")));
    });

    // Topbar actions
    document.getElementById("btn-preview-site").addEventListener("click", () => {
      if (!confirmUnsaved() || !saveDrafts()) return;
      window.open("../index.html?draft=1", "_blank", "noopener");
    });
    document.getElementById("btn-publish").addEventListener("click", publishAllToGitHub);

    // Events CRUD
    document.getElementById("btn-new-event").addEventListener("click", () => {
      if (confirmUnsaved("event-form")) startNewEvent();
    });
    document.getElementById("event-form").addEventListener("submit", (e) => {
      e.preventDefault();
      const fb = document.getElementById("f-facebook");
      if (fb.value.trim() && !facebookUrl(fb.value)) {
        fb.focus();
        return showToast("Linkul de Facebook nu este bun. Copiază adresa postării, de forma https://www.facebook.com/...");
      }
      const updated = readEventForm();
      const idx = events.findIndex((ev) => ev.id === selectedEventId);
      if (idx >= 0) events[idx] = updated;
      else events.unshift(updated);
      sortEvents(events);
      selectedEventId = updated.id;
      const ok = saveDrafts();
      loadEventIntoForm(updated.id);
      if (ok) showToast("Eveniment salvat în draft!");
    });

    document.getElementById("f-entry").addEventListener("change", syncPrice);
    document.getElementById("f-date").addEventListener("input", (e) => {
      document.getElementById("f-end-date").min = e.target.value;
    });

    ["f-title", "f-date", "f-end-date", "f-time", "f-what", "f-who", "f-where", "f-major"].forEach((id) => {
      document.getElementById(id).addEventListener("input", updateLivePreview);
    });

    // The same address as "Trimite unui prieten": a small page that opens the event.
    document.getElementById("btn-qr").addEventListener("click", () => {
      const ev = events.find((x) => x.id === selectedEventId);
      const base = siteData && siteData.org && siteData.org.siteUrl;
      if (!ev || !base) return showToast("Lipsește adresa site-ului (siteUrl).");
      window.ArtpulseQR.open({
        id: ev.id,
        title: ev.title,
        url: `${base}e/${ev.id}.html`,
        note: "Codul merge după ce publici evenimentul. Încearcă-l cu telefonul înainte de tipar."
      });
    });

    document.getElementById("btn-duplicate").addEventListener("click", () => {
      const cur = readEventForm();
      cur.id = `${slugify(cur.title)}-copie-${Date.now().toString().slice(-4)}`;
      cur.title = `${cur.title} (Copie)`;
      delete cur.ticketUrl;
      delete cur.archiveUrl;
      delete cur.facebookUrl;
      delete cur.gallery;
      delete cur.status;
      events.unshift(cur);
      saveDrafts();
      loadEventIntoForm(cur.id);
      showToast("Eveniment duplicat.");
    });

    document.getElementById("btn-delete").addEventListener("click", () => {
      const ev = events.find((x) => x.id === selectedEventId);
      if (!ev || !window.confirm(`Ștergi evenimentul „${ev.title}”?`)) return;
      events = events.filter((x) => x.id !== selectedEventId);
      saveDrafts();
      if (events.length) loadEventIntoForm(events[0].id);
      else startNewEvent();
      showToast("Eveniment șters.");
    });

    document.getElementById("admin-search").addEventListener("input", (e) => {
      searchQuery = e.target.value;
      renderEventList();
    });

    document.querySelectorAll("[data-admin-filter]").forEach((btn) => {
      btn.addEventListener("click", () => {
        adminFilter = btn.getAttribute("data-admin-filter");
        document.querySelectorAll("[data-admin-filter]").forEach((b) => b.classList.remove("is-active"));
        btn.classList.add("is-active");
        renderEventList();
      });
    });

    bindUpload("f-image-upload", "event-form", (path) => {
      const name = path.split("/").pop();
      document.getElementById("f-image").add(new Option(`${name} (nouă)`, path, true, true));
      document.getElementById("upload-label").textContent = `Pregătită: ${name}`;
      updateLivePreview();
    });
    document.getElementById("f-image").addEventListener("change", updateLivePreview);

    ["event-form", "site-content-form", "artist-form", "extras-form", "english-form"].forEach((id) => {
      document.getElementById(id).addEventListener("input", () => dirtyForms.add(id));
    });
    // Photos wait only in memory, so closing the page would lose them.
    window.addEventListener("beforeunload", (e) => {
      if (dirtyForms.size || Object.keys(pendingImages).length) e.preventDefault();
    });

    document.getElementById("s-org-iban").addEventListener("input", (e) => {
      const ok = !e.target.value.trim() || isValidIban(e.target.value);
      e.target.setCustomValidity(ok ? "" : "IBAN-ul nu este valid. Verifică cifrele.");
    });

    // Site Content form
    document.getElementById("site-content-form").addEventListener("submit", (e) => {
      e.preventDefault();
      siteData.hero = Object.assign({}, siteData.hero, {
        headline: document.getElementById("s-hero-headline").value.trim(),
        ctaLabel: document.getElementById("s-hero-cta").value.trim()
      });
      siteData.story = Object.assign({}, siteData.story, {
        headline: document.getElementById("s-story-headline").value.trim(),
        body: document.getElementById("s-story-body").value.trim()
      });
      siteData.org = Object.assign({}, siteData.org, {
        cif: document.getElementById("s-org-cif").value.trim(),
        iban: document.getElementById("s-org-iban").value.trim(),
        email: document.getElementById("s-org-email").value.trim(),
        phone: document.getElementById("s-org-phone").value.trim()
      });
      siteData.donations = Object.assign({}, siteData.donations, {
        form230Url: normalizeUrl(document.getElementById("s-don-230-url").value),
        onlineUrl: normalizeUrl(document.getElementById("s-don-online-url").value),
        sponsorsUrl: normalizeUrl(document.getElementById("s-don-sponsors-url").value),
        form230Body: document.getElementById("s-don-230-body").value.trim()
      });
      siteData.links = Object.assign({}, siteData.links, {
        instagram: normalizeUrl(document.getElementById("s-link-ig").value),
        facebook: normalizeUrl(document.getElementById("s-link-fb").value),
        youtube: normalizeUrl(document.getElementById("s-link-yt").value),
        newsletter: normalizeUrl(document.getElementById("s-link-news").value),
        volunteer: normalizeUrl(document.getElementById("s-link-vol").value),
        artistApply: normalizeUrl(document.getElementById("s-link-art").value),
        report2025: normalizeUrl(document.getElementById("s-link-rep25").value),
        report2024: normalizeUrl(document.getElementById("s-link-rep24").value)
      });
      loadSiteContentForm();
      if (saveDrafts()) showToast("Textele și linkurile au fost salvate în draft!");
    });

    document.getElementById("english-form").addEventListener("submit", (e) => {
      e.preventDefault();
      saveEnglish();
    });
    document.getElementById("btn-preview-en").addEventListener("click", () => {
      if (confirmUnsaved() && saveDrafts()) window.open("../index.html?draft=1&lang=en", "_blank", "noopener");
    });

    // Pages & features
    document.getElementById("extras-form").addEventListener("submit", (e) => {
      e.preventDefault();
      saveExtrasForm();
    });
    document.querySelectorAll("[data-add]").forEach((btn) => btn.addEventListener("click", () => {
      dirtyForms.add("extras-form");
      addRow(btn.dataset.add, {}, -1).querySelector("input").focus();
    }));
    bindUpload("f-gallery-upload", "event-form", (path) => {
      gallery.push(path);
      renderThumbs("f-gallery", gallery, "event-form");
    });
    bindUpload("a-image-upload", "artist-form", (path) => {
      artistImage = [path];
      renderThumbs("a-image", artistImage, "artist-form");
    });

    // Artists CRUD
    document.getElementById("btn-new-artist").addEventListener("click", () => {
      if (confirmUnsaved("artist-form")) startNewArtist();
    });
    document.getElementById("artist-form").addEventListener("submit", (e) => {
      e.preventDefault();
      if (!siteData.artists) siteData.artists = [];
      const name = document.getElementById("a-name").value.trim();
      const obj = {
        id: selectedArtistId || uniqueId(slugify(name) || "artist", siteData.artists),
        name,
        role: document.getElementById("a-role").value.trim(),
        tag: document.getElementById("a-tag").value.trim(),
        accent: document.getElementById("a-accent").value,
        bio: document.getElementById("a-bio").value.trim(),
        image: artistImage[0] || ""
      };
      const idx = siteData.artists.findIndex((x) => x.id === selectedArtistId);
      if (idx >= 0) siteData.artists[idx] = Object.assign({}, siteData.artists[idx], obj);
      else siteData.artists.push(obj);
      selectedArtistId = obj.id;
      saveDrafts();
      loadArtistIntoForm(obj.id);
      showToast("Ansamblu salvat în draft!");
    });

    document.getElementById("btn-delete-artist").addEventListener("click", () => {
      if (!selectedArtistId || !siteData.artists) return;
      const a = siteData.artists.find((x) => x.id === selectedArtistId);
      if (!a || !window.confirm(`Ștergi „${a.name}”?`)) return;
      siteData.artists = siteData.artists.filter((x) => x.id !== selectedArtistId);
      saveDrafts();
      if (siteData.artists.length) loadArtistIntoForm(siteData.artists[0].id);
      else startNewArtist();
      showToast("Ansamblu șters.");
    });

    // Publish / GH settings
    const cfg = getGhConfig();
    document.getElementById("gh-owner").value = cfg.owner || "GainaOctavian";
    document.getElementById("gh-repo").value = cfg.repo || "artpulse";
    document.getElementById("gh-branch").value = cfg.branch || "main";
    document.getElementById("gh-token").value = cfg.token || "";

    document.getElementById("btn-save-gh").addEventListener("click", () => {
      const next = {
        owner: document.getElementById("gh-owner").value.trim() || "GainaOctavian",
        repo: document.getElementById("gh-repo").value.trim() || "artpulse",
        branch: document.getElementById("gh-branch").value.trim() || "main",
        token: document.getElementById("gh-token").value.trim()
      };
      localStorage.setItem(GH_CONFIG_KEY, JSON.stringify(next));
      updateSyncBadge();
      showToast(next.token ? "Conexiune GitHub salvată!" : "Salvat în mod demo.");
    });

    document.getElementById("btn-disconnect-gh").addEventListener("click", () => {
      localStorage.removeItem(GH_CONFIG_KEY);
      document.getElementById("gh-token").value = "";
      updateSyncBadge();
      showToast("Deconectat — mod Demo activ.");
    });

    document.getElementById("btn-download-events").addEventListener("click", () => downloadJson(events, "events.json"));
    document.getElementById("btn-download-site").addEventListener("click", () => downloadJson(siteData, "site.json"));
    document.getElementById("btn-reset-all").addEventListener("click", async () => {
      if (!window.confirm("Ștergi toate modificările nepublicate din acest browser?")) return;
      pendingImages = {};
      await loadAllData(true);
      showToast("Drafturile locale au fost resetate la versiunea de pe site.");
    });
  }

  // A draft wins only while it holds unpublished edits; otherwise the published version is loaded.
  async function loadOne(field, draftKey, url, forceRemote) {
    const base = readJson(BASE_KEY) || {};
    const draft = forceRemote ? null : readJson(draftKey);
    // GitHub Pages can serve the old file for a while after publishing.
    const justPublished = Date.now() - (base.publishedAt || 0) < 10 * 60 * 1000;
    if (draft && (justPublished || JSON.stringify(draft) !== base[field])) return draft;
    try {
      const res = await fetch(url, { cache: "no-store" });
      if (!res.ok) return draft;
      const data = await res.json();
      base[field] = JSON.stringify(field === "events" ? sortEvents(data) : data);
      localStorage.setItem(BASE_KEY, JSON.stringify(base));
      localStorage.removeItem(draftKey);
      return data;
    } catch (_e) {
      return draft;
    }
  }

  async function loadAllData(forceRemote) {
    const loadedEvents = await loadOne("events", DRAFT_EVENTS_KEY, "../data/events.json", forceRemote);
    const loadedSite = await loadOne("site", DRAFT_SITE_KEY, "../data/site.json", forceRemote);
    const loadedEnglish = await loadOne("en", DRAFT_EN_KEY, "../data/en.json", forceRemote);
    loadFailed = !loadedEvents || !loadedSite || !loadedEnglish;
    if (loadFailed) showToast("Datele site-ului nu s-au putut încărca. Reîncarcă pagina.");
    english = loadedEnglish || {};
    events = sortEvents(loadedEvents || []);
    siteData = loadedSite || { org: {}, hero: {}, story: {}, artists: [], donations: {}, links: {} };

    if (events.length) loadEventIntoForm(events[0].id);
    else startNewEvent();

    loadSiteContentForm();
    loadExtrasForm();
    dirtyForms.delete("english-form");
    renderEnglish();
    if (siteData.artists && siteData.artists.length) loadArtistIntoForm(siteData.artists[0].id);
    else startNewArtist();
  }

  async function init() {
    updateSyncBadge();
    bindAll();
    await loadAllData(false);
  }

  document.addEventListener("DOMContentLoaded", init);
})();
