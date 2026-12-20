/**
 * Asociația Artpulse — 4-Tab Non-Technical Admin Studio
 * Manages data/events.json, data/site.json (texts, donations, links, artists),
 * live preview (?draft=1 across all pages), and 1-click GitHub Pages publish.
 */
(function () {
  "use strict";

  const THEMES = window.ARTPULSE_THEMES || {};
  const DRAFT_EVENTS_KEY = "artpulse_admin_events_draft_v1";
  const DRAFT_SITE_KEY = "artpulse_admin_site_draft_v1";
  const GH_CONFIG_KEY = "artpulse_admin_gh_config_v1";

  const MONTHS_SHORT = ["IAN", "FEB", "MAR", "APR", "MAI", "IUN", "IUL", "AUG", "SEP", "OCT", "NOI", "DEC"];
  const MONTHS_LONG = [
    "Ianuarie", "Februarie", "Martie", "Aprilie", "Mai", "Iunie",
    "Iulie", "August", "Septembrie", "Octombrie", "Noiembrie", "Decembrie"
  ];

  let events = [];
  let siteData = null;
  let selectedEventId = null;
  let selectedArtistId = null;
  let adminFilter = "all";
  let searchQuery = "";
  let selectedThemeId = "gradina-vara";
  let pendingImages = {};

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
      if (siteData) localStorage.setItem(DRAFT_SITE_KEY, JSON.stringify(siteData));
    } catch (_e) {}
  }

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
    ["events", "content", "artists", "publish"].forEach((name) => {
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
        <button type="button" class="theme-option-btn ${t.id === selectedThemeId ? "is-selected" : ""}" data-pick-theme="${t.id}">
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
        renderThemePicker();
        updateLivePreview();
      });
    });
  }

  function renderEventList() {
    const listEl = document.getElementById("admin-event-list");
    const countEl = document.getElementById("events-count");
    if (!listEl) return;

    const q = searchQuery.trim().toLowerCase();
    const filtered = events.filter((ev) => {
      const st = getStatus(ev);
      const okFilter = adminFilter === "all" || st === adminFilter;
      const okSearch = !q ||
        (ev.title || "").toLowerCase().includes(q) ||
        (ev.where || "").toLowerCase().includes(q) ||
        (ev.who || "").toLowerCase().includes(q);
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
        <button type="button" class="admin-event-item ${active ? "is-selected" : ""}" data-admin-id="${ev.id}">
          <div class="admin-event-item-top">
            <span class="font-label" style="color:var(--on-surface-variant);">
              ${st === "upcoming" ? "VIITOR" : `ARHIVĂ ${ev.year}`} · ${ev.displayDate}
            </span>
            <span class="theme-dot-inline" style="background:${themeObj.vars["--primary"]}"></span>
          </div>
          <div class="admin-event-item-title">${ev.title}</div>
        </button>
      `;
    }).join("");

    listEl.querySelectorAll("[data-admin-id]").forEach((btn) => {
      btn.addEventListener("click", () => loadEventIntoForm(btn.getAttribute("data-admin-id")));
    });
  }

  function loadEventIntoForm(id) {
    const ev = events.find((e) => e.id === id);
    if (!ev) return;
    selectedEventId = ev.id;
    selectedThemeId = ev.theme || "gradina-vara";

    document.getElementById("form-mode-label").textContent = "Editezi eveniment";
    document.getElementById("form-heading").textContent = ev.title;
    document.getElementById("btn-duplicate").hidden = false;
    document.getElementById("btn-delete").hidden = false;

    document.getElementById("f-title").value = ev.title || "";
    document.getElementById("f-date").value = ev.date || "";
    document.getElementById("f-end-date").value = ev.endDate || "";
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
    document.getElementById("f-link").value = ev.ticketUrl || ev.archiveUrl || "";
    document.getElementById("upload-label").textContent = "Încarcă poză nouă (.jpg / .png / .webp)";

    renderThemePicker();
    renderEventList();
    updateLivePreview();
  }

  function startNewEvent() {
    selectedEventId = null;
    selectedThemeId = "gradina-vara";
    const nextMonth = new Date();
    nextMonth.setMonth(nextMonth.getMonth() + 1);

    document.getElementById("form-mode-label").textContent = "Eveniment nou";
    document.getElementById("form-heading").textContent = "Adaugă în calendar";
    document.getElementById("btn-duplicate").hidden = true;
    document.getElementById("btn-delete").hidden = true;

    document.getElementById("f-title").value = "";
    document.getElementById("f-date").value = nextMonth.toISOString().slice(0, 10);
    document.getElementById("f-end-date").value = "";
    document.getElementById("f-time").value = "19:00";
    document.getElementById("f-category").value = "Festival";
    document.getElementById("f-major").checked = false;
    document.getElementById("f-what").value = "";
    document.getElementById("f-who").value = "";
    document.getElementById("f-where").value = "Grădina Casei Filipescu-Cesianu, Calea Victoriei 151, București";
    document.getElementById("f-partner").value = "Muzeul Municipiului București";
    document.getElementById("f-image").value = "assets/images/hero-gradina.jpg";
    document.getElementById("f-link").value = "";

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
    const linkVal = document.getElementById("f-link").value.trim();

    const obj = {
      id: selectedEventId || `${slugify(title)}-${y || 2027}`,
      title: title || "Eveniment fără titlu",
      date: dateVal,
      displayDate: formatDisplayDate(dateVal, endVal),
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
      mapUrl: "#harta-placeholder",
      image: document.getElementById("f-image").value
    };
    if (endVal) obj.endDate = endVal;
    if (getStatus(obj) === "upcoming") obj.ticketUrl = linkVal || "#bilete-placeholder";
    else obj.archiveUrl = linkVal || "#galerie-placeholder";
    return obj;
  }

  function updateLivePreview() {
    const ev = readEventForm();
    const themeObj = THEMES[ev.theme] || THEMES["gradina-vara"];
    const status = getStatus(ev);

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
    document.getElementById("s-hero-kicker").value = hero.kicker || "";
    document.getElementById("s-hero-cta").value = hero.ctaLabel || "";
    document.getElementById("s-story-headline").value = story.headline || "";
    document.getElementById("s-story-body").value = story.body || "";

    document.getElementById("s-org-cif").value = org.cif || "";
    document.getElementById("s-org-iban").value = org.iban || "";
    document.getElementById("s-org-email").value = org.email || "";
    document.getElementById("s-org-phone").value = org.phone || "";
    document.getElementById("s-don-230-url").value = don.form230Url || "";
    document.getElementById("s-don-online-url").value = don.onlineUrl || "";
    document.getElementById("s-don-230-body").value = don.form230Body || "";

    document.getElementById("s-link-ig").value = links.instagram || "";
    document.getElementById("s-link-fb").value = links.facebook || "";
    document.getElementById("s-link-yt").value = links.youtube || "";
    document.getElementById("s-link-vol").value = links.volunteer || "";
    document.getElementById("s-link-art").value = links.artistApply || "";
    document.getElementById("s-link-mmb").value = links.mmb || "";
  }

  /* ======================= TAB 3: ARTISTS ======================= */
  function renderArtistsList() {
    const listEl = document.getElementById("admin-artist-list");
    const countEl = document.getElementById("artists-count");
    const artists = (siteData && siteData.artists) || [];
    if (countEl) countEl.textContent = String(artists.length);
    if (!listEl) return;

    listEl.innerHTML = artists.map((a) => `
      <button type="button" class="admin-event-item ${a.id === selectedArtistId ? "is-selected" : ""}" data-artist-id="${a.id}">
        <span class="font-label" style="color:var(--on-surface-variant);">${a.tag || "Ansamblu"}</span>
        <div class="admin-event-item-title">${a.name}</div>
      </button>
    `).join("");

    listEl.querySelectorAll("[data-artist-id]").forEach((btn) => {
      btn.addEventListener("click", () => loadArtistIntoForm(btn.getAttribute("data-artist-id")));
    });
  }

  function loadArtistIntoForm(id) {
    const artists = (siteData && siteData.artists) || [];
    const a = artists.find((x) => x.id === id);
    if (!a) return;
    selectedArtistId = a.id;
    document.getElementById("artist-form-heading").textContent = a.name;
    document.getElementById("btn-delete-artist").hidden = false;
    document.getElementById("a-name").value = a.name || "";
    document.getElementById("a-role").value = a.role || "";
    document.getElementById("a-tag").value = a.tag || "";
    document.getElementById("a-accent").value = a.accent || "mint";
    document.getElementById("a-bio").value = a.bio || "";
    renderArtistsList();
  }

  function startNewArtist() {
    selectedArtistId = null;
    document.getElementById("artist-form-heading").textContent = "Ansamblu / Artist nou";
    document.getElementById("btn-delete-artist").hidden = true;
    document.getElementById("a-name").value = "";
    document.getElementById("a-role").value = "";
    document.getElementById("a-tag").value = "Invitat";
    document.getElementById("a-accent").value = "mint";
    document.getElementById("a-bio").value = "";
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

  async function ghPutFile(cfg, path, base64Content, message) {
    const apiBase = `https://api.github.com/repos/${cfg.owner}/${cfg.repo}/contents/${path}`;
    const headers = {
      Authorization: `Bearer ${cfg.token}`,
      Accept: "application/vnd.github+json",
      "Content-Type": "application/json"
    };
    let sha = undefined;
    const getRes = await fetch(`${apiBase}?ref=${encodeURIComponent(cfg.branch)}`, { headers });
    if (getRes.ok) {
      const existing = await getRes.json();
      sha = existing.sha;
    }
    const body = { message, content: base64Content, branch: cfg.branch };
    if (sha) body.sha = sha;
    const putRes = await fetch(apiBase, { method: "PUT", headers, body: JSON.stringify(body) });
    if (!putRes.ok) {
      const err = await putRes.json().catch(() => ({}));
      throw new Error(err.message || `HTTP ${putRes.status}`);
    }
  }

  async function publishAllToGitHub() {
    const cfg = getGhConfig();
    if (!cfg.token) {
      switchTab("publish");
      showToast("Conectează mai întâi tokenul GitHub în tab-ul „Publicare & Domeniu”.");
      return;
    }
    const btns = [document.getElementById("btn-publish"), document.getElementById("btn-publish-2")];
    btns.forEach((b) => { if (b) b.disabled = true; });
    showToast("Se publică evenimentele și textele pe site...");

    try {
      for (const [imgPath, b64] of Object.entries(pendingImages)) {
        await ghPutFile(cfg, imgPath, b64, `Admin: upload image ${imgPath}`);
      }
      pendingImages = {};

      await ghPutFile(cfg, "data/events.json", utf8ToBase64(JSON.stringify(events, null, 2) + "\n"), "Admin: actualizare calendar evenimente");
      if (siteData) {
        await ghPutFile(cfg, "data/site.json", utf8ToBase64(JSON.stringify(siteData, null, 2) + "\n"), "Admin: actualizare texte, donații și artiști");
      }
      showToast("Publicat cu succes! Site-ul se actualizează în ~30 secunde.");
    } catch (err) {
      showToast(`Eroare publicare: ${err.message}`);
    } finally {
      btns.forEach((b) => { if (b) b.disabled = false; });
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
      saveDrafts();
      window.open("../index.html?draft=1", "_blank", "noopener");
    });
    document.getElementById("btn-publish").addEventListener("click", publishAllToGitHub);
    document.getElementById("btn-publish-2").addEventListener("click", publishAllToGitHub);

    // Events CRUD
    document.getElementById("btn-new-event").addEventListener("click", startNewEvent);
    document.getElementById("event-form").addEventListener("submit", (e) => {
      e.preventDefault();
      const updated = readEventForm();
      const idx = events.findIndex((ev) => ev.id === selectedEventId);
      if (idx >= 0) events[idx] = updated;
      else events.unshift(updated);
      events.sort((a, b) => new Date(b.date) - new Date(a.date));
      selectedEventId = updated.id;
      saveDrafts();
      loadEventIntoForm(updated.id);
      showToast("Eveniment salvat în draft!");
    });

    ["f-title", "f-date", "f-end-date", "f-time", "f-what", "f-who", "f-where", "f-major"].forEach((id) => {
      document.getElementById(id).addEventListener("input", updateLivePreview);
    });

    document.getElementById("btn-duplicate").addEventListener("click", () => {
      const cur = readEventForm();
      cur.id = `${slugify(cur.title)}-copie-${Date.now().toString().slice(-4)}`;
      cur.title = `${cur.title} (Copie)`;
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

    document.getElementById("f-image-upload").addEventListener("change", (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      const safeName = file.name.toLowerCase().replace(/[^a-z0-9._-]+/g, "-");
      const targetPath = `assets/images/${safeName}`;
      const reader = new FileReader();
      reader.onload = () => {
        const res = String(reader.result || "");
        pendingImages[targetPath] = res.includes(",") ? res.split(",")[1] : res;
        const sel = document.getElementById("f-image");
        if (!Array.from(sel.options).some((o) => o.value === targetPath)) {
          const opt = document.createElement("option");
          opt.value = targetPath;
          opt.textContent = `${safeName} (nouă)`;
          sel.appendChild(opt);
        }
        sel.value = targetPath;
        document.getElementById("upload-label").textContent = `Pregătită: ${safeName}`;
        showToast(`Poza ${safeName} pregătită pentru publicare.`);
      };
      reader.readAsDataURL(file);
    });

    // Site Content form
    document.getElementById("site-content-form").addEventListener("submit", (e) => {
      e.preventDefault();
      siteData.hero = Object.assign({}, siteData.hero, {
        headline: document.getElementById("s-hero-headline").value.trim(),
        kicker: document.getElementById("s-hero-kicker").value.trim(),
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
        form230Url: document.getElementById("s-don-230-url").value.trim(),
        onlineUrl: document.getElementById("s-don-online-url").value.trim(),
        form230Body: document.getElementById("s-don-230-body").value.trim()
      });
      siteData.links = Object.assign({}, siteData.links, {
        instagram: document.getElementById("s-link-ig").value.trim(),
        facebook: document.getElementById("s-link-fb").value.trim(),
        youtube: document.getElementById("s-link-yt").value.trim(),
        volunteer: document.getElementById("s-link-vol").value.trim(),
        artistApply: document.getElementById("s-link-art").value.trim(),
        mmb: document.getElementById("s-link-mmb").value.trim()
      });
      saveDrafts();
      showToast("Textele și linkurile au fost salvate în draft!");
    });

    // Artists CRUD
    document.getElementById("btn-new-artist").addEventListener("click", startNewArtist);
    document.getElementById("artist-form").addEventListener("submit", (e) => {
      e.preventDefault();
      if (!siteData.artists) siteData.artists = [];
      const name = document.getElementById("a-name").value.trim();
      const obj = {
        id: selectedArtistId || slugify(name),
        name,
        role: document.getElementById("a-role").value.trim(),
        tag: document.getElementById("a-tag").value.trim(),
        accent: document.getElementById("a-accent").value,
        bio: document.getElementById("a-bio").value.trim()
      };
      const idx = siteData.artists.findIndex((x) => x.id === selectedArtistId);
      if (idx >= 0) siteData.artists[idx] = obj;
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
      localStorage.removeItem(DRAFT_EVENTS_KEY);
      localStorage.removeItem(DRAFT_SITE_KEY);
      await loadAllData(true);
      showToast("Drafturile locale au fost resetate la versiunea de pe site.");
    });
  }

  async function loadAllData(forceRemote) {
    const savedEv = !forceRemote && localStorage.getItem(DRAFT_EVENTS_KEY);
    if (savedEv) {
      try { events = JSON.parse(savedEv); } catch (_e) { events = []; }
    } else {
      events = [];
    }
    if (!events.length) {
      try {
        const res = await fetch("../data/events.json", { cache: "no-store" });
        if (res.ok) events = await res.json();
      } catch (_e) {}
    }

    const savedSite = !forceRemote && localStorage.getItem(DRAFT_SITE_KEY);
    if (savedSite) {
      try { siteData = JSON.parse(savedSite); } catch (_e) { siteData = null; }
    } else {
      siteData = null;
    }
    if (!siteData) {
      try {
        const res = await fetch("../data/site.json", { cache: "no-store" });
        if (res.ok) siteData = await res.json();
      } catch (_e) {
        siteData = { org: {}, hero: {}, story: {}, artists: [], donations: {}, links: {} };
      }
    }

    events.sort((a, b) => new Date(b.date) - new Date(a.date));
    if (events.length) loadEventIntoForm(events[0].id);
    else startNewEvent();

    loadSiteContentForm();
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
