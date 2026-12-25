/**
 * Asociația Artpulse — Shared Site Shell, Data Loader & Adaptive Pastel Engine
 * Loaded on every public page (index, calendar, artisti, despre, sustine).
 * Automatically syncs theme with the next upcoming major event, remembers user mood
 * across page navigation, and supports ?draft=1 preview from /admin/.
 */
(function () {
  "use strict";

  const THEMES = window.ARTPULSE_THEMES || {};
  const { STATUS, esc, safeUrl, buildICS, dateParts, t, setLang, localize, localizeEvent } = window.ArtpulseUtils;
  const { poster, pulsePath } = window.ArtpulseArt;
  const DEFAULT_IMAGES = ["assets/images/hero-gradina.jpg", "assets/images/artpulse-ensemble.jpg"];
  const DRAFT_EVENTS_KEY = "artpulse_admin_events_draft_v1";
  const DRAFT_SITE_KEY = "artpulse_admin_site_draft_v1";
  const DRAFT_EN_KEY = "artpulse_admin_en_draft_v1";
  const SESSION_MOOD_KEY = "artpulse_session_mood_v1";

  const state = {
    site: null,
    events: [],
    nextMajorEvent: null,
    activeThemeId: "gradina-vara",
    isManualTheme: false,
    isDraft: false
  };

  // ?lang=en. The page stays hidden until the dictionary is here, so Romanian never flashes.
  const isEnglish = new URLSearchParams(window.location.search).get("lang") === "en";
  if (isEnglish) document.documentElement.classList.add("is-translating");

  async function loadEnglish() {
    let dict = null;
    try {
      if (state.isDraft) dict = JSON.parse(localStorage.getItem(DRAFT_EN_KEY) || "null");
      if (!dict) dict = await load("data/en.json");
      setLang("en", dict);
      document.documentElement.lang = "en";
      translate(document.documentElement);
      // Everything the scripts add later is translated before it is painted.
      new MutationObserver((changes) => {
        for (const change of changes) change.addedNodes.forEach(translate);
      }).observe(document.documentElement, { childList: true, subtree: true });
    } catch (_e) {
      // Without the dictionary the page stays in Romanian.
    }
    document.documentElement.classList.remove("is-translating");
  }

  const TEXT_ATTRIBUTES = ["aria-label", "alt", "placeholder", "title", "content", "data-ext-label"];

  function translate(node) {
    if (node.nodeType === Node.TEXT_NODE) {
      const text = node.data.trim();
      const found = text && t(text.replace(/\s+/g, " "));
      if (found && found !== text.replace(/\s+/g, " ")) node.data = node.data.replace(text, () => found);
      return;
    }
    if (node.nodeType !== Node.ELEMENT_NODE || node.matches("script, style")) return;
    for (const name of TEXT_ATTRIBUTES) {
      const value = node.getAttribute(name);
      if (value && t(value) !== value) node.setAttribute(name, t(value));
    }
    node.childNodes.forEach(translate);
  }

  function languageSwitch() {
    const url = new URL(window.location.href);
    if (isEnglish) url.searchParams.delete("lang");
    else url.searchParams.set("lang", "en");
    const [code, label] = isEnglish ? ["ro", "Română"] : ["en", "English"];
    return `<a class="lang-switch" href="${esc(url.pathname + url.search)}" lang="${code}" hreflang="${code}" aria-label="${label}">${code.toUpperCase()}</a>`;
  }

  function isDraftMode() {
    return new URLSearchParams(window.location.search).get("draft") === "1";
  }

  function withDraftParam(href) {
    if (!href || href.startsWith("#") || href.startsWith("http")) return href;
    const extra = [state.isDraft && "draft=1", isEnglish && "lang=en"].filter(Boolean).join("&");
    return extra ? `${href}${href.includes("?") ? "&" : "?"}${extra}` : href;
  }

  function getEventStatus(ev) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const refDate = new Date((ev.endDate || ev.date) + "T23:59:59");
    return refDate >= today ? "upcoming" : "past";
  }

  function findNextMajorEvent(list) {
    const upcoming = list
      .filter((e) => getEventStatus(e) === "upcoming" && !["cancelled", "postponed"].includes(e.status))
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
      navigator.clipboard.writeText(text).then(() => showToast(t("{x} copiat!", { x: t(label) })));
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

  // Fills every <div data-art="seed"> with a poster in the current colours; data-motif picks other shapes.
  function drawArt() {
    document.querySelectorAll("[data-art]").forEach((el) => {
      el.innerHTML = poster(el.dataset.art, { ...THEMES[state.activeThemeId], ...(el.dataset.motif && { motif: el.dataset.motif }) }, 720, 540);
    });
  }

  function applyTheme(themeId, options) {
    const opts = options || {};
    const theme = THEMES[themeId] || THEMES["gradina-vara"];
    if (!theme) return;

    state.activeThemeId = theme.id;
    state.isManualTheme = Boolean(opts.manual);
    state.isLocalTheme = Boolean(opts.local);

    // A page about one event wears its colours without changing the visitor's choice.
    if (!opts.local) try {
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

    root.style.setProperty("--water-1", theme.glass[0][0]); // the river, css/flow.css
    root.style.setProperty("--water-2", theme.glass[1][0]);

    document.querySelectorAll("[data-pulse]").forEach((el) => {
      const [w, y, amp, at, beat] = el.dataset.pulse.split(",").map(Number);
      el.setAttribute("d", pulsePath(theme.motif, w, y, amp, at, beat));
    });

    drawArt();
    const statusText = document.getElementById("atmosphere-text");
    if (statusText) {
      if (opts.sourceEvent) {
        statusText.innerHTML = `Culorile site-ului: <strong>${theme.name}</strong>${esc(t(", pentru {x}.", { x: opts.sourceEvent.title }))}`;
      } else if (!state.isManualTheme && state.nextMajorEvent) {
        statusText.innerHTML = `Culorile site-ului urmează programul. Acum: <strong>${theme.name}</strong>${esc(t(", pentru {x}.", { x: state.nextMajorEvent.title }))}`;
      } else {
        statusText.innerHTML = `Culorile site-ului: <strong>${theme.name}</strong>, alese de tine.`;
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

  function announcement() {
    const a = (state.site && state.site.announcement) || {};
    if (!a.enabled || !a.text) return "";
    const url = safeUrl(a.url);
    return `<div class="announcement" role="status"><div class="container">${esc(a.text)}${url ? ` <a href="${esc(url)}">Detalii</a>` : ""}</div></div>`;
  }

  function posterImage(ev, w, h) {
    const src = DEFAULT_IMAGES.includes(ev.image) ? "" : safeUrl(ev.image);
    return src
      ? `<img class="poster-art" src="${esc(src)}" alt="" loading="lazy" />`
      : poster(ev.id, THEMES[ev.theme] || THEMES["gradina-vara"], w, h);
  }

  function themeStyle(themeId) {
    const vars = (THEMES[themeId] || THEMES["gradina-vara"]).vars;
    return Object.keys(vars).map((k) => `${k}:${vars[k]}`).join(";");
  }

  const eventHref = (ev) => withDraftParam(`eveniment.html?id=${encodeURIComponent(ev.id)}`);

  function posterCard(ev) {
    const date = dateParts(ev);
    const status = STATUS[ev.status] || (getEventStatus(ev) === "upcoming" ? "Urmează" : "Arhivă");
    return `
      <a class="poster-card" style="${themeStyle(ev.theme)}" href="${esc(eventHref(ev))}">
        ${posterImage(ev, 600, 600)}
        <span class="poster-band">
          <span class="poster-date"><b>${esc(date.big)}</b> ${esc(date.small)}</span>
          <span class="poster-title">${esc(ev.title)}</span>
          <span class="poster-meta">${esc(t(status))} · ${esc(ev.category)}</span>
        </span>
      </a>`;
  }

  function renderShell(activePage) {
    const site = state.site;
    const org = (site && site.org) || { name: "Asociația Artpulse", cif: "49512780" };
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
      // The river behind the page (css/flow.css): one winding course, drawn five times from wide to narrow.
      const course = `<path d="M-6 3C30 1 108 6 97 20S-4 32 4 47 106 60 97 74 40 92 -8 97"/>`;
      main.insertAdjacentHTML("beforeend", `<svg class="stream" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${course.repeat(5)}</svg>`);
      headerMount.innerHTML = `
        <a class="skip-link" href="#${main.id}">Sari la conținut</a>
        ${announcement()}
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
              <img class="brand-mark" src="assets/images/mark.webp" width="48" height="48" alt="" />
              <span class="brand-name font-headline">${esc(org.name)}</span>
            </a>

            ${languageSwitch()}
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
          <svg class="pulse-line" viewBox="0 0 1440 90" preserveAspectRatio="xMaxYMid slice" aria-hidden="true"><path data-pulse="1440,50,34,1120,220" pathLength="1"/></svg>
          <div class="container footer-grid">
            <div class="footer-col-brand">
              <img class="footer-logo" src="assets/images/logo-artpulse-420.webp" width="669" height="508" alt="Logo Artpulse" loading="lazy" />
              <h2 class="font-headline headline-lg">${esc(org.name)}</h2>
              <p>
                ONG cultural din București dedicat tinerilor artiști, muzicii clasice, operei, jazzului și artelor vii în spații deschise comunității.
              </p>
              <span class="font-label tabular-nums">
                ${esc(t("CIF {cif} · Înființată {date}", { cif: org.cif, date: org.founded || "2024" }))}
              </span>
            </div>

            <div class="footer-col">
              <span class="font-label">Explorează</span>
              <div class="footer-col-links">
                <a href="${withDraftParam("index.html")}">Acasă</a>
                <a href="${withDraftParam("calendar.html")}">Calendar &amp; Arhivă</a>
                <a href="${withDraftParam("artisti.html")}">Artiști &amp; Ansambluri</a>
                <a href="${withDraftParam("despre.html")}">Despre noi &amp; Transparență</a>
                <a href="${withDraftParam("sustine.html")}">Susține / Formular 230</a>
              </div>
            </div>

            <div class="footer-col">
              <span class="font-label">Comunitate</span>
              <div class="footer-col-links">
                <a href="${esc(safeUrl(links.instagram) || "#instagram")}" data-ext-label="Instagram Artpulse">Instagram</a>
                <a href="${esc(safeUrl(links.facebook) || "#facebook")}" data-ext-label="Facebook Artpulse">Facebook</a>
                <a href="${esc(safeUrl(links.youtube) || "#youtube")}" data-ext-label="YouTube Artpulse">YouTube</a>
                ${site && site.features && site.features.privacyPage ? `<a href="${withDraftParam("confidentialitate.html")}">Confidențialitate</a>` : ""}
                ${safeUrl(links.newsletter) ? `<a href="${esc(safeUrl(links.newsletter))}">Newsletter</a>` : ""}
              </div>
            </div>
          </div>
          <div class="container footer-mood">
            <p id="atmosphere-text"></p>
            <div id="atmosphere-switcher" class="atmosphere-switcher" role="group" aria-label="Alege culorile site-ului"></div>
          </div>
          <div class="container footer-bottom">
            <a href="admin/index.html">Administrare</a>
            <span>© ${new Date().getFullYear()} ${esc([org.name, org.address].filter(Boolean).join(" · "))}</span>
          </div>
        </footer>
      `;

      // Theme switcher
      const shortNames = {
        "gradina-vara": "Grădină",
        "iarna-colinde": "Iarnă",
        "toamna-fest": "Toamnă",
        "opera-lirica": "Operă",
        "recital-cameral": "Recital",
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
            window.ArtpulseFlow.river(() => applyTheme(autoId, { manual: false }));
            showToast("Atmosferă sincronizată automat cu calendarul.");
          } else {
            window.ArtpulseFlow.river(() => applyTheme(id, { manual: true }));
            showToast(t("Atmosferă schimbată: {x}", { x: t(THEMES[id].name) }));
          }
        });
      });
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
      showToast(state.isDraft ? `${label}: link neconfigurat, îl poți adăuga din Admin.` : t("{x}: disponibil în curând.", { x: label }));
    });
  }

  // Keeps the placeholder href from the HTML until site.json has a usable address.
  function setLink(id, url) {
    const el = document.getElementById(id);
    if (el && safeUrl(url)) el.href = safeUrl(url);
  }

  // Playful drawings for the empty spaces. Loaded last, so they never hold up the page.
  function loadDecor() {
    const css = document.createElement("link");
    css.rel = "stylesheet";
    css.href = "css/decor.css";
    css.onload = () => {
      const js = document.createElement("script");
      js.src = "js/decor.js";
      document.body.appendChild(js);
    };
    document.head.appendChild(css);
  }

  // From one page to the next the data comes from this tab's memory, so the new page is complete at its first paint
  // and the transition has something to show. The fresh copy still loads, for the page after. A reload skips the memory.
  const visit = performance.getEntriesByType("navigation")[0];
  const fromSite = document.referrer.startsWith(`${window.location.origin}/`) && !(visit && visit.type === "reload");

  async function load(path) {
    const key = `artpulse_${path}`;
    const fresh = fetch(path, { cache: "no-cache" }).then(async (res) => {
      if (!res.ok) throw new Error(`${path}: ${res.status}`);
      const text = await res.text();
      const data = JSON.parse(text);
      try { sessionStorage.setItem(key, text); } catch (_e) { /* full or blocked: only the shortcut is lost */ }
      return data;
    });
    let saved = null;
    try { saved = fromSite && JSON.parse(sessionStorage.getItem(key)); } catch (_e) { /* same */ }
    if (!saved) return fresh;
    fresh.catch(() => {});
    return saved;
  }

  // The poster you click grows into the poster of the event page (css/styles.css, "poster").
  function bindPosterMorph() {
    document.addEventListener("click", (e) => {
      const link = e.target.closest('a[href*="eveniment.html"]');
      const art = link && link.closest(".poster-card, .next-up, .event-spotlight")?.querySelector(".poster-art");
      if (!art) return;
      document.querySelectorAll(".poster-art").forEach((el) => { el.style.viewTransitionName = el === art ? "poster" : "none"; });
    });
  }

  async function boot(activePage) {
    state.isDraft = isDraftMode();
    const english = isEnglish ? loadEnglish() : null;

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

    // Both at once; one that fails does not take the other with it.
    [state.site, state.events] = await Promise.all([
      state.site || load("data/site.json").catch(() => ({ org: { name: "Asociația Artpulse", cif: "49512780" }, links: {}, donations: {}, story: {}, artists: [], partners: [] })),
      state.events.length ? state.events : load("data/events.json").catch(() => [])
    ]);

    await english;
    if (isEnglish) {
      state.site = localize(state.site);
      state.events = state.events.map(localizeEvent);
    }
    state.events.sort((a, b) => new Date(b.date) - new Date(a.date));
    state.nextMajorEvent = findNextMajorEvent(state.events);

    renderShell(activePage);

    // Restore session mood if user manually chose one, otherwise auto from next major event
    const readMood = () => { try { return sessionStorage.getItem(SESSION_MOOD_KEY); } catch (_e) { return null; } };
    const savedMood = readMood();
    // A page made ready in advance can be opened after the visitor chose other colours: make it again.
    if (document.prerendering) document.addEventListener("prerenderingchange", () => { if (readMood() !== savedMood) window.location.reload(); }, { once: true });
    const applyMood = (mood) => {
      if (mood && THEMES[mood]) applyTheme(mood, { manual: true });
      else applyTheme(state.nextMajorEvent ? state.nextMajorEvent.theme : "gradina-vara", { manual: false });
    };
    applyMood(savedMood);
    // Back to a page the browser kept as it was: other colours may have been chosen since.
    window.addEventListener("pageshow", (e) => {
      if (e.persisted && !state.isLocalTheme && (readMood() || "") !== (state.isManualTheme ? state.activeThemeId : "")) applyMood(readMood());
    });

    const cif = state.site && state.site.org && state.site.org.cif;
    if (cif) document.querySelectorAll("[data-cif]").forEach((el) => { el.textContent = cif; });

    bindPlaceholderLinks();
    bindPosterMorph();
    // Drawing it takes time that the river needs, and then a free moment (Safari has no requestIdleCallback).
    window.ArtpulseFlow.settled.then(() => (window.requestIdleCallback || setTimeout)(loadDecor));
    if (!isEnglish && !window.ArtpulseFlow.light) setTimeout(() => load("data/en.json").catch(() => {}), 2500); // so that EN opens at once
    setTimeout(window.ArtpulseFlow.ready); // after the page's own script has filled it in
    return state;
  }

  window.ArtpulseShell = {
    boot,
    state,
    isEnglish,
    applyTheme,
    drawArt,
    getEventStatus,
    showToast,
    copyText,
    downloadICS,
    withDraftParam,
    setLink,
    posterCard,
    posterImage,
    themeStyle,
    eventHref
  };
})();
