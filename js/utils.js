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
    return /^([\w-]+\.)+[a-z]{2,}(\/|$)/i.test(url) ? `https://${url}` : url;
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

  function mapUrl(ev) {
    if (safeUrl(ev.mapUrl)) return safeUrl(ev.mapUrl);
    if (!ev.where || /urmeaz[aă]/i.test(ev.where)) return ""; // venue not announced yet
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(ev.where)}`;
  }

  const STATUS = { "sold-out": "Locuri epuizate", postponed: "Amânat", cancelled: "Anulat" };
  const MONTHS = ["ianuarie", "februarie", "martie", "aprilie", "mai", "iunie", "iulie", "august", "septembrie", "octombrie", "noiembrie", "decembrie"];

  // Large and small part of a date on posters. A label such as "Iulie 2026" means the day is not certain.
  function dateParts(ev) {
    const [y, m, d] = ev.date.split("-").map(Number);
    if (!/^\d/.test(ev.displayDate || "")) return { big: MONTHS[m - 1].slice(0, 3), small: String(y) };
    const [, em, ed] = (ev.endDate || ev.date).split("-").map(Number);
    const big = ed !== d && em === m ? `${d}–${ed}` : String(d);
    return { big, small: `${MONTHS[m - 1]} ${y}` };
  }

  function countdown(ev, now) {
    const day = (iso) => Date.parse(`${iso}T00:00:00Z`) / 86400000;
    const t = now || new Date();
    const today = Date.UTC(t.getFullYear(), t.getMonth(), t.getDate()) / 86400000;
    const n = day(ev.date) - today;
    if (n < 0) return day(ev.endDate || ev.date) >= today ? "în desfășurare" : "";
    if (n === 0) return "astăzi";
    if (n === 1) return "mâine";
    return `peste ${n} ${n % 100 === 0 || n % 100 >= 20 ? "de " : ""}zile`;
  }

  const searchText = (ev) => fold([ev.title, ev.what, ev.who, ev.where, ev.category, ev.partner].join(" "));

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
      `SUMMARY:${text((STATUS[ev.status] ? `[${STATUS[ev.status]}] ` : "") + ev.title)}`,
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
      image: `${siteUrl}e/${ev.id}.jpg`,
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
  function generatedFiles(events, site) {
    const base = site.org.siteUrl;
    const files = {
      "calendar.ics": wrapICS(["X-WR-CALNAME:Artpulse", "REFRESH-INTERVAL;VALUE=DURATION:P1D",
        ...events.flatMap((ev) => vevent(ev, new Date(`${ev.date}T00:00:00Z`)))]), // fixed stamp: same data, same file
      "sitemap.xml": `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${
        ["", "calendar.html", "artisti.html", "despre.html", "sustine.html", ...events.map((ev) => `eveniment.html?id=${ev.id}`)]
          .map((p) => `<url><loc>${esc(base + p)}</loc></url>`).join("\n")}\n</urlset>\n`
    };
    for (const ev of events) {
      if (!/^[a-z0-9-]+$/.test(ev.id)) continue;
      const title = esc(`${ev.title} · ${ev.displayDate}`);
      const target = `eveniment.html?id=${ev.id}`;
      files[`e/${ev.id}.html`] = `<!DOCTYPE html>
<html lang="ro">
<head>
<meta charset="UTF-8">
<title>${title}</title>
<meta name="description" content="${esc(ev.what)}">
<meta property="og:type" content="website">
<meta property="og:locale" content="ro_RO">
<meta property="og:title" content="${title}">
<meta property="og:description" content="${esc(ev.what)}">
<meta property="og:url" content="${esc(`${base}e/${ev.id}.html`)}">
<meta property="og:image" content="${esc(`${base}e/${ev.id}.jpg`)}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<link rel="canonical" href="${esc(base + target)}">
<meta http-equiv="refresh" content="0;url=../${target}">
</head>
<body><a href="../${target}">${title}</a></body>
</html>
`;
    }
    return files;
  }

  root.ArtpulseUtils = {
    STATUS, esc, fold, safeUrl, normalizeUrl, isPlaceholder, isValidIban, mapUrl,
    dateParts, countdown, searchText, buildICS, eventJsonLd, generatedFiles
  };
})(typeof window === "undefined" ? globalThis : window);
