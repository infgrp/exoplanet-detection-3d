
// ═════════════════════════ 외계 행성 탐사 실험실: 장면 ═════════════════════════
const INFO = {
  star: "<b>중심별</b> — 행성이 공전하는 별. 가장자리로 갈수록 어둡게 보인다(<b>주연 감광</b>). 그래서 식이 일어나는 동안 밝기 곡선의 바닥이 평평하지 않고 둥글다.",
  planet: "<b>외계 행성</b> — 스스로 빛을 내지 않아 직접 보기 어렵다. 중심별의 밝기 변화나 움직임으로 존재를 알아낸다.",
  obs: "<b>관측자(지구)</b> — 별이 너무 멀어 점으로만 보인다. 그 점의 밝기와 스펙트럼이 시간에 따라 변하는 것을 잰다.",
  lens: "<b>렌즈별</b> — 관측자와 배경별 사이를 지나가는 앞쪽 별. 중력으로 배경별의 빛을 휘게 해 렌즈 구실을 한다. 어두워서 보이지 않아도 된다.",
  lplanet: "<b>렌즈별의 행성</b> — 행성의 중력도 빛을 조금 더 휘게 한다. 배경별의 상이 행성 가까이를 지날 때 밝기가 짧게 한 번 더 변한다.",
  src: "<b>배경별(광원)</b> — 훨씬 멀리 있는 뒤쪽 별. 미세 중력 렌즈 현상에서 밝기가 변하는 것은 이 별이다.",
  ring: "<b>아인슈타인 고리</b> — 관측자·렌즈별·배경별이 정확히 한 줄로 서면 배경별의 상이 이 고리 모양이 된다. 고리의 각반지름 θ_E 는 렌즈의 질량이 클수록 크다.",
  img: "<b>배경별의 상</b> — 빛이 렌즈별의 양쪽으로 휘어 들어와 상이 둘로 갈라진다. 상의 넓이가 원래보다 넓어진 만큼 밝게 보인다. 실제로는 두 상이 너무 가까워 하나로 합쳐져 보인다.",
  bary: "<b>공통 질량 중심</b> — 별과 행성은 이 점을 중심으로 같은 주기로 공전한다. 별이 훨씬 무거워 별의 궤도는 아주 작다.",
  tube: "<b>식이 보이는 통로</b> — 관측자가 보는 별 원반을 시선 방향으로 늘인 기둥. 행성이 이 안을 지나갈 때만 식 현상이 일어난다.",
};
const fx = (v, n = 2) => (v < 0 ? "−" : "") + Math.abs(v).toFixed(n);
function fmtT(d) { const a = Math.abs(d); return a < 2 ? fx(d * 24, 1) + " 시간" : a < 800 ? fx(d, a < 20 ? 2 : 1) + " 일" : fx(d / 365.25, 2) + " 년"; }
function sld(id, label, min, max, step, val) { return `<label class="sld"><span>${label}</span><input type="range" id="${id}" min="${min}" max="${max}" step="${step}" value="${val}"><b id="${id}V"></b></label>`; }
function refresh() { lastT = -1; }
function onIn(id, f) { const e = $(id); if (e) e.oninput = () => { f(+e.value); refresh(); }; }
function setV(id, v) { const e = $(id); if (e && +e.value !== v) e.value = v; }
function txt(id, s) { const e = $(id); if (e && e.innerHTML !== s) e.innerHTML = s; }
function optBtns(sel, cur, f) { document.querySelectorAll(sel).forEach((b) => { b.classList.toggle("on", b.dataset.v === cur); b.onclick = () => { f(b.dataset.v); refresh(); }; }); }
// 공용 조명·재질
const starLight = new B.PointLight("starL", V.Zero(), scene); starLight.intensity = 0; starLight.specular = new C3(0.2, 0.2, 0.2);
function lights(h, s, p) { hemi.intensity = h; sun.intensity = s; starLight.intensity = p; }
function persp() {
  camera.mode = B.Camera.PERSPECTIVE_CAMERA; camera.lowerRadiusLimit = 3; camera.upperRadiusLimit = 80; camera.minZ = 0.05; camera.maxZ = 10000;
  camera.wheelDeltaPercentage = 0; camera.fov = 0.8;
}
const texCache = {};
function texMat(file, o = {}) {
  const k = file + JSON.stringify(o); if (texCache[k]) return texCache[k];
  const m = new B.StandardMaterial("tm" + k, scene), t = new B.Texture("textures/" + file, scene);
  if (o.emis) { m.emissiveTexture = t; m.diffuseColor = C3.Black(); m.specularColor = C3.Black(); m.disableLighting = true; }
  else { m.diffuseTexture = t; m.specularColor = new C3(0.08, 0.08, 0.08); m.emissiveColor = new C3(o.e || 0, o.e || 0, o.e || 0); }
  if (o.limb) { const f = new B.FresnelParameters(); f.bias = 0; f.power = 0.75; f.leftColor = new C3(0.3, 0.14, 0.04); f.rightColor = new C3(1.25, 1.2, 1.1); m.emissiveFresnelParameters = f; }
  return (texCache[k] = m);
}
function coronaMat() {
  if (texCache.corona) return texCache.corona;
  const dt = new B.DynamicTexture("cor", { width: 256, height: 256 }, scene, true), g = dt.getContext();
  const gr = g.createRadialGradient(128, 128, 30, 128, 128, 128);
  gr.addColorStop(0, "rgba(255,210,130,0.0)"); gr.addColorStop(0.28, "rgba(255,200,120,0.55)"); gr.addColorStop(0.5, "rgba(255,150,70,0.16)"); gr.addColorStop(1, "rgba(255,120,40,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 256, 256); dt.hasAlpha = true; dt.update();
  const m = new B.StandardMaterial("corM", scene); m.emissiveTexture = dt; m.opacityTexture = dt; m.diffuseColor = C3.Black(); m.specularColor = C3.Black(); m.disableLighting = true; m.backFaceCulling = false;
  return (texCache.corona = m);
}
function ball(d, mat, info, seg = 24) { const m = B.MeshBuilder.CreateSphere("b", { diameter: d, segments: seg }, scene); m.material = mat; if (info) m.metadata = { info }; else m.isPickable = false; return m; }
function line(pts, hex, dashed) {
  const l = dashed ? B.MeshBuilder.CreateDashedLines("dl", { points: pts, dashSize: 2, gapSize: 1.4, dashNb: Math.max(20, pts.length) }, scene) : B.MeshBuilder.CreateLines("ln", { points: pts }, scene);
  l.color = C3.FromHexString(hex); l.isPickable = false; return l;
}
function circlePts(r, n, f) { const p = []; for (let i = 0; i <= n; i++) { const a = (i / n) * TAU; p.push(f(r * Math.cos(a), r * Math.sin(a))); } return p; }
function starfield(n, R) {
  const d = new Dyn(sphereM(4), n, "#ffffff", null, UNLIT); seed = 11;
  for (let i = 0; i < n; i++) { const p = randDir().scale(R * rr(0.9, 1.1)); const s = R * rr(0.0025, 0.007); d.set(i, p, null, s); const w = rr(0.35, 1); d.setCol(i, [w, w, w * rr(0.85, 1.1)]); }
  d.flush(true); return d;
}
function arrowNode(hex) {
  const n = new B.TransformNode("ar", scene), m = M(hex, { e: 0.8 });
  const a = B.MeshBuilder.CreateCylinder("as", { height: 0.78, diameter: 0.09 }, scene); a.position.y = 0.39; a.material = m; a.parent = n; a.isPickable = false;
  const h = B.MeshBuilder.CreateCylinder("ah", { height: 0.24, diameterTop: 0, diameterBottom: 0.24 }, scene); h.position.y = 0.88; h.material = m; h.parent = n; h.isPickable = false;
  n.rotationQuaternion = new B.Quaternion(); return n;
}
function setArrow(n, p, dir, len) { n.position.copyFrom(p); if (len < 1e-4) { n.setEnabled(false); return; } n.setEnabled(true); upTo(dir, n.rotationQuaternion); n.scaling.setAll(len); }
// 그래프 도구
const FONT_D = Object.getOwnPropertyDescriptor(CanvasRenderingContext2D.prototype, "font");
function gctx(id) {   // 그래프 글자를 1.3배로 키운다(공용 틀의 축 글자가 작아서)
  const cv = $(id); if (!cv) return null; const g = cv.getContext("2d"); g.clearRect(0, 0, cv.width, cv.height); g.cv = cv;
  if (!g._big) { g._big = true; Object.defineProperty(g, "font", { get() { return FONT_D.get.call(this); }, set(v) { FONT_D.set.call(this, v.replace(/(\d+(?:\.\d+)?)px/, (m, n) => (+n * 1.3).toFixed(1) + "px")); } }); }
  return g;
}
function poly(g, a, xs, ys, col, lw, upto, dash) {
  g.strokeStyle = col; g.lineWidth = lw; g.setLineDash(dash || []); g.beginPath(); let st = false;
  for (let i = 0; i < xs.length; i++) { if (upto !== undefined && xs[i] > upto) break; const X = a.X(xs[i]), Y = a.Y(ys[i]); st ? g.lineTo(X, Y) : g.moveTo(X, Y); st = true; }
  g.stroke(); g.setLineDash([]);
}
function dot(g, x, y, col, r = 7) { g.fillStyle = col; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); g.strokeStyle = "#0b1522"; g.lineWidth = 2; g.stroke(); }
const interp = (xs, ys, x) => { if (x <= xs[0]) return ys[0]; const n = xs.length; if (x >= xs[n - 1]) return ys[n - 1]; const f = ((x - xs[0]) / (xs[n - 1] - xs[0])) * (n - 1), i = Math.floor(f); return lerp(ys[i], ys[Math.min(n - 1, i + 1)], f - i); };

