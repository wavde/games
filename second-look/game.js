(function () {
  "use strict";

  // The feed is a 320×200 SVG. Each round shows either the baseline room or a copy of it with
  // exactly one change (an "oddity"); the player clears the room or reports what changed.
  const W = 320, VH = 200, ROUNDS = 60, BLOCK = 20, ODD_PER_BLOCK = 11;
  const LEVELS = {
    easy:   { goal: 5, peeks: -1, pad: 7, tiers: [[1, 1]] },
    medium: { goal: 7, peeks: 3, pad: 5, tiers: [[1, 1], [2, 1.5]] },
    hard:   { goal: 9, peeks: 0, pad: 4, tiers: [[1, 0.6], [2, 1.2], [3, 2]] },
  };
  const REDUCED = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const TOP = 24; // wall objects stay below the on-screen timestamp bar
  const SHIFT_END = 30 * 60; // 6:00 AM the next morning, in minutes from the evening's midnight

  // ---------- small helpers ----------
  const r1 = (n) => Math.round(n * 10) / 10;
  const r3 = (n) => Math.round(n * 1000) / 1000;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const between = (a, b, rng) => a + (b - a) * rng();
  const pick = (arr, rng) => arr[Math.floor(rng() * arr.length)];
  const sign = (rng) => (rng() < 0.5 ? -1 : 1);
  const clone = (v) => JSON.parse(JSON.stringify(v));
  const hsl = (c) => "hsl(" + Math.round(c[0]) + "," + Math.round(c[1]) + "%," + Math.round(c[2]) + "%)";
  const tone = (c, dl) => hsl([c[0], c[1], clamp(c[2] + dl, 0, 100)]);
  const hue = (h0, h1, s0, s1, l0, l1, rng) => [Math.round(between(h0, h1, rng)) % 360, Math.round(between(s0, s1, rng)), Math.round(between(l0, l1, rng))];
  const anyHue = (s0, s1, l0, l1, rng) => hue(0, 360, s0, s1, l0, l1, rng);
  const wood = (rng) => hue(20, 38, 34, 46, 36, 46, rng);

  function tag(name, a, inner) {
    let s = "<" + name;
    for (const k in a) if (a[k] !== undefined) s += " " + k + '="' + (typeof a[k] === "number" ? r1(a[k]) : a[k]) + '"';
    return inner === undefined ? s + "/>" : s + ">" + inner + "</" + name + ">";
  }
  const rect = (x, y, w, h, fill, more) => tag("rect", Object.assign({ x, y, width: w, height: h, fill }, more));
  const circ = (cx, cy, r, fill, more) => tag("circle", Object.assign({ cx, cy, r, fill }, more));
  const ell = (cx, cy, rx, ry, fill, more) => tag("ellipse", Object.assign({ cx, cy, rx, ry, fill }, more));
  const poly = (pts, fill, more) => tag("polygon", Object.assign({ points: pts.map(r1).join(" "), fill }, more));
  const line = (x1, y1, x2, y2, stroke, sw, more) => tag("line", Object.assign({ x1, y1, x2, y2, stroke, "stroke-width": sw, "stroke-linecap": "round" }, more));

  // ---------- objects ----------
  // A model object: { slot, type, x, y, w, h, bw, bh, s, color, flip, rot, gone?, copy?, p }.
  // Drawings use local coordinates 0..bw × 0..bh; the object is scaled by s (so w = bw·s).
  const SKY = "#22345c";
  const MOTIFS = ["sun", "hills", "bars", "boat", "dots"];
  const CONS = "BDGKLMNPRSTVZ", VOW = "AEIOU";
  const word = (rng) => { let s = ""; for (let i = 0, n = rng() < 0.5 ? 4 : 5; i < n; i++) s += pick(i % 2 ? VOW : CONS, rng); return s; };

  // A little stroke font (4 × 6 grid) for the poster, drawn as lines rather than text.
  const P_ = [[0, 6, 0, 0, 3, 0, 4, 1, 4, 2.5, 3, 3.5, 0, 3.5]];
  const GLYPHS = {
    A: [[0, 6, 0, 2, 2, 0, 4, 2, 4, 6], [0, 3.6, 4, 3.6]], E: [[4, 0, 0, 0, 0, 6, 4, 6], [0, 3, 3, 3]],
    I: [[1, 0, 3, 0], [2, 0, 2, 6], [1, 6, 3, 6]], O: [[1, 0, 3, 0, 4, 1, 4, 5, 3, 6, 1, 6, 0, 5, 0, 1, 1, 0]],
    U: [[0, 0, 0, 5, 1, 6, 3, 6, 4, 5, 4, 0]], B: [[0, 3, 3, 3, 4, 4, 4, 5, 3, 6, 0, 6, 0, 0, 3, 0, 4, 1, 4, 2, 3, 3]],
    D: [[0, 0, 0, 6, 2.5, 6, 4, 4.5, 4, 1.5, 2.5, 0, 0, 0]], G: [[4, 1, 3, 0, 1, 0, 0, 1, 0, 5, 1, 6, 3, 6, 4, 5, 4, 3.5, 2.4, 3.5]],
    K: [[0, 0, 0, 6], [4, 0, 0, 3.6], [1.4, 2.7, 4, 6]], L: [[0, 0, 0, 6, 4, 6]], M: [[0, 6, 0, 0, 2, 3, 4, 0, 4, 6]],
    N: [[0, 6, 0, 0, 4, 6, 4, 0]], P: P_, R: P_.concat([[2, 3.5, 4, 6]]),
    S: [[4, 1, 3, 0, 1, 0, 0, 1, 0, 2, 1, 3, 3, 3, 4, 4, 4, 5, 3, 6, 1, 6, 0, 5]], T: [[0, 0, 4, 0], [2, 0, 2, 6]],
    V: [[0, 0, 2, 6, 4, 0]], Z: [[0, 0, 4, 0, 0, 6, 4, 6]],
  };
  function lettering(text, cx, y, k, color) {
    const step = 6 * k, x0 = cx - (text.length * step - 2 * k) / 2;
    let d = "";
    [...text].forEach((ch, i) => {
      for (const pl of GLYPHS[ch] || []) {
        for (let j = 0; j < pl.length; j += 2) d += (j ? "L" : "M") + r1(x0 + i * step + pl[j] * k) + " " + r1(y + pl[j + 1] * k);
      }
    });
    return tag("path", { d, fill: "none", stroke: color, "stroke-width": 1.15, "stroke-linecap": "round", "stroke-linejoin": "round" });
  }

  const TYPES = {
    window: {
      zone: "wall", noun: "window", label: "window",
      size: (p) => [p.cols === 2 ? 56 : 70, 52],
      color: (rng) => hue(30, 50, 14, 24, 70, 80, rng),
      params: (rng) => {
        const fx = r3(between(0.2, 0.8, rng)), stars = [];
        for (let i = 0, n = 4 + Math.floor(rng() * 4); i < n; i++) {
          let sx, sy;
          do { sx = between(0.05, 0.95, rng); sy = between(0.06, 0.55, rng); } while (Math.abs(sx - fx) < 0.16);
          stars.push([r3(sx), r3(sy)]);
        }
        return { cols: rng() < 0.5 ? 2 : 3, rows: rng() < 0.5 ? 1 : 2, moon: { fx, fy: r3(between(0.22, 0.38, rng)), r: r1(between(4.4, 5.4, rng)) },
          phase: rng() < 0.7 ? "full" : "crescent", stars, moon2: null, figure: 0 };
      },
      draw(o) {
        const p = o.p, bw = o.bw, bh = o.bh, fr = hsl(o.color), sx = 5, sy = 4, sw = bw - 10, sh = bh - 13;
        let s = rect(2, 1, bw - 4, bh - 6, fr, { rx: 1.5 }) + rect(sx, sy, sw, sh, SKY);
        s += rect(sx, sy + sh * 0.62, sw, sh * 0.38, "#2f4777", { opacity: "0.7" });
        for (const [fx, fy] of p.stars) s += circ(sx + fx * sw, sy + fy * sh, 0.8, "#f1e8c4");
        const moon = (m, crescent) => {
          const cx = sx + m.fx * sw, cy = sy + m.fy * sh;
          let t = circ(cx, cy, m.r + 2.4, "#f3e9bd", { opacity: "0.14" }) + circ(cx, cy, m.r, "#f3e9bd");
          if (crescent) t += circ(cx + m.r * 0.55, cy - m.r * 0.3, m.r * 0.9, SKY);
          return t;
        };
        s += moon(p.moon, p.phase === "crescent");
        if (p.moon2) s += moon(p.moon2, false);
        if (p.figure) {
          const cx = sx + p.figure * sw, by = sy + sh;
          s += tag("path", { d: "M" + r1(cx - 10) + " " + by + "Q" + r1(cx - 10) + " " + (by - 9) + " " + r1(cx - 3) + " " + (by - 9.5) +
            "L" + r1(cx + 3) + " " + (by - 9.5) + "Q" + r1(cx + 10) + " " + (by - 9) + " " + r1(cx + 10) + " " + by + "Z", fill: "#07080c" });
          s += circ(cx, by - 14, 4.6, "#07080c") + circ(cx - 1.6, by - 14.4, 0.6, "#f6e7a0") + circ(cx + 1.6, by - 14.4, 0.6, "#f6e7a0");
        }
        for (let k = 1; k < p.cols; k++) s += rect(sx + k * sw / p.cols - 1, sy, 2, sh, fr);
        for (let k = 1; k < p.rows; k++) s += rect(sx, sy + k * sh / p.rows - 1, sw, 2, fr);
        return s + rect(0, bh - 6, bw, 4, tone(o.color, 6), { rx: 1 }) + rect(1, bh - 2, bw - 2, 2, "#000", { opacity: "0.25" });
      },
    },
    picture: {
      zone: "wall", noun: "picture", label: "framed picture",
      size: (p) => (p.tall ? [34, 42] : [44, 34]),
      color: (rng) => (rng() < 0.5 ? wood(rng) : hue(36, 48, 42, 54, 44, 54, rng)),
      params: (rng) => ({ tall: rng() < 0.35, motif: pick(MOTIFS, rng), bg: anyHue(18, 30, 64, 74, rng), a: anyHue(42, 56, 44, 54, rng), b: anyHue(35, 50, 30, 40, rng) }),
      draw(o) {
        const p = o.p, bw = o.bw, bh = o.bh, ax = 6, ay = 6, aw = bw - 12, ah = bh - 12, A = hsl(p.a), B = hsl(p.b);
        let s = rect(0, 0, bw, bh, hsl(o.color), { rx: 1 }) + rect(3, 3, bw - 6, bh - 6, "#e6dece") + rect(ax, ay, aw, ah, hsl(p.bg));
        const X = (f) => ax + aw * f, Y = (f) => ay + ah * f;
        if (p.motif === "sun") s += circ(X(0.3), Y(0.36), ah * 0.2, A) + rect(ax, Y(0.66), aw, ah * 0.34, B);
        else if (p.motif === "hills") s += poly([ax, Y(1), X(0.3), Y(0.45), X(0.62), Y(1)], A) + poly([X(0.35), Y(1), X(0.74), Y(0.18), X(1), Y(0.6), X(1), Y(1)], B);
        else if (p.motif === "bars") s += rect(X(0.12), Y(0.55), aw * 0.18, ah * 0.45, A) + rect(X(0.41), Y(0.15), aw * 0.18, ah * 0.85, B) + rect(X(0.7), Y(0.38), aw * 0.18, ah * 0.62, A);
        else if (p.motif === "boat") s += rect(ax, Y(0.72), aw, ah * 0.28, B) + poly([X(0.18), Y(0.66), X(0.8), Y(0.66), X(0.68), Y(0.8), X(0.28), Y(0.8)], "#3b3029") +
          poly([X(0.48), Y(0.12), X(0.48), Y(0.62), X(0.2), Y(0.62)], A);
        else s += circ(X(0.24), Y(0.3), ah * 0.2, A) + circ(X(0.52), Y(0.58), ah * 0.14, B) + circ(X(0.76), Y(0.8), ah * 0.09, A);
        return s;
      },
    },
    clock: {
      zone: "wall", noun: "clock", label: "wall clock",
      size: () => [30, 30],
      color: (rng) => anyHue(36, 50, 40, 50, rng),
      params: (rng) => ({ hh: 1 + Math.floor(rng() * 12), mm: 5 * Math.floor(rng() * 12), spin: false }),
      draw(o) {
        const p = o.p, c = 15;
        let s = circ(c, c, 14.5, hsl(o.color)) + circ(c, c, 12, "#ece5d3");
        for (let k = 0; k < 12; k++) {
          const a = k * Math.PI / 6, r0 = k % 3 ? 10 : 8.8, sn = Math.sin(a), cs = Math.cos(a);
          s += line(c + r0 * sn, c - r0 * cs, c + 11 * sn, c - 11 * cs, "#4a443c", k % 3 ? 0.8 : 1.3);
        }
        const hand = (deg, len, w, dur) => {
          const a = deg * Math.PI / 180;
          const ln = line(c, c, c + len * Math.sin(a), c - len * Math.cos(a), "#1c1a17", w);
          if (!dur) return ln;
          return tag("g", {}, ln + tag("animateTransform", { attributeName: "transform", type: "rotate", from: "0 15 15", to: "-360 15 15", dur: dur + "s", repeatCount: "indefinite" }));
        };
        s += hand(((p.hh % 12) + p.mm / 60) * 30, 6.5, 2, p.spin && (REDUCED ? 90 : 30));
        s += hand(p.mm * 6, 9.6, 1.3, p.spin && (REDUCED ? 12 : 3));
        return s + circ(c, c, 1.3, hsl(o.color));
      },
    },
    shelf: {
      zone: "wall", noun: "bookshelf", label: "bookshelf",
      size: () => [66, 34],
      color: wood,
      params: (rng) => {
        const books = [];
        let x = 4;
        for (let i = 0, n = 4 + Math.floor(rng() * 3); i < n; i++) {
          const w = r1(between(4.6, 7, rng));
          books.push({ x: r1(x), w, h: r1(between(14, 22, rng)), c: anyHue(36, 52, 38, 56, rng) });
          x += w + 0.8;
        }
        return { books, vase: rng() < 0.6 ? anyHue(40, 52, 50, 60, rng) : null };
      },
      draw(o) {
        const p = o.p, bh = o.bh, top = bh - 7;
        let s = "";
        for (const b of p.books) s += rect(b.x, top - b.h, b.w, b.h, hsl(b.c), { rx: 0.5 }) + rect(b.x, top - b.h * 0.78, b.w, 1.2, tone(b.c, 18));
        if (p.vase) s += line(57, 18, 57, 10, "#6d8f5a", 0.9) + circ(57, 9.5, 2.2, "#e2a3a0") + poly([54.5, top, 59.5, top, 61, 22.5, 59, 18, 55, 18, 53, 22.5], hsl(p.vase));
        return s + rect(0, top, o.bw, 3.5, hsl(o.color)) + rect(0, top + 3.5, o.bw, 1, tone(o.color, -14)) +
          poly([6, top + 4.5, 11, top + 4.5, 6, bh], tone(o.color, -16)) + poly([o.bw - 6, top + 4.5, o.bw - 11, top + 4.5, o.bw - 6, bh], tone(o.color, -16));
      },
    },
    poster: {
      zone: "wall", noun: "poster", label: "poster",
      size: () => [36, 48],
      color: (rng) => anyHue(30, 44, 68, 76, rng),
      params: (rng) => ({ word: word(rng), shape: pick(["circle", "tri", "stripes", "diamond"], rng), ink: anyHue(40, 55, 24, 32, rng), fig: anyHue(45, 60, 44, 54, rng) }),
      draw(o) {
        const p = o.p, ink = hsl(p.ink), fig = hsl(p.fig);
        let s = rect(0, 0, 36, 48, hsl(o.color), { rx: 0.8 }) + rect(2.5, 2.5, 31, 43, "none", { stroke: ink, "stroke-width": 0.7, opacity: "0.5" });
        if (p.shape === "circle") s += circ(18, 18, 9.5, fig);
        else if (p.shape === "tri") s += poly([18, 7, 29, 28, 7, 28], fig);
        else if (p.shape === "stripes") s += rect(7, 9, 22, 4, fig) + rect(7, 16, 22, 4, ink) + rect(7, 23, 22, 4, fig);
        else s += poly([18, 6, 29, 18, 18, 30, 7, 18], fig);
        s += lettering(p.word, 18, 36.2, 0.95, ink);
        return s + circ(4.5, 4, 1, "#cdbd9f") + circ(31.5, 4, 1, "#cdbd9f");
      },
    },
    door: {
      zone: "door", noun: "door", label: "door",
      size: () => [40, 78],
      color: (rng) => (rng() < 0.4 ? wood(rng) : anyHue(20, 34, 36, 46, rng)),
      params: (rng, room) => ({ trim: room.trim, open: false }),
      draw(o) {
        const p = o.p, c = o.color;
        let s = rect(0, 0, 40, 78, hsl(p.trim)) + rect(3.5, 3.5, 33, 74.5, "#08090c");
        if (p.open) {
          return s + rect(3.5, 70, 33, 8, "#1c1a14", { opacity: "0.8" }) + poly([3.5, 3.5, 17, 7, 17, 75, 3.5, 78], hsl(c)) +
            poly([6, 10, 14, 12, 14, 34, 6, 34], "none", { stroke: tone(c, -12), "stroke-width": 1.2 }) + circ(14.5, 43, 1.4, "#d8c27a");
        }
        s += rect(3.5, 3.5, 33, 74.5, hsl(c));
        s += rect(8, 9, 24, 26, "none", { stroke: tone(c, -12), "stroke-width": 1.4 }) + rect(8, 41, 24, 31, "none", { stroke: tone(c, -12), "stroke-width": 1.4 });
        return s + rect(29.5, 41.5, 3, 7, tone(c, -16), { rx: 1 }) + circ(31, 45, 1.9, "#d8c27a");
      },
    },
    desk: {
      zone: "floor", noun: "desk", label: "desk and lamp",
      size: () => [72, 62],
      color: wood,
      params: (rng) => ({ on: rng() < 0.8, lamp: anyHue(30, 46, 34, 44, rng), mug: rng() < 0.7 ? anyHue(40, 56, 46, 58, rng) : null }),
      draw(o) {
        const p = o.p, c = o.color, L = hsl(p.lamp), lx = 15;
        let s = "";
        if (p.on) s += poly([lx - 7, 16, lx + 7, 16, lx + 17, 33, lx - 13, 33], "#ffe3a0", { opacity: "0.28" });
        s += rect(1, 33, 70, 4, tone(c, 8), { rx: 0.8 }) + rect(3, 37, 66, 3, tone(c, -8));
        if (p.on) s += ell(lx + 2, 33.6, 15, 1.4, "#fff0c0", { opacity: "0.55" });
        s += rect(4, 37, 4.5, 25, hsl(c)) + rect(44, 37, 25, 25, hsl(c));
        s += line(44, 45.5, 69, 45.5, tone(c, -16), 0.9) + line(44, 54, 69, 54, tone(c, -16), 0.9);
        for (const y of [41.5, 50, 58]) s += circ(56.5, y, 1, "#ddd0ad");
        s += rect(48, 30.5, 14, 2.5, "#ddd5c4") + rect(49, 28.8, 12, 1.7, "#c9c0ad");
        if (p.mug) s += rect(32, 27.5, 5.5, 5.5, hsl(p.mug), { rx: 0.8 }) + circ(38.2, 30.2, 1.6, "none", { stroke: hsl(p.mug), "stroke-width": 1 });
        s += ell(lx, 32.3, 6, 1.7, L) + line(lx, 32, lx - 4, 22, L, 1.6) + line(lx - 4, 22, lx, 13, L, 1.6);
        s += poly([lx - 5, 9, lx + 5, 9, lx + 8, 16, lx - 8, 16], p.on ? "#f7d985" : L);
        if (p.on) s += ell(lx, 16.4, 4, 1, "#fff6d2");
        return s;
      },
    },
    plant: {
      zone: "floor", noun: "plant", label: "potted plant",
      size: () => [46, 42],
      color: (rng) => hue(8, 32, 40, 52, 42, 52, rng),
      params: (rng) => {
        const leaves = [];
        for (let i = 0, n = 4 + Math.floor(rng() * 4); i < n; i++) leaves.push({ a: r1(-56 + 112 * (i + 0.5) / n + between(-5, 5, rng)), len: r1(between(15, 22, rng)) });
        return { leaf: hue(90, 150, 30, 42, 34, 42, rng), leaves };
      },
      draw(o) {
        const p = o.p, c = o.color;
        let s = "";
        p.leaves.forEach((l, i) => { s += ell(23, 27 - l.len / 2, 3.4, l.len / 2, i % 2 ? hsl(p.leaf) : tone(p.leaf, 8), { transform: "rotate(" + l.a + " 23 27)" }); });
        return s + poly([14, 28, 32, 28, 30, 42, 16, 42], hsl(c)) + rect(13, 26, 20, 3.4, tone(c, 8), { rx: 0.8 });
      },
    },
    chair: {
      zone: "floor", noun: "chair", label: "chair",
      size: () => [30, 46],
      color: (rng) => anyHue(28, 42, 40, 50, rng),
      params: () => ({}),
      draw(o) {
        const c = o.color;
        return rect(3, 0, 4.5, 46, hsl(c), { rx: 1 }) + rect(3, 2, 7, 20, tone(c, 6), { rx: 1.8 }) + rect(23.5, 26, 3.6, 20, hsl(c)) +
          line(6, 38, 25, 38, tone(c, -12), 1.2) + rect(2.5, 22, 26, 4.6, tone(c, 10), { rx: 1 });
      },
    },
    sofa: {
      zone: "floor", noun: "sofa", label: "sofa",
      size: () => [84, 40],
      color: (rng) => anyHue(28, 42, 36, 48, rng),
      params: (rng) => ({ n: rng() < 0.5 ? 2 : 3, pillow: anyHue(45, 58, 52, 62, rng), noPillow: false }),
      draw(o) {
        const p = o.p, c = o.color, w = (66 - (p.n - 1) * 2) / p.n;
        let s = rect(9, 34, 3, 6, "#2a2420") + rect(72, 34, 3, 6, "#2a2420") + rect(5, 3, 74, 22, tone(c, -18), { rx: 5 });
        for (let k = 0; k < p.n; k++) s += rect(9 + k * (w + 2), 6, w, 17, tone(c, 2), { rx: 3 });
        s += rect(5, 22, 74, 12, hsl(c), { rx: 2 });
        for (let k = 1; k < p.n; k++) s += line(8 + k * (w + 2), 23, 8 + k * (w + 2), 33, tone(c, -22), 1.2);
        s += rect(0, 13, 11, 23, tone(c, 4), { rx: 4 }) + rect(73, 13, 11, 23, tone(c, 4), { rx: 4 });
        if (!p.noPillow) s += rect(13, 12, 12, 11, hsl(p.pillow), { rx: 2.5, transform: "rotate(-14 19 17.5)" });
        return s;
      },
    },
    rug: {
      zone: "rug", noun: "rug", label: "rug",
      size: () => [88, 14],
      color: (rng) => anyHue(30, 44, 32, 40, rng),
      params: (rng) => ({ pat: pick(["stripes", "dots", "zigzag"], rng), n: 3 + Math.floor(rng() * 3) }),
      draw(o) {
        const p = o.p, c = o.color, ink = tone(c, 24);
        let s = poly([8, 0, 80, 0, 88, 14, 0, 14], hsl(c)) + poly([11, 2, 77, 2, 83, 12, 5, 12], "none", { stroke: tone(c, 14), "stroke-width": 0.8 });
        if (p.pat === "stripes") for (let k = 1; k <= p.n; k++) { const t = k / (p.n + 1); s += line(11 + t * 66, 3, 6 + t * 76, 11, ink, 1.6); }
        else if (p.pat === "dots") for (let k = 1; k <= p.n; k++) s += ell(8 + 72 * k / (p.n + 1), 7, 2.8, 1.7, ink);
        else {
          const pts = [];
          for (let k = 0; k <= 2 * p.n; k++) pts.push(12 + 64 * k / (2 * p.n), k % 2 ? 4 : 10);
          s += tag("polyline", { points: pts.map(r1).join(" "), fill: "none", stroke: ink, "stroke-width": 1.4, "stroke-linejoin": "round" });
        }
        return s;
      },
    },
    bin: {
      zone: "floor", noun: "bin", label: "waste bin",
      size: () => [24, 24],
      color: (rng) => anyHue(25, 40, 38, 48, rng),
      params: (rng) => ({ over: false, paper: rng() < 0.6 }),
      draw(o) {
        const p = o.p, c = o.color;
        if (p.over) {
          let s = poly([2, 16, 19, 12.5, 19, 24, 2, 24], hsl(c)) + ell(19, 18.3, 2, 5.8, tone(c, -22)) + line(7, 15.5, 7, 23.5, tone(c, -10), 0.7) + line(13, 14.3, 13, 23.5, tone(c, -10), 0.7);
          if (p.paper) s += circ(21.6, 21.6, 2.4, "#ddd6c6");
          return s;
        }
        const s = p.paper ? circ(13.5, 6, 3.2, "#ddd6c6") : "";
        return s + poly([5, 6, 19, 6, 17.5, 24, 6.5, 24], hsl(c)) + rect(4, 4.8, 16, 2.4, tone(c, 12), { rx: 0.8 }) +
          line(9.5, 9, 9.8, 22, tone(c, -10), 0.7) + line(14.5, 9, 14.2, 22, tone(c, -10), 0.7);
      },
    },
    fan: {
      zone: "floor", noun: "fan", label: "standing fan",
      size: () => [28, 62],
      color: (rng) => anyHue(18, 32, 46, 56, rng),
      params: (rng) => ({ blade: r1(between(0, 120, rng)) }),
      draw(o) {
        const p = o.p, c = o.color;
        let s = ell(14, 59.5, 10, 2.5, tone(c, -12)) + rect(12.8, 24, 2.4, 35, tone(c, -4)) + rect(20, 8, 7, 9, tone(c, -8), { rx: 2 });
        s += ell(12, 13, 9, 12, tone(c, 22), { opacity: "0.35" });
        for (let k = 0; k < 3; k++) s += ell(12, 8, 2.6, 4.6, tone(c, 14), { transform: "rotate(" + r1(p.blade + k * 120) + " 12 13)" });
        return s + ell(12, 13, 9, 12, "none", { stroke: hsl(c), "stroke-width": 1.5 }) + circ(12, 13, 2.2, hsl(c)) + rect(20, 55, 3, 2.5, tone(c, -20));
      },
    },
  };
  const WALL = ["window", "picture", "clock", "shelf", "poster", "door"];
  const FLOOR = ["desk", "plant", "chair", "sofa", "rug", "bin", "fan"];

  function xform(o) {
    let t = "translate(" + r1(o.x) + " " + r1(o.y) + ")";
    if (o.rot) t += " rotate(" + o.rot + " " + r1(o.w / 2) + " " + r1(o.h / 2) + ")";
    if (o.s !== 1) t += " scale(" + o.s + ")";
    if (o.flip) t += " translate(" + o.bw + " 0) scale(-1 1)";
    return t;
  }
  const drawObj = (o) => '<g transform="' + xform(o) + '">' + TYPES[o.type].draw(o) + "</g>";

  // The on-screen box of an object (rotation grows it).
  function aabb(o) {
    if (!o.rot) return { x: o.x, y: o.y, w: o.w, h: o.h };
    const a = o.rot * Math.PI / 180, c = Math.abs(Math.cos(a)), s = Math.abs(Math.sin(a));
    const w = o.w * c + o.h * s, h = o.w * s + o.h * c;
    return { x: o.x + o.w / 2 - w / 2, y: o.y + o.h / 2 - h / 2, w, h };
  }
  const overlap = (a, b, gap) => a.x < b.x + b.w + gap && b.x < a.x + a.w + gap && a.y < b.y + b.h + gap && b.y < a.y + a.h + gap;
  const grow = (b, d) => ({ x: b.x - d, y: b.y - d, w: b.w + 2 * d, h: b.h + 2 * d });
  const within = (a, b) => a.x >= b.x && a.y >= b.y && a.x + a.w <= b.x + b.w && a.y + a.h <= b.y + b.h;

  function sizeTo(o, s) {
    o.s = r3(s);
    o.w = r1(o.bw * o.s);
    o.h = r1(o.bh * o.s);
  }

  // ---------- the room ----------
  function backdrop(room) {
    const H = room.H, f = room.floor;
    let s = rect(0, 0, W, H, hsl(room.wall));
    for (let x = 6; x < W; x += 18) s += rect(x, 0, 9, H, "#fff", { opacity: "0.025" });
    s += rect(0, 0, W, 16, "#000", { opacity: "0.16" }) + rect(0, 0, W, 5, "#000", { opacity: "0.18" }) + rect(0, 5, W, 1.6, tone(room.trim, -6));
    s += rect(0, H, W, VH - H, hsl(f));
    const vx = W / 2 + room.vx, vy = H - 150;
    for (let xb = -260; xb <= W + 260; xb += 30) s += line(vx + (xb - vx) * (H - vy) / (VH - vy), H, xb, VH, tone(f, -5), 0.6);
    for (let k = 1; k <= 5; k++) { const y = H + (VH - H) * Math.pow(k / 6, 1.5); s += line(0, y, W, y, tone(f, -4), 0.5); }
    s += rect(0, H, W, 26, "#000", { opacity: "0.14" });
    return s + rect(0, H - 4.5, W, 5, hsl(room.trim)) + rect(0, H + 0.5, W, 1.2, "#000", { opacity: "0.3" });
  }

  // The scene: backdrop plus one group per slot (copies share their original's slot).
  function scene(room, wrap) {
    let s = backdrop(room);
    const art = new Map();
    for (const o of room.objs) if (!o.gone) art.set(o.slot, (art.get(o.slot) || "") + drawObj(o));
    const n = room.objs.filter((o) => !o.copy).length;
    for (let k = 0; k < n; k++) s += wrap(k, art.get(k) || "");
    return s;
  }
  const renderRoom = (room) => scene(room, (k, art) => '<g data-slot="' + k + '">' + art + "</g>");

  function makeObj(type, rng, room) {
    const T = TYPES[type], p = T.params(rng, room), [bw, bh] = T.size(p);
    const o = { slot: -1, type, x: 0, y: 0, w: bw, h: bh, bw, bh, s: 1, color: T.color(rng), flip: false, rot: 0, p };
    if (MIRROR[type]) o.flip = rng() < 0.5;
    return o;
  }

  // Floor objects nearer the camera (lower on screen) are drawn larger.
  const depthScale = (b, lo, hi) => 1 + 0.42 * (b - lo) / (hi - lo);

  function place(o, room, placed, rng) {
    const zone = TYPES[o.type].zone, H = room.H;
    for (let t = 0; t < 300; t++) {
      if (zone === "floor" || zone === "rug") {
        const lo = H + (zone === "rug" ? 34 : 16), hi = 195, b = between(lo, hi, rng);
        sizeTo(o, depthScale(b, lo, hi));
        o.y = r1(b - o.h);
      } else if (zone === "door") {
        sizeTo(o, 1.1);
        o.y = r1(H + 2 - o.h);
      } else {
        sizeTo(o, between(1.05, 1.2, rng));
        o.y = r1(between(TOP, H - 9 - o.h, rng));
      }
      o.x = r1(between(5, W - 5 - o.w, rng));
      if (placed.every((q) => !overlap(aabb(o), aabb(q), 7))) return true;
    }
    return false;
  }

  function makeRoom(rng) {
    for (let attempt = 0; ; attempt++) {
      const wh = Math.floor(rng() * 360);
      const room = {
        H: 114 + Math.floor(rng() * 12), vx: Math.round(between(-40, 40, rng)),
        wall: [wh, Math.round(between(12, 20, rng)), Math.round(between(27, 32, rng))],
        floor: [Math.round(between(15, 40, rng)), Math.round(between(16, 26, rng)), Math.round(between(16, 21, rng))],
        objs: [],
      };
      room.trim = [wh, Math.max(6, room.wall[1] - 6), room.wall[2] + 14];
      const nWall = 3 + (rng() < 0.5 ? 1 : 0), nFloor = 4 + (rng() < 0.45 ? 1 : 0);
      const types = Gamekit.shuffle(WALL.slice(), rng).slice(0, nWall).concat(Gamekit.shuffle(FLOOR.slice(), rng).slice(0, nFloor));
      const objs = types.map((t) => makeObj(t, rng, room)).sort((a, b) => b.bw * b.bh - a.bw * a.bh), placed = [];
      for (const o of objs) if (place(o, room, placed, rng)) placed.push(o);
      if (placed.length < 7 && attempt < 40) continue;
      placed.sort((a, b) => b.w * b.h - a.w * a.h).forEach((o, k) => { o.slot = k; });
      room.objs = placed;
      return room;
    }
  }

  // Every object stays in the frame and in its zone, and nothing overlaps anything else.
  function valid(R) {
    const live = R.objs.filter((o) => !o.gone), boxes = live.map(aabb);
    for (let i = 0; i < live.length; i++) {
      const b = boxes[i], zone = TYPES[live[i].type].zone, bottom = b.y + b.h;
      if (b.x < 1 || b.y < 1 || b.x + b.w > W - 1 || bottom > VH - 1) return false;
      if (zone === "wall" && (bottom > R.H - 4 || b.y < TOP - 2)) return false;
      if (zone === "floor" && bottom < R.H + 12) return false;
      if (zone === "rug" && bottom < R.H + 26) return false;
      for (let j = 0; j < i; j++) if (overlap(b, boxes[j], 2)) return false;
    }
    return true;
  }

  // ---------- oddities ----------
  // Each kind: { kind, tier (1 obvious, 2 clear, 3 subtle), fn(q, R, rng) → reveal text or null }.
  // fn changes q (the object in the room copy R) and must leave R valid.
  const MIRROR = {
    picture: [2, "the picture was mirrored"], desk: [2, "the lamp and drawers had swapped sides"], chair: [2, "the chair was facing the other way"],
    sofa: [2, "the throw pillow was at the other end of the sofa"], fan: [2, "the fan was facing the other way"],
    door: [3, "the door handle was on the other side"], plant: [3, "the plant was mirrored"],
  };
  const COPY = ["clock", "picture", "poster", "plant", "bin", "chair", "fan"];
  const TILT = ["picture", "poster", "shelf"];
  const MOVE = { 1: [56, 130], 2: [22, 34], 3: [7, 10] };
  // How far a recolour moves the largest RGB channel, per tier.
  const RGB_STEP = { 1: [130, 255], 2: [80, 120], 3: [46, 66] };

  function rgbOf(c) {
    const s = c[1] / 100, l = c[2] / 100, a = s * Math.min(l, 1 - l), k = (n) => (n + c[0] / 30) % 12;
    return [0, 8, 4].map((n) => Math.round(255 * (l - a * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1)))));
  }
  const rgbStep = (a, b) => { const x = rgbOf(a), y = rgbOf(b); return Math.max(Math.abs(x[0] - y[0]), Math.abs(x[1] - y[1]), Math.abs(x[2] - y[2])); };

  // A new colour whose step from c falls in [lo, hi]: mostly a hue turn, plus a little lightness
  // for greyish colours; `bold` (tier 1) may also raise the saturation. Null if none fits.
  function recolor(c, [lo, hi], rng, bold) {
    const options = [];
    for (let dh = 12; dh <= 180; dh += 12) for (const dl of [0, -8, 8, -15, 15]) for (const sg of [-1, 1]) {
      const t = [Math.round((c[0] + sg * dh + 360) % 360), bold ? Math.max(c[1], 48) : c[1], clamp(c[2] + dl, 26, 80)], d = rgbStep(c, t);
      if (d >= lo && d <= hi) options.push(t);
    }
    return options.length ? pick(options, rng) : null;
  }
  const SCALE = { 2: [1.3, 0.74], 3: [1.14, 0.88] };
  const TILTS = { 2: [10, 14], 3: [4, 6] };

  function tryAt(q, R, rng, tries, setup) {
    const keep = { x: q.x, y: q.y, s: q.s, w: q.w, h: q.h, rot: q.rot };
    for (let t = 0; t < tries; t++) {
      Object.assign(q, keep);
      const text = setup(t);
      if (text && valid(R)) return text;
    }
    Object.assign(q, keep);
    return null;
  }

  function kindsFor(o) {
    const T = TYPES[o.type], n = T.noun, K = [], add = (kind, tier, fn) => K.push({ kind, tier, fn });
    add("missing", 1, (q) => { q.gone = true; return "the " + n + " was gone"; });
    if (COPY.includes(o.type)) add("extra", 1, (q, R, rng) => {
      const c = clone(q);
      c.copy = true;
      R.objs.push(c);
      const text = tryAt(c, R, rng, 60, () => {
        if (T.zone === "floor") {
          const lo = R.H + 16, hi = 195, b = between(lo, hi, rng);
          sizeTo(c, depthScale(b, lo, hi));
          c.y = r1(b - c.h);
        } else c.y = r1(between(TOP, R.H - 9 - c.h, rng));
        c.x = r1(between(5, W - 5 - c.w, rng));
        return "there was a second " + n;
      });
      if (!text) R.objs.pop();
      return text;
    });
    for (const tier of [1, 2, 3]) add("moved", tier, (q, R, rng) => tryAt(q, R, rng, 40, () => {
      const d = between(MOVE[tier][0], MOVE[tier][1], rng);
      if (T.zone !== "wall" || tier === 1) q.x = r1(q.x + d * sign(rng));
      else { const a = rng() * 2 * Math.PI; q.x = r1(q.x + d * Math.cos(a)); q.y = r1(q.y + d * Math.sin(a)); }
      return "the " + n + " had moved";
    }));
    if (o.type !== "window" && o.type !== "shelf") for (const tier of [1, 2, 3]) add("recolor", tier, (q, R, rng) => {
      const c = recolor(q.color, RGB_STEP[tier], rng, tier === 1);
      if (!c) return null;
      q.color = c;
      return "the " + n + " was a different colour";
    });
    if (MIRROR[o.type]) add("mirrored", MIRROR[o.type][0], (q) => { q.flip = !q.flip; return MIRROR[o.type][1]; });
    if (o.type !== "door") for (const tier of [2, 3]) add("resized", tier, (q, R, rng) => {
      const order = rng() < 0.5 ? [0, 1] : [1, 0];
      return tryAt(q, R, rng, 2, (t) => {
        const f = SCALE[tier][order[t]], cx = q.x + q.w / 2, cy = q.y + q.h / 2, by = q.y + q.h;
        sizeTo(q, q.s * f);
        q.x = r1(cx - q.w / 2);
        q.y = r1(T.zone === "wall" ? cy - q.h / 2 : by - q.h);
        return "the " + n + " was " + (f > 1 ? "bigger" : "smaller");
      });
    });
    if (TILT.includes(o.type)) for (const tier of [2, 3]) add("tilted", tier, (q, R, rng) => tryAt(q, R, rng, 2, () => {
      q.rot = r1(sign(rng) * between(TILTS[tier][0], TILTS[tier][1], rng));
      return "the " + n + " was crooked";
    }));
    const p = o.p;
    switch (o.type) {
      case "clock":
        add("spin", 1, (q) => { q.p.spin = true; return "the clock was running backwards"; });
        add("time", 2, (q, R, rng) => {
          q.p.hh = (q.p.hh + 2 + Math.floor(rng() * 4)) % 12 + 1;
          q.p.mm = (q.p.mm + 5 * (4 + Math.floor(rng() * 4))) % 60;
          return "the clock showed a different time";
        });
        add("time", 3, (q, R, rng) => {
          const m = ((q.p.hh % 12) * 60 + q.p.mm + sign(rng) * 5 * (3 + Math.floor(rng() * 3)) + 720) % 720;
          q.p.hh = Math.floor(m / 60) || 12;
          q.p.mm = m % 60;
          return "the clock showed a different time";
        });
        break;
      case "desk":
        add("lamp", 1, (q) => { q.p.on = !q.p.on; return q.p.on ? "the lamp was on" : "the lamp was off"; });
        if (p.mug) add("mug", 3, (q) => { q.p.mug = null; return "the mug on the desk was gone"; });
        break;
      case "window":
        add("figure", 1, (q) => { q.p.figure = q.p.moon.fx < 0.5 ? 0.72 : 0.28; return "someone was looking in through the window"; });
        add("moon2", 2, (q) => {
          const m = q.p.moon, fx = Math.abs(1 - 2 * m.fx) < 0.3 ? (m.fx < 0.5 ? m.fx + 0.42 : m.fx - 0.42) : 1 - m.fx;
          q.p.moon2 = { fx: r3(fx), fy: r3(m.fy + 0.08), r: r1(m.r * 0.8) };
          return "there were two moons";
        });
        add("panes", 2, (q, R, rng) => {
          if (rng() < 0.5) q.p.rows = 3 - q.p.rows;
          else q.p.cols = q.p.cols === 3 ? pick([2, 4], rng) : 3;
          return "the window had a different number of panes";
        });
        add("phase", 3, (q) => { q.p.phase = q.p.phase === "full" ? "crescent" : "full"; return "the moon had changed shape"; });
        break;
      case "shelf":
        if (p.books.length >= 4) add("book-", 2, (q, R, rng) => { q.p.books.splice(1 + Math.floor(rng() * (q.p.books.length - 2)), 1); return "one book was missing"; });
        add("book+", 2, (q, R, rng) => {
          const b = q.p.books[q.p.books.length - 1], x = r1(b.x + b.w + 0.8), w = r1(between(4.6, 6.5, rng));
          if (x + w > (q.p.vase ? 51.5 : q.bw - 5)) return null;
          q.p.books.push({ x, w, h: r1(between(14, 22, rng)), c: anyHue(36, 52, 38, 56, rng) });
          return "there was an extra book";
        });
        add("bookcolor", 3, (q, R, rng) => {
          const b = pick(q.p.books, rng), c = recolor(b.c, [70, 120], rng, false);
          if (!c) return null;
          b.c = c;
          return "one book was a different colour";
        });
        if (p.vase) add("vase", 2, (q) => { q.p.vase = null; return "the vase on the shelf was gone"; });
        break;
      case "plant":
        for (const [tier, d] of [[2, 2], [3, 1]]) add("leaves", tier, (q, R, rng) => {
          const L = q.p.leaves, more = L.length + d <= 8 && (L.length - d < 3 || rng() < 0.5);
          for (let k = 0; k < d; k++) {
            if (more) {
              const angles = [-62].concat(L.map((l) => l.a), [62]);
              let at = 0, gap = 0;
              for (let i = 0; i + 1 < angles.length; i++) if (angles[i + 1] - angles[i] > gap) { gap = angles[i + 1] - angles[i]; at = i; }
              L.splice(at, 0, { a: r1((angles[at] + angles[at + 1]) / 2), len: r1(between(16, 21, rng)) });
            } else L.splice(Math.floor(rng() * L.length), 1);
          }
          return "the plant had " + (more ? "more" : "fewer") + " leaves";
        });
        break;
      case "poster":
        add("word", 2, (q, R, rng) => {
          const old = q.p.word;
          let w = word(rng);
          while (w[0] === old[0] || w === old) w = word(rng);
          q.p.word = w;
          return "the poster read " + w + ", not " + old;
        });
        add("letter", 3, (q, R, rng) => {
          const old = q.p.word, i = Math.floor(rng() * old.length), set = i % 2 ? VOW : CONS;
          let ch = pick(set, rng);
          while (ch === old[i]) ch = pick(set, rng);
          q.p.word = old.slice(0, i) + ch + old.slice(i + 1);
          return "the poster read " + q.p.word + ", not " + old;
        });
        add("shape", 2, (q, R, rng) => {
          let s = q.p.shape;
          while (s === q.p.shape) s = pick(["circle", "tri", "stripes", "diamond"], rng);
          q.p.shape = s;
          return "the poster had a different picture";
        });
        break;
      case "picture":
        add("motif", 2, (q, R, rng) => {
          let m = q.p.motif;
          while (m === q.p.motif) m = pick(MOTIFS, rng);
          q.p.motif = m;
          return "the picture showed something else";
        });
        break;
      case "door":
        add("open", 1, (q) => { q.p.open = true; return "the door was open"; });
        break;
      case "rug": {
        const noun = { stripes: "stripe", dots: "dot", zigzag: "zigzag" }[p.pat];
        add("pattern", 2, (q, R, rng) => {
          let pat = q.p.pat;
          while (pat === q.p.pat) pat = pick(["stripes", "dots", "zigzag"], rng);
          q.p.pat = pat;
          return "the rug had a different pattern";
        });
        add("count", 3, (q, R, rng) => {
          const more = q.p.n < 3 || (q.p.n < 6 && rng() < 0.5);
          q.p.n += more ? 1 : -1;
          return "the rug had " + (more ? "an extra " + noun : "one " + noun + " fewer");
        });
        break;
      }
      case "sofa":
        add("cushions", 2, (q) => { q.p.n = 5 - q.p.n; return "the sofa had a different number of cushions"; });
        if (!p.noPillow) {
          add("pillow", 2, (q) => { q.p.noPillow = true; return "the throw pillow was gone"; });
          add("pillowcolor", 3, (q, R, rng) => { const c = recolor(q.p.pillow, [70, 120], rng, false); if (!c) return null; q.p.pillow = c; return "the throw pillow was a different colour"; });
        }
        break;
      case "bin":
        add("over", 1, (q) => { q.p.over = true; return "the bin had been knocked over"; });
        add("paper", 3, (q) => { q.p.paper = !q.p.paper; return q.p.paper ? "there was paper in the bin" : "the paper in the bin was gone"; });
        break;
      case "fan":
        add("blades", 3, (q) => { q.p.blade = r1((q.p.blade + 60) % 120); return "the fan blades had turned"; });
        break;
    }
    return K;
  }

  function weightedTier(tiers, rng) {
    let total = 0;
    for (const [, w] of tiers) total += w;
    let x = rng() * total;
    for (const [t, w] of tiers) { if ((x -= w) < 0) return t; }
    return tiers[tiers.length - 1][0];
  }

  // One oddity of the level's (weighted) tier on any slot not in `avoid`; falls back to an easier tier.
  function makeOdd(room, lv, rng, avoid, base) {
    for (let tier = weightedTier(lv.tiers, rng); tier >= 1; tier--) {
      const slots = Gamekit.shuffle(room.objs.map((o) => o.slot).filter((k) => !avoid.includes(k)), rng);
      for (const k of slots) {
        for (const c of Gamekit.shuffle(kindsFor(room.objs[k]).filter((x) => x.tier === tier), rng)) {
          const R = clone(room), text = c.fn(R.objs[k], R, rng);
          if (!text || !valid(R) || renderRoom(R) === base) continue;
          return { slot: k, kind: c.kind, tier, text, room: R };
        }
      }
    }
    return null;
  }

  function makeRounds(room, lv, rng) {
    const base = renderRoom(room), rounds = [];
    let last = -1;
    for (let b = 0; b < ROUNDS; b += BLOCK) {
      const mask = Gamekit.shuffle(Array.from({ length: BLOCK }, (_, i) => i < ODD_PER_BLOCK), rng);
      for (const odd of mask) {
        const r = { dt: 11 + Math.floor(rng() * 13), odd: odd ? makeOdd(room, lv, rng, [last], base) : null };
        if (r.odd) last = r.odd.slot;
        rounds.push(r);
      }
    }
    // Rounds wrap around after the last one, so the last oddity mustn't repeat the first one's object.
    const odds = rounds.filter((r) => r.odd);
    if (odds.length > 2 && odds[odds.length - 1].odd.slot === odds[0].odd.slot) {
      odds[odds.length - 1].odd = makeOdd(room, lv, rng, [odds[0].odd.slot, odds[odds.length - 2].odd.slot], base);
    }
    return rounds;
  }

  function generate(level, seed) {
    const lv = LEVELS[level] || LEVELS.medium, rng = Gamekit.mulberry32(seed);
    const room = makeRoom(rng), rounds = makeRounds(room, lv, rng);
    return { level, goal: lv.goal, peeks: lv.peeks, pad: lv.pad, cam: 1 + Math.floor(rng() * 12), start: 23 * 60 + 5 + Math.floor(rng() * 90), room, rounds };
  }

  const roomAt = (P, i) => { const r = P.rounds[((i % P.rounds.length) + P.rounds.length) % P.rounds.length]; return r.odd ? r.odd.room : P.room; };

  // ---------- page ----------
  const $ = (id) => document.getElementById(id);
  const boardEl = $("board"), viewEl = $("view"), peekEl = $("peek"), camEl = $("cam"), tagEl = $("tag"), statusEl = $("status");
  const startBtn = $("start-btn"), clearBtn = $("clear-btn"), peekBtn = $("peek-btn"), streakEl = $("streak"), peeksEl = $("peeks");
  const TAGS = { baseline: "BASELINE", round: "LIVE", confirm: "LIVE", cut: "LIVE", reveal: "REVIEW", won: "SHIFT OVER" };
  let P = null, won = false, round = 0, streak = 0, misses = 0, peeksLeft = 0, phase = "baseline", peeking = false, ticket = 0, clockMin = 0;

  const svgOf = (inner) => '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + W + " " + VH + '" focusable="false">' + inner + "</svg>";
  const pad2 = (n) => String(n).padStart(2, "0");
  function fmtClock(m) {
    m = ((m % 1440) + 1440) % 1440;
    const h = Math.floor(m / 60);
    return pad2(h % 12 || 12) + ":" + pad2(m % 60) + (h < 12 ? " AM" : " PM");
  }
  const camText = (m) => "CAM " + pad2(P.cam) + " · " + fmtClock(m);

  function later(fn, ms) {
    const t = ticket;
    setTimeout(() => { if (t === ticket) fn(); }, ms);
  }

  function say(main, cls, rest) {
    const sp = document.createElement("span");
    sp.className = cls;
    sp.textContent = main;
    statusEl.textContent = "";
    statusEl.append(sp, rest || "");
  }

  function meta() {
    streakEl.textContent = "Streak " + streak + "/" + P.goal;
    peeksEl.textContent = P.peeks < 0 ? "peeks: unlimited" : P.peeks === 0 ? "no peeks" : "peeks left: " + peeksLeft;
    peekBtn.disabled = P.peeks > 0 && peeksLeft <= 0 && !peeking;
  }

  function setPhase(ph) {
    phase = ph;
    stopPeek();
    boardEl.classList.toggle("live", ph === "round");
    boardEl.classList.toggle("review", ph === "reveal");
    const playing = ph !== "baseline" && ph !== "won";
    startBtn.hidden = ph !== "baseline";
    clearBtn.hidden = !playing;
    peekBtn.hidden = !playing || P.peeks === 0;
    tagEl.textContent = TAGS[ph];
  }

  // The live feed: each slot holds its drawing plus transparent hit areas over where the object
  // is now and where it was in the baseline, so a missing or moved thing can be tapped either way.
  function boardScene(R, marks) {
    const base = P.room.objs;
    return scene(R, (k, art) => {
      const b0 = grow(aabb(base[k]), P.pad), hits = [b0];
      for (const o of R.objs) if (o.slot === k && !o.gone) { const b = grow(aabb(o), P.pad); if (!within(b, b0)) hits.push(b); }
      return '<g class="slk-slot" data-slot="' + k + '" tabindex="-1" role="button" aria-label="' + TYPES[base[k].type].label + '"><g class="slk-art">' + art + "</g>" +
        hits.map((b, i) => rect(b.x, b.y, b.w, b.h, "transparent", { class: i ? "slk-hit alt" : "slk-hit main", rx: 3 })).join("") + "</g>";
    }) + (marks || "");
  }

  function outline(b, color) {
    return rect(b.x, b.y, b.w, b.h, "none", { stroke: color, "stroke-width": 1.8, "stroke-dasharray": "5 3", rx: 3 });
  }
  function marks(odd, tapped, color) {
    let s = "";
    if (odd) {
      const k = odd.slot, b0 = grow(aabb(P.room.objs[k]), 3), boxes = [b0];
      if (odd.kind === "missing") s += '<g opacity="0.45">' + drawObj(P.room.objs[k]) + "</g>";
      for (const o of odd.room.objs) if (o.slot === k && !o.gone) { const b = grow(aabb(o), 3); if (!within(b, b0)) boxes.push(b); }
      for (const b of boxes) s += outline(b, color);
    }
    if (tapped >= 0 && (!odd || tapped !== odd.slot)) s += outline(grow(aabb(P.room.objs[tapped]), 3), "#ff6b6b");
    return '<g class="slk-marks">' + s + "</g>";
  }

  function show(R, mk) { viewEl.innerHTML = svgOf(boardScene(R, mk)); }

  function start(p) {
    P = p;
    ticket++;
    won = false; round = 0; streak = 0; misses = 0; peeksLeft = P.peeks; clockMin = P.start;
    boardEl.classList.remove("cut");
    peekEl.innerHTML = svgOf(renderRoom(P.room));
    setPhase("baseline");
    show(P.room);
    camEl.textContent = camText(clockMin);
    meta();
  }

  function startShift() {
    if (!P || phase !== "baseline") return;
    say("Shift started.", "hot", " Tap anything that changed, or press All clear.");
    round = -1;
    next();
    clearBtn.focus();
  }

  function next() {
    round++;
    clockMin += P.rounds[round % P.rounds.length].dt;
    camEl.textContent = camText(clockMin);
    if (REDUCED) { live(); return; }
    setPhase("cut");
    boardEl.classList.add("cut");
    later(() => { boardEl.classList.remove("cut"); live(); }, 500);
  }

  function live() {
    setPhase("round");
    show(roomAt(P, round));
  }

  // k is the reported slot, or -1 for All clear.
  function answer(k) {
    if (!P || phase !== "round" || won) return;
    const odd = P.rounds[round % P.rounds.length].odd, right = odd ? k === odd.slot : k < 0;
    if (!right) {
      streak = 0;
      misses++;
      meta();
      setPhase("reveal");
      show(odd ? odd.room : P.room, marks(odd, k, "#f5c542"));
      say(odd ? "Missed it: " + odd.text + "." : "Nothing had changed.", "bad", " Streak reset to 0.");
      later(next, 2800);
      return;
    }
    streak++;
    meta();
    if (streak >= P.goal) { finish(odd); return; }
    if (odd) {
      say("Good catch: " + odd.text + ".", "ok", " Streak " + streak + "/" + P.goal + ".");
      setPhase("confirm");
      show(odd.room, marks(odd, -1, "#8affc1"));
      later(next, 450);
    } else {
      say("All clear, correct.", "ok", " Streak " + streak + "/" + P.goal + ".");
      next();
    }
  }

  function finish(odd) {
    won = true;
    setPhase("won");
    show(odd ? odd.room : P.room, odd ? marks(odd, -1, "#8affc1") : "");
    const end = Math.max(clockMin, SHIFT_END);
    camEl.textContent = camText(end);
    page.win((t) => "Shift over at " + fmtClock(end) + ". " +
      (misses ? "Report filed in " + t + " with " + misses + (misses === 1 ? " miss." : " misses.") : "Clean report in " + t + "."));
  }

  // Peek: hold the button to see the baseline (keyboard: press to show, press again to hide).
  function startPeek() {
    if (peeking || !P || phase !== "round" || (P.peeks >= 0 && peeksLeft <= 0)) return;
    if (P.peeks > 0) peeksLeft--;
    peeking = true;
    peekEl.hidden = false;
    peekBtn.setAttribute("aria-pressed", "true");
    tagEl.textContent = "BASELINE";
    meta();
  }
  function stopPeek() {
    if (!peeking) return;
    peeking = false;
    peekEl.hidden = true;
    peekBtn.setAttribute("aria-pressed", "false");
    tagEl.textContent = TAGS[phase];
    if (P) meta();
  }
  peekBtn.addEventListener("pointerdown", (e) => {
    if (e.button) return;
    try { peekBtn.setPointerCapture(e.pointerId); } catch (err) { /* pointer already gone */ }
    startPeek();
  });
  for (const ev of ["pointerup", "pointercancel", "lostpointercapture"]) peekBtn.addEventListener(ev, stopPeek);
  peekBtn.addEventListener("click", (e) => { if (e.detail === 0) { if (peeking) stopPeek(); else startPeek(); } });
  peekBtn.addEventListener("contextmenu", (e) => e.preventDefault());

  startBtn.addEventListener("click", startShift);
  clearBtn.addEventListener("click", () => answer(-1));
  boardEl.addEventListener("click", (e) => {
    const s = e.target.closest && e.target.closest(".slk-slot");
    if (!s) return;
    if (phase === "baseline") say("Study the room,", "hot", " then press Start shift.");
    else answer(+s.dataset.slot);
  });
  Gamekit.gridKeys(boardEl, {
    selector: ".slk-slot",
    onActivate: (el) => { if (phase === "baseline") say("Study the room,", "hot", " then press Start shift."); else answer(+el.dataset.slot); },
  });
  document.addEventListener("keydown", (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey || document.querySelector(".man-backdrop")) return;
    if ((e.key === "c" || e.key === "C") && phase === "round") { e.preventDefault(); answer(-1); }
  });

  const page = Gamekit.puzzlePage({
    id: "second-look",
    status: "This is the room as it should be. Study it.",
    generate,
    start,
  });
  window.addEventListener("load", () => Manpage.autoOpen("second-look"));
})();
