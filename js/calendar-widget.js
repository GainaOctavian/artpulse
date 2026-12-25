/**
 * The calendar on calendar.html: a month grid or a list on the left, the chosen event on the right.
 * calendar.html?q=text opens with that search.
 */
(function () {
  "use strict";

  function mountCalendar() {
    const shell = window.ArtpulseShell;
    const THEMES = window.ARTPULSE_THEMES;
    const { STATUS, esc, safeUrl, facebookUrl, mapUrl, dateParts, countdown, searchText, fold, monthName, t } = window.ArtpulseUtils;
    const events = shell.state.events; // newest first
    const $ = (id) => document.getElementById(id);
    const isUpcoming = (ev) => shell.getEventStatus(ev) === "upcoming";
    const themeOf = (ev) => THEMES[ev.theme] || THEMES["gradina-vara"];
    if (!events.length) {
      $("cal-spotlight").innerHTML = `<p class="cal-empty">Programul nu s-a putut încărca. Reîncarcă pagina.</p>`;
      return;
    }

    const month = (m) => monthName(m).replace(/^./, (c) => c.toUpperCase());

    let view = "grid";
    let status = "all";
    const { slide } = window.ArtpulseFlow;
    let year = "all";
    let query = "";
    let selected = events.filter(isUpcoming).pop() || events[0];
    let [viewYear, viewMonth] = selected.date.split("-").map(Number);
    viewMonth -= 1;

    function filtered() {
      const q = fold(query.trim());
      const found = events.filter((ev) =>
        (status === "all" || shell.getEventStatus(ev) === status)
        && (year === "all" || String(ev.year) === year)
        && (!q || searchText(ev).includes(q)));
      return status === "upcoming" ? found.reverse() : found; // soonest first
    }

    let shown = null;
    function renderSpotlight() {
      const ev = selected;
      if (ev === shown) return; // typing in the search box must not replay its entrance
      shown = ev;
      const upcoming = isUpcoming(ev);
      const cancelled = ev.status === "cancelled";
      const date = dateParts(ev);
      const facebook = facebookUrl(ev.facebookUrl);
      const map = mapUrl(ev);
      const link = !cancelled && safeUrl(upcoming ? ev.ticketUrl : ev.archiveUrl);
      $("cal-spotlight").innerHTML = `
        <div class="spotlight-art" style="${shell.themeStyle(ev.theme)}">
          ${shell.posterImage(ev, 900, 400)}
          <p class="poster-band poster-date"><b>${esc(date.big)}</b> ${esc(t("{date}, ora {time}", { date: date.small, time: ev.time }))}</p>
        </div>
        <div class="spotlight-body">
          <span class="status-badge ${STATUS[ev.status] ? "is-alert" : ""}">${esc(STATUS[ev.status] || (upcoming ? countdown(ev) : "Arhivă"))}</span>
          <h2 class="font-headline headline-lg">${esc(ev.title)}</h2>
          <p>${esc(ev.what)}</p>
          <dl class="facts">
            <div><dt>${upcoming ? "Cine cântă" : "Cine a cântat"}</dt><dd>${esc(ev.who)}</dd></div>
            <div><dt>Unde</dt><dd>${esc(ev.where)}${map ? ` <a href="${esc(map)}" target="_blank" rel="noopener">Vezi pe hartă</a>` : ""}</dd></div>
            ${ev.price ? `<div><dt>Intrare</dt><dd>${esc(ev.price)}</dd></div>` : ""}
          </dl>
          <div class="action-row">
            <a class="btn-primary" href="${esc(shell.eventHref(ev))}">Pagina evenimentului</a>
            ${link ? `<a class="btn-secondary" href="${esc(link)}" target="_blank" rel="noopener">${upcoming ? "Bilete" : "Galerie foto"}</a>` : ""}
            ${upcoming && !cancelled ? `<button type="button" class="btn-secondary" data-ics>Adaugă în calendar</button>` : ""}
            ${facebook ? `<a class="btn-secondary" href="${esc(facebook)}" target="_blank" rel="noopener">Postarea pe Facebook</a>` : ""}
          </div>
        </div>`;
      const ics = $("cal-spotlight").querySelector("[data-ics]");
      if (ics) ics.addEventListener("click", () => shell.downloadICS(ev));
    }

    function renderList() {
      const visible = filtered();
      if (!visible.length) {
        $("event-list").innerHTML = `
          <div class="cal-empty">
            <p>Niciun eveniment nu se potrivește.</p>
            <button type="button" class="btn-secondary" id="cal-reset">Arată tot calendarul</button>
          </div>`;
        $("cal-reset").addEventListener("click", () => {
          $("cal-search").value = query = "";
          $("cal-year").value = year = "all";
          setStatus("all");
          $("cal-search").focus();
        });
        return;
      }
      if (!visible.includes(selected)) selected = visible[0];
      $("event-list").innerHTML = visible.map((ev) => {
        const date = dateParts(ev);
        return `
          <button type="button" class="event-row" data-event-id="${esc(ev.id)}" aria-pressed="${ev === selected}">
            <span class="date-chip" style="background:${themeOf(ev).vars["--primary"]};color:${themeOf(ev).vars["--on-primary"]}">
              <b class="font-headline">${esc(date.big)}</b>${esc(date.small)}
            </span>
            <span>
              <strong>${esc(ev.title)}</strong>
              <span class="event-row-sub">${esc(STATUS[ev.status] || (isUpcoming(ev) ? countdown(ev) : ev.category))}</span>
            </span>
          </button>`;
      }).join("");
    }

    const eventsOn = (iso) => events.filter((ev) => iso >= ev.date && iso <= (ev.endDate || ev.date));

    function renderMonth() {
      $("month-cal-label").textContent = `${month(viewMonth)} ${viewYear}`;
      const jump = $("month-jump");
      jump.value = `${viewYear}-${viewMonth}`;
      if (jump.selectedIndex < 0) jump.value = "";

      let html = `<span></span>`.repeat((new Date(viewYear, viewMonth, 1).getDay() + 6) % 7); // Monday first
      const days = new Date(viewYear, viewMonth + 1, 0).getDate();
      for (let d = 1; d <= days; d++) {
        const list = eventsOn(`${viewYear}-${String(viewMonth + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`);
        if (!list.length) {
          html += `<span class="cal-day">${d}</span>`;
          continue;
        }
        const vars = themeOf(list.includes(selected) ? selected : list[0]).vars;
        html += `
          <button type="button" class="cal-day has-event" data-day="${d}" aria-pressed="${list.includes(selected)}"
            style="--day:${vars["--primary"]};--on-day:${vars["--on-primary"]}"
            aria-label="${esc(`${d} ${month(viewMonth)} ${viewYear}: ${list.map((e) => e.title).join(", ")}`)}">${d}${list.length > 1 ? `<small>${list.length}</small>` : ""}</button>`;
      }
      $("month-grid-days").innerHTML = html;
    }

    function render() {
      $("month-cal-box").hidden = view !== "grid";
      $("event-list").hidden = view !== "list";
      document.querySelectorAll("[data-cal-view]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.calView === view)));
      document.querySelectorAll("[data-filter]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.filter === status)));
      if (view === "grid") renderMonth();
      else renderList();
      renderSpotlight();
    }

    // Filters only make sense on the list, so using one opens it.
    function setStatus(value) {
      status = value;
      view = "list";
      render();
    }

    function showMonth(y, m) {
      const date = new Date(y, m, 1);
      const way = Math.sign(date - new Date(viewYear, viewMonth, 1));
      viewYear = date.getFullYear();
      viewMonth = date.getMonth();
      const prefix = `${viewYear}-${String(viewMonth + 1).padStart(2, "0")}`;
      selected = events.filter((ev) => ev.date.startsWith(prefix)).pop() || selected;
      render();
      if (way) slide($("month-grid-days"), way);
    }

    $("cal-year").insertAdjacentHTML("beforeend", [...new Set(events.map((e) => e.year))].map((y) => `<option>${y}</option>`).join(""));
    $("month-jump").insertAdjacentHTML("beforeend", [...new Set(events.map((e) => e.date.slice(0, 7)))].map((ym) => {
      const [y, m] = ym.split("-").map(Number);
      return `<option value="${y}-${m - 1}">${month(m - 1)} ${y}</option>`;
    }).join(""));

    document.querySelectorAll("[data-filter]").forEach((b) => b.addEventListener("click", () => { setStatus(b.dataset.filter); slide($("event-list")); }));
    document.querySelectorAll("[data-cal-view]").forEach((b) => b.addEventListener("click", () => { view = b.dataset.calView; render(); slide($(view === "grid" ? "month-cal-box" : "event-list"), view === "grid" ? -1 : 1); }));
    $("cal-year").addEventListener("change", (e) => { year = e.target.value; setStatus(status); slide($("event-list")); });
    $("cal-search").addEventListener("input", (e) => { query = e.target.value; setStatus(status); });
    $("month-jump").addEventListener("change", (e) => { if (e.target.value) showMonth(...e.target.value.split("-").map(Number)); });
    $("month-prev").addEventListener("click", () => showMonth(viewYear, viewMonth - 1));
    $("month-next").addEventListener("click", () => showMonth(viewYear, viewMonth + 1));

    $("event-list").addEventListener("click", (e) => {
      const row = e.target.closest("[data-event-id]");
      if (!row) return;
      selected = events.find((ev) => ev.id === row.dataset.eventId);
      render();
      $("event-list").querySelector('[aria-pressed="true"]').focus(); // the list was rebuilt, keep keyboard focus
      revealSpotlight();
    });
    $("month-grid-days").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-day]");
      if (!btn) return;
      const list = eventsOn(`${viewYear}-${String(viewMonth + 1).padStart(2, "0")}-${btn.dataset.day.padStart(2, "0")}`);
      selected = list[(list.indexOf(selected) + 1) % list.length]; // the same day again shows its next event
      render();
      $("month-grid-days").querySelector(`[data-day="${btn.dataset.day}"]`).focus({ preventScroll: true });
      revealSpotlight();
    });

    // On phones the details sit below the calendar, out of sight.
    function revealSpotlight() {
      if (window.matchMedia("(max-width: 760px)").matches) $("cal-spotlight").scrollIntoView({ block: "nearest", behavior: "smooth" });
    }

    query = new URLSearchParams(location.search).get("q") || "";
    $("cal-search").value = query;
    if (query) setStatus("all");
    else render();
  }

  window.ArtpulseCalendar = { mountCalendar };
})();