// 주 그래프는 3D 장면 아래쪽에 겹쳐 놓는다(스크롤 없이 바로 보이게)
const OV = document.createElement("div"); OV.id = "ov";
OV.innerHTML = `<div class="ovb" id="ovL"><h4></h4><canvas id="g1" class="gr" width="760" height="300"></canvas></div><div class="ovb" id="ovR"><h4></h4><canvas id="g2" class="gr" width="760" height="300"></canvas></div>`;
$("stage").appendChild(OV);
function setOv(l, r, h = 300) {
  const L0 = $("ovL"), R0 = $("ovR"); L0.style.display = l ? "" : "none"; R0.style.display = r ? "" : "none";
  if (l) { L0.firstChild.innerHTML = l; $("g1").height = h; } if (r) R0.firstChild.innerHTML = r;
}
// ═════════════════════════ ① 식 현상 ═════════════════════════
const T = { Rs: 1.155, Ms: 1.12, Rp: 15.2, a: 0.0472, inc: 86.7, view: "orbit", dirty: true, d: null, pre: "hd" };
const TPRE = {
  hd: { n: "HD 209458 b", Rs: 1.155, Ms: 1.12, Rp: 15.2, a: 0.0472, inc: 86.7 },
  jup: { n: "태양–목성", Rs: 1, Ms: 1, Rp: 11.2, a: 5.2, inc: 90 },
  earth: { n: "태양–지구", Rs: 1, Ms: 1, Rp: 1, a: 1, inc: 90 },
  nept: { n: "해왕성 크기 · 10일 궤도", Rs: 0.8, Ms: 0.8, Rp: 3.9, a: 0.085, inc: 89.2 },
};
function tCalc() {
  T.a = Math.max(T.a, 2.2 * T.Rs * RSUN_AU);
  const k = (T.Rp * RE_RS) / T.Rs, aR = T.a / (T.Rs * RSUN_AU), ci = Math.cos(T.inc * DEG), si = Math.sin(T.inc * DEG), b = aR * ci, P = 365.25 * Math.sqrt(T.a ** 3 / T.Ms);
  const has = b < 1 + k, T14 = has ? (P / Math.PI) * Math.asin(Math.min(1, Math.sqrt((1 + k) ** 2 - b * b) / (aR * si))) : 0;
  const depth = has ? 1 - flux(b, k) : 0, W = ((1.25 * P) / (Math.PI * aR)) * (1 + k);
  const d = (T.d = { k, aR, b, P, T14, has, depth, W, ci, si });
  const fAt = (t) => { const ph = (TAU * t) / P, c = Math.cos(ph); if (c <= 0) return 1; return flux(Math.hypot(aR * Math.sin(ph), aR * c * ci), k); };
  d.fAt = fAt;
  const n1 = 700; d.x1 = []; d.y1 = [];
  for (let j = 0; j <= n1; j++) { const t = (-0.5 + (2 * j) / n1) * P, h = P / n1; let f = fAt(t); if (has && (Math.abs(t) <= h || Math.abs(t - P) <= h)) f = 1 - depth; d.x1.push(t); d.y1.push(f); }
  const n2 = 320; d.x2 = []; d.y2 = [];
  for (let j = 0; j <= n2; j++) { const t = -W + (2 * W * j) / n2; d.x2.push(t); d.y2.push(fAt(t)); }
}
function tTime(t) { const d = T.d; return t < 12 ? (-0.5 + t / 6) * d.P : lerp(-d.W, d.W, (t - 12) / 12); }
const TS = {};
function tView(v, tw) {
  T.view = v; const d = T.d;
  if (v === "obs") { camera.mode = B.Camera.ORTHOGRAPHIC_CAMERA; setCam([V.Zero(), d.aR * 1.2 + 40, -Math.PI / 2, Math.PI / 2]); }
  else { camera.mode = B.Camera.PERSPECTIVE_CAMERA; const c = [V.Zero(), Math.max(8, d.aR * 2.5), -Math.PI / 2 - 0.5, 1.02]; tw ? camTo(c[0], c[1], c[2], c[3], 900) : setCam(c); }
  document.querySelectorAll("#tview button").forEach((b) => b.classList.toggle("on", b.dataset.v === v));
}
function buildTransit() {
  setOv("별의 겉보기 밝기 — 두 주기", "식이 일어나는 동안 — 시간 확대");
  persp(); camera.upperRadiusLimit = 8000; camera.maxZ = 60000; camera.minZ = 0.3; camera.wheelDeltaPercentage = 0.02; lights(0.04, 0, 1.6);
  tCalc(); sky(0);
  TS.star = makeStar(1, INFO.star, "t", starTemp(T.Rs));
  TS.planet = planetBall(2, "4k_jupiter.jpg", INFO.planet, { key: "t" });
  TS.orbit = null; TS.sight = null; T.dirty = true;
  tag("중심별", () => (T.view === "obs" ? null : new V(0, 1.5, 0)), "big");
  tag("행성", () => TS.planet.position.add(new V(0, Math.max(T.d.k * 1.3, camera.mode === B.Camera.ORTHOGRAPHIC_CAMERA ? 0.12 : camera.radius * 0.035), 0)), "hot");
  tag("관측자(지구)가 보는 방향 ▶", () => (T.view === "obs" ? null : new V(0, 0, -Math.max(3.2, T.d.aR * 0.72))), "dim");
  tView(T.view);
}
function updTransit(t) {
  const d = T.d;
  if (T.dirty) {
    T.dirty = false; if (TS.orbit) TS.orbit.dispose(); if (TS.sight) TS.sight.dispose();
    TS.orbit = line(circlePts(d.aR, 256, (x, y) => new V(y, x * d.ci, -x * d.si)), "#6fb8e8");
    TS.sight = line([V.Zero(), new V(0, 0, -d.aR * 1.6)], "#7fe7ff", true);
    TS.planet.scaling.setAll(d.k); const Ts = starTemp(T.Rs); starTint(TS.star, Ts);
    setPlanet(TS.planet, T.Rp < 2 ? "4k_earth_daymap.jpg" : T.Rp < 6.5 ? "2k_neptune.jpg" : "4k_jupiter.jpg", { lightT: Ts, hot: clamp((Ts * Math.sqrt(1 / (2 * d.aR)) - 700) / 1100), cloud: T.Rp < 2 ? 1 : 0 });
    if (T.view === "obs") camera.radius = d.aR * 1.2 + 40; else camera.radius = Math.max(8, d.aR * 2.5);
  }
  const tt = tTime(t), ph = (TAU * tt) / d.P, c = Math.cos(ph), s = Math.sin(ph);
  TS.planet.position.set(d.aR * s, d.aR * c * d.ci, -d.aR * c * d.si); TS.planet.rotation.y = -ph * 3;
  TS.star.rotation.y = t * 0.02;
  if (camera.mode === B.Camera.ORTHOGRAPHIC_CAMERA) { const h = 2.0, as = canvas.clientWidth / Math.max(1, canvas.clientHeight); camera.orthoTop = h; camera.orthoBottom = -h; camera.orthoLeft = -h * as; camera.orthoRight = h * as; }
  $("time").textContent = fmtT(tt);
}
function uiTransit(t) {
  const d = T.d;
  txt("tRsV", fx(T.Rs, 2) + " R☉"); txt("tRpV", T.Rp < 10 ? fx(T.Rp, 1) + " R⊕" : fx(T.Rp, 1) + " R⊕"); txt("tAV", fx(T.a, T.a < 0.2 ? 4 : 2) + " AU"); txt("tIV", fx(T.inc, 2) + "°");
  const dp = d.depth * 100, dg = dp < 0.1 ? 4 : dp < 1 ? 3 : 2;
  txt("tStats", `<div><small>식의 깊이</small><b>${d.has ? fx(dp, dg) + " %" : "식 없음"}</b></div><div><small>(Rp/R★)²</small><b>${fx(d.k * d.k * 100, dg)} %</b></div><div><small>지속 시간</small><b>${d.has ? fmtT(d.T14) : "—"}</b></div>
    <div><small>공전 주기</small><b>${fmtT(d.P)}</b></div><div><small>a / R★</small><b>${fx(d.aR, d.aR < 100 ? 1 : 0)}</b></div><div><small>식이 보일 확률 R★/a</small><b>${fx(100 / d.aR, 100 / d.aR < 1 ? 2 : 1)} %</b></div>`);
  const now = d.fAt(tTime(t));
  txt("tInfer", d.has ? `관측한 깊이가 <b>${fx(dp, dg)} %</b>이므로 Rp ≈ R★ × √(깊이) = ${fx(T.Rs, 2)} R☉ × ${fx(Math.sqrt(d.depth), 4)} = <b>${fx(Math.sqrt(d.depth) * T.Rs / RE_RS, 1)} R⊕</b> (실제 ${fx(T.Rp, 1)} R⊕). 주연 감광 때문에 가운데를 지날수록 조금 더 깊게 재어진다. 밝기가 줄어드는 간격 <b>${fmtT(d.P)}</b>이 공전 주기이다.`
    : `지금 경사각에서는 행성이 별 원반의 ${fx(d.b, 2)} R★ 바깥을 지나가므로 <b>식이 일어나지 않는다</b>. 경사각이 ${fx(Math.acos(Math.min(1, (1 + d.k) / d.aR)) / DEG, 2)}° 보다 커야 한다.`);
  txt("tNow", `지금 밝기 <b>${now.toFixed(dp < 0.1 ? 6 : 4)}</b>`);
}
function graphTransit(t) {
  const d = T.d, tt = tTime(t), D = d.has ? d.depth : Math.max(d.k * d.k, 1e-6), y0 = 1 - 1.45 * D, y1 = 1 + 0.3 * D;
  const dg = Math.min(7, Math.max(3, Math.ceil(-Math.log10(D)) + 2)), yt = [[1, "1"], [1 - D, (1 - D).toFixed(dg)]];
  let g = gctx("g1");
  if (g) {
    const a = axes(g, 760, 300, 132, 746, 16, 236, -0.5 * d.P, 1.5 * d.P, y0, y1, [[0, "0"], [d.P, fmtT(d.P)]], yt, "시간", 1);
    poly(g, a, d.x1, d.y1, "rgba(255,210,74,.35)", 2.5);
    if (t < 12) { poly(g, a, d.x1, d.y1, "#ffd24a", 4, tt); dot(g, a.X(tt), a.Y(d.fAt(tt)), "#fff"); }
    if (d.has) { g.strokeStyle = "#7fe7ff"; g.lineWidth = 2; const yy = 262; g.beginPath(); g.moveTo(a.X(0), yy - 6); g.lineTo(a.X(0), yy + 6); g.moveTo(a.X(0), yy); g.lineTo(a.X(d.P), yy); g.moveTo(a.X(d.P), yy - 6); g.lineTo(a.X(d.P), yy + 6); g.stroke(); g.fillStyle = "#7fe7ff"; g.font = "20px 'Noto Sans KR', sans-serif"; g.textAlign = "center"; g.fillText("공전 주기", (a.X(0) + a.X(d.P)) / 2, yy + 26); }
    g.save(); g.translate(22, 126); g.rotate(-Math.PI / 2); g.fillStyle = "#a9b9cc"; g.textAlign = "center"; g.font = "21px 'Noto Sans KR', sans-serif"; g.fillText("상대 밝기", 0, 0); g.restore();
  }
  g = gctx("g2");
  if (g) {
    const hW = d.W * 24, a = axes(g, 760, 300, 132, 716, 16, 236, -d.W, d.W, y0, y1, [[-d.W, fx(-hW, 1)], [-d.W / 2, fx(-hW / 2, 1)], [0, "0"], [d.W / 2, "+" + fx(hW / 2, 1)], [d.W, "+" + fx(hW, 1)]], yt, "식의 중심에서 잰 시간 (시간)", 1);
    poly(g, a, d.x2, d.y2, "rgba(255,210,74,.35)", 2.5);
    if (t >= 12) { poly(g, a, d.x2, d.y2, "#ffd24a", 4, tt); dot(g, a.X(tt), a.Y(d.fAt(tt)), "#fff"); }
    if (d.has) {
      const xa = a.X(-d.T14 / 2), xb = a.X(d.T14 / 2), yy = a.Y(1 + 0.16 * D); g.strokeStyle = "#7fe7ff"; g.lineWidth = 2; g.beginPath(); g.moveTo(xa, yy - 6); g.lineTo(xa, yy + 6); g.moveTo(xa, yy); g.lineTo(xb, yy); g.moveTo(xb, yy - 6); g.lineTo(xb, yy + 6); g.stroke();
      g.fillStyle = "#7fe7ff"; g.font = "20px 'Noto Sans KR', sans-serif"; g.textAlign = "center"; g.fillText("지속 시간 " + fmtT(d.T14), (xa + xb) / 2, yy - 10 < 20 ? yy + 26 : yy - 10);
      const xm = a.X(0) + 60, ya = a.Y(1), yb = a.Y(1 - D); g.strokeStyle = "#ff9a5a"; g.beginPath(); g.moveTo(xm, ya); g.lineTo(xm, yb); g.moveTo(xm - 6, ya); g.lineTo(xm + 6, ya); g.moveTo(xm - 6, yb); g.lineTo(xm + 6, yb); g.stroke();
      g.fillStyle = "#ff9a5a"; g.textAlign = "left"; g.fillText("깊이", xm + 10, (ya + yb) / 2 + 7);
    }
  }
}
function tSet(k, v) { T[k] = v; T.pre = ""; tCalc(); T.dirty = true; document.querySelectorAll("#tpre button").forEach((b) => b.classList.remove("on")); }
function bindTransit() {
  onIn("tRs", (v) => tSet("Rs", v)); onIn("tRp", (v) => tSet("Rp", v)); onIn("tA", (v) => tSet("a", +(10 ** v).toPrecision(3))); onIn("tI", (v) => tSet("inc", v));
  optBtns("#tview button", T.view, (v) => tView(v, false));
  optBtns("#tpre button", T.pre, (v) => { Object.assign(T, TPRE[v]); T.pre = v; tCalc(); T.dirty = true; setV("tRs", T.Rs); setV("tRp", T.Rp); setV("tA", Math.log10(T.a)); setV("tI", T.inc); document.querySelectorAll("#tpre button").forEach((b) => b.classList.toggle("on", b.dataset.v === v)); tView(T.view); });
}

