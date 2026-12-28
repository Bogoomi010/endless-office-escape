/* 주인공: 셔츠에 가디건을 걸치고 사원증을 목에 건 이십 대 사원. f면 여자. 특정인을 본뜬 얼굴은 없다.
   단면 고리를 이어 옷 표면을 만들고(loft), 표면은 뼈 두세 개를 섞어 따라간다. 정면은 -z, 단위는 m */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { makeFace, pw } from './face.js';

export const JOINTS = {   // 이름: [부모, 쉬는 자세의 위치]
  hips: [null, 0, .95, 0], spine: ['hips', 0, 1.08, 0], chest: ['spine', 0, 1.28, 0], head: ['chest', 0, 1.56, .01],
  armL: ['chest', -.2, 1.47, 0], foreL: ['armL', -.232, 1.18, .005], handL: ['foreL', -.246, .925, -.01],
  armR: ['chest', .2, 1.47, 0], foreR: ['armR', .232, 1.18, .005], handR: ['foreR', .246, .925, -.01],
  thighL: ['hips', -.095, .92, 0], shinL: ['thighL', -.1, .5, -.005], footL: ['shinL', -.1, .09, .02],
  thighR: ['hips', .095, .92, 0], shinR: ['thighR', .1, .5, -.005], footR: ['shinR', .1, .09, .02],
};
const { PI } = Math;
export const bell = (v, c, w) => Math.exp(-(((v - c) / w) ** 2)), ramp = (v, a, b) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

