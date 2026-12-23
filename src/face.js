/* 연구소장령의 얼굴. 특정인이 아닌 가상의 중년이다. 치수는 mm이고, 두 눈을 잇는 선이 y = 0, 아래가 +다 */
import * as THREE from 'three';
import { bell, ramp } from './hero.js';

const { PI, abs, sin, cos, sqrt, random } = Math, EYE = 1.733, EX = 31;
const pw = (t, k) => { const i = Math.max(1, k.findIndex(q => q[0] >= t)), [a, b] = [k[i - 1], k[i]]; return a[1] + (b[1] - a[1]) * (t - a[0]) / (b[0] - a[0]); };
const arc = x => 76 * Math.asin(Math.max(-1, Math.min(1, x / 76)));   // 앞에서 본 가로 위치 → 둘레를 따라 잰 위치
const groove = (x, y, [ax, ay], [bx, by], w) => { const t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2))); return Math.exp(-((x - ax - (bx - ax) * t) ** 2 + (y - ay - (by - ay) * t) ** 2) / (w * w)); };

// 머리통 표면에서 앞으로 튀어나온 정도
function relief(X, y) {
  const x = abs(X), g = (x0, sx, y0, sy) => bell(x, x0, sx) * bell(y, y0, sy);
  return -10 * g(EX, 17, 1, 11) + 4.5 * g(26, 20, -17, 7) - 1.5 * g(0, 6, -15, 8)                                             // 눈구멍, 눈두덩, 미간
    + (3 * ramp(y, -16, -4) + 13.5 * Math.max(0, Math.min(1, (y + 6) / 43))) * (1 - ramp(y, 37 + 4 * bell(x, 0, 5), 47 + 4.5 * bell(x, 0, 5))) * bell(x, 0, 5.6 + 3.6 * ramp(y, 8, 38))   // 콧대
    + 4.2 * g(0, 8.5, 38, 7.5) + 8 * g(12.5, 5.6, 40.5, 5.4) - 2.2 * g(17.5, 2, 39, 6) - 5 * g(6.5, 3.6, 46.5, 2.4)                       // 코끝, 콧방울, 콧구멍
    + 5 * g(0, 25, 66, 17) - 1.4 * g(0, 2.6, 56, 6) + .9 * g(5, 2.4, 56, 6)                                                       // 입 둘레, 인중
    + 3.4 * bell(x, 5, 13) * bell(y, 63.6 + x * .11, 3) + 4.4 * g(0, 15, 73, 4.2) - 4 * bell(x, 0, 24) * bell(y, 68.2 + x * .03, 1.5) - 2 * g(25, 3.5, 69, 4) - 3.4 * g(0, 15, 82, 4.5)   // 입술, 입꼬리
    + 7.5 * g(0, 15, 98, 10) + 5.5 * g(46, 14, 21, 11) - 4.5 * g(43, 12, 58, 17) - 2.5 * g(64, 9, -14, 16)                             // 턱끝, 광대, 볼, 관자놀이
    + 1.7 * g(EX, 13, 13, 3.2) - 1.3 * g(EX - 2, 15, 18.5, 2.6) - 1.4 * g(EX, 15, -10.5, 1.8)                                     // 눈 밑 살, 쌍꺼풀 자리
    - 2.2 * groove(x, y, [18, 38], [30, 68], 2.6) + 1.8 * groove(x, y, [25, 38], [37, 66], 5) - .7 * groove(x, y, [28, 75], [29, 87], 2.4);   // 팔자 주름
}

