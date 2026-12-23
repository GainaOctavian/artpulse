/**
 * Playful drawings for the empty spaces of the site: a corner, a frieze and the side margins.
 * They follow the site theme and the device width, and answer to the pointer (data-a names the action in ACT).
 * Pure decoration: hidden from screen readers, silent until the visitor touches something.
 */
(function () {
  "use strict";
  const many = (n, f) => Array.from({ length: Math.max(0, Math.round(n)) }, (_, i) => f(i)).join("");
  // Fixed pseudo-random value in 0..1, so a scene always looks the same.
  const rnd = (i, k = 1) => { const x = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return x - Math.floor(x); };
  const { t } = window.ArtpulseUtils;
  const RED = "#a51d33", WINE = "#7f1528", GOLD = "#d9a94e";
  const LEAF = "M0 0C46 -40 46 -120 0 -170C-46 -120 -46 -40 0 0Z";
  const AUTUMN = ["#d9822b", "#b5482a", "#e8b04a", "#7d8a3c", "#8f4422"];

  const leaf = (x, y, s, rot, fill, vein) => `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${s})"><path d="${LEAF}" fill="${fill}"/>${vein ? `<path d="M0 12V-140M0 -50L-22 -74M0 -50L22 -74M0 -88L-16 -108M0 -88L16 -108" stroke="${vein}" stroke-width="6" fill="none"/>` : ""}</g>`;
  const plant = (x, y, s, fill, n, d) => `<g data-a="plant" data-x="${x}" data-c="${fill}" transform="translate(${x} ${y}) scale(${s})"><path d="M-70 0V${-90 - n * 82}H70V0Z" fill="transparent"/><g class="d-grow" style="--d:${d}s"><g class="d-sway" style="--t:${4 + n % 3}s;--d:${-d * 3}s"><path d="M0 0V${-60 - n * 82}" stroke="${fill}" stroke-width="9"/>`
    + many(n, (i) => leaf(0, -60 - i * 82, 1 - i * .07, i % 2 ? 52 : -52, fill)) + leaf(0, -40 - n * 82, .7, 0, fill) + `</g></g></g>`;
  const loose = (x, y, s, rot, fill) => `<g transform="translate(${x} ${y})"><g data-a="leaf" data-x="${x}">${leaf(0, 0, s, rot, fill, "#fdf3e0aa")}</g></g>`;
  const note = (flag, fill) => `<ellipse cx="8" cy="34" rx="8" ry="6" transform="rotate(-20 8 34)" fill="${fill}"/><path d="M15 32V2${flag ? "C17 10 24 11 21 20" : ""}" stroke="${fill}" stroke-width="2.4" fill="none"/>`;
  const sheet = `<path d="M0 3Q32 -5 64 3V84Q32 76 0 84Z" fill="#fffaf0" stroke="#d3c6b8" stroke-width="1"/><g stroke="#52463c" stroke-width=".8">${many(15, (i) => `<path d="M7 ${13 + Math.floor(i / 5) * 21 + i % 5 * 3}H57"/>`)}</g><g fill="#3b2f27">${many(12, (i) => `<ellipse cx="${12 + i % 4 * 13}" cy="${15 + Math.floor(i / 4) * 21 + i * 5 % 4 * 3}" rx="2.6" ry="2"/>`)}</g>`;

  // Piano: midi number of the i-th white key, counted from a C.
  const white = (i, base) => base + 12 * Math.floor(i / 7) + [0, 2, 4, 5, 7, 9, 11][i % 7];
  const black = (x, y, w, h, n) => `<g data-a="key" data-n="${n}" class="d-press" style="animation:none"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="3" fill="var(--on-surface)"/><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="3" fill="#e7a24f" class="d-lit" style="animation:none"/></g>`;

  // Corner: a 400 x 280 picture whose bottom edge stands on the headline block.
  const CORNER = {
    "opera-lirica": () => {
      const folds = (x) => many(6, (i) => `<path d="M${x + i * 28} 0h28.5V282h-28.5z" fill="${i % 2 ? RED : WINE}"/>`) + `<path d="M${x} 262h168v7h-168z" fill="${GOLD}"/>`;
      return `<defs><clipPath id="d-arch"><path d="M34 280V120Q34 14 200 14T366 120V280Z"/></clipPath></defs><g clip-path="url(#d-arch)"><path d="M0 0H400V280H0Z" fill="var(--block-lavender)"/>`
        + `<path class="d-fade" style="--d:2.2s" d="M184 0H216L292 266H108Z" fill="var(--block-cream)"/><ellipse cx="200" cy="268" rx="120" ry="17" fill="var(--secondary)"/>`
        + `<g data-a="diva"><g class="d-sway" style="--t:3.4s"><path d="M187 142Q168 136 158 108M213 142Q236 146 246 122" stroke="#e9bfa3" stroke-width="7" stroke-linecap="round" fill="none"/><path d="M195 118h10v22h-10z" fill="#e9bfa3"/><circle cx="200" cy="113" r="12" fill="#e9bfa3"/><path d="M187 113C185 94 215 92 214 112C206 100 196 101 187 113Z" fill="#3a1c1c"/><circle cx="207" cy="95" r="7" fill="#3a1c1c"/><path d="M185 138Q200 148 215 138C213 152 211 160 212 172C216 206 236 242 254 268Q200 280 146 268C164 242 184 206 188 172C189 160 187 152 185 138Z" fill="var(--tertiary)"/><path d="M188 172H212L213 179H187Z" fill="${GOLD}"/></g></g>`
        + `<g class="d-open-l" data-a="curtain">${folds(32)}</g><g class="d-open-r" data-a="curtain">${folds(200)}</g><g class="no-touch">`
        + many(5, (i) => { const x = 30 + i * 68; return `<path d="M${x} 0V66Q${x + 34} 112 ${x + 68} 66V0Z" fill="${GOLD}"/><path d="M${x} 0V60Q${x + 34} 104 ${x + 68} 60V0Z" fill="${i % 2 ? WINE : RED}"/>`; }) + `</g></g>`;
    },
    "recital-cameral": () => {
      const n = 12, w = 380 / n, order = [0, 4, 7, 2, 9, 5, 11, 6, 3, 8, 1, 10];
      return many(5, (i) => `<g transform="translate(${46 + i * 66} 116)"><g class="d-rise" style="--t:7s;--d:${.6 + i * 1.1}s">${note(i % 2, i % 2 ? "var(--secondary)" : "var(--on-surface)")}</g></g>`)
        + `<path d="M4 160Q4 150 14 150H386Q396 150 396 160V280H4Z" fill="var(--on-surface)"/><path d="M10 162H390V167H10Z" fill="var(--secondary)"/>`
        + many(n, (i) => { const st = `style="--t:7s;--d:${.5 + order.indexOf(i) * .5}s"`, k = `<path d="M${10 + i * w + .8} 167h${w - 1.6}V270q0 6 -6 6h${13.6 - w}q-6 0 -6 -6z"`; return `<g class="d-press" data-a="key" data-n="${white(i, 60)}" ${st}>${k} fill="#fffdf7"/>${k} fill="#e7a24f" class="d-lit" ${st}/></g>`; })
        + many(n - 1, (i) => [2, 6].includes(i % 7) ? "" : black(10 + (i + .7) * w, 167, w * .6, 66, white(i, 60) + 1));
    },
    "gradina-vara": () => {
      const wire = (y0, sag, n, o) => { const y = (t) => y0 + 4 * sag * t * (1 - t); return `<path d="M-200 ${y0}Q100 ${y0 + sag * 2} 400 ${y0}" fill="none" stroke="var(--on-surface)" stroke-width="2"/>`
        + many(n, (i) => { const t = (i + .5) / n, x = -200 + t * 600; return `<g data-a="bulb" data-n="${74 + [0, 2, 4, 7, 9][i % 5]}" transform="translate(${x} ${y(t)})"><circle cy="16" r="17" fill="transparent"/><path d="M0 0v8" stroke="var(--on-surface)" stroke-width="5"/><circle cy="16" r="26" fill="url(#d-halo)" class="d-glow" style="--d:${o + i * .22}s"/><circle cy="16" r="7.5" fill="#f3c04f" class="bulb"/></g>`; }); };
      return `<defs><radialGradient id="d-halo"><stop stop-color="#ffcf5c" stop-opacity=".75"/><stop offset="1" stop-color="#ffcf5c" stop-opacity="0"/></radialGradient></defs>`
        + wire(14, 52, 13, 0) + wire(-8, 26, 11, 1) + plant(70, 284, .2, "var(--primary)", 6, .2) + plant(122, 284, .14, "var(--tertiary)", 5, .5) + plant(310, 284, .24, "var(--primary)", 5, .35) + plant(256, 284, .15, "var(--secondary)", 5, .7) + plant(352, 284, .13, "var(--tertiary)", 5, .9);
    },
    "toamna-fest": () => `<g stroke="var(--on-surface)" stroke-width="5" stroke-linecap="round"><path d="M200 150V244M200 236L160 278M200 236L240 278M200 236V278"/></g>`
      + `<g class="d-sway" data-a="stand" style="--t:4s"><path d="M112 152H288L280 164H120Z" fill="var(--on-surface)"/><g transform="translate(118 58) scale(1.27 1.1)">${sheet}</g><g transform="translate(201 58) scale(1.27 1.1)">${sheet}</g></g>`
      + many(13, (i) => loose(24 + i * 30, 284, .13 + rnd(i) * .07, rnd(i, 2) * 180 - 90, AUTUMN[i % 5]))
      + many(8, (i) => `<g transform="translate(${20 + i * 53} -10)"><g class="d-fall" style="--t:${8 + i * 3 % 5}s;--d:${-i * 1.7}s;--dx:-50px;--dy:280px"><g class="d-turn" data-a="pop">${leaf(0, 0, .15 + rnd(i, 3) * .07, 0, AUTUMN[i * 2 % 5], "#fdf3e0aa")}</g></g></g>`),
    "iarna-colinde": () => {
      const bell = (x, y, s, d, rib, n) => `<g transform="translate(${x} ${y}) scale(${s})"><g class="d-ring" data-a="bell" data-n="${n}" style="--d:${d}s"><path d="M50 ${(20 - y) / s}V112" stroke="${rib}" stroke-width="5"/><circle cx="50" cy="205" r="10" fill="#7a5418"/><path d="M50 108C76 108 78 134 80 158C82 180 88 188 96 197H4C12 188 18 180 20 158C22 134 24 108 50 108Z" fill="${GOLD}"/><path d="M4 197H96V204Q50 212 4 204Z" fill="#a87726"/><path d="M34 124C28 138 30 160 24 178" stroke="#fff3cf" stroke-width="5" stroke-linecap="round" fill="none"/><path d="M50 112C20 84 8 104 14 116S38 122 50 112C80 84 92 104 86 116S62 122 50 112L34 146M50 112L66 146" fill="${rib}" stroke="${rib}" stroke-width="7" stroke-linejoin="round"/></g></g>`;
      const fir = many(66, (i) => { const t = i / 65, x = 6 + t * 388, y = 12 + 48 * t * (1 - t), end = Math.min(1, 6 * t + .3, 6 * (1 - t) + .3), l = (15 + rnd(i) * 9) * end; return `<path d="M${x} ${y}l${-l * .7} ${-l * .6}M${x} ${y}l${-l * .7} ${l * .8}" stroke="${i % 3 ? "#2f6b4f" : "#4d8a69"}"/>`; });
      return `<path data-a="snow" d="M4 284Q50 238 118 252T236 250T396 284Z" fill="#cfe0ee"/>` + bell(40, -40, .95, .2, "var(--secondary)", 79) + bell(142, -24, 1.2, .6, "var(--primary)", 72) + bell(282, -50, .9, 1, "var(--secondary)", 84)
        + `<g class="no-touch"><path d="M4 12Q200 36 396 12" stroke="#6b4a2f" stroke-width="4" stroke-linecap="round" fill="none"/><g stroke-width="3.4" stroke-linecap="round">${fir}</g>${many(7, (i) => `<ellipse cx="${36 + i * 55}" cy="${9 + 12 * Math.sin((i + .5) / 7 * Math.PI)}" rx="${13 + rnd(i) * 9}" ry="4.5" fill="#dcebf7"/>`)}</g>`
        + many(16, (i) => `<g transform="translate(${rnd(i) * 400} -10)"><circle r="${2 + rnd(i, 2) * 3}" fill="${i % 3 ? "#a9c6dd" : "var(--primary)"}" class="d-fall no-touch" style="--t:${7 + rnd(i, 3) * 6}s;--d:${-rnd(i, 4) * 12}s;--dx:${rnd(i, 5) * 40 - 20}px;--dy:276px"/></g>`);
    },
    "cyber-modern": () => many(3, (i) => `<circle cx="200" cy="262" r="185" fill="none" stroke="${["var(--secondary)", "var(--primary)", "var(--tertiary)"][i]}" stroke-width="3" class="d-wave no-touch" style="--d:${i * 1.5}s"/>`)
      + `<g data-a="vinyl"><g class="d-spin"><circle cx="200" cy="262" r="176" fill="var(--on-surface)"/>${many(6, (i) => `<circle cx="200" cy="262" r="${86 + i * 15}" fill="none" stroke="#fff" stroke-opacity=".16" stroke-width="1.5"/>`)}<path d="M200 262L130 104A173 173 0 0 1 178 90ZM200 262L270 420A173 173 0 0 1 222 434Z" fill="#fff" fill-opacity=".13"/><circle cx="200" cy="262" r="66" fill="var(--secondary)"/><path d="M200 262L200 196A66 66 0 0 1 266 262ZM200 262L200 328A66 66 0 0 1 134 262Z" fill="var(--block-peach)"/><circle cx="200" cy="262" r="8" fill="var(--surface)"/></g></g>`
      + `<g data-a="arm" style="transform-origin:386px 66px"><path d="M386 70L372 176L300 206" fill="none" stroke="var(--primary)" stroke-width="8" stroke-linejoin="round" stroke-linecap="round"/><circle cx="386" cy="66" r="15" fill="var(--primary)"/><path d="M308 192L282 206L290 222L316 208Z" fill="var(--primary)"/></g>`
  };

  // Frieze: a strip in real pixels, w wide and h high, so small screens get fewer pieces, not smaller ones.
  const FRIEZE = {
    "opera-lirica": (w, h) => { const n = Math.round(w / (h * 1.9)), s = w / n; return many(n, (i) => `<g data-a="scallop" data-x="${(i + .5) * s}"><g class="d-ripple" style="--d:${i * .16}s"><path d="M${i * s} 0V${h * .5}Q${(i + .5) * s} ${h * 1.24} ${(i + 1) * s} ${h * .5}V0Z" fill="${GOLD}"/><path d="M${i * s} 0V${h * .44}Q${(i + .5) * s} ${h * 1.14} ${(i + 1) * s} ${h * .44}V0Z" fill="${i % 2 ? RED : "#8f182c"}"/><path d="M${i * s} 0Q${(i + .5) * s} ${h * .85} ${(i + 1) * s} 0Z" fill="#5c0d1c" opacity=".4"/></g></g>`); },
    "recital-cameral": (w, h) => { const n = Math.ceil(w / (h * .44)), k = w / n, loop = Math.max(8, n * .16 + 2), base = 60 - 12 * Math.floor(n / 14);
      return `<path d="M0 0H${w}V${h}H0Z" fill="var(--on-surface)"/><path d="M0 0H${w}V4H0Z" fill="var(--secondary)"/>` + many(n, (i) => { const st = `style="--t:${loop}s;--d:${(.3 + i * .16 + (i % 4 === 1 ? .32 : i % 4 === 3 ? -.32 : 0)).toFixed(2)}s"`, r = `<rect x="${i * k + .7}" y="4" width="${k - 1.4}" height="${h - 7}" rx="3"`; return `<g class="d-press" data-a="key" data-n="${white(i, base)}" ${st}>${r} fill="#fffdf7"/>${r} fill="#e7a24f" class="d-lit" ${st}/></g>`; })
        + many(n, (i) => [2, 6].includes(i % 7) ? "" : black((i + .7) * k, 4, k * .6, h * .56, white(i, base) + 1)); },
    "gradina-vara": (w, h) => many(w / (h * .62), (i) => plant((i + .5) * h * .62 + rnd(i) * 14 - 7, h + 2, h / 620 * (.75 + rnd(i, 2) * .5), ["var(--primary)", "var(--primary)", "var(--tertiary)", "var(--primary)", "var(--secondary)"][i * 2 % 5], 3 + i % 3, i % 9 * .12)),
    "toamna-fest": (w, h) => many(w / (h * .34), (i) => loose(i * h * .34, h + 4, h / 330 * (.7 + rnd(i) * .6), rnd(i, 2) * 170 - 85, AUTUMN[Math.floor(rnd(i, 3) * 5)]))
      + many(w / (h * 2), (i) => `<g transform="translate(${(i + rnd(i, 4)) * h * 2} -12)"><g class="d-fall" style="--t:${6 + rnd(i, 5) * 4}s;--d:${-rnd(i, 6) * 9}s;--dx:-30px;--dy:${h}px"><g class="d-turn" data-a="pop">${leaf(0, 0, h / 460, 0, AUTUMN[i % 5], "#fdf3e0aa")}</g></g></g>`),
    "iarna-colinde": (w, h) => { let s = "", x = 0, i = 0; while (x < w) { const b = h * (.5 + rnd(i) * .5), t = h * (.42 + rnd(i, 2) * .26), y = h - t, k = i % 5;
        s += `<g data-a="house" data-n="${67 + [0, 2, 4, 7, 9][i % 5]}">`;
        s += k === 2 ? `<path d="M${x} ${h}V${y}C${x} ${y - h * .22} ${x + b} ${y - h * .22} ${x + b} ${y}V${h}ZM${x + b / 2 - 1.5} ${y - h * .3}h3v${h * .2}h-3z" fill="var(--primary)"/><path d="M${x} ${y}C${x} ${y - h * .22} ${x + b} ${y - h * .22} ${x + b} ${y}Q${x + b / 2} ${y - h * .1} ${x} ${y}Z" fill="#cfe0ee"/>`
          : `<path d="M${x} ${h}V${y}L${x + b / 2} ${y - h * .24}L${x + b} ${y}V${h}Z" fill="var(--primary)"/><path d="M${x - 2} ${y + 2}L${x + b / 2} ${y - h * .26}L${x + b + 2} ${y + 2}L${x + b / 2} ${y - h * .14}Z" fill="#cfe0ee"/>`;
        s += many(2, (j) => `<rect x="${x + b * (.22 + j * .36)}" y="${y + h * .1}" width="${b * .18}" height="${h * .14}" rx="1" fill="#ffd98a" class="d-glow" style="--d:${rnd(i, 3 + j) * 5}s"/>`) + "</g>"; x += b + (i % 3 ? 0 : h * .14); i++; }
      return s + many(w / 26, (j) => `<circle cx="${rnd(j, 7) * w}" cy="-4" r="${1.4 + rnd(j, 8) * 1.8}" fill="#8fb2cc" class="d-fall no-touch" style="--t:${4 + rnd(j, 9) * 4}s;--d:${-rnd(j, 10) * 8}s;--dx:8px;--dy:${h}px"/>`); },
    "cyber-modern": (w, h) => { const n = Math.round(w / (h * .3)), s = w / n; return many(n, (i) => `<g data-a="bar" data-x="${(i + .5) * s}"><rect x="${i * s + s * .2}" y="2" width="${s * .6}" height="${h}" rx="${s * .3}" fill="${["var(--primary)", "var(--secondary)", "var(--tertiary)", "#b9c5ff"][Math.floor(rnd(i) * 4)]}" class="d-eq" style="--t:${(1.6 + rnd(i, 2) * 1.4).toFixed(2)}s;--d:${(-rnd(i, 3) * 3).toFixed(2)}s;--a:${(.4 + Math.abs(Math.sin(i * .3)) * .6).toFixed(2)};--b:${(.15 + rnd(i, 4) * .5).toFixed(2)}"/></g>`); }
  };

  const small = { "opera-lirica": (i) => `<path d="M0 0C10 -12 26 -6 22 8C18 20 4 18 0 0Z" fill="${i % 2 ? RED : GOLD}"/>`, "recital-cameral": (i) => note(i % 2, "var(--on-surface)"), "gradina-vara": (i) => leaf(12, 30, .17, 0, i % 2 ? "var(--primary)" : "var(--tertiary)"),
    "toamna-fest": (i) => leaf(12, 30, .19, 0, AUTUMN[i], "#fdf3e0aa"), "iarna-colinde": () => `<path d="M12 0V24M0 12H24M4 4L20 20M20 4L4 20" stroke="var(--primary)" stroke-width="2.4" stroke-linecap="round"/>`, "cyber-modern": (i) => `<rect width="${8 + i * 3}" height="${8 + i * 3}" rx="${i % 2 ? 20 : 2}" fill="${["var(--primary)", "var(--secondary)", "var(--tertiary)"][i % 3]}"/>` };
  const MARGIN = (id) => (side) => many(5, (i) => `<div class="d-fall" data-a="pop" style="position:absolute;top:-40px;left:${12 + rnd(i, side) * 60}%;width:26px;height:36px;--t:${17 + i * 2}s;--d:${-i * 4.3 - side * 2}s;--dy:108vh"><div class="d-turn"><svg viewBox="0 0 26 36">${small[id](i)}</svg></div></div>`);

  /* ---------- Sound: short recordings from assets/sounds (sources in CREDITS.txt)---------- */
  const SOUNDS = new URL("../assets/sounds/", document.currentScript.src);
  // All files are equally loud. No compressor here: the browser's one makes quiet sounds loud again.
  const VOLUME = 0.17;
  const files = {}, ringing = [];
  let ac, out;

  // The browser allows sound only after a click or a tap, so the context is made on the first one.
  function audio() {
    if (off) return null;
    if (!ac) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return null;
      ac = new Ctx();
      out = ac.createGain();
      out.gain.value = VOLUME;
      out.connect(ac.destination);
    }
    if (ac.state === "suspended") ac.resume();
    return ac;
  }

  const load = (file) => files[file] || (files[file] = fetch(new URL(`${file}.mp3`, SOUNDS))
    .then((res) => { if (!res.ok) throw new Error(res.status); return res.arrayBuffer(); })
    .then((data) => new Promise((ok, no) => new OfflineAudioContext(1, 1, 44100).decodeAudioData(data, ok, no)))
    .catch(() => { delete files[file]; }));

  /** Plays a recording. One that arrives long after the click is dropped. */
  function sample(file, { g = 0.8, rate = 1, at = 0 } = {}) {
    if (!audio()) return;
    const asked = performance.now();
    load(file).then((buffer) => {
      if (!buffer || performance.now() - asked > 900) return;
      const src = ac.createBufferSource(), level = ac.createGain();
      src.buffer = buffer;
      src.playbackRate.value = rate;
      level.gain.value = g;
      src.connect(level).connect(out);
      src.start(ac.currentTime + at);
      // A slide over the keys must not pile up: only the last few keep ringing.
      ringing.push(level);
      if (ringing.length > 4) ringing.shift().gain.setTargetAtTime(0, ac.currentTime, 0.2);
    });
  }

  /** A note from the nearest recorded one; the file name ends in its MIDI number. */
  function nearest(name, recorded, n, g, at) {
    const near = recorded.reduce((a, b) => (Math.abs(b - n) < Math.abs(a - n) ? b : a));
    sample(`${name}-${near}`, { g, at, rate: 2 ** ((n - near) / 12) });
  }
  const oneOf = (name, count) => `${name}-${1 + Math.floor(Math.random() * count)}`;
  const loosely = () => 0.92 + Math.random() * 0.16;

  const SOUND = {
    piano: (n) => nearest("piano", [34, 46, 62, 68, 76, 86, 94], n, 0.8),
    harp: (n) => nearest("harp", [62, 69, 76], n, 0.6),
    bell: (n) => nearest("chime", [84, 92, 96], n, 0.7),
    voice: (n) => nearest("oo", [70, 72, 76, 78], n, 0.8),
    leaves: () => sample(oneOf("leaves", 3), { g: 0.5, rate: loosely() }),
    cloth: () => sample(oneOf("cloth", 3), { g: 0.45, rate: 0.85 * loosely() }),
    snow: () => sample(oneOf("snow", 2), { g: 0.5, rate: loosely() }),
    applause: () => sample("applause", { g: 0.6 }),
    rhodes: (n, at = 0) => nearest("rhodes", [50, 62, 71, 81], n, 0.6, at)
  };

  // What each theme needs, fetched when the pointer first reaches a drawing.
  const numbered = (name, list) => list.map((n) => `${name}-${n}`);
  const HARP = numbered("harp", [62, 69, 76]), LEAVES = numbered("leaves", [1, 2, 3]);
  const NEEDS = {
    "opera-lirica": [...numbered("cloth", [1, 2, 3]), ...numbered("oo", [70, 72, 76, 78]), "applause", ...LEAVES],
    "recital-cameral": numbered("piano", [34, 46, 62, 68, 76, 86, 94]),
    "gradina-vara": [...HARP, ...LEAVES],
    "toamna-fest": [...LEAVES, ...numbered("piano", [62, 68, 76])],
    "iarna-colinde": [...numbered("chime", [84, 92, 96]), "snow-1", "snow-2", ...HARP],
    "cyber-modern": numbered("rhodes", [50, 62, 71, 81])
  };

  /* ---------- Movement ---------- */
  const OFF_KEY = "artpulse_decor_off_v1";
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let off = false;
  try { off = localStorage.getItem(OFF_KEY) === "1"; } catch (_e) { /* private mode */ }
  const still = () => off || reduced.matches;
  const pick = (list) => list[Math.floor(Math.random() * list.length)];

  /** A push that dies out, on top of whatever the element is already doing. */
  function swing(el, deg) {
    if (!el || still() || Date.now() - (el._pushed || 0) < 260) return;
    el._pushed = Date.now();
    el.animate([0, 1, -0.62, 0.36, -0.18, 0.07, 0].map((k) => ({ transform: `rotate(${k * deg}deg)` })), { duration: 1500, easing: "ease-out", composite: "add" });
  }

  const bounce = (el, frames, duration = 420) => still() || el.animate(frames, { duration, easing: "ease-out" });

  /** Throws a leaf from the pile; it stays where it lands. */
  function toss(el, push) {
    if (still() || Date.now() - (el._pushed || 0) < 420) return;
    el._pushed = Date.now();
    const from = el._at || [0, 0], turn = el._turn || 0;
    el._at = [Math.max(-70, Math.min(70, from[0] + push + Math.random() * 12 - 6)), -Math.random() * 5];
    el._turn = turn + push * 2;
    const to = `${el._at[0]}px ${el._at[1]}px`, mid = `${(from[0] + el._at[0]) / 2}px ${-16 - Math.random() * 26}px`;
    el.animate([{ translate: `${from[0]}px ${from[1]}px`, rotate: `${turn}deg` }, { translate: mid, rotate: `${turn + push * 3}deg`, easing: "ease-in" }, { translate: to, rotate: `${el._turn}deg` }], { duration: 750, easing: "ease-out" });
    el.style.translate = to;
    el.style.rotate = `${el._turn}deg`;
  }

  /** Small pieces that fly out of a point on the screen. */
  function burst(x, y, piece, count = 7, { reach = 70, up = 40, drop = 60 } = {}) {
    if (still()) return;
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("class", "decor-burst");
    svg.setAttribute("aria-hidden", "true");
    svg.style.left = `${x}px`;
    svg.style.top = `${y}px`;
    svg.innerHTML = many(count, (i) => `<g>${piece(i)}</g>`);
    document.body.appendChild(svg);
    const runs = [...svg.children].map((g) => {
      const dx = (Math.random() * 2 - 1) * reach, dy = -up * (0.5 + Math.random()), turn = Math.random() * 360 - 180;
      return g.animate([{ transform: "translate(0, 0) scale(.4)", opacity: 1 }, { transform: `translate(${dx * 0.7}px, ${dy}px) rotate(${turn / 2}deg)`, opacity: 1, offset: 0.4, easing: "ease-in" }, { transform: `translate(${dx}px, ${dy + drop}px) rotate(${turn}deg)`, opacity: 0 }], { duration: 900 + Math.random() * 500, easing: "ease-out" }).finished;
    });
    Promise.allSettled(runs).then(() => svg.remove());
  }

  const PIECE = {
    note: (i) => note(i % 2, i % 2 ? "var(--secondary)" : "var(--primary)"),
    leaf: () => leaf(0, 0, 0.13, 0, pick(AUTUMN), "#fdf3e0aa"),
    petal: (fill) => (i) => leaf(0, 0, 0.09, i * 51, i % 3 ? fill : GOLD),
    snow: (i) => `<circle r="${2 + (i % 3) * 1.6}" fill="${i % 2 ? "#a9c6dd" : "#dcebf7"}"/>`,
    block: (i) => `<rect width="9" height="9" rx="${i % 2 ? 9 : 1}" fill="${pick(["var(--primary)", "var(--secondary)", "var(--tertiary)"])}"/>`
  };
  const THEME_PIECE = { "opera-lirica": (i) => small["opera-lirica"](i), "recital-cameral": PIECE.note, "gradina-vara": PIECE.petal("var(--primary)"), "toamna-fest": PIECE.leaf, "iarna-colinde": PIECE.snow, "cyber-modern": PIECE.block };

  /* ---------- What each drawing does. ACT gets (element, event, zone); a returned { move, up } makes it a drag. ---------- */
  const point = (svg, e) => new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.getScreenCTM().inverse());
  const pentatonic = (i) => 45 + 12 * Math.floor(i / 5) + [0, 3, 5, 7, 10][i % 5];
  let step = 0;

  function strike(key, e) {
    SOUND.piano(Number(key.dataset.n));
    if (still()) return;
    key.animate([{ transform: "scaleY(.94)" }, { transform: "scaleY(.94)", offset: 0.4 }, { transform: "none" }], 380);
    key.querySelector(".d-lit").animate([{ opacity: 1 }, { opacity: 0 }], { duration: 800, easing: "ease-in" });
    burst(e.clientX, e.clientY - 14, PIECE.note, 1, { reach: 26, up: 70, drop: -30 });
  }

  function strum(bar, e) {
    const i = Math.floor(e.clientX / innerWidth * 20), now = Date.now();
    // Neighbours can share a note: sliding over them plays it once.
    if (i !== strum.last || now - strum.at > 250) SOUND.rhodes(pentatonic(i));
    strum.last = i;
    strum.at = now;
    bounce(bar, [{ scale: "1 3" }, { scale: "1 1" }], 500);
  }

  /** Sliding over neighbours plays each of them once. */
  const slide = (name, play) => (el, e) => {
    let last = el;
    play(el, e);
    return { move(ev) {
      const at = document.elementFromPoint(ev.clientX, ev.clientY), next = at && at.closest(`[data-a="${name}"]`);
      if (next && next !== last) { last = next; play(next, ev); }
    } };
  };

  function spin(zone) {
    const stopped = zone.classList.toggle("is-stopped");
    (stopped ? [60, 53] : [53, 60, 64, 69]).forEach((n, i) => SOUND.rhodes(n, i * 0.13));
  }

  const ACT = {
    key: slide("key", strike),
    bar: slide("bar", strum),
    curtain(el, e, zone) {
      const svg = el.ownerSVGElement, sides = [...svg.querySelectorAll('[data-a="curtain"]')], right = el === sides[1], from = point(svg, e).x;
      const get = (side) => parseFloat(side.style.getPropertyValue("--k") || 0.2), start = get(el);
      let moved = false;
      SOUND.cloth();
      sides.forEach((side) => side.classList.add("is-free"));
      return {
        move(ev) {
          const dx = point(svg, ev).x - from;
          moved = moved || Math.abs(dx) > 5;
          if (!moved) return;
          el.style.transition = "none";
          el.style.setProperty("--k", Math.max(0.14, Math.min(1, start + (right ? -dx : dx) / 168)));
        },
        up() {
          el.style.transition = "";
          if (!moved) { const k = sides.every((side) => get(side) > 0.9) ? 0.2 : 1; sides.forEach((side) => side.style.setProperty("--k", k)); }
          else if (get(el) > 0.88) el.style.setProperty("--k", 1);
          if (sides.every((side) => get(side) > 0.9)) zone._hidden = true;
          else if (zone._hidden) { zone._hidden = false; SOUND.applause(); }
        }
      };
    },
    diva(el, e) {
      SOUND.voice([72, 76, 79, 77, 74, 71][step++ % 6]);
      bounce(el, [{ transform: "none" }, { transform: "translateY(-9px)" }, { transform: "none" }], 700);
      burst(e.clientX, e.clientY - 20, PIECE.note, 5, { up: 70, drop: -10 });
    },
    scallop(el, e, zone) {
      const all = [...zone.querySelectorAll('[data-a="scallop"]')], i = all.indexOf(el), from = e.clientY;
      const pull = (k) => [[0, 1], [-1, 0.5], [1, 0.5], [-2, 0.2], [2, 0.2]].forEach(([d, part]) => { if (all[i + d]) all[i + d].style.scale = k ? `1 ${1 + k * part}` : ""; });
      SOUND.cloth();
      pull(0.45);
      return { move: (ev) => pull(Math.max(-0.3, Math.min(1.6, 0.45 + (ev.clientY - from) / 45))), up: () => { pull(0); SOUND.cloth(); } };
    },
    bulb(el) { el.classList.toggle("is-off"); SOUND.harp(Number(el.dataset.n)); },
    plant(el, e) {
      swing(el.querySelector(".d-sway"), 16);
      SOUND.harp(60 + [0, 2, 4, 7, 9, 12][Math.round(Number(el.dataset.x)) % 6]);
      burst(e.clientX, e.clientY, PIECE.petal(el.dataset.c), 8);
    },
    leaf(el, e, zone) { blow(zone, e, 60, 30); SOUND.leaves(); burst(e.clientX, e.clientY, PIECE.leaf, 5, { up: 60 }); },
    stand(el, e, zone) {
      SOUND.piano([64, 67, 71, 72, 71, 67][step++ % 6]);
      swing(el, 9);
      blow(zone, e, 400, 30);
      burst(e.clientX, e.clientY, PIECE.note, 4, { up: 70, drop: -10 });
    },
    pop(el, e) {
      (themeId === "recital-cameral" ? () => SOUND.piano(pick([72, 76, 79, 84])) : themeId === "iarna-colinde" ? () => SOUND.bell(pick([84, 88, 91])) : themeId === "cyber-modern" ? () => SOUND.rhodes(pick([69, 72, 76])) : SOUND.leaves)();
      burst(e.clientX, e.clientY, THEME_PIECE[themeId], 7);
      // Gone until its next fall.
      const fall = el.closest(".d-fall");
      el.style.visibility = "hidden";
      fall.addEventListener("animationiteration", () => { el.style.visibility = ""; }, { once: true });
    },
    bell(el) { el._pushed = 0; swing(el, 15); SOUND.bell(Number(el.dataset.n) + 12); },
    snow(_el, e) { SOUND.snow(); burst(e.clientX, e.clientY, PIECE.snow, 14, { up: 60 }); },
    house(el, e) {
      const dark = el.classList.contains("is-on") || !el.classList.contains("is-off");
      el.classList.toggle("is-off", dark);
      el.classList.toggle("is-on", !dark);
      SOUND.harp(Number(el.dataset.n));
      burst(e.clientX, e.clientY, PIECE.snow, 7, { reach: 34, up: 30 });
    },
    arm: (_el, _e, zone) => { spin(zone); },
    vinyl(el, e, zone) {
      const svg = el.ownerSVGElement, angle = (ev) => { const p = point(svg, ev); return Math.atan2(p.y - 262, p.x - 200) * 180 / Math.PI; };
      let last = angle(e), total = 0, notch = 0;
      const disc = el.firstElementChild;
      disc.style.animationPlayState = "paused";
      return {
        move(ev) {
          const now = angle(ev), turn = ((now - last + 540) % 360) - 180;
          last = now;
          total += Math.abs(turn);
          el._turn = (el._turn || 0) + turn;
          el.style.rotate = `${el._turn}deg`;
          // Like a music box: a note every 24 degrees, up or down with the hand.
          const at = Math.floor(el._turn / 24);
          if (at !== notch && total > 4) SOUND.rhodes(pentatonic(5 + ((at % 12) + 12) % 12));
          notch = at;
        },
        up() { disc.style.animationPlayState = ""; if (total < 4) spin(zone); }
      };
    }
  };

  /** Pushes the loose leaves around the pointer. */
  function blow(zone, e, radius, force) {
    const svg = zone.querySelector("svg"), p = point(svg, e);
    zone.querySelectorAll('[data-a="leaf"]').forEach((el) => {
      const dx = Number(el.dataset.x) + (el._at || [0])[0] - p.x;
      if (Math.abs(dx) < radius) toss(el, (dx < 0 ? -1 : 1) * force * (0.5 + Math.random() * 0.5));
    });
  }

  /** The pointer passes by without a click: things lean, rise or fly away. */
  function hover(zone, e) {
    if (still()) return;
    const svg = zone.querySelector("svg"), speed = Math.max(-14, Math.min(14, e.movementX || 0));
    const el = e.target.closest("[data-a]");
    if (el && el.dataset.a === "bell") swing(el, speed);
    if (el && el.dataset.a === "scallop" && Math.abs(speed) > 1 && !(Date.now() - (el._pushed || 0) < 700)) {
      el._pushed = Date.now();
      el.animate([{ scale: "1 1" }, { scale: "1 1.22" }, { scale: "1 .93" }, { scale: "1 1" }], { duration: 800, easing: "ease-out" });
    }
    const p = point(svg, e), low = svg.viewBox.baseVal.height - 110;
    if (p.y < low) return;
    zone.querySelectorAll("[data-x]").forEach((item) => {
      const d = Math.abs(Number(item.dataset.x) - p.x), kind = item.dataset.a;
      if (kind === "bar") item.style.scale = d < 80 ? `1 ${(1 + 1.3 * (1 - d / 80)).toFixed(2)}` : "";
      else if (kind === "plant" && d < 34 && Math.abs(speed) > 1) swing(item.querySelector(".d-sway"), speed * 1.6);
    });
    if (Math.abs(speed) > 3) blow(zone, e, 22, Math.abs(speed) * 2);
  }

  /** A finger is wider than a leaf or a bulb: when it misses, it gets the closest drawing within 24 px. */
  function near(zone, e) {
    let best = null, least = 24;
    zone.querySelectorAll("[data-a]").forEach((el) => {
      const r = el.getBoundingClientRect(), d = Math.hypot(Math.max(r.left - e.clientX, 0, e.clientX - r.right), Math.max(r.top - e.clientY, 0, e.clientY - r.bottom));
      if (d < least) { least = d; best = el; }
    });
    return best;
  }

  function play(zone) {
    let drag = null, waiting = null;
    const press = (el, e) => { drag = ACT[el.dataset.a](el, e, zone) || null; zone.classList.toggle("is-held", Boolean(drag)); };
    const end = () => { if (drag && drag.up) drag.up(); drag = waiting = null; zone.classList.remove("is-held"); };
    ["pointerenter", "pointerdown"].forEach((name) => zone.addEventListener(name, () => NEEDS[themeId].forEach(load)));
    zone.addEventListener("pointerdown", (e) => {
      const el = e.target.closest("[data-a]") || (e.pointerType === "touch" && near(zone, e));
      if (!el || e.button || !e.isPrimary) return;
      zone.setPointerCapture(e.pointerId);
      // A finger may only want to scroll: wait until it lifts or moves sideways.
      if (e.pointerType === "mouse") press(el, e); else waiting = [el, e];
    });
    zone.addEventListener("pointermove", (e) => {
      if (waiting && Math.hypot(e.clientX - waiting[1].clientX, e.clientY - waiting[1].clientY) > 4) { press(...waiting); waiting = null; }
      if (drag) { if (drag.move) drag.move(e); } else if (!waiting) hover(zone, e);
    });
    zone.addEventListener("pointerup", () => { if (waiting) press(...waiting); end(); if (ac) ac.resume(); });
    zone.addEventListener("pointercancel", end);
    zone.addEventListener("pointerleave", () => zone.querySelectorAll('[data-a="bar"]').forEach((bar) => { bar.style.scale = ""; }));
  }

  /* ---------- Placing ---------- */
  const live = new IntersectionObserver((list) => list.forEach((e) => e.target.classList.toggle("is-live", e.isIntersecting)));
  const hero = document.querySelector(".hero");
  let themeId = window.ArtpulseShell.state.activeThemeId;

  function add(parent, cls, html, style) {
    const el = document.createElement("div");
    el.className = `decor ${cls}`;
    el.setAttribute("aria-hidden", "true");
    Object.assign(el.style, style);
    el.innerHTML = html;
    parent.appendChild(el);
    live.observe(el);
    play(el);
  }

  // The headline block grows with its text, so the free corner above it is measured.
  function heroCorner() {
    const block = hero.querySelector(".hero-block").getBoundingClientRect();
    return { width: `${hero.querySelector(".hero-photo").getBoundingClientRect().left - block.left - 16}px`, height: `${block.top - hero.getBoundingClientRect().top}px` };
  }

  function draw() {
    document.querySelectorAll(".decor").forEach((el) => { live.unobserve(el); el.remove(); });
    if (!CORNER[themeId]) return;
    const phone = innerWidth <= 760, tablet = innerWidth <= 1024;

    if (hero) {
      const svg = `<svg viewBox="0 0 400 280" preserveAspectRatio="xMidYMax meet">${CORNER[themeId]()}</svg>`;
      const next = document.querySelector(".next-up:not([hidden])");
      if (!phone) add(hero, "decor-corner", svg, heroCorner());
      else if (next) {
        const date = next.querySelector(".next-date"), text = document.createRange();
        const right = Math.max(...[...date.children].map((el) => { text.selectNodeContents(el); return text.getBoundingClientRect().right; }));
        const box = date.getBoundingClientRect(), width = Math.min(190, box.right - right - 18);
        if (width > 90) add(next, "decor-corner", svg, { width: `${width}px`, height: `${box.height}px`, top: `${box.top - next.getBoundingClientRect().top}px` });
      }
    }

    const base = document.querySelector(".support-band") || document.querySelector(".site-footer");
    if (base) {
      const w = base.clientWidth, h = phone ? 36 : tablet ? 48 : 60;
      base.classList.add("has-frieze");
      add(base, `decor-frieze${themeId === "opera-lirica" ? " is-hanging" : ""}`, `<svg viewBox="0 0 ${w} ${h}">${FRIEZE[themeId](w, h)}</svg>`, { height: `${h}px` });
    }
    ["l", "r"].forEach((side, i) => add(document.body, `decor-margin ${side}`, MARGIN(themeId)(i)));
  }

  /** The footer button; the system setting for less movement needs no button. */
  function stopButton() {
    const box = document.getElementById("atmosphere-switcher");
    if (!box) return;
    const button = document.createElement("button");
    button.type = "button";
    button.className = "mood-pill";
    const show = () => {
      document.documentElement.classList.toggle("decor-still", still());
      button.hidden = reduced.matches;
      button.textContent = t(off ? "Pornește animațiile și sunetele" : "Oprește animațiile și sunetele");
    };
    button.addEventListener("click", () => {
      off = !off;
      try { localStorage.setItem(OFF_KEY, off ? "1" : "0"); } catch (_e) { /* private mode */ }
      show();
    });
    reduced.addEventListener("change", show);
    show();
    const credits = document.createElement("a");
    credits.href = new URL("CREDITS.txt", SOUNDS);
    credits.className = "decor-credits";
    credits.textContent = t("Sursa sunetelor");
    box.append(button, credits);
  }

  let width = innerWidth, timer;
  window.addEventListener("resize", () => { if (innerWidth === width) return; width = innerWidth; clearTimeout(timer); timer = setTimeout(draw, 200); });
  window.addEventListener("artpulse:themechange", (e) => { if (e.detail.theme.id === themeId) return; themeId = e.detail.theme.id; requestAnimationFrame(draw); });
  if (hero) new ResizeObserver(() => { const el = hero.querySelector(".decor-corner"); if (el) Object.assign(el.style, heroCorner()); }).observe(hero.querySelector(".hero-block"));
  stopButton();
  document.fonts.ready.then(draw);
})();