/* 재단 도구: 표면을 만들어 재질별로 모으고(put, grid, loft), 마지막에 뼈대에 묶는다(sew) */
export function tailor(rest, { tex, rect, speck }, warp = (...p) => p) {   // warp는 뼈와 옷을 함께 옮겨 체형을 바꾼다
  const joints = Object.fromEntries(Object.entries(rest).map(([k, [p, ...at]]) => [k, [p, ...warp(...at)]]));
  const NAMES = Object.keys(joints), parts = new Map();
  const put = (m, geo, w) => {   // w(x, y, z) → { 뼈: 비중 }
    const p = geo.attributes.position, id = [], we = [];
    for (let i = 0; i < p.count; i++) {
      const e = Object.entries(typeof w === 'string' ? { [w]: 1 } : w(p.getX(i), p.getY(i), p.getZ(i))).filter(q => q[1] > .001).slice(0, 4), sum = e.reduce((a, q) => a + q[1], 0);
      for (let k = 0; k < 4; k++) { id.push(e[k] ? NAMES.indexOf(e[k][0]) : 0); we.push(e[k] ? e[k][1] / sum : 0); }
      p.setXYZ(i, ...warp(p.getX(i), p.getY(i), p.getZ(i)));
    }
    geo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(id, 4)); geo.setAttribute('skinWeight', new THREE.Float32BufferAttribute(we, 4));
    if (!parts.has(m)) parts.set(m, []); parts.get(m).push(geo);
  };
  const grid = (nu, nv, at, closed) => {
    const pos = [], uv = [], ix = [];
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const q = at(i / nu, j / nv); pos.push(q[0], q[1], q[2]); uv.push(q[3] ?? i / nu, q[4] ?? j / nv); }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + nu + 1; ix.push(a, a + 1, b + 1, a, b + 1, b); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals();
    if (closed) { const n = g.attributes.normal, v = new THREE.Vector3(), o = new THREE.Vector3(); for (let j = 0; j <= nv; j++) { const a = j * (nu + 1), b = a + nu; v.fromBufferAttribute(n, a).add(o.fromBufferAttribute(n, b)).normalize(); n.setXYZ(a, v.x, v.y, v.z); n.setXYZ(b, v.x, v.y, v.z); } }
    return g;
  };
  /* 고리 = [축 위치, 중심 u, 중심 v, 반지름 u, 앞쪽 반지름, 뒤쪽 반지름, 각진 정도]. 축 위치는 커지는 순서 */
  const ringAt = (rings, t) => {
    const f = Math.min(rings.length - 1.0001, t * (rings.length - 1)), i = Math.floor(f), k = f - i, g = n => rings[Math.max(0, Math.min(rings.length - 1, n))];
    return rings[0].map((_, c) => { const [a, b, d, e] = [g(i - 1)[c], g(i)[c], g(i + 1)[c], g(i + 2)[c]]; return b + .5 * k * (d - a + k * (2 * a - 5 * b + 4 * d - e + k * (3 * (b - d) + e - a))); });
  };
  const loft = (m, w, rings, { n = 32, sub = 5, axis = 'y', from = 0, to = PI * 2, off = 0, fold = () => 0, floor = -9 } = {}) => {
    rings = rings.map(r => [r[0], r[1], r[2], r[3], r[4], r[5] ?? r[4], r[6] ?? 2]);
    put(m, grid(n, (rings.length - 1) * sub, (a, b) => {
      const [h, cu, cv, ru, rf, rb, p] = ringAt(rings, b), q = from + (to - from) * a, s = Math.sin(q), c = Math.cos(q), d = off + fold(q, h);
      const u = cu + Math.sign(s) * Math.abs(s) ** (2 / p) * (ru + d), v = cv + Math.sign(c) * Math.abs(c) ** (2 / p) * ((c < 0 ? rf : rb) + d);
      const o = axis === 'y' ? [u, h, v] : axis === 'z' ? [v, u, h] : [h, v, u]; o[1] = Math.max(floor, o[1]); return [...o, a, h];
    }, to - from > 6.2), w);
  };

  /* 재질 */
  const weave = (col, line) => { const t = tex(128, 128, c => { rect(c, col, 0, 0, 128, 128); c.globalAlpha = .16; c.strokeStyle = line; for (let i = -128; i < 128; i += 4) { c.beginPath(); c.moveTo(i, 128); c.lineTo(i + 128, 0); c.stroke(); } c.globalAlpha = 1; speck(c, 128, 128, 900, .06); }); t.repeat.set(5, 9); return t; };
  const cloth = (col, line, roughness = .92) => { const map = weave(col, line); return new THREE.MeshStandardMaterial({ map, bumpMap: map, bumpScale: .6, roughness, side: THREE.DoubleSide }); };
  const plain = (color, roughness, o) => new THREE.MeshStandardMaterial({ color, roughness, side: THREE.DoubleSide, ...o });
  // 몸판 앞면의 z. 주름까지 따라가야 위에 붙인 천이 파묻히지 않는다
  const facing = (J, drape) => { const dense = Array.from({ length: 201 }, (_, i) => ringAt(J, i / 200)); return (x, y) => {
    let i = dense.findIndex(r => r[0] >= y); i = i < 1 ? 200 : i; const a = dense[i - 1], t = Math.min(1, (y - a[0]) / (dense[i][0] - a[0])), r = a.map((v, k) => v + (dense[i][k] - v) * t);
    const e = Math.min(1, Math.abs(x) / r[3]) ** (r[6] / 2), d = drape(PI - Math.sign(x) * Math.asin(e), y); return r[2] - (r[4] + d) * Math.sqrt(1 - e * e) ** (2 / r[6]);
  }; };
  /* 바지, 구두 */
  const lower = ({ wool, stripe, leather, sole, loose = 0, crease = 1 }) => {
  for (const [k, S] of [[-1, 'L'], [1, 'R']]) {
    const leg = (x, y) => { const lo = 1 - ramp(y, .43, .57), up = ramp(y, .76, .97) * .85; return { ['shin' + S]: lo, ['thigh' + S]: (1 - lo) * (1 - up), hips: up }; };
    const R = [[.035, .103, .0, .064, .078, .066], [.06, .103, .002, .061, .072, .066], [.13, .102, .006, .061, .066, .068], [.3, .101, .006, .067, .07, .078], [.5, .1, -.003, .073, .08, .079], [.68, .098, -.002, .083, .092, .092], [.8, .094, .002, .09, .1, .11], [.88, .091, .006, .094, .094, .118], [.96, .086, .006, .086, .08, .1]].map(r => [r[0], k * r[1], ...r.slice(2)]);
    const fold = (q, y) => loose * (1 - ramp(y, .7, .85)) + .0055 * bell(y, .5, .08) * Math.sin(y * 130 + Math.sin(q) * 2) * (1.2 + Math.cos(q)) / 2 + .0065 * crease * bell(y, .1, .055) * Math.sin(y * 165 + Math.sin(q + k) * 1.6) + .002 * Math.sin(y * 34 + q * 2) + .007 * bell(q, PI, .13) * ramp(y, .1, .2) * (1 - ramp(y, .66, .8));   // 앞 주름
    loft(wool, leg, R, { n: 44, sub: 9, fold });
    if (stripe) loft(stripe, leg, R, { n: 3, sub: 9, fold, from: k * PI / 2 - .13, to: k * PI / 2 + .13, off: .0012 });   // 옆줄
    const shoe = g => [[-.212, .024, .008, .01], [-.205, .029, .019, .026], [-.175, .034, .028, .041], [-.12, .04, .036, .047], [-.06, .052, .05, .042], [0, .068, .064, .037], [.05, .064, .06, .036], [.078, .05, .044, .029], [.086, .044, .018, .013]].map(([z, y, ry, rx]) => [z, y, k * (.106 + .008 * ramp(-z, 0, .2)), ry + g, rx + g, rx + g, 2.4]);
    loft(leather, 'foot' + S, shoe(0), { axis: 'z', n: 28, floor: .012 });
    loft(sole, 'foot' + S, shoe(.003).map(r => [r[0], .008, r[2], .011, r[4], r[5], 3]), { axis: 'z', n: 28, floor: 0 });
  }
  };
  const sew = scale => {
    const g = new THREE.Group(), bones = {};
    for (const [n, [p, ...at]] of Object.entries(joints)) { const b = bones[n] = new THREE.Bone(), o = p ? joints[p].slice(1) : [0, 0, 0]; b.position.set(at[0] - o[0], at[1] - o[1], at[2] - o[2]); b.userData.rest = b.position.clone(); (p ? bones[p] : g).add(b); }
    g.updateMatrixWorld(true);
    const skeleton = new THREE.Skeleton(NAMES.map(n => bones[n]));
    for (const [m, list] of parts) { const o = new THREE.SkinnedMesh(mergeGeometries(list.map(q => q.index ? q.toNonIndexed() : q)), m); o.frustumCulled = false; o.receiveShadow = true; g.add(o); o.bind(skeleton, new THREE.Matrix4()); }
    g.userData = { bones }; g.scale.setScalar(scale); return g;
  };
  return { put, grid, loft, ringAt, cloth, plain, facing, lower, sew };
}

