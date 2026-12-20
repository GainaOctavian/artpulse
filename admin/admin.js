/**
 * Asociația Artpulse — Admin Panel Logic
 * Non-technical CRUD for data/events.json + live theme preview + 1-click GitHub Pages publish.
 */
(function () {
  "use strict";

  const THEMES = window.ARTPULSE_THEMES || {};
  const DRAFT_KEY = "artpulse_admin_events_draft_v1";
  const GH_CONFIG_KEY = "artpulse_admin_gh_config_v1";

  const MONTHS_SHORT = ["IAN", "FEB", "MAR", "APR", "MAI", "IUN", "IUL", "AUG", "SEP", "OCT", "NOI", "DEC"];
  const MONTHS_LONG = [
    "Ianuarie", "Februarie", "Martie", "Aprilie", "Mai", "Iunie",
    "Iulie", "August", "Septembrie", "Octombrie", "Noiembrie", "Decembrie"
  ];

  let events = [];
  let selectedId = null;
  let adminFilter = "all";
  let searchQuery = "";
  let selectedThemeId = "gradina-vara";
  let pendingImages = {}; // path -> base64 content (without data URI prefix)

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
      if (ey === y && em === m) {
        return `${d} – ${ed} ${MONTHS_LONG[m - 1]} ${y}`;
      }
      return `${d} ${MONTHS_LONG[m - 1]} – ${ed} ${MONTHS_LONG[em - 1]} ${ey}`;
    }
    return `${d} ${MONTHS_LONG[m - 1]} ${y}`;
  }

  function slugify(str) {
    return (str || "eveniment")
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "")
      .slice(0, 36);
  }

  function saveDraft() {
    try {
      localStorage.setItem(DRAFT_KEY, JSON.stringify(events));
    } catch (_err) {
      // Ignore quota errors
    }
  }

  function getGhConfig() {
    try {
      return JSON.parse(localStorage.getItem(GH_CONFIG_KEY) || "null") || {
        owner: "GainaOctavian",
        repo: "artpulse",
        branch: "main",
        token: ""
      };
    } catch (_err) {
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

  function renderThemePicker() {
    const box = document.getElementById("theme-options");
    if (!box) return;
    box.innerHTML = Object.values(THEMES)
      .map((t) => {
        const active = t.id === selectedThemeId;
        return `
          <button type="button" class="theme-option-btn ${active ? "is-selected" : ""}" data-pick-theme="${t.id}">
            <div class="theme-swatches-row">
              <span style="background:${t.vars["--primary"]}"></span>
              <span style="background:${t.vars["--block-mint"]}"></span>
              <span style="background:${t.vars["--block-peach"]}"></span>
              <span style="background:${t.vars["--block-lavender"]}"></span>
            </div>
            <span class="theme-option-name">${t.name}</span>
          </button>
        `;
      })
      .join("");

    box.querySelectorAll("[data-pick-theme]").forEach((btn) => {
      btn.addEventListener("click", () => {
        selectedThemeId = btn.getAttribute("data-pick-theme");
        renderThemePicker();
        updateLivePreview();
      });
    });
  }

  function renderList() {
    const listEl = document.getElementById("admin-event-list");
    const countEl = document.getElementById("events-count");
    if (!listEl) return;

    const q = searchQuery.trim().toLowerCase();
    const filtered = events.filter((ev) => {
      const st = getStatus(ev);
      const okFilter = adminFilter === "all" || st === adminFilter;
      const okSearch =
        !q ||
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

    listEl.innerHTML = filtered
      .map((ev) => {
        const st = getStatus(ev);
        const active = ev.id === selectedId;
        const themeObj = THEMES[ev.theme] || THEMES["gradina-vara"];
        const dot = themeObj.vars["--primary"];
        return `
          <button type="button" class="admin-event-item ${active ? "is-selected" : ""}" data-admin-id="${ev.id}">
            <div class="admin-event-item-top">
              <span class="font-label" style="color:var(--on-surface-variant);">
                ${st === "upcoming" ? "VIITOR" : `ARHIVĂ ${ev.year}`} · ${ev.displayDate}
              </span>
              <span class="theme-dot-inline" style="background:${dot}" title="${ev.themeLabel || themeObj.name}"></span>
            </div>
            <div class="admin-event-item-title">${ev.title}</div>
          </button>
        `;
      })
      .join("");

    listEl.querySelectorAll("[data-admin-id]").forEach((btn) => {
      btn.addEventListener("click", () => {
        loadEventIntoForm(btn.getAttribute("data-admin-id"));
      });
    });
  }

  function loadEventIntoForm(id) {
    const ev = events.find((e) => e.id === id);
    if (!ev) return;
    selectedId = ev.id;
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
    renderList();
    updateLivePreview();
  }

  function startNewEvent() {
    selectedId = null;
    selectedThemeId = "gradina-vara";
    const nextMonth = new Date();
    nextMonth.setMonth(nextMonth.getMonth() + 1);
    const iso = nextMonth.toISOString().slice(0, 10);

    document.getElementById("form-mode-label").textContent = "Eveniment nou";
    document.getElementById("form-heading").textContent = "Adaugă în calendar";
    document.getElementById("btn-duplicate").hidden = true;
    document.getElementById("btn-delete").hidden = true;
    document.getElementById("f-title").value = "";
    document.getElementById("f-date").value = iso;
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
    renderList();
    updateLivePreview();
    document.getElementById("f-title").focus();
  }

  function readFormValues() {
    const dateVal = document.getElementById("f-date").value;
    const endVal = document.getElementById("f-end-date").value;
    const [y, m, d] = (dateVal || "2027-07-01").split("-").map(Number);
    const themeObj = THEMES[selectedThemeId] || THEMES["gradina-vara"];
    const title = document.getElementById("f-title").value.trim();
    const linkVal = document.getElementById("f-link").value.trim();

    const obj = {
      id: selectedId || `${slugify(title)}-${y || 2027}`,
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
    if (getStatus(obj) === "upcoming") {
      obj.ticketUrl = linkVal || "#bilete-placeholder";
    } else {
      obj.archiveUrl = linkVal || "#galerie-placeholder";
    }
    return obj;
  }

  function updateLivePreview() {
    const ev = readFormValues();
    const themeObj = THEMES[ev.theme] || THEMES["gradina-vara"];
    const status = getStatus(ev);

    const surface = document.getElementById("pv-surface");
    surface.style.backgroundColor = themeObj.vars["--block-cream"];
    surface.style.color = themeObj.vars["--on-surface"];

    const badge = document.getElementById("pv-badge");
    badge.textContent = themeObj.name;
    badge.style.backgroundColor = themeObj.vars["--primary"];
    badge.style.color = themeObj.vars["--on-primary"];

    document.getElementById("pv-status").textContent =
      status === "upcoming" ? "Eveniment Viitor" : `Arhivă ${ev.year}`;
    document.getElementById("pv-date").textContent = `${ev.displayDate || "Data"} · Ora ${ev.time}`;
    document.getElementById("pv-title").textContent = ev.title || "Titlu eveniment";
    document.getElementById("pv-what").textContent = ev.what || "Descrierea evenimentului va apărea aici...";

    const whoBox = document.getElementById("pv-who-box");
    whoBox.style.backgroundColor = themeObj.vars["--block-mint"];
    document.getElementById("pv-who").textContent = ev.who || "Artiști / ansambluri...";

    const whereBox = document.getElementById("pv-where-box");
    whereBox.style.backgroundColor = themeObj.vars["--block-peach"];
    document.getElementById("pv-where").textContent = ev.where || "Locație...";
  }

  async function ghPutFile(cfg, path, base64Content, message) {
    const apiBase = `https://api.github.com/repos/${cfg.owner}/${cfg.repo}/contents/${path}`;
    const headers = {
      Authorization: `Bearer ${cfg.token}`,
      Accept: "application/vnd.github+json",
      "Content-Type": "application/json"
    };

    // Fetch existing SHA if file exists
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

  function utf8ToBase64(str) {
    const bytes = new TextEncoder().encode(str);
    let bin = "";
    bytes.forEach((b) => { bin += String.fromCharCode(b); });
    return btoa(bin);
  }

  async function publishToGitHub() {
    const cfg = getGhConfig();
    if (!cfg.token) {
      document.getElementById("connect-modal").hidden = false;
      showToast("Conectează mai întâi tokenul GitHub sau descarcă events.json.");
      return;
    }

    const btn = document.getElementById("btn-publish");
    btn.disabled = true;
    showToast("Se publică modificările pe site...");

    try {
      // Upload any newly attached images first
      for (const [imgPath, b64] of Object.entries(pendingImages)) {
        await ghPutFile(cfg, imgPath, b64, `Admin: upload image ${imgPath}`);
      }
      pendingImages = {};

      // Upload data/events.json
      const jsonPretty = JSON.stringify(events, null, 2) + "\n";
      await ghPutFile(cfg, "data/events.json", utf8ToBase64(jsonPretty), "Admin: actualizare calendar evenimente Artpulse");

      showToast("Publicat! Site-ul se actualizează automat în ~30 secunde.");
    } catch (err) {
      showToast(`Eroare la publicare: ${err.message}`);
    } finally {
      btn.disabled = false;
    }
  }

  function bindEvents() {
    document.getElementById("btn-new-event").addEventListener("click", startNewEvent);

    document.getElementById("event-form").addEventListener("submit", (e) => {
      e.preventDefault();
      const updated = readFormValues();
      const idx = events.findIndex((ev) => ev.id === selectedId);
      if (idx >= 0) {
        events[idx] = updated;
      } else {
        events.unshift(updated);
      }
      events.sort((a, b) => new Date(b.date) - new Date(a.date));
      selectedId = updated.id;
      saveDraft();
      renderList();
      updateLivePreview();
      document.getElementById("form-heading").textContent = updated.title;
      showToast("Salvat în listă! Apasă „Publică pe site” sau „Previzualizează site”.");
    });

    ["f-title", "f-date", "f-end-date", "f-time", "f-what", "f-who", "f-where", "f-major"].forEach((id) => {
      document.getElementById(id).addEventListener("input", updateLivePreview);
    });

    document.getElementById("btn-duplicate").addEventListener("click", () => {
      const current = readFormValues();
      current.id = `${slugify(current.title)}-copie-${Date.now().toString().slice(-4)}`;
      current.title = `${current.title} (Copie)`;
      events.unshift(current);
      saveDraft();
      loadEventIntoForm(current.id);
      showToast("Eveniment duplicat — modifică data și salvează.");
    });

    document.getElementById("btn-delete").addEventListener("click", () => {
      if (!selectedId) return;
      const ev = events.find((e) => e.id === selectedId);
      if (!ev || !window.confirm(`Ștergi evenimentul „${ev.title}”?`)) return;
      events = events.filter((e) => e.id !== selectedId);
      saveDraft();
      if (events.length) {
        loadEventIntoForm(events[0].id);
      } else {
        startNewEvent();
      }
      showToast("Eveniment șters din listă.");
    });

    document.getElementById("admin-search").addEventListener("input", (e) => {
      searchQuery = e.target.value;
      renderList();
    });

    document.querySelectorAll("[data-admin-filter]").forEach((btn) => {
      btn.addEventListener("click", () => {
        adminFilter = btn.getAttribute("data-admin-filter");
        document.querySelectorAll("[data-admin-filter]").forEach((b) => b.classList.remove("is-active"));
        btn.classList.add("is-active");
        renderList();
      });
    });

    // Image file upload -> prepare for GitHub push
    document.getElementById("f-image-upload").addEventListener("change", (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      const safeName = file.name.toLowerCase().replace(/[^a-z0-9._-]+/g, "-");
      const targetPath = `assets/images/${safeName}`;
      const reader = new FileReader();
      reader.onload = () => {
        const result = String(reader.result || "");
        const b64 = result.includes(",") ? result.split(",")[1] : result;
        pendingImages[targetPath] = b64;
        const sel = document.getElementById("f-image");
        if (!Array.from(sel.options).some((o) => o.value === targetPath)) {
          const opt = document.createElement("option");
          opt.value = targetPath;
          opt.textContent = `${safeName} (nouă)`;
          sel.appendChild(opt);
        }
        sel.value = targetPath;
        document.getElementById("upload-label").textContent = `Pregătită: ${safeName}`;
        showToast(`Poza ${safeName} va fi urcată la publicare.`);
      };
      reader.readAsDataURL(file);
    });

    // Preview on live site using draft
    document.getElementById("btn-preview-site").addEventListener("click", () => {
      saveDraft();
      window.open("../index.html?draft=1", "_blank", "noopener");
    });

    // Download JSON backup
    document.getElementById("btn-download-json").addEventListener("click", () => {
      const blob = new Blob([JSON.stringify(events, null, 2) + "\n"], { type: "application/json;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "events.json";
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      showToast("Fișierul events.json a fost descărcat.");
    });

    // Reset local draft
    document.getElementById("btn-reset-draft").addEventListener("click", async () => {
      localStorage.removeItem(DRAFT_KEY);
      await loadEvents(true);
      showToast("S-a reîncărcat versiunea oficială de pe site.");
    });

    // Publish button
    document.getElementById("btn-publish").addEventListener("click", publishToGitHub);

    // GitHub Connect Modal
    const modal = document.getElementById("connect-modal");
    document.getElementById("btn-open-connect").addEventListener("click", () => {
      const cfg = getGhConfig();
      document.getElementById("gh-owner").value = cfg.owner || "GainaOctavian";
      document.getElementById("gh-repo").value = cfg.repo || "artpulse";
      document.getElementById("gh-branch").value = cfg.branch || "main";
      document.getElementById("gh-token").value = cfg.token || "";
      modal.hidden = false;
    });

    document.getElementById("btn-close-connect").addEventListener("click", () => {
      modal.hidden = true;
    });

    document.getElementById("btn-save-gh").addEventListener("click", () => {
      const cfg = {
        owner: document.getElementById("gh-owner").value.trim() || "GainaOctavian",
        repo: document.getElementById("gh-repo").value.trim() || "artpulse",
        branch: document.getElementById("gh-branch").value.trim() || "main",
        token: document.getElementById("gh-token").value.trim()
      };
      localStorage.setItem(GH_CONFIG_KEY, JSON.stringify(cfg));
      updateSyncBadge();
      modal.hidden = true;
      showToast(cfg.token ? "Conexiune GitHub salvată!" : "Salvat în mod demo (fără token).");
    });

    document.getElementById("btn-disconnect-gh").addEventListener("click", () => {
      localStorage.removeItem(GH_CONFIG_KEY);
      document.getElementById("gh-token").value = "";
      updateSyncBadge();
      modal.hidden = true;
      showToast("Deconectat — panoul rulează în mod Demo.");
    });
  }

  async function loadEvents(forceRemote) {
    const saved = !forceRemote && localStorage.getItem(DRAFT_KEY);
    if (saved) {
      try {
        events = JSON.parse(saved);
      } catch (_e) {
        events = [];
      }
    }

    if (!events.length) {
      try {
        const res = await fetch("../data/events.json", { cache: "no-store" });
        if (res.ok) events = await res.json();
      } catch (_err) {
        events = [];
      }
    }

    events.sort((a, b) => new Date(b.date) - new Date(a.date));
    if (events.length) {
      loadEventIntoForm(events[0].id);
    } else {
      startNewEvent();
    }
  }

  async function init() {
    updateSyncBadge();
    bindEvents();
    await loadEvents(false);
  }

  document.addEventListener("DOMContentLoaded", init);
})();
