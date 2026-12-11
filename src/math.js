// ═════════════════════════ 계산(장면과 무관) ═════════════════════════
const TAU = Math.PI * 2, DEG = Math.PI / 180;
const RSUN_AU = 0.00465047;      // 태양 반지름(AU)
const RE_RS = 0.0091577;         // 지구 반지름 / 태양 반지름
const RJ_RE = 11.2;              // 목성 반지름 / 지구 반지름(적도)
const MJ_MS = 9.5458e-4;         // 목성 질량 / 태양 질량
const ME_MJ = 1 / 317.83;        // 지구 질량 / 목성 질량
const AU_KM = 1.495979e8, C_MS = 299792458;

// ── 식 현상: 주연 감광(2차 법칙) I(μ) = 1 − u1(1−μ) − u2(1−μ)²  별 원반에서 행성이 가린 빛의 비율을 적분한다
const LD = [0.40, 0.26];
function flux(z, k) {   // z: 별 중심과 행성 중심의 겉보기 거리(별 반지름 단위), k = Rp/R★
  if (z >= 1 + k) return 1;
  const r0 = Math.max(0, z - k), r1 = Math.min(1, z + k), n = 240, dr = (r1 - r0) / n;
  let sum = 0;
  for (let i = 0; i < n; i++) {
    const r = r0 + (i + 0.5) * dr, mu = Math.sqrt(Math.max(0, 1 - r * r)), I = 1 - LD[0] * (1 - mu) - LD[1] * (1 - mu) * (1 - mu);
    let fr;
    if (r <= k - z) fr = 1;
    else { const c = (r * r + z * z - k * k) / (2 * r * z); fr = c >= 1 ? 0 : c <= -1 ? 1 : Math.acos(c) / Math.PI; }
    sum += I * 2 * r * fr * dr;
  }
  return 1 - sum / (1 - LD[0] / 3 - LD[1] / 6);
}