// 여자 체형: 어깨와 허리와 팔다리가 가늘다. 머리(y 1.62 위)는 그대로 둔다
const slim = (x, y, z) => [x * pw(y, [[-1, .92], [.5, .94], [.9, .95], [1.08, .84], [1.25, .87], [1.5, .86], [1.565, .9], [1.62, 1], [9, 1]]), y, z * pw(y, [[-1, .95], [.9, .98], [1.1, .9], [1.3, .95], [1.5, .9], [1.62, 1], [9, 1]]) - .016 * bell(y, 1.31, .065) * bell(Math.abs(x), .07, .06) * ramp(-z, .04, .09)];
export function makeHero(kit) {
  const { tex, rect, shade, wrong, f } = kit, { put, grid, loft, ringAt, cloth, plain, facing, lower, sew } = tailor(JOINTS, kit, f ? slim : undefined);
  const knit = f ? cloth('#8a7767', '#66574a', .97) : cloth('#4d525b', '#34383f', .97), rib = f ? cloth('#6f5f52', '#50443a', .97) : cloth('#3b3f47', '#24272c', .97), wool = cloth('#1d1f26', '#0d0e12'), shirt = cloth('#a9b3c0', '#c3ccd6', .85), strap = plain(0x1f3f66, .7), ink = plain(0x0a0a0b, .4), leather = plain(0x15110e, .45), sole = plain(0x0b0a09, .9);
  const tint = f ? new THREE.Color(1.82, 1.9, 2.02) : new THREE.Color(1.58, 1.62, 1.68), skin = plain(0x7b5b49, .62), alu = plain(0x101113, .38, { metalness: .7 }), steel = plain(0x9a9ea2, .35, { metalness: .8 }), lens = new THREE.MeshBasicMaterial({ color: 0xfff1cf }); skin.color.multiply(tint);

  /* 가디건 */
  const J = [[.8, 0, .008, .2, .134, .14, 2.3], [.86, 0, .008, .206, .136, .145, 2.3], [.95, 0, .006, .196, .127, .137, 2.3], [1.07, 0, .003, .178, .114, .12, 2.3], [1.2, 0, 0, .192, .126, .125, 2.35], [1.32, 0, 0, .207, .134, .13, 2.4], [1.41, 0, .002, .205, .122, .126, 2.4], [1.465, 0, .006, .195, .101, .113, 2.4], [1.508, 0, .012, .158, .08, .094, 2.2], [1.54, 0, .016, .094, .068, .076, 2], [1.555, 0, .018, .07, .062, .066, 2]];
  const drape = (q, y) => .003 * bell(y, 1.07, .09) * Math.sin(y * 95 + Math.abs(q - PI) * 5) + .0035 * bell(y, .82, .1) * Math.sin(q * 7) + .0018 * Math.sin(y * 38 + q * 3);
  const front = facing(J, drape);
  const torso = (x, y) => {   // 허리를 숙이고 다리를 들 때 자락이 따라온다
    const up = ramp(y, 1.12, 1.34), mid = ramp(y, .96, 1.12), leg = (1 - ramp(y, .78, .95)) * .42, side = ramp(x, -.09, .09);
    return { chest: up, spine: (1 - up) * mid, hips: (1 - up) * (1 - mid) * (1 - leg), thighL: (1 - up) * (1 - mid) * leg * (1 - side), thighR: (1 - up) * (1 - mid) * leg * side };
  };
  loft(knit, torso, J, { n: 72, sub: 6, fold: drape }); loft(rib, torso, [J[0], [.848, 0, .008, .206, .136, .145, 2.3]], { n: 72, fold: drape, off: .003 });
  /* 앞판에 겹쳐 꿰맨 것들: 몸판 표면에서 off만큼 띄운 얇은 천 */
  const patch = (m, nu, nv, at, w = torso) => put(m, grid(nu, nv, (a, b) => { const [x, y, o] = at(a, b); return [x, y, front(x, y) - o]; }), w);
  const mix = (a, b, t) => a + (b - a) * t, edge = t => Math.min(1, Math.min(t, 1 - t) * 9);
  const V = 1.2, gap = y => Math.max(0, (y - V) / .35) ** .9 * .062;   // 목에서 첫 단추까지 벌어진 폭
  patch(shirt, 14, 24, (a, b) => { const y = mix(1.55, V - .02, b); return [(a * 2 - 1) * (gap(y) + .012), y, .002]; });
  patch(shirt, 4, 20, (a, b) => [(a - .5) * .03, mix(1.535, V, b), .0035 + .002 * edge(a)]);
  for (const k of [-1, 1]) {
    patch(rib, 5, 60, (a, b) => { const y = mix(1.55, .802, b); return [k * (gap(y) - .012 * (1 - Math.min(1, gap(y) * 40)) + a * .028), y, .003 + .005 * edge(a) + (k > 0 ? .0015 : 0)]; });   // 여밈단
    patch(rib, 6, 3, (a, b) => [k * mix(.075, .16, a), .95 + (b - .5) * .02, .002 + .004 * Math.min(1, edge(a), edge(b))]);   // 주머니
    patch(shirt, 8, 8, (a, b) => { const x = .007 + a * .07, y = 1.558 - a * .006 - b * (.03 + .042 * a * (a < .82 ? 1 : (1 - a) * 5)); return [k * x, y, .008 + .004 * Math.min(1, (1 - b) * 5)]; });   // 셔츠 깃
    patch(strap, 2, 40, (a, b) => { const y = mix(1.545, 1.205, b); return [k * (mix(.064, .004, b ** .85) + a * .013), y, .0125 - .004 * (1 - Math.min(1, b * 6))]; });   // 사원증 줄
  }
  const dot = (m, x, y, r, o) => { const g = new THREE.SphereGeometry(r, 14, 8).scale(1, 1, .45); g.translate(x, y, front(x, y) - o); put(m, g, torso); };
  for (const y of [1.165, 1.07, .975, .88]) dot(ink, .002, y, .0085, .0095); for (const y of [1.44, 1.36, 1.28]) dot(steel, 0, y, .0048, .006);
  loft(shirt, 'chest', [[1.515, 0, .015, .09, .07, .078], [1.545, 0, .016, .074, .064, .068], [1.575, 0, .015, .06, .057, .059], [1.58, 0, .015, .055, .053, .055]], { from: PI * 1.008, to: PI * 2.992, n: 36 });

  /* 목에 건 사원증. 메아리의 것은 좌우가 뒤집혀 있다 */
  put(steel, new THREE.BoxGeometry(.012, .022, .004).translate(0, 1.2, front(0, 1.2) - .015), torso);
  const print = tex(320, 460, () => {}), card = new THREE.MeshStandardMaterial({ map: print, roughness: .45, side: THREE.DoubleSide, emissive: 0xffffff, emissiveMap: print, emissiveIntensity: .05 });
  patch(card, 6, 8, (a, b) => { const y = mix(1.098, 1.19, b); return [mix(.032, -.032, a), y, .016]; });
  const badge = (name, photo) => {
    const c = print.image.getContext('2d'), w = 320, h = 460, say = (s, y, px, col) => { c.fillStyle = col; c.font = `700 ${px}px "Gothic A1","Malgun Gothic","Yu Gothic",sans-serif`; c.fillText(s, w / 2, y, w - 40); };
    c.save(); if (wrong) { c.translate(w, 0); c.scale(-1, 1); } c.textAlign = 'center'; c.textBaseline = 'middle';
    rect(c, '#dfe1dd', 0, 0, w, h); rect(c, '#1f3f66', 0, 0, w, 74); rect(c, '#0c0c0d', w / 2 - 34, 14, 68, 13); rect(c, '#8e9695', 85, 100, 150, 188); if (photo?.naturalWidth) c.drawImage(photo, 85, 100, 150, 188);
    if (wrong) rect(c, '#050505', 85, 100, 150, 188);
    say(name, 336, 54, '#1b1c1e'); for (let x = 60; x < 260; x += 4 + (x * 7) % 5) rect(c, '#1b1c1e', x, 392, 1 + (x * 3) % 4, 40);
    c.restore(); print.needsUpdate = true;
  };

  /* 팔, 손 */
  for (const [k, S] of [[-1, 'L'], [1, 'R']]) {
    const sleeve = (x, y) => { const lo = 1 - ramp(y, 1.12, 1.24), up = ramp(y, 1.4, 1.53) * .55; return { ['fore' + S]: lo, ['arm' + S]: (1 - lo) * (1 - up), chest: up }; }, h = 'hand' + S;
    loft(rib, sleeve, [[.93, .247, -.011, .039, .043], [.975, .246, -.008, .045, .049]].map(r => [r[0], k * r[1], ...r.slice(2)]), { n: 36, off: .003 });
    loft(knit, sleeve, [[.932, .247, -.011, .041, .045], [.945, .247, -.011, .043, .047], [1.05, .241, -.002, .048, .053], [1.17, .231, .006, .051, .057], [1.28, .22, .006, .053, .063], [1.38, .207, .004, .054, .07], [1.44, .197, .004, .053, .073], [1.482, .181, .007, .049, .068], [1.507, .15, .01, .036, .048], [1.513, .135, .012, .01, .014]].map(r => [r[0], k * r[1], ...r.slice(2)]),
      { n: 36, sub: 6, fold: (q, y) => .0045 * bell(y, 1.18, .075) * Math.sin(y * 150 + Math.cos(q) * 2) + .0028 * bell(y, 1.0, .07) * Math.sin(y * 120 + q) + .0015 * Math.sin(y * 50 + q * 2) });
    loft(shirt, 'fore' + S, [[.918, k * .247, -.011, .034, .038], [.94, k * .247, -.011, .035, .039]], { sub: 1 });
    // 손바닥은 몸 쪽을 본다. 오른손은 손전등을 쥔다
    loft(skin, h, [[.828, k * .25, -.014, .011, .036, .034, 2.6], [.84, k * .25, -.014, .0145, .04, .038, 2.6], [.87, k * .249, -.013, .0165, .04, .037, 2.5], [.9, k * .248, -.011, .0175, .031, .03], [.93, k * .247, -.011, .021, .027, .027]], { n: 20 });
    [[-.041, .068], [-.022, .077], [-.003, .073], [.015, .058]].forEach(([z, l], i) => {
      if (k < 0) loft(skin, h, [[.838 - l, k * .233, z - .001, .003, .003], [.841 - l, k * .234, z - .001, .0066, .0066], [.838 - l * .55, k * .243, z, .0082, .0082], [.838 - l * .3, k * .249, z, .0086, .0088], [.842, k * .25, z, .009, .0092]], { n: 10, sub: 4 });
      else put(skin, new THREE.TorusGeometry(.0245, .0088, 9, 20, PI * 1.35).rotateZ(-PI * 1.02).translate(.227, .826, z), h);
    });
    const thumb = k < 0 ? [[.252, .885, -.036], [.243, .858, -.056], [.236, .826, -.06], [.232, .806, -.058]] : [[.248, .885, -.034], [.236, .868, -.05], [.216, .853, -.054], [.2, .844, -.052]];
    put(skin, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(thumb.map(p => new THREE.Vector3(k * p[0], p[1], p[2]))), 12, .0098, 9), h);
    put(skin, new THREE.SphereGeometry(.0098, 10, 8).translate(k * thumb[3][0], thumb[3][1], thumb[3][2]), h);
  }
  const rod = (m, r1, r2, l, z) => put(m, new THREE.CylinderGeometry(r1, r2, l, 20).rotateX(-PI / 2).translate(.227, .826, z), 'handR');
  rod(alu, .0155, .0155, .15, -.02); rod(alu, .025, .016, .03, -.11); rod(alu, .026, .026, .03, -.14); for (const z of [-.13, -.137, -.144]) rod(alu, .0272, .0272, .003, z); rod(lens, .021, .021, .002, -.1555);

  lower({ wool, leather, sole, crease: .7 });

  /* 얼굴, 귀 */
  const neck = (x, y) => ({ head: ramp(y, 1.52, 1.6), chest: 1 - ramp(y, 1.52, 1.6) });
  makeFace({ tex, put, grid, ringAt, weight: neck, age: 0, f, tint, px: 1024, wrong,
    rings: [[1.46, 0, .014, .058, .054, .058], [1.53, 0, .012, .0455, .048, .05], [1.603, 0, .012, .0435, .049, .05], ...(f ? [[1.617, 0, .008, .038, .064, .054], [1.633, 0, .006, .046, .083, .062], [1.67, 0, .006, .0625, .0905, .081], [1.712, 0, .006, .0725, .0925, .097]] : [[1.616, 0, .009, .039, .066, .055], [1.632, 0, .006, .0475, .085, .062], [1.669, 0, .006, .063, .0915, .081], [1.712, 0, .006, .0735, .093, .098]]), [1.76, 0, .008, .0765, .095, .104], [1.8, 0, .01, .071, .087, .098], [1.83, 0, .012, .05, .058, .068], [1.845, 0, .014, .012, .014, .016]] });
  if (!f) for (const k of [-1, 1]) {
    put(skin, new THREE.SphereGeometry(1, 14, 12).scale(.007, .028, .017).rotateY(k * .3).translate(k * .0755, 1.708, .012), 'head');
    put(skin, new THREE.TorusGeometry(.019, .004, 8, 20, PI * 1.5).rotateZ(-.7).scale(.8, 1.35, 1).rotateY(k * (PI / 2 + .3)).translate(k * .08, 1.711, .013), 'head');
  }
  /* 머리카락: 정수리에서 머리 선까지 흘러내린다. 남자는 가르마를 타 이마를 드러낸 짧은 머리, 여자는 앞머리를 내린 단발 */
  const strands = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide, map: tex(256, 64, (c, w, h) => { rect(c, f ? '#2f221b' : '#231c18', 0, 0, w, h); for (let i = 0; i < 420; i++) rect(c, (f ? ['#1c1410', '#46342a', '#261a14', '#584234'] : ['#15110f', '#33291f', '#1c1613', '#40332a'])[i % 4], Math.random() * w, 0, 1, h); }) });
  const H = Array.from({ length: 121 }, (_, i) => ringAt(f ? [[1.54, 0, .014, .086, .066, .08], [1.58, 0, .013, .091, .08, .094], [1.62, 0, .011, .092, .092, .102], [1.66, 0, .009, .0905, .1, .108], [1.71, 0, .008, .089, .104, .113], [1.76, 0, .01, .0875, .106, .116], [1.8, 0, .012, .082, .102, .112], [1.835, 0, .014, .066, .08, .091], [1.858, 0, .016, .043, .052, .058], [1.874, 0, .016, .005, .007, .007]]
    : [[1.56, 0, .012, .052, .06, .058], [1.6, 0, .012, .055, .07, .063], [1.66, 0, .008, .071, .098, .087], [1.71, 0, .008, .078, .1, .103], [1.76, 0, .01, .083, .104, .112], [1.8, 0, .012, .082, .103, .111], [1.838, 0, .012, .069, .086, .094], [1.864, 0, .014, .046, .057, .062], [1.884, 0, .014, .005, .007, .007]], i / 120)), top = H[120][0];
  // 정면에서 잰 각도(+가 왼쪽 가르마 쪽)마다 머리 선의 높이
  const LINE = f ? [[-3.2, 1.578], [-1.1, 1.578], [-.93, 1.605], [-.8, 1.735], [-.55, 1.763], [0, 1.77], [.55, 1.763], [.8, 1.735], [.93, 1.605], [1.1, 1.578], [3.2, 1.578]]
    : [[-3.2, 1.64], [-2, 1.68], [-1.72, 1.748], [-1.4, 1.752], [-1.25, 1.732], [-1.08, 1.738], [-.88, 1.768], [-.5, 1.768], [0, 1.778], [.25, 1.796], [.42, 1.812], [.62, 1.808], [.88, 1.782], [1.08, 1.738], [1.25, 1.732], [1.4, 1.752], [1.72, 1.748], [2, 1.68], [3.2, 1.64]];
  const hem = q => pw(Math.max(-3.19, Math.min(3.19, q)), LINE), part = f ? .1 : .42;
  const comb = (q, y, off) => { const n = H.findIndex(r => r[0] >= y), i = n < 0 ? 120 : Math.max(1, n), A = H[i - 1], B = H[i], t = Math.max(0, Math.min(1, (y - A[0]) / (B[0] - A[0]))), r = A.map((v, k) => v + (B[k] - v) * t), s = Math.sin(q), c = -Math.cos(q); return [s * (r[3] + off), y, r[2] + c * ((c < 0 ? r[4] : r[5]) + off)]; };
  put(strands, grid(120, 26, (a, b) => { const q = (a * 2 - 1) * PI; return [...comb(q, top - (top - hem(q)) * b ** 1.7, b < .9 ? .001 : -.004), a * 4, b]; }), 'head');
  for (let i = 0; i < (f ? 900 : 760); i++) {
    const q = (Math.random() * 2 - 1) * PI, fringe = 1 - ramp(Math.abs(q), .7, 1), start = Math.random() * .5, tip = hem(q) - .004 - Math.random() * (f ? .012 : .006 + .014 * fringe), w = .05 + Math.random() * .07, lift = .002 + Math.random() * (.006 + (f ? .003 : .009) * fringe), u = Math.random(), sway = (Math.random() - .5) * .12 + (q - part) * (f ? .3 : .75) * fringe;   // 앞머리는 가르마에서 양옆으로 갈라진다
    put(strands, grid(1, f ? 14 : 9, (a, b) => { const t = start + (1 - start) * b; return [...comb(q - sway * (1 - b) ** 1.3 + (a - .5) * w * Math.min(1, (1 - b) * 3 + .12), top - .001 - (top - .001 - tip) * t ** 1.7, lift * Math.sin(Math.min(1, b * 1.3 + .1) * PI * .62) - (f ? .012 * (1 - fringe) * ramp(b, .82, 1) : 0)), u + a * .1, b]; }), 'head');   // 단발은 끝이 안으로 말린다
  }

  const g = sew(f ? 1.04 : 1.09); Object.assign(g.userData, { lens, badge });
  return shade(g, .55);
}