// ═════════════════════════ ② 미세 중력 렌즈 ═════════════════════════
const L = { u0: 0.46, q: 0.003, s: 1.3, al: 300, planet: true, view: "side", tE: 20, rho: 0.01, dirty: true, d: null, A: 1 };
const RE = 2.0, ZD = 13, TSP = 1.5, RHOD = 0.07, NS = 130;
const FS2 = []; for (let i = 0; i < 127; i++) { const r = Math.sqrt((i + 0.5) / 127), a = i * 2.39996323; FS2.push([r * Math.cos(a), r * Math.sin(a)]); }
const NSM = 320, SUNR = []; for (let i = 0; i < NSM; i++) { const r = Math.sqrt((i + 0.5) / NSM), a = i * 2.39996323; SUNR.push([r * Math.cos(a), r * Math.sin(a)]); }
const SUNF = []; for (let i = 0; i < NS; i++) { const r = Math.sqrt((i + 0.5) / NS), a = i * 2.39996323; SUNF.push([r * Math.cos(a), r * Math.sin(a)]); }
function srcPos(tau) { const a = L.al * DEG, c = Math.cos(a), s = Math.sin(a); return [-L.u0 * s + tau * c, L.u0 * c + tau * s]; }
function magAt(z) { return L.planet ? binMagFS(z[0], z[1], L.rho) : pacz(Math.hypot(z[0], z[1])); }
function lCalc() {
  setLens(L.q, L.s);
  const d = (L.d = {}), n = 420; d.x = []; d.y = []; d.y0 = [];
  let dev = 0, tc = 0;
  for (let j = 0; j <= n; j++) {
    const tau = -TSP + (2 * TSP * j) / n, z = srcPos(tau), a0 = pacz(Math.hypot(z[0], z[1])), a = L.planet ? binMagFS(z[0], z[1], L.rho) : a0;
    d.x.push(tau * L.tE); d.y.push(a); d.y0.push(a0); const r = Math.abs(a / a0 - 1); if (r > dev) { dev = r; tc = tau; }
  }
  d.dev = dev; d.tc = tc; d.peak0 = pacz(L.u0);
  // 행성에 의한 변화가 있는 부분만 다시 촘촘히
  d.zx = []; d.zy = []; d.zy0 = [];
  if (L.planet && dev > 0.01) {
    let lo = tc, hi = tc; for (let j = 0; j <= n; j++) if (Math.abs(d.y[j] / d.y0[j] - 1) > Math.max(0.01, dev * 0.05)) { const tau = d.x[j] / L.tE; if (Math.abs(tau - tc) < 0.5) { lo = Math.min(lo, tau); hi = Math.max(hi, tau); } }
    const hw = Math.max(0.04, (hi - lo) * 0.9); d.z0 = (lo + hi) / 2 - hw; d.z1 = (lo + hi) / 2 + hw; BL.warm = false;
    for (let j = 0; j <= 240; j++) { const tau = lerp(d.z0, d.z1, j / 240), z = srcPos(tau); let a = 0; for (const o of FS2) a += binMag(z[0] + o[0] * L.rho, z[1] + o[1] * L.rho); d.zx.push(tau * L.tE); d.zy.push(a / FS2.length); d.zy0.push(pacz(Math.hypot(z[0], z[1]))); }
    { const y = d.zy.slice(); for (let j = 2; j < y.length - 2; j++) d.zy[j] = (y[j - 2] + 2 * y[j - 1] + 3 * y[j] + 2 * y[j + 1] + y[j + 2]) / 9; }   // 표본 잡음을 조금 고른다
    for (let j = 0; j <= n; j++) if (d.x[j] >= d.zx[0] && d.x[j] <= d.zx[240]) d.y[j] = interp(d.zx, d.zy, d.x[j]);
  }
  // 증폭 지도와 화선
  const N = 72, cv = (d.map = d.map || document.createElement("canvas")); cv.width = cv.height = N; const g = cv.getContext("2d"), im = g.createImageData(N, N);
  BL.warm = false;
  for (let iy = 0; iy < N; iy++) for (let ix = 0; ix < N; ix++) {
    const x = MAPX0 + ((ix + 0.5) / N) * MAPW, y = MAPW / 2 - ((iy + 0.5) / N) * MAPW, a = L.planet ? binMag(x, y) : pacz(Math.hypot(x, y)), v = clamp(Math.log10(a) / 1.2), o = 4 * (iy * N + ix);
    im.data[o] = 18 + 237 * Math.min(1, v * 1.6); im.data[o + 1] = 28 + 200 * v * v; im.data[o + 2] = 60 + 60 * v - 60 * v * v; im.data[o + 3] = 255;
  }
  g.putImageData(im, 0, 0); d.caus = L.planet ? caustics(300) : []; BL.warm = false;
}
const MAPX0 = -1.35, MAPW = 3.3;
const LS = {};
function lView(v) {
  L.view = v;
  if (v === "obs") setCam([V.Zero(), ZD, -Math.PI / 2, Math.PI / 2]); else setCam([new V(0, -2.6, 0), 31, -0.95, 1.22]);
  camera.fov = v === "obs" ? 0.62 : 0.8;
  if (LS.earth) { LS.earth.setEnabled(v !== "obs"); LS.src.setEnabled(v !== "obs"); if (LS.path) LS.path.setEnabled(v !== "obs"); }
  document.querySelectorAll("#lview button").forEach((b) => b.classList.toggle("on", b.dataset.v === v));
}
function buildLens() {
  setOv("배경별의 밝기 변화 <small>점선: 행성이 없을 때</small>", null, 320);
  persp(); lights(0.75, 0.35, 0); lCalc();
  sky(260);
  LS.earth = earthBall(new V(0, 0, -ZD));
  LS.lens = LOOK.flat ? ball(0.46, own("lensS", "#ffb070", 0.95), INFO.lens) : makeStar(0.23, INFO.lens, "lens", 3500);
  LS.pl = ball(0.2, M("#7cc4ff", { e: 0.7 }), INFO.lplanet, 16);
  LS.src = LOOK.flat ? ball(4 * RE * RHOD, own("srcS", "#cfe4ff", 1), INFO.src) : makeStar(2 * RE * RHOD, INFO.src, "src", 6800); LS.src.position.z = ZD;
  LS.ring = line(circlePts(RE, 96, (x, y) => new V(x, y, 0)), "#7fe7ff", true); LS.ring.metadata = { info: INFO.ring };
  LS.ghost = line(circlePts(RE * RHOD, 24, (x, y) => new V(x, y, 0)), "#9db4d0");
  LS.imgs = new Dyn(sphereM(6), NSM * 5, LOOK.flat ? "#ffe9a8" : "#fff4dc", INFO.img, UNLIT); glowMesh(LS.imgs.m);
  const l6 = []; for (let i = 0; i < 5; i++) l6.push([V.Zero(), V.Zero(), V.Zero()]);
  LS.rayPts = l6; LS.rays = B.MeshBuilder.CreateLineSystem("rays", { lines: l6, updatable: true }, scene); LS.rays.color = C3.FromHexString("#ffd24a"); LS.rays.isPickable = false;
  LS.straightPts = [[V.Zero(), V.Zero()]]; LS.straight = B.MeshBuilder.CreateLineSystem("st", { lines: LS.straightPts, updatable: true }, scene); LS.straight.color = C3.FromHexString("#5b6f8a"); LS.straight.isPickable = false;
  LS.path = null; L.dirty = true;
  tag("관측자(지구)", () => (L.view === "obs" ? null : new V(0, 1.0, -ZD)), "big");
  tag("렌즈별", () => new V(0, -0.6, 0), "big");
  tag("행성", () => (L.planet ? new V(L.s * RE, -0.4, 0) : null), "hot");
  tag("배경별(광원)", () => (L.view === "obs" ? null : LS.src.position.add(new V(0, 0.75, 0))), "big");
  tag("아인슈타인 고리", () => (L.view === "obs" ? new V(0, -RE - 0.38, 0) : null), "dim");
  tag("배경별의 상", () => (LS.tagImg ? LS.tagImg : null), "na");
  tag("배경별의 원래 방향", () => (L.view === "obs" ? LS.ghost.position.add(new V(0, -0.3, 0)) : null), "dim");
  lView(L.view);
}
const _p = new V();
function updLens(t) {
  if (L.dirty) {
    L.dirty = false; lCalc(); if (LS.path) LS.path.dispose();
    const a = srcPos(-TSP), b = srcPos(TSP); LS.path = line([new V(2 * RE * a[0], 2 * RE * a[1], ZD), new V(2 * RE * b[0], 2 * RE * b[1], ZD)], "#9db4d0", true); LS.path.setEnabled(L.view !== "obs");
    LS.pl.position.set(L.s * RE, 0, 0); LS.pl.setEnabled(L.planet);
  }
  const tau = lerp(-TSP, TSP, t / TABS.lens.dur), z = srcPos(tau);
  LS.src.position.set(2 * RE * z[0], 2 * RE * z[1], ZD); LS.ghost.position.set(RE * z[0], RE * z[1], 0);
  let n = 0; BL.warm = false;
  const ds = LOOK.flat ? 0.075 : 0.05, put = (x, y) => { _p.set(RE * x, RE * y, 0); LS.imgs.set(n++, _p, null, ds, ds, 0.03); };
  const imgsOf = (zx, zy, f) => {
    if (L.planet) { binMag(zx, zy); for (let i = 0; i < BL.n; i++) f(BL.img[2 * i], BL.img[2 * i + 1]); }
    else { const u = Math.hypot(zx, zy) || 1e-9, r = Math.sqrt(u * u + 4); for (const th of [(u + r) / 2, (u - r) / 2]) f((th * zx) / u, (th * zy) / u); }
  };
  for (const o of LOOK.flat ? SUNF : SUNR) imgsOf(z[0] + o[0] * RHOD, z[1] + o[1] * RHOD, put);
  for (let i = n; i < NSM * 5; i++) LS.imgs.hide(i);
  LS.imgs.flush();
  // 빛의 경로: 배경별 → 렌즈 평면의 상 → 관측자
  let k = 0, best = null; const S = LS.src.position, O = new V(0, 0, -ZD);
  BL.warm = false;
  imgsOf(z[0], z[1], (x, y) => { if (k < 5) { const p = LS.rayPts[k++]; p[0].copyFrom(S); p[1].set(RE * x, RE * y, 0); p[2].copyFrom(O); if (!best || Math.hypot(x, y) > best.r) best = { r: Math.hypot(x, y), p: p[1] }; } });
  for (; k < 5; k++) { const p = LS.rayPts[k]; p[0].copyFrom(S); p[1].copyFrom(S); p[2].copyFrom(S); }
  B.MeshBuilder.CreateLineSystem("rays", { lines: LS.rayPts, instance: LS.rays });
  LS.straightPts[0][0].copyFrom(S); LS.straightPts[0][1].copyFrom(O); B.MeshBuilder.CreateLineSystem("st", { lines: LS.straightPts, instance: LS.straight });
  LS.rays.setEnabled(L.view !== "obs"); LS.straight.setEnabled(L.view !== "obs");
  LS.tagImg = best ? best.p.add(new V(0, best.p.y >= 0 ? 0.8 : -0.8, 0)) : null;
  L.A = interp(L.d.x, L.d.y, tau * L.tE);
  if (!LOOK.flat && glow) glow.intensity = clamp(0.45 + 0.2 * L.A, 0.6, 1.9);   // 상의 빛 번짐은 증폭에 비례
  LS.earth.rotation.y += 0.0008;
  $("time").textContent = fx(tau * L.tE, 1) + " 일";
}
function uiLens() {
  txt("lU0V", fx(L.u0, 2) + " θ<sub>E</sub>"); txt("lQV", L.q < 0.001 ? fx(L.q * 1e4, 1) + "×10⁻⁴" : fx(L.q, 4)); txt("lSV", fx(L.s, 2) + " θ<sub>E</sub>"); txt("lAlV", fx(L.al, 0) + "°");
  const d = L.d, mx = Math.max(...d.y), ms = 0.3 * L.q / (1 + L.q) / 3.003e-6;
  txt("lStats", `<div><small>행성 없을 때 최대</small><b>×${fx(d.peak0, 2)}</b></div><div><small>${L.planet ? "행성 있을 때 최대" : "행성"}</b></small><b>${L.planet ? "×" + fx(mx, 2) : "없음"}</b></div><div><small>행성 질량(별 0.3 M☉)</small><b>${L.planet ? (ms > 300 ? fx(ms / 317.8, 1) + " M<sub>목</sub>" : fx(ms, 0) + " M⊕") : "—"}</b></div>`);
  document.querySelectorAll(".lp").forEach((e) => (e.style.opacity = L.planet ? 1 : 0.4));
}
function graphLens(t) {
  const d = L.d, tau = lerp(-TSP, TSP, t / TABS.lens.dur), tn = tau * L.tE, T0 = -TSP * L.tE, T1 = TSP * L.tE;
  let g = gctx("g1");
  if (g) {
    const mx = Math.min(Math.max(...d.y, d.peak0) * 1.12, Math.max(d.peak0 * 3.2, 6)), ym = Math.max(2.2, mx), st = ym > 12 ? 5 : ym > 5 ? 2 : 1, yt = []; for (let v = 1; v <= ym; v += st) yt.push([v, v === 1 ? "1" : String(v)]);
    const a = axes(g, 760, 320, 84, 746, 16, 250, T0, T1, 0.8, ym, [-30, -20, -10, 0, 10, 20, 30], yt, "최대 접근 때를 0 으로 한 시간 (일)", 1);
    g.save(); g.beginPath(); g.rect(84, 14, 664, 238); g.clip();
    poly(g, a, d.x, d.y0, "rgba(255,255,255,.75)", 2.5, undefined, [9, 7]);
    if (L.planet) { poly(g, a, d.x, d.y, "rgba(255,210,74,.35)", 2.5); poly(g, a, d.x, d.y, "#ffd24a", 4, tn); }
    g.restore(); dot(g, a.X(tn), Math.max(18, a.Y(L.A)), "#fff");
    g.save(); g.translate(26, 134); g.rotate(-Math.PI / 2); g.fillStyle = "#a9b9cc"; g.textAlign = "center"; g.font = "21px 'Noto Sans KR', sans-serif"; g.fillText("밝기 (평소의 몇 배)", 0, 0); g.restore();
  }
  g = gctx("gz");
  if (g) {
    if (!d.zx.length) { g.fillStyle = "#7c8ea4"; g.font = "24px 'Noto Sans KR', sans-serif"; g.textAlign = "center"; g.fillText(L.planet ? "이 경로에서는 행성에 의한 변화가 1 % 보다 작다" : "행성이 없으면 곡선은 좌우 대칭이다", 380, 130); g.font = "21px 'Noto Sans KR', sans-serif"; if (L.planet) g.fillText("경로를 행성의 화선 가까이로 옮겨 보자", 380, 168); }
    else {
      const lo = Math.min(...d.zy, ...d.zy0), hi = Math.max(...d.zy, ...d.zy0), pad = (hi - lo) * 0.12 + 0.02, x0 = d.z0 * L.tE, x1 = d.z1 * L.tE, xt = []; for (let i = 0; i <= 4; i++) { const v = lerp(x0, x1, i / 4); xt.push([v, fx(v, x1 - x0 < 4 ? 2 : 1)]); }
      const yt = []; for (let i = 0; i <= 3; i++) { const v = lerp(lo, hi, i / 3); yt.push([v, v.toFixed(2)]); }
      const a = axes(g, 760, 280, 84, 746, 16, 210, x0, x1, lo - pad, hi + pad, xt, yt, "시간 (일) — 행성에 의한 변화 부분 확대");
      poly(g, a, d.zx, d.zy0, "rgba(255,255,255,.75)", 2.5, undefined, [9, 7]); poly(g, a, d.zx, d.zy, "#ffd24a", 4);
      if (tn >= x0 && tn <= x1) dot(g, a.X(tn), a.Y(interp(d.zx, d.zy, tn)), "#fff");
    }
  }
  g = gctx("gmap");
  if (g) {
    const W = g.cv.width, X = (x) => ((x - MAPX0) / MAPW) * W, Y = (y) => ((MAPW / 2 - y) / MAPW) * W;
    g.imageSmoothingEnabled = true; g.drawImage(d.map, 0, 0, W, W);
    g.strokeStyle = "rgba(127,231,255,.55)"; g.setLineDash([7, 6]); g.lineWidth = 2; g.beginPath(); g.arc(X(0), Y(0), (1 / MAPW) * W, 0, TAU); g.stroke(); g.setLineDash([]);
    g.fillStyle = "#ff4a5a"; for (const p of d.caus) g.fillRect(X(p[0]) - 1.5, Y(p[1]) - 1.5, 3, 3);
    const a = srcPos(-TSP), b = srcPos(TSP); g.strokeStyle = "#fff"; g.lineWidth = 2.5; g.beginPath(); g.moveTo(X(a[0]), Y(a[1])); g.lineTo(X(b[0]), Y(b[1])); g.stroke();
    const z = srcPos(tau); dot(g, X(z[0]), Y(z[1]), "#cfe4ff", 8);
    dot(g, X(0), Y(0), "#ffb070", 7); g.font = "19px 'Noto Sans KR', sans-serif"; g.fillStyle = "#fff"; g.textAlign = "right"; g.fillText("렌즈별", X(0) - 12, Y(0) - 10); g.textAlign = "left";
    if (L.planet) {
      dot(g, X(L.s), Y(0), "#7cc4ff", 5); g.fillStyle = "#bfe2ff"; g.fillText("행성", X(L.s) + 8, Y(0) - 10);
      const cx = L.s - 1 / L.s; g.strokeStyle = "#ff9aa5"; g.lineWidth = 1.5; g.beginPath(); g.arc(X(cx), Y(0), 22, 0, TAU); g.stroke(); g.fillStyle = "#ff9aa5"; g.fillText("행성의 화선", X(cx) - 44, Y(0) + (L.s > 1 ? 46 : 84));
    }
    g.fillStyle = "#a9b9cc"; g.fillText("흰 선: 배경별이 지나가는 길", 10, W - 12);
  }
}
function lSet(k, v) { L[k] = v; L.dirty = true; }
function bindLens() {
  onIn("lU0", (v) => lSet("u0", v)); onIn("lQ", (v) => lSet("q", +(10 ** v).toPrecision(2))); onIn("lS", (v) => lSet("s", v)); onIn("lAl", (v) => lSet("al", v));
  optBtns("#lview button", L.view, (v) => lView(v));
  optBtns("#lpl button", L.planet ? "1" : "0", (v) => { lSet("planet", v === "1"); document.querySelectorAll("#lpl button").forEach((b) => b.classList.toggle("on", b.dataset.v === v)); });
  const aim = $("lAim"); if (aim) aim.onclick = () => {
    let al = L.al; if (Math.abs(Math.sin(al * DEG)) < 0.35) al = 300; let u0 = -(L.s - 1 / L.s) * Math.sin(al * DEG); if (u0 < 0) { al = (360 - al) % 360; u0 = -u0; }
    if (u0 < 0.02) u0 = 0.02; L.al = al; L.u0 = +u0.toFixed(3); L.planet = true; L.dirty = true; setV("lU0", L.u0); setV("lAl", L.al);
    document.querySelectorAll("#lpl button").forEach((b) => b.classList.toggle("on", b.dataset.v === "1")); refresh();
  };
}

