(function () {
  "use strict";

  const DIFFS = {
    easy:   { n: 8,  grade: "basic" },
    medium: { n: 9,  grade: "deduce" },
    hard:   { n: 10, grade: "deep" },
  };
  const STARS = 2;

  // ---------- generator + solver (no DOM) ----------
  // Cells are r * n + c. region[i] is 0..n-1. Solver values: -1 unknown, 0 no star, 1 star.

  function neighbours8(n, i) {
    const r = Math.floor(i / n), c = i % n, out = [];
    for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
      if (!dr && !dc) continue;
      const rr = r + dr, cc = c + dc;
      if (rr >= 0 && cc >= 0 && rr < n && cc < n) out.push(rr * n + cc);
    }
    return out;
  }

  function buildPuzzle(n, region) {
    const units = [];
    for (let r = 0; r < n; r++) units.push(Array.from({ length: n }, (_, c) => r * n + c));
    for (let c = 0; c < n; c++) units.push(Array.from({ length: n }, (_, r) => r * n + c));
    for (let g = 0; g < n; g++) units.push([]);
    for (let i = 0; i < n * n; i++) units[2 * n + region[i]].push(i);
    const near = Array.from({ length: n * n }, (_, i) => neighbours8(n, i));
    return { n, region: Int8Array.from(region), units, near };
  }

  // Flat typed copies of the units and neighbour lists, scratch buffers for deduce, and the
  // propagator, built once per puzzle and kept off P so cached boards keep their shape.
  const TABLES = new WeakMap();
  function tables(P) {
    let T = TABLES.get(P);
    if (T) return T;
    const N = P.n * P.n, U = P.units.length;
    const uStart = new Int16Array(U + 1), uCells = new Int16Array(3 * N), cellUnits = new Int16Array(3 * N), seen = new Uint8Array(N);
    let p = 0;
    for (let u = 0; u < U; u++) {
      uStart[u] = p;
      for (const i of P.units[u]) { uCells[p++] = i; cellUnits[3 * i + seen[i]++] = u; }
    }
    uStart[U] = p;
    const nStart = new Int16Array(N + 1), nCells = [];
    for (let i = 0; i < N; i++) { nStart[i] = nCells.length; for (const j of P.near[i]) nCells.push(j); }
    nStart[N] = nCells.length;
    const row = new Int8Array(N), col = new Int8Array(N);
    for (let i = 0; i < N; i++) { row[i] = Math.floor(i / P.n); col[i] = i % P.n; }
    T = {
      n: P.n, N, U, uStart, uCells, cellUnits, nStart, nCells: Int16Array.from(nCells), row, col,
      hits: new Int16Array(N), seen: new Int32Array(N), stamp: 0, cand: new Int16Array(N), occ: new Int16Array(N), touched: new Int16Array(N),
      lo: new Int8Array(P.n), hi: new Int8Array(P.n), inside: new Uint8Array(P.n),
    };
    T.settle = propagator(T);
    TABLES.set(P, T);
    return T;
  }

  // Forced cells to a fixpoint, incrementally. count[u] packs unit u's unknown cells (low 7 bits)
  // and its stars (the bits above). Setting a cell queues its three units for a recheck (once
  // each until checked) and, for a star, its neighbours to be emptied. The rules only ever add
  // information, so this reaches the same fixpoint, or the same contradiction, as rescanning the
  // whole grid until nothing changes.
  function propagator(T) {
    const { N, U, uStart, uCells, cellUnits, nStart, nCells } = T;
    const count = new Int16Array(U), queued = new Uint8Array(U), unitQ = new Int16Array(U + 3 * N);
    const starQ = new Int16Array(N);
    let v = null, sh = 0, st = 0, uh = 0, ut = 0;

    function set(i, val) {
      v[i] = val;
      const d = val ? 127 : -1;
      for (let a = 3 * i; a < 3 * i + 3; a++) {
        const u = cellUnits[a];
        count[u] += d;
        if (!queued[u]) { queued[u] = 1; unitQ[ut++] = u; }
      }
      if (val) starQ[st++] = i;
    }

    function fail() {
      while (uh < ut) queued[unitQ[uh++]] = 0;
      return false;
    }

    function drain() {
      for (;;) {
        if (sh < st) {
          const i = starQ[sh++];
          for (let p = nStart[i], e = nStart[i + 1]; p < e; p++) {
            const j = nCells[p];
            if (v[j] === 1) return fail();
            if (v[j] < 0) set(j, 0);
          }
        } else if (uh < ut) {
          const u = unitQ[uh++], s = count[u] >> 7, k = count[u] & 127;
          queued[u] = 0;
          if (s > STARS || s + k < STARS) return fail();
          if (k && (s === STARS || s + k === STARS)) {
            const val = s === STARS ? 0 : 1;
            for (let p = uStart[u], e = uStart[u + 1]; p < e; p++) if (v[uCells[p]] < 0) set(uCells[p], val);
          }
        } else return true;
      }
    }

    // Counts board b from scratch and propagates; false on contradiction.
    function settle(b) {
      v = b;
      sh = st = uh = ut = 0;
      count.fill(0);
      for (let i = 0; i < N; i++) {
        const d = v[i] < 0 ? 1 : v[i] ? 128 : 0;
        for (let a = 3 * i; a < 3 * i + 3; a++) count[cellUnits[a]] += d;
        if (v[i] === 1) starQ[st++] = i;
      }
      for (let u = 0; u < U; u++) { queued[u] = 1; unitQ[ut++] = u; }
      return drain();
    }

    return settle;
  }

  // Applies forced cells to a fixpoint; false on contradiction.
  function propagate(P, v) { return tables(P).settle(v); }

  function fresh(P) { return new Int8Array(P.n * P.n).fill(-1); }
  function complete(v) { return !v.includes(-1); }

  // The usual human techniques on top of counting: (1) for each row/column/region, cells
  // that every remaining way of placing its stars rules out are empty, and cells in every
  // way are stars; (2) if k regions fit entirely inside k consecutive rows (or columns),
  // they take all of those rows' stars, so the rest of those rows is empty.
  // Per way, `seen` stamps the cells it rules out so each counts once in `hits`; a cell ruled
  // out by every way has hits equal to the number of ways. lo/hi hold each region's first and
  // last row (or column) over the cells not yet marked empty.
  function deduce(P, v) {
    const T = tables(P), n = P.n, { uStart, uCells, nStart, nCells, hits, seen, cand, touched, lo, hi, inside } = T;
    for (;;) {
      if (!propagate(P, v)) return false;
      let changed = false;
      for (let u = 0; u < T.U; u++) {
        let s = 0, nc = 0;
        for (let p = uStart[u], e = uStart[u + 1]; p < e; p++) {
          const i = uCells[p];
          if (v[i] === 1) s++; else if (v[i] < 0) cand[nc++] = i;
        }
        const need = STARS - s, pairs = need !== 1;
        if (!need) continue;
        let ways = 0, nt = 0;
        const occ = T.occ;
        for (let x = 0; x < nc; x++) occ[x] = 0;
        for (let x = 0; x < nc; x++) for (let y = pairs ? x + 1 : x; y < (pairs ? nc : x + 1); y++) {
          const a = cand[x], b = cand[y];
          if (pairs) {
            let near = false;
            for (let p = nStart[a], e = nStart[a + 1]; p < e && !near; p++) if (nCells[p] === b) near = true;
            if (near) continue;
          }
          ways++;
          occ[x]++;
          if (pairs) occ[y]++;
          const stamp = ++T.stamp;
          for (let w = 0; w < (pairs ? 2 : 1); w++) {
            const c = w ? b : a;
            for (let p = nStart[c], e = nStart[c + 1]; p < e; p++) {
              const j = nCells[p];
              if (v[j] < 0 && seen[j] !== stamp) { seen[j] = stamp; if (!hits[j]++) touched[nt++] = j; }
            }
          }
          for (let z = 0; z < nc; z++) {
            const j = cand[z];
            if (j !== a && j !== b && seen[j] !== stamp) { seen[j] = stamp; if (!hits[j]++) touched[nt++] = j; }
          }
        }
        if (!ways) { for (let t = 0; t < nt; t++) hits[touched[t]] = 0; return false; }
        for (let t = 0; t < nt; t++) {
          const j = touched[t];
          if (hits[j] === ways && v[j] < 0) { v[j] = 0; changed = true; }
          hits[j] = 0;
        }
        for (let x = 0; x < nc; x++) if (occ[x] === ways && v[cand[x]] < 0) { v[cand[x]] = 1; changed = true; }
      }
      for (const byRow of [true, false]) {
        const line = byRow ? T.row : T.col;
        for (let g = 0; g < n; g++) span(T, v, line, g);
        for (let k = 1; k < n; k++) for (let a = 0; a + k <= n; a++) {
          let count = 0;
          for (let g = 0; g < n; g++) { inside[g] = lo[g] >= a && hi[g] < a + k ? 1 : 0; count += inside[g]; }
          if (count > k) return false;
          if (count < k) continue;
          let dirty = 0;
          for (let x = a; x < a + k; x++) for (let y = 0; y < n; y++) {
            const i = byRow ? x * n + y : y * n + x;
            if (v[i] < 0 && !inside[P.region[i]]) { v[i] = 0; changed = true; dirty |= 1 << P.region[i]; }
          }
          for (let g = 0; dirty; g++, dirty >>= 1) if (dirty & 1) span(T, v, line, g);
        }
      }
      if (!changed) return true;
    }
  }

  // First and last line of region g over its cells not marked empty.
  function span(T, v, line, g) {
    const u = 2 * T.n + g;
    let a = 127, b = -128;
    for (let p = T.uStart[u], e = T.uStart[u + 1]; p < e; p++) {
      const i = T.uCells[p];
      if (v[i]) { if (line[i] < a) a = line[i]; if (line[i] > b) b = line[i]; }
    }
    T.lo[g] = a;
    T.hi[g] = b;
  }

  function basicSolve(P) { const v = fresh(P); return deduce(P, v) && complete(v); }

  // Those techniques plus single-cell probing ("if a star went here…"), no guessing.
  function logicSolve(P) {
    const v = fresh(P);
    if (!deduce(P, v)) return false;
    let progress = true;
    while (progress && !complete(v)) {
      progress = false;
      for (let i = 0; i < v.length; i++) {
        if (v[i] !== -1) continue;
        for (const guess of [1, 0]) {
          const t = v.slice();
          t[i] = guess;
          if (!deduce(P, t)) {
            v[i] = 1 - guess;
            if (!deduce(P, v)) return false;
            progress = true;
            break;
          }
        }
      }
    }
    return complete(v);
  }

  const POP = new Uint8Array(1 << 16);
  for (let m = 1; m < POP.length; m++) POP[m] = POP[m & (m - 1)] + 1;
  const low = (m) => 31 - Math.clz32(m & -m);
  const high = (m) => 31 - Math.clz32(m);

  // The same counting rules on bitmasks, for the search. A board is an Int32Array of 48: word r
  // is row r (its stars as bits 0..15, bit c = column c, and its known cells as bits 16..31),
  // word COL + c the same for column c (bit r = row r), and word REG + g region g's star count
  // plus 256 times its known-cell count. Setting a cell marks its row, column and region dirty
  // (bits of dirtyR, dirtyC, dirtyG) and queues a new star so its neighbours get emptied; dirty
  // units are rechecked until none is left. The search state lives here rather than in
  // per-puzzle closures so the engine compiles these functions once; findSolutions points it
  // at the puzzle being solved.
  const COL = 16, REG = 32, STACK = [], STARQ = new Int16Array(256);
  let bn = 0, bFull = 0, bRegion = null, bSize = null, bRows = null, bNear = null, bRow = null, bCol = null;
  let bb = null, nq = 0, dirtyR = 0, dirtyC = 0, dirtyG = 0;

  // Per puzzle: region sizes, each region's cells as a mask per row, the neighbour mask of each
  // column (itself and the columns either side), and each cell's row and column.
  const BITS = new WeakMap();
  function bitTables(P) {
    if (BITS.has(P)) return BITS.get(P);
    const n = P.n, N = n * n, full = (1 << n) - 1;
    const size = new Int16Array(n), rows = new Int16Array(n * n), near = new Int16Array(n), row = new Int8Array(N), col = new Int8Array(N);
    for (let i = 0; i < N; i++) {
      row[i] = Math.floor(i / n);
      col[i] = i % n;
      size[P.region[i]]++;
      rows[P.region[i] * n + row[i]] |= 1 << col[i];
    }
    for (let c = 0; c < n; c++) near[c] = ((7 << c) >> 1) & full;
    const B = { n, full, region: P.region, size, rows, near, row, col };
    BITS.set(P, B);
    return B;
  }

  function setBit(r, c, val) {
    const g = bRegion[r * bn + c];
    bb[r] |= (0x10000 | val) << c;
    bb[COL + c] |= (0x10000 | val) << r;
    bb[REG + g] += 256 + val;
    if (val) STARQ[nq++] = r * bn + c;
    dirtyR |= 1 << r;
    dirtyC |= 1 << c;
    dirtyG |= 1 << g;
  }

  function settleBits() {
    for (;;) {
      if (nq) {
        const i = STARQ[--nq], r = bRow[i], c = bCol[i];
        for (let rr = r > 0 ? r - 1 : 0, re = r < bn - 1 ? r + 1 : r; rr <= re; rr++) {
          const m = rr === r ? bNear[c] & ~(1 << c) : bNear[c], w = bb[rr];
          if (w & m) return false;
          for (let f = m & ~(w >>> 16); f; f &= f - 1) setBit(rr, low(f), 0);
        }
      } else if (dirtyR) {
        const r = low(dirtyR), w = bb[r], f = bFull & ~(w >>> 16), s = POP[w & 0xffff], k = POP[f];
        dirtyR &= dirtyR - 1;
        if (s > STARS || s + k < STARS) return false;
        if (k && (s === STARS || s + k === STARS)) for (let m = f, val = s === STARS ? 0 : 1; m; m &= m - 1) setBit(r, low(m), val);
      } else if (dirtyC) {
        const c = low(dirtyC), w = bb[COL + c], f = bFull & ~(w >>> 16), s = POP[w & 0xffff], k = POP[f];
        dirtyC &= dirtyC - 1;
        if (s > STARS || s + k < STARS) return false;
        if (k && (s === STARS || s + k === STARS)) for (let m = f, val = s === STARS ? 0 : 1; m; m &= m - 1) setBit(low(m), c, val);
      } else if (dirtyG) {
        const g = low(dirtyG), w = bb[REG + g], s = w & 255, k = bSize[g] - (w >> 8);
        dirtyG &= dirtyG - 1;
        if (s > STARS || s + k < STARS) return false;
        if (k && (s === STARS || s + k === STARS)) {
          const val = s === STARS ? 0 : 1;
          for (let r = 0; r < bn; r++) for (let m = bRows[g * bn + r] & ~(bb[r] >>> 16); m; m &= m - 1) setBit(r, low(m), val);
        }
      } else return true;
    }
  }

  // The cell to branch on: the last unknown cell of the first unit (rows, then columns, then
  // regions) with the fewest unknowns, cells in index order. After propagation no unit has
  // exactly one unknown cell (it would be forced), so the first unit with two is the answer.
  function pickBit() {
    const n = bn;
    let best = -1, bestK = 128;
    for (let r = 0; r < n && bestK > 2; r++) { const k = n - POP[bb[r] >>> 16]; if (k && k < bestK) { bestK = k; best = r; } }
    for (let c = 0; c < n && bestK > 2; c++) { const k = n - POP[bb[COL + c] >>> 16]; if (k && k < bestK) { bestK = k; best = n + c; } }
    for (let g = 0; g < n && bestK > 2; g++) { const k = bSize[g] - (bb[REG + g] >> 8); if (k && k < bestK) { bestK = k; best = 2 * n + g; } }
    if (best < 0) return -1;
    if (best < n) return best * n + high(bFull & ~(bb[best] >>> 16));
    if (best < 2 * n) return high(bFull & ~(bb[COL + best - n] >>> 16)) * n + best - n;
    const g = best - 2 * n;
    for (let r = n - 1; ; r--) { const m = bRows[g * n + r] & ~(bb[r] >>> 16); if (m) return r * n + high(m); }
  }

  // Up to `limit` solutions; `complete: false` if the node budget ran out first. Propagates, then
  // branches on pickBit's cell, star first; STACK[d] is the board at depth d.
  function findSolutions(P, limit, budget) {
    const B = bitTables(P), N = B.n * B.n, sols = [];
    let ok = true;
    bn = B.n; bFull = B.full; bRegion = B.region; bSize = B.size; bRows = B.rows; bNear = B.near; bRow = B.row; bCol = B.col;
    (function search(depth, i, val) {
      if (sols.length >= limit || !ok) return;
      if (--budget < 0) { ok = false; return; }
      if (!STACK[depth]) STACK[depth] = new Int32Array(48);
      bb = STACK[depth];
      nq = 0;
      if (i < 0) { bb.fill(0); dirtyR = dirtyC = dirtyG = bFull; } else { dirtyR = dirtyC = dirtyG = 0; setBit(bRow[i], bCol[i], val); }
      if (!settleBits()) return;
      const cell = pickBit();
      if (cell < 0) {
        const v = new Int8Array(N);
        for (let x = 0; x < N; x++) v[x] = (bb[bRow[x]] >> bCol[x]) & 1;
        sols.push(v);
        return;
      }
      if (!STACK[depth + 1]) STACK[depth + 1] = new Int32Array(48);
      const here = STACK[depth], next = STACK[depth + 1];
      next.set(here);
      search(depth + 1, cell, 1);
      next.set(here);
      search(depth + 1, cell, 0);
    })(0, -1, 0);
    return { sols, complete: ok };
  }

  // Two stars per row and column, none touching, chosen row by row.
  function randomStars(n, rng) {
    const rows = [], colCount = new Int8Array(n);
    const pairs = [];
    for (let a = 0; a < n; a++) for (let b = a + 2; b < n; b++) pairs.push([a, b]);
    (function place(r) {
      if (r === n) return true;
      const left = n - r;
      for (const [a, b] of Gamekit.shuffle(pairs.slice(), rng)) {
        if (colCount[a] >= STARS || colCount[b] >= STARS) continue;
        if (r && rows[r - 1].some((c) => Math.abs(c - a) <= 1 || Math.abs(c - b) <= 1)) continue;
        colCount[a]++; colCount[b]++;
        rows[r] = [a, b];
        // Every column still needs room for its remaining stars.
        let feasible = true;
        for (let c = 0; c < n && feasible; c++) if (STARS - colCount[c] > Math.ceil((left - 1) / 2)) feasible = false;
        if (feasible && place(r + 1)) return true;
        colCount[a]--; colCount[b]--;
      }
      return false;
    })(0);
    const stars = [];
    rows.forEach((cs, r) => cs.forEach((c) => stars.push(r * n + c)));
    return stars;
  }

  function orth(n, i) {
    const r = Math.floor(i / n), c = i % n, out = [];
    if (r > 0) out.push(i - n);
    if (r < n - 1) out.push(i + n);
    if (c > 0) out.push(i - 1);
    if (c < n - 1) out.push(i + 1);
    return out;
  }

  // Pair up nearby stars, join each pair with a path, then grow the regions to fill the grid.
  function randomRegions(n, stars, rng) {
    const region = new Int8Array(n * n).fill(-1), isStar = new Uint8Array(n * n);
    for (const s of stars) isStar[s] = 1;
    const left = Gamekit.shuffle(stars.slice(), rng);
    let g = 0;
    while (left.length) {
      const a = left.pop(), ar = Math.floor(a / n), ac = a % n;
      left.sort((x, y) => (Math.abs(Math.floor(y / n) - ar) + Math.abs(y % n - ac)) - (Math.abs(Math.floor(x / n) - ar) + Math.abs(x % n - ac)));
      const b = left.pop();
      // BFS from a to b through free, non-star cells.
      const prev = new Int16Array(n * n).fill(-2);
      prev[a] = -1;
      const queue = [a];
      while (queue.length && prev[b] === -2) {
        const x = queue.shift();
        for (const y of Gamekit.shuffle(orth(n, x), rng)) {
          if (prev[y] !== -2 || region[y] >= 0 || (isStar[y] && y !== b)) continue;
          prev[y] = x;
          queue.push(y);
        }
      }
      if (prev[b] === -2) return null;
      for (let x = b; x !== -1; x = prev[x]) region[x] = g;
      g++;
    }
    const size = new Int16Array(n);
    for (let i = 0; i < n * n; i++) if (region[i] >= 0) size[region[i]]++;
    for (;;) {
      const front = [];
      for (let i = 0; i < n * n; i++) {
        if (region[i] >= 0) continue;
        for (const j of orth(n, i)) if (region[j] >= 0) front.push([i, region[j]]);
      }
      if (!front.length) break;
      // Favour the smaller regions so sizes stay even-ish.
      Gamekit.shuffle(front, rng);
      front.sort((x, y) => size[x[1]] - size[y[1]]);
      const [i, rg] = front[Math.floor(rng() * Math.min(3, front.length))];
      region[i] = rg;
      size[rg]++;
    }
    return region;
  }

  function stillConnected(n, region, rg, without) {
    const cells = [];
    for (let i = 0; i < n * n; i++) if (region[i] === rg && i !== without) cells.push(i);
    if (!cells.length) return false;
    const seen = new Set([cells[0]]), stack = [cells[0]];
    while (stack.length) {
      const x = stack.pop();
      for (const y of orth(n, x)) if (y !== without && region[y] === rg && !seen.has(y)) { seen.add(y); stack.push(y); }
    }
    return seen.size === cells.length;
  }

  // Move border cells between regions until only the intended solution is left:
  // reassigning a cell that holds a star in a rival solution breaks that rival.
  function makeUnique(n, region, isStar, rng, maxMoves) {
    for (let move = 0; move <= maxMoves; move++) {
      const P = buildPuzzle(n, region);
      const { sols, complete } = findSolutions(P, 2, 40000);
      if (!complete) return null;
      if (sols.length === 1) return P;
      const rival = sols.find((v) => !v.every((x, i) => x === isStar[i]));
      const cands = [];
      for (let i = 0; i < n * n; i++) {
        if (isStar[i] || rival[i] !== 1) continue;
        for (const j of orth(n, i)) if (region[j] !== region[i]) cands.push([i, region[j]]);
      }
      let done = false;
      for (const [i, to] of Gamekit.shuffle(cands, rng)) {
        if (!stillConnected(n, region, region[i], i)) continue;
        region[i] = to;
        done = true;
        break;
      }
      if (!done) return null;
    }
    return null;
  }

  function fits(P, grade) {
    if (grade === "basic") return basicSolve(P);
    if (grade === "deduce") return !basicSolve(P) && logicSolve(P);
    return !basicSolve(P);
  }

  // Fresh boards from the same seeded stream are tried until one is unique and meets the grade.
  function generate(diffName, seed) {
    const { n, grade } = DIFFS[diffName];
    const rng = Gamekit.mulberry32(seed);
    for (;;) {
      const stars = randomStars(n, rng);
      const region = randomRegions(n, stars, rng);
      if (!region) continue;
      const isStar = new Uint8Array(n * n);
      for (const s of stars) isStar[s] = 1;
      const P = makeUnique(n, region, isStar, rng, 40);
      if (!P) continue;
      P.solution = isStar;
      if (fits(P, grade)) return P;
    }
  }

  // ---------- game ----------

  const boardEl  = document.getElementById("board");
  const undoBtn  = document.getElementById("undo-btn");
  const EMPTY = 0, STAR = 1, DOT = 2;

  let P = null, state = null, history = [], won = false, cellEls = [];

  function start(P0) {
    P = P0;
    clear();
    build();
  }

  function clear() {
    state = new Uint8Array(P.n * P.n);
    history = [];
    won = false;
  }

  function build() {
    const n = P.n;
    boardEl.innerHTML = "";
    boardEl.style.gridTemplateColumns = "repeat(" + n + ", 1fr)";
    boardEl.style.gridTemplateRows = "repeat(" + n + ", 1fr)";
    cellEls = [];
    for (let i = 0; i < n * n; i++) {
      const r = Math.floor(i / n), c = i % n, g = P.region[i];
      const el = document.createElement("button");
      el.type = "button";
      el.dataset.i = i;
      let cls = "sb-cell r" + g;
      if (r === 0 || P.region[i - n] !== g) cls += " br-t";
      if (r === n - 1 || P.region[i + n] !== g) cls += " br-b";
      if (c === 0 || P.region[i - 1] !== g) cls += " br-l";
      if (c === n - 1 || P.region[i + 1] !== g) cls += " br-r";
      el.dataset.base = cls;
      boardEl.appendChild(el);
      cellEls.push(el);
    }
    render();
  }

  // Stars that touch another star, or sit in a row/column/region with too many.
  function clashes() {
    const bad = new Set();
    for (let i = 0; i < state.length; i++) {
      if (state[i] !== STAR) continue;
      for (const j of P.near[i]) if (state[j] === STAR) { bad.add(i); bad.add(j); }
    }
    for (const u of P.units) {
      const s = u.filter((i) => state[i] === STAR);
      if (s.length > STARS) for (const i of s) bad.add(i);
    }
    return bad;
  }

  function render() {
    const n = P.n, bad = clashes();
    for (let i = 0; i < n * n; i++) {
      const el = cellEls[i], s = state[i];
      el.className = el.dataset.base + (s === STAR ? " star" : s === DOT ? " dot" : "") + (bad.has(i) ? " err" : "") + (won && s === STAR ? " won" : "");
      el.textContent = s === STAR ? "★" : s === DOT ? "·" : "";
      el.setAttribute("aria-label", "Row " + (Math.floor(i / n) + 1) + " column " + (i % n + 1) + ", region " + (P.region[i] + 1) +
        (s === STAR ? ", star" : s === DOT ? ", marked empty" : "") + (bad.has(i) ? ", conflict" : ""));
    }
    boardEl.classList.toggle("solved", won);
    undoBtn.disabled = won || !history.length;
  }

  function set(i, value) {
    if (won || state[i] === value) return;
    history.push(state.slice());
    state[i] = value;
    render();
    checkWin();
  }

  function checkWin() {
    for (const u of P.units) if (u.filter((i) => state[i] === STAR).length !== STARS) return;
    if (clashes().size) return;
    won = true;
    page.win();
    render();
  }

  boardEl.addEventListener("click", (e) => {
    const el = e.target.closest(".sb-cell");
    if (!el) return;
    const i = parseInt(el.dataset.i, 10);
    set(i, (state[i] + 1) % 3);
  });
  boardEl.addEventListener("contextmenu", (e) => {
    const el = e.target.closest(".sb-cell");
    e.preventDefault();
    if (!el) return;
    const i = parseInt(el.dataset.i, 10);
    set(i, state[i] === DOT ? EMPTY : DOT);
  });

  undoBtn.addEventListener("click", () => {
    if (won || !history.length) return;
    state = history.pop();
    render();
  });

  const page = Gamekit.puzzlePage({
    id: "star-battle",
    status: "2 stars per row, column, region.",
    generate,
    start,
    cache: true,
    reset: () => { clear(); render(); },
  });
  window.addEventListener("load", () => Manpage.autoOpen("star-battle"));

  Gamekit.gridKeys(boardEl, { selector: ".sb-cell", onSecondary: (el) => el.dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, cancelable: true })) });
})();
