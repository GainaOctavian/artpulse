// Run: node tests/check.mjs. Checks the data files, the shared helpers and the theme contrast.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync } from "node:fs";

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");
globalThis.window = globalThis;
(0, eval)(read("js/utils.js"));
(0, eval)(read("js/themes.js"));
(0, eval)(read("js/art.js"));
const U = globalThis.ArtpulseUtils;
const themes = globalThis.ARTPULSE_THEMES;

// Helpers
assert.equal(U.esc(`<b a="1">&'`), "&#60;b a=&#34;1&#34;&#62;&#38;&#39;");
assert.ok(U.fold("Seară de Operă").includes("opera"));
assert.equal(U.safeUrl("javascript:alert(1)"), "");
assert.equal(U.safeUrl("#bilete-placeholder"), "");
assert.equal(U.safeUrl("https://a.ro/x?y=1"), "https://a.ro/x?y=1");
assert.equal(U.safeUrl("assets/raport-2025.pdf"), "assets/raport-2025.pdf");
assert.equal(U.normalizeUrl("instagram.com/artpulse"), "https://instagram.com/artpulse");
assert.equal(U.normalizeUrl("assets/raport.pdf"), "assets/raport.pdf");
assert.equal(U.safeUrl(U.normalizeUrl("contact@exemplu.ro")), "mailto:contact@exemplu.ro");
assert.ok(U.isValidIban("RO49 AAAA 1B31 0075 9384 0000")); // the published example IBAN
assert.ok(!U.isValidIban("RO49 AAAA 1B31 0075 9384 0001"));
assert.ok(!U.isValidIban("RO00 XXXX XXXX XXXX XXXX XXXX"));
assert.equal(U.mapUrl({ where: "Locație parteneră (urmează anunțul)" }), "");

const ics = U.buildICS(
  { id: "x", title: "Gală, operă; jazz", what: "a\nb", who: "c", where: "București", date: "2026-12-31", time: "23:30" },
  new Date("2026-01-01T00:00:00Z")
);
assert.match(ics, /DTSTAMP:20260101T000000Z\r\nDTSTART:20261231T233000\r\nDTEND:20270101T013000\r\n/);
assert.ok(ics.includes("SUMMARY:Gală\\, operă\\; jazz"));
assert.ok(ics.split("\r\n").every((l) => Buffer.byteLength(l) <= 75));

assert.deepEqual(U.dateParts({ date: "2027-07-09", endDate: "2027-07-11", displayDate: "9 – 11 Iulie 2027" }), { big: "9–11", small: "iulie 2027" });
assert.deepEqual(U.dateParts({ date: "2026-07-25", displayDate: "Iulie 2026" }), { big: "iul", small: "2026" });
const noon = new Date(2026, 11, 22, 12);
assert.equal(U.countdown({ date: "2026-12-23" }, noon), "mâine");
assert.equal(U.countdown({ date: "2027-04-18" }, noon), "peste 117 zile");
assert.equal(U.countdown({ date: "2027-01-11" }, noon), "peste 20 de zile");
assert.equal(U.countdown({ date: "2026-12-21", endDate: "2026-12-23" }, noon), "în desfășurare");
assert.equal(U.countdown({ date: "2026-12-21" }, noon), "");

