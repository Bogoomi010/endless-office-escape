/* 야근령의 얼굴: 핏기 없는 살갗, 눈꺼풀 없이 부릅뜬 눈, 귀밑까지 찢어진 웃음. 어둠 속에서는 이 얼굴만 떠 보인다.
   단위 m, 얼굴 가운데가 원점, 앞이 -z. open(0~1)이 커지면 턱이 빠질 듯 벌어진다 */
import * as THREE from 'three';

const bell = (v, c, s) => Math.exp(-(((v - c) / s) ** 2)), smooth = (v, a, b) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const MX = .104, EX = .044, EY = .048;                                             // 입꼬리와 눈의 위치
const lip = X => -.098 + .1 * Math.min(1.1, Math.abs(X) / MX) ** 2.1, gap = X => .031 * Math.sqrt(Math.max(0, 1 - (X / MX) ** 2)) ** .8;   // 입 가운데 선과 벌어진 반폭

// X는 얼굴 둘레를 따라 잰 가로 위치
function skin(X, y) {
  const k = Math.sqrt(Math.max(0, 1 - Math.min(1, Math.abs((y - .005) / .205)) ** 2.3)), low = smooth(-y, .03, .2), w = .116 * k * (1 - .3 * low) + .001, d = .138 * k * (1 - .1 * low) + .001, a = X / .1, x = Math.abs(X);
  const out = -.026 * bell(x, EX, .025) * bell(y, EY, .024) + .009 * bell(x, EX, .036) * bell(y, EY + .036, .011)          // 눈구멍과 눈두덩
    + .017 * bell(x, 0, .011) * smooth(y, -.04, -.012) * (1 - smooth(y, .0, .06)) - .01 * bell(x, .009, .005) * bell(y, -.031, .006)   // 주저앉은 코
    + .017 * bell(x, .078, .02) * bell(y, .008, .02) - .015 * bell(x, .092, .026) * bell(y, -.075, .035)                    // 웃어서 밀려 올라간 볼, 꺼진 뺨
    + .006 * bell(y - lip(X), gap(X) + .004, .006) * smooth(MX + .012 - x, 0, .02) + .006 * bell(y - lip(X), -gap(X) - .004, .006) * smooth(MX + .012 - x, 0, .02) + .01 * bell(x, 0, .026) * bell(y, -.165, .018)
    - .003 * bell(Math.abs(y - lip(X) - .03) * .7, .012 + x * .05, .004) * bell(x, .07, .03);
  return [(w + out * .7) * Math.sin(a), y, -(d + out) * Math.cos(a) + .01];
}
const drop = (X, y) => -.125 * smooth(lip(X) - y, -.004, .012) * (1 - smooth(Math.abs(X), .07, .17));

