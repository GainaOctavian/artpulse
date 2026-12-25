/**
 * Generated poster art: one object cut from stained glass, picked by the theme's motif, and the Artpulse "pulse" line.
 * The same seed always gives the same picture, so every event keeps its own poster.
 */
(function (root) {
  "use strict";

  function random(seed) {
    let h = 2166136261;
    for (const c of String(seed)) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
    return () => {
      h = Math.imul(h ^ (h >>> 15), 2246822507) + 0x6d2b79f5 | 0;
      const t = Math.imul(h ^ (h >>> 13), 3266489909);
      return ((t ^ (t >>> 16)) >>> 0) / 4294967296;
    };
  }

  // One beat per motif: [x, y] points in a box 200 wide, y in units of amplitude.
  const BEATS = {
    botanical: { smooth: true, points: [[0, 0], [40, 0], [70, -0.55], [100, 0.5], [130, -1], [160, 0.35], [200, 0]] },
    winter: { smooth: false, points: [[0, 0], [60, 0], [74, -0.5], [86, 0.3], [100, -1], [114, 0.3], [126, -0.5], [140, 0], [200, 0]] },
    autumn: { smooth: true, points: [[0, 0], [35, 0], [60, -1], [90, 0], [112, -0.62], [136, 0], [152, -0.3], [170, 0], [200, 0]] },
    opera: { smooth: true, points: [[0, 0], [30, 0], [75, 0.7], [110, -1], [150, 0.5], [180, 0], [200, 0]] },
    recital: { smooth: true, points: [[0, 0], [40, 0], [58, -0.35], [74, 0], [92, -0.65], [108, 0], [126, -1], [144, 0], [200, 0]] },
    modern: { smooth: false, points: [[0, 0], [50, 0], [50, -0.6], [75, -0.6], [75, 0.6], [100, 0.6], [100, -1], [125, -1], [125, 0.3], [145, 0.3], [145, 0], [200, 0]] }
  };

  /** The pulse line across `width`, with one beat of size `beat` starting at `at`. */
  function pulsePath(motif, width, y, amp, at, beat) {
    const { smooth, points } = BEATS[motif] || BEATS.botanical;
    const p = points.map(([px, py]) => [at + (px / 200) * beat, y + py * amp]);
    let d = `M0 ${y} L${p[0][0].toFixed(1)} ${y}`;
    for (let i = 1; i < p.length; i++) {
      const [x0, y0] = p[i - 1];
      const [x1, y1] = p[i];
      const mid = ((x0 + x1) / 2).toFixed(1);
      d += smooth
        ? ` C${mid} ${y0.toFixed(1)} ${mid} ${y1.toFixed(1)} ${x1.toFixed(1)} ${y1.toFixed(1)}`
        : ` L${x1.toFixed(1)} ${y1.toFixed(1)}`;
    }
    return `${d} L${width} ${y}`;
  }

  /** Stained glass: rings around (x, y), each [outer radius, number of panes], cut into { d, ring, i } panes. */
  function panes(x, y, rings, turn) {
    const at = (radius, angle) => `${(x + radius * Math.cos(angle)).toFixed(1)} ${(y - radius * Math.sin(angle)).toFixed(1)}`;
    let inner = 0;
    return rings.flatMap(([outer, n], ring) => {
      const from = inner;
      const step = (Math.PI * 2) / n;
      inner = outer;
      // An arc that ends where it starts is not drawn: a single pane is the round centre.
      if (n === 1) return [{ ring, i: 0, d: `M${at(outer, 0)}A${outer} ${outer} 0 0 0 ${at(outer, Math.PI)}A${outer} ${outer} 0 0 0 ${at(outer, 0)}Z` }];
      return Array.from({ length: n }, (_, i) => {
        const a = turn + ring * 0.47 + i * step;
        const b = a + step;
        return { ring, i, d: `M${at(outer, a)}A${outer} ${outer} 0 0 0 ${at(outer, b)}L${at(from, b)}A${from} ${from} 0 0 1 ${at(from, a)}Z` };
      });
    });
  }

  const many = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join("");

  // One object per poster, in a box of 360 x 372. `d` is the outline cut into panes around `light`;
  // `over(ink, paper)` draws the details on top.
  const OBJECTS = {
    harp: {
      at: "translate(34 14) scale(0.78)", light: [60, 400], rule: "evenodd",
      d: "M44 62C44 22 92 18 104 52C118 92 158 110 198 96C232 84 250 50 288 62C310 70 312 100 296 118L112 428H40V392H52V96C44 88 44 76 44 62ZM80 104V372L262 112C240 116 226 130 202 134C152 140 104 128 80 104Z",
      over: (ink) => many(10, (i) => {
        const x = 94 + i * 15.5;
        return `<path d="M${x} ${118 + [2, 9, 14, 17, 18, 17, 14, 8, 2, -4][i]}V${372 - (x - 80) * 1.429}" stroke="${ink}" stroke-width="2.6"/>`;
      }) + `<path d="M28 428H128V444H28Z" fill="${ink}"/>`
    },
    bird: {
      at: "translate(172 188) scale(1.12)", light: [10, 10],
      d: "M92 -62C88 -100 34 -112 12 -78C-6 -48 -40 -34 -66 4C-84 30 -112 62 -146 92L-112 104C-88 98 -68 90 -50 82C-6 108 60 90 78 38C90 4 84 -30 92 -62Z",
      over: (ink, paper) => `<path d="M88 -76L132 -96L94 -62ZM92 -58L126 -56L90 -46Z" fill="${ink}"/><circle cx="58" cy="-68" r="8" fill="${ink}"/><path d="M34 -14C10 34 -40 56 -92 60C-60 30 -50 -2 -8 -22Z" fill="${ink}"/><path d="M12 0C-8 24 -34 40 -62 46" stroke="${paper}" stroke-width="4" stroke-linecap="round"/><path d="M4 92V124M30 88V124M-130 126C-60 116 60 134 140 118" stroke="${ink}" stroke-width="8" stroke-linecap="round"/><path d="M-84 124C-96 148 -76 162 -50 160C-48 140 -62 128 -84 124ZM84 122C82 146 104 158 128 148C124 130 106 120 84 122Z" fill="${ink}"/>`
    },
    bell: {
      at: "translate(180 196) scale(1.02)", light: [0, 100],
      d: "M0 -150C62 -150 84 -96 90 -30C96 40 112 78 146 104V128H-146V104C-112 78 -96 40 -90 -30C-84 -96 -62 -150 0 -150Z",
      over: (ink, paper) => `<path d="M-24 -146A26 26 0 1 1 24 -146" stroke="${ink}" stroke-width="13"/><path d="M-124 96H124" stroke="${paper}" stroke-width="6"/><path d="M-34 130A34 34 0 0 0 34 130Z" fill="${ink}"/>`
    },
    violin: {
      at: "translate(218 238) rotate(-36) scale(0.68)", light: [0, 40],
      d: "M0 -112C46 -122 88 -98 88 -52C88 -22 60 -20 58 14C57 46 104 52 104 112C104 176 56 204 0 204C-56 204 -104 176 -104 112C-104 52 -57 46 -58 14C-60 -20 -88 -22 -88 -52C-88 -98 -46 -122 0 -112Z",
      over: (ink, paper) => `<path d="M-11 -270H11L15 60H-15ZM-12 -268C-20 -300 -30 -318 -12 -334C10 -350 34 -326 18 -306C12 -296 10 -282 12 -268ZM-30 122H30L18 214H-18Z" fill="${ink}"/><path d="M-34 -286H34M-36 -302H-14M20 -300H38" stroke="${ink}" stroke-width="9" stroke-linecap="round"/><path d="M-34 84Q0 66 34 84V94H-34Z" fill="${paper}"/><path d="M-7 -266L-9 124M-2.4 -266L-3 124M2.4 -266L3 124M7 -266L9 124" stroke="${paper}" stroke-width="1.8"/><path d="M-46 48C-66 40 -62 70 -52 84S-46 118 -66 112M46 48C66 40 62 70 52 84S46 118 66 112" stroke="${ink}" stroke-width="7" stroke-linecap="round"/>`
    },
    mask: {
      at: "translate(176 206) rotate(-6)", light: [0, -30],
      d: "M-150 -36C-110 -74 -50 -66 0 -44C50 -66 110 -74 150 -36C156 24 120 76 70 76C36 76 22 46 0 32C-22 46 -36 76 -70 76C-120 76 -156 24 -150 -36ZM0 -44C-30 -84 -24 -140 0 -172C24 -140 30 -84 0 -44ZM-22 -50C-66 -70 -96 -110 -94 -150C-52 -138 -20 -100 -22 -50ZM22 -50C66 -70 96 -110 94 -150C52 -138 20 -100 22 -50Z",
      over: (ink, paper) => `<path d="M-108 -6C-88 -32 -50 -28 -34 4C-56 22 -92 20 -108 -6ZM108 -6C88 -32 50 -28 34 4C56 22 92 20 108 -6Z" fill="${paper}" stroke="${ink}" stroke-width="6"/><path d="M142 -10L126 166" stroke="${ink}" stroke-width="10" stroke-linecap="round"/><circle cy="-40" r="11" fill="${ink}"/>`
    },
    fan: {
      at: "translate(180 288) scale(0.76)", light: [0, 0],
      d: "M-150.4 -54.7A160 160 0 0 1 150.4 -54.7L75.2 -27.4A80 80 0 0 0 -75.2 -27.4ZM-155 -56.4L-216 -78.7A230 230 0 0 1 -39.9 -226.5L-28.7 -162.5A165 165 0 0 0 -155 -56.4ZM39.9 -226.5A230 230 0 0 1 216 -78.7L155 -56.4A165 165 0 0 0 28.7 -162.5ZM-39.9 -226.5A230 230 0 0 1 39.9 -226.5L28.7 -162.5A165 165 0 0 0 -28.7 -162.5Z",
      over: (ink) => many(9, (i) => `<path d="M0 0V-78" stroke="${ink}" stroke-width="7" transform="rotate(${-68 + i * 17})"/>`) + `<circle r="13" fill="${ink}"/><path d="M0 12C-6 34 12 38 2 60" stroke="${ink}" stroke-width="6" stroke-linecap="round"/>`
    },
    piano: {
      at: "translate(180 184) scale(1.04)", light: [-40, -10], fixed: true,
      d: "M-126 96V-104C-126 -156 -56 -168 -28 -128C-4 -92 2 -52 50 -36C104 -20 126 12 126 52V96Z",
      over: (ink) => `<path d="M-126 96V-104C-126 -156 -56 -168 -28 -128C-4 -92 2 -52 50 -36C104 -20 126 12 126 52V96Z" stroke="${ink}" stroke-width="11" stroke-linejoin="round"/><path d="M-138 92H138V156H-138Z" fill="${ink}"/>`
        + many(14, (i) => `<path d="M${-126 + i * 18} 100H${-109 + i * 18}V148H${-126 + i * 18}Z" fill="#fffdf7"/>`)
        + many(13, (i) => ([2, 6, 9].includes(i) ? "" : `<path d="M${-114 + i * 18} 98H${-103 + i * 18}V126H${-114 + i * 18}Z" fill="${ink}"/>`))
    },
    microphone: {
      at: "translate(190 188) rotate(16) scale(0.94)", light: [0, -90],
      d: "M-78 -100A78 78 0 0 1 78 -100V-10A78 78 0 0 1 -78 -10ZM-20 68H20V700H-20Z",
      over: (ink, paper) => many(5, (i) => `<path d="M-80 ${-126 + i * 26}H80" stroke="${paper}" stroke-width="5"/>`) + `<path d="M-104 -60V-10A104 104 0 0 0 104 -10V-60" stroke="${ink}" stroke-width="15" stroke-linecap="round"/>`
    },
    headphones: {
      at: "translate(180 186) rotate(-8) scale(1.04)", light: [0, -20],
      d: "M-134 20A134 134 0 0 1 134 20H102A102 102 0 0 0 -102 20ZM-126 6H-88V134H-126C-162 134 -162 6 -126 6ZM126 6H88V134H126C162 134 162 6 126 6Z",
      over: (ink) => `<path d="M-78 18V122M78 18V122" stroke="${ink}" stroke-width="20" stroke-linecap="round"/><path d="M-118 134C-118 180 -40 150 -10 178" stroke="${ink}" stroke-width="7" stroke-linecap="round"/>`
    }
  };

  const MOTIF_OBJECTS = {
    botanical: ["harp", "bird"], winter: ["bell"], autumn: ["violin"],
    opera: ["mask", "fan"], recital: ["piano"], modern: ["headphones", "microphone"]
  };

  let clipId = 0;

  /**
   * SVG markup for a poster: one stained glass object on the theme's paper. The object is always whole;
   * a wider or taller frame only shows more paper. Decorative, so it is hidden from screen readers.
   */
  function poster(seed, theme, w, h) {
    const v = theme.vars;
    const r = random(seed);
    const blocks = ["--block-mint", "--block-peach", "--block-lavender", "--block-cream"].map((k) => v[k]);
    const paper = blocks[Math.floor(r() * 4)];
    const ink = v["--on-primary-container"];
    const names = MOTIF_OBJECTS[theme.motif];
    const o = OBJECTS[names[Math.floor(r() * names.length)]];
    const flip = !o.fixed && r() < 0.5;
    const id = `cut-${++clipId}`;
    const [a, b, c, d] = theme.glass;
    const colours = [a, b, c, d, c, b];
    const rings = [[46, 5], [96, 8], [156, 10], [226, 12], [320, 14], [780, 16]];
    const glass = panes(...o.light, rings, r() * 6).map((p) => `<path d="${p.d}" fill="${colours[p.ring][p.i % 2]}"/>`).join("");
    return `<svg class="poster-art" viewBox="0 0 360 372" width="${w}" height="${h}" aria-hidden="true" focusable="false" xmlns="http://www.w3.org/2000/svg" fill="none">`
      + `<path d="M-900 -900H1300V1300H-900Z" fill="${paper}"/>`
      + `<g${flip ? ' transform="translate(360 0) scale(-1 1)"' : ""}><g transform="${o.at}"><clipPath id="${id}"><path d="${o.d}" clip-rule="${o.rule || "nonzero"}"/></clipPath>`
      + `<g clip-path="url(#${id})" stroke="${paper}" stroke-width="4" stroke-linejoin="round">${glass}</g>${o.over(ink, paper)}</g></g></svg>`;
  }

  const loadImage = (src) => new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });

  /** The 1200 x 630 picture shown when an event link is shared. Returns a JPEG as base64. Browser only. */
  async function shareImage(ev, theme, photoUrl) {
    const { dateParts } = root.ArtpulseUtils;
    const v = theme.vars;
    // Text drawn before the fonts are ready would use a fallback font.
    await Promise.all(['100px "Rozha One"', '500 30px Poppins'].map((f) => document.fonts.load(f, "Aăâîșț")));
    const canvas = document.createElement("canvas");
    canvas.width = 1200;
    canvas.height = 630;
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = v["--primary"];
    ctx.fillRect(0, 0, 1200, 630);

    const art = await loadImage(photoUrl || `data:image/svg+xml,${encodeURIComponent(poster(ev.id, theme, 540, 630))}`);
    const scale = Math.max(540 / art.width, 630 / art.height);
    const [sw, sh] = [540 / scale, 630 / scale];
    ctx.drawImage(art, (art.width - sw) / 2, (art.height - sh) / 2, sw, sh, 0, 0, 540, 630);

    ctx.fillStyle = v["--on-primary"];
    const date = dateParts(ev);
    ctx.font = '150px "Rozha One"';
    ctx.fillText(date.big, 590, 190);
    ctx.font = "500 32px Poppins";
    ctx.fillText(date.small, 596, 246);

    // Largest title size that fits on the free space.
    let lines;
    let size = 62;
    for (; size >= 32; size -= 4) {
      ctx.font = `${size}px "Rozha One"`;
      lines = [""];
      for (const word of ev.title.split(" ")) {
        const next = `${lines[lines.length - 1]} ${word}`.trim();
        if (ctx.measureText(next).width <= 550) lines[lines.length - 1] = next;
        else lines.push(word);
      }
      if (lines.length * size * 1.05 <= 250) break;
    }
    lines.forEach((line, i) => ctx.fillText(line, 594, 300 + size * (0.8 + i * 1.05)));
    ctx.font = "500 24px Poppins";
    ctx.fillText("Asociația Artpulse", 596, 588);
    return canvas.toDataURL("image/jpeg", 0.86).split(",")[1];
  }

  root.ArtpulseArt = { panes, poster, pulsePath, shareImage };
})(typeof window === "undefined" ? globalThis : window);
