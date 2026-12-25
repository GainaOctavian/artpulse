/**
 * Pure helpers shared by the public pages and /admin/. No DOM access, so tests/check.mjs can run them in Node.
 */
(function (root) {
  "use strict";

  // Escape text before it goes into innerHTML or an attribute.
  function esc(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
  }

  // Lowercase without diacritics, so "opera" finds "Operă".
  function fold(value) {
    return String(value || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  }

  // The URL when it is usable, "" for placeholders ("#...") and unsafe schemes.
  function safeUrl(value) {
    const url = String(value || "").trim();
    if (/^(https?:\/\/|mailto:|tel:)/i.test(url)) return url;
    return /^[\w-][\w./-]*$/.test(url) ? url : ""; // relative file, e.g. assets/raport-2025.pdf
  }

  // "instagram.com/artpulse" typed by hand becomes a full address.
  function normalizeUrl(value) {
    const url = String(value || "").trim();
    if (/^[^\s@:/]+@([\w-]+\.)+[a-z]{2,}$/i.test(url)) return `mailto:${url}`;
    return /^([\w-]+\.)+[a-z]{2,}(\/|$)/i.test(url) ? `https://${url}` : url;
  }

  // A link on Facebook itself, or "": the button must never promise Facebook and open something else.
  function facebookUrl(value) {
    const url = normalizeUrl(value);
    return /^https?:\/\/([\w-]+\.)*(facebook\.com|fb\.com|fb\.me|fb\.watch)\/\S+$/i.test(url) ? url : "";
  }

  // Template values such as "RO00 XXXX" or "+40 7XX XXX XXX".
  function isPlaceholder(value) {
    return !value || /XXX/i.test(value);
  }

  function isValidIban(value) {
    const iban = String(value || "").replace(/\s+/g, "").toUpperCase();
    if (!/^[A-Z]{2}\d{2}[A-Z0-9]{11,30}$/.test(iban)) return false;
    if (iban.startsWith("RO") && iban.length !== 24) return false;
    const digits = (iban.slice(4) + iban.slice(0, 4)).replace(/[A-Z]/g, (c) => c.charCodeAt(0) - 55);
    return BigInt(digits) % 97n === 1n;
  }

  function mapUrl(shown) {
    const ev = shown.ro || shown;
    if (safeUrl(ev.mapUrl)) return safeUrl(ev.mapUrl);
    if (!ev.where || /urmeaz[aă]/i.test(ev.where)) return ""; // venue not announced yet
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(ev.where)}`;
  }

  const STATUS = { "sold-out": "Locuri epuizate", postponed: "Amânat", cancelled: "Anulat" };
  const MONTHS = {
    ro: ["ianuarie", "februarie", "martie", "aprilie", "mai", "iunie", "iulie", "august", "septembrie", "octombrie", "noiembrie", "decembrie"],
    en: ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"]
  };

  /*
   * English: data/en.json maps each Romanian text to its English one. A text without a pair stays Romanian,
   * so changing the Romanian text also marks its translation as missing.
   */
  let lang = "ro";
  let dict = {};
  function setLang(next, nextDict) {
    lang = next;
    dict = nextDict || {};
  }

  // t("peste {n} zile", { n: 3 })
  function t(text, values) {
    const found = (lang === "en" && Object.prototype.hasOwnProperty.call(dict, text) && dict[text]) || text;
    return values ? found.replace(/\{(\w+)\}/g, (_m, key) => values[key]) : found;
  }

  // The same object with every text translated.
  function localize(value) {
    if (typeof value === "string") return t(value);
    if (Array.isArray(value)) return value.map(localize);
    if (!value || typeof value !== "object") return value;
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, localize(v)]));
  }

  // Keeps the original in `ro`: search and maps need it.
  function localizeEvent(ev) {
    if (lang === "ro") return ev;
    const { big, small } = dateParts(ev);
    return { ...localize(ev), ro: ev, displayDate: /^\d/.test(big) ? `${big} ${small}` : `${monthName(Number(ev.date.slice(5, 7)) - 1)} ${small}` };
  }

  const monthName = (index) => MONTHS[lang][index];

  // Every text an editor writes, once: what the English tab in /admin/ lists.
  function contentTexts(events, site) {
    const pick = (list, keys) => (list || []).flatMap((item) => keys.map((k) => item[k]));
    const one = (obj, keys) => pick([obj || {}], keys);
    return [...new Set([
      ...one(site.announcement, ["text"]), ...one(site.campaign, ["title"]),
      ...pick(events, ["title", "what", "who", "where", "category", "partner", "price"]),
      ...one(site.hero, ["headline", "ctaLabel"]),
      ...one(site.story, ["headline", "body", "festivalTitle", "festivalBody"]), ...((site.story || {}).pills || []),
      ...pick(site.artists, ["name", "role", "bio"]), ...pick(site.editions, ["label", "title", "body"]), ...pick(site.partners, ["name", "note"]),
      ...one(site.donations, ["form230Title", "form230Body", "form230Cta", "onlineTitle", "onlineBody", "onlineCta", "sponsorsTitle", "sponsorsBody", "sponsorsCta"]),
      ...one(site.org, ["address", "founded"])
    ].filter(Boolean))];
  }

  // Large and small part of a date on posters. A label such as "Iulie 2026" means the day is not certain.
  function dateParts(ev) {
    const [y, m, d] = ev.date.split("-").map(Number);
    if (!/^\d/.test(ev.displayDate || "")) return { big: monthName(m - 1).slice(0, 3), small: String(y) };
    const [, em, ed] = (ev.endDate || ev.date).split("-").map(Number);
    const big = ed !== d && em === m ? `${d}–${ed}` : String(d);
    return { big, small: `${monthName(m - 1)} ${y}` };
  }

  function countdown(ev, now) {
    const day = (iso) => Date.parse(`${iso}T00:00:00Z`) / 86400000;
    const at = now || new Date();
    const today = Date.UTC(at.getFullYear(), at.getMonth(), at.getDate()) / 86400000;
    const n = day(ev.date) - today;
    if (n < 0) return day(ev.endDate || ev.date) >= today ? t("în desfășurare") : "";
    if (n === 0) return t("astăzi");
    if (n === 1) return t("mâine");
    if (lang === "en") return `in ${n} days`;
    return `peste ${n} ${n % 100 === 0 || n % 100 >= 20 ? "de " : ""}zile`;
  }

  const searchText = (ev) => fold([ev, ev.ro || {}].flatMap((e) => [e.title, e.what, e.who, e.where, e.category, e.partner]).join(" "));

  function vevent(ev, now) {
    const text = (s) => String(s || "").replace(/[\\;,]/g, "\\$&").replace(/\r?\n/g, "\\n");
    const stamp = (d) => d.toISOString().replace(/[-:]|\.\d+/g, "");
    const time = /^\d{1,2}:\d{2}$/.test(ev.time || "") ? ev.time.padStart(5, "0") : "19:00";
    // Built in UTC only for the arithmetic; written without "Z", as local time.
    const local = (date, addHours) => stamp(new Date(Date.parse(`${date}T${time}:00Z`) + addHours * 3600000)).slice(0, -1);
    return [
      "BEGIN:VEVENT",
      `UID:${ev.id}@artpulse`,
      `DTSTAMP:${stamp(now || new Date())}`,
      `DTSTART:${local(ev.date, 0)}`,
      `DTEND:${local(ev.endDate || ev.date, 2)}`,
      `SUMMARY:${text((STATUS[ev.status] ? `[${t(STATUS[ev.status])}] ` : "") + ev.title)}`,
      `DESCRIPTION:${text(`${ev.what} | ${ev.who}`)}`,
      `LOCATION:${text(ev.where)}`,
      ...(ev.status === "cancelled" ? ["STATUS:CANCELLED"] : []),
      "END:VEVENT"
    ];
  }

  function wrapICS(lines) {
    return ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Asociatia Artpulse//Calendar//RO", ...lines, "END:VCALENDAR", ""]
      .map((line) => (line.match(/.{1,36}/gu) || [""]).join("\r\n ")).join("\r\n"); // lines stay under 75 bytes
  }

  // e/gala.html is Romanian, e/gala.en.html is English.
  const langSuffix = () => (lang === "en" ? ".en" : "");

  const buildICS = (ev, now) => wrapICS(vevent(ev, now));

  function eventJsonLd(ev, siteUrl) {
    const state = { postponed: "EventPostponed", cancelled: "EventCancelled" }[ev.status] || "EventScheduled";
    const data = {
      "@context": "https://schema.org",
      "@type": "MusicEvent",
      name: ev.title,
      description: ev.what,
      startDate: `${ev.date}T${ev.time}`,
      endDate: ev.endDate || ev.date,
      eventStatus: `https://schema.org/${state}`,
      eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
      location: { "@type": "Place", name: ev.where, address: ev.where },
      image: `${siteUrl}e/${ev.id}${langSuffix()}.jpg`,
      performer: { "@type": "PerformingGroup", name: ev.who },
      organizer: { "@type": "Organization", name: "Asociația Artpulse", url: siteUrl }
    };
    if (safeUrl(ev.ticketUrl)) data.offers = { "@type": "Offer", url: ev.ticketUrl, availability: `https://schema.org/${ev.status === "sold-out" ? "SoldOut" : "InStock"}` };
    return data;
  }

  /**
   * Files made from the data: the calendar people subscribe to, the sitemap and one small page per event.
   * Facebook and WhatsApp do not run JavaScript, so the preview needs a real file; visitors are sent on to eveniment.html.
   * Used by /admin/ when publishing and by tools/build.mjs.
   */
  function generatedFiles(events, site, en) {
    const saved = [lang, dict];
    try {
      setLang("ro");
      const files = { ...languageFiles(events, site), "sitemap.xml": sitemap(events, site.org.siteUrl), "404.html": notFoundPage(site.org.siteUrl) };
      setLang("en", en);
      return { ...files, ...languageFiles(events.map(localizeEvent), site) };
    } finally {
      setLang(...saved);
    }
  }

  function sitemap(events, base) {
    const pages = ["", "calendar.html", "artisti.html", "despre.html", "sustine.html", ...events.map((ev) => `eveniment.html?id=${ev.id}`)];
    const urls = pages.flatMap((page) => {
      const ro = esc(base + page);
      const en = esc(`${base}${page}${page.includes("?") ? "&" : "?"}lang=en`);
      const both = `<xhtml:link rel="alternate" hreflang="ro" href="${ro}"/><xhtml:link rel="alternate" hreflang="en" href="${en}"/>`;
      return [ro, en].map((url) => `<url><loc>${url}</loc>${both}</url>`);
    });
    return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${urls.join("\n")}\n</urlset>\n`;
  }

  // GitHub Pages shows it at any address, however deep, so every link is absolute.
  function notFoundPage(siteUrl) {
    const base = esc(siteUrl);
    return `<!DOCTYPE html>
<html lang="ro">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<meta name="robots" content="noindex">
<title>Pagina nu există · Asociația Artpulse</title>
<link rel="icon" href="${base}assets/favicon.svg" type="image/svg+xml">
<link rel="stylesheet" href="${base}css/fonts.css">
<link rel="stylesheet" href="${base}css/styles.css">
</head>
<body>
<main class="container prose" style="padding-block:64px">
<h1 class="font-headline">Pagina aceasta nu există.</h1>
<p>Poate a fost mutată sau linkul este greșit.</p>
<p><a href="${base}">Acasă</a> · <a href="${base}calendar.html">Calendar</a></p>
<div lang="en">
<h2 class="font-headline headline-lg">This page does not exist.</h2>
<p>It may have moved, or the link is wrong.</p>
<p><a href="${base}?lang=en">Home</a> · <a href="${base}calendar.html?lang=en">Calendar</a></p>
</div>
</main>
</body>
</html>
`;
  }

  // The feed and the share pages in the current language.
  function languageFiles(events, site) {
    const base = site.org.siteUrl;
    const files = {
      [`calendar${langSuffix()}.ics`]: wrapICS(["X-WR-CALNAME:Artpulse", "REFRESH-INTERVAL;VALUE=DURATION:P1D",
        ...events.flatMap((ev) => vevent(ev, new Date(`${ev.date}T00:00:00Z`)))]) // fixed stamp: same data, same file
    };
    for (const ev of events) {
      if (!/^[a-z0-9-]+$/.test(ev.id)) continue;
      const title = esc(`${ev.title} · ${ev.displayDate}`);
      const target = `eveniment.html?id=${ev.id}${lang === "en" ? "&amp;lang=en" : ""}`;
      const file = `e/${ev.id}${langSuffix()}`;
      files[`${file}.html`] = `<!DOCTYPE html>
<html lang="${lang}">
<head>
<meta charset="UTF-8">
<title>${title}</title>
<meta name="description" content="${esc(ev.what)}">
<meta property="og:type" content="website">
<meta property="og:locale" content="${lang === "en" ? "en_GB" : "ro_RO"}">
<meta property="og:title" content="${title}">
<meta property="og:description" content="${esc(ev.what)}">
<meta property="og:url" content="${esc(`${base}${file}.html`)}">
<meta property="og:image" content="${esc(`${base}${file}.jpg`)}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<link rel="canonical" href="${esc(base)}${target}">
<meta http-equiv="refresh" content="0;url=../${target}">
</head>
<body><a href="../${target}">${title}</a></body>
</html>
`;
    }
    return files;
  }

  root.ArtpulseUtils = {
    setLang, t, localize, localizeEvent, monthName, contentTexts, langSuffix,
    STATUS, esc, fold, safeUrl, normalizeUrl, facebookUrl, isPlaceholder, isValidIban, mapUrl,
    dateParts, countdown, searchText, buildICS, eventJsonLd, generatedFiles
  };
})(typeof window === "undefined" ? globalThis : window);