// Posters: every theme has an object and four glass colours, and a seed always gives the same picture
for (const theme of Object.values(themes)) {
  assert.ok(theme.glass?.length === 4 && theme.glass.flat().every((c) => /^#[0-9a-f]{6}$/i.test(c)), `${theme.id}: glass colours`);
  const draw = () => globalThis.ArtpulseArt.poster("x", theme, 60, 60).replace(/cut-\d+/g, "");
  assert.equal(draw(), draw());
  assert.doesNotMatch(draw(), /undefined|NaN/, theme.id);
}

// A ring with one pane is a whole circle: an arc that ends where it starts is not drawn
assert.equal(globalThis.ArtpulseArt.panes(0, 0, [[10, 1]], 0.3)[0].d, "M10.0 0.0A10 10 0 0 0 -10.0 -0.0A10 10 0 0 0 10.0 0.0Z");

// Data
const events = JSON.parse(read("data/events.json"));
const site = JSON.parse(read("data/site.json"));
assert.equal(new Set(events.map((e) => e.id)).size, events.length, "duplicate event id");
for (const e of events) {
  assert.match(e.date, /^\d{4}-\d{2}-\d{2}$/, e.id);
  assert.match(e.time, /^\d{2}:\d{2}$/, e.id);
  assert.ok(!e.endDate || e.endDate >= e.date, `${e.id}: ends before it starts`);
  assert.equal(e.year, Number(e.date.slice(0, 4)), `${e.id}: year`);
  assert.equal(e.dayLabel, e.date.slice(8), `${e.id}: dayLabel`);
  assert.ok(themes[e.theme], `${e.id}: unknown theme`);
  assert.ok(existsSync(new URL(`../${e.image}`, import.meta.url)), `${e.id}: missing image`);
}

assert.equal(U.facebookUrl("facebook.com/artpulse/posts/123"), "https://facebook.com/artpulse/posts/123");
assert.ok(U.facebookUrl("https://www.facebook.com/share/p/abc/") && U.facebookUrl("https://fb.me/e/abc"));
for (const bad of ["", "https://www.facebook.com/", "https://evilfacebook.com/x", "https://facebook.com.evil.ro/x", "https://evil.ro/facebook.com/x", "javascript:alert(1)"]) assert.equal(U.facebookUrl(bad), "", bad);

// English
const en = JSON.parse(read("data/en.json"));
U.setLang("en", en);
assert.equal(U.t("{n} apariții în calendar", { n: 3 }), "3 events in the calendar");
assert.equal(U.t("fără pereche"), "fără pereche");
assert.equal(U.countdown({ date: "2027-04-18" }, noon), "in 117 days");
const shown = U.localizeEvent(events.find((e) => e.id === "fest-2027"));
assert.equal(shown.displayDate, "9–11 July 2027");
assert.ok(U.searchText(shown).includes("editia a iv-a") && U.searchText(shown).includes("4th edition"));
assert.equal(U.mapUrl(U.localizeEvent(events.find((e) => e.id === "primavara-vox-2027"))), "", "no map before the venue is known");
U.setLang("ro");
for (const [ro, text] of Object.entries(en)) {
  const names = (s) => (s.match(/\{\w+\}/g) || []).sort().join();
  assert.equal(names(text), names(ro), `placeholders differ: ${ro}`);
}
// Only a warning: the site shows Romanian until someone translates it.
const missing = U.contentTexts(events, site).filter((text) => !en[text]);
if (missing.length) console.warn(`Without English: ${missing.length}\n  ${missing.join("\n  ")}`);

// Generated files match the data
for (const [path, content] of Object.entries(U.generatedFiles(events, site, en))) {
  assert.ok(existsSync(new URL(`../${path}`, import.meta.url)) && read(path).replaceAll("\r\n", "\n") === content.replaceAll("\r\n", "\n"), `${path} is old: run node tools/build.mjs`);
}
for (const e of events) for (const x of ["jpg", "en.jpg"]) assert.ok(existsSync(new URL(`../e/${e.id}.${x}`, import.meta.url)), `e/${e.id}.${x} is missing: publish from /admin/`);
for (const ed of site.editions) assert.ok(themes[ed.theme], `${ed.label}: unknown theme`);

// Every recording the decor asks for exists, and none is left over
const decor = read("js/decor.js"), sounds = readdirSync(new URL("../assets/sounds/", import.meta.url)).filter((f) => f.endsWith(".mp3")).map((f) => f.slice(0, -4));
const needs = decor.slice(decor.indexOf("const HARP"), decor.indexOf("/** The record under"));
const asked = new Set([...[...needs.matchAll(/numbered\("([\w-]+)", \[([\d, ]+)\]\)/g)].flatMap((m) => m[2].split(", ").map((n) => `${m[1]}-${n}`)), ...[...needs.matchAll(/"((?:snow)-\d+|applause)"/g)].map((m) => m[1])]);
assert.deepEqual([...asked].sort(), sounds.sort(), "assets/sounds does not match NEEDS in js/decor.js");

// Text contrast, WCAG AA (4.5:1)
const lum = (hex) => [1, 3, 5]
  .map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
  .map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
  .reduce((sum, c, i) => sum + c * [0.2126, 0.7152, 0.0722][i], 0);
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };
for (const t of Object.values(themes)) {
  const v = t.vars;
  const blocks = ["--surface", "--surface-low", "--block-mint", "--block-peach", "--block-lavender", "--block-cream"];
  const pairs = [["--on-primary", "--primary"], ["--on-secondary", "--secondary"]];
  for (const b of blocks) {
    for (const ink of ["--on-surface", "--on-surface-variant", "--on-primary-container", "--on-secondary-container", "--on-tertiary-container"]) pairs.push([ink, b]);
  }
  for (const [fg, bg] of pairs) assert.ok(ratio(v[fg], v[bg]) >= 4.5, `${t.id}: ${fg} on ${bg} = ${ratio(v[fg], v[bg]).toFixed(2)}`);
}
// QR codes: read back by OpenCV when they were made (2026-12-25); here only that nothing changed since.
(0, eval)(read("js/qr.js"));
const hash = (text) => createHash("sha256").update(globalThis.ArtpulseQR.matrix(text).flat().map(Number).join("")).digest("hex").slice(0, 12);
for (const [text, want] of [
  ["https://gainaoctavian.github.io/artpulse/e/fest-2027.html", "3caded075d0d"],
  ["Seară de operă, ăâîșț", "ea0831819d5a"],
  ["x".repeat(150), "1336208e1616"],
  ["x".repeat(213), "f673820bb5cc"]
]) assert.equal(hash(text), want, `QR code changed for ${text.length} characters`);
assert.throws(() => globalThis.ArtpulseQR.matrix("x".repeat(214)));
for (const page of ["index", "calendar", "artisti", "despre", "sustine", "eveniment", "confidentialitate"]) {
  const html = read(`${page}.html`);
  for (const [file] of html.matchAll(/assets\/images\/[\w.-]+/g)) assert.ok(existsSync(new URL(`../${file}`, import.meta.url)), `${page}.html: no ${file}`);
  assert.ok(html.includes("@view-transition") && html.includes('href="#page-end" blocking="render"') && html.includes('id="page-end"') && html.includes('js/flow.js') && html.includes('css/flow.css'), `${page}.html has no page transition`);
}

console.log(`OK: ${events.length} events, ${Object.keys(themes).length} themes`);