// ═════════════════════════ ③ 시선 속도 ═════════════════════════
const R = { Ms: 1.11, Mp: 0.47, a: 0.0527, inc: 90, pre: "peg", d: null };
const RPRE = { peg: { Ms: 1.11, Mp: 0.47, a: 0.0527, inc: 90 }, jup: { Ms: 1, Mp: 1, a: 5.2, inc: 90 }, earth: { Ms: 1, Mp: ME_MJ, a: 1, inc: 90 } };
const RS = {}, RPL = 6.5;
const LINES = [[393.4, "Ca K"], [396.8, "Ca H"], [430.8, "G"], [486.1, "Hβ"], [518.4, "Mg"], [527.0, "Fe"], [589.3, "Na D"], [656.3, "Hα"]];
function rCalc() { R.d = rvK(R.Ms, R.Mp, R.a, R.inc); const mu = (R.Mp * MJ_MS) / R.Ms; R.d.rs = clamp(0.5 + 0.3 * (Math.log10(mu) + 3), 0.16, 1.3); }
function rBasis() { const i = R.inc * DEG; return [new V(1, 0, 0), new V(0, Math.cos(i), Math.sin(i))]; }
function buildRV() {
  setOv("별의 시선 속도 곡선", null);
  persp(); lights(0.1, 0, 1.5); rCalc(); sky(220);
  RS.star = makeStar(1.0, INFO.star, "r", 5772); RS.planet = planetBall(0.7, "4k_jupiter.jpg", INFO.planet, { key: "r" });
  RS.earth = earthBall(new V(0, 0, -13));
  RS.bary = ball(0.16, M("#ffffff", { e: 1 }), INFO.bary, 10);
  line([new V(0, 0, -12.2), new V(0, 0, -2)], "#7fe7ff", true);
  RS.vel = arrowNode("#ffffff"); RS.vr = arrowNode("#ff5a4a"); RS.vrB = arrowNode("#4aa8ff");
  RS.orb = null; RS.sorb = null; R.dirty = true;
  tag("관측자(지구)", new V(0, 1.0, -13), "big"); tag("시선 방향", new V(0, 0.35, -7.5), "dim");
   tag("중심별", () => RS.star.position.add(new V(0, -1.45, 0)), "big"); tag("행성", () => RS.planet.position.add(new V(0, 0.65, 0)), "hot");
  tag("시선 방향 성분", () => (Math.abs(RS.vrNow || 0) > 0.15 ? RS.star.position.add(new V(0, 1.75, 1.3 * RS.vrNow)) : null), "val");
}
function updRV(t) {
  const d = R.d, [e1, e2] = rBasis();
  if (R.dirty) {
    R.dirty = false; if (RS.orb) RS.orb.dispose(); if (RS.sorb) RS.sorb.dispose();
    RS.orb = line(circlePts(RPL, 128, (x, y) => e1.scale(x).add(e2.scale(y))), "#6fb8e8"); RS.sorb = line(circlePts(d.rs, 64, (x, y) => e1.scale(x).add(e2.scale(y))), "#ffd24a");
    RS.planet.scaling.setAll(clamp(0.45 + 0.25 * Math.log10(R.Mp / 0.003), 0.4, 1.5));
    const Ts = clamp(5772 * R.Ms ** 0.5, 2800, 9500), aR = R.a / (R.Ms ** 0.8 * RSUN_AU); starTint(RS.star, Ts);
    setPlanet(RS.planet, R.Mp < 0.02 ? "4k_earth_daymap.jpg" : R.Mp < 0.2 ? "2k_neptune.jpg" : "4k_jupiter.jpg", { lightT: Ts, hot: clamp((Ts * Math.sqrt(1 / (2 * aR)) - 700) / 1100), cloud: R.Mp < 0.02 ? 1 : 0, light: RS.star.position });
  }
  const ph = (TAU * t) / 6, c = Math.cos(ph), s = Math.sin(ph);
  RS.planet.position.copyFrom(e1.scale(RPL * c).add(e2.scale(RPL * s))); RS.star.position.copyFrom(e1.scale(-d.rs * c).add(e2.scale(-d.rs * s)));
  const vdir = e1.scale(s).add(e2.scale(-c)), vr = vdir.z;   // +z 는 관측자에게서 멀어지는 쪽
  RS.vrNow = vr; const ap = RS.star.position.add(new V(0, 1.25, 0)); setArrow(RS.vel, ap, vdir, 2.4);
  setArrow(RS.vr, ap, new V(0, 0, 1), vr > 0 ? 2.4 * vr : 0); setArrow(RS.vrB, ap, new V(0, 0, -1), vr < 0 ? -2.4 * vr : 0);
  R.v = -d.K90 * c * Math.sin(R.inc * DEG) ; R.vn = vr; RS.planet.rotation.y -= 0.01; RS.earth.rotation.y += 0.0008;
  $("time").textContent = fmtT((t / 6) * d.P * 365.25);
}
const fK = (k) => { const a = Math.abs(k); return (a >= 100 ? fx(k, 0) : a >= 10 ? fx(k, 1) : fx(k, 2)) + " m/s"; };
function uiRV() {
  const d = R.d, me = R.Mp / ME_MJ;
  txt("rMsV", fx(R.Ms, 2) + " M☉"); txt("rMpV", me < 30 ? fx(me, 1) + " M⊕" : fx(R.Mp, 2) + " M<sub>목</sub>"); txt("rAV", fx(R.a, R.a < 0.2 ? 4 : 2) + " AU"); txt("rIV", fx(R.inc, 0) + "°");
  txt("rStats", `<div><small>시선 속도 변화 폭 K</small><b>${fK(d.K)}</b></div><div><small>공전 주기</small><b>${fmtT(d.P * 365.25)}</b></div><div><small>별의 궤도 반지름</small><b>${d.aStarKm > 1e4 ? fx(d.aStarKm / 1e4, 1) + "만 km" : fx(d.aStarKm, 0) + " km"}</b></div>`);
  const dl = (589.3 * R.v) / C_MS;
  txt("rNow", `지금 시선 속도 <b>${R.v >= 0 ? "+" : ""}${fK(R.v)}</b> — ${Math.abs(R.v) < d.K90 * 0.03 + 1e-9 ? "시선 방향 속도 없음" : R.v > 0 ? "<span style='color:#ff8a7a'>멀어짐 → 적색 편이</span>" : "<span style='color:#7cc4ff'>다가옴 → 청색 편이</span>"}<br>Na D 선(589.3 nm)의 실제 파장 변화 Δλ = ${dl >= 0 ? "+" : "−"}${Math.abs(dl).toExponential(1).replace("e", "×10^")} nm`);
}
function wl2rgb(w) {
  let r = 0, g = 0, b = 0;
  if (w < 440) { r = (440 - w) / 60; b = 1; } else if (w < 490) { g = (w - 440) / 50; b = 1; } else if (w < 510) { g = 1; b = (510 - w) / 20; } else if (w < 580) { r = (w - 510) / 70; g = 1; } else if (w < 645) { r = 1; g = (645 - w) / 65; } else r = 1;
  const f = w < 420 ? 0.35 + (0.65 * (w - 380)) / 40 : w > 690 ? 0.35 + (0.65 * (720 - w)) / 30 : 1;
  return `rgb(${Math.round(255 * r * f)},${Math.round(255 * g * f)},${Math.round(255 * b * f)})`;
}
let specBg = null, specNoise = null; const WEAK = [];
{ let sd = 7; const rn = () => ((sd = (sd * 16807) % 2147483647) / 2147483647); for (let i = 0; i < 50; i++) WEAK.push([388 + 314 * rn(), 0.08 + 0.3 * rn() * rn(), 0.7 + 0.9 * rn()]); }
function photoSpec(g, X, y, h, sh, noisy) {   // 연속 스펙트럼 위의 어두운 흡수선(가우스 모양) + 잡음
  const W = 760; g.drawImage(specBg, 0, y, W, h);
  const ln = (w, depth, wd) => { const x = X(w + sh); for (let k = 3; k >= 1; k--) { g.fillStyle = `rgba(3,5,9,${(depth * (k === 1 ? 0.9 : k === 2 ? 0.45 : 0.2)).toFixed(3)})`; g.fillRect(x - (wd * k) / 2, y, wd * k, h); } };
  for (const [w, d, wd] of WEAK) ln(w, d, wd); for (const [w] of LINES) ln(w, 1, w > 600 || w < 400 ? 3.4 : 2.6);
  const gr = g.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, "rgba(0,0,0,.55)"); gr.addColorStop(0.18, "rgba(0,0,0,0)"); gr.addColorStop(0.82, "rgba(0,0,0,0)"); gr.addColorStop(1, "rgba(0,0,0,.55)"); g.fillStyle = gr; g.fillRect(0, y, W, h);
  if (noisy) {
    if (!specNoise) { specNoise = document.createElement("canvas"); specNoise.width = 380; specNoise.height = 24; const c = specNoise.getContext("2d"), im = c.createImageData(380, 24); let sd = 3; for (let i = 0; i < im.data.length; i += 4) { sd = (sd * 16807) % 2147483647; const v = sd / 2147483647; im.data[i] = im.data[i + 1] = im.data[i + 2] = v > 0.5 ? 255 : 0; im.data[i + 3] = 46 * Math.abs(v - 0.5) * 2; } c.putImageData(im, 0, 0); }
    g.drawImage(specNoise, 10, y, W - 20, h);
  }
}
function graphRV(t) {
  const d = R.d, P = d.P * 365.25, Ks = d.K90 * 1.3, K = d.K;
  let g = gctx("g1");
  if (g) {
    const yt = [[0, "0"]]; if (K > d.K90 * 0.18) { yt.push([K, "+" + fK(K).replace(" m/s", "")], [-K, fK(-K).replace(" m/s", "")]); }
    const a = axes(g, 760, 300, 104, 746, 16, 236, 0, 2 * P, -Ks, Ks, [[0, "0"], [P, fmtT(P)], [2 * P, fmtT(2 * P)]], yt, "시간", 0);
    const f = (x) => -K * Math.cos((TAU * x) / P), tn = (t / 6) * P;
    curve(g, f, 0, 2 * P, a.X, a.Y, "rgba(255,210,74,.35)", 2.5); curve(g, f, 0, tn, a.X, a.Y, "#ffd24a", 4); dot(g, a.X(tn), a.Y(f(tn)), "#fff");
    g.font = "19px 'Noto Sans KR', sans-serif"; g.textAlign = "left"; g.textAlign = "center"; g.fillStyle = "#ff8a7a"; g.fillText("멀어짐(적색 편이)", a.X(P), 38); g.fillStyle = "#7cc4ff"; g.fillText("다가옴(청색 편이)", a.X(P / 2), 226);
    g.save(); g.translate(24, 126); g.rotate(-Math.PI / 2); g.fillStyle = "#a9b9cc"; g.textAlign = "center"; g.font = "21px 'Noto Sans KR', sans-serif"; g.fillText("시선 속도 (m/s)", 0, 0); g.restore();
  }
  g = gctx("gspec");
  if (g) {
    const W = 760, X = (w) => 10 + ((w - 385) / 320) * (W - 20);
    if (!specBg) { specBg = document.createElement("canvas"); specBg.width = W; specBg.height = 4; const h = specBg.getContext("2d"); for (let x = 10; x < W - 10; x++) { h.fillStyle = wl2rgb(385 + ((x - 10) / (W - 20)) * 320); h.fillRect(x, 0, 1, 4); } }
    const sh = d.K90 > 0 ? 9 * (R.v / d.K90) : 0;
    g.font = "19px 'Noto Sans KR', sans-serif"; g.textAlign = "left"; g.fillStyle = "#a9b9cc"; g.fillText("실험실에서 잰 흡수선(기준)", 10, 24); g.fillText("관측한 별빛의 흡수선", 10, 136);
    if (LOOK.flat) { g.drawImage(specBg, 0, 34, W, 48); g.drawImage(specBg, 0, 146, W, 48); g.fillStyle = "#05080d"; for (const [w] of LINES) { g.fillRect(X(w) - 1.5, 34, 3, 48); g.fillRect(X(w + sh) - 1.5, 146, 3, 48); } }
    else { photoSpec(g, X, 34, 48, 0, false); photoSpec(g, X, 146, 48, sh, true); }
    g.strokeStyle = "rgba(255,255,255,.45)"; g.setLineDash([4, 5]); g.lineWidth = 1; for (const [w] of LINES) { g.beginPath(); g.moveTo(X(w), 82); g.lineTo(X(w), 92); g.stroke(); } g.setLineDash([]);
    g.textAlign = "center"; g.fillStyle = "#7c8ea4"; g.font = "16px 'Noto Sans KR', sans-serif"; for (const [w, n] of LINES) if (n !== "Ca H" && n !== "Fe") g.fillText(n, X(w), 110);
    g.font = "17px 'Noto Sans KR', sans-serif"; g.fillStyle = "#7c8ea4"; g.textAlign = "left"; g.fillText("◀ 짧은 파장(파랑)", 10, 218); g.textAlign = "right"; g.fillText("긴 파장(빨강) ▶", W - 10, 218);
  }
}
function rSet(k, v) { R[k] = v; R.pre = ""; rCalc(); R.dirty = true; document.querySelectorAll("#rpre button").forEach((b) => b.classList.remove("on")); }
function bindRV() {
  onIn("rMs", (v) => rSet("Ms", v)); onIn("rMp", (v) => rSet("Mp", +(10 ** v).toPrecision(3))); onIn("rA", (v) => rSet("a", +(10 ** v).toPrecision(3))); onIn("rI", (v) => rSet("inc", v));
  optBtns("#rpre button", R.pre, (v) => { Object.assign(R, RPRE[v]); R.pre = v; rCalc(); R.dirty = true; setV("rMs", R.Ms); setV("rMp", Math.log10(R.Mp)); setV("rA", Math.log10(R.a)); setV("rI", R.inc); document.querySelectorAll("#rpre button").forEach((b) => b.classList.toggle("on", b.dataset.v === v)); });
}