export function makeFace({ tex, put, grid, rings, ringAt, weight, open }) {
  const table = Array.from({ length: 201 }, (_, i) => ringAt(rings, i / 200));
  const ring = y => { const i = Math.max(1, table.findIndex(r => r[0] >= y)), a = table[i - 1], t = Math.max(0, Math.min(1, (y - a[0]) / (table[i][0] - a[0]))); return a.map((v, k) => v + (table[i][k] - v) * t); };

  /* 그림과 요철을 같은 자리에 그린다. 1 = 1 mm */
  const canvas = draw => tex(2048, 2048, (c, w, h) => { c.setTransform(w / 300, 0, 0, h / 400, w / 2, (1.86 - EYE) / .4 * h); draw(c); });
  const tools = c => ({
    soft: (x, y, rx, ry, col, a = 1) => { c.save(); c.translate(arc(x), y); c.scale(rx, ry); const q = c.createRadialGradient(0, 0, 0, 0, 0, 1); q.addColorStop(0, col); q.addColorStop(1, col + '00'); c.globalAlpha = a; c.fillStyle = q; c.fillRect(-1, -1, 2, 2); c.restore(); },
    crease: (p, w, col, a) => {   // 가운데가 깊고 양 끝은 사라진다
      const at = t => p.length === 4 ? [p[0] + (p[2] - p[0]) * t, p[1] + (p[3] - p[1]) * t] : [0, 1].map(i => (1 - t) ** 2 * p[i] + 2 * t * (1 - t) * p[2 + i] + t * t * p[4 + i]);
      c.strokeStyle = col; c.lineCap = 'butt'; for (let i = 0; i < 18; i++) { const [x, y] = at(i / 18), [u, v] = at((i + 1.08) / 18), k = sin(PI * (i + .5) / 18) ** .8; c.globalAlpha = a * k; c.lineWidth = w * (.35 + .65 * k); c.beginPath(); c.moveTo(arc(x), y); c.lineTo(arc(u), v); c.stroke(); } c.globalAlpha = 1;
    },
    line: (p, w, col, a = 1) => { c.globalAlpha = a; c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.beginPath(); c.moveTo(arc(p[0]), p[1]); p.length === 4 ? c.lineTo(arc(p[2]), p[3]) : c.quadraticCurveTo(arc(p[2]), p[3], arc(p[4]), p[5]); c.stroke(); c.globalAlpha = 1; },
  });
  const wrinkles = [];   // [곡선, 깊이]. 중년의 이마, 미간, 눈가, 눈 밑, 입가
  for (const [y, w, d] of [[-34, 33, .8], [-43, 38, .9], [-52, 34, .6]]) for (const k of [-1, 1]) wrinkles.push([[k * -2, y + random(), k * w * .5, y - 3.4, k * w, y + 1.5], d]);
  for (const k of [-1, 1]) {
    wrinkles.push([[k * 5.5, -8, k * 4, -14, k * 6.5, -22], .8], [[k * 18, 39, k * 25, 50, k * 30, 69], 1], [[k * 28, 75, k * 30.5, 80, k * 29, 87], .4], [[k * 17, 9, k * 30, 17, k * 44, 9], .8], [[k * 20, 14, k * 31, 21.5, k * 42, 16], .5]);
    for (const [a, b] of [[-5, -9], [0, -1], [5, 9]]) wrinkles.push([[k * 47.5, a, k * 52, (a + b) / 2 - .8, k * (56 + random() * 3), b], .5]);
  }
  const almond = c => { c.beginPath(); c.moveTo(-14.6, 2.4); c.bezierCurveTo(-9, -3.2, 5, -5.2, 14.4, -.2); c.bezierCurveTo(8, 4.6, -6, 5.2, -14.6, 2.4); };
  const atEye = (c, f) => { for (const k of [-1, 1]) { c.save(); c.translate(k * arc(EX), 0); c.scale(k, 1); f(k); c.restore(); } };
  const lips = c => { c.beginPath(); c.moveTo(-25, 68.6); c.bezierCurveTo(-16, 63.5, -8, 60, -4.6, 60); c.quadraticCurveTo(-2, 60, 0, 61.6); c.quadraticCurveTo(2, 60, 4.6, 60); c.bezierCurveTo(8, 60, 16, 63.5, 25, 68.6); c.bezierCurveTo(17, 75, 9, 78.4, 0, 78.4); c.bezierCurveTo(-9, 78.4, -17, 75, -25, 68.6); };

  const map = canvas(c => {
    const { soft, line, crease } = tools(c), any = n => (random() - .5) * n;
    c.fillStyle = '#7b5b49'; c.fillRect(-200, -200, 400, 600);
    for (let i = 0; i < 900; i++) soft(any(150), any(230) + 15, 2 + random() * 9, 2 + random() * 8, ['#8d5a46', '#8f6f58', '#6a4a3a', '#7d6a50'][i % 4], .16);   // 얼룩덜룩한 혈색
    soft(0, 38, 17, 15, '#98503f', .55); soft(0, -45, 55, 26, '#94735c', .5); soft(0, 98, 20, 14, '#8a5c49', .4);
    for (const k of [-1, 1]) { soft(k * 44, 30, 27, 21, '#96513f', .45); soft(k * EX, 11, 21, 10, '#4b2f2c', .65); soft(k * 21, 4, 10, 10, '#4a2d27', .5); soft(k * EX, -9, 22, 8, '#5a3c30', .55); soft(k * 43, 62, 17, 24, '#5d4336', .4); soft(k * 9, 22, 5, 24, '#57392d', .35); soft(k * 19, 40, 5, 9, '#5a2f26', .5); }
    soft(0, 82, 20, 5, '#4b3026', .5); soft(0, 118, 60, 10, '#3f2b23', .7); soft(0, 21, 3.4, 22, '#a98670', .45);
    // 면도 자국: 짧은 털이 콧수염, 턱, 구레나룻 자리에 박혀 있다
    soft(0, 88, 62, 34, '#474244', .42); soft(0, 55, 24, 8, '#474244', .42);
    for (let i = 0; i < 9000; i++) { const x = any(130), y = 48 + random() * 72, a = abs(x); if ((y < 60 && a > 25) || (a < 27 && y > 59 && y < 80) || (a < 2.5 && y < 60) || (a > 26 && y < 50 + (62 - a) * .75) || random() < .25) continue; line([x, y, x + any(.5), y + .5 + random() * .7], .16 + random() * .12, random() < .3 ? '#8b8783' : '#1d1715', .7); }
    for (let i = 0; i < 9000; i++) { const x = any(150), y = any(220) + 10; c.globalAlpha = .1 + random() * .16; c.fillStyle = i % 3 ? '#2e1a14' : '#c49a80'; c.beginPath(); c.arc(x, y, .16 + random() * .3, 0, 7); c.fill(); }   // 모공
    c.globalAlpha = 1;
    for (const [p, d] of wrinkles) { crease(p, 5 * d, '#3b231b', .13); crease(p, 2.4 * d, '#33201a', .22); crease(p, .7 * d, '#2a1712', .42); crease(p.map((v, i) => i % 2 ? v + 1.6 : v), 1.6 * d, '#b08d77', .16); }
    for (const [x, y, r] of [[-39, 40, 1.1], [23, 91, .8], [52, 8, .7], [-14, -38, .6]]) soft(x, y, r * 1.5, r * 1.4, '#1c0f0b', .95);   // 점
    // 입술: 세로 주름과 다문 입의 그림자
    c.save(); lips(c); c.fillStyle = '#74443b'; c.globalAlpha = .88; c.fill(); c.clip(); soft(0, 63, 27, 5, '#4f2a25', .7); soft(0, 73.5, 14, 3, '#a87367', .6);
    for (let i = 0; i < 90; i++) { const x = any(48); line([x, 68, x * 1.05 + any(1), random() < .5 ? 60 : 78], .22, random() < .6 ? '#3f1f1b' : '#b48478', .28); } c.restore();
    c.lineWidth = .5; c.strokeStyle = '#4e2f27'; c.globalAlpha = .4; lips(c); c.stroke(); c.globalAlpha = 1;
    for (const k of [-1, 1]) { line([0, 68.6, k * 9, 67, k * 25.5, 69.2], 1.3, '#1b0b09', .9); soft(k * 26, 69.5, 3.4, 2.6, '#2a1511', .75); soft(k * 6.8, 45.8, 4.6, 2.5, '#0d0504'); soft(k * 6.8, 45.6, 3.6, 1.9, '#060202'); }
    soft(0, 50, 13, 2.6, '#341b15', .6);
    // 눈: 눈꺼풀 그늘, 쌍꺼풀, 속눈썹. 눈알이 보일 자리는 뚫어 둔다
    atEye(c, k => {
      c.lineCap = 'round'; c.strokeStyle = '#2d1711'; c.globalAlpha = .75; c.lineWidth = .8; c.beginPath(); c.moveTo(-14.5, -.6); c.bezierCurveTo(-8, -7, 6, -8.8, 17, -2); c.stroke(); c.globalAlpha = 1;
      almond(c); c.strokeStyle = '#7d4a40'; c.lineWidth = 2.4; c.stroke(); c.beginPath(); c.moveTo(-14.6, 2.4); c.bezierCurveTo(-9, -3.2, 5, -5.2, 15.6, .2); c.strokeStyle = '#120907'; c.lineWidth = 1.5; c.stroke();
      c.lineWidth = .24; c.strokeStyle = '#0d0706'; for (let i = 0; i < 60; i++) { const t = random(), x = -13 + t * 28, y = 1.8 - 5.4 * sin(PI * Math.min(1, t * .93 + .04)) + t * -1; c.beginPath(); c.moveTo(x, y); c.lineTo(x + (t - .35) * 3, y - 1.4 - random() * 1.3); c.stroke(); }
      c.lineWidth = .16; c.globalAlpha = .6; for (let i = 0; i < 34; i++) { const t = random(), x = -11 + t * 24, y = 2.6 + 2.6 * sin(PI * t) - t * 1.6; c.beginPath(); c.moveTo(x, y); c.lineTo(x + (t - .4) * 1.6, y + 1.4); c.stroke(); } c.globalAlpha = 1;
      c.globalCompositeOperation = 'destination-out'; almond(c); c.fillStyle = '#000'; c.fill(); c.globalCompositeOperation = 'source-over';
    });
    // 눈썹 한 올씩. 바깥으로 갈수록 눕고, 군데군데 흰 털이 섞인다
    for (const k of [-1, 1]) { soft(k * 30, -18.5, 21, 4.4, '#231812', .6); for (let i = 0; i < 420; i++) { const t = random(), x = 11 + t * 41, y = -16.5 - 5.5 * sin(PI * Math.min(1, t * .8)) + 3.6 * t ** 3 + any(6.4 * (1 - t * .7)), a = 1.15 - t * 1.3 + any(.5), l = 3 + random() * 3.4; line([k * x, y, k * (x + cos(a) * l * .6), y - sin(a) * l * .7, k * (x + cos(a * .5) * l), y - sin(a * .6) * l], .2 + random() * .16, random() < .13 ? '#8f8a84' : '#120c0a', .85); } }
  });
  const bump = canvas(c => {
    const { soft, line, crease } = tools(c), any = n => (random() - .5) * n; c.fillStyle = '#808080'; c.fillRect(-200, -200, 400, 600);
    for (let i = 0; i < 16000; i++) { c.globalAlpha = .2 + random() * .3; c.fillStyle = i % 2 ? '#3a3a3a' : '#c8c8c8'; c.beginPath(); c.arc(any(170), any(240) + 15, .2 + random() * .45, 0, 7); c.fill(); }
    for (const [p, d] of wrinkles) { crease(p, 3 * d, '#4a4a4a', .5); crease(p, 1.2 * d, '#181818', .6); crease(p.map((v, i) => i % 2 ? v + 2 : v), 1.8 * d, '#d0d0d0', .35); }
    for (let i = 0; i < 80; i++) { const x = any(46); line([x, 68, x * 1.05, i % 2 ? 61 : 77], .4, '#303030', .5); } line([-25, 69.2, 0, 67.4, 25, 69.2], 1.2, '#000000', .9);
    atEye(c, () => { c.strokeStyle = '#181818'; c.lineWidth = 1.1; c.beginPath(); c.moveTo(-14.5, -.6); c.bezierCurveTo(-8, -7, 6, -8.8, 17, -2); c.stroke(); });
    for (const k of [-1, 1]) for (let i = 0; i < 160; i++) { const t = random(), x = 11 + t * 41, y = -17 - 5 * sin(PI * t * .8) + 3.6 * t ** 3 + any(5); line([k * x, y, k * (x + 4), y - 2 + t * 2], .35, '#e8e8e8', .5); }
  });
  const flesh = open(new THREE.MeshStandardMaterial({ map, bumpMap: bump, bumpScale: 1.6, roughness: .58, alphaTest: .75, side: THREE.DoubleSide }));
  const COL = [[0, 0], [.13, PI - 1], [.87, PI + 1], [1, PI * 2]], ROW = [[0, 1.46], [.07, 1.6], [.93, 1.8], [1, 1.845]];   // 이목구비가 있는 곳만 촘촘하게
  put(flesh, grid(130, 130, (a, b) => {
    const q = pw(a, COL), y = pw(b, ROW), r = ring(y), s = sin(q), c = cos(q), x = s * r[3], X = x * 1000, Y = (EYE - y) * 1000; let z = r[2] + c * (c < 0 ? r[4] : r[5]);
    if (c < 0) { z -= relief(X, Y) * ramp(-c, 0, .4) / 1000; const e = (abs(X) - EX) ** 2 + Y * Y; if (e < 174) z = Math.min(z, -.0595 - sqrt(174 - e) / 1000); }   // 눈꺼풀은 눈알을 감싼다
    return [x, y, z, .5 - (q - PI) * .076 / .3, (y - 1.46) / .4];
  }, true), weight);

  const iris = open(new THREE.MeshPhysicalMaterial({ roughness: .2, specularIntensity: .3, map: tex(512, 512, (c, w) => {
    c.setTransform(w / 24, 0, 0, w / 24, w / 2, w / 2); const q = c.createRadialGradient(0, 0, 4, 0, 0, 12); q.addColorStop(0, '#9c948b'); q.addColorStop(.75, '#8f8078'); q.addColorStop(1, '#7a5f57'); c.fillStyle = q; c.fillRect(-12, -12, 24, 24);
    c.strokeStyle = '#7e2a24'; for (let i = 0; i < 46; i++) { const a = random() * 7; let r = 11.5, t = a; c.globalAlpha = .4; c.lineWidth = .05 + random() * .1; c.beginPath(); c.moveTo(cos(t) * r, sin(t) * r); while (r > 6.6 + random() * 2.4) { r -= .7; t += (random() - .5) * .14; c.lineTo(cos(t) * r, sin(t) * r); } c.stroke(); }   // 핏발
    c.globalAlpha = 1; c.fillStyle = '#0e0806'; c.beginPath(); c.arc(0, 0, 6.1, 0, 7); c.fill(); for (let i = 0; i < 260; i++) { const a = random() * 7; c.strokeStyle = ['#1f120b', '#2c1a10', '#150c07', '#3a2516'][i % 4]; c.lineWidth = .14; c.globalAlpha = .8; c.beginPath(); c.moveTo(cos(a) * 2, sin(a) * 2); c.lineTo(cos(a) * (4.6 + random()), sin(a) * (4.6 + random())); c.stroke(); }
    c.globalAlpha = 1; c.fillStyle = '#020101'; c.beginPath(); c.arc(0, 0, 2.3, 0, 7); c.fill(); const s = c.createLinearGradient(0, -7, 0, 0); s.addColorStop(0, '#000b'); s.addColorStop(1, '#0000'); c.fillStyle = s; c.fillRect(-12, -12, 24, 24);   // 윗눈꺼풀 그늘
  }) }));
  for (const k of [-1, 1]) {
    const e = new THREE.SphereGeometry(.0123, 32, 24), p = e.attributes.position, u = e.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, p.getX(i) / .024 + .5, p.getY(i) / .024 + .5);
    put(iris, e.translate(k * EX / 1000, EYE, -.0595), 'head');
  }
}
