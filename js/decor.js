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
  const RED = "#a51d33", GOLD = "#d9a94e";
  const LEAF = "M0 0C46 -40 46 -120 0 -170C-46 -120 -46 -40 0 0Z";
  const MAPLE = "M0 6L-5 -34L-52 -24L-44 -46L-88 -84L-68 -90L-76 -122L-44 -112L-36 -126L-22 -100L-26 -150L-12 -140L0 -176L12 -140L26 -150L22 -100L36 -126L44 -112L76 -122L68 -90L88 -84L44 -46L52 -24L5 -34Z";
  const AUTUMN = ["#d9822b", "#b5482a", "#e8b04a", "#7d8a3c", "#8f4422"];

  /**
   * Stained glass, like the association's emblem: rings around (x, y), cut into panes with the paper showing between them.
   * rings: [outer radius, number of panes, [colours]], from the centre outwards. Each pane plays a note of the theme.
   */
  function glass(x, y, rings, turn = 0.3) {
    return `<g stroke="var(--surface)" stroke-width="4.5" stroke-linejoin="round">${ArtpulseArt.panes(x, y, rings, turn).map(({ ring: k, i, d }) => {
      const colours = rings[k][2];
      return `<path data-a="pane" data-n="${(k * 2 + i) % 5}"${rnd(i, k) > 0.7 ? ` class="d-shine" style="--d:${-rnd(i, k + 5) * 9}s"` : ""} fill="${colours[i % colours.length]}" d="${d}"/>`;
    }).join("")}</g>`;
  }

  const leaf = (x, y, s, rot, fill, vein, shape = LEAF) => `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${s})"><path d="${shape}" fill="${fill}"/>${vein ? `<path d="M0 12V-140M0 -50L-22 -74M0 -50L22 -74M0 -88L-16 -108M0 -88L16 -108" stroke="${vein}" stroke-width="6" fill="none"/>` : ""}</g>`;
  const plant = (x, y, s, fill, n, d) => `<g data-a="plant" data-x="${x}" data-c="${fill}" transform="translate(${x} ${y}) scale(${s})"><path d="M-70 0V${-90 - n * 82}H70V0Z" fill="transparent"/><g class="d-grow" style="--d:${d}s"><g class="d-sway" style="--t:${4 + n % 3}s;--d:${-d * 3}s"><path d="M0 0V${-60 - n * 82}" stroke="${fill}" stroke-width="9"/>`
    + many(n, (i) => leaf(0, -60 - i * 82, 1 - i * .07, i % 2 ? 52 : -52, fill)) + leaf(0, -40 - n * 82, .7, 0, fill) + `</g></g></g>`;
  const loose = (x, y, s, rot, fill) => `<g transform="translate(${x} ${y})"><g data-a="leaf" data-x="${x}">${leaf(0, 0, s, rot, fill, "#fdf3e0aa", Math.round(x) % 3 ? MAPLE : LEAF)}</g></g>`;
  const note = (flag, fill) => `<ellipse cx="8" cy="34" rx="8" ry="6" transform="rotate(-20 8 34)" fill="${fill}"/><path d="M15 32V2${flag ? "C17 10 24 11 21 20" : ""}" stroke="${fill}" stroke-width="2.4" fill="none"/>`;
  const sheet = `<path d="M0 3Q32 -5 64 3V84Q32 76 0 84Z" fill="#fffaf0" stroke="#d3c6b8" stroke-width="1"/><g stroke="#52463c" stroke-width=".8">${many(15, (i) => `<path d="M7 ${13 + Math.floor(i / 5) * 21 + i % 5 * 3}H57"/>`)}</g><g fill="#3b2f27">${many(12, (i) => `<ellipse cx="${12 + i % 4 * 13}" cy="${15 + Math.floor(i / 4) * 21 + i * 5 % 4 * 3}" rx="2.6" ry="2"/>`)}</g>`;

  // Piano: midi number of the i-th white key, counted from a C.
  const white = (i, base) => base + 12 * Math.floor(i / 7) + [0, 2, 4, 5, 7, 9, 11][i % 7];
  const black = (x, y, w, h, n) => `<g data-a="key" data-n="${n}" class="d-press" style="animation:none"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="3" fill="var(--on-surface)"/><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="3" fill="#e7a24f" class="d-lit" style="animation:none"/></g>`;

  // Corner: a window of 400 x 280, cropped at the top when the headline is tall, so what matters stays below y = 90.
  // The headline block covers what is under 280.
  const CORNER = {
    "opera-lirica": () => {
      const folds = (x) => many(7, (i) => `<path d="M${x + i * 28.6} 0h29.4V326h-29.4z" fill="url(#d-fold)"/>`) + `<path d="M${x} 254h200v3h-200zM${x} 261h200v10h-200z" fill="${GOLD}"/>`;
      const curtain = (side, x) => `<g class="d-open-${side}" data-a="curtain">${folds(x)}</g>`;
      return `<defs><linearGradient id="d-fold"><stop stop-color="#5c0f1f"/><stop offset=".3" stop-color="${RED}"/><stop offset=".52" stop-color="#cf4256"/><stop offset=".75" stop-color="${RED}"/><stop offset="1" stop-color="#6d1325"/></linearGradient></defs>`
        + glass(200, 262, [[78, 5, ["#fbe6b8", "#f8dc9f"]], [122, 9, ["#eebf6c", "#f3cd86", "#e9b25a"]], [172, 11, ["#d98a62", "#cf7358", "#e29b72"]], [230, 13, ["#b23a4c", "#c4505c", "#9e2b42"]], [310, 15, ["#7a2446", "#8c2f50", "#652043"]], [460, 17, ["#4a1d42", "#3c1838"]]])
        + `<path d="M0 262H400V326H0Z" fill="#5a2a2c" stroke="var(--surface)" stroke-width="4.5"/>`
        + `<g data-a="diva"><path d="M120 80H280V280H120Z" fill="transparent"/><g class="d-sway" style="--t:3.4s"><path d="M186 150Q160 142 150 104M214 150Q244 158 256 126" stroke="#f0c9ae" stroke-width="8" stroke-linecap="round" fill="none"/><path d="M194 122h12v24h-12z" fill="#dfb196"/><ellipse cx="200" cy="114" rx="13" ry="15" fill="#f0c9ae"/><path d="M185 118C178 88 222 86 215 118C210 104 194 100 185 118Z" fill="#2d1420"/><circle cx="207" cy="91" r="9" fill="#2d1420"/>`
        + `<path d="M183 146Q200 158 217 146C214 162 212 172 213 184H187C188 172 186 162 183 146Z" fill="#4e3d7a"/><path d="M187 184C184 214 164 246 134 274Q166 284 188 281L198 184Z" fill="#3a2c60"/><path d="M198 184L188 281Q204 284 222 281L208 184Z" fill="#6a56a0"/><path d="M208 184L222 281Q246 283 268 273C236 246 216 214 213 184Z" fill="#4e3d7a"/><path d="M185 180H215L216 189H184Z" fill="${GOLD}"/></g></g>`
        + curtain("l", 0) + curtain("r", 200);
    },
    "recital-cameral": () => {
      const n = 10, w = 40, order = [0, 4, 7, 2, 9, 5, 6, 3, 8, 1];
      return glass(200, 172, [[34, 1, ["#8c2f39"]], [70, 9, ["#f5ead0", "#ecdcb8"]], [108, 11, ["#d8b877", "#e4c98f", "#c9a45f"]], [150, 13, ["#a8434a", "#8c2f39", "#b9595c"]], [200, 15, ["#f0e2c4", "#e2cfa6", "#d3bb8a"]], [262, 17, ["#6b2b3a", "#7d3341", "#5b2433"]], [420, 19, ["#2a2630", "#3b3543"]]], 0.12)
        + many(4, (i) => `<g transform="translate(${52 + i * 88} 140)"><g class="d-rise" style="--t:8s;--d:${0.6 + i * 1.4}s">${note(i % 2, "#fffdf7")}</g></g>`)
        + `<path d="M0 160H400V326H0Z" fill="#1c1a1f"/><path d="M0 171H400V176H0Z" fill="#a8343f"/>`
        + many(n, (i) => { const st = `style="--t:7s;--d:${0.5 + order.indexOf(i) * 0.6}s"`, k = `<path d="M${i * w + 1} 177h${w - 2}V326h${2 - w}z"`; return `<g class="d-press" data-a="key" data-n="${white(i, 60)}" ${st}>${k} fill="${i % 2 ? "#fffdf7" : "#fbf5e6"}"/>${k} fill="#e7a24f" class="d-lit" ${st}/></g>`; })
        + many(n - 1, (i) => [2, 6].includes(i % 7) ? "" : black((i + 0.7) * w, 177, w * 0.6, 58, white(i, 60) + 1));
    },
    "gradina-vara": () => {
      const wire = (y0, sag, n, o) => { const y = (t) => y0 + 4 * sag * t * (1 - t); return `<path d="M-10 ${y0}Q200 ${y0 + sag * 2} 410 ${y0}" fill="none" stroke="#2b3a30" stroke-width="2.4"/>`
        + many(n, (i) => { const t = (i + .5) / n, x = -10 + t * 420; return `<g data-a="bulb" data-n="${74 + [0, 2, 4, 7, 9][i % 5]}" transform="translate(${x} ${y(t)})"><circle cy="17" r="20" fill="transparent"/><path d="M0 0v8" stroke="#2b3a30" stroke-width="6"/><circle cy="18" r="30" fill="url(#d-halo)" class="d-glow" style="--d:${o + i * .3}s"/><circle cy="18" r="9.5" fill="#ffe08a" class="bulb"/></g>`; }); };
      return `<defs><radialGradient id="d-halo"><stop stop-color="#fff0b8" stop-opacity=".9"/><stop offset="1" stop-color="#ffe08a" stop-opacity="0"/></radialGradient></defs>`
        + glass(272, 256, [[52, 1, ["#fff0c2"]], [92, 9, ["#fbd27c", "#f8c566"]], [138, 11, ["#f4a76a", "#f6b67f", "#ef9a63"]], [190, 13, ["#e98a7c", "#ee9c8b", "#e07c74"]], [252, 15, ["#b98bb8", "#c59cc2", "#a97cad"]], [330, 17, ["#7f86bf", "#8f97ca", "#7078b2"]], [500, 19, ["#56689f", "#64769f", "#4a5b90"]]])
        + `<g stroke="var(--surface)" stroke-width="4.5"><path d="M-6 244Q90 196 214 246T410 232V330H-6Z" fill="#5f9a68"/><path d="M-6 268Q120 236 236 266T410 256V330H-6Z" fill="#376847"/></g>`
        + wire(88, 26, 7, 0)
        + plant(48, 290, .3, "#23492f", 5, .2) + plant(104, 290, .2, "#64568A", 5, .5) + plant(346, 290, .33, "#23492f", 4, .35) + plant(300, 290, .18, "#b4532f", 5, .7) + plant(152, 290, .15, "#b4532f", 4, .9);
    },
    "toamna-fest": () => glass(96, 270, [[60, 7, ["#ffe6a8", "#fbd98c"]], [108, 9, ["#f2b854", "#eda93f", "#f6c875"]], [160, 11, ["#dd8a36", "#e59a4a", "#cf7628"]], [218, 13, ["#bb5230", "#c9643c", "#a84526"]], [284, 15, ["#8f9446", "#7d8a3c", "#a3a65a"]], [360, 17, ["#8f4422", "#a2532c"]], [520, 19, ["#5c3350", "#6e4a75"]]])
      + `<path d="M-6 262Q110 238 220 262T410 254V330H-6Z" fill="#6b3218" stroke="var(--surface)" stroke-width="4.5"/>`
      + `<g stroke="#221a16" stroke-width="7" stroke-linecap="round"><path d="M230 190V262M230 238L186 286M230 238L274 286"/></g>`
      + `<g class="d-sway" data-a="stand" style="--t:4s"><path d="M124 190H336L326 204H134Z" fill="#221a16"/><g transform="translate(132 84) scale(1.53 1.26)">${sheet}</g><g transform="translate(231 84) scale(1.53 1.26)">${sheet}</g></g>`
      + many(15, (i) => loose(10 + i * 27, 292, .2 + rnd(i) * .09, rnd(i, 2) * 150 - 75, AUTUMN[i % 5]))
      + many(6, (i) => `<g transform="translate(${40 + i * 70} 60)"><g class="d-fall" style="--t:${9 + i * 3 % 5}s;--d:${-i * 1.9}s;--dx:-50px;--dy:210px"><g class="d-turn" data-a="pop">${leaf(0, 0, .19 + rnd(i, 3) * .08, 0, AUTUMN[i * 2 % 5], "#fdf3e0aa", i % 2 ? MAPLE : LEAF)}</g></g></g>`),
    "iarna-colinde": () => {
      const bell = (x, y, s, d, rib, n) => `<g transform="translate(${x} ${y}) scale(${s})"><g class="d-ring" data-a="bell" data-n="${n}" style="--d:${d}s"><path d="M50 ${(104 - y) / s}V112" stroke="${rib}" stroke-width="6"/><circle cx="50" cy="205" r="10" fill="#7a5418"/><path d="M50 108C76 108 78 134 80 158C82 180 88 188 96 197H4C12 188 18 180 20 158C22 134 24 108 50 108Z" fill="#e0ab4a"/><path d="M50 108C76 108 78 134 80 158C82 180 88 188 96 197H62C66 160 64 128 50 108Z" fill="#b97f2c"/><path d="M4 197H96V205Q50 214 4 205Z" fill="#8f5f1f"/><path d="M34 124C28 138 30 160 24 178" stroke="#fff3cf" stroke-width="6" stroke-linecap="round" fill="none"/><path d="M50 112C20 84 8 104 14 116S38 122 50 112C80 84 92 104 86 116S62 122 50 112L34 146M50 112L66 146" fill="${rib}" stroke="${rib}" stroke-width="7" stroke-linejoin="round"/></g></g>`;
      const fir = many(74, (i) => { const t = i / 73, x = -8 + t * 416, y = 92 + 52 * t * (1 - t), l = 17 + rnd(i) * 11; return `<path d="M${x} ${y}l${-l * .7} ${-l * .6}M${x} ${y}l${-l * .7} ${l * .8}" stroke="${["#6fa88a", "#3f7d5f", "#538f70"][i % 3]}"/>`; });
      return glass(318, 176, [[30, 1, ["#fff3cf"]], [62, 7, ["#8fb9c9", "#a4c8d5"]], [104, 9, ["#5c91a6", "#6b9fb2", "#4f8398"]], [156, 11, ["#3c6f85", "#467b91", "#336277"]], [218, 13, ["#2c566a", "#345f73", "#3e4a78"]], [290, 15, ["#214556", "#284e60", "#2f3a66"]], [480, 19, ["#173442", "#1c3c4c"]]])
        + `<g stroke="var(--surface)" stroke-width="4.5"><path data-a="snow" d="M-6 256Q70 214 168 250T410 236V330H-6Z" fill="#c3dbea"/><path data-a="snow" d="M-6 276Q130 244 250 270T410 262V330H-6Z" fill="#eef6fb"/></g>`
        + bell(34, 48, .82, .2, "#b8485f", 79) + bell(140, 46, 1.02, .6, "#e9f2f7", 72) + bell(280, 50, .74, 1, "#b8485f", 84)
        + `<g class="no-touch"><path d="M-8 92Q200 118 408 92" stroke="#5a3d28" stroke-width="5" fill="none"/><g stroke-width="4" stroke-linecap="round">${fir}</g>${many(6, (i) => `<ellipse cx="${30 + i * 68}" cy="${90 + 12 * Math.sin((i + .5) / 6 * Math.PI)}" rx="${17 + rnd(i) * 11}" ry="5.5" fill="#f4fafd"/>`)}</g>`
        + many(20, (i) => `<g transform="translate(${rnd(i) * 400} 0)"><circle r="${2 + rnd(i, 2) * 3}" fill="#fff" class="d-fall no-touch" style="--t:${8 + rnd(i, 3) * 6}s;--d:${-rnd(i, 4) * 12}s;--dx:${rnd(i, 5) * 40 - 20}px;--dy:276px"/></g>`);
    },
    "cyber-modern": () => glass(200, 262, [[158, 1, ["#161a26"]], [196, 15, ["#ffb7a8", "#f28b77", "#ffd0c5"]], [240, 17, ["#2f45b8", "#4159cf", "#5a70e0"]], [296, 19, ["#57b8ab", "#7fd0c4", "#3a9c90"]], [370, 21, ["#9fb0ff", "#b9c5ff", "#8598f2"]], [500, 23, ["#2f45b8", "#24379c"]]])
      + `<g data-a="vinyl"><g class="d-spin"><circle cx="200" cy="262" r="153" fill="#161a26"/>${many(6, (i) => `<circle cx="200" cy="262" r="${72 + i * 14}" fill="none" stroke="#fff" stroke-opacity=".17" stroke-width="1.5"/>`)}<path d="M200 262L139 124A151 151 0 0 1 181 112ZM200 262L261 400A151 151 0 0 1 219 412Z" fill="#fff" fill-opacity=".16"/><g stroke="#161a26" stroke-width="4">${many(6, (i) => `<path d="M200 262L${200 + 58 * Math.cos(i * Math.PI / 3)} ${262 + 58 * Math.sin(i * Math.PI / 3)}A58 58 0 0 1 ${200 + 58 * Math.cos((i + 1) * Math.PI / 3)} ${262 + 58 * Math.sin((i + 1) * Math.PI / 3)}Z" fill="${["#f28b77", "#ffd0c5", "#57b8ab"][i % 3]}"/>`)}</g><circle cx="200" cy="262" r="9" fill="var(--surface)"/></g></g>`
      + `<g data-a="arm" style="transform-origin:368px 112px"><path d="M368 112L350 204L292 226" fill="none" stroke="#f7f8fc" stroke-width="9" stroke-linejoin="round" stroke-linecap="round"/><circle cx="368" cy="112" r="18" fill="#f7f8fc"/><circle cx="368" cy="112" r="7" fill="#e2705c"/><path d="M298 211L270 224L279 242L307 229Z" fill="#e2705c"/></g>`
  };

  // Frieze: a strip in real pixels, w wide and h high, so small screens get fewer pieces, not smaller ones.
  const FRIEZE = {
    "opera-lirica": (w, h) => { const n = Math.round(w / (h * 1.9)), s = w / n; return many(n, (i) => `<g data-a="scallop" data-x="${(i + .5) * s}"><g class="d-ripple" style="--d:${i * .16}s"><path d="M${i * s} 0V${h * .5}Q${(i + .5) * s} ${h * 1.24} ${(i + 1) * s} ${h * .5}V0Z" fill="${GOLD}"/><path d="M${i * s} 0V${h * .44}Q${(i + .5) * s} ${h * 1.14} ${(i + 1) * s} ${h * .44}V0Z" fill="${i % 2 ? RED : "#8f182c"}"/><path d="M${i * s} 0Q${(i + .5) * s} ${h * .85} ${(i + 1) * s} 0Z" fill="#5c0d1c" opacity=".4"/></g></g>`); },
    "recital-cameral": (w, h) => { const n = Math.ceil(w / (h * .44)), k = w / n, loop = Math.max(8, n * .16 + 2), base = 60 - 12 * Math.floor(n / 14);
      return `<path d="M0 0H${w}V${h}H0Z" fill="var(--on-surface)"/><path d="M0 0H${w}V4H0Z" fill="var(--secondary)"/>` + many(n, (i) => { const st = `style="--t:${loop}s;--d:${(.3 + i * .16 + (i % 4 === 1 ? .32 : i % 4 === 3 ? -.32 : 0)).toFixed(2)}s"`, r = `<rect x="${i * k + .7}" y="4" width="${k - 1.4}" height="${h - 7}" rx="3"`; return `<g class="d-press" data-a="key" data-n="${white(i, base)}" ${st}>${r} fill="#fffdf7"/>${r} fill="#e7a24f" class="d-lit" ${st}/></g>`; })
        + many(n, (i) => [2, 6].includes(i % 7) ? "" : black((i + .7) * k, 4, k * .6, h * .56, white(i, base) + 1)); },
    "gradina-vara": (w, h) => `<path d="M0 ${h}${many(w / (h * 1.6) + 1, (i) => `q${h * .8} ${-h * (.5 + rnd(i, 7) * .5)} ${h * 1.6} 0`)}V${h}Z" fill="#a9d3b0"/>`
      + many(w / (h * .4), (i) => plant((i + .5) * h * .4 + rnd(i) * 14 - 7, h + 2, h / 600 * (.6 + rnd(i, 2) * .55), ["var(--primary)", "#5f9a68", "var(--tertiary)", "var(--primary)", "var(--secondary)"][i * 2 % 5], 3 + i % 3, i % 9 * .12)),
    "toamna-fest": (w, h) => many(w / (h * .34), (i) => loose(i * h * .34, h + 4, h / 330 * (.7 + rnd(i) * .6), rnd(i, 2) * 170 - 85, AUTUMN[Math.floor(rnd(i, 3) * 5)]))
      + many(w / (h * 2), (i) => `<g transform="translate(${(i + rnd(i, 4)) * h * 2} -12)"><g class="d-fall" style="--t:${6 + rnd(i, 5) * 4}s;--d:${-rnd(i, 6) * 9}s;--dx:-30px;--dy:${h}px"><g class="d-turn" data-a="pop">${leaf(0, 0, h / 400, 0, AUTUMN[i % 5], "#fdf3e0aa", i % 2 ? MAPLE : LEAF)}</g></g></g>`),
    "iarna-colinde": (w, h) => { let s = "", x = 0, i = 0; while (x < w) { const b = h * (.5 + rnd(i) * .5), t = h * (.42 + rnd(i, 2) * .26), y = h - t, k = i % 5, wall = ["#244c5a", "#3c6f85", "#8a3348", "#1b3c49", "#4d4678", "#5c91a6"][i * 5 % 6 ^ i % 2];
        s += `<g data-a="house" data-n="${67 + [0, 2, 4, 7, 9][i % 5]}">`;
        s += k === 2 ? `<path d="M${x} ${h}V${y}C${x} ${y - h * .22} ${x + b} ${y - h * .22} ${x + b} ${y}V${h}ZM${x + b / 2 - 1.5} ${y - h * .3}h3v${h * .2}h-3z" fill="${wall}"/><path d="M${x} ${y}C${x} ${y - h * .22} ${x + b} ${y - h * .22} ${x + b} ${y}Q${x + b / 2} ${y - h * .1} ${x} ${y}Z" fill="#cfe0ee"/>`
          : `<path d="M${x} ${h}V${y}L${x + b / 2} ${y - h * .24}L${x + b} ${y}V${h}Z" fill="${wall}"/><path d="M${x - 2} ${y + 2}L${x + b / 2} ${y - h * .26}L${x + b + 2} ${y + 2}L${x + b / 2} ${y - h * .14}Z" fill="#cfe0ee"/>`;
        s += many(2, (j) => `<rect x="${x + b * (.22 + j * .36)}" y="${y + h * .1}" width="${b * .18}" height="${h * .14}" rx="1" fill="#ffd98a" class="d-lamp" style="--d:${rnd(i, 3 + j) * 5}s"/>`) + "</g>"; x += b + 2; i++; }
      return s + many(w / 26, (j) => `<circle cx="${rnd(j, 7) * w}" cy="-4" r="${1.4 + rnd(j, 8) * 1.8}" fill="#8fb2cc" class="d-fall no-touch" style="--t:${4 + rnd(j, 9) * 4}s;--d:${-rnd(j, 10) * 8}s;--dx:8px;--dy:${h}px"/>`); },
    "cyber-modern": (w, h) => { const n = Math.round(w / (h * .3)), s = w / n; return many(n, (i) => `<g data-a="bar" data-x="${(i + .5) * s}"><rect x="${i * s + s * .2}" y="2" width="${s * .6}" height="${h}" rx="${s * .3}" fill="${["#2f45b8", "#8598f2", "#57b8ab", "#f28b77"][Math.floor(2 + 1.99 * Math.sin(i * .22))]}" class="d-eq" style="--t:${(1.6 + rnd(i, 2) * 1.4).toFixed(2)}s;--d:${(-rnd(i, 3) * 3).toFixed(2)}s;--a:${(.4 + Math.abs(Math.sin(i * .3)) * .6).toFixed(2)};--b:${(.15 + rnd(i, 4) * .5).toFixed(2)}"/></g>`); }
  };

  const small = { "opera-lirica": (i) => `<path d="M0 0C10 -12 26 -6 22 8C18 20 4 18 0 0Z" fill="${i % 2 ? RED : GOLD}"/>`, "recital-cameral": (i) => note(i % 2, "var(--on-surface)"), "gradina-vara": (i) => leaf(12, 30, .17, 0, i % 2 ? "var(--primary)" : "var(--tertiary)"),
    "toamna-fest": (i) => leaf(13, 32, .17, 0, AUTUMN[i], "#fdf3e0aa", i % 2 ? LEAF : MAPLE), "iarna-colinde": () => `<path d="M12 0V24M0 12H24M4 4L20 20M20 4L4 20" stroke="var(--primary)" stroke-width="2.4" stroke-linecap="round"/>`, "cyber-modern": (i) => `<path d="M0 30A30 30 0 0 1 26 1V14A17 17 0 0 0 13 30Z" fill="${["#2f45b8", "#f28b77", "#57b8ab"][i % 3]}"/>` };
  const MARGIN = (id) => (side) => many(3, (i) => `<div class="d-fall" data-a="pop" style="position:absolute;top:-40px;left:${12 + rnd(i, side) * 60}%;width:26px;height:36px;--t:${21 + i * 3}s;--d:${-i * 8 - side * 4}s;--dy:108vh"><div class="d-turn" style="--r:${id === "recital-cameral" ? .3 : 1}"><svg viewBox="0 0 26 36">${small[id](i)}</svg></div></div>`);

  /* ---------- Sound: short recordings from assets/sounds (sources in CREDITS.txt)---------- */
  const SOUNDS = new URL("../assets/sounds/", document.currentScript.src);
  // All files are equally loud. No compressor here: the browser's one makes quiet sounds loud again.
  // The small speaker of a phone needs more to be heard at all.
  const VOLUME = matchMedia("(pointer: coarse)").matches ? 0.4 : 0.17;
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
    wake();
    return ac;
  }
  /** Sound stops by itself too: an iPhone calls it "interrupted" after a call or a locked screen. */
  const wake = () => { if (ac && ac.state !== "running") ac.resume().catch(() => {}); };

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
    leaves: () => sample(oneOf("leaves", 3), { g: 0.35, rate: loosely() }),
    cloth: () => sample(oneOf("cloth", 3), { g: 0.25, rate: 0.85 * loosely() }),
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

  // The window itself is an instrument: every pane is a note of the theme.
  const PANE = { "opera-lirica": ["voice", 70], "recital-cameral": ["piano", 64], "gradina-vara": ["harp", 64], "toamna-fest": ["piano", 60], "iarna-colinde": ["bell", 84], "cyber-modern": ["rhodes", 57] };
  function shine(pane) {
    const [instrument, base] = PANE[themeId];
    SOUND[instrument](base + [0, 2, 4, 7, 9][pane.dataset.n]);
    bounce(pane, [{ opacity: 0.25 }, { opacity: 1 }], 900);
  }

  const ACT = {
    pane: slide("pane", shine),
    key: slide("key", strike),
    bar: slide("bar", strum),
    curtain(el, e, zone) {
      const svg = el.ownerSVGElement, sides = [...svg.querySelectorAll('[data-a="curtain"]')], right = el === sides[1], from = point(svg, e).x;
      const get = (side) => parseFloat(side.style.getPropertyValue("--k") || 0.24), start = get(el);
      let moved = false;
      SOUND.cloth();
      sides.forEach((side) => side.classList.add("is-free"));
      return {
        move(ev) {
          const dx = point(svg, ev).x - from;
          moved = moved || Math.abs(dx) > 5;
          if (!moved) return;
          el.style.transition = "none";
          el.style.setProperty("--k", Math.max(0.14, Math.min(1, start + (right ? -dx : dx) / 200)));
        },
        up() {
          el.style.transition = "";
          if (!moved) { const k = sides.every((side) => get(side) > 0.9) ? 0.24 : 1; sides.forEach((side) => side.style.setProperty("--k", k)); }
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
    zone.querySelectorAll('[data-a]:not([data-a="pane"])').forEach((el) => {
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
      const hit = e.target.closest("[data-a]");
      const el = (e.pointerType === "touch" && (!hit || hit.dataset.a === "pane") && near(zone, e)) || hit;
      if (!el || e.button || !e.isPrimary) return;
      zone.setPointerCapture(e.pointerId);
      // A finger may only want to scroll: wait until it lifts or moves sideways.
      if (e.pointerType === "mouse") press(el, e); else waiting = [el, e];
    });
    zone.addEventListener("pointermove", (e) => {
      // Sideways, and more than a thumb trembles while it scrolls. Before the first tap the browser keeps notes back and then plays them all at once: none here.
      if (waiting && Math.abs(e.clientX - waiting[1].clientX) > Math.max(10, Math.abs(e.clientY - waiting[1].clientY)) && navigator.userActivation?.hasBeenActive !== false) { press(...waiting); waiting = null; }
      if (drag) { if (drag.move) drag.move(e); } else if (!waiting) hover(zone, e);
    });
    zone.addEventListener("pointerup", () => { if (waiting) press(...waiting); end(); wake(); });
    zone.addEventListener("touchend", wake); // some versions of Safari allow sound only here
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
    // Panes cut off by the edge of the window must not shine: Chrome animates those on the main thread, all the time.
    const box = el.getBoundingClientRect();
    [...el.querySelectorAll(".d-shine")].filter((pane) => {
      const r = pane.getBoundingClientRect();
      return r.right < box.left || r.left > box.right || r.bottom < box.top || r.top > box.bottom;
    }).forEach((pane) => pane.classList.remove("d-shine"));
    play(el);
  }

  // The headline block grows with its text, so the free corner above it is measured.
  function heroCorner() {
    const block = hero.querySelector(".hero-block").getBoundingClientRect();
    return { width: `${hero.querySelector(".hero-photo").getBoundingClientRect().left - block.left - 16}px`, height: `${block.top - hero.getBoundingClientRect().top + 40}px` };
  }

  function draw() {
    document.querySelectorAll(".decor").forEach((el) => { live.unobserve(el); el.remove(); });
    if (!CORNER[themeId]) return;
    const phone = innerWidth <= 760, tablet = innerWidth <= 1024;

    if (hero) {
      const svg = `<svg viewBox="0 0 400 ${phone ? 284 : 326}" preserveAspectRatio="xMidYMax slice">${CORNER[themeId]()}</svg>`;
      const next = document.querySelector(".next-up:not([hidden])");
      if (!phone) add(hero, "decor-corner", svg, heroCorner());
      else if (next) {
        const date = next.querySelector(".next-date"), text = document.createRange();
        const right = Math.max(...[...date.children].map((el) => { text.selectNodeContents(el); return text.getBoundingClientRect().right; }));
        const box = date.getBoundingClientRect(), width = Math.min(190, box.right - right - 16);
        if (width > 90) add(date, "decor-corner", svg, { width: `${width}px`, height: `${box.height}px` });
      }
    }

    const band = document.querySelector(".support-band");
    // A band that opens the page has only the menu above it: the frieze would cover the links.
    const base = band && band.previousElementSibling ? band : document.querySelector(".site-footer");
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
      document.documentElement.classList.toggle("decor-still", still() || window.ArtpulseFlow.light);
      document.documentElement.classList.toggle("is-light", off || window.ArtpulseFlow.light);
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
