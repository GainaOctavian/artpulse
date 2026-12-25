/**
 * The river: one movement for entering the site, going to another page and changing the colours.
 * Water in the theme's glass colours runs across the screen and leaves the new view behind it (css/flow.css).
 * Loaded in the head of every public page, before anything is painted.
 */
(function () {
  "use strict";

  const root = document.documentElement;
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  const ENTERED = "artpulse_entered_v1";

  // The light mode: a short fade instead of the river, still drawings, nothing loaded in advance. For a slow connection,
  // a weak device, a visitor who saves data or stopped the animations, and for ten minutes after the river did not run smoothly.
  const SLOW = "artpulse_slow_until_v1";
  const kept = (store, key) => { try { return window[store].getItem(key); } catch (_e) { return null; } };
  const net = navigator.connection || {};
  const slowNet = Boolean(net.saveData || /2g|3g/.test(net.effectiveType));
  const stopped = () => kept("localStorage", "artpulse_decor_off_v1") === "1"; // the footer button, js/decor.js
  const asked = new URLSearchParams(location.search).get("light"); // ?light=1 or ?light=0, to look at both
  const light = asked ? asked === "1" : slowNet || navigator.deviceMemory <= 2 || navigator.hardwareConcurrency <= 2 || Number(kept("sessionStorage", SLOW)) > Date.now();
  root.classList.toggle("is-light", light || stopped());

  /** Counts the frames of a river; under 30 a second the device has better things to do. */
  function watch(transition) {
    let first = 0;
    let frames = 0;
    let over = false;
    const count = (now) => {
      first ||= now;
      frames += 1;
      if (!over) return requestAnimationFrame(count);
      if (document.visibilityState === "visible" && now - first > 300 && frames / (now - first) < 0.03) {
        try { sessionStorage.setItem(SLOW, Date.now() + 600000); } catch (_e) { /* measured again next time */ }
      }
    };
    transition.ready.then(() => requestAnimationFrame(count), () => {});
    transition.finished.catch(() => {}).then(() => { over = true; });
  }
  const ORDER = ["", "index.html", "calendar.html", "eveniment.html", "artisti.html", "despre.html", "sustine.html", "confidentialitate.html"];
  const place = (url) => ORDER.indexOf(new URL(url).pathname.split("/").pop());

  // When the page has come and the water is gone: heavy work waits for it.
  let shown;
  const settled = new Promise((resolve) => { shown = resolve; });
  if (document.prerendering || !("onpagereveal" in window)) shown();

  /** Puts the water in the page for one view transition. `way`: "next" runs to the left, "back" to the right. */
  function pour(transition, way) {
    transition.finished.catch(() => {}).then(shown);
    if (stopped()) return transition.skipTransition();
    if (light) return; // the browser's own short fade
    watch(transition);
    const water = document.createElement("div");
    water.className = "river";
    water.innerHTML = "<i></i>".repeat(5);
    root.append(water);
    root.dataset.flow = way;
    const hurry = () => transition.skipTransition(); // the page under the water does not get clicks
    addEventListener("pointerdown", hurry, { once: true });
    transition.finished.catch(() => {}).then(() => {
      removeEventListener("pointerdown", hurry);
      water.remove();
      if (document.querySelector(".river")) return; // a newer river is already running
      delete root.dataset.flow;
      root.classList.remove("is-landing");
    });
  }

  /** Changes the page under the water; at once where that is not possible or not wanted. */
  function river(change, way = "next") {
    if (!document.startViewTransition || still.matches) { change(); return shown(); }
    const transition = document.startViewTransition(change);
    transition.ready.catch(() => {});
    pour(transition, way);
  }

  /** New content of a box comes in from the side it belongs to: 1 from the right, -1 from the left, 0 from below. */
  function slide(box, way = 0) {
    if (still.matches || root.classList.contains("is-light")) return;
    box.animate([{ opacity: 0, translate: way ? `${way * 36}px 0` : "0 22px" }, { opacity: 1, translate: "0 0" }], { duration: 360, easing: "cubic-bezier(0.2, 0, 0, 1)" });
  }

  // Another page of the site.
  addEventListener("pagereveal", (e) => {
    if (!e.viewTransition) return root.classList.contains("is-entering") || shown();
    e.viewTransition.ready.catch(() => {}); // skipped by the browser: the page is simply there
    const from = window.navigation?.activation?.from?.url || document.referrer;
    pour(e.viewTransition, from && place(from) > place(location.href) ? "back" : "next");
  });

  // Entering the site: the logo opens and the pulse beats until the page is really ready. Once per visit.
  let ready = () => {};
  let entered = true;
  try {
    entered = Boolean(sessionStorage.getItem(ENTERED));
    sessionStorage.setItem(ENTERED, "1");
  } catch (_e) { /* no memory: no intro, or it would come back on every page */ }

  if (!entered && !document.prerendering && !still.matches && !stopped()) {
    document.querySelector('link[rel="expect"]')?.remove(); // paint now, do not wait for the page
    root.classList.add("is-entering");
    const intro = document.createElement("div");
    intro.className = "intro";
    intro.setAttribute("aria-hidden", "true");
    intro.innerHTML = `<img src="assets/images/mark.webp" width="132" height="132" alt="" fetchpriority="high" />
      <svg viewBox="0 0 400 80"><path pathLength="1" d="M0 40H130C142 40 142 28 154 28S166 40 176 40 186 6 198 6 210 72 222 72 232 40 244 40H400"/></svg>`;
    root.append(intro);

    const pageReady = new Promise((resolve) => { ready = resolve; });
    const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
    const seen = () => Promise.allSettled([document.fonts.ready, ...[...document.images]
      .filter((img) => img.loading !== "lazy" && img.getBoundingClientRect().top < innerHeight).map((img) => img.decode())]);
    const tap = new Promise((resolve) => addEventListener("pointerdown", resolve, { once: true }));
    Promise.race([Promise.all([pageReady.then(seen), wait(light ? 400 : 1100)]), wait(4500), Promise.all([pageReady, tap])]).then(() => {
      river(() => { intro.remove(); root.classList.replace("is-entering", "is-landing"); });
    });
  }

  // The next page is made ready while the pointer is still on its link.
  const links = 'a[href*=".html"]:not([href*="admin"], [href^="http"], [target])';
  if (light) {
    // Nothing ahead of time: the connection and the processor are needed for this page.
  } else if (HTMLScriptElement.supports?.("speculationrules")) {
    const rules = document.createElement("script");
    rules.type = "speculationrules";
    rules.textContent = JSON.stringify({ prerender: [{ where: { selector_matches: links }, eagerness: "moderate" }] });
    document.head.append(rules);
  } else {
    const asked = new Set();
    addEventListener("pointerover", (e) => {
      const href = e.target.closest?.(links)?.href;
      if (!href || asked.has(href)) return;
      asked.add(href);
      fetch(href).catch(() => {});
    }, { passive: true });
  }

  // A slow connection: the pulse runs along the top until the next page comes (the style waits 250 ms).
  addEventListener("click", (e) => {
    const link = e.target.closest?.(links);
    if (link && !e.ctrlKey && !e.metaKey && !e.shiftKey && !e.altKey) root.classList.add("is-leaving");
  });
  for (const done of ["pageswap", "pageshow"]) addEventListener(done, () => root.classList.remove("is-leaving"));

  window.ArtpulseFlow = { light, settled, river, slide, ready: () => ready() };
})();