// ═════════════════════════ ④ 세 방법 비교 ═════════════════════════
const Cm = { th: 6, dirty: true }, CS = {}, CA = 5, CK = 0.1;
function buildCmp() {
  setOv(null, null);
  persp(); lights(0.1, 0, 1.5); sky(220);
  CS.star = makeStar(1.0, INFO.star, "c", 5772); CS.planet = planetBall(2 * CK * 2.2, "4k_jupiter.jpg", INFO.planet, { key: "c", hot: 0.6 });
  CS.earth = earthBall(new V(0, 0, -15));
  CS.tube = B.MeshBuilder.CreateCylinder("tube", { height: 13.2, diameter: 2, tessellation: 40 }, scene); CS.tube.rotation.x = Math.PI / 2; CS.tube.position.z = -7.6;
  CS.tubeM = own("tubeM", "#7fe7ff", 0.5); CS.tubeM.alpha = 0.13; CS.tubeM.backFaceCulling = false; CS.tube.material = CS.tubeM; CS.tube.metadata = { info: INFO.tube };
  CS.orb = null; Cm.dirty = true;
  tag("관측자(지구)", new V(0, 1.0, -15), "big"); tag("중심별", new V(0, 1.5, 0), "big"); tag("행성", () => CS.planet.position.add(new V(0, 0.55, 0)), "hot");
  tag("식이 보이는 통로(시선 방향)", new V(0, -1.35, -8), "dim");
  tag("식 현상!", () => (Cm.inT ? new V(0, 1.6, -5.2) : null), "na");
}
function updCmp(t) {
  const th = Cm.th * DEG, e2 = new V(0, Math.sin(th), Math.cos(th));
  if (Cm.dirty) { Cm.dirty = false; if (CS.orb) CS.orb.dispose(); CS.orb = line(circlePts(CA, 128, (x, y) => new V(x, 0, 0).add(e2.scale(y))), "#6fb8e8"); }
  const ph = (TAU * t) / 8 + Math.PI / 2, c = Math.cos(ph), s = Math.sin(ph);
  CS.planet.position.set(CA * c, CA * s * e2.y, CA * s * e2.z);
  const p = CS.planet.position; Cm.inT = p.z < 0 && Math.hypot(p.x, p.y) < 1 + CK;
  CS.tubeM.alpha = Cm.inT ? 0.3 : 0.12; CS.planet.rotation.y -= 0.01; CS.earth.rotation.y += 0.0008;
  $("time").textContent = "";
}
function uiCmp() {
  const th = Cm.th * DEG, tr = CA * Math.sin(th) < 1 + CK, rv = Math.cos(th);
  txt("cThV", fx(Cm.th, 0) + "°");
  txt("cLamps", `<tr><td><b>식 현상</b></td><td class="${tr ? "ok" : "no"}">${tr ? "● 관측 가능" : "✕ 식이 일어나지 않음"}</td></tr>
    <tr><td><b>시선 속도 변화</b></td><td class="${rv > 0.05 ? "ok" : "no"}">${rv > 0.05 ? "● 변화 폭이 최대일 때의 " + Math.round(rv * 100) + " %" : "✕ 시선 방향 속도 없음"}</td></tr>
    <tr><td><b>미세 중력 렌즈</b></td><td class="ok">● 궤도면의 방향과 상관없음</td></tr>`);
}
function graphCmp() {
  const g = gctx("gms"); if (!g) return;
  const L0 = 92, R0 = 744, T0 = 16, B0 = 330, X = (a) => L0 + ((Math.log10(a) + 2) / 4) * (R0 - L0), Y = (m) => B0 - ((Math.log10(m) + 1) / 5) * (B0 - T0);
  g.font = "19px 'Noto Sans KR', sans-serif"; g.lineWidth = 1;
  for (const [m, n] of [[0.1, "0.1"], [1, "지구"], [10, "10"], [100, "100"], [317.8, "목성"], [1e4, "10⁴"]]) { g.strokeStyle = "rgba(255,255,255,.09)"; g.beginPath(); g.moveTo(L0, Y(m)); g.lineTo(R0, Y(m)); g.stroke(); g.fillStyle = "#7c8ea4"; g.textAlign = "right"; g.fillText(n, L0 - 8, Y(m) + 6); }
  for (const a of [0.01, 0.1, 1, 10, 100]) { g.strokeStyle = "rgba(255,255,255,.09)"; g.beginPath(); g.moveTo(X(a), T0); g.lineTo(X(a), B0); g.stroke(); g.fillStyle = "#7c8ea4"; g.textAlign = "center"; g.fillText(String(a), X(a), B0 + 24); }
  g.strokeStyle = "#a9b9cc"; g.beginPath(); g.moveTo(L0, T0); g.lineTo(L0, B0); g.lineTo(R0, B0); g.stroke();
  g.textAlign = "right"; g.fillStyle = "#7c8ea4"; g.fillText("궤도 반지름 (AU)", R0, B0 + 50);
  g.save(); g.translate(22, (T0 + B0) / 2); g.rotate(-Math.PI / 2); g.textAlign = "center"; g.fillText("행성 질량 (지구 = 1)", 0, 0); g.restore();
  g.save(); g.beginPath(); g.rect(L0, T0, R0 - L0, B0 - T0); g.clip();
  // 식 현상: 중심별 가까이(식이 보일 확률 R★/a 가 크고 자주 일어남)
  g.fillStyle = "rgba(255,210,74,.26)"; g.beginPath(); g.moveTo(X(0.008), Y(0.6)); g.lineTo(X(0.008), Y(6000)); g.lineTo(X(0.6), Y(6000)); g.lineTo(X(1.6), Y(400)); g.lineTo(X(1.2), Y(3)); g.lineTo(X(0.1), Y(0.6)); g.closePath(); g.fill();
  // 시선 속도: K 가 클수록(무겁고 가까울수록) 쉽다. 경계는 K ≈ 1 m/s (M ∝ √a)
  g.fillStyle = "rgba(124,196,255,.24)"; g.beginPath(); g.moveTo(X(0.012), Y(11 * Math.sqrt(0.012))); g.lineTo(X(8), Y(11 * Math.sqrt(8))); g.lineTo(X(12), Y(300)); g.lineTo(X(12), Y(8000)); g.lineTo(X(0.012), Y(8000)); g.closePath(); g.fill();
  // 미세 중력 렌즈: 중심별에서 1~10 AU (아인슈타인 반지름 부근)
  g.fillStyle = "rgba(255,112,176,.26)"; g.beginPath(); g.ellipse(X(2.6), Y(60), X(2.6) - X(0.55), Y(60) - Y(4500), 0, 0, TAU); g.fill();
  g.restore();
  g.textAlign = "left"; g.font = "bold 20px 'Noto Sans KR', sans-serif"; g.fillStyle = "#ffd24a"; g.fillText("식 현상", X(0.011), Y(1.2)); g.fillStyle = "#7cc4ff"; g.fillText("시선 속도", X(0.03), Y(3200)); g.fillStyle = "#ff8fc2"; g.fillText("미세 중력 렌즈", X(1.25), Y(1.9));
  g.font = "17px 'Noto Sans KR', sans-serif";
  for (const [n, a, m] of [["수", 0.387, 0.055], ["금", 0.723, 0.815], ["지", 1, 1], ["화", 1.524, 0.107], ["목", 5.2, 317.8], ["토", 9.58, 95.2], ["천", 19.2, 14.5], ["해", 30.1, 17.1]]) { dot(g, X(a), Y(m), "#fff", 4.5); g.fillStyle = "#fff"; g.fillText(n, X(a) + 7, Y(m) - 6); }
}
function bindCmp() { onIn("cTh", (v) => { Cm.th = v; Cm.dirty = true; }); }

