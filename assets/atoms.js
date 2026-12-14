/* Neutral-atom tweezer array, rendered like a fluorescence camera image.
   - Stochastic loading: each tweezer site holds an atom with p ≈ 0.55
   - Rearrangement: moving tweezers assemble a defect-free target array; spare atoms are dropped
   - Rydberg blockade (hero): click an atom to excite it, then click a neighbour inside the
     blockade radius to apply a CZ gate. Outside the radius, no interaction.
   - Partition mode (FYP): the same qubits are split across k QPU nodes; gates between nodes
     are "remote" and need a photonic link.  */
window.AtomArray = function (canvas, opts) {
  opts = Object.assign({ mode: "hero", load: 0.55, hud: null, onStats: null }, opts);
  const ctx = canvas.getContext("2d");
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const CY = [94, 240, 255], VI = [167, 139, 250], PK = [255, 94, 154];
  let W = 0, H = 0, dpr = 1, s = 36, sites = [], atoms = [], links = [], hover = null, sel = null;
  let nodes = [], k = 1, msg = "", msgT = 0, stats = { local: 0, remote: 0 }, queue = [];
  const RB = 1.65; // blockade radius in lattice units

  function sprite(rgb, r) {
    const c = document.createElement("canvas"); c.width = c.height = r * 2;
    const g = c.getContext("2d"), gr = g.createRadialGradient(r, r, 0, r, r, r);
    gr.addColorStop(0, `rgba(255,255,255,1)`); gr.addColorStop(0.12, `rgba(${rgb},0.95)`);
    gr.addColorStop(0.35, `rgba(${rgb},0.35)`); gr.addColorStop(1, `rgba(${rgb},0)`);
    g.fillStyle = gr; g.fillRect(0, 0, r * 2, r * 2); return c;
  }
  const SP = { g: sprite(CY.join(","), 32), r: sprite(VI.join(","), 44), p: sprite(PK.join(","), 36) };

  function layout() {
    dpr = Math.min(2, devicePixelRatio || 1);
    const R = canvas.getBoundingClientRect(); W = R.width; H = R.height;
    canvas.width = W * dpr; canvas.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (opts.mode === "hero") {
      s = Math.max(26, Math.min(44, W / 32));
      const cols = Math.floor(W / s), rows = Math.floor(H / s), ox = (W - (cols - 1) * s) / 2, oy = (H - (rows - 1) * s) / 2;
      sites = [];
      for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) sites.push({ x: ox + c * s, y: oy + r * s, c, r });
      // target block: right side on desktop, top band on mobile
      let tg;
      if (W > 760) { const c0 = Math.ceil(cols * 0.56), c1 = cols - 2, r0 = 2, r1 = rows - 3; tg = sites.filter(p => p.c >= c0 && p.c <= c1 && p.r >= r0 && p.r <= r1); }
      else { tg = sites.filter(p => p.r >= 1 && p.r <= Math.floor(rows * 0.3) && p.c >= 1 && p.c <= cols - 2); }
      return tg.map(p => ({ x: p.x, y: p.y, node: 0 }));
    } else {
      // partition: 64 qubits split into k nodes
      const shapes = { 1: [1, 1, 8, 8], 2: [2, 1, 4, 8], 4: [2, 2, 4, 4], 8: [4, 2, 2, 4] }; // nodesX, nodesY, colsPerNode, rowsPerNode
      const [nx, ny, qc, qr] = shapes[k];
      const gap = k === 1 ? 0 : 1.7;
      const spanX = nx * (qc - 1) + (nx - 1) * gap, spanY = ny * (qr - 1) + (ny - 1) * gap;
      s = Math.min((W - 90) / (spanX + 0.0001 || 1), (H - 90) / spanY, 40);
      const ox = (W - spanX * s) / 2, oy = (H - spanY * s) / 2 + 6;
      const tg = []; nodes = [];
      for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
        const id = nodes.length, bx = ox + i * (qc - 1 + gap) * s, by = oy + j * (qr - 1 + gap) * s;
        nodes.push({ x: bx - s * 0.6, y: by - s * 0.6, w: (qc - 1) * s + s * 1.2, h: (qr - 1) * s + s * 1.2, id });
        for (let r = 0; r < qr; r++) for (let c = 0; c < qc; c++) tg.push({ x: bx + c * s, y: by + r * s, node: id });
      }
      // background tweezer grid for loading
      sites = []; const cols = Math.floor(W / s), rows = Math.floor(H / s), gx = (W - (cols - 1) * s) / 2, gy = (H - (rows - 1) * s) / 2;
      for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) sites.push({ x: gx + c * s, y: gy + r * s });
      return tg;
    }
  }

  function load() {
    atoms = []; links = []; sel = null; stats = { local: 0, remote: 0 };
    sites.forEach(p => { if (Math.random() < opts.load) atoms.push({ x: p.x, y: p.y, x0: p.x, y0: p.y, tx: p.x, ty: p.y, t0: 0, dur: 0, a: 1, drop: false, node: 0, ex: 0, ent: 0 }); });
  }

  function assign(targets, delay) {
    const now = performance.now(), free = atoms.filter(a => !a.drop);
    const cx = targets.reduce((m, t) => m + t.x, 0) / targets.length, cy = targets.reduce((m, t) => m + t.y, 0) / targets.length;
    const order = targets.slice().sort((a, b) => Math.hypot(a.x - cx, a.y - cy) - Math.hypot(b.x - cx, b.y - cy));
    const used = new Set();
    order.forEach((t, i) => {
      let best = -1, bd = Infinity;
      free.forEach((a, j) => { if (used.has(j)) return; const d = (a.x - t.x) ** 2 + (a.y - t.y) ** 2; if (d < bd) { bd = d; best = j; } });
      if (best < 0) return; used.add(best);
      const a = free[best]; a.x0 = a.x; a.y0 = a.y; a.tx = t.x; a.ty = t.y; a.node = t.node;
      a.t0 = now + delay + (reduce ? 0 : i * 6); a.dur = reduce ? 1 : 500 + Math.sqrt(bd) * 1.2;
    });
    free.forEach((a, j) => { if (!used.has(j)) { a.drop = true; a.t0 = now + delay; } });
    atoms = atoms.filter(a => !a.drop || a.a > 0);
  }

  let targets = layout(); load();
  setTimeout(() => assign(targets, 0), reduce ? 0 : 900);

  function near(px, py, r) {
    let best = null, bd = r * r;
    atoms.forEach(a => { if (a.drop) return; const d = (a.x - px) ** 2 + (a.y - py) ** 2; if (d < bd) { bd = d; best = a; } });
    return best;
  }
  const say = (m) => { msg = m; msgT = performance.now(); };

  function gate(a, b) {
    const remote = opts.mode !== "hero" && a.node !== b.node;
    links.push({ a, b, t: performance.now(), remote });
    a.ent = b.ent = performance.now();
    if (remote) stats.remote++; else stats.local++;
    opts.onStats && opts.onStats(stats, k);
  }

  canvas.addEventListener("pointermove", (e) => { const R = canvas.getBoundingClientRect(); hover = near(e.clientX - R.left, e.clientY - R.top, s * 0.6); });
  canvas.addEventListener("pointerleave", () => (hover = null));
  canvas.addEventListener("click", (e) => {
    const R = canvas.getBoundingClientRect(), a = near(e.clientX - R.left, e.clientY - R.top, s * 0.6);
    if (!a) { sel && (sel.ex = 0); sel = null; return; }
    if (!sel) { sel = a; a.ex = 1; say(opts.mode === "hero" ? "|r⟩ excited · now pick a neighbour inside the blockade radius" : "qubit selected · pick a partner"); return; }
    if (a === sel) { a.ex = 0; sel = null; return; }
    const d = Math.hypot(a.x - sel.x, a.y - sel.y) / s;
    if (opts.mode === "hero" && d > RB) { say(`out of blockade range (${d.toFixed(1)}a > ${RB}a) · no interaction`); sel.ex = 0; sel = a; a.ex = 1; return; }
    gate(sel, a); sel.ex = 0; sel = null;
    say(opts.mode === "hero" ? `CZ gate via Rydberg blockade · d = ${d.toFixed(1)}a` : (links[links.length - 1].remote ? "remote gate · needs a photonic link between nodes" : "local gate · inside one QPU"));
  });

  function ease(p) { return p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2; }

  function draw(now) {
    ctx.globalCompositeOperation = "source-over";
    ctx.fillStyle = "#04050a"; ctx.fillRect(0, 0, W, H);
    // tweezer sites
    ctx.fillStyle = "rgba(94,240,255,0.10)";
    sites.forEach(p => { ctx.fillRect(p.x - 0.75, p.y - 0.75, 1.5, 1.5); });
    // nodes (partition mode)
    if (opts.mode !== "hero") {
      ctx.font = "10.5px JetBrains Mono, monospace";
      nodes.forEach(n => {
        ctx.strokeStyle = "rgba(167,139,250,0.35)"; ctx.setLineDash([3, 4]); ctx.strokeRect(n.x, n.y, n.w, n.h); ctx.setLineDash([]);
        ctx.fillStyle = "rgba(167,139,250,0.8)"; ctx.fillText(`QPU ${n.id + 1} · ${64 / k}q`, n.x + 2, n.y - 7);
      });
    }
    // camera read noise
    ctx.fillStyle = "rgba(120,170,220,0.07)";
    for (let i = 0; i < 60; i++) ctx.fillRect(Math.random() * W, Math.random() * H, 1.5, 1.5);

    // atom motion
    atoms.forEach(a => {
      if (a.drop) { if (now > a.t0) a.a = Math.max(0, a.a - 0.03); return; }
      if (a.dur && now > a.t0) {
        const p = Math.min(1, (now - a.t0) / a.dur), e = ease(p);
        a.x = a.x0 + (a.tx - a.x0) * e; a.y = a.y0 + (a.ty - a.y0) * e; a.moving = p < 1;
        if (p >= 1) a.dur = 0;
      }
    });
    atoms = atoms.filter(a => !(a.drop && a.a <= 0));

    // links
    links = links.filter(l => now - l.t < 7000);
    links.forEach(l => {
      const f = 1 - (now - l.t) / 7000;
      ctx.lineWidth = 1.4;
      if (l.remote) {
        ctx.strokeStyle = `rgba(${PK},${0.85 * f})`; ctx.setLineDash([4, 5]); ctx.lineDashOffset = -now / 40;
        const mx = (l.a.x + l.b.x) / 2, my = Math.min(l.a.y, l.b.y) - 30;
        ctx.beginPath(); ctx.moveTo(l.a.x, l.a.y); ctx.quadraticCurveTo(mx, my, l.b.x, l.b.y); ctx.stroke(); ctx.setLineDash([]);
      } else {
        ctx.strokeStyle = `rgba(${VI},${0.9 * f})`; ctx.beginPath(); ctx.moveTo(l.a.x, l.a.y); ctx.lineTo(l.b.x, l.b.y); ctx.stroke();
      }
    });

    // blockade radius
    const focus = sel || hover;
    if (focus && opts.mode === "hero") {
      ctx.strokeStyle = sel ? "rgba(167,139,250,0.55)" : "rgba(167,139,250,0.25)";
      ctx.setLineDash([2, 5]); ctx.beginPath(); ctx.arc(focus.x, focus.y, RB * s, 0, 7); ctx.stroke(); ctx.setLineDash([]);
      if (sel) { ctx.fillStyle = "rgba(167,139,250,0.05)"; ctx.fill(); }
    }

    // atoms (additive glow)
    ctx.globalCompositeOperation = "lighter";
    const base = s * 0.42;
    atoms.forEach(a => {
      const fl = 0.78 + Math.random() * 0.22, ent = a.ent ? Math.max(0, 1 - (now - a.ent) / 2500) : 0;
      ctx.globalAlpha = a.a * fl * (a.moving ? 0.75 : 1);
      if (a.ex) { const r = base * 1.5; ctx.drawImage(SP.r, a.x - r, a.y - r, 2 * r, 2 * r); }
      else { const r = base * (1 + 0.5 * ent); ctx.drawImage(ent > 0 ? SP.r : SP.g, a.x - r, a.y - r, 2 * r, 2 * r); }
      if (a.moving) { ctx.globalAlpha = 0.25; ctx.strokeStyle = "rgba(255,255,255,0.6)"; ctx.beginPath(); ctx.arc(a.x, a.y, s * 0.32, 0, 7); ctx.stroke(); }
    });
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = "source-over";
    if (hover && !hover.drop) { ctx.strokeStyle = "rgba(230,238,246,0.7)"; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(hover.x, hover.y, s * 0.34, 0, 7); ctx.stroke(); }

    // queued circuit gates
    if (queue.length && now > queue[0].t) { const g = queue.shift(); gate(g.a, g.b); }

    if (opts.hud) {
      const alive = atoms.filter(a => !a.drop).length, filled = atoms.filter(a => !a.drop && !a.dur && !a.moving).length;
      opts.hud(`TWEEZER SITES <b>${sites.length}</b><br>LOADED <b>${alive}</b> · TARGET <b>${targets.length}</b><br>ASSEMBLED <b>${Math.min(filled, targets.length)}/${targets.length}</b><br>BLOCKADE R<sub>b</sub> <span class="v">${RB}a</span>` + (msg && now - msgT < 4000 ? `<br><span class="v">${msg}</span>` : ""));
    } else if (opts.onMsg) opts.onMsg(msg && now - msgT < 4000 ? msg : "");
  }

  let visible = true, raf = 0;
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) loop(); }).observe(canvas);
  function loop() { cancelAnimationFrame(raf); if (!visible) return; draw(performance.now()); raf = requestAnimationFrame(loop); }
  loop();
  addEventListener("resize", () => { targets = layout(); assign(targets, 0); });

  return {
    reload() { targets = layout(); load(); setTimeout(() => assign(targets, 0), reduce ? 0 : 700); },
    partition(n) { k = n; targets = layout(); assign(targets, 0); links = []; stats = { local: 0, remote: 0 }; opts.onStats && opts.onStats(stats, k); },
    circuit(n) {
      const q = atoms.filter(a => !a.drop); if (q.length < 2) return;
      stats = { local: 0, remote: 0 }; const t = performance.now();
      queue = Array.from({ length: n }, (_, i) => { const a = q[Math.floor(Math.random() * q.length)]; let b; do { b = q[Math.floor(Math.random() * q.length)]; } while (b === a); return { a, b, t: t + i * 90 }; });
    },
  };
};
