/**
 * Asociația Artpulse — Reusable Interactive Calendar Widget
 * Supports both List & Archive view and Monthly Visual Grid view (with quick-jump pills).
 */
(function () {
  "use strict";

  const MONTHS_RO = [
    "Ianuarie", "Februarie", "Martie", "Aprilie", "Mai", "Iunie",
    "Iulie", "August", "Septembrie", "Octombrie", "Noiembrie", "Decembrie"
  ];

  function mountCalendar(opts) {
    const shell = window.ArtpulseShell;
    const THEMES = window.ARTPULSE_THEMES || {};
    const events = shell.state.events || [];
    const { esc, fold, safeUrl, mapUrl } = window.ArtpulseUtils;
    const DEFAULT_IMAGES = ["assets/images/hero-gradina.jpg", "assets/images/artpulse-ensemble.jpg"];
    const enableGridView = Boolean(opts && opts.enableGridView);

    let viewMode = enableGridView ? "grid" : "list";
    let activeFilter = "all";
    let activeYear = "all";
    let searchQuery = "";
    let selectedEventId = (shell.state.nextMajorEvent && shell.state.nextMajorEvent.id) || (events[0] && events[0].id);

    // Initial calendar month = next major event's month (e.g. July 2027)
    const initDate = (shell.state.nextMajorEvent && shell.state.nextMajorEvent.date) || "2027-07-09";
    let viewYear = parseInt(initDate.split("-")[0], 10) || 2027;
    let viewMonth = (parseInt(initDate.split("-")[1], 10) || 7) - 1; // 0-indexed

    // Year buttons and counters follow the data, so a new season needs no HTML change.
    const years = [...new Set(events.map((e) => Number(e.year)))].sort((a, b) => b - a);
    const allYearsBtn = document.querySelector('[data-year="all"]');
    if (allYearsBtn) {
      allYearsBtn.insertAdjacentHTML("afterend", years
        .map((y) => `<button type="button" class="year-pill" data-year="${y}">${y}</button>`).join(""));
    }
    if (years.length) {
      document.querySelectorAll("[data-year-range]").forEach((el) => {
        el.textContent = years.length > 1 ? `${years[years.length - 1]}–${years[0]}` : years[0];
      });
    }
    const countEl = document.getElementById("cal-count");
    if (countEl) countEl.textContent = `${events.length} evenimente · ${years.length} ani`;

    function setPressed(selector, activeBtn) {
      document.querySelectorAll(selector).forEach((b) => {
        b.classList.toggle("is-active", b === activeBtn);
        b.setAttribute("aria-pressed", String(b === activeBtn));
      });
    }

    function getFiltered() {
      const q = fold(searchQuery.trim());
      const found = events.filter((ev) => {
        const st = shell.getEventStatus(ev);
        const okSt = activeFilter === "all" || st === activeFilter;
        const okYr = activeYear === "all" || String(ev.year) === String(activeYear);
        const okQ = !q ||
          fold([ev.title, ev.what, ev.who, ev.where, ev.category, ev.partner].join(" ")).includes(q);
        return okSt && okYr && okQ;
      });
      return activeFilter === "upcoming" ? found.reverse() : found; // soonest first
    }

    function renderSpotlight() {
      const ev = events.find((e) => e.id === selectedEventId) || events[0];
      if (!ev) return;
      const isUpcoming = shell.getEventStatus(ev) === "upcoming";
      const themeObj = THEMES[ev.theme] || THEMES["gradina-vara"];

      document.getElementById("sp-status").textContent = isUpcoming ? "Eveniment Viitor" : `Arhivă ${ev.year}`;
      document.getElementById("sp-theme-dot").style.backgroundColor = themeObj.vars["--primary"];
      document.getElementById("sp-theme-name").textContent = ev.themeLabel || themeObj.name;
      document.getElementById("sp-datetime").textContent = `${ev.displayDate} · Ora ${ev.time}`;
      document.getElementById("sp-title").textContent = ev.title;
      document.getElementById("sp-what-label").textContent = isUpcoming ? "Ce se întâmplă" : "Ce s-a întâmplat";
      document.getElementById("sp-what").textContent = ev.what;
      document.getElementById("sp-who").textContent = ev.who;
      document.getElementById("sp-where").textContent = ev.where;
      document.getElementById("sp-partner").textContent = ev.partner ? `Partener: ${ev.partner}` : "Asociația Artpulse";

      const image = document.getElementById("sp-image");
      const src = DEFAULT_IMAGES.includes(ev.image) ? "" : safeUrl(ev.image);
      image.hidden = !src;
      image.onerror = () => { image.hidden = true; };
      image.alt = src ? ev.title : "";
      if (src) image.src = src;

      const showLink = (id, url, label) => {
        const el = document.getElementById(id);
        el.hidden = !url;
        if (url) el.href = url;
        if (label) el.textContent = label;
      };
      showLink("sp-map", mapUrl(ev));
      showLink("sp-link", safeUrl(isUpcoming ? ev.ticketUrl : ev.archiveUrl), isUpcoming ? "Bilete" : "Galerie foto");

      const previewBtn = document.getElementById("sp-preview-theme");
      previewBtn.onclick = () => {
        shell.applyTheme(ev.theme, { manual: true, sourceEvent: ev });
        shell.showToast(`Site-ul afișează acum atmosfera „${ev.themeLabel || themeObj.name}”!`);
      };

      const primaryAction = document.getElementById("sp-primary-action");
      primaryAction.hidden = !isUpcoming;
      primaryAction.onclick = () => shell.downloadICS(ev);
    }

    function renderList() {
      const listEl = document.getElementById("event-list");
      if (!listEl) return;

      const visible = getFiltered();
      if (!visible.length) {
        listEl.innerHTML = `<div class="event-row"><span class="text-muted">Nu există evenimente pentru filtrul selectat.</span></div>`;
        return;
      }

      if (!visible.some((e) => e.id === selectedEventId)) {
        selectedEventId = visible[0].id;
      }

      listEl.innerHTML = visible
        .map((ev) => {
          const st = shell.getEventStatus(ev);
          const isSelected = ev.id === selectedEventId;
          const themeObj = THEMES[ev.theme] || THEMES["gradina-vara"];
          const chipBg = isSelected ? "var(--surface)" : themeObj.vars["--block-mint"];
          const dotColor = themeObj.vars["--primary"];
          const statusLabel = st === "upcoming" ? "Viitor" : `Arhivă ${ev.year}`;

          return `
            <button type="button" class="event-row ${isSelected ? "is-selected" : ""}" data-event-id="${esc(ev.id)}" aria-pressed="${isSelected}">
              <div class="event-row-left">
                <div class="date-chip" style="background:${chipBg}">
                  <span class="font-label" style="color:${dotColor}">${esc(ev.monthShort)}</span>
                  <span class="font-headline date-chip-day tabular-nums">${esc(ev.dayLabel)}</span>
                </div>
                <div class="event-row-meta">
                  <div class="event-row-sub font-label">
                    <span>${esc(`${statusLabel} · ${ev.time}`)}</span>
                    <span>·</span>
                    <span class="theme-dot-inline" style="background:${dotColor}"></span>
                    <span>${esc(ev.themeLabel || themeObj.name)}</span>
                  </div>
                  <div class="event-row-title">${esc(ev.title)}</div>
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
          renderList();
          renderSpotlight();
          listEl.querySelector(".is-selected").focus(); // the list was rebuilt, keep keyboard focus
        });
      });
    }

    function getEventsOnDay(year, monthIndex, day) {
      const target = new Date(year, monthIndex, day);
      target.setHours(12, 0, 0, 0);
      return events.filter((ev) => {
        if (!ev.date) return false;
        const start = new Date(ev.date + "T00:00:00");
        const end = new Date((ev.endDate || ev.date) + "T23:59:59");
        return target >= start && target <= end;
      });
    }

    function renderMonthGrid() {
      const box = document.getElementById("month-cal-box");
      if (!box) return;

      const labelEl = document.getElementById("month-cal-label");
      const daysEl = document.getElementById("month-grid-days");
      const jumpsEl = document.getElementById("month-quick-jumps");

      if (labelEl) labelEl.textContent = `${MONTHS_RO[viewMonth]} ${viewYear}`;

      // Quick jump pills for unique months that have events
      if (jumpsEl && !jumpsEl.dataset.built) {
        const seen = new Map();
        events.forEach((ev) => {
          if (!ev.date) return;
          const [y, m] = ev.date.split("-").map(Number);
          const key = `${y}-${m - 1}`;
          if (!seen.has(key)) seen.set(key, { y, m: m - 1, label: `${ev.monthShort} ${y}` });
        });
        jumpsEl.innerHTML = Array.from(seen.values())
          .map((item) => `<button type="button" class="year-pill" data-jump="${item.y}-${item.m}">${item.label}</button>`)
          .join("");
        jumpsEl.querySelectorAll("[data-jump]").forEach((btn) => {
          btn.addEventListener("click", () => {
            const [y, m] = btn.getAttribute("data-jump").split("-").map(Number);
            viewYear = y;
            viewMonth = m;
            // Also auto-select first event in that month
            const inMonth = events.find((ev) => {
              const [ey, em] = (ev.date || "").split("-").map(Number);
              return ey === y && em - 1 === m;
            });
            if (inMonth) selectedEventId = inMonth.id;
            renderMonthGrid();
            renderSpotlight();
          });
        });
        jumpsEl.dataset.built = "1";
      }

      if (jumpsEl) {
        jumpsEl.querySelectorAll("[data-jump]").forEach((btn) => {
          btn.classList.toggle("is-active", btn.getAttribute("data-jump") === `${viewYear}-${viewMonth}`);
        });
      }

      // Build Monday-first calendar grid
      const firstDay = new Date(viewYear, viewMonth, 1);
      const startOffset = (firstDay.getDay() + 6) % 7; // Mon=0 .. Sun=6
      const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();

      let html = "";
      for (let i = 0; i < startOffset; i++) {
        html += `<div class="cal-day is-empty"></div>`;
      }

      for (let d = 1; d <= daysInMonth; d++) {
        const dayEvents = getEventsOnDay(viewYear, viewMonth, d);
        const hasEv = dayEvents.length > 0;
        const isSel = hasEv && dayEvents.some((e) => e.id === selectedEventId);
        const dots = dayEvents
          .slice(0, 3)
          .map((e) => {
            const t = THEMES[e.theme] || THEMES["gradina-vara"];
            const col = isSel ? "var(--on-primary)" : t.vars["--primary"];
            return `<span style="background:${col}"></span>`;
          })
          .join("");

        html += `
          <button type="button" class="cal-day ${hasEv ? "has-event" : ""} ${isSel ? "is-selected" : ""}"
            ${hasEv ? `data-day-event="${d}" title="${esc(dayEvents.map((x) => x.title).join(" / "))}" aria-pressed="${isSel}" aria-label="${esc(`${d} ${MONTHS_RO[viewMonth]} ${viewYear}: ${dayEvents.map((x) => x.title).join(", ")}`)}"` : "disabled"}>
            <span class="tabular-nums">${d}</span>
            ${hasEv ? `<span class="cal-day-dots">${dots}</span>` : ""}
          </button>
        `;
      }

      daysEl.innerHTML = html;
      daysEl.querySelectorAll("[data-day-event]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const day = btn.getAttribute("data-day-event");
          const list = getEventsOnDay(viewYear, viewMonth, Number(day));
          // Clicking the same day again moves to its next event.
          selectedEventId = list[(list.findIndex((e) => e.id === selectedEventId) + 1) % list.length].id;
          renderMonthGrid();
          renderSpotlight();
          daysEl.querySelector(`[data-day-event="${day}"]`).focus();
        });
      });
    }

    function syncViewMode() {
      const listEl = document.getElementById("event-list");
      const gridBox = document.getElementById("month-cal-box");
      if (!gridBox) {
        renderList();
        return;
      }
      if (viewMode === "grid") {
        gridBox.hidden = false;
        listEl.hidden = true;
        renderMonthGrid();
      } else {
        gridBox.hidden = true;
        listEl.hidden = false;
        renderList();
      }
      document.querySelectorAll("[data-cal-view]").forEach((btn) => {
        const active = btn.getAttribute("data-cal-view") === viewMode;
        btn.classList.toggle("is-active", active);
        btn.setAttribute("aria-pressed", String(active));
      });
    }

    // Bind controls
    document.querySelectorAll("[data-filter]").forEach((btn) => {
      btn.addEventListener("click", () => {
        activeFilter = btn.getAttribute("data-filter");
        setPressed("[data-filter]", btn);
        if (enableGridView && viewMode === "grid") viewMode = "list";
        syncViewMode();
        renderSpotlight();
      });
    });

    document.querySelectorAll("[data-year]").forEach((btn) => {
      btn.addEventListener("click", () => {
        activeYear = btn.getAttribute("data-year");
        setPressed("[data-year]", btn);
        if (enableGridView && viewMode === "grid") viewMode = "list";
        syncViewMode();
        renderSpotlight();
      });
    });

    const searchInput = document.getElementById("cal-search");
    if (searchInput) {
      searchInput.addEventListener("input", (e) => {
        searchQuery = e.target.value;
        if (enableGridView && viewMode === "grid") viewMode = "list";
        syncViewMode();
        renderSpotlight();
      });
    }

    document.querySelectorAll("[data-cal-view]").forEach((btn) => {
      btn.addEventListener("click", () => {
        viewMode = btn.getAttribute("data-cal-view");
        syncViewMode();
        renderSpotlight();
      });
    });

    const prevBtn = document.getElementById("month-prev");
    const nextBtn = document.getElementById("month-next");
    if (prevBtn && nextBtn) {
      prevBtn.addEventListener("click", () => {
        viewMonth -= 1;
        if (viewMonth < 0) { viewMonth = 11; viewYear -= 1; }
        renderMonthGrid();
      });
      nextBtn.addEventListener("click", () => {
        viewMonth += 1;
        if (viewMonth > 11) { viewMonth = 0; viewYear += 1; }
        renderMonthGrid();
      });
    }

    setPressed("[data-filter]", document.querySelector('[data-filter="all"]'));
    setPressed("[data-year]", allYearsBtn);
    syncViewMode();
    renderSpotlight();
  }

  window.ArtpulseCalendar = { mountCalendar };
})();
