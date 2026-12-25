/**
 * QR codes, made here and sent to no other service. Used only by the editing panels.
 * Byte mode, error correction M (about 15% of the code can be damaged), versions 1 to 10: up to 213 bytes.
 */
(function (root) {
  "use strict";

  // Per version: total codewords, error correction codewords per block, blocks, alignment centres.
  const VERSIONS = [null,
    [26, 10, 1, []], [44, 16, 1, [6, 18]], [70, 26, 1, [6, 22]], [100, 18, 2, [6, 26]], [134, 24, 2, [6, 30]],
    [172, 16, 4, [6, 34]], [196, 18, 4, [6, 22, 38]], [242, 22, 4, [6, 24, 42]], [292, 22, 5, [6, 26, 46]], [346, 26, 5, [6, 28, 50]]];
  const MASKS = [
    (x, y) => (x + y) % 2, (_x, y) => y % 2, (x) => x % 3, (x, y) => (x + y) % 3,
    (x, y) => (Math.floor(y / 2) + Math.floor(x / 3)) % 2, (x, y) => ((x * y) % 2) + ((x * y) % 3),
    (x, y) => (((x * y) % 2) + ((x * y) % 3)) % 2, (x, y) => (((x + y) % 2) + ((x * y) % 3)) % 2];

  // Multiplication in GF(256), polynomial 0x11d.
  function times(a, b) {
    let out = 0;
    for (let i = 7; i >= 0; i--) out = (out << 1) ^ ((out >>> 7) * 0x11d) ^ (((b >>> i) & 1) * a);
    return out;
  }

  function correction(data, size) {
    const divisor = [...Array(size - 1).fill(0), 1];
    for (let i = 0, power = 1; i < size; i++, power = times(power, 2)) {
      for (let j = 0; j < size; j++) divisor[j] = times(divisor[j], power) ^ (divisor[j + 1] || 0);
    }
    const rest = Array(size).fill(0);
    for (const byte of data) {
      const lead = byte ^ rest.shift();
      rest.push(0);
      divisor.forEach((d, i) => { rest[i] ^= times(d, lead); });
    }
    return rest;
  }

  function codewords(bytes, version) {
    const [total, ecc, blocks] = VERSIONS[version];
    const room = total - ecc * blocks;
    let bits = "0100" + bytes.length.toString(2).padStart(version < 10 ? 8 : 16, "0");
    for (const b of bytes) bits += b.toString(2).padStart(8, "0");
    bits += "0".repeat(Math.min(4, room * 8 - bits.length));
    bits += "0".repeat((8 - (bits.length % 8)) % 8);
    const data = bits.match(/.{8}/g).map((b) => parseInt(b, 2));
    for (let pad = 0xec; data.length < room; pad ^= 0xec ^ 0x11) data.push(pad);

    // The last blocks hold one codeword more; everything is then read across the blocks.
    const short = Math.floor(room / blocks);
    const longer = room % blocks;
    const parts = [];
    for (let i = 0, at = 0; i < blocks; i++) {
      const size = short + (i >= blocks - longer ? 1 : 0);
      parts.push(data.slice(at, at += size));
    }
    const checks = parts.map((part) => correction(part, ecc));
    const across = (lists) => Array.from({ length: Math.max(...lists.map((l) => l.length)) }, (_, i) => lists.map((l) => l[i])).flat().filter((v) => v !== undefined);
    return [...across(parts), ...across(checks)];
  }

  // Lower is easier to read: long runs, 2 x 2 squares, shapes like the corner marks, too much of one colour.
  function penalty(grid) {
    const n = grid.length;
    let score = 0;
    const lines = [...grid, ...grid.map((_, x) => grid.map((row) => row[x]))].map((l) => l.map(Number).join(""));
    for (const line of lines) {
      for (const run of line.match(/0{5,}|1{5,}/g) || []) score += run.length - 2;
      score += 40 * ((line.match(/(?=00001011101|10111010000)/g) || []).length);
    }
    for (let y = 1; y < n; y++) for (let x = 1; x < n; x++) if (grid[y][x] === grid[y - 1][x] && grid[y][x] === grid[y][x - 1] && grid[y][x] === grid[y - 1][x - 1]) score += 3;
    const dark = grid.flat().filter(Boolean).length / (n * n);
    return score + 10 * Math.floor(Math.abs(dark - 0.5) * 20);
  }

  /** Rows of booleans, true = dark. Throws when the text is too long. */
  function matrix(text) {
    const bytes = [...new TextEncoder().encode(text)];
    const version = VERSIONS.findIndex((v, i) => v && bytes.length + (i < 10 ? 2 : 3) <= v[0] - v[1] * v[2]);
    if (version < 0) throw new Error("Text too long for a QR code");
    const n = version * 4 + 17;
    const fixed = Array.from({ length: n }, () => Array(n).fill(false));
    const grid = fixed.map((row) => [...row]);
    const set = (x, y, dark) => { if (x >= 0 && y >= 0 && x < n && y < n) { grid[y][x] = Boolean(dark); fixed[y][x] = true; } };

    for (let i = 0; i < n; i++) { set(6, i, i % 2 === 0); set(i, 6, i % 2 === 0); }
    for (const [cx, cy] of [[3, 3], [n - 4, 3], [3, n - 4]]) {
      for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) { const d = Math.max(Math.abs(dx), Math.abs(dy)); set(cx + dx, cy + dy, d !== 2 && d !== 4); }
    }
    const centres = VERSIONS[version][3];
    const end = n - 7;
    for (const cy of centres) for (const cx of centres) {
      if ((cx === 6 && cy === 6) || (cx === 6 && cy === end) || (cx === end && cy === 6)) continue;
      for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) set(cx + dx, cy + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
    }

    // Format (level M is 00) twice, version twice from 7 up, each with its own check bits.
    const format = (mask) => {
      let rest = mask;
      for (let i = 0; i < 10; i++) rest = (rest << 1) ^ ((rest >>> 9) * 0x537);
      const bits = ((mask << 10) | rest) ^ 0x5412;
      const bit = (i) => (bits >>> i) & 1;
      for (let i = 0; i < 6; i++) set(8, i, bit(i));
      set(8, 7, bit(6)); set(8, 8, bit(7)); set(7, 8, bit(8));
      for (let i = 9; i < 15; i++) set(14 - i, 8, bit(i));
      for (let i = 0; i < 8; i++) set(n - 1 - i, 8, bit(i));
      for (let i = 8; i < 15; i++) set(8, n - 15 + i, bit(i));
      set(8, n - 8, true);
    };
    format(0);
    if (version >= 7) {
      let rest = version;
      for (let i = 0; i < 12; i++) rest = (rest << 1) ^ ((rest >>> 11) * 0x1f25);
      const bits = (version << 12) | rest;
      for (let i = 0; i < 18; i++) { const a = n - 11 + (i % 3), b = Math.floor(i / 3); set(a, b, (bits >>> i) & 1); set(b, a, (bits >>> i) & 1); }
    }

    // Data goes up and down in columns of two, from the right.
    const stream = codewords(bytes, version).map((b) => b.toString(2).padStart(8, "0")).join("");
    let at = 0;
    for (let right = n - 1, up = true; right > 0; right -= 2, up = !up) {
      if (right === 6) right = 5;
      for (let k = 0; k < n; k++) for (const x of [right, right - 1]) {
        const y = up ? n - 1 - k : k;
        if (!fixed[y][x]) grid[y][x] = stream[at++] === "1";
      }
    }

    let best = null;
    MASKS.forEach((mask, id) => {
      format(id);
      const masked = grid.map((row, y) => row.map((dark, x) => (fixed[y][x] ? dark : dark !== (mask(x, y) === 0))));
      const score = penalty(masked);
      if (!best || score < best.score) best = { score, masked };
    });
    return best.masked;
  }

  const QUIET = 4; // empty modules around the code, asked by the standard

  function svg(text) {
    const grid = matrix(text);
    const size = grid.length + QUIET * 2;
    const d = grid.map((row, y) => row.map((dark, x) => (dark ? `M${x + QUIET} ${y + QUIET}h1v1h-1z` : "")).join("")).join("");
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}" shape-rendering="crispEdges"><path fill="#fff" d="M0 0h${size}v${size}H0z"/><path d="${d}"/></svg>`;
  }

  function png(text) {
    const grid = matrix(text);
    const size = grid.length + QUIET * 2;
    const scale = Math.ceil(1600 / size); // sharp on paper up to about 13 cm
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = size * scale;
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = "#000";
    grid.forEach((row, y) => row.forEach((dark, x) => { if (dark) ctx.fillRect((x + QUIET) * scale, (y + QUIET) * scale, scale, scale); }));
    return new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
  }

  function save(blob, name) {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  /** The panel window with the code of one event. `note` is a line of text under the address. */
  function open({ id, title, url, note }) {
    const { esc } = root.ArtpulseUtils;
    const box = document.createElement("dialog");
    box.className = "qr-dialog";
    box.setAttribute("aria-labelledby", "qr-title");
    box.innerHTML = `
      <h2 id="qr-title" class="font-headline headline-md">${esc(title)}</h2>
      <div class="qr-code" role="img" aria-label="Cod QR pentru ${esc(title)}">${svg(url)}</div>
      <a href="${esc(url)}" target="_blank" rel="noopener">${esc(url)}</a>
      <p class="form-hint">${esc(note)}</p>
      <div class="action-row">
        <button type="button" class="btn-primary admin-btn-sm" data-qr="png">Descarcă PNG</button>
        <button type="button" class="btn-secondary admin-btn-sm" data-qr="svg">Descarcă SVG</button>
        <button type="button" class="btn-secondary admin-btn-sm" data-qr="copy">Copiază linkul</button>
        <button type="button" class="btn-secondary admin-btn-sm" data-qr="close">Închide</button>
      </div>`;
    box.addEventListener("click", async (e) => {
      const button = e.target.closest("[data-qr]");
      if (e.target === box || button?.dataset.qr === "close") return box.close();
      if (button?.dataset.qr === "png") save(await png(url), `qr-${id}.png`);
      if (button?.dataset.qr === "svg") save(new Blob([svg(url)], { type: "image/svg+xml" }), `qr-${id}.svg`);
      if (button?.dataset.qr === "copy") { await navigator.clipboard.writeText(url); button.textContent = "Copiat"; }
    });
    box.addEventListener("close", () => box.remove());
    document.body.append(box);
    box.showModal();
  }

  root.ArtpulseQR = { matrix, svg, open };
})(typeof window === "undefined" ? globalThis : window);
