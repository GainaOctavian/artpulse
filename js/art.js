/**
 * Generated poster art: flat cut-out shapes plus the Artpulse "pulse" line, both drawn from the theme's motif.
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

  const SHAPES = {
    botanical(r, w, h, c) {
      const leaf = "M0 0C46 -40 46 -120 0 -170C-46 -120 -46 -40 0 0Z";
      const plant = (x, lean, size, fill) => {
        let s = `<g transform="translate(${x} ${h + 20}) rotate(${lean}) scale(${size})"><path d="M0 0V-620" stroke="${fill}" stroke-width="8"/>`;
        for (let i = 0; i < 7; i++) s += `<path d="${leaf}" fill="${fill}" transform="translate(0 ${-70 - i * 82}) rotate(${i % 2 ? 52 : -52}) scale(${1 - i * 0.07})"/>`;
        return `${s}<path d="${leaf}" fill="${fill}" transform="translate(0 -610) scale(0.7)"/></g>`;
      };
      return `<circle cx="${w * (0.55 + r() * 0.3)}" cy="${h * (0.2 + r() * 0.12)}" r="${w * (0.13 + r() * 0.06)}" fill="${c.warm}"/>`
        + plant(w * (0.12 + r() * 0.1), 6 + r() * 14, 0.85 + r() * 0.3, c.soft2)
        + plant(w * (0.84 - r() * 0.1), -6 - r() * 16, 0.8 + r() * 0.35, c.strong)
        + plant(w * (0.45 + r() * 0.15), -8 + r() * 16, 0.5 + r() * 0.2, c.third);
    },
    winter(r, w, h, c) {
      const star = (x, y, s) => `<path d="M${x} ${y - s}V${y + s}M${x - s} ${y}H${x + s}M${x - s * 0.6} ${y - s * 0.6}L${x + s * 0.6} ${y + s * 0.6}M${x - s * 0.6} ${y + s * 0.6}L${x + s * 0.6} ${y - s * 0.6}" stroke="${c.strong}" stroke-width="5" stroke-linecap="round"/>`;
      let s = `<circle cx="${w * (0.6 + r() * 0.2)}" cy="${h * 0.27}" r="${w * 0.19}" fill="${c.soft2}"/><circle cx="${w * (0.68 + r() * 0.2)}" cy="${h * 0.22}" r="${w * 0.15}" fill="${c.bg}"/>`;
      s += `<ellipse cx="${w * 0.2}" cy="${h * 1.02}" rx="${w * 0.7}" ry="${h * 0.34}" fill="${c.soft}"/><ellipse cx="${w * 0.95}" cy="${h * 1.05}" rx="${w * 0.7}" ry="${h * 0.3}" fill="${c.strong}"/>`;
      for (let i = 0; i < 7; i++) s += star(w * (0.08 + r() * 0.86), h * (0.08 + r() * 0.52), 12 + r() * 26);
      return s;
    },
    autumn(r, w, h, c) {
      const n = 4;
      const t = w / n;
      const fills = [c.warm, c.strong, c.soft, c.soft2, c.third];
      let s = "";
      for (let y = 0; y < h / t; y++) {
        for (let x = 0; x < n; x++) {
          const k = r();
          if (k < 0.3) continue;
          const turn = Math.floor(r() * 4) * 90;
          const fill = fills[Math.floor(r() * fills.length)];
          s += `<path d="${k > 0.8 ? `M0 0A${t} ${t} 0 0 1 ${t} ${t}L0 ${t}Z` : `M0 0C${t * 0.62} 0 ${t} ${t * 0.38} ${t} ${t}C${t * 0.38} ${t} 0 ${t * 0.62} 0 0Z`}" fill="${fill}" transform="translate(${x * t} ${y * t}) rotate(${turn} ${t / 2} ${t / 2})"/>`;
        }
      }
      return s;
    },
    opera(r, w, h, c) {
      const fold = (x, width, fill, len) => `<path d="M${x} 0H${x + width}V${len}Q${x + width / 2} ${len + width * 0.7} ${x} ${len}Z" fill="${fill}"/>`;
      let s = `<path d="M${w * 0.5} ${-h * 0.05}L${w * 0.92} ${h}H${w * 0.08}Z" fill="${c.soft2}"/><ellipse cx="${w / 2}" cy="${h * 0.97}" rx="${w * 0.42}" ry="${h * 0.09}" fill="${c.warm}"/>`;
      const f = w / 11;
      for (let i = 0; i < 4; i++) {
        const len = h * (0.92 - i * 0.2) + r() * 40;
        s += fold(i * f, f + 1, i % 2 ? c.third : c.strong, len) + fold(w - (i + 1) * f, f + 1, i % 2 ? c.third : c.strong, len + r() * 30);
      }
      for (let i = 4; i < 7; i++) s += fold(i * f, f + 1, i % 2 ? c.third : c.strong, h * 0.1 + r() * 30);
      return s;
    },
    recital(r, w, h, c) {
      const n = 7;
      const k = w / n;
      const top = h * 0.68;
      const lid = h * (0.12 + r() * 0.1);
      let s = `<circle cx="${w * (0.68 + r() * 0.14)}" cy="${h * 0.26}" r="${w * 0.15}" fill="${c.warm}"/>`
        + `<path d="M0 ${top}V${lid}C${w * 0.42} ${lid} ${w * 0.34} ${h * 0.44} ${w * 0.66} ${h * 0.46}S${w} ${h * 0.56} ${w} ${top}Z" fill="${c.strong}"/><rect y="${top - h * 0.02}" width="${w}" height="${h * 0.02}" fill="${c.warm}"/>`;
      for (let i = 0; i < n; i++) s += `<rect x="${i * k + 3}" y="${top}" width="${k - 6}" height="${h}" fill="${i === 4 ? c.soft2 : "#fffdf7"}"/>`;
      for (let i = 0; i < n - 1; i++) if (i !== 2) s += `<rect x="${(i + 0.7) * k}" y="${top}" width="${k * 0.6}" height="${h * 0.17}" fill="${c.strong}"/>`;
      return s;
    },
    modern(r, w, h, c) {
      const n = 9;
      const b = w / n;
      const fills = [c.strong, c.warm, c.third, c.soft2];
      let s = `<circle cx="${w * (0.3 + r() * 0.4)}" cy="${h * 0.34}" r="${w * 0.25}" fill="${c.soft}"/>`;
      for (let i = 0; i < n; i++) {
        const bar = h * (0.14 + r() * 0.5);
        s += `<rect x="${i * b + b * 0.14}" y="${h - bar}" width="${b * 0.72}" height="${bar + b}" rx="${b * 0.36}" fill="${fills[Math.floor(r() * fills.length)]}"/>`;
      }
      return s;
    }
  };

  /** SVG markup for a poster. Decorative, so it is hidden from screen readers. */
  function poster(seed, theme, w, h) {
    const v = theme.vars;
    const r = random(seed);
    const blocks = ["--block-mint", "--block-peach", "--block-lavender", "--block-cream"].map((k) => v[k]);
    const first = Math.floor(r() * 4);
    const c = {
      bg: blocks[first], soft: blocks[(first + 1) % 4], soft2: blocks[(first + 2) % 4],
      strong: v["--primary"], warm: v["--secondary"], third: v["--tertiary"]
    };
    const y = h * (0.52 + r() * 0.1);
    const beat = w * 0.62;
    return `<svg class="poster-art" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false" xmlns="http://www.w3.org/2000/svg" fill="none">`
      + `<rect width="${w}" height="${h}" fill="${c.bg}"/><g${r() < 0.5 ? ` transform="translate(${w} 0) scale(-1 1)"` : ""}>${SHAPES[theme.motif](r, w, h, c)}</g>`
      + `<path d="${pulsePath(theme.motif, w, y, h * 0.13, w * 0.19, beat)}" stroke="${v["--surface"]}" stroke-width="16" stroke-linejoin="round"/>`
      + `<path d="${pulsePath(theme.motif, w, y, h * 0.13, w * 0.19, beat)}" stroke="${v["--on-surface"]}" stroke-width="6" stroke-linejoin="round"/></svg>`;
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
    await Promise.all(['100px "Instrument Serif"', '500 30px Poppins'].map((f) => document.fonts.load(f, "Aăâîșț")));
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
    ctx.font = '170px "Instrument Serif"';
    ctx.fillText(date.big, 590, 190);
    ctx.font = "500 32px Poppins";
    ctx.fillText(date.small, 596, 246);

    // Largest title size that fits on the free space.
    let lines;
    let size = 72;
    for (; size >= 36; size -= 4) {
      ctx.font = `${size}px "Instrument Serif"`;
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

  root.ArtpulseArt = { poster, pulsePath, shareImage };
})(typeof window === "undefined" ? globalThis : window);