/* 자세. phase는 걸음 위상, amp는 보폭(0 서기 ~ 1 달리기), crouch 0~1, pitch는 손전등을 든 각도 */
export function pose(hero, { phase = 0, amp = 0, crouch = 0, pitch = 0, breath = 0, light = true }) {
  const b = hero.userData.bones, s = Math.sin(phase) * amp, c = Math.cos(phase) * amp, depth = [];
  [['L', 1], ['R', -1]].forEach(([S, k]) => {
    const th = k * s * .62 + amp * .1 + crouch * 1.72, knee = -(.04 + Math.max(0, k * c) * 1.25 + amp * .12 + crouch * 2.24);
    b['thigh' + S].rotation.set(th, 0, k * -.02 - k * crouch * .22); b['shin' + S].rotation.x = knee; b['foot' + S].rotation.x = -(th + knee) * (crouch > .3 ? 1 : .75);
    depth.push(.42 * Math.cos(th) + .41 * Math.cos(th + knee));
    b['arm' + S].rotation.set(-k * s * .6 + crouch * .5, 0, k * -.09); b['fore' + S].rotation.x = .22 + amp * .75 + crouch * .5; b['hand' + S].rotation.x = 0;
  });
  b.hips.position.y = .12 + Math.max(...depth);
  const lean = -(amp * .13 + crouch * .42);
  b.hips.rotation.set(0, s * .1, 0); b.spine.rotation.set(lean * .55 - breath * .01, -s * .16, 0); b.chest.rotation.set(lean * .45 + breath * .018, -s * .06, 0);
  b.head.rotation.set(-lean + Math.max(-.6, Math.min(.5, pitch * .6)), s * .08, 0);
  if (light) { const a = .02 + s * .12 + crouch * .5, f = .62 + crouch * .5; b.armR.rotation.x = a; b.foreR.rotation.x = f; b.handR.rotation.x = -(a + f + lean) + pitch; }   // 손전등은 앞을 비추게 손목을 꺾는다
}
