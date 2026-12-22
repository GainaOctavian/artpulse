/**
 * Asociația Artpulse — Shared Site Shell, Data Loader & Adaptive Pastel Engine
 * Loaded on every public page (index, calendar, artisti, despre, sustine).
 * Automatically syncs theme with the next upcoming major event, remembers user mood
 * across page navigation, and supports ?draft=1 preview from /admin/.
 */
(function () {
  "use strict";

  const THEMES = window.ARTPULSE_THEMES || {};
  const { esc, safeUrl, buildICS } = window.ArtpulseUtils;
  const DRAFT_EVENTS_KEY = "artpulse_admin_events_draft_v1";
  const DRAFT_SITE_KEY = "artpulse_admin_site_draft_v1";
  const SESSION_MOOD_KEY = "artpulse_session_mood_v1";

  const state = {
    site: null,
    events: [],
    nextMajorEvent: null,
    activeThemeId: "gradina-vara",
    isManualTheme: false,
    isDraft: false
  };

  function isDraftMode() {
    return new URLSearchParams(window.location.search).get("draft") === "1";
  }

  function withDraftParam(href) {
    if (!state.isDraft || !href || href.startsWith("#") || href.startsWith("http")) return href;
    return href.includes("?") ? `${href}&draft=1` : `${href}?draft=1`;
  }

  function getEventStatus(ev) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const refDate = new Date((ev.endDate || ev.date) + "T23:59:59");
    return refDate >= today ? "upcoming" : "past";
  }

  function findNextMajorEvent(list) {
    const upcoming = list
      .filter((e) => getEventStatus(e) === "upcoming")
      .sort((a, b) => new Date(a.date) - new Date(b.date));
    return upcoming.find((e) => e.major) || upcoming[0] || list[0] || null;
  }

  function showToast(message) {
    let el = document.getElementById("toast");
    if (!el) {
      el = document.createElement("div");
      el.id = "toast";
      el.className = "toast";
      el.setAttribute("role", "status");
      el.setAttribute("aria-live", "polite");
      document.body.appendChild(el);
    }
    el.textContent = message;
    el.classList.add("is-visible");
    window.clearTimeout(el._timer);
    el._timer = window.setTimeout(() => el.classList.remove("is-visible"), 2800);
  }

  function copyText(text, label) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(() => showToast(`${label} copiat!`));
    } else {
      showToast(`${label}: ${text}`);
    }
  }

  function downloadICS(ev) {
    const blob = new Blob([buildICS(ev)], { type: "text/calendar;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `artpulse-${ev.id}.ics`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    showToast("Fișierul .ics a fost descărcat pentru calendarul tău!");
  }

  function applyTheme(themeId, options) {
    const opts = options || {};
    const theme = THEMES[themeId] || THEMES["gradina-vara"];
    if (!theme) return;

    state.activeThemeId = theme.id;
    state.isManualTheme = Boolean(opts.manual);

    try {
      if (state.isManualTheme) {
        sessionStorage.setItem(SESSION_MOOD_KEY, theme.id);
      } else {
        sessionStorage.removeItem(SESSION_MOOD_KEY);
      }
    } catch (_e) {
      // Ignore storage errors
    }

    const root = document.documentElement;
    Object.keys(theme.vars).forEach((key) => {
      root.style.setProperty(key, theme.vars[key]);
    });

    const statusText = document.getElementById("atmosphere-text");
    if (statusText) {
      if (!state.isManualTheme && state.nextMajorEvent) {
        statusText.innerHTML = `<strong>Atmosferă:</strong> ${theme.name} · <em>${esc(state.nextMajorEvent.title)}</em>`;
      } else if (opts.sourceEvent) {
        statusText.innerHTML = `<strong>Previzualizare:</strong> ${theme.name} · <em>${esc(opts.sourceEvent.title)}</em>`;
      } else {
        statusText.innerHTML = `<strong>Atmosferă:</strong> ${theme.name}`;
      }
    }

    document.querySelectorAll("[data-mood-btn]").forEach((btn) => {
      const id = btn.getAttribute("data-mood-btn");
      const active = (id === "auto" && !state.isManualTheme) || (state.isManualTheme && id === state.activeThemeId);
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-pressed", active ? "true" : "false");
    });

    window.dispatchEvent(new CustomEvent("artpulse:themechange", { detail: { theme, options: opts } }));
  }

  function renderShell(activePage) {
    const site = state.site;
    const org = (site && site.org) || { name: "Asociația Artpulse", shortTag: "Artpulse · 2024", cif: "49512780" };
    const links = (site && site.links) || {};

    const navItems = [
      { key: "home", label: "Acasă", href: "index.html", cls: "nav-link--mint" },
      { key: "calendar", label: "Calendar & Arhivă", href: "calendar.html", cls: "nav-link--peach" },
      { key: "artisti", label: "Artiști", href: "artisti.html", cls: "nav-link--lavender" },
      { key: "despre", label: "Despre noi", href: "despre.html", cls: "nav-link--mint" }
    ];

    const headerMount = document.getElementById("site-header-mount");
    if (headerMount) {
      const main = document.querySelector("main");
      main.id = main.id || "continut";
      main.tabIndex = -1;
      headerMount.innerHTML = `
        <a class="skip-link" href="#${main.id}">Sari la conținut</a>
        <div class="atmosphere-bar" role="region" aria-label="Atmosferă tematică adaptivă">
          <div class="container atmosphere-inner">
            <div class="atmosphere-status">
              <span class="atmosphere-dot" aria-hidden="true"></span>
              <span id="atmosphere-text"><strong>Atmosferă automată:</strong> Grădina de Vară</span>
            </div>
            <div id="atmosphere-switcher" class="atmosphere-switcher" aria-label="Previzualizează direcțiile artistice"></div>
          </div>
        </div>
        ${state.isDraft ? `
          <div class="draft-banner">
            <div class="container draft-banner-inner">
              <span><strong>Mod Previzualizare Draft</strong> — vezi modificările tale locale din panoul Admin (încă nepublicate).</span>
              <a href="admin/index.html" class="draft-banner-link">Înapoi la Admin</a>
            </div>
          </div>
        ` : ""}
        <header class="site-header">
          <div class="container header-inner">
            <a href="${withDraftParam("index.html")}" class="brand-link">
              <span class="brand-tag font-label">${esc(org.shortTag)}</span>
              <span class="brand-name font-headline">${esc(org.name)}</span>
            </a>

            <button type="button" id="mobile-menu-toggle" class="mobile-menu-btn" aria-expanded="false" aria-controls="main-nav">
              <span class="material-symbols-outlined" aria-hidden="true">menu</span>
              <span>Meniu</span>
            </button>

            <nav id="main-nav" class="main-nav" aria-label="Navigație principală">
              ${navItems.map((item) => `
                <a href="${withDraftParam(item.href)}" class="nav-link ${item.cls} ${activePage === item.key ? "is-current" : ""}" ${activePage === item.key ? 'aria-current="page"' : ""}>
                  ${item.label}
                </a>
              `).join("")}
              <a href="${withDraftParam("sustine.html")}" class="btn-primary ${activePage === "sustine" ? "is-current-cta" : ""}">
                Susține / Donează
              </a>
            </nav>
          </div>
        </header>
      `;

      // Render compact single-row mood switcher
      const shortNames = {
        "gradina-vara": "Grădină",
        "iarna-colinde": "Iarnă",
        "toamna-fest": "Toamnă",
        "opera-lirica": "Operă",
        "cyber-modern": "Electric"
      };
      const switcher = document.getElementById("atmosphere-switcher");
      const autoBtn = `<button type="button" class="mood-pill" data-mood-btn="auto" title="Sincronizat automat cu următorul eveniment major">Auto</button>`;
      const themeBtns = Object.values(THEMES)
        .map((t) => `
          <button type="button" class="mood-pill" data-mood-btn="${t.id}" title="${t.name} — ${t.seasonNote}">
            <span class="mood-swatch" style="background:${t.vars["--primary"]}"></span>
            <span>${shortNames[t.id] || t.name}</span>
          </button>
        `).join("");
      switcher.innerHTML = autoBtn + themeBtns;

      switcher.querySelectorAll("[data-mood-btn]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const id = btn.getAttribute("data-mood-btn");
          if (id === "auto") {
            const autoId = state.nextMajorEvent ? state.nextMajorEvent.theme : "gradina-vara";
            applyTheme(autoId, { manual: false });
            showToast("Atmosferă sincronizată automat cu calendarul.");
          } else {
            applyTheme(id, { manual: true });
            showToast(`Atmosferă schimbată: ${THEMES[id].name}`);
          }
        });
      });

      // Mobile menu toggle
      const toggleBtn = document.getElementById("mobile-menu-toggle");
      const navEl = document.getElementById("main-nav");
      if (toggleBtn && navEl) {
        toggleBtn.addEventListener("click", () => {
          const open = navEl.classList.toggle("is-open");
          toggleBtn.setAttribute("aria-expanded", open ? "true" : "false");
        });
      }
    }

    const footerMount = document.getElementById("site-footer-mount");
    if (footerMount) {
      footerMount.innerHTML = `
        <footer class="site-footer">
          <div class="container footer-grid">
            <div class="footer-col-brand">
              <span class="brand-tag font-label">${esc(org.shortTag)}</span>
              <h3 class="font-headline headline-md" style="margin:10px 0 6px;">${esc(org.name)}</h3>
              <p class="text-muted" style="margin:0;font-size:14px;max-width:360px;">
                ONG cultural din București dedicat tinerilor artiști, muzicii clasice, operei, jazzului și artelor vii în spații deschise comunității.
              </p>
              <span class="font-label text-muted tabular-nums" style="display:block;margin-top:12px;">
                CIF ${esc(org.cif)} · Înființată ${esc(org.founded || "2024")}
              </span>
            </div>

            <div class="footer-col">
              <span class="font-label text-muted">Explorează</span>
              <div class="footer-col-links">
                <a href="${withDraftParam("index.html")}">Acasă</a>
                <a href="${withDraftParam("calendar.html")}">Calendar &amp; Arhivă</a>
                <a href="${withDraftParam("artisti.html")}">Artiști &amp; Ansambluri</a>
                <a href="${withDraftParam("despre.html")}">Despre noi &amp; Transparență</a>
                <a href="${withDraftParam("sustine.html")}">Susține / Formular 230</a>
              </div>
            </div>

            <div class="footer-col">
              <span class="font-label text-muted">Comunitate &amp; Social</span>
              <div class="footer-col-links">
                <a href="${esc(safeUrl(links.instagram) || "#instagram")}" data-ext-label="Instagram Artpulse">Instagram</a>
                <a href="${esc(safeUrl(links.facebook) || "#facebook")}" data-ext-label="Facebook Artpulse">Facebook</a>
                <a href="${esc(safeUrl(links.youtube) || "#youtube")}" data-ext-label="YouTube Artpulse">YouTube</a>
                <a href="${esc(safeUrl(links.mmb) || "#mmb")}" data-ext-label="Muzeul Municipiului București">Muzeul Municipiului București</a>
                <a href="admin/index.html">Panou Administrare</a>
              </div>
            </div>
          </div>
          <div class="container footer-bottom">
            <span class="text-muted" style="font-size:13px;">© ${new Date().getFullYear()} ${esc([org.name, org.address].filter(Boolean).join(" · "))}</span>
            <span class="font-label text-muted">Pastel adaptiv după calendar</span>
          </div>
        </footer>
      `;
    }
  }

  // One listener that reads the href at click time, so links filled in later from site.json work.
  function bindPlaceholderLinks() {
    document.addEventListener("click", (e) => {
      const el = e.target.closest("a[href^='#']");
      const id = el ? el.getAttribute("href").slice(1) : "";
      if (!id || document.getElementById(id)) return;
      e.preventDefault();
      const label = el.getAttribute("data-ext-label") || (el.querySelector("span") || el).textContent.trim();
      showToast(state.isDraft ? `${label}: link neconfigurat, îl poți adăuga din Admin.` : `${label}: disponibil în curând.`);
    });
  }

  // Keeps the placeholder href from the HTML until site.json has a usable address.
  function setLink(id, url) {
    const el = document.getElementById(id);
    if (el && safeUrl(url)) el.href = safeUrl(url);
  }

  async function boot(activePage) {
    state.isDraft = isDraftMode();

    // Load site.json (or draft)
    if (state.isDraft) {
      try {
        const s = localStorage.getItem(DRAFT_SITE_KEY);
        if (s) state.site = JSON.parse(s);
      } catch (_e) {}
      try {
        const e = localStorage.getItem(DRAFT_EVENTS_KEY);
        if (e) state.events = JSON.parse(e);
      } catch (_e) {}
    }

    if (!state.site) {
      try {
        const res = await fetch("data/site.json", { cache: "no-store" });
        if (res.ok) state.site = await res.json();
      } catch (_e) {
        state.site = { org: { name: "Asociația Artpulse", shortTag: "Artpulse · 2024", cif: "49512780" }, links: {}, donations: {}, story: {}, artists: [], partners: [] };
      }
    }

    if (!state.events.length) {
      try {
        const res = await fetch("data/events.json", { cache: "no-store" });
        if (res.ok) state.events = await res.json();
      } catch (_e) {
        state.events = [];
      }
    }

    state.events.sort((a, b) => new Date(b.date) - new Date(a.date));
    state.nextMajorEvent = findNextMajorEvent(state.events);

    renderShell(activePage);

    // Restore session mood if user manually chose one, otherwise auto from next major event
    let savedMood = null;
    try { savedMood = sessionStorage.getItem(SESSION_MOOD_KEY); } catch (_e) {}
    if (savedMood && THEMES[savedMood]) {
      applyTheme(savedMood, { manual: true });
    } else {
      applyTheme(state.nextMajorEvent ? state.nextMajorEvent.theme : "gradina-vara", { manual: false });
    }

    const cif = state.site && state.site.org && state.site.org.cif;
    if (cif) document.querySelectorAll("[data-cif]").forEach((el) => { el.textContent = cif; });

    bindPlaceholderLinks();
    return state;
  }

  window.ArtpulseShell = {
    boot,
    state,
    applyTheme,
    getEventStatus,
    showToast,
    copyText,
    downloadICS,
    withDraftParam,
    setLink
  };
})();
