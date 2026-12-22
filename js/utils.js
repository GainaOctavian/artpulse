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

  function buildICS(ev, now) {
    const text = (s) => String(s || "").replace(/[\\;,]/g, "\\$&").replace(/\r?\n/g, "\\n");
    const stamp = (d) => d.toISOString().replace(/[-:]|\.\d+/g, "");
    const time = /^\d{1,2}:\d{2}$/.test(ev.time || "") ? ev.time.padStart(5, "0") : "19:00";
    // Built in UTC only for the arithmetic; written without "Z", as local time.
    const local = (date, addHours) => stamp(new Date(Date.parse(`${date}T${time}:00Z`) + addHours * 3600000)).slice(0, -1);
    return [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//Asociatia Artpulse//Calendar//RO",
      "BEGIN:VEVENT",
      `UID:${ev.id}@artpulse`,
      `DTSTAMP:${stamp(now || new Date())}`,
      `DTSTART:${local(ev.date, 0)}`,
      `DTEND:${local(ev.endDate || ev.date, 2)}`,
      `SUMMARY:${text(ev.title)}`,
      `DESCRIPTION:${text(`${ev.what} | ${ev.who}`)}`,
      `LOCATION:${text(ev.where)}`,
      "END:VEVENT",
      "END:VCALENDAR",
      ""
    ].map((line) => (line.match(/.{1,36}/gu) || [""]).join("\r\n ")).join("\r\n"); // lines stay under 75 bytes
  }

  root.ArtpulseUtils = { esc, fold, safeUrl, normalizeUrl, isPlaceholder, isValidIban, mapUrl, buildICS };
})(typeof window === "undefined" ? globalThis : window);