export function makeGrin({ tex }) {
  const g = new THREE.Group(), S = 1024, paint = draw => tex(S, S, c => { c.setTransform(S / .42, 0, 0, -S / .42, S / 2, S / 2); draw(c); });
  const blob = (c, x, y, rx, ry, col, a) => { c.save(); c.translate(x, y); c.scale(rx, ry); const q = c.createRadialGradient(0, 0, 0, 0, 0, 1); q.addColorStop(0, col); q.addColorStop(1, col + '00'); c.globalAlpha = a; c.fillStyle = q; c.fillRect(-1, -1, 2, 2); c.restore(); };
  const mouth = (c, grow = 0) => { c.beginPath(); for (let i = 0; i <= 80; i++) { const X = -MX + i / 40 * MX; c[i ? 'lineTo' : 'moveTo'](X, lip(X) + gap(X) + grow); } for (let i = 80; i >= 0; i--) { const X = -MX + i / 40 * MX; c.lineTo(X, lip(X) - gap(X) - grow); } c.closePath(); };
  const map = paint(c => {
    const any = n => (Math.random() - .5) * n; c.fillStyle = '#a7a093'; c.fillRect(-.3, -.3, .6, .6);
    for (let i = 0; i < 900; i++) blob(c, any(.42), any(.42), .004 + Math.random() * .02, .004 + Math.random() * .02, ['#6f6c69', '#c9c3b4', '#7c7264', '#5d626a'][i % 4], .2);
    for (let i = 0; i < 46; i++) {   // 살갗 밑 핏줄
      c.globalAlpha = .1 + Math.random() * .16; c.strokeStyle = i % 3 ? '#4d5468' : '#6d3440'; c.lineWidth = .0005 + Math.random() * .0009; let x = any(.32), y = any(.34), a = Math.random() * 7; c.beginPath(); c.moveTo(x, y); for (let k = 0; k < 14; k++) { a += any(1.3); x += Math.cos(a) * .006; y += Math.sin(a) * .006; c.lineTo(x, y); } c.stroke();
    }
    for (const k of [-1, 1]) {
      blob(c, k * EX, EY - .004, .062, .064, '#1c1216', .95); blob(c, k * EX, EY, .046, .046, '#050203', 1); blob(c, k * EX, EY, .036, .036, '#050203', 1); for (let n = 0; n < 7; n++) blob(c, k * (EX + any(.03)), EY - .03 - n * .011, .006, .02, '#14090b', .5); blob(c, k * EX, EY - .03, .034, .03, '#3a2329', .7);
      blob(c, k * .1, -.08, .032, .06, '#4b4240', .75); blob(c, k * MX, lip(MX), .02, .02, '#3d0d10', .95); blob(c, k * .009, -.031, .006, .007, '#120a0a', 1);
      c.globalAlpha = .5; c.strokeStyle = '#4a3a38'; c.lineCap = 'round';                             // 웃음에 접힌 주름
      for (let n = 0; n < 5; n++) { c.lineWidth = .0022 - n * .0002; c.beginPath(); for (let i = 0; i <= 12; i++) { const y = .028 - i * .0095, X = k * (.03 + n * .017 + .055 * Math.sin(i / 12 * 2.1) ** 1.3); c[i ? 'lineTo' : 'moveTo'](X, y); } c.stroke(); }
      for (let n = 0; n < 6; n++) { c.lineWidth = .0013; c.globalAlpha = .4; c.beginPath(); c.moveTo(k * (EX + .032), EY - .006 + n * .004); c.quadraticCurveTo(k * (EX + .05), EY - .01 + n * .009, k * (EX + .062), EY - .03 + n * .015); c.stroke(); }
    }
    c.globalAlpha = 1; for (const [gr, a, col] of [[.012, .3, '#5b1a1c'], [.007, .55, '#4a1013'], [.0035, .95, '#26070a']]) { mouth(c, gr); c.globalAlpha = a; c.fillStyle = col; c.fill(); }
    for (let i = 0; i < 26; i++) { const X = any(.18), y = lip(X) - gap(X), l = .012 + Math.random() * .055; c.globalAlpha = .5; c.strokeStyle = '#2d0709'; c.lineWidth = .0008 + Math.random() * .0016; c.beginPath(); c.moveTo(X, y); c.lineTo(X + any(.004), y - l); c.stroke(); }   // 턱으로 흐른 자국
    blob(c, 0, .2, .2, .07, '#141012', .85); blob(c, 0, -.215, .12, .05, '#1b1517', .8);
    c.globalAlpha = 1; c.globalCompositeOperation = 'destination-out'; mouth(c); c.fill(); c.globalCompositeOperation = 'source-over';
  });
  const nu = 150, nv = 130, pos = [], uv = [], open = [], ix = [];
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
    const X = (i / nu - .5) * .38, y = .2 - j / nv * .395, p = skin(X, y); pos.push(...p); uv.push(X / .42 + .5, y / .42 + .5); open.push(0, drop(X, y), .02 * smooth(lip(X) - y, 0, .1));
    if (i < nu && j < nv) { const a = j * (nu + 1) + i; ix.push(a, a + 1, a + nu + 1, a + 1, a + nu + 2, a + nu + 1); }
  }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(ix); geo.computeVertexNormals();
  geo.morphAttributes.position = [new THREE.Float32BufferAttribute(open, 3)]; geo.morphTargetsRelative = true;
  const flesh = new THREE.MeshStandardMaterial({ map, emissiveMap: map, emissive: 0xffffff, emissiveIntensity: .1, roughness: .5, alphaTest: .5, fog: false, side: THREE.DoubleSide }), face = new THREE.Mesh(geo, flesh); g.add(face);
  // 이: 사람 이와 똑같지만 너무 많다
  const row = up => {
    const jaw = new THREE.Group(), tooth = new THREE.MeshStandardMaterial({ color: 0x9a917c, emissive: 0x8a806a, emissiveIntensity: .05, roughness: .3 }), n = 19, list = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 8, 8), tooth, n), o = new THREE.Object3D(), tint = new THREE.Color();
    for (let i = 0; i < n; i++) {
      const X = (i - (n - 1) / 2) * .0102, e = gap(X) + .003, y = lip(X) + up * e * .52, p = skin(X, y); o.position.set(p[0] * .93, y + (Math.random() - .5) * .0015, p[2] + .009); o.rotation.set(0, -X / .1, (Math.random() - .5) * .12); o.scale.set(.0054, e * .6, .0045); o.updateMatrix();
      list.setMatrixAt(i, o.matrix); list.setColorAt(i, tint.setScalar(.6 + Math.random() * .4));
    }
    list.frustumCulled = false; jaw.add(list); g.add(jaw); return jaw;
  };
  row(1); const lower = row(-1);
  const dark = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 16), new THREE.MeshBasicMaterial({ color: 0x050102 })); g.add(dark);
  // 눈꺼풀이 없는 눈. 동공은 바늘구멍만 하다
  const ball = new THREE.MeshStandardMaterial({ roughness: .12, fog: false, emissive: 0xffffff, emissiveIntensity: .3, map: tex(256, 256, c => {
    c.fillStyle = '#c4bca9'; c.fillRect(0, 0, 256, 256); c.strokeStyle = '#8a1a1a'; for (let i = 0; i < 60; i++) { const a = Math.random() * 7, r = 46 + Math.random() * 30; c.globalAlpha = .45; c.lineWidth = .6 + Math.random(); c.beginPath(); c.moveTo(128 + Math.cos(a) * r * .55, 128 + Math.sin(a) * r); c.lineTo(128 + Math.cos(a + .15) * r * .3, 128 + Math.sin(a + .15) * r * .5); c.stroke(); }
    c.globalAlpha = 1; for (const [r, col] of [[24, '#5b564a'], [20, '#8b8672'], [11, '#000']]) { c.fillStyle = col; c.beginPath(); c.ellipse(128, 128, r * .5, r, 0, 0, 7); c.fill(); }
  }) }); ball.emissiveMap = ball.map;
  const eyes = [-1, 1].map(k => { const e = new THREE.Mesh(new THREE.SphereGeometry(.0185, 24, 18).rotateY(Math.PI / 2), ball), p = skin(k * EX, EY); e.position.set(p[0], EY, p[2] + .009); g.add(e); return e; });
  // 정수리에서 흘러내려 얼굴을 감싸는 젖은 머리카락
  const hp = [], hi = [];
  for (let n = 0; n < 260; n++) {
    const side = Math.random() < .5 ? -1 : 1, q = side * (.92 + Math.random() ** 1.3 * 2.2), stray = Math.random() < .05, a = stray ? side * (.25 + Math.random() * .5) : q, len = (stray ? .16 : .3) + Math.random() * .3, w = .0015 + Math.random() * .0035, wob = Math.random() * 7, o = hp.length / 3;
    for (let i = 0; i <= 14; i++) {
      const t = i / 14, y = .203 - t * (.2 + len), k = Math.sqrt(Math.max(.0, 1 - Math.max(0, y / .205) ** 2.3)), r = Math.max(k, y < 0 ? 1 : 0) * (1 + .05 * Math.random()) + .015, x = Math.sin(a) * (.121 * r - .02 * Math.max(0, -y - .1)) + .004 * Math.sin(t * 9 + wob), z = -Math.cos(a) * .146 * r + .012, c = Math.cos(a) * w * (1.2 - t), d = Math.sin(a) * w * (1.2 - t);
      hp.push(x - c, y, z - d, x + c, y, z + d); if (i) hi.push(o + i * 2 - 2, o + i * 2 - 1, o + i * 2, o + i * 2, o + i * 2 - 1, o + i * 2 + 1);
    }
  }
  const hg = new THREE.BufferGeometry(); hg.setAttribute('position', new THREE.Float32BufferAttribute(hp, 3)); hg.setIndex(hi); hg.computeVertexNormals(); g.add(new THREE.Mesh(hg, new THREE.MeshStandardMaterial({ color: 0x0b0a0b, roughness: .45, side: THREE.DoubleSide })));
  g.traverse(o => { if (o.isMesh) o.frustumCulled = false; });
  /* open 벌어진 정도, glow 어둠 속에서 스스로 보이는 정도 */
  g.userData.pose = (k, glow = .1) => { face.morphTargetInfluences[0] = k; lower.position.set(0, -.125 * k, .02 * k); dark.position.set(0, -.066 - .06 * k, -.052); dark.scale.set(.074, .058 + .068 * k, .052); flesh.emissiveIntensity = glow; ball.emissiveIntensity = .25 + glow * 1.6; for (const e of eyes) e.scale.setScalar(1 + k * .16); };
  g.userData.pose(0); return g;
}