// ── 미세 중력 렌즈
const pacz = (u) => (u * u + 2) / (u * Math.sqrt(u * u + 4));   // 렌즈가 하나일 때의 증폭
// 다항식(복소 계수, [re, im, re, im, …] 낮은 차수부터)
function pm(a, b) {
  const n = a.length / 2, m = b.length / 2, o = new Array(2 * (n + m - 1)).fill(0);
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) {
    o[2 * (i + j)] += a[2 * i] * b[2 * j] - a[2 * i + 1] * b[2 * j + 1];
    o[2 * (i + j) + 1] += a[2 * i] * b[2 * j + 1] + a[2 * i + 1] * b[2 * j];
  }
  return o;
}
function pa(a, b, sr = 1, si = 0) {   // a + (sr + i si)·b
  const n = Math.max(a.length, b.length), o = new Array(n).fill(0);
  for (let i = 0; i < a.length; i++) o[i] = a[i];
  for (let i = 0; i < b.length; i += 2) { o[i] += sr * b[i] - si * b[i + 1]; o[i + 1] += sr * b[i + 1] + si * b[i]; }
  return o;
}
// Durand–Kerner: 모든 근을 한꺼번에 구한다. rt(Float64Array 2·차수)에 앞선 근이 있으면 거기서 시작한다
function roots(p, rt, warm) {
  const d = p.length / 2 - 1, lr = p[2 * d], li = p[2 * d + 1], l2 = lr * lr + li * li;
  const c = new Float64Array(2 * d);   // 최고차 계수 1 로 맞춘다
  for (let i = 0; i < d; i++) { c[2 * i] = (p[2 * i] * lr + p[2 * i + 1] * li) / l2; c[2 * i + 1] = (p[2 * i + 1] * lr - p[2 * i] * li) / l2; }
  if (!warm) { let ar = 1, ai = 0; for (let i = 0; i < d; i++) { rt[2 * i] = ar * 1.1; rt[2 * i + 1] = ai * 1.1; const t = ar * 0.4 - ai * 0.9; ai = ar * 0.9 + ai * 0.4; ar = t; } }
  for (let it = 0; it < 200; it++) {
    let mx = 0;
    for (let i = 0; i < d; i++) {
      const zr = rt[2 * i], zi = rt[2 * i + 1];
      let pr = 1, pi = 0;   // 호너
      for (let j = d - 1; j >= 0; j--) { const t = pr * zr - pi * zi + c[2 * j]; pi = pr * zi + pi * zr + c[2 * j + 1]; pr = t; }
      let qr = 1, qi = 0;
      for (let j = 0; j < d; j++) if (j !== i) { const ar = zr - rt[2 * j], ai = zi - rt[2 * j + 1], t = qr * ar - qi * ai; qi = qr * ai + qi * ar; qr = t; }
      const q2 = qr * qr + qi * qi; if (q2 < 1e-300) { rt[2 * i] += 1e-6; continue; }
      const dr = (pr * qr + pi * qi) / q2, di = (pi * qr - pr * qi) / q2;
      rt[2 * i] = zr - dr; rt[2 * i + 1] = zi - di; mx = Math.max(mx, Math.abs(dr) + Math.abs(di));
    }
    if (mx < 1e-13) break;
  }
  return rt;
}
// 이중 렌즈: 렌즈별(질량 m1)은 원점, 행성(질량 m2)은 (s, 0). 길이 단위는 전체 질량의 아인슈타인 반지름 θ_E
// 렌즈 방정식 ζ = z − m1/conj(z) − m2/conj(z − s) 을 z 의 5차 다항식으로 고쳐 푼다
const BL = { m1: 1, m2: 0, s: 1, rt: new Float64Array(10), warm: false, img: new Float64Array(10), n: 0 };
function setLens(q, s) { BL.m2 = q / (1 + q); BL.m1 = 1 / (1 + q); BL.s = s; BL.warm = false; }
function lensMap(x, y) {   // 상의 위치 → 광원의 위치
  const { m1, m2, s } = BL, r1 = x * x + y * y, r2 = (x - s) * (x - s) + y * y;
  return [x - m1 * x / r1 - m2 * (x - s) / r2, y - m1 * y / r1 - m2 * y / r2];
}
function detJ(x, y) {   // 야코비 행렬식 1 − |m1/z² + m2/(z−s)²|²
  const { m1, m2, s } = BL, a = x * x - y * y, b = 2 * x * y, n1 = a * a + b * b, xs = x - s, c = xs * xs - y * y, d = 2 * xs * y, n2 = c * c + d * d;
  const gr = m1 * a / n1 + m2 * c / n2, gi = -m1 * b / n1 - m2 * d / n2;
  return 1 - (gr * gr + gi * gi);
}
function binMag(zx, zy) {   // 점광원의 증폭. 상의 위치는 BL.img(개수 BL.n)에 남는다
  const { m1, m2, s } = BL;
  const D = [0, 0, -s, 0, 1, 0], N = [-m1 * s, 0, 1, 0];
  const W1 = pa(N, D, zx, -zy), W2 = pa(N, D, zx - s, -zy);
  let P = pm(pm([-zx, -zy, 1, 0], W1), W2);
  P = pa(P, pm(D, pa(pa([0, 0], W2, m1), W1, m2)), -1);
  roots(P, BL.rt, BL.warm); BL.warm = true;
  let A = 0; BL.n = 0;
  for (let i = 0; i < 5; i++) {
    const x = BL.rt[2 * i], y = BL.rt[2 * i + 1], b = lensMap(x, y);
    if (Math.abs(b[0] - zx) + Math.abs(b[1] - zy) > 1e-6) continue;   // 다항식의 근 가운데 실제 상만 고른다
    const dj = detJ(x, y); A += 1 / Math.abs(dj);
    BL.img[2 * BL.n] = x; BL.img[2 * BL.n + 1] = y; BL.n++;
  }
  return A;
}
// 광원의 크기(반지름 ρ)를 넣은 증폭: 원반 위 19점의 평균
const FS = [[0, 0]];
for (let i = 0; i < 6; i++) FS.push([0.47 * Math.cos(i * TAU / 6), 0.47 * Math.sin(i * TAU / 6)]);
for (let i = 0; i < 12; i++) FS.push([0.86 * Math.cos((i + 0.5) * TAU / 12), 0.86 * Math.sin((i + 0.5) * TAU / 12)]);
function binMagFS(zx, zy, rho) { let a = 0; for (const o of FS) a += binMag(zx + o[0] * rho, zy + o[1] * rho); return a / FS.length; }
function caustics(n = 360) {   // 임계 곡선(detJ = 0)을 광원면으로 옮긴 것
  const { m1, s } = BL, out = [], rt = new Float64Array(8);
  for (let k = 0; k < n; k++) {
    const er = Math.cos(k * TAU / n), ei = Math.sin(k * TAU / n);
    roots([m1 * s * s, 0, -2 * m1 * s, 0, 1 - er * s * s, -ei * s * s, 2 * s * er, 2 * s * ei, -er, -ei], rt, k > 0);
    for (let i = 0; i < 4; i++) out.push(lensMap(rt[2 * i], rt[2 * i + 1]));
  }
  return out;
}

// ── 시선 속도: K = 28.4329 m/s · (Mp sin i / M_목성) · ((M★+Mp)/M☉)^(−2/3) · (P/1년)^(−1/3)  (원 궤도)
function rvK(Ms, MpJ, aAU, incDeg) {
  const mp = MpJ * MJ_MS, P = Math.sqrt(aAU ** 3 / (Ms + mp)), K90 = 28.4329 * MpJ * (Ms + mp) ** (-2 / 3) * P ** (-1 / 3);
  return { P, K90, K: K90 * Math.sin(incDeg * DEG), aStarKm: aAU * AU_KM * mp / (Ms + mp) };
}