// ═════════════════════════ 탭 ═════════════════════════
const ONE = (n, d) => [{ n, t0: 0, t1: 1, d }];
const TABS = {
  transit: { name: "① 식 현상", unit: "", build: buildTransit, update: updTransit, dur: 24, loop: true, noGlow: true, cam: [V.Zero(), 22, -Math.PI / 2 - 0.5, 1.02],
    stages: [{ n: "공전하는 동안의 밝기 (두 주기)", t0: 0, t1: 12, d: "행성이 중심별 앞을 지날 때마다 별빛의 일부를 가려 <b>밝기가 주기적으로 줄어든다</b>. 줄어드는 간격이 행성의 공전 주기이다." },
      { n: "식이 일어나는 동안 (시간 확대)", t0: 12, t1: 24, d: "관측자가 보는 별 원반 앞을 행성이 지나간다. 가린 넓이만큼 어두워지므로 <b>식의 깊이 ≈ (행성 반지름 / 별 반지름)²</b> 이다." }],
    onStage: (i) => { if (T.auto !== i) { T.auto = i; tView(i === 1 ? "obs" : "orbit"); } }, ui: uiTransit, graph: graphTransit, bind: bindTransit,
    panel: () => `<section class="card"><h2>식 현상을 이용한 탐사</h2>
      <p>행성의 공전 궤도면이 관측자의 <b>시선 방향과 거의 나란할 때</b>, 행성이 중심별 앞을 지나며 별빛을 가린다. 별의 밝기가 주기적으로 아주 조금 줄어드는 것을 찾아낸다. 장면의 크기와 거리는 <b>실제 비율</b>이다(길이 단위 = 별의 반지름).</p>
      <div class="opts" id="tview"><span class="lab">보는 위치</span><button data-v="orbit">궤도 밖에서</button><button data-v="obs">관측자 시점</button></div>
      <div class="opts" id="tpre"><span class="lab">실제 사례</span><button data-v="hd">HD 209458 b</button><button data-v="jup">태양–목성</button><button data-v="earth">태양–지구</button><button data-v="nept">해왕성 크기</button></div></section>
      <section class="card"><h3>조건 바꾸기</h3>
      ${sld("tRp", "행성 반지름", 0.5, 22, 0.1, T.Rp)}${sld("tRs", "별의 반지름", 0.3, 2, 0.005, T.Rs)}${sld("tA", "궤도 반지름", -2, 0.74, 0.005, Math.log10(T.a))}${sld("tI", "궤도 경사각", 80, 90, 0.01, T.inc)}
      <p style="font-size:12.5px">궤도 경사각은 공전 궤도면에 수직인 축과 시선 방향이 이루는 각이다. <b>90°</b> 이면 궤도면이 시선 방향과 나란하다. 지구는 1 R⊕, 목성은 11.2 R⊕ 이다. 궤도 반지름을 바꾸면 케플러 제3법칙에 따라 주기가 바뀐다.</p>
      <div class="stats" id="tStats"></div></section>
      <section class="card"><p id="tNow" style="font-size:13px"></p><p style="font-size:12.5px">밝기 그래프 두 장은 3D 장면 아래쪽에 있다. 왼쪽은 두 주기 전체, 오른쪽은 식이 일어나는 동안을 시간 확대한 것이다.</p></section>
      <section class="card"><h3>밝기 곡선에서 알아내는 것</h3><p id="tInfer"></p><ul>
        <li><b>깊이</b> → 행성의 반지름(별의 반지름을 알 때)</li><li><b>간격</b> → 공전 주기 → 궤도 반지름</li><li>바닥이 둥근 까닭: 별 원반의 가장자리가 가운데보다 어둡다(주연 감광).</li>
        <li>행성이 클수록, 중심별이 작을수록 깊이가 깊어 찾기 쉽다.</li><li>행성의 <b>질량은 알 수 없다</b>. 시선 속도 변화를 함께 재어야 한다.</li></ul></section>
      ${stagesCard()}${selCard}
      <section class="card"><h3>계산 방법</h3><p style="font-size:12.5px">밝기는 2차 주연 감광 법칙 I(μ) = 1 − u₁(1−μ) − u₂(1−μ)² (u₁ = 0.40, u₂ = 0.26, 태양과 비슷한 별)으로 별 원반의 밝기를 두고, 행성이 가린 부분의 빛을 적분해 구했다. 궤도는 원이고, 행성 자신의 빛과 별 뒤로 숨는 2차 식은 넣지 않았다.</p></section>` },
  lens: { name: "② 미세 중력 렌즈", unit: "", build: buildLens, update: updLens, dur: 18, loop: true, cam: [new V(0, -2.6, 0), 31, -0.95, 1.22],
    stages: ONE("배경별 앞을 렌즈별이 지나간다", "앞쪽 별(렌즈별)의 중력이 뒤쪽 배경별의 빛을 휘게 해 <b>배경별이 밝아졌다 어두워진다</b>. 렌즈별에 행성이 있으면 밝기가 <b>짧게 한 번 더</b> 변한다."),
    meter: () => ["배경별의 밝기", "×" + fx(L.A, 2)], ui: uiLens, graph: graphLens, bind: bindLens,
    panel: () => `<section class="card"><h2>미세 중력 렌즈 현상을 이용한 탐사</h2>
      <p>멀리 있는 <b>배경별</b>과 관측자 사이를 다른 별(<b>렌즈별</b>)이 지나가면, 렌즈별의 중력 때문에 배경별의 빛이 휘어 배경별이 평소보다 밝게 보인다. 렌즈별이 행성을 거느리면 <b>행성의 중력이 밝기를 추가로 변화</b>시킨다.</p>
      <div class="opts" id="lview"><span class="lab">보는 위치</span><button data-v="side">옆에서</button><button data-v="obs">관측자 시점</button></div>
      <div class="opts" id="lpl"><span class="lab">렌즈별의 행성</span><button data-v="1">있음</button><button data-v="0">없음</button></div></section>
      <section class="card"><h3>조건 바꾸기</h3>
      ${sld("lU0", "가장 가까운 거리 u₀", 0.02, 1, 0.01, L.u0)}${sld("lAl", "지나가는 방향", 0, 359, 1, L.al)}
      <div class="lp">${sld("lQ", "행성/별 질량비 q", -4, -2, 0.02, Math.log10(L.q))}${sld("lS", "별–행성 거리 s", 0.5, 1.8, 0.01, L.s)}</div>
      <div class="opts"><button id="lAim">배경별이 행성의 화선을 지나게 맞추기</button></div>
      <div class="stats" id="lStats" style="margin-top:8px"></div></section>
      <section class="card"><h3>행성에 의한 변화 부분 확대</h3><canvas id="gz" class="gr" width="760" height="280"></canvas>
      <div class="legend"><span><i style="background:#fff"></i>행성이 없을 때(점선, 좌우 대칭)</span><span><i style="background:#ffd24a"></i>행성이 있을 때</span></div>
      <p style="font-size:12.5px">전체 밝기 곡선은 3D 장면 왼쪽 아래에 있다.</p></section>
      <section class="card"><h3>증폭 지도와 화선</h3><canvas id="gmap" class="gr" width="660" height="660"></canvas>
      <p style="font-size:12.5px">배경별이 이 지도의 어느 자리에 있느냐에 따라 밝기가 정해진다(밝은 색일수록 크게 증폭). <b style="color:#ff6b7a">빨간 선(화선)</b> 위에서는 증폭이 매우 커진다. 렌즈별 바로 곁의 작은 화선과 행성 쪽의 화선이 있다. 점선 원은 아인슈타인 고리이다.</p></section>
      <section class="card"><h3>알아 두기</h3><ul>
        <li>밝기 변화는 <b>한 번만</b> 일어난다. 같은 배치가 되풀이되지 않기 때문이다. 식 현상·시선 속도와 달리 주기적이지 않다.</li>
        <li>공전 궤도면이 시선 방향과 <b>나란하지 않아도</b> 찾을 수 있다.</li>
        <li>중심별에서 멀리 떨어진 행성, <b>질량이 작은 행성</b>도 찾을 수 있다. 렌즈별이 어두워도 된다.</li>
        <li>행성에 의한 변화가 이어지는 시간은 목성 질량이면 며칠, 지구 질량이면 몇 시간이다. 질량비 q 가 클수록 길다.</li>
        <li>실제로는 갈라진 상이 너무 가까워(1000분의 1초각 정도) 따로 보이지 않고, 합친 밝기만 잰다. 그래서 '미세' 중력 렌즈라고 한다.</li></ul></section>
      ${selCard}
      <section class="card"><h3>계산 방법</h3><p style="font-size:12.5px">렌즈가 하나일 때 증폭은 A(u) = (u²+2) / (u√(u²+4)), u 는 렌즈별과 배경별의 겉보기 거리(θ<sub>E</sub> 단위)이다. 행성이 있을 때는 두 점질량의 렌즈 방정식을 복소 5차 방정식으로 고쳐 풀어 상의 위치와 증폭을 구했다(배경별의 반지름 0.01 θ<sub>E</sub>). 아인슈타인 반지름을 지나는 데 걸리는 시간 t<sub>E</sub> 는 20일로 두었다. 3D 장면의 거리는 줄여 그렸고(관측자–렌즈별 = 렌즈별–배경별), 상의 모양은 배경별을 실제보다 크게(0.07 θ<sub>E</sub>) 그려 나타냈다. 렌즈별과 행성은 이 시간 동안 움직이지 않는다고 보았다.</p></section>` },
  rv: { name: "③ 시선 속도(도플러 효과)", unit: "", build: buildRV, update: updRV, dur: 12, loop: true, noGlow: true, cam: [new V(0, -2.2, -4), 23, -0.55, 1.05],
    stages: ONE("별과 행성이 공통 질량 중심을 돈다", "행성이 공전하면 중심별도 <b>공통 질량 중심</b> 둘레를 작게 돈다. 별이 관측자에게 다가올 때는 흡수선이 <b>청색 편이</b>, 멀어질 때는 <b>적색 편이</b>한다."),
    meter: () => ["별의 시선 속도", (R.v >= 0 ? "+" : "") + fK(R.v)], ui: uiRV, graph: graphRV, bind: bindRV,
    panel: () => `<section class="card"><h2>시선 속도 변화를 이용한 탐사</h2>
      <p>중심별과 행성은 <b>공통 질량 중심</b>을 같은 주기로 공전한다. 별이 시선 방향으로 다가왔다 멀어졌다 하면 <b>도플러 효과</b>로 별빛 흡수선의 파장이 짧아졌다 길어진다. 이 변화를 재면 행성의 존재와 질량을 알 수 있다. 흰 화살표는 별의 속도, 빨강·파랑 화살표는 그 가운데 시선 방향 성분이다.</p>
      <div class="opts" id="rpre"><span class="lab">실제 사례</span><button data-v="peg">페가수스자리 51 b</button><button data-v="jup">태양–목성</button><button data-v="earth">태양–지구</button></div></section>
      <section class="card"><h3>조건 바꾸기</h3>
      ${sld("rMp", "행성 질량", -2.52, 1.11, 0.01, Math.log10(R.Mp))}${sld("rA", "궤도 반지름", -1.7, 0.78, 0.005, Math.log10(R.a))}${sld("rMs", "별의 질량", 0.3, 2, 0.01, R.Ms)}${sld("rI", "궤도 경사각", 0, 90, 1, R.inc)}
      <p style="font-size:12.5px">궤도 경사각 <b>90°</b>: 궤도면이 시선 방향과 나란함(변화 폭 최대). <b>0°</b>: 궤도면이 시선 방향에 수직 — 별이 다가오지도 멀어지지도 않아 <b>변화가 없다</b>.</p>
      <div class="stats" id="rStats"></div></section>
      <section class="card"><h3>별빛의 스펙트럼</h3><canvas id="gspec" class="gr" width="760" height="228"></canvas>
      <p id="rNow" style="font-size:13px"></p><p style="font-size:12.5px">그림의 흡수선 이동은 알아볼 수 있게 <b>크게 과장</b>했다. 실제 변화는 위의 Δλ 처럼 매우 작아 정밀한 분광기가 필요하다.</p></section>
      <section class="card"><h3>알아 두기</h3><ul>
        <li>행성의 <b>질량이 클수록</b>, 중심별에 <b>가까울수록</b>(주기가 짧을수록) 변화 폭 K 가 크다.</li>
        <li>곡선의 주기 = 행성의 공전 주기.</li>
        <li>경사각을 모르면 질량의 <b>최솟값</b>(M sin i)만 알 수 있다. 식 현상도 함께 보이면 경사각을 알아 질량이 정해지고, 반지름과 합쳐 <b>평균 밀도</b>까지 구한다.</li>
        <li>태양–지구의 변화 폭은 약 0.09 m/s 로, 사람이 걷는 속도보다 훨씬 느리다.</li></ul></section>
      ${selCard}
      <section class="card"><h3>계산 방법</h3><p style="font-size:12.5px">원 궤도에서 K = (2πG/P)<sup>1/3</sup> · M<sub>p</sub> sin i / (M★+M<sub>p</sub>)<sup>2/3</sup>. 주기는 케플러 제3법칙으로 구했다. 3D 장면에서 별의 궤도 크기와 행성의 크기는 보이도록 과장했다.</p></section>` },
  cmp: { name: "④ 세 방법 비교", unit: "", build: buildCmp, update: updCmp, dur: 8, loop: true, noGlow: true, cam: [new V(0, 0, -6), 23, -0.6, 1.08],
    stages: ONE("공전 궤도면의 방향에 따라", "행성의 공전 궤도면과 시선 방향이 이루는 각을 바꾸어, 어떤 방법으로 찾을 수 있는지 비교한다."), ui: uiCmp, graph: graphCmp, bind: bindCmp,
    panel: () => `<section class="card"><h2>탐사 방법 비교</h2>
      <p>행성의 공전 궤도면과 시선 방향이 이루는 각을 바꾸어 보자. 파란 기둥은 관측자가 보는 별 원반을 시선 방향으로 늘인 것으로, 행성이 이 안을 지나야 식이 보인다.</p>
      ${sld("cTh", "궤도면과 시선 방향의 각", 0, 90, 1, Cm.th)}
      <table class="cmp" id="cLamps"></table>
      <p style="font-size:12.5px">이 장면은 궤도 반지름이 별 반지름의 5배인 경우이다. 식은 각이 약 13° 보다 작을 때만 보인다. 궤도가 클수록 이 범위는 더 좁아진다(식이 보일 확률 ≈ R★/a).</p></section>
      <section class="card"><h3>세 가지 방법</h3><table class="cmp">
        <tr><th></th><th>식 현상</th><th>시선 속도 변화</th><th>미세 중력 렌즈</th></tr>
        <tr><td>재는 것</td><td>중심별의 밝기 감소</td><td>중심별 흡수선의 파장 변화</td><td>배경별의 밝기 증가</td></tr>
        <tr><td>원리</td><td>행성이 별빛을 가림</td><td>도플러 효과</td><td>중력에 의한 빛의 휨</td></tr>
        <tr><td>알 수 있는 것</td><td>반지름, 공전 주기, 대기 성분</td><td>질량(최솟값), 공전 주기</td><td>질량비, 별과의 거리</td></tr>
        <tr><td>유리한 행성</td><td>반지름이 크고 중심별에 가까운 행성</td><td>질량이 크고 중심별에 가까운 행성</td><td>중심별에서 먼 행성, 질량이 작은 행성도 가능</td></tr>
        <tr><td>궤도면과 시선 방향</td><td>거의 나란해야 함</td><td>수직이면 안 됨</td><td>상관없음</td></tr>
        <tr><td>되풀이</td><td>주기적</td><td>주기적</td><td>한 번뿐</td></tr>
        <tr><td>한계</td><td>식이 보일 확률이 낮음</td><td>작은 행성은 변화가 너무 작음</td><td>다시 관측할 수 없음</td></tr></table></section>
      <section class="card"><h3>방법마다 찾기 쉬운 행성 (도식)</h3><canvas id="gms" class="gr" width="760" height="390"></canvas>
      <p style="font-size:12.5px">가로축은 궤도 반지름, 세로축은 행성 질량(둘 다 로그 눈금)이다. 색칠한 영역은 각 방법으로 찾기 쉬운 범위의 <b>경향</b>을 나타낸 도식이며 실제 발견 자료의 경계가 아니다. 흰 점은 태양계 행성이다. 지금까지 발견된 외계 행성은 대부분 식 현상으로 찾았다.</p></section>
      ${selCard}` },
};
