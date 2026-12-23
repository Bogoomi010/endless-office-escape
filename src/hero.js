/* 주인공: 사람 비율의 몸에 재단한 턱시도를 입히고, 얼굴에는 창작 가면을 씌운다.
   단면 고리를 이어 옷 표면을 만들고(loft), 표면은 뼈 두세 개를 섞어 따라간다. 정면은 -z, 단위는 m */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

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
export function tailor(joints, { tex, rect, speck }) {
  const NAMES = Object.keys(joints), parts = new Map();
  const put = (m, geo, w) => {   // w(x, y, z) → { 뼈: 비중 }
    const p = geo.attributes.position, id = [], we = [];
    for (let i = 0; i < p.count; i++) {
      const e = Object.entries(typeof w === 'string' ? { [w]: 1 } : w(p.getX(i), p.getY(i), p.getZ(i))).filter(q => q[1] > .001).slice(0, 4), sum = e.reduce((a, q) => a + q[1], 0);
      for (let k = 0; k < 4; k++) { id.push(e[k] ? NAMES.indexOf(e[k][0]) : 0); we.push(e[k] ? e[k][1] / sum : 0); }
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

export function makeHero(kit) {
  const { tex, rect, speck, shade } = kit, { put, grid, loft, cloth, plain, facing, lower, sew } = tailor(JOINTS, kit);
  const cream = cloth('#b5ab9a', '#8c8272'), wool = cloth('#1f1b30', '#0c0a16'), satin = plain(0x1a1730, .34), shirt = plain(0xbdbab4, .8), ink = plain(0x060607, .45), patent = plain(0x070708, .16), sole = plain(0x0b0a09, .9);
  const skin = plain(0x5b3826, .58), hair = plain(0x0b0807, .97), stud = plain(0x15131a, .2, { metalness: .5 }), alu = plain(0x101113, .38, { metalness: .7 }), lens = new THREE.MeshBasicMaterial({ color: 0xfff1cf });

  /* 재킷 */
  const J = [[.775, 0, .008, .207, .138, .142, 2.3], [.86, 0, .008, .206, .136, .145, 2.3], [.95, 0, .006, .196, .127, .137, 2.3], [1.07, 0, .003, .178, .114, .12, 2.3], [1.2, 0, 0, .192, .126, .125, 2.35], [1.32, 0, 0, .207, .134, .13, 2.4], [1.41, 0, .002, .205, .122, .126, 2.4], [1.465, 0, .006, .195, .101, .113, 2.4], [1.508, 0, .012, .158, .08, .094, 2.2], [1.54, 0, .016, .094, .068, .076, 2], [1.555, 0, .018, .07, .062, .066, 2]];
  const drape = (q, y) => .003 * bell(y, 1.07, .09) * Math.sin(y * 95 + Math.abs(q - PI) * 5) + .0035 * bell(y, .82, .1) * Math.sin(q * 7) + .0018 * Math.sin(y * 38 + q * 3);
  const front = facing(J, drape);
  const torso = (x, y) => {   // 허리를 숙이고 다리를 들 때 자락이 따라온다
    const up = ramp(y, 1.12, 1.34), mid = ramp(y, .96, 1.12), leg = (1 - ramp(y, .78, .95)) * .42, side = ramp(x, -.09, .09);
    return { chest: up, spine: (1 - up) * mid, hips: (1 - up) * (1 - mid) * (1 - leg), thighL: (1 - up) * (1 - mid) * leg * (1 - side), thighR: (1 - up) * (1 - mid) * leg * side };
  };
  loft(cream, torso, J, { n: 72, sub: 6, fold: drape });
  /* 앞판에 겹쳐 꿰맨 것들: 몸판 표면에서 off만큼 띄운 얇은 천 */
  const patch = (m, nu, nv, at, w = torso) => put(m, grid(nu, nv, (a, b) => { const [x, y, o] = at(a, b); return [x, y, front(x, y) - o]; }), w);
  const mix = (a, b, t) => a + (b - a) * t, edge = t => Math.min(1, Math.min(t, 1 - t) * 9);
  patch(shirt, 14, 30, (a, b) => { const y = mix(1.548, 1.085, b); return [(a * 2 - 1) * mix(.07, .012, b), y, .003 + .0012 * Math.max(0, Math.cos((a * 2 - 1) * 42)) * (1 - b)]; });
  patch(shirt, 2, 20, (a, b) => [(a - .5) * .024, mix(1.53, 1.09, b), .0062]);
  for (const k of [-1, 1]) {
    // 깃: 목에서 단추까지 내려오며 어깨 쪽으로 뾰족하게 솟는다
    patch(satin, 9, 60, (a, b) => { const y = mix(1.55, 1.075, b), inn = mix(.055, .001, b ** .92), wide = b < .24 ? mix(.03, .058, b / .24) : mix(.092, .012, ((b - .24) / .76) ** 1.15); return [k * (inn + wide * a), y + (b > .22 && b < .34 ? a * a * .03 * (1 - (b - .22) / .12) : 0), .004 + .0075 * edge(a) * (1 - b * .25)]; });
    patch(satin, 6, 3, (a, b) => [k * mix(.075, .155, a), .93 + a * .006 + (b - .5) * .017, .0025 + .004 * Math.min(1, edge(a), edge(b))]);   // 주머니
  }
  patch(cream, 5, 34, (a, b) => { const y = mix(1.08, .785, b); return [mix(-.004 - .035 * b * b, .05, a), y, .001 + .0055 * edge(Math.min(.5, a))]; });   // 여밈
  patch(ink, 2, 34, (a, b) => [-.0065 - .035 * b * b + a * .003, mix(1.075, .785, b), .0025]);
  patch(satin, 5, 3, (a, b) => [mix(-.135, -.075, a), 1.31 + a * -.006 + (b - .5) * .016, .0025 + .003 * Math.min(1, edge(a), edge(b))]);
  patch(shirt, 6, 4, (a, b) => [mix(-.128, -.084, a), 1.318 + b * (.018 + .012 * Math.abs(Math.sin(a * PI * 1.5))), .006]);                                    // 가슴 손수건
  const dot = (m, x, y, r, o) => { const g = new THREE.SphereGeometry(r, 14, 8).scale(1, 1, .45); g.translate(x, y, front(x, y) - o); put(m, g, torso); };
  dot(satin, .014, 1.068, .0105, .009); for (const y of [1.42, 1.33, 1.24, 1.155]) dot(stud, 0, y, .0048, .0075);
  loft(satin, 'chest', [[1.5, 0, .017, .098, .05, .084], [1.545, 0, .02, .082, .05, .077], [1.578, 0, .022, .071, .05, .067], [1.584, 0, .022, .066, .05, .062]], { from: -PI * .62, to: PI * .62, n: 30 });   // 뒷깃
  loft(shirt, 'chest', [[1.52, 0, .014, .063, .068, .062], [1.56, 0, .013, .06, .064, .06], [1.598, 0, .012, .0585, .062, .06], [1.6, 0, .012, .0555, .059, .057]]);
  for (const k of [-1, 1]) loft(ink, 'chest', (k < 0 ? [[-.062, .033, .012], [-.052, .034, .013], [-.03, .024, .012], [-.004, .011, .009]] : [[.004, .011, .009], [.03, .024, .012], [.052, .034, .013], [.062, .033, .012]]).map(([x, ry, rz]) => [x, -.067, 1.55, rz, ry, ry, 2.6]), { axis: 'x', n: 18, fold: (q, x) => .0016 * Math.sin(q * 6) * (1 - Math.abs(x) / .07) });   // 나비넥타이
  put(ink, new THREE.SphereGeometry(.0125, 12, 10).scale(1, 1.2, .9).translate(0, 1.55, -.074), 'chest');

  /* 팔, 손 */
  for (const [k, S] of [[-1, 'L'], [1, 'R']]) {
    const sleeve = (x, y) => { const lo = 1 - ramp(y, 1.12, 1.24), up = ramp(y, 1.4, 1.53) * .55; return { ['fore' + S]: lo, ['arm' + S]: (1 - lo) * (1 - up), chest: up }; }, h = 'hand' + S;
    loft(cream, sleeve, [[.932, .247, -.011, .041, .045], [.945, .247, -.011, .043, .047], [1.05, .241, -.002, .048, .053], [1.17, .231, .006, .051, .057], [1.28, .22, .006, .053, .063], [1.38, .207, .004, .054, .07], [1.44, .197, .004, .053, .073], [1.482, .181, .007, .049, .068], [1.507, .15, .01, .036, .048], [1.513, .135, .012, .01, .014]].map(r => [r[0], k * r[1], ...r.slice(2)]),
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

  lower({ wool, stripe: satin, leather: patent, sole });

  /* 머리: 가면 뒤로 진짜 목덜미와 귀와 짧은 머리가 보인다 */
  loft(skin, (x, y) => ({ head: ramp(y, 1.52, 1.6), chest: 1 - ramp(y, 1.52, 1.6) }), [[1.48, 0, .014, .062, .058, .064], [1.55, 0, .012, .054, .054, .058], [1.6, 0, .014, .055, .06, .06], [1.63, 0, .01, .064, .086, .07], [1.68, 0, .008, .073, .094, .088], [1.74, 0, .01, .077, .094, .1], [1.79, 0, .012, .072, .084, .094], [1.825, 0, .014, .052, .06, .068], [1.84, 0, .014, .012, .014, .016]], { n: 36 });
  put(hair, new THREE.SphereGeometry(1, 40, 24, 0, PI * 2, 0, PI * .6).rotateX(.2).scale(.082, .122, .107).translate(0, 1.732, .013), 'head');
  for (const k of [-1, 1]) {
    put(skin, new THREE.SphereGeometry(1, 14, 12).scale(.008, .031, .019).rotateY(k * .35).translate(k * .083, 1.7, .012), 'head');
    put(skin, new THREE.TorusGeometry(.021, .0045, 8, 20, PI * 1.5).rotateZ(-.7).scale(.8, 1.35, 1).rotateY(k * (PI / 2 + .35)).translate(k * .088, 1.703, .013), 'head');
  }
  put(ink, new THREE.TorusGeometry(1, .035, 6, 40).rotateX(PI / 2).scale(.0855, .12, .111).translate(0, 1.715, .006), 'head');   // 가면 고무줄
  const mask = new THREE.MeshStandardMaterial({ roughness: .5, side: THREE.DoubleSide, map: tex(1024, 1024, c => {   // 특정 인물이 아닌 창작 종이 가면
    c.scale(4, 4);
    rect(c, '#c98f5a', 0, 0, 256, 256); speck(c, 256, 256, 500, .06);
    rect(c, '#1b130e', 0, 0, 256, 34);
    c.lineCap = 'round'; c.strokeStyle = '#1b130e'; c.lineWidth = 15;
    c.beginPath(); c.moveTo(36, 76); c.lineTo(104, 92); c.moveTo(220, 62); c.lineTo(152, 90); c.stroke();
    for (const x of [72, 184]) { c.fillStyle = '#fff'; c.beginPath(); c.ellipse(x, 116, 31, 17, 0, 0, 7); c.fill(); c.fillStyle = '#111'; c.beginPath(); c.arc(x + (x < 99 ? 9 : -9), 116, 10, 0, 7); c.fill(); rect(c, '#a87042', x - 33, 97, 66, 11); }
    c.lineWidth = 7; c.strokeStyle = '#7d4e2b'; c.beginPath(); c.moveTo(126, 118); c.lineTo(108, 154); c.lineTo(140, 156); c.stroke();
    c.fillStyle = '#1b130e'; c.beginPath(); c.ellipse(128, 202, 62, 42, 0, 0, 7); c.fill();
    c.fillStyle = '#b0574a'; c.beginPath(); c.ellipse(128, 198, 36, 18, .12, 0, 7); c.fill();
    rect(c, '#fff', 104, 186, 48, 10);
    for (const x of [-12, 222]) rect(c, '#f4edc9cc', x, 128, 46, 20);
    // 구겨졌다 펴진 자국과 손때
    for (let i = 0; i < 16; i++) { c.strokeStyle = i % 2 ? '#0002' : '#fff1'; c.lineWidth = .8; const x = Math.random() * 256, y = Math.random() * 256, a = Math.random() * 6; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * 60, y + Math.sin(a) * 60); c.stroke(); }
    const q = c.createRadialGradient(128, 128, 90, 128, 128, 185); q.addColorStop(0, '#0000'); q.addColorStop(1, '#1a0d05aa'); c.fillStyle = q; c.fillRect(0, 0, 256, 256);
  }) });
  const puff = (u, v, cu, cv, ru, rv) => Math.exp(-(((u - cu) / ru) ** 2) - ((v - cv) / rv) ** 2);
  const shell = off => (a, b) => {
    const s = a * 2 - 1, t = b * 2 - 1, v = 1 - b, u = 1 - a;   // 앞에서 볼 때 그림의 왼쪽이 +x
    const relief = .026 * puff(u, v, .47, .58, .06, .07) + .014 * puff(u, v, .49, .47, .045, .13) + .009 * (puff(u, v, .28, .34, .15, .05) + puff(u, v, .72, .32, .15, .05)) - .01 * (puff(u, v, .28, .45, .13, .06) + puff(u, v, .72, .45, .13, .06)) + .011 * puff(u, v, .5, .78, .24, .14) - .006 * puff(u, v, .5, .775, .12, .03) + .008 * puff(u, v, .5, .97, .2, .06);
    return [s * .112 * (1 - .13 * t ** 4) * (1 - .1 * Math.max(0, -t)), 1.7 + t * .137 * (1 - .07 * s ** 4), .012 - .132 * (1 - .66 * Math.abs(s) ** 2.4 - .14 * t * t) - relief - off, u, b];
  };
  put(mask, grid(56, 64, shell(0)), 'head');

  const g = sew(1.09); g.userData.lens = lens;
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
