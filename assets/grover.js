/* Grover search on a 4-qubit neutral-atom register.
   Zoned architecture: atoms sit in a storage zone and are shuttled by moving tweezers into a
   Rydberg entangling zone for the native 4-qubit CCCZ gate. Single-qubit gates are laser pulses
   (global beams for H/X on all atoms, focused beams for the oracle's local X flips).
   The bar chart shows the exact 16 real amplitudes from a statevector simulation. */
(function () {
  const canvas = document.getElementById("field"); if (!canvas) return;
  const ctx = canvas.getContext("2d");
  const cap = document.getElementById("gcap"), capK = cap.querySelector(".k"), capT = cap.querySelector(".t"), capBar = cap.querySelector(".bar i");
  const n = 4, D = 16, ITERS = 3;
  const CY = "94,240,255", VI = "167,139,250", PK = "255,94,154", WH = "230,238,246";
  const bin = (i) => i.toString(2).padStart(n, "0");

  // ---------- statevector ----------
  function apply(g, v) {
    const o = Float64Array.from(v), qs = g[1] === "all" ? [0, 1, 2, 3] : g[1] || [];
    if (g[0] === "H") qs.forEach((q) => { const b = 1 << (n - 1 - q); for (let i = 0; i < D; i++) if (!(i & b)) { const a = o[i], c = o[i | b]; o[i] = (a + c) / Math.SQRT2; o[i | b] = (a - c) / Math.SQRT2; } });
    if (g[0] === "X") qs.forEach((q) => { const b = 1 << (n - 1 - q); for (let i = 0; i < D; i++) if (!(i & b)) { const a = o[i]; o[i] = o[i | b]; o[i | b] = a; } });
    if (g[0] === "Z") o[D - 1] *= -1;              // CCCZ
    if (g[0] === "G") for (let i = 0; i < D; i++) o[i] *= -1; // drop global phase
    return o;
  }

  // ---------- sprites ----------
  function sprite(rgb, r) {
    const c = document.createElement("canvas"); c.width = c.height = r * 2;
    const g = c.getContext("2d"), gr = g.createRadialGradient(r, r, 0, r, r, r);
    gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.14, `rgba(${rgb},0.95)`); gr.addColorStop(0.4, `rgba(${rgb},0.3)`); gr.addColorStop(1, `rgba(${rgb},0)`);
    g.fillStyle = gr; g.fillRect(0, 0, r * 2, r * 2); return c;
  }
  const SG = sprite(CY, 40), SV = sprite(VI, 48);

  // ---------- layout ----------
  let W, H, R, sp, home = [], zone = [], zoneC, spares = [], bars;
  const q = [0, 1, 2, 3].map(() => ({ x: 0, y: 0, fx: 0, fy: 0, tx: 0, ty: 0, lum: 1 }));
  function layout() {
    const dpr = Math.min(2, devicePixelRatio || 1), b = canvas.getBoundingClientRect(); W = b.width; H = b.height;
    canvas.width = W * dpr; canvas.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (W > 900) { const w = Math.min(620, W * 0.44); R = { x: W - w - 48, y: 116, w, h: H - 116 - 30 }; }
    else R = { x: 20, y: 72, w: W - 40, h: Math.min(600, Math.max(480, W * 1.2)) };
    sp = Math.min(64, R.w / 7);
    const sy = R.y + R.h * 0.15, cx = R.x + R.w / 2;
    home = [0, 1, 2, 3].map((i) => ({ x: cx + (i - 1.5) * sp, y: sy }));
    zoneC = { x: cx, y: R.y + R.h * 0.39 };
    const d = sp * 0.3; zone = [[-d, -d], [d, -d], [-d, d], [d, d]].map(([a, b2]) => ({ x: zoneC.x + a, y: zoneC.y + b2 }));
    spares = [];
    for (let r = -1; r <= 1; r++) for (let c = -4; c <= 4; c++) { if (r === 0 && c >= -2 && c <= 1) continue; if (Math.random() < 0.55) spares.push({ x: cx + (c + 0.5) * sp, y: sy + r * sp * 0.8 }); }
    bars = { x: R.x, y: R.y + R.h * 0.56, w: R.w, h: R.h * 0.26 };
    cap.style.left = R.x + "px"; cap.style.top = R.y + R.h * 0.86 + "px"; cap.style.width = R.w + "px";
    canvas.parentElement.style.setProperty("--gtop", Math.round(R.y + R.h * 0.86 + 150) + "px");
    q.forEach((a, i) => { if (!moving) { const p = inZone ? zone[i] : home[i]; a.x = a.fx = a.tx = p.x; a.y = a.fy = a.ty = p.y; } });
  }
  let moving = false, inZone = false;

  // ---------- script ----------
  let marked = 0, v, steps = [], si = 0, t0 = 0, sub = [], outcome = -1, paused = false, elapsed = 0;
  function build() {
    const bits = [0, 1, 2, 3].map((i) => (marked >> (n - 1 - i)) & 1), zeros = [0, 1, 2, 3].filter((i) => !bits[i]);
    const ztxt = zeros.length ? `Focused beams flip ${zeros.map((i) => "q" + i).join(", ")}, the qubits that are 0 in the marked state, so |${bin(marked)}⟩ is mapped onto |1111⟩.` : `The marked state is already |1111⟩, so the oracle needs no flips.`;
    steps = [
      { k: "Initialize", t: `Four atoms held in optical tweezers form a 4-qubit register, prepared in |0000⟩. The task: find the one marked item among 2⁴ = 16.`, dur: 4600 },
      { k: "Superposition", t: "A global laser pulse applies a Hadamard to every atom. The register now holds all 16 basis states with equal amplitude.", dur: 4000, beam: "global", gates: [["H", "all"]] },
    ];
    for (let it = 1; it <= ITERS; it++) {
      const f = it === 1 ? 1 : 0.62, O = `Iteration ${it}/${ITERS} · Oracle`, Df = `Iteration ${it}/${ITERS} · Diffusion`;
      steps.push(
        { k: O, t: ztxt, dur: 3600 * f, beam: "local", tg: zeros, gates: [["X", zeros]] },
        { k: O, t: "Moving tweezers shuttle the four atoms into the entangling zone, all within one Rydberg blockade radius.", dur: 2600 * f, move: "in" },
        { k: O, t: "A Rydberg pulse applies a native four-qubit CCCZ gate. Only |1111⟩ picks up a −1 phase.", dur: 3000 * f, beam: "ryd", gates: [["Z"]] },
        { k: O, t: "The atoms return to storage and the flips are undone. Net effect: the marked amplitude is now negative.", dur: 3600 * f, move: "out", beam: "local", tg: zeros, gates: [["X", zeros]] },
        { k: Df, t: "Global H and X pulses rotate the register so the uniform superposition lines up with |1111⟩.", dur: 3400 * f, beam: "global", gates: [["H", "all"], ["X", "all"]] },
        { k: Df, t: "Back to the entangling zone for a second CCCZ.", dur: 2200 * f, move: "in" },
        { k: Df, t: "CCCZ flips the phase of |1111⟩ again.", dur: 2400 * f, beam: "ryd", gates: [["Z"]] },
        { k: Df, t: "X and H undo the rotation. Every amplitude is reflected about the mean (dashed line): the marked one grows, the rest shrink.", dur: 4600 * f, move: "out", beam: "global", gates: [["X", "all"], ["H", "all"], ["G"]] },
      );
    }
    steps.push({ k: "Readout", t: "Fluorescence imaging measures each atom. Bright means 1, dark means 0.", dur: 3600, measure: true }, { k: "Result", t: "", dur: 5600, result: true });
  }
  function reset() {
    let m; do { m = Math.floor(Math.random() * D); } while (m === marked); marked = m;
    v = new Float64Array(D); v[0] = 1; outcome = -1; inZone = false; moving = false;
    q.forEach((a, i) => { a.x = a.fx = a.tx = home[i] ? home[i].x : 0; a.y = a.fy = a.ty = home[i] ? home[i].y : 0; a.lum = 1; });
    build(); si = -1; next();
  }
  function next() {
    si++; if (si >= steps.length) return reset();
    const s = steps[si]; t0 = performance.now(); elapsed = 0;
    sub = [v]; (s.gates || []).forEach((g) => sub.push(apply(g, sub[sub.length - 1])));
    if (s.move) { moving = true; q.forEach((a, i) => { a.fx = a.x; a.fy = a.y; const p = s.move === "in" ? zone[i] : home[i]; a.tx = p.x; a.ty = p.y; }); }
    if (s.measure) { let r = Math.random(), acc = 0; outcome = D - 1; for (let i = 0; i < D; i++) { acc += v[i] * v[i]; if (r < acc) { outcome = i; break; } } }
    if (s.result) {
      const P = Math.round(100 * v[marked] ** 2);
      s.t = outcome === marked
        ? `Measured |${bin(outcome)}⟩, the marked item. After ${ITERS} iterations its probability is ${P}%. A classical search would need about 8 guesses on average.`
        : `Measured |${bin(outcome)}⟩, a miss. That happens about ${100 - P}% of the time, because Grover’s algorithm is probabilistic. Run it again and it almost always succeeds.`;
    }
    cap.classList.remove("in"); void cap.offsetWidth;
    capK.textContent = s.k; capT.textContent = s.t; cap.classList.add("in");
  }
  const ease = (p) => (p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2);

  // ---------- draw ----------
  function glow(sp_, x, y, r, a) { ctx.globalAlpha = a; ctx.drawImage(sp_, x - r, y - r, 2 * r, 2 * r); }
  function draw(now) {
    const s = steps[si]; if (!paused) elapsed = now - t0; const p = Math.min(1, elapsed / s.dur);
    // phases: move first, then beam
    const mv = s.move ? (s.beam ? Math.min(1, p / 0.45) : Math.min(1, p / 0.85)) : 1;
    const bp = s.beam ? (s.move ? Math.max(0, (p - 0.5) / 0.42) : Math.max(0, (p - 0.12) / 0.72)) : 0;
    const bpc = Math.min(1, bp);
    if (s.move) { const e = ease(mv); q.forEach((a) => { a.x = a.fx + (a.tx - a.fx) * e; a.y = a.fy + (a.ty - a.fy) * e; }); if (mv >= 1) { moving = false; inZone = s.move === "in"; } }
    // amplitudes: piecewise through gate sequence during the beam phase
    const G = sub.length - 1; let amp = sub[0], gi = -1, gp = 0;
    if (G > 0) { const x = bpc * G; gi = Math.min(G - 1, Math.floor(x)); gp = x - gi; if (bpc >= 1) { gi = G - 1; gp = 1; } const A = sub[gi], B = sub[gi + 1], e = ease(Math.min(1, gp * 1.25)); amp = A.map((a, i) => a + (B[i] - a) * e); }

    ctx.globalCompositeOperation = "source-over"; ctx.globalAlpha = 1;
    ctx.fillStyle = "#04050a"; ctx.fillRect(0, 0, W, H);
    // faint lattice
    ctx.fillStyle = "rgba(94,240,255,0.08)";
    for (let y = 18; y < H; y += 36) for (let x = 18; x < W; x += 36) ctx.fillRect(x, y, 1.2, 1.2);
    ctx.fillStyle = "rgba(120,170,220,0.06)"; for (let i = 0; i < 40; i++) ctx.fillRect(R.x + Math.random() * R.w, R.y + Math.random() * R.h * 0.5, 1.4, 1.4);

    ctx.font = "10.5px JetBrains Mono, monospace"; ctx.textBaseline = "alphabetic";
    // header
    ctx.fillStyle = "rgba(107,118,137,1)";
    ctx.fillText(`GROVER SEARCH · n = 4 · N = 16`, R.x, R.y - 14);
    ctx.textAlign = "right"; ctx.fillText(`STEP ${String(si + 1).padStart(2, "0")}/${steps.length}`, R.x + R.w, R.y - 14); ctx.textAlign = "left";
    ctx.fillStyle = `rgba(${PK},0.95)`; ctx.fillText(`MARKED |${bin(marked)}⟩`, R.x, R.y + 4);

    // zones
    ctx.strokeStyle = "rgba(36,42,61,1)"; ctx.setLineDash([2, 4]);
    ctx.strokeRect(R.x + 0.5, home[0].y - sp * 1.2, R.w - 1, sp * 2.4);
    ctx.fillStyle = "rgba(107,118,137,1)"; ctx.fillText("STORAGE ZONE", R.x + 6, home[0].y + sp * 1.2 - 6);
    const zh = sp * 1.5;
    ctx.fillStyle = `rgba(${VI},0.045)`; ctx.fillRect(R.x, zoneC.y - zh / 2, R.w, zh);
    ctx.strokeStyle = `rgba(${VI},0.35)`; ctx.strokeRect(R.x + 0.5, zoneC.y - zh / 2, R.w - 1, zh); ctx.setLineDash([]);
    ctx.fillStyle = `rgba(${VI},0.8)`; ctx.fillText("RYDBERG ENTANGLING ZONE", R.x + 6, zoneC.y + zh / 2 - 6);

    // beams
    if (s.beam && bp > 0 && bp < 1.0) {
      const pulse = Math.sin(Math.PI * Math.min(1, gp));
      const gname = (s.gates[Math.max(0, gi)] || ["H"])[0];
      if (s.beam === "global" && gname !== "G") {
        const col = gname === "H" ? CY : WH, y = home[0].y, gr = ctx.createLinearGradient(0, y - sp * 0.5, 0, y + sp * 0.5);
        gr.addColorStop(0, `rgba(${col},0)`); gr.addColorStop(0.5, `rgba(${col},${0.22 * pulse})`); gr.addColorStop(1, `rgba(${col},0)`);
        ctx.fillStyle = gr; ctx.fillRect(R.x - 40, y - sp * 0.5, R.w + 80, sp);
        ctx.fillStyle = `rgba(${col},${0.9 * pulse})`; ctx.fillText(gname === "H" ? "H⊗4" : "X⊗4", R.x + R.w - 34, y - sp * 0.55);
      }
      if (s.beam === "local") (s.tg || []).forEach((i) => {
        const a = q[i], gr = ctx.createLinearGradient(a.x - 6, 0, a.x + 6, 0);
        gr.addColorStop(0, `rgba(${WH},0)`); gr.addColorStop(0.5, `rgba(${WH},${0.45 * pulse})`); gr.addColorStop(1, `rgba(${WH},0)`);
        ctx.fillStyle = gr; ctx.fillRect(a.x - 6, R.y + 10, 12, a.y - R.y - 10);
        ctx.fillStyle = `rgba(${WH},${pulse})`; ctx.fillText("X", a.x + 8, a.y - sp * 0.42);
      });
      if (s.beam === "ryd") {
        ctx.fillStyle = `rgba(${VI},${0.16 * pulse})`; ctx.beginPath(); ctx.arc(zoneC.x, zoneC.y, sp * 0.75, 0, 7); ctx.fill();
        ctx.fillStyle = `rgba(${VI},${pulse})`; ctx.fillText("CCCZ", zoneC.x + sp * 0.85, zoneC.y + 4);
      }
    }
    // blockade radius when clustered
    if (inZone || (s.move === "in" && mv > 0.6)) { ctx.strokeStyle = `rgba(${VI},0.5)`; ctx.setLineDash([2, 4]); ctx.beginPath(); ctx.arc(zoneC.x, zoneC.y, sp * 0.75, 0, 7); ctx.stroke(); ctx.setLineDash([]); ctx.fillStyle = `rgba(${VI},0.7)`; ctx.fillText("R_b", zoneC.x - sp * 0.75 - 26, zoneC.y + 4); }

    // atoms
    ctx.globalCompositeOperation = "lighter";
    spares.forEach((a) => glow(SG, a.x, a.y, sp * 0.3, 0.16 + Math.random() * 0.05));
    const ryd = s.beam === "ryd" && bp > 0 && bp < 1;
    q.forEach((a, i) => {
      let lum = 1;
      if (s.measure || s.result) { const bit = (outcome >> (n - 1 - i)) & 1, k = s.measure ? Math.min(1, p / 0.4) : 1; lum = bit ? 1 + 0.5 * k : 1 - 0.88 * k; }
      glow(ryd ? SV : SG, a.x, a.y, sp * (ryd ? 0.55 : 0.42) * (lum > 1 ? 1.25 : 1), Math.min(1, (0.8 + Math.random() * 0.2) * lum));
    });
    ctx.globalCompositeOperation = "source-over"; ctx.globalAlpha = 1;
    ctx.fillStyle = "rgba(107,118,137,1)"; ctx.textAlign = "center";
    q.forEach((a, i) => ctx.fillText((s.measure || s.result) && p > 0.4 || s.result ? String((outcome >> (n - 1 - i)) & 1) : "q" + i, a.x, a.y + sp * 0.62));
    ctx.textAlign = "left";

    // amplitude bars
    const bw = bars.w / D, mid = bars.y + bars.h / 2, sc = bars.h / 2 - 4;
    ctx.strokeStyle = "rgba(36,42,61,1)"; ctx.beginPath(); ctx.moveTo(bars.x, mid); ctx.lineTo(bars.x + bars.w, mid); ctx.stroke();
    ctx.fillStyle = "rgba(107,118,137,1)"; ctx.fillText("AMPLITUDES", bars.x, bars.y - 10);
    const Pm = Math.round(100 * amp[marked] ** 2);
    ctx.textAlign = "right"; ctx.fillStyle = `rgba(${PK},0.95)`; ctx.fillText(`P(marked) = ${Pm}%`, bars.x + bars.w, bars.y - 10); ctx.textAlign = "left";
    for (let i = 0; i < D; i++) {
      const a = amp[i], h = a * sc, x = bars.x + i * bw + bw * 0.18, w = bw * 0.64;
      const col = i === marked ? PK : CY;
      ctx.fillStyle = `rgba(${col},${i === marked ? 0.9 : 0.55})`;
      ctx.fillRect(x, h >= 0 ? mid - h : mid, w, Math.abs(h));
      if (outcome === i && (s.result || (s.measure && p > 0.4))) { ctx.strokeStyle = `rgba(${WH},0.9)`; ctx.strokeRect(x - 3, bars.y, w + 6, bars.h); }
      if (bw >= 30 || i === marked) { ctx.fillStyle = i === marked ? `rgba(${PK},0.95)` : "rgba(107,118,137,0.9)"; ctx.font = "9px JetBrains Mono, monospace"; ctx.textAlign = "center"; ctx.fillText(bin(i), x + w / 2, bars.y + bars.h + 14); ctx.textAlign = "left"; ctx.font = "10.5px JetBrains Mono, monospace"; }
    }
    const mean = amp.reduce((m, a) => m + a, 0) / D;
    if (Math.abs(mean) > 0.01) { ctx.strokeStyle = `rgba(${WH},0.5)`; ctx.setLineDash([4, 4]); ctx.beginPath(); ctx.moveTo(bars.x, mid - mean * sc); ctx.lineTo(bars.x + bars.w, mid - mean * sc); ctx.stroke(); ctx.setLineDash([]); }

    capBar.style.width = (100 * (si + p) / steps.length).toFixed(2) + "%";
    if (!paused && p >= 1) { if (s.gates) v = sub[sub.length - 1]; next(); }
  }

  let visible = true, raf = 0;
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) loop(); }).observe(canvas);
  function loop() { cancelAnimationFrame(raf); if (!visible) return; draw(performance.now()); raf = requestAnimationFrame(loop); }
  addEventListener("resize", () => { layout(); });

  const pb = document.getElementById("gpause");
  pb && (pb.onclick = () => { paused = !paused; if (!paused) t0 = performance.now() - elapsed; pb.textContent = paused ? "▶ play" : "❚❚ pause"; });
  const rb = document.getElementById("grestart"); rb && (rb.onclick = () => { paused = false; pb && (pb.textContent = "❚❚ pause"); reset(); });

  layout(); reset(); loop();
})();
