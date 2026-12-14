/* Live 1D viscous Burgers solver:  u_t + (u^2/2)_x = nu * u_xx  on a periodic domain [0, 2pi).
   Finite volume: MUSCL (minmod) reconstruction + Rusanov flux, central diffusion, SSP-RK2 in time.
   Top panel: u(x, t). Bottom panel: space-time history (time flows downward). Drag on the top panel to sculpt u. */
(function () {
  const canvas = document.getElementById("burgers");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  const N = 256, L = 2 * Math.PI, dx = L / N, HIST = 170;
  let u = new Float64Array(N), nu = 0.004, t = 0, lastKick = 0, running = true;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const nuIn = document.getElementById("nu"), nuOut = document.getElementById("nuOut");
  const tOut = document.getElementById("tOut"), playBtn = document.getElementById("play");

  function init(kind) {
    const a = Math.random() * 6.28, b = Math.random() * 6.28;
    for (let i = 0; i < N; i++) {
      const x = (i + 0.5) * dx;
      u[i] = kind === "random"
        ? 0.9 * Math.sin(x + a) + 0.5 * Math.sin(2 * x + b) + 0.25 * Math.sin(3 * x + a * b)
        : Math.sin(x) + 0.45 * Math.sin(2 * x + 0.7);
    }
    t = 0; lastKick = 0; hist.fill(0); histRows = 0;
  }

  const minmod = (a, b) => (a * b <= 0 ? 0 : Math.abs(a) < Math.abs(b) ? a : b);
  const slope = new Float64Array(N), flux = new Float64Array(N), k1 = new Float64Array(N), tmp = new Float64Array(N);

  function rhs(v, out) {
    for (let i = 0; i < N; i++) {
      const im = (i - 1 + N) % N, ip = (i + 1) % N;
      slope[i] = minmod(v[i] - v[im], v[ip] - v[i]);
    }
    for (let i = 0; i < N; i++) { // flux at interface i+1/2
      const ip = (i + 1) % N;
      const uL = v[i] + 0.5 * slope[i], uR = v[ip] - 0.5 * slope[ip];
      const a = Math.max(Math.abs(uL), Math.abs(uR));
      flux[i] = 0.25 * (uL * uL + uR * uR) - 0.5 * a * (uR - uL);
    }
    const c = nu / (dx * dx);
    for (let i = 0; i < N; i++) {
      const im = (i - 1 + N) % N, ip = (i + 1) % N;
      out[i] = -(flux[i] - flux[im]) / dx + c * (v[ip] - 2 * v[i] + v[im]);
    }
  }

  function step(dt) {
    rhs(u, k1);
    for (let i = 0; i < N; i++) tmp[i] = u[i] + dt * k1[i];
    rhs(tmp, k1);
    for (let i = 0; i < N; i++) u[i] = 0.5 * (u[i] + tmp[i] + dt * k1[i]);
  }

  function advance(T) {
    let done = 0;
    while (done < T) {
      let m = 1e-6; for (let i = 0; i < N; i++) m = Math.max(m, Math.abs(u[i]));
      let dt = Math.min(0.4 * dx / m, 0.24 * dx * dx / nu, T - done);
      step(dt); done += dt;
    }
    t += T;
    let m = 0; for (let i = 0; i < N; i++) m = Math.max(m, Math.abs(u[i]));
    if (m < 0.12 || t - lastKick > 6) { // keep it alive: inject a new random wave
      lastKick = t;
      const c = Math.random() * L, s = Math.random() < 0.5 ? 1 : -1;
      for (let i = 0; i < N; i++) { const d = ((i + 0.5) * dx - c + 3 * Math.PI) % L - Math.PI; u[i] += s * 1.2 * Math.exp(-d * d / 0.4); }
    }
  }

  // space-time history as an ImageData strip
  const hist = new Float32Array(N * HIST); let histRows = 0;
  const off = document.createElement("canvas"); off.width = N; off.height = HIST;
  const octx = off.getContext("2d"); const img = octx.createImageData(N, HIST);

  let C = {};
  function readColors() {
    const hex = (s) => { s = s.replace("#", ""); return [0, 2, 4].map((k) => parseInt(s.slice(k, k + 2), 16)); };
    C = { ink: cssVar("--ink"), muted: cssVar("--muted"), line: cssVar("--line"), accent: cssVar("--accent"),
          cool: cssVar("--cool"), surface: cssVar("--surface"),
          rgbA: hex(cssVar("--accent")), rgbC: hex(cssVar("--cool")), rgbS: hex(cssVar("--surface")) };
  }
  function colorAt(v) {
    const s = Math.max(-1, Math.min(1, v / 1.4)), w = Math.pow(Math.abs(s), 0.8);
    const end = s >= 0 ? C.rgbA : C.rgbC;
    return [0, 1, 2].map((k) => C.rgbS[k] + (end[k] - C.rgbS[k]) * w);
  }
  function pushHist() {
    hist.copyWithin(N, 0, N * (HIST - 1));
    for (let i = 0; i < N; i++) hist[i] = u[i];
    histRows = Math.min(HIST, histRows + 1);
  }
  function paintHist() {
    const d = img.data;
    for (let r = 0; r < HIST; r++) for (let i = 0; i < N; i++) {
      const p = 4 * (r * N + i);
      if (r >= histRows) { d[p + 3] = 0; continue; }
      const c = colorAt(hist[r * N + i]);
      d[p] = c[0]; d[p + 1] = c[1]; d[p + 2] = c[2]; d[p + 3] = 255;
    }
    octx.putImageData(img, 0, 0);
  }

  let W = 0, H = 0, dpr = 1, plotH = 0;
  function resize() {
    dpr = Math.min(2, window.devicePixelRatio || 1);
    const r = canvas.getBoundingClientRect(); W = r.width; H = r.height;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); plotH = Math.round(H * 0.5);
  }
  const YR = 2.0, pad = 14;
  const xToPx = (i) => pad + ((i + 0.5) / N) * (W - 2 * pad);
  const uToPy = (v) => plotH / 2 - (v / YR) * (plotH / 2 - 16);

  function draw() {
    ctx.clearRect(0, 0, W, H);
    // axes
    ctx.strokeStyle = C.line; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(pad, uToPy(0)); ctx.lineTo(W - pad, uToPy(0)); ctx.stroke();
    ctx.setLineDash([2, 4]);
    [1, -1].forEach((v) => { ctx.beginPath(); ctx.moveTo(pad, uToPy(v)); ctx.lineTo(W - pad, uToPy(v)); ctx.stroke(); });
    ctx.setLineDash([]);
    ctx.fillStyle = C.muted; ctx.font = "11px " + cssVar("--mono");
    ctx.fillText("u(x,t)", pad + 2, 14); ctx.fillText("+1", W - pad - 16, uToPy(1) - 4); ctx.fillText("−1", W - pad - 16, uToPy(-1) - 4);
    // filled curve
    const grad = ctx.createLinearGradient(0, uToPy(YR), 0, uToPy(-YR));
    grad.addColorStop(0, C.accent + "55"); grad.addColorStop(0.5, C.accent + "00"); grad.addColorStop(0.5, C.cool + "00"); grad.addColorStop(1, C.cool + "55");
    ctx.beginPath(); ctx.moveTo(xToPx(0), uToPy(0));
    for (let i = 0; i < N; i++) ctx.lineTo(xToPx(i), uToPy(u[i]));
    ctx.lineTo(xToPx(N - 1), uToPy(0)); ctx.closePath(); ctx.fillStyle = grad; ctx.fill();
    ctx.beginPath();
    for (let i = 0; i < N; i++) { const X = xToPx(i), Y = uToPy(u[i]); i ? ctx.lineTo(X, Y) : ctx.moveTo(X, Y); }
    ctx.strokeStyle = C.ink; ctx.lineWidth = 1.8; ctx.stroke();
    // shock marker: steepest negative gradient
    let gmin = 0, gi = 0;
    for (let i = 0; i < N; i++) { const g = (u[(i + 1) % N] - u[i]) / dx; if (g < gmin) { gmin = g; gi = i; } }
    if (gmin < -6) {
      const X = xToPx(gi + 0.5);
      ctx.strokeStyle = C.accent; ctx.setLineDash([3, 3]); ctx.beginPath(); ctx.moveTo(X, 20); ctx.lineTo(X, plotH - 6); ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle = C.accent; ctx.fillText("shock", Math.min(X + 6, W - 50), 30);
    }
    // history
    paintHist();
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(off, 0, 0, N, histRows || 1, pad, plotH + 8, W - 2 * pad, ((H - plotH - 22) * (histRows || 1)) / HIST);
    ctx.fillStyle = C.muted; ctx.fillText("space–time · newest on top", pad + 2, H - 6);
    ctx.strokeStyle = C.line; ctx.strokeRect(pad + 0.5, plotH + 8.5, W - 2 * pad - 1, H - plotH - 22);
  }

  // interaction: sculpt u by dragging on the top panel
  let drag = false;
  function sculpt(e) {
    const r = canvas.getBoundingClientRect(), px = e.clientX - r.left, py = e.clientY - r.top;
    if (py > plotH + 40) return;
    const xi = ((px - pad) / (W - 2 * pad)) * N, target = Math.max(-YR, Math.min(YR, ((plotH / 2 - py) / (plotH / 2 - 16)) * YR));
    for (let i = 0; i < N; i++) {
      let d = Math.abs(i - xi); d = Math.min(d, N - d);
      const w = Math.exp(-(d * d) / 60);
      u[i] += (target - u[i]) * w * 0.35;
    }
    if (!running) draw();
  }
  canvas.addEventListener("pointerdown", (e) => { drag = true; canvas.setPointerCapture(e.pointerId); sculpt(e); });
  canvas.addEventListener("pointermove", (e) => drag && sculpt(e));
  canvas.addEventListener("pointerup", () => (drag = false));

  const setNu = () => { nu = Math.pow(10, parseFloat(nuIn.value)); nuOut.textContent = nu.toExponential(1); };
  nuIn.addEventListener("input", setNu);
  playBtn.addEventListener("click", () => { running = !running; playBtn.textContent = running ? "pause" : "play"; if (running) loop(); });
  document.getElementById("reset").addEventListener("click", () => { init("random"); draw(); });

  let visible = true;
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible && running) loop(); }).observe(canvas);

  let raf = 0;
  function loop() {
    cancelAnimationFrame(raf);
    if (!running || !visible) return;
    advance(0.022);
    pushHist(); draw();
    tOut.textContent = t.toFixed(2);
    raf = requestAnimationFrame(loop);
  }

  window.addEventListener("resize", () => { resize(); draw(); });
  window.addEventListener("themechange", () => { readColors(); draw(); });

  readColors(); resize(); init(); setNu();
  if (reduce) { running = false; playBtn.textContent = "play"; for (let k = 0; k < 60; k++) { advance(0.022); pushHist(); } draw(); }
  else loop();
})();
