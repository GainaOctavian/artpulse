/**
 * Asociația Artpulse — Interactive Calendar & Event-Driven Pastel Theme Engine
 * Works seamlessly on GitHub Pages (fetch data/events.json) and locally via file:// fallback.
 */
(function () {
  "use strict";

  const THEMES = window.ARTPULSE_THEMES || {};
  let events = [];
  let activeFilter = "all";
  let activeYear = "all";
  let selectedEventId = null;
  let activeThemeId = "gradina-vara";
  let isManualTheme = false;
  let nextMajorEvent = null;

  const FALLBACK_EVENTS = [
    {
      id: "fest-2027",
      title: "Festivalul Artpulse — Ediția a IV-a",
      date: "2027-07-09",
      endDate: "2027-07-11",
      displayDate: "9 – 11 Iulie 2027",
      monthShort: "IUL",
      dayLabel: "09",
      year: 2027,
      time: "19:00",
      category: "Festival",
      major: true,
      theme: "gradina-vara",
      themeLabel: "Grădina de Vară",
      what: "Ediția a IV-a revine sub teii Casei Filipescu-Cesianu cu seri de operă în aer liber, recitaluri camerale, concerte de muzică contemporană, ateliere creative pentru copii și expoziții de artă vizuală.",
      who: "Orchestra Artpulse, ansamblul vocal ArtpulseVox, tineri soliști UNMB și invitați internaționali.",
      where: "Grădina Casei Filipescu-Cesianu, Calea Victoriei 151, București",
      partner: "Muzeul Municipiului București",
      mapUrl: "#harta-placeholder",
      ticketUrl: "#bilete-placeholder",
      image: "assets/images/hero-gradina.jpg"
    },
    {
      id: "colindatorii-2026",
      title: "Colindătorii Artpulse — Concert festiv de iarnă",
      date: "2026-12-16",
      displayDate: "16 Decembrie 2026",
      monthShort: "DEC",
      dayLabel: "16",
      year: 2026,
      time: "19:00",
      category: "Concert Festiv",
      major: true,
      theme: "iarna-colinde",
      themeLabel: "Seară de Iarnă",
      what: "Seară festivă de colinde tradiționale românești și lucrări corale clasice de iarnă, într-o atmosferă caldă dedicată comunității bucureștene.",
      who: "Ansamblul vocal Artpulse & soliști invitați.",
      where: "Casa Filipescu-Cesianu, Calea Victoriei 151, București",
      partner: "Muzeul Municipiului București",
      mapUrl: "#harta-placeholder",
      archiveUrl: "#galerie-placeholder",
      image: "assets/images/artpulse-ensemble.jpg"
    },
    {
      id: "autumn-fest-2026",
      title: "Artpulse Autumn Fest — Concurs & Spectacol",
      date: "2026-11-22",
      displayDate: "22 Noiembrie 2026",
      monthShort: "NOI",
      dayLabel: "22",
      year: 2026,
      time: "11:00",
      category: "Tineri Talente",
      major: true,
      theme: "toamna-fest",
      themeLabel: "Toamnă Aurie",
      what: "Competiție-spectacol dedicată copiilor și tinerilor la categoriile canto, pian și dans, oferind câștigătorilor șansa de a urca pe scenele stagiunilor Artpulse.",
      who: "Tineri interpreți, juriu de specialitate și echipa Asociației Artpulse.",
      where: "Veranda Mall, Str. Ziduri Moși 23, București",
      partner: "Veranda Mall",
      mapUrl: "#harta-placeholder",
      archiveUrl: "#galerie-placeholder",
      image: "assets/images/artpulse-ensemble.jpg"
    },
    {
      id: "gala-2026",
      title: "Gala de Operă și Operetă — Festivalul Artpulse Ed. III",
      date: "2026-07-12",
      displayDate: "12 Iulie 2026",
      monthShort: "IUL",
      dayLabel: "12",
      year: 2026,
      time: "19:00",
      category: "Operă & Orchestră",
      major: true,
      theme: "opera-lirica",
      themeLabel: "Dramă Lirică",
      what: "Seara de închidere a Ediției a III-a: arii și duete celebre din operă și operetă, cu acompaniament orchestral integral și momente-surpriză sub cerul liber.",
      who: "Orchestra Artpulse și soliști invitați din România, Bulgaria și Armenia.",
      where: "Grădina Casei Filipescu-Cesianu, Calea Victoriei 151, București",
      partner: "Muzeul Municipiului București",
      mapUrl: "#harta-placeholder",
      archiveUrl: "#galerie-placeholder",
      image: "assets/images/hero-gradina.jpg"
    }
  ];

  // Determine whether an event is upcoming or past relative to today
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
    const majorUpcoming = upcoming.find((e) => e.major);
    return majorUpcoming || upcoming[0] || list[0];
  }

  function showToast(message) {
    const el = document.getElementById("toast");
    if (!el) return;
    el.textContent = message;
    el.classList.add("is-visible");
    window.clearTimeout(el._timer);
    el._timer = window.setTimeout(() => el.classList.remove("is-visible"), 2600);
  }

  function applyTheme(themeId, options) {
    const opts = options || {};
    const theme = THEMES[themeId] || THEMES["gradina-vara"];
    if (!theme) return;

    activeThemeId = theme.id;
    isManualTheme = Boolean(opts.manual);

    const root = document.documentElement;
    Object.keys(theme.vars).forEach((key) => {
      root.style.setProperty(key, theme.vars[key]);
    });

    // Update Hero dynamic copy subtly
    const kickerEl = document.getElementById("hero-kicker");
    const headlineEl = document.getElementById("hero-headline");
    const nextNoteEl = document.getElementById("hero-next-note");

    if (kickerEl) kickerEl.textContent = theme.heroKicker;
    if (headlineEl) headlineEl.textContent = theme.heroHeadline;

    if (nextNoteEl) {
      if (opts.sourceEvent) {
        nextNoteEl.textContent = `Previzualizare tematică: ${opts.sourceEvent.title} (${opts.sourceEvent.displayDate})`;
      } else if (nextMajorEvent && !isManualTheme) {
        nextNoteEl.textContent = `Următorul reper major: ${nextMajorEvent.title} · ${nextMajorEvent.displayDate}`;
      } else {
        nextNoteEl.textContent = theme.seasonNote;
      }
    }

    // Update Atmosphere Status Bar
    const statusText = document.getElementById("atmosphere-text");
    if (statusText) {
      if (!isManualTheme && nextMajorEvent) {
        statusText.innerHTML = `<strong>Atmosferă automată:</strong> ${theme.name} — adaptată pentru <em>${nextMajorEvent.title}</em>`;
      } else {
        statusText.innerHTML = `<strong>Atmosferă activă:</strong> ${theme.name} — ${theme.seasonNote}`;
      }
    }

    // Update Mood Switcher Pills
    document.querySelectorAll("[data-mood-btn]").forEach((btn) => {
      const id = btn.getAttribute("data-mood-btn");
      const active = (id === "auto" && !isManualTheme) || (isManualTheme && id === activeThemeId);
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-pressed", active ? "true" : "false");
    });
  }

  function renderMoodSwitcher() {
    const container = document.getElementById("atmosphere-switcher");
    if (!container) return;

    const autoBtn = `
      <button type="button" class="mood-pill is-active" data-mood-btn="auto" title="Revino automat la tema următorului eveniment major">
        Auto (calendar)
      </button>
    `;

    const themeBtns = Object.values(THEMES)
      .map((t) => {
        const dot = t.vars["--primary"];
        return `
          <button type="button" class="mood-pill" data-mood-btn="${t.id}">
            <span class="mood-swatch" style="background:${dot}"></span>
            <span>${t.name}</span>
          </button>
        `;
      })
      .join("");

    container.innerHTML = autoBtn + themeBtns;

    container.querySelectorAll("[data-mood-btn]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-mood-btn");
        if (id === "auto") {
          const autoTheme = nextMajorEvent ? nextMajorEvent.theme : "gradina-vara";
          applyTheme(autoTheme, { manual: false });
          showToast("Atmosferă sincronizată automat cu următorul eveniment major.");
        } else {
          applyTheme(id, { manual: true });
          showToast(`Atmosferă schimbată: ${THEMES[id].name}`);
        }
      });
    });
  }

  function getFilteredEvents() {
    return events.filter((ev) => {
      const status = getEventStatus(ev);
      const matchesStatus = activeFilter === "all" || status === activeFilter;
      const matchesYear = activeYear === "all" || String(ev.year) === String(activeYear);
      return matchesStatus && matchesYear;
    });
  }

  function renderEventList() {
    const listEl = document.getElementById("event-list");
    if (!listEl) return;

    const visible = getFilteredEvents();
    if (!visible.length) {
      listEl.innerHTML = `<div class="event-row"><span class="text-muted">Nu există evenimente pentru filtrul selectat.</span></div>`;
      return;
    }

    if (!visible.some((e) => e.id === selectedEventId)) {
      selectedEventId = visible[0].id;
    }

    listEl.innerHTML = visible
      .map((ev) => {
        const status = getEventStatus(ev);
        const isSelected = ev.id === selectedEventId;
        const themeObj = THEMES[ev.theme] || THEMES["gradina-vara"];
        const chipBg = isSelected ? "var(--surface)" : themeObj.vars["--block-mint"];
        const dotColor = themeObj.vars["--primary"];
        const statusLabel = status === "upcoming" ? "Viitor" : `Arhivă ${ev.year}`;

        return `
          <button type="button" class="event-row ${isSelected ? "is-selected" : ""}" data-event-id="${ev.id}">
            <div class="event-row-left">
              <div class="date-chip" style="background:${chipBg}">
                <span class="font-label" style="color:${dotColor}">${ev.monthShort}</span>
                <span class="font-headline date-chip-day tabular-nums">${ev.dayLabel}</span>
              </div>
              <div class="event-row-meta">
                <div class="event-row-sub font-label">
                  <span>${statusLabel} · ${ev.time}</span>
                  <span>·</span>
                  <span class="theme-dot-inline" style="background:${dotColor}" title="Direcție: ${ev.themeLabel}"></span>
                  <span>${ev.themeLabel}</span>
                </div>
                <div class="event-row-title">${ev.title}</div>
              </div>
            </div>
            <span class="material-symbols-outlined" aria-hidden="true">chevron_right</span>
          </button>
        `;
      })
      .join("");

    listEl.querySelectorAll("[data-event-id]").forEach((btn) => {
      btn.addEventListener("click", () => {
        selectedEventId = btn.getAttribute("data-event-id");
        renderEventList();
        renderSpotlight();
      });
    });
  }

  function downloadICS(ev) {
    const startRaw = ev.date.replace(/-/g, "");
    const timeRaw = (ev.time || "19:00").replace(":", "") + "00";
    const endHour = String(Math.min(23, parseInt((ev.time || "19:00").split(":")[0], 10) + 2)).padStart(2, "0");
    const endRaw = (ev.endDate || ev.date).replace(/-/g, "");
    const ics = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//Asociatia Artpulse//Calendar//RO",
      "BEGIN:VEVENT",
      `UID:${ev.id}@artpulse`,
      `DTSTART:${startRaw}T${timeRaw}`,
      `DTEND:${endRaw}T${endHour}0000`,
      `SUMMARY:${ev.title}`,
      `DESCRIPTION:${ev.what} | ${ev.who}`,
      `LOCATION:${ev.where}`,
      "END:VEVENT",
      "END:VCALENDAR"
    ].join("\r\n");

    const blob = new Blob([ics], { type: "text/calendar;charset=utf-8" });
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

  function renderSpotlight() {
    const ev = events.find((e) => e.id === selectedEventId) || events[0];
    if (!ev) return;

    const status = getEventStatus(ev);
    const isUpcoming = status === "upcoming";
    const themeObj = THEMES[ev.theme] || THEMES["gradina-vara"];

    document.getElementById("sp-status").textContent = isUpcoming ? "Eveniment Viitor" : `Arhivă ${ev.year}`;
    document.getElementById("sp-theme-dot").style.backgroundColor = themeObj.vars["--primary"];
    document.getElementById("sp-theme-name").textContent = ev.themeLabel;
    document.getElementById("sp-datetime").textContent = `${ev.displayDate} · Ora ${ev.time}`;
    document.getElementById("sp-title").textContent = ev.title;
    document.getElementById("sp-what-label").textContent = isUpcoming ? "Ce se întâmplă" : "Ce s-a întâmplat";
    document.getElementById("sp-what").textContent = ev.what;
    document.getElementById("sp-who").textContent = ev.who;
    document.getElementById("sp-where").textContent = ev.where;
    document.getElementById("sp-partner").textContent = ev.partner ? `Partener: ${ev.partner}` : "Asociația Artpulse";

    const previewBtn = document.getElementById("sp-preview-theme");
    previewBtn.onclick = () => {
      applyTheme(ev.theme, { manual: true, sourceEvent: ev });
      showToast(`Site-ul afișează acum atmosfera „${ev.themeLabel}”!`);
    };

    const primaryAction = document.getElementById("sp-primary-action");
    if (isUpcoming) {
      primaryAction.textContent = "Adaugă în calendar (.ics)";
      primaryAction.onclick = () => downloadICS(ev);
    } else {
      primaryAction.textContent = "Galerie & arhivă (placeholder)";
      primaryAction.onclick = () => showToast("Link placeholder — aici vei adăuga albumul foto al evenimentului.");
    }
  }

  function bindFilters() {
    document.querySelectorAll("[data-filter]").forEach((btn) => {
      btn.addEventListener("click", () => {
        activeFilter = btn.getAttribute("data-filter");
        document.querySelectorAll("[data-filter]").forEach((b) => b.classList.remove("is-active"));
        btn.classList.add("is-active");
        renderEventList();
        renderSpotlight();
      });
    });

    document.querySelectorAll("[data-year]").forEach((btn) => {
      btn.addEventListener("click", () => {
        activeYear = btn.getAttribute("data-year");
        document.querySelectorAll("[data-year]").forEach((b) => b.classList.remove("is-active"));
        btn.classList.add("is-active");
        renderEventList();
        renderSpotlight();
      });
    });

    const copyCifBtn = document.getElementById("copy-cif");
    if (copyCifBtn) {
      copyCifBtn.addEventListener("click", () => {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText("49512780").then(() => showToast("CIF 49512780 copiat!"));
        } else {
          showToast("CIF: 49512780");
        }
      });
    }

    document.querySelectorAll("[data-placeholder-link]").forEach((el) => {
      el.addEventListener("click", (e) => {
        e.preventDefault();
        const label = el.getAttribute("data-placeholder-link") || "Link extern";
        showToast(`${label} — link placeholder (îl actualizezi înainte de publicare).`);
      });
    });
  }

  async function init() {
    const params = new URLSearchParams(window.location.search);
    const isDraftPreview = params.get("draft") === "1";

    if (isDraftPreview) {
      try {
        const draftRaw = localStorage.getItem("artpulse_admin_events_draft_v1");
        if (draftRaw) events = JSON.parse(draftRaw);
      } catch (_err) {
        events = [];
      }
    }

    if (!events.length) {
      try {
        const res = await fetch("data/events.json", { cache: "no-store" });
        if (!res.ok) throw new Error("HTTP " + res.status);
        events = await res.json();
      } catch (_err) {
        events = FALLBACK_EVENTS;
      }
    }

    // Sort newest/upcoming first
    events.sort((a, b) => new Date(b.date) - new Date(a.date));

    nextMajorEvent = findNextMajorEvent(events);
    selectedEventId = nextMajorEvent ? nextMajorEvent.id : (events[0] && events[0].id);

    renderMoodSwitcher();
    applyTheme(nextMajorEvent ? nextMajorEvent.theme : "gradina-vara", { manual: false });
    bindFilters();
    renderEventList();
    renderSpotlight();

    if (isDraftPreview) {
      showToast("Previzualizare draft din panoul Admin (nepublicat încă).");
    }
  }

  document.addEventListener("DOMContentLoaded", init);
})();
