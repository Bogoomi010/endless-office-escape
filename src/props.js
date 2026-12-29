/* 사무실 소품. 치수는 실제 크기(m)이고, 벽에 붙는 것은 등이 z = -1.5(칸의 북쪽 끝), 앞이 +z다.
   한 소품은 재질마다 한 덩어리로 합쳐서 office.glb의 가구와 같은 방식(인스턴싱)으로 그린다 */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const B = -1.5, PI = Math.PI;
export function makeProps({ tex, rect, speck, rnd, surf }) {
  const out = {}, r = (a, b) => a + Math.random() * (b - a), pick = a => a[rnd(a.length)];
  const std = o => new THREE.MeshStandardMaterial({ vertexColors: true, ...o });
  // 도장면은 회벽 사진을 옅게 깔아 손때와 얼룩을 낸다
  const paint = surf('plaster', 1.3, 0xffffff); paint.vertexColors = true; paint.normalScale.set(.1, .1); paint.color.setScalar(1.12);
  const matte = std({ roughness: .9 }), satin = std({ roughness: .42 }), gloss = std({ roughness: .16 }), steel = std({ roughness: .34, metalness: .75 }), leaf = std({ roughness: .55, side: THREE.DoubleSide });
  const lit = new THREE.MeshBasicMaterial({ vertexColors: true }), glass = new THREE.MeshStandardMaterial({ color: 0xb8d4d2, transparent: true, opacity: .12, roughness: .05, depthWrite: false });
  const mirror = new THREE.MeshStandardMaterial({ color: 0xaebbbb, roughness: .06, metalness: 1, envMapIntensity: 3 });
  const print = (w, h, draw, o) => new THREE.MeshStandardMaterial({ map: tex(w, h, draw), roughness: .8, ...o });
  const text = (c, s, x, y, px, col, align = 'center', weight = 700) => { c.fillStyle = col; c.font = `${weight} ${px}px "Malgun Gothic",sans-serif`; c.textAlign = align; c.textBaseline = 'middle'; c.fillText(s, x, y); };

  let bag, base = new THREE.Matrix4();
  const put = (m, col, geo, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) => {
    const g = geo.index ? geo.toNonIndexed() : geo; for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k);
    g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz)).premultiply(base));
    const c = new THREE.Color(col), n = g.attributes.position.count, a = new Float32Array(n * 3), N = g.attributes.normal;
    for (let i = 0; i < n; i++) { const s = m === lit ? .4 + .6 * Math.max(0, N.getZ(i) * .8 + N.getY(i) * .5) : 1; a[i * 3] = c.r * s; a[i * 3 + 1] = c.g * s; a[i * 3 + 2] = c.b * s; }
    g.setAttribute('color', new THREE.BufferAttribute(a, 3)); if (!bag.has(m)) bag.set(m, []); bag.get(m).push(g);
  };
  const box = (m, c, w, h, d, ...at) => put(m, c, new THREE.BoxGeometry(w, h, d), ...at);
  const soft = (m, c, w, h, d, e, ...at) => put(m, c, new RoundedBoxGeometry(w, h, d, 2, e), ...at);
  const cyl = (m, c, a, b, h, x, y, z, rx = 0, rz = 0, n = 14) => put(m, c, new THREE.CylinderGeometry(a, b, h, n), x, y, z, rx, 0, rz);
  const turned = (m, c, pts, x, y, z, sx = 1, sz = 1, n = 20) => put(m, c, new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(...p)), n), x, y, z, 0, 0, 0, sx, 1, sz);
  const pipe = (m, c, pts, rad, n = 12) => put(m, c, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), n, rad, 7));
  const face = (m, w, h, ...at) => put(m, 0xffffff, new THREE.PlaneGeometry(w, h), ...at);
  const at = (x, y, z, ry, fn) => { const keep = base; base = keep.clone().multiply(new THREE.Matrix4().makeRotationY(ry).setPosition(x, y, z)); fn(); base = keep; };
  const kit = (name, fn) => {
    bag = new Map(); fn();
    out[name] = [...bag].map(([material, gs]) => { const geometry = mergeGeometries(gs); geometry.userData.keep = material.userData.keep = true; return { geometry, material }; });
  };

  /* ── 작은 물건 ── */
  const mug = (x, y, z, c) => { turned(gloss, c, [[0, 0], [.036, 0], [.039, .006], [.039, .092], [.036, .094], [.034, .09], [.034, .012], [0, .012]], x, y, z, 1, 1, 16); put(gloss, c, new THREE.TorusGeometry(.026, .006, 6, 12), x - .045, y + .048, z); cyl(satin, 0x1c0f08, .033, .033, .003, x, y + .072, z); };
  const cup = (x, y, z, s = 1) => { turned(matte, 0xd8d2c4, [[0, 0], [.025, 0], [.035, .076], [.037, .078], [.034, .076], [.024, .006], [0, .006]].map(p => p.map(v => v * s)), x, y, z, 1, 1, 16); cyl(matte, 0x7c4a30, .0322 * s, .0304 * s, .022 * s, x, y + .038 * s, z, 0, 0, 16); cyl(satin, 0x3a2012, .032 * s, .032 * s, .003, x, y + .066 * s, z); };
  const can = (m, x, y, z, c, h = .115) => { cyl(m, c, .031, .031, h, x, y + h / 2 + .004, z, 0, 0, 10); cyl(m, 0xc9ccce, .026, .031, .008, x, y + h + .008, z, 0, 0, 10); cyl(m, pick([0xd8d4c8, 0x222428, c]), .0314, .0314, h * .3, x, y + h * .55, z, 0, 0, 10); };
  const bottle = (m, x, y, z, c) => { turned(m, c, [[0, 0], [.03, 0], [.032, .01], [.032, .13], [.024, .165], [.012, .185], [.012, .2]], x, y, z, 1, 1, 9); cyl(m, 0xd9d9d4, .014, .014, .016, x, y + .206, z, 0, 0, 8); cyl(m, 0xcfd3cf, .0325, .0325, .05, x, y + .085, z, 0, 0, 9); };
  const sheets = (x, y, z, n) => { for (let i = 0; i < n; i++) box(matte, pick([0xbcb8ac, 0xc6c3b8, 0xb1aea3]), .21, .0025, .297, x + r(-.012, .012), y + .002 + i * .003, z + r(-.012, .012), 0, r(-.12, .12)); };
  const phone = (x, y, z, ry) => at(x, y, z, ry, () => {
    soft(satin, 0x1b1c1e, .19, .035, .21, .01, 0, .03, 0, .14); soft(satin, 0x141517, .05, .03, .205, .012, -.062, .062, 0, .14);
    for (const k of [-.078, .078]) soft(satin, 0x141517, .052, .026, .05, .012, -.062, .053 - k * .14, k, .14);
    box(satin, 0x3c4a40, .09, .002, .035, .035, .0585, -.066, .14);
    for (let i = 0; i < 12; i++) box(matte, 0x8a8c8a, .017, .006, .012, .012 + (i % 3) * .023, .054 - (Math.floor(i / 4) * .02 - .02) * .14, -.026 + Math.floor(i / 3) * .021, .14);
    const cord = []; for (let i = 0; i <= 90; i++) cord.push([-.09 - .016 * Math.sin(i / 90 * PI) + Math.cos(i * 1.4) * .006, .02 + Math.sin(i * 1.4) * .006, .085 - i / 90 * .16]); pipe(matte, 0x101112, cord, .0018, 180);
  });
  const tissue = (x, y, z, ry) => { soft(matte, 0x5f7f86, .23, .085, .115, .006, x, y + .043, z, 0, ry); put(leaf, 0xcfcdc6, new THREE.ConeGeometry(.045, .07, 5, 1, true), x, y + .115, z, 0, ry, .25); };
  const pens = (x, y, z) => { turned(satin, 0x232527, [[0, 0], [.038, 0], [.038, .095], [.035, .095], [.035, .008], [0, .008]], x, y, z, 1, 1, 14); for (const c of [0x1c3f77, 0x8d2320, 0x1a1a1a, 0xb08a2c, 0x35513a]) cyl(satin, c, .004, .004, .145, x + r(-.018, .018), y + .085, z + r(-.018, .018), r(-.2, .2), r(-.2, .2), 6); };

  const Y = .751;   // 책상 상판 높이
  kit('clutter0', () => { sheets(-.52, Y, .52, 6); mug(-.4, Y, .24, 0x26384a); tissue(.52, Y, .2, .1); cyl(satin, 0x1d3f7a, .004, .004, .14, -.5, Y + .025, .5, PI / 2, .5, 6); });
  kit('clutter1', () => { phone(-.5, Y, .32, .18); pens(.45, Y, .16); for (const k of [-1, 1]) box(matte, 0xc4c0b4, .2, .15, .003, .58, Y + .07, .36 + k * .03, -k * .4, -.35); turned(steel, 0x7a8084, [[0, 0], [.034, 0], [.038, .15], [.038, .17], [0, .172]], -.34, Y, .2); });
  kit('clutter2', () => { for (const h of [0, .085]) { box(satin, 0x232527, .26, .004, .33, .53, Y + .02 + h, .26); for (const k of [-1, 1]) box(satin, 0x232527, .004, .05, .33, .53 + k * .13, Y + .035 + h, .26); sheets(.53, Y + .022 + h, .26, 5); } can(satin, -.42, Y, .24, 0x27503c); put(matte, 0xb9b6ab, new THREE.IcosahedronGeometry(.032, 0), -.5, Y + .028, .6, 1, 2, 0); phone(-.55, Y, .36, .3); });
  kit('clutter3', () => { box(satin, 0x2b211a, .13, .17, .012, .52, Y + .085, .18, -.22, -.3); box(matte, 0x9a9484, .105, .145, .002, .517, Y + .0865, .1875, -.22, -.3); turned(matte, 0x8a5a41, [[0, 0], [.03, 0], [.04, .06], [.036, .06], [.034, .05], [0, .05]], .38, Y, .14); put(matte, 0x3d5a39, new THREE.SphereGeometry(.032, 9, 7), .38, Y + .08, .14, 0, 0, 0, 1, 1.25, 1); mug(-.44, Y, .3, 0xb9b5aa); soft(matte, 0x23262b, .15, .014, .21, .004, -.55, Y + .008, .58, 0, .22); });
  kit('clutter4', () => { for (let i = 0; i < 7; i++) box(matte, pick([0x9d968a, 0xaea99c, 0x48525c, 0x6e6250]), .23, .022, .31, .54 + r(-.015, .015), Y + .012 + i * .0225, .28, 0, r(-.1, .1)); sheets(.54, Y + .165, .28, 3); turned(matte, 0xb5462e, [[0, 0], [.036, 0], [.052, .105], [.054, .108], [.05, .106], [.035, .006], [0, .006]], -.47, Y, .34); cyl(matte, 0xc9b98c, .046, .046, .003, -.47, Y + .088, .34); for (const k of [0, .012]) cyl(matte, 0xb08e5c, .003, .003, .2, -.47 + k, Y + .13, .36, .5, .5, 5); bottle(satin, -.33, Y, .2, 0x7d9aa0); });
  kit('clutter5', () => { phone(.55, Y, .34, -.25); box(matte, 0xb9a94e, .075, .006, .075, -.42, Y + .004, .44, 0, .2); });
  kit('notes', () => { for (const [x, y, c] of [[-.52, 1.16, 0xb7a645], [-.43, 1.13, 0xb7a645], [-.5, 1.06, 0xa9727c], [.47, 1.17, 0x7ea07a]]) box(matte, c, .074, .074, .002, x, y, .021, .05, 0, r(-.08, .08)); box(matte, 0xbcb8ac, .21, .297, .002, .6, 1.08, .019, 0, 0, .02); });

  const a4 = print(256, 192, (c, w, h) => { rect(c, '#b9b6ab', 0, 0, w, h); rect(c, '#2c4a6b', 0, h * .56, w, h * .3); text(c, 'A4', 58, h * .3, 62, '#2c4a6b'); text(c, '80g  2,500매', 170, h * .28, 20, '#3c3f42'); text(c, '복사용지', 128, h * .71, 34, '#c9c7be'); speck(c, w, h, 260, .07); rect(c, '#0003', 0, 40, w, 2); });
  const cardboard = print(256, 256, (c, w, h) => { rect(c, '#8a6a47', 0, 0, w, h); for (let i = 0; i < 256; i += 4) rect(c, i % 8 ? '#0000000a' : '#ffffff08', 0, i, w, 2); speck(c, w, h, 900, .05); rect(c, '#a98f68', 112, 0, 32, h); rect(c, '#0002', 112, 0, 2, h); rect(c, '#0002', 142, 0, 2, h); rect(c, '#00000030', 0, 0, w, 3); rect(c, '#00000030', 0, h - 3, w, 3); c.strokeStyle = '#3d2c1c99'; c.lineWidth = 3; c.strokeRect(26, 176, 46, 52); c.beginPath(); c.moveTo(49, 218); c.lineTo(49, 188); c.lineTo(39, 199); c.moveTo(49, 188); c.lineTo(59, 199); c.stroke(); }, { roughness: .95 });

  /* ── 수납 ── */
  const covers = [0x5a2723, 0x2a3848, 0x6f6650, 0x31433a, 0x827c6c, 0x33302f, 0x938a74, 0x46372a, 0x5b5f66];
  for (const v of [0, 1, 2]) kit('shelf' + v, () => {
    const wood = 0x6d5440, D = .34, zc = B + .02 + D / 2, front = B + D;
    for (const bx of [-.98, 0, .98]) {
      for (const k of [-1, 1]) box(paint, wood, .02, 1.98, D, bx + k * .468, .99, zc);
      box(paint, 0x4a3a2d, .94, 1.95, .008, bx, .985, B + .024); box(paint, wood, .92, .065, .018, bx, .033, front - .02); box(paint, wood, .956, .022, D, bx, 1.98, zc);
      for (let s = 0; s < 5; s++) {
        const y = .076 + s * .378, kind = Math.random(); box(paint, wood, .918, .02, D - .02, bx, y, zc - .005);
        let x = bx - .45; const end = bx + .45, binder = kind < .42, top = y + .01;
        if (kind > .93) continue;
        if (kind > .8) { box(cardboard, 0xffffff, .38, .26, .28, bx - .22, top + .13, zc); for (let i = 0; i < 4; i++) box(matte, pick(covers), .28, .035, .2, bx + .22, top + .018 + i * .036, zc + .02, 0, r(-.12, .12)); continue; }
        while (x < end - .08) {
          if (Math.random() < .06) { x += r(.05, .2); if (x > end - .15) break; const h = r(.2, .25); box(matte, pick(covers), .026, h, .18, x + .035, top + h * .485, front - .13, 0, 0, .22); x += .1; continue; }
          if (binder) { const c = pick([0x24282d, 0x26364d, 0x5e6163, 0x24282d]); box(satin, c, .068, .312, .275, x + .035, top + .156, front - .155); box(matte, 0xb4b0a4, .044, .14, .002, x + .035, top + .2, front - .0165); cyl(matte, 0x0c0d0e, .011, .011, .003, x + .035, top + .05, front - .0165, PI / 2, 0, 8); x += .0715; }
          else { const w = r(.014, .042), h = r(.185, .275), d = r(.15, .2); box(matte, pick(covers), w - .001, h, d, x + w / 2, top + h / 2, front - .035 - d / 2 - r(0, .02)); if (w > .024) box(matte, 0xa79c7c, w - .008, .012, .001, x + w / 2, top + h * .78, front - .0345 - r(0, .001)); x += w; }
        }
      }
    }
  });

  kit('locker', () => {
    const c = 0x6b746f, z = B + .06, D = .62; box(paint, c, 1.12, 1.9, D, 0, 1.02, z + D / 2); box(matte, 0x15181a, 1.04, .1, D - .06, 0, .05, z + D / 2);
    for (const k of [-1, 1]) {
      soft(paint, 0x747e78, .545, 1.85, .024, .006, k * .277, 1.02, z + D + .012); const x = k * .277, f = z + D + .025;
      for (let i = 0; i < 7; i++) { box(matte, 0x0d0f10, .3, .009, .004, x, 1.72 - i * .032, f); box(paint, 0x858f89, .3, .01, .012, x, 1.728 - i * .032, f + .003, .5); if (i < 4) box(matte, 0x0d0f10, .3, .009, .004, x, .34 - i * .032, f); }
      box(steel, 0x9da2a3, .075, .035, .004, x, 1.5, f); box(matte, 0xb7b2a2, .065, .026, .002, x, 1.5, f + .003);
      for (const y of [.3, 1.02, 1.74]) cyl(steel, 0x7d8385, .007, .007, .07, k * .555, y, f - .004, 0, 0, 8);
    }
    const f = z + D + .025; soft(satin, 0x16181a, .05, .16, .022, .006, .045, 1.08, f + .008); soft(steel, 0xa2a8aa, .022, .13, .02, .008, -.045, 1.06, f + .018);
    for (let i = 0; i < 6; i++) box(matte, 0x7a7d7c, .01, .01, .003, .035 + (i % 2) * .02, 1.05 + Math.floor(i / 2) * .022, f + .02);
    box(lit, 0x2fd07c, .034, .012, .003, .045, 1.138, f + .02);   // 전자 자물쇠의 초록 불: 비어 있다는 표시
  });

  /* ── 기계 ── */
  kit('fridge', () => {   // 음료 냉장 쇼케이스
    const Wd = 1.26, D = .68, zb = B + .04, zf = zb + D; soft(paint, 0x24272a, .04, 1.96, D, .008, -Wd / 2 + .02, 1, zb + D / 2); soft(paint, 0x24272a, .04, 1.96, D, .008, Wd / 2 - .02, 1, zb + D / 2);
    box(paint, 0x24272a, Wd, 1.96, .03, 0, 1, zb + .015); box(paint, 0x24272a, Wd - .04, .2, D, 0, 1.88, zb + D / 2); box(paint, 0x1a1c1e, Wd - .04, .22, D - .02, 0, .13, zb + D / 2); box(lit, 0x5f7478, Wd - .1, .13, .01, 0, 1.885, zf);
    for (let i = 0; i < 6; i++) box(matte, 0x0a0b0c, Wd - .16, .012, .004, 0, .07 + i * .024, zf - .008);
    box(lit, 0x46555a, Wd - .09, 1.52, .004, 0, 1.01, zb + .034); for (const k of [-1, 1]) box(lit, 0x3c494d, .004, 1.52, D - .1, k * (Wd / 2 - .043), 1.01, zb + D / 2);
    box(lit, 0xaebfc2, Wd - .12, .015, .03, 0, 1.765, zf - .09);
    const drinks = [0x6e1f1a, 0x1f4a31, 0x243f66, 0x8a7a3a, 0x6a6d6e, 0x7a4526, 0x3a2b22];
    for (let s = 0; s < 5; s++) {
      const y = .262 + s * .3; box(steel, 0xa9aeae, Wd - .1, .008, D - .16, 0, y, zb + D / 2 - .03); box(matte, 0xb5b1a5, Wd - .1, .028, .004, 0, y + .002, zf - .1);
      let c = pick(drinks), kind = s < 2; for (let i = 0; i < 15; i++) { if (i % 3 === 0) c = pick(drinks); if (Math.random() < .13) continue; const x = -.532 + i * .076; for (const z of [zf - .15, zf - .23]) kind ? bottle(lit, x, y + .004, z, c) : can(lit, x, y + .004, z, c); }
    }
    for (const k of [-1, 1]) { const x = k * .306; for (const e of [-1, 1]) box(satin, 0x15171a, .03, 1.54, .03, x + e * .285, 1.01, zf + .005); for (const y of [.255, 1.765]) box(satin, 0x15171a, .6, .03, .03, x, y, zf + .005); box(glass, 0xffffff, .55, 1.5, .006, x, 1.01, zf + .005); pipe(steel, 0xb5babb, [[-k * -.045, .85, zf + .02], [k * .045, .87, zf + .055], [k * .045, 1.2, zf + .055], [k * .045, 1.22, zf + .02]], .008); }
  });
  kit('vending', () => {
    const Wd = 1.02, D = .76, zb = B + .04, zf = zb + D, c = 0x22384f; soft(paint, c, Wd, 1.83, D, .012, 0, .94, zb + D / 2); box(matte, 0x0d0e10, Wd - .06, .06, D - .06, 0, .03, zb + D / 2);
    box(matte, 0x0c0e10, .94, .86, .01, 0, 1.33, zf + .001); box(lit, 0x7c8d90, .9, .8, .004, 0, 1.33, zf + .006);
    const drinks = [0x6e1f1a, 0x1f4a31, 0x243f66, 0x8a7a3a, 0x7a4526, 0x3a2b22, 0x5b5f61];
    for (let s = 0; s < 3; s++) { const y = 1.015 + s * .262; box(lit, 0x59676a, .9, .055, .05, 0, y - .03, zf + .03); for (let i = 0; i < 9; i++) { const x = -.4 + i * .1, k = pick(drinks); s ? can(lit, x, y, zf + .04, k) : bottle(lit, x, y - .012, zf + .04, k); box(matte, 0xb9b5a8, .045, .018, .003, x, y - .02, zf + .057); box(lit, i % 4 === 2 ? 0x5a1512 : 0x1d5a3a, .03, .012, .006, x, y - .044, zf + .058); } }
    box(glass, 0xffffff, .92, .82, .005, 0, 1.33, zf + .078); for (const k of [-1, 1]) { box(satin, 0x16191c, .025, .86, .08, k * .465, 1.33, zf + .04); box(satin, 0x16191c, .955, .025, .08, 0, 1.33 + k * .42, zf + .04); }
    soft(steel, 0x8e9496, .22, .3, .012, .004, .32, .7, zf + .006); box(matte, 0x08090a, .085, .008, .006, .32, .78, zf + .013); box(matte, 0x08090a, .006, .035, .006, .27, .71, zf + .013); box(lit, 0x7a2a12, .09, .028, .003, .33, .83, zf + .013); cyl(steel, 0xa9afb0, .014, .014, .02, .38, .71, zf + .018, PI / 2); box(matte, 0x08090a, .07, .05, .006, .32, .6, zf + .013);
    box(matte, 0x07080a, .54, .2, .01, -.12, .34, zf + .002); box(satin, 0x2b2f33, .52, .17, .012, -.12, .345, zf + .012, -.16); box(paint, 0x182838, .9, .03, .006, 0, .52, zf + .003);
  });
  const ream = (x, y, z, ry) => { put(a4, 0xffffff, new THREE.BoxGeometry(.31, .22, .235), x, y + .11, z, 0, ry); box(matte, 0xaaa79c, .32, .05, .245, x, y + .2, z, 0, ry); };
  kit('ream', () => ream(0, 0, 0, .25));
  kit('copier', () => {
    const z = B + .06 + .33, f = z + .33, c = 0xa9aaa5, d = 0x3a3d40; box(paint, c, .6, .62, .64, 0, .37, z);
    for (let i = 0; i < 4; i++) { soft(paint, 0xb3b4af, .585, .135, .02, .006, 0, .14 + i * .148, f); box(matte, 0x101214, .2, .022, .012, 0, .185 + i * .148, f + .006); box(matte, 0x4d6478, .03, .02, .002, .25, .17 + i * .148, f + .011); }
    for (const x of [-.24, .24]) for (const k of [-.25, .25]) cyl(matte, 0x111214, .028, .028, .03, x, .03, z + k, 0, PI / 2, 10);
    soft(paint, c, .6, .2, .64, .01, 0, .78, z); box(matte, 0x0c0e10, .5, .1, .5, -.05, .93, z + .06); box(paint, c, .6, .12, .16, 0, .93, z - .24); box(paint, c, .09, .12, .64, .255, .93, z); sheets(-.05, .885, z + .08, 2);
    soft(paint, c, .62, .075, .64, .01, 0, 1.02, z); soft(paint, d, .6, .11, .5, .02, 0, 1.115, z - .06); box(paint, 0x4a4e51, .3, .012, .36, -.12, 1.2, z - .05, 0, 0, -.2); sheets(-.12, 1.2, z - .05, 1);
    soft(satin, d, .42, .022, .17, .008, .06, 1.045, f + .07, .42); box(lit, 0x24425c, .17, .002, .1, .0, 1.0575, f + .068, .42); for (let i = 0; i < 12; i++) box(matte, 0x8b8e8c, .014, .004, .012, .135 + (i % 4) * .024, 1.057 - (Math.floor(i / 4) - 1) * .01, f + .045 + Math.floor(i / 4) * .024, .42); box(lit, 0x1f9a58, .012, .004, .012, .24, 1.058, f + .062, .42);
    box(paint, 0x5c6063, .3, .014, .4, -.43, .62, z, 0, 0, -.28); sheets(-.42, .635, z, 2);
    ream(-.66, 0, z - .12, .05); ream(-.655, .225, z - .11, -.08); pipe(matte, 0x0d0e10, [[.28, .1, B + .08], [.42, .02, B + .07], [.5, .12, B + .02], [.5, .3, B + .01]], .006);
    turned(paint, 0x33373a, [[0, 0], [.11, 0], [.14, .34], [.146, .345], [.134, .34], [.106, .01], [0, .01]], .52, 0, z + .1); put(matte, 0xb9b6ab, new THREE.IcosahedronGeometry(.06, 0), .52, .27, z + .1);
  });
  kit('water', () => {   // 정수기
    const z = B + .05 + .18, f = z + .18, c = 0xb9bbb7; soft(paint, c, .3, 1.16, .36, .025, 0, .6, z); box(matte, 0x15181a, .24, .3, .1, 0, .86, f - .045); soft(satin, 0x222629, .25, .13, .02, .008, 0, 1.075, f);
    for (const [x, k] of [[-.055, 0x2b5f95], [.055, 0x8f2b22]]) { soft(satin, 0xd0d1cc, .034, .05, .06, .008, x, .985, f - .02); box(lit, k, .022, .008, .003, x, 1.09, f + .011); }
    box(satin, 0x2c3033, .22, .012, .12, 0, .716, f + .01); for (let i = 0; i < 7; i++) box(matte, 0x090a0b, .01, .003, .1, -.09 + i * .03, .7235, f + .012);
    cyl(satin, 0xa9adab, .042, .042, .42, .195, .92, z + .05); for (let i = 0; i < 3; i++) cyl(matte, 0xcfcbbf, .037, .03, .02, .195, .7 - i * .012, z + .05); box(paint, 0x9b9e9b, .26, .36, .004, 0, .3, f + .001); pipe(satin, 0xa9adab, [[-.1, .2, B + .05], [-.2, .06, B + .04], [-.26, .2, B + .02], [-.26, .35, B + .01]], .006);
  });

  /* ── 쉬는 곳 ── */
  kit('sofa', () => {
    const c = 0x2e2723, z = -1.06; soft(satin, c, 1.72, .2, .76, .03, 0, .23, z);
    for (const k of [-1, 1]) { soft(satin, 0x332b26, .69, .17, .6, .055, k * .35, .4, z + .07, -.03); soft(satin, 0x332b26, .69, .44, .19, .07, k * .35, .62, z - .24, -.17); soft(satin, c, .17, .5, .8, .05, k * .8, .36, z); for (const e of [-.32, .32]) cyl(steel, 0x5f6466, .016, .012, .13, k * .76, .065, z + e, 0, 0, 8); }
    soft(paint, 0x5b4432, 1, .028, .5, .008, 0, .4, .02); soft(paint, 0x5b4432, .9, .016, .42, .006, 0, .16, .02); for (const x of [-.45, .45]) for (const k of [-.2, .2]) box(steel, 0x2a2d2f, .025, .39, .025, x, .195, .02 + k);
    for (let i = 0; i < 3; i++) box(satin, pick([0x59403a, 0x3b4a55, 0x8f8a7c]), .21, .006, .28, -.2 + i * .012, .418 + i * .007, .02, 0, .3 - i * .2); cup(.28, .414, .06); cup(.17, .414, -.1); box(matte, 0xaaa698, .3, .01, .21, .1, .176, .02, 0, .1);
  });
  kit('bench', () => {   // 야외용 원목 탁자
    const wood = [0x8a6a45, 0x7d5f3d, 0x927049, 0x846441], steelc = 0x202326;
    for (let i = 0; i < 5; i++) soft(paint, wood[i % 4], 2, .035, .142, .006, 0, .74, (i - 2) * .148);
    for (const s of [-1, 1]) for (let i = 0; i < 2; i++) soft(paint, wood[(i + s + 2) % 4], 2, .035, .135, .006, 0, .45, s * (.72 + i * .142));
    for (const x of [-.72, .72]) { for (const s of [-1, 1]) { box(steel, steelc, .045, .8, .045, x, .37, s * .42, s * -.42); box(steel, steelc, .045, .045, .32, x, .41, s * .79); } box(steel, steelc, .045, .045, 1.5, x, .4, 0); box(steel, steelc, .045, .045, .7, x, .7, 0); }
    cup(.3, .758, .12); cup(-.52, .758, -.18); sheets(-.15, .758, .1, 1); turned(satin, 0x7d3a2c, [[0, 0], [.07, 0], [.12, .06], [.123, .062], [.115, .058], [.068, .008], [0, .008]], .02, .758, -.14); for (let i = 0; i < 7; i++) soft(satin, pick([0x9a7a2a, 0x7a2420, 0x2f5a3c]), .045, .02, .03, .006, r(-.05, .09), .785, r(-.2, -.08), r(-.5, .5), r(0, 3));
  });
  kit('boxes', () => {
    const b = (w, h, d, x, y, z, ry) => put(cardboard, 0xffffff, new THREE.BoxGeometry(w, h, d), x, y + h / 2, z, 0, ry);
    b(.56, .4, .42, -.5, 0, -1.2, .06); b(.5, .36, .4, -.48, .4, -1.22, -.1); b(.36, .28, .3, -.52, .76, -1.24, .25); b(.6, .46, .44, .2, 0, -1.18, -.04); ream(.16, .46, -1.2, .3); b(.4, .3, .32, .66, 0, -1.05, .5);
    for (const [k, s] of [[-1, 1], [1, 1]]) put(cardboard, 0xffffff, new THREE.BoxGeometry(.2, .004, .32), .66 + k * .25, .33, -1.05 - k * .14, 0, .5, k * .6 * s); sheets(.66, .3, -1.05, 3);
  });
  const blade = (len, wid, x, y, z, dir, up, bend, col) => {   // 휘어지는 잎 한 장
    const g = new THREE.PlaneGeometry(1, 1, 2, 7), p = g.attributes.position; let a = up, px = 0, py = 0; const spine = [[0, 0, up]];
    for (let i = 0; i < 7; i++) { a -= bend / 7; px += Math.cos(a) * len / 7; py += Math.sin(a) * len / 7; spine.push([px, py, a]); }
    for (let i = 0; i < p.count; i++) { const t = p.getY(i) + .5, s = spine[Math.round(t * 7)], u = p.getX(i) * wid * Math.sin(PI * Math.min(1, .06 + t * .94)) ** .7; p.setXYZ(i, s[0] - Math.sin(s[2]) * Math.abs(u) * .35, s[1] + Math.cos(s[2]) * Math.abs(u) * .35, u); }
    g.computeVertexNormals(); put(leaf, col, g, x, y, z, 0, dir);
  };
  for (const v of [0, 1]) kit('plant' + v, () => {
    turned(paint, v ? 0x9a968c : 0x4a4d4d, [[0, 0], [.15, 0], [.16, .01], [.205, .37], [.215, .375], [.212, .4], [.19, .4], [.185, .34], [0, .34]], 0, 0, 0, 1, 1, 26); cyl(matte, 0x1f1712, .185, .185, .01, 0, .35, 0);
    for (let s = 0; s < (v ? 3 : 4); s++) {
      const a = s * 2.2 + v, lean = r(.05, .16), h = r(1, 1.55), tip = t => [Math.cos(a) * (.05 + lean * t), .34 + h * t, Math.sin(a) * (.05 + lean * t)]; pipe(matte, 0x4a3b2a, [0, .35, .7, 1].map(tip), .011);
      for (let i = 0; i < 9; i++) { const t = .28 + i * .09, q = tip(Math.min(1, t)); blade(r(.26, .38), r(.1, .15), ...q, i * 2.4 + s, r(.5, 1.1), r(.9, 1.8), pick([0x24381f, 0x2c4526, 0x1f3420, 0x35492a])); }
    }
  });
  const sprig = new THREE.MeshStandardMaterial({ alphaTest: .45, side: THREE.DoubleSide, roughness: .85, vertexColors: true, map: tex(256, 256, c => { c.clearRect(0, 0, 256, 256); for (let i = 0; i < 70; i++) { const a = Math.random() * 7, d = Math.sqrt(Math.random()) * 96; c.save(); c.translate(128 + Math.cos(a) * d, 128 + Math.sin(a) * d); c.rotate(a + r(-.7, .7)); c.fillStyle = `hsl(${88 + rnd(26)} ${26 + rnd(16)}% ${34 + rnd(26)}%)`; c.beginPath(); c.ellipse(0, 0, 17, 7.5, 0, 0, 7); c.fill(); c.fillStyle = '#0003'; c.fillRect(-15, -.7, 30, 1.4); c.restore(); } }) });
  for (const v of [0, 1]) kit('tree' + v, () => {
    cyl(matte, 0x241a13, .74, .78, .05, 0, .025, 0, 0, 0, 24); for (let i = 0; i < 18; i++) { const a = i / 18 * PI * 2; put(paint, 0x6a675f, new RoundedBoxGeometry(.24, .13, .1, 1, .02), Math.cos(a) * .78, .06, Math.sin(a) * .78, 0, PI / 2 - a + r(-.05, .05)); }
    const bark = 0x43372b, top = [r(-.12, .12), 1.5, r(-.12, .12)]; put(matte, bark, new THREE.CylinderGeometry(.055, .1, 1.5, 9), top[0] / 2, .75, top[2] / 2, top[2] / 1.5, 0, -top[0] / 1.5);
    for (let i = 0; i < 9; i++) {
      const a = i * 2.4, d = r(.45, .95), e = [top[0] + Math.cos(a) * d, r(2, 2.75), top[2] + Math.sin(a) * d]; pipe(matte, bark, [[top[0], 1.3 + i * .02, top[2]], [top[0] + Math.cos(a) * d * .4, (e[1] + 1.5) / 2 + .12, top[2] + Math.sin(a) * d * .4], e], .022, 7);
      for (let k = 0; k < 26; k++) { const g = new THREE.PlaneGeometry(.5, .5), x = e[0] + r(-.36, .36), y = Math.min(3.05, e[1] + r(-.26, .34)), z = e[2] + r(-.36, .36); const shadeC = new THREE.Color().setHSL(.25, .16, .26 + (y - 1.8) * .2); put(sprig, shadeC, g, x, y, z, r(-1, 1), r(0, 6), r(0, 6)); }
    }
  });

  /* ── 물 쓰는 곳 ── */
  const tap = (x, y, z, h = .16) => { cyl(steel, 0xb9bfc0, .022, .024, .02, x, y + .01, z); pipe(steel, 0xb9bfc0, [[x, y, z], [x, y + h, z], [x, y + h + .035, z + .05], [x, y + h + .01, z + .13], [x, y + h - .02, z + .14]], .011, 16); box(steel, 0xb9bfc0, .012, .012, .06, x + .03, y + .05, z + .02, 0, .5); };
  kit('sink', () => {
    const z = B + .275; soft(satin, 0x8d8b84, 3, .035, .55, .008, 0, .835, z); box(satin, 0x7d7b75, 3, .13, .02, 0, .755, B + .53); box(satin, 0x8d8b84, 3, .09, .015, 0, .895, B + .01);
    for (const x of [-.95, 0, .95]) {
      turned(gloss, 0xc4c5c0, [[0, .02], [.03, .018], [.13, .03], [.178, .085], [.186, .12], [.2, .122], [.205, .112], [.19, .05], [.12, .0], [0, 0]], x, .85, z + .03, 1.2, .95, 28); cyl(steel, 0x7d8385, .018, .018, .004, x, .874, z + .03); tap(x, .852, B + .07, .19);
      pipe(steel, 0x9aa0a1, [[x, .8, z + .03], [x, .55, z + .03], [x, .48, z - .02], [x, .52, z - .08], [x, .53, B + .01]], .018);
    }
    for (const x of [-.48, .48]) { turned(satin, 0xaaa79a, [[0, 0], [.03, 0], [.03, .1], [.012, .125], [.012, .14], [0, .14]], x, .852, B + .12); box(satin, 0x2a2d2f, .012, .01, .05, x, .995, B + .135); }
    box(mirror, 0xffffff, 2.84, .95, .008, 0, 1.55, B + .014); for (const y of [1.07, 2.03]) box(steel, 0x6f7577, 2.88, .018, .024, 0, y, B + .012); for (const x of [-1.43, 1.43]) box(steel, 0x6f7577, .018, .97, .024, x, 1.55, B + .012);
    soft(satin, 0x9b9e9b, 2.4, .05, .07, .01, 0, 2.13, B + .035); box(lit, 0xb4aa8c, 2.34, .012, .05, 0, 2.101, B + .04);
  });
  kit('pantry', () => {
    const z = B + .3, c = 0x8d8a80; box(paint, 0x5d5a54, 2.98, .1, .5, 0, .05, B + .26); box(paint, c, 2.98, .74, .56, 0, .47, B + .29); soft(satin, 0x4b4a48, 3, .035, .62, .006, 0, .86, B + .31); box(gloss, 0x9fa3a0, 2.98, .56, .008, 0, 1.17, B + .006);
    for (let i = 0; i < 5; i++) { const x = -1.19 + i * .595; soft(paint, 0x99968b, .585, .71, .018, .004, x, .47, B + .58); box(steel, 0xa6abac, .14, .012, .018, x, .78, B + .6); soft(paint, 0x99968b, .585, .66, .018, .004, x, 1.82, B + .345); box(steel, 0xa6abac, .14, .012, .018, x, 1.52, B + .362); } box(paint, c, 2.98, .68, .33, 0, 1.82, B + .17);
    box(steel, 0xa9afb0, .62, .006, .44, -.55, .88, z + .03); box(steel, 0x2e3233, .54, .004, .36, -.55, .8825, z + .03); cyl(steel, 0x8d9394, .03, .03, .004, -.55, .885, z + .03); tap(-.55, .88, B + .09, .24);
    soft(satin, 0x1b1d1f, .48, .28, .36, .01, .95, 1.02, B + .24); box(gloss, 0x0a0b0d, .32, .2, .006, .89, 1.02, B + .423); soft(steel, 0x8e9496, .016, .2, .018, .005, 1.07, 1.02, B + .432); box(lit, 0x1c6b4c, .06, .018, .003, 1.14, 1.11, B + .422);
    turned(steel, 0x9aa0a1, [[0, 0], [.085, 0], [.09, .02], [.075, .17], [.05, .2], [.012, .21], [.012, .225], [0, .23]], .42, .88, z); pipe(satin, 0x141517, [[.5, .9, z], [.55, .95, z], [.55, 1.04, z], [.48, 1.07, z]], .01); mug(.12, .88, z - .05, 0x7a7468); mug(.02, .88, z + .06, 0x2b3a48); tissue(-1.15, .88, z - .05, .2); box(matte, 0x9b8a2f, .1, .03, .065, -.95, .895, z + .12, 0, .3);
  });
  for (const v of [0, 1]) kit('stall' + v, () => {
    const panel = 0x6e7a7c; for (const x of [-1.48, -.5, .5, 1.48]) { box(paint, panel, .025, 1.86, 1.42, x, 1.08, B + .72); soft(paint, panel, Math.abs(x) > 1 ? .14 : .26, 1.86, .028, .004, x + (x < -1 ? .06 : x > 1 ? -.06 : 0), 1.08, -.05); cyl(steel, 0x8f9597, .014, .014, .15, x, .075, -.06); }
    box(steel, 0x8f9597, 3, .03, .035, 0, 2.02, -.05);
    [-.98, 0, .98].forEach((x, i) => {
      const swing = (i + v) % 3 === 1 ? 1.15 : i === 2 - v ? .32 : .02;
      at(x - .36, 0, -.05, swing, () => { soft(paint, 0x7b8789, .7, 1.82, .026, .004, .355, 1.08, 0); cyl(steel, 0x9aa0a1, .016, .016, .03, .66, 1.05, .025, PI / 2); box(steel, 0x9aa0a1, .05, .03, .012, .65, 1.05, -.02); for (const y of [.4, 1.76]) cyl(steel, 0x8f9597, .01, .01, .08, 0, y, 0, 0, 0, 8); });
      const z = B + .47, c = 0xbfc0ba; turned(gloss, c, [[0, 0], [.105, 0], [.115, .015], [.1, .1], [.105, .2], [.15, .3], [.178, .36], [.184, .385], [.15, .39], [.13, .34], [.07, .25], [0, .23]], x, 0, z, 1, 1.3, 26); cyl(satin, 0x6f8a90, .075, .07, .004, x, .255, z);
      turned(satin, 0xcbcbc4, [[.115, .39], [.19, .39], [.196, .4], [.188, .412], [.12, .412], [.115, .39]], x, 0, z, 1, 1.28, 26); cyl(satin, 0xcbcbc4, .185, .185, .016, x, .63, B + .215, PI / 2 - .1, 0, 24); soft(gloss, c, .22, .36, .3, .03, x, .2, B + .2);
      soft(gloss, c, .38, .33, .17, .025, x, .565, B + .1); soft(gloss, c, .4, .032, .19, .01, x, .745, B + .1); cyl(steel, 0xa9afb0, .02, .02, .012, x, .765, B + .1);
      cyl(steel, 0x9aa0a1, .058, .058, .11, x + .42, .72, B + .55, 0, PI / 2); cyl(matte, 0xc6c3b8, .048, .048, .112, x + .42, .715, B + .55, 0, PI / 2); box(matte, 0xc6c3b8, .1, .1, .002, x + .42, .64, B + .6);
      turned(paint, 0x55595a, [[0, 0], [.08, 0], [.1, .24], [.095, .24], [.076, .01], [0, .01]], x - .33, 0, B + .2);
    });
  });
  kit('booth', () => { phone(.42, Y, .3, -.2); cyl(satin, 0x1d1f21, .07, .075, .014, -.45, Y + .008, .2); pipe(steel, 0x2a2d2f, [[-.45, Y, .2], [-.47, Y + .22, .16], [-.4, Y + .4, .22], [-.32, Y + .4, .28]], .007); turned(satin, 0x1d1f21, [[.02, .05], [.07, -.03], [.066, -.03], [.018, .045]], -.32, Y + .38, .28); cyl(lit, 0xd8b878, .055, .055, .006, -.32, Y + .356, .28); soft(matte, 0xb0ac9e, .15, .012, .21, .003, .08, Y + .007, .42, 0, .15); cyl(satin, 0x1c3f77, .004, .004, .14, .1, Y + .018, .42, PI / 2, .4, 6); });

  /* ── 벽과 천장 ── */
  const board = print(1024, 640, (c, w, h) => {
    rect(c, '#7b6243', 0, 0, w, h); speck(c, w, h, 7000, .09); const paper = (x, y, pw, ph, a, title, col, lines) => { c.save(); c.translate(x, y); c.rotate(a); rect(c, '#0006', 5, 6, pw, ph); rect(c, '#bdb9ad', 0, 0, pw, ph); rect(c, col, 0, 0, pw, 44); text(c, title, pw / 2, 23, 25, '#d9d6cc'); for (let y = 66; y < 60 + lines * 17; y += 17) for (let x = 16; x < pw - 40 - rnd(70);) { const n = 10 + rnd(34); rect(c, '#2b2a27b0', x, y, n, 5); x += n + 7; } c.fillStyle = '#8c2b22'; c.beginPath(); c.arc(pw / 2, 6, 7, 0, 7); c.fill(); c.restore(); };
    paper(40, 40, 300, 400, -.02, '공지', '#2d4259', 17); paper(380, 70, 270, 200, .03, '', '#36513d', 6); paper(690, 36, 290, 380, .01, '', '#5a3a2c', 14); paper(400, 320, 240, 250, -.04, '찾습니다', '#5c2723', 5); paper(700, 450, 250, 140, .05, '', '#4a4560', 3);
  });
  kit('notice', () => { face(board, 1.3, .8, 0, 1.55, B + .022); box(steel, 0x7d8385, 1.34, .84, .02, 0, 1.55, B + .01); });
  const scrawl = print(1024, 576, (c, w, h) => {
    rect(c, '#b7b9b5', 0, 0, w, h); for (let i = 0; i < 40; i++) { c.fillStyle = '#6a707218'; c.beginPath(); c.ellipse(rnd(w), rnd(h), 90 + rnd(120), 14 + rnd(20), -.2, 0, 7); c.fill(); }
    const pen = (s, x, y, px, col, a = 0) => { c.save(); c.translate(x, y); c.rotate(a); c.font = `500 ${px}px "Nanum Pen Script","Gulim","Malgun Gothic",cursive`; c.fillStyle = col; c.textAlign = 'left'; c.fillText(s, 0, 0); c.restore(); };
    c.strokeStyle = '#1e2b52'; c.lineWidth = 4; for (const [x, y, q, s] of [[560, 120, 150, 70], [800, 120, 150, 70], [680, 290, 150, 70]]) c.strokeRect(x, y, q, s); c.beginPath(); c.moveTo(710, 155); c.lineTo(796, 155); c.moveTo(870, 192); c.lineTo(790, 286); c.moveTo(700, 286); c.lineTo(640, 194); c.stroke(); pen('출구?', 150, 330, 96, '#8d2320', -.05); c.strokeStyle = '#8d2320'; c.beginPath(); c.moveTo(140, 318); c.lineTo(360, 290); c.stroke();
  }, { roughness: .35 });
  kit('white', () => { face(scrawl, 1.8, 1.01, 0, 1.5, B + .026); box(steel, 0x9aa0a1, 1.85, 1.06, .024, 0, 1.5, B + .012); box(steel, 0x9aa0a1, .9, .012, .07, 0, .965, B + .05); for (const [x, c] of [[-.2, 0x1e2b52], [-.05, 0x8d2320], [.1, 0x17181a]]) cyl(satin, c, .008, .008, .13, x, .98, B + .055, 0, PI / 2, 8); soft(matte, 0x33507a, .12, .03, .045, .006, .3, .986, B + .055); });
  const plate = (w, h, bg, lines) => print(w, h, c => { rect(c, bg, 0, 0, w, h); for (const [s, y, px, col] of lines) text(c, s, w / 2, y, px, col); speck(c, w, h, w * h / 160, .05); });
  const firePlate = plate(128, 320, '#8c211b', [['소', 60, 74, '#d5d0c4'], ['화', 150, 74, '#d5d0c4'], ['기', 240, 74, '#d5d0c4']]), hydrantPlate = plate(256, 96, '#8c211b', [['소화전', 50, 56, '#d5d0c4']]), doorPlate = plate(256, 96, '#a9a598', [['방화문', 50, 48, '#8c211b']]);
  const extinguisher = (x, z) => { turned(satin, 0x7e1712, [[0, .03], [.07, .03], [.075, .05], [.075, .38], [.06, .43], [.025, .455], [.025, .47], [0, .47]], x, 0, z, 1, 1, 18); cyl(satin, 0x17181a, .02, .02, .04, x, .485, z); box(satin, 0x17181a, .02, .014, .13, x, .515, z + .03, -.15); box(satin, 0x17181a, .02, .012, .11, x, .49, z + .035, .12); box(matte, 0xb5b1a4, .085, .12, .002, x, .25, z + .0745); pipe(matte, 0x101112, [[x, .48, z - .01], [x + .08, .46, z], [x + .095, .3, z + .01], [x + .085, .13, z + .02]], .009); cyl(satin, 0x17181a, .02, .01, .06, x + .085, .11, z + .02); cyl(satin, 0x2a2d2f, .1, .11, .03, x, .015, z); };
  kit('ext', () => { extinguisher(0, B + .13); face(firePlate, .12, .3, 0, 1.45, B + .006); });
  kit('hydrant', () => { soft(paint, 0x8f918c, .68, 1.24, .13, .01, 0, .88, B + .06); soft(paint, 0x9b9d98, .62, 1.16, .014, .004, 0, .88, B + .128); face(hydrantPlate, .34, .128, 0, 1.28, B + .1365); soft(steel, 0x9aa0a1, .03, .11, .02, .006, .26, .88, B + .14); cyl(satin, 0x2a2d2f, .05, .05, .02, 0, 1.62, B + .06, PI / 2); put(lit, 0x7a1009, new THREE.SphereGeometry(.036, 12, 8), 0, 1.62, B + .075); extinguisher(.5, B + .13); });
  kit('clock', () => { cyl(satin, 0x202326, .16, .16, .035, 0, 2.35, B + .02, PI / 2, 0, 32); cyl(matte, 0xb9b7ac, .148, .148, .002, 0, 2.35, B + .039, PI / 2, 0, 32); for (let i = 0; i < 12; i++) { const a = i * PI / 6; box(matte, 0x1b1c1e, .006, i % 3 ? .014 : .026, .002, Math.sin(a) * .128, 2.35 + Math.cos(a) * .128, B + .041, 0, 0, -a); } for (const [a, l, w] of [[96 * PI / 180, .075, .01], [72 * PI / 180, .112, .007]]) box(matte, 0x141517, w, l, .002, Math.sin(a) * l / 2, 2.35 + Math.cos(a) * l / 2, B + .043, 0, 0, -a); });   // 3시 12분
  kit('power', () => { soft(satin, 0xaeaca2, .075, .12, .01, .003, 0, 1.2, B + .005); box(satin, 0xbdbbb1, .045, .07, .008, 0, 1.2, B + .011, .08); soft(satin, 0xaeaca2, .12, .075, .01, .003, .4, .3, B + .005); for (const x of [.372, .428]) { cyl(satin, 0x8f8d84, .02, .02, .003, x, .3, B + .0105, PI / 2); for (const k of [-.008, .008]) cyl(matte, 0x0c0d0e, .003, .003, .003, x + k, .3, B + .0125, PI / 2, 0, 6); } });
  kit('vent', () => { for (let i = 0; i < 4; i++) { const s = .58 - i * .14; for (const k of [-1, 1]) { box(satin, 0x9c9b93, s, .006, .045, 0, 3.285 - i * .003, k * (s / 2 - .022), k * -.5); box(satin, 0x9c9b93, .045, .006, s, k * (s / 2 - .022), 3.285 - i * .003, 0, 0, 0, k * .5); } } box(matte, 0x0a0b0b, .56, .003, .56, 0, 3.297, 0); });
  kit('spr', () => { cyl(satin, 0xa3a198, .034, .034, .006, 0, 3.296, 0); cyl(steel, 0x9aa0a1, .008, .01, .035, 0, 3.275, 0, 0, 0, 8); cyl(steel, 0x9aa0a1, .018, .018, .003, 0, 3.252, 0, 0, 0, 10); });
  kit('smoke', () => { turned(satin, 0xb1afa5, [[0, -.045], [.03, -.045], [.045, -.03], [.052, -.012], [.055, 0]], 0, 3.3, 0); box(lit, 0x8a1410, .006, .006, .006, .03, 3.262, 0); });

  /* ── 문 ── */
  const brushed = print(256, 256, c => { rect(c, '#7f8587', 0, 0, 256, 256); for (let i = 0; i < 700; i++) rect(c, Math.random() < .5 ? '#ffffff0c' : '#0000000f', rnd(256), 0, 1, 256); c.strokeStyle = '#00000022'; for (let i = 0; i < 9; i++) { c.beginPath(); const x = rnd(256), y = rnd(256); c.moveTo(x, y); c.lineTo(x + r(-50, 50), y + r(-12, 12)); c.stroke(); } const q = c.createLinearGradient(0, 180, 0, 256); q.addColorStop(0, '#0000'); q.addColorStop(1, '#0005'); c.fillStyle = q; c.fillRect(0, 170, 256, 86); }, { roughness: .36, metalness: .55 });
  kit('lift', () => {
    for (const k of [-1, 1]) { box(steel, 0x565b5d, .12, 2.36, .07, k * .61, 1.18, B + .03); put(brushed, 0xffffff, new THREE.BoxGeometry(.548, 2.2, .02), k * .2765, 1.12, B + .018); } box(steel, 0x565b5d, 1.34, .14, .07, 0, 2.29, B + .03); box(matte, 0x050506, .006, 2.2, .022, 0, 1.12, B + .0185); box(steel, 0x6f7577, 1.1, .012, .12, 0, .006, B + .06);
    soft(satin, 0x121416, .26, .09, .02, .004, 0, 2.29, B + .07); for (const x of [-.03, .03]) box(lit, 0x7a1a0c, .035, .008, .002, x, 2.29, B + .081);
    soft(steel, 0x8e9496, .09, .26, .012, .004, .86, 1.12, B + .006); for (const y of [1.07, 1.16]) { cyl(steel, 0xa9afb0, .02, .02, .008, .86, y, B + .016, PI / 2); cyl(satin, 0x4a4438, .012, .012, .002, .86, y, B + .021, PI / 2); }
  });
  const running = tex(512, 192, (c, w, h) => {
    rect(c, '#0b5a35', 0, 0, w, h); c.fillStyle = c.strokeStyle = '#c4d8c6'; rect(c, '#c4d8c6', 24, 24, 150, 144); c.fillStyle = c.strokeStyle = '#0b5a35'; c.lineCap = c.lineJoin = 'round'; c.beginPath(); c.arc(112, 52, 13, 0, 7); c.fill(); c.lineWidth = 15; c.beginPath(); c.moveTo(106, 76); c.lineTo(94, 108); c.lineTo(118, 126); c.lineTo(112, 156); c.moveTo(94, 108); c.lineTo(78, 132); c.lineTo(48, 132); c.stroke(); c.lineWidth = 10; c.beginPath(); c.moveTo(106, 78); c.lineTo(134, 96); c.lineTo(150, 84); c.moveTo(104, 78); c.lineTo(76, 84); c.lineTo(66, 104); c.stroke(); text(c, '비상계단', 340, 78, 66, '#c4d8c6'); text(c, 'STAIRS', 340, 138, 36, '#c4d8c6');
  });
  const exitSign = new THREE.MeshBasicMaterial({ map: running, fog: false });
  kit('exit', () => {
    const c = 0x5d6d65; for (const k of [-1, 1]) box(paint, 0x33393a, .07, 2.2, .09, k * .56, 1.1, B + .035); box(paint, 0x33393a, 1.19, .07, .09, 0, 2.18, B + .035); soft(paint, c, 1.04, 2.12, .045, .004, 0, 1.075, B + .035);
    box(satin, 0x2b3130, .2, .66, .006, -.3, 1.52, B + .06); box(gloss, 0x0b0f10, .15, .6, .008, -.3, 1.52, B + .061); for (let i = 0; i < 5; i++) box(matte, 0x2a302f, .002, .6, .002, -.36 + i * .03, 1.52, B + .066); for (let i = 0; i < 19; i++) box(matte, 0x2a302f, .15, .002, .002, -.3, 1.235 + i * .0315, B + .066);
    soft(steel, 0x9aa0a1, .78, .05, .035, .01, .02, 1.02, B + .115); for (const x of [-.36, .4]) soft(steel, 0x7d8385, .07, .1, .07, .01, x, 1.02, B + .085); box(steel, 0x888e90, .98, .22, .004, 0, .15, B + .06); face(doorPlate, .24, .09, .28, 1.62, B + .0605);
    soft(satin, 0x4c5152, .26, .06, .05, .008, -.34, 2.07, B + .085); box(satin, 0x4c5152, .34, .016, .012, -.1, 2.12, B + .13, 0, .5); for (const y of [.3, 1.1, 1.9]) cyl(steel, 0x7d8385, .012, .012, .1, -.525, y, B + .062, 0, 0, 8);
    soft(satin, 0x2a2d2f, .72, .28, .06, .008, 0, 2.48, B + .035); face(exitSign, .69, .255, 0, 2.48, B + .0665);
  });

  /* ── 창: 등이 바깥, 앞면(z = 1.5)이 실내. 블라인드는 칸마다 다르게 내려온다 ── */
  for (const v of [0, 1, 2]) kit('window' + v, () => {
    const z = 1.42, f = 0x1b1e20; box(paint, 0x55595a, 3, .5, .16, 0, .25, z); soft(satin, 0x77776f, 3, .03, .24, .006, 0, .515, z + .01); box(paint, 0x55595a, 3, .3, .16, 0, 3.15, z);
    for (const x of [-1.47, 0, 1.47]) box(satin, f, .06, 2.5, .1, x, 1.76, z); for (const y of [.55, 1.05, 2.98]) box(satin, f, 3, .045, .09, 0, y, z); box(glass, 0xffffff, 2.94, 2.45, .008, 0, 1.76, z - .02);
    [-.735, .735].forEach((x, i) => { const d = [[.35, .5], [1.35, .4], [.45, 1.8]][v][i]; box(satin, 0x8f8d84, 1.36, .05, .06, x, 2.96, z + .09); box(leaf, 0x77756b, 1.32, d, .004, x, 2.95 - d / 2, z + .09); box(satin, 0x8f8d84, 1.32, .02, .014, x, 2.95 - d, z + .09); pipe(satin, 0x8f8d84, [[x + .64, 2.94, z + .1], [x + .645, 2.2, z + .1], [x + .64, 1.5, z + .1]], .002, 4); });
  });

  /* ── 층마다 다른, 있으면 안 될 물건들(칸 가운데가 원점) ── */
  const snow = new THREE.MeshBasicMaterial({ map: tex(128, 128, c => { for (let i = 0; i < 128 * 64; i++) { const v = rnd(190); rect(c, `rgb(${v},${v},${v + 12})`, (i % 64) * 2, Math.floor(i / 64) * 1, 2, 1); } }) });
  const wetSign = print(256, 512, (c, w, h) => { rect(c, '#b89a22', 0, 0, w, h); text(c, '미끄럼', w / 2, 90, 62, '#1c1a12'); text(c, '주의', w / 2, 165, 62, '#1c1a12'); c.strokeStyle = '#1c1a12'; c.lineWidth = 16; c.lineCap = 'round'; c.beginPath(); c.arc(150, 260, 16, 0, 7); c.moveTo(140, 300); c.lineTo(100, 360); c.lineTo(170, 390); c.moveTo(100, 360); c.lineTo(50, 420); c.moveTo(130, 312); c.lineTo(190, 330); c.stroke(); speck(c, w, h, 1500, .08); });
  kit('wet', () => { for (const k of [-1, 1]) { box(satin, 0xa88c1e, .3, .64, .018, 0, .31, k * .1, k * -.29); face(wetSign, .27, .56, 0, .32, k * .112, k * -.29, k < 0 ? PI : 0); } });
  const tv = (x, y, z, ry, k = 1) => at(x, y, z, ry, () => {
    soft(satin, 0x17181a, .62 * k, .5 * k, .3 * k, .03, 0, .25 * k, .02); soft(satin, 0x101112, .44 * k, .36 * k, .26 * k, .04, 0, .26 * k, -.2 * k); face(snow, .47 * k, .36 * k, -.04 * k, .27 * k, .172 * k + .003);
    for (const h of [.38, .3]) cyl(steel, 0x55585a, .018 * k, .018 * k, .02, .255 * k, h * k, .175 * k, PI / 2); for (const q of [-1, 1]) cyl(steel, 0x8a8d8f, .003, .003, .42 * k, q * .11 * k, .68 * k, -.05, 0, q * -.5, 5);
  });
  kit('crt', () => { soft(paint, 0x4a3626, .8, .5, .48, .01, 0, .25, 0); box(satin, 0x1b1410, .7, .16, .02, 0, .3, .242); tv(0, .5, 0, .12); pipe(matte, 0x0c0c0d, [[.2, .6, -.3], [.5, .1, -.35], [.7, .012, .1], [1.2, .012, .3]], .007); });
  kit('crts', () => { let y = 0; for (let i = 0; i < 5; i++) { tv(r(-.08, .08), y, r(-.05, .05), r(-.5, .5), 1.1 - i * .06); if (i < 2) tv(.72, y, .06, -.55 + r(-.2, .2), .95 - i * .1); y += .55 * (1.1 - i * .06); } });
  const stool = () => {   // 겹겹이 엉킨 의자 한 개
    soft(satin, 0x23282c, .46, .06, .44, .02, 0, .46, 0); soft(satin, 0x23282c, .44, .46, .05, .02, 0, .82, -.22, -.12); for (const x of [-.2, .2]) for (const z of [-.19, .19]) cyl(steel, 0x7a7e80, .012, .012, .46, x, .23, z, 0, 0, 7); for (const x of [-.2, .2]) cyl(steel, 0x7a7e80, .011, .011, .4, x, .62, -.21, 0, 0, 7);
  };
  for (const v of [0, 1]) kit('pile' + v, () => {
    for (let i = 0; i < 15; i++) { const h = i / 15, a = i * 2.4 + v, d = (1 - h) * .62, keep = base; base = new THREE.Matrix4().compose(new THREE.Vector3(Math.cos(a) * d, h * 2.05 + (i < 5 ? 0 : .1), Math.sin(a) * d), new THREE.Quaternion().setFromEuler(new THREE.Euler(i < 4 ? 0 : r(-2.6, 2.6), a, i < 4 ? 0 : r(-2, 2))), new THREE.Vector3(1, 1, 1)); stool(); base = keep; }
  });
  // 얼굴 없는 마네킹. 안 보는 사이에 이쪽으로 돌아선다
  const tieRed = 0x5b1216, bodyShape = (col, y0) => turned(matte, col, [[0, y0], [.15, y0], [.165, y0 + .1], [.14, y0 + .26], [.17, y0 + .42], [.185, y0 + .54], [.12, y0 + .62], [.05, y0 + .65], [0, y0 + .65]], 0, 0, 0, 1.12, .68, 24);
  const headAt = (y, tilt) => { cyl(satin, 0x8d8474, .045, .05, .12, 0, y - .02, 0); turned(satin, 0x8d8474, [[0, 0], [.05, .005], [.075, .06], [.092, .14], [.088, .2], [.055, .25], [0, .265]], .0 + tilt * .05, y + .03, 0, 1, 1.12, 22); put(satin, 0x8d8474, new THREE.SphereGeometry(1, 12, 10), tilt * .05, y + .145, .094, 0, 0, 0, .013, .026, .02); for (const k of [-1, 1]) put(matte, 0x0c0a09, new THREE.SphereGeometry(1, 12, 10), tilt * .05 + k * .035, y + .172, .074, 0, 0, 0, .023, .02, .02); };
  kit('dummy', () => {
    cyl(steel, 0x55585a, .22, .24, .02, 0, .01, 0, 0, 0, 24); for (const k of [-1, 1]) { turned(matte, 0x1c1f24, [[0, .06], [.05, .06], [.055, .3], [.075, .55], [.088, .92], [0, .95]], k * .085, 0, 0, 1, 1, 14); soft(satin, 0x0d0d0e, .09, .07, .25, .02, k * .085, .06, .04); }
    bodyShape(0x16181c, .9); box(matte, 0x8f8b80, .1, .3, .012, 0, 1.34, .117, -.07); box(satin, tieRed, .045, .4, .012, .0, 1.27, .126, -.05); box(satin, tieRed, .06, .05, .03, 0, 1.49, .09);
    for (const k of [-1, 1]) { turned(matte, 0x16181c, [[0, 0], [.035, 0], [.045, .3], [.052, .55], [.03, .6], [0, .6]], k * .235, .93, 0, 1, 1, 12); soft(satin, 0x8d8474, .05, .17, .08, .02, k * .235, .84, .01); }
    box(satin, 0xd8d6cc, .07, .1, .004, -.09, 1.2, .135, -.05); headAt(1.58, 1);
  });
  kit('sitter', () => {   // 회의실에 앉아 있는 직원
    for (const k of [-1, 1]) { cyl(matte, 0x1c1f24, .075, .065, .44, k * .1, .5, .2, PI / 2 - .06); cyl(matte, 0x1c1f24, .06, .05, .46, k * .1, .24, .42); soft(satin, 0x0d0d0e, .09, .07, .25, .02, k * .1, .035, .46); cyl(matte, 0x16181c, .045, .038, .34, k * .23, .98, .06, -.5, k * .1); cyl(matte, 0x16181c, .038, .032, .32, k * .2, .82, .28, 1.25, 0); soft(satin, 0x8d8474, .08, .035, .14, .015, k * .19, .78, .46); }
    bodyShape(0x16181c, .5); box(matte, 0x8f8b80, .1, .3, .012, 0, .94, .117, -.07); box(satin, tieRed, .045, .4, .012, 0, .87, .126, -.05);
  });
  kit('head', () => headAt(0, 0));
  kit('cot', () => {   // 야근용 간이침대와 자명종
    for (const x of [-.85, 0, .85]) for (const k of [-1, 1]) cyl(steel, 0x55585a, .012, .012, .5, x, .19, k * .12, k * .75, 0, 7); soft(matte, 0x3a4334, 1.92, .05, .68, .02, 0, .4, 0); soft(matte, 0xa9a595, .42, .1, .5, .045, -.7, .47, 0, 0, .1); soft(matte, 0x4d3b3b, 1.05, .07, .72, .03, .38, .455, .02, .02, .05); soft(matte, 0x4d3b3b, .3, .2, .4, .06, .5, .3, .36, .5);
    cyl(satin, 0x7b1a1a, .05, .05, .04, -.75, .05, .5, PI / 2, 0, 18); cyl(matte, 0xd8d2c4, .042, .042, .042, -.75, .05, .501, PI / 2, 0, 18); cup(-.5, .002, .52); cup(-.38, .002, .58); sheets(.2, 0, .6, 4);
  });
  const led = [0x35ff6a, 0x35ff6a, 0xffb020, 0xff3020];
  kit('server', () => {
    soft(matte, 0x101214, .66, 2.05, .78, .012, 0, 1.025, 0); for (let i = 0; i < 14; i++) { const y = .2 + i * .132; box(satin, 0x1d2023, .58, .112, .02, 0, y, .392); for (let k = 0; k < 5; k++) if (Math.random() < .75) box(lit, pick(led), .008, .008, .006, -.24 + k * .022, y + .02, .404); for (let k = 0; k < 12; k++) box(matte, 0x08090a, .018, .06, .004, -.08 + k * .028, y, .403); }
    for (let i = 0; i < 5; i++) pipe(matte, pick([0x2c4a7a, 0x7a2c2c, 0x2a2a2c, 0x7a6a2c]), [[-.2 + i * .1, 2.05, -.2], [-.3 + i * .16, 2.4, -.25], [-.1 + i * .08, 3.3, -.1]], .009);
  });
  kit('ladder', () => { for (const k of [-1, 1]) { for (const x of [-1, 1]) box(steel, 0x9a9d9f, .035, 2.15, .02, x * (k > 0 ? .24 : .22), 1.05, k * .3, k * -.27); for (let i = 0; i < 6; i++) box(steel, 0x9a9d9f, .46, .02, k > 0 ? .07 : .02, 0, .25 + i * .32, k * (.52 - i * .085)); } box(satin, 0x8d2320, .4, .05, .2, 0, 2.1, 0); });
  kit('party', () => {   // 아무도 오지 않은 송별회
    cyl(paint, 0xa9a595, .62, .62, .03, 0, .74, 0, 0, 0, 36); cyl(steel, 0x55585a, .035, .035, .72, 0, .37, 0); cyl(steel, 0x55585a, .3, .32, .02, 0, .01, 0, 0, 0, 24); turned(matte, 0xc7bda9, [[0, 0], [.17, 0], [.175, .1], [.16, .12], [0, .12]], 0, .757, 0, 1, 1, 28); for (let i = 0; i < 12; i++) turned(matte, 0x7d1c20, [[0, 0], [.014, .004], [0, .02]], Math.cos(i * .524) * .145, .876, Math.sin(i * .524) * .145, 1, 1, 8);
    for (let i = 0; i < 3; i++) { cyl(matte, 0xd8d2c4, .005, .005, .08, (i - 1) * .05, .915, 0, 0, 0, 6); turned(lit, 0xffc05a, [[0, 0], [.008, .01], [0, .034]], (i - 1) * .05, .955, 0, 1, 1, 7); }
    for (let i = 0; i < 4; i++) { const a = i * 1.57 + .5; cup(Math.cos(a) * .45, .757, Math.sin(a) * .45); put(satin, pick([0x7d1c20, 0x2c4a7a, 0x8a7420]), new THREE.ConeGeometry(.055, .15, 14, 1, true), Math.cos(a + .5) * .44, .83, Math.sin(a + .5) * .44); }
    for (let i = 0; i < 5; i++) { const a = i * 1.26, x = Math.cos(a) * .5, z = Math.sin(a) * .5, y = 2.1 + r(0, .55); put(gloss, pick([0x5b1216, 0x16181c, 0x16181c, 0x4a3a10]), new THREE.SphereGeometry(.15, 16, 12), x * 1.3, y, z * 1.3, 0, 0, 0, 1, 1.22, 1); pipe(matte, 0x8a877c, [[x * 1.3, y - .18, z * 1.3], [x * 1.1, 1.4, z], [x * .8, .76, z * .8]], .0022, 8); }
  });
  kit('door', () => {   // 벽도 없이 서 있는 문
    for (const x of [-.52, .52]) soft(paint, 0x3e3024, .1, 2.2, .16, .008, x, 1.1, 0); soft(paint, 0x3e3024, 1.14, .1, .16, .008, 0, 2.23, 0); at(-.47, 0, 0, -.55, () => { soft(paint, 0x5a4634, .93, 2.14, .045, .006, .465, 1.08, 0); for (const y of [.6, 1.55]) box(paint, 0x4c3a2b, .66, y < 1 ? .7 : .85, .055, .465, y, 0); for (const k of [-1, 1]) turned(steel, 0x9a8340, [[0, 0], [.03, .01], [.034, .035], [0, .055]], .85, 1.03, k * .03, 1, 1, 14); }); box(matte, 0x000000, .94, .004, .5, 0, .004, 0);
  });
  kit('cabinet', () => {   // 넘어진 서류함
    soft(paint, 0x6b716f, 1.32, .46, .6, .01, 0, .235, 0, 0, .12); for (let i = 0; i < 3; i++) { box(satin, 0x5d6361, .4, .42, .02, -.42 + i * .43, .235, .31 - i * .05, 0, .12); box(steel, 0x9aa0a1, .1, .02, .03, -.42 + i * .43, .3, .335 - i * .05); } soft(paint, 0x646a68, .4, .36, .42, .008, -.35, .22, .52, 0, .2); sheets(-.35, .4, .52, 6); for (let i = 0; i < 16; i++) box(matte, pick([0xbcb8ac, 0xc6c3b8, 0xa79f86]), .21, .0015, .297, r(-.9, .9), .003 + i * .0006, r(.5, 1.25), 0, r(0, 6));
  });
  kit('bags', () => { for (const [x, z, k] of [[-.3, 0, 1], [.32, .1, .9], [0, -.32, .82], [.05, .36, .7], [.02, 0, .8]]) { const y = k === .8 ? .45 : 0; const g = new THREE.IcosahedronGeometry(.34 * k, 3), a = g.attributes.position; for (let i = 0; i < a.count; i++) { const q = Math.atan2(a.getZ(i), a.getX(i)), t = a.getY(i) / (.34 * k), m = 1 + .07 * Math.sin(q * 9 + x * 9) * (t + 1) - .34 * Math.max(0, t) ** 2 + .1 * Math.sin(q * 3 + t * 4 + z * 9); a.setXYZ(i, a.getX(i) * m, Math.max(-.62, t) * .34 * k * (t > .8 ? 1.25 : .9), a.getZ(i) * m); } g.computeVertexNormals(); put(satin, 0x0c0d0f, g, x, y + .2 * k, z); } });
  kit('cases', () => { for (const [x, z, c, h, a] of [[-.3, 0, 0x4a2a22, .62, .2], [.18, .12, 0x26384a, .52, -.4], [.5, -.24, 0x3a3a2c, .7, .8]]) at(x, 0, z, a, () => { soft(satin, c, .42, h, .24, .04, 0, h / 2 + .04, 0); for (const k of [-.15, .15]) { box(satin, 0x15110e, .03, h + .005, .245, k, h / 2 + .04, 0); cyl(matte, 0x0c0c0d, .025, .025, .03, k, .025, 0, 0, PI / 2, 10); } pipe(steel, 0x8a8d8f, [[-.08, h + .04, 0], [-.08, h + .3, 0], [.08, h + .3, 0], [.08, h + .04, 0]], .007); }); });
  kit('cart', () => {   // 청소 수레
    soft(satin, 0x33506a, .95, .05, .5, .01, 0, .2, 0); soft(satin, 0x33506a, .95, .05, .5, .01, 0, .85, 0); for (const x of [-.44, .44]) for (const z of [-.21, .21]) { cyl(steel, 0x8a8d8f, .014, .014, .8, x, .55, z, 0, 0, 8); cyl(matte, 0x0c0c0d, .05, .05, .03, x, .05, z, PI / 2, 0, 12); }
    turned(satin, 0xa88c1e, [[0, 0], [.14, 0], [.18, .3], [.19, .3], [.15, .02]], -.2, .225, 0); cyl(paint, 0x8a6a45, .013, .013, 1.5, -.12, 1.05, .02, .1, -.18, 8); for (let i = 0; i < 14; i++) cyl(matte, 0x8f897a, .006, .009, .3, -.24 + Math.cos(i) * .05, .36, Math.sin(i) * .05, Math.sin(i) * .3, Math.cos(i) * .3, 5); bottle(satin, .2, .875, .1, 0x35607a); bottle(satin, .3, .875, -.05, 0x7a5a35); for (let i = 0; i < 4; i++) cyl(matte, 0xbcb8ac, .055, .055, .1, .05 + i * .0, .3 + i * .1, .1, 0, 0, 14); soft(gloss, 0x0c0d0f, .34, .55, .42, .08, .62, .55, 0);
  });
  kit('bell', () => {   // 울려서 야근령을 부르는 빨간 전화
    cyl(steel, 0x2a2d2f, .2, .22, .03, 0, .015, 0, 0, 0, 24); cyl(steel, 0x55585a, .03, .03, .95, 0, .5, 0); soft(paint, 0x2b2f31, .42, .04, .36, .01, 0, .97, 0); soft(gloss, 0x9a1414, .26, .1, .2, .03, 0, 1.04, .01, .2); soft(gloss, 0x9a1414, .3, .045, .06, .02, 0, 1.13, -.03); for (const k of [-.12, .12]) soft(gloss, 0x9a1414, .07, .06, .08, .02, k, 1.1, -.03); cyl(satin, 0xc7bda9, .06, .06, .012, 0, 1.095, .055, .2, 0, 20); box(lit, 0xff2a1a, .03, .03, .03, .17, 1.02, .12);
  });
  /* 지하 주차장: 차는 앞이 -z, 두 칸의 한가운데가 원점 */
  [0x8f9294, 0x0d0e10, 0x3a4048, 0x4a1a18].forEach((col, v) => kit('car' + v, () => {
    const hull = (m, c, pts, w, e) => { const g = new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(p => new THREE.Vector2(...p))), { depth: w - e * 2, bevelSize: e, bevelThickness: e, bevelSegments: 2 }); put(m, c, g.translate(0, 0, e - w / 2).rotateY(-PI / 2)); };
    hull(satin, col, [[-2.12, .3], [-2.12, .66], [-1.95, .78], [-1.05, .9], [1.55, .94], [2.08, .84], [2.12, .3]], 1.76, .05); hull(gloss, 0x07090b, [[-1.05, .9], [-.3, 1.36], [.95, 1.39], [1.7, .94]], 1.5, .06); hull(satin, col, [[-.28, 1.36], [-.2, 1.43], [.9, 1.45], [1, 1.38]], 1.44, .04);
    for (const x of [-.8, .8]) { for (const z of [-1.35, 1.35]) { cyl(matte, 0x0a0a0b, .32, .32, .2, x, .32, z, 0, PI / 2, 22); cyl(steel, 0x6f7476, .19, .19, .21, x, .32, z, 0, PI / 2, 12); } soft(satin, col, .16, .11, .09, .03, x * 1.16, .98, -.78); box(gloss, 0x6b0f0c, .34, .12, .04, x * .78, .74, 2.17); box(gloss, 0x9aa3a6, .34, .12, .04, x * .78, .68, -2.17); }
    box(satin, 0x0a0b0c, 1.1, .16, .03, 0, .5, -2.18); for (const z of [-2.2, 2.2]) box(matte, 0xb7b5aa, .44, .1, .01, 0, .52, z);
  }));
  const bay = print(256, 512, (c, w, h) => { rect(c, '#8a8a84', 0, 0, w, h); rect(c, '#2d5a78', 0, 90, w, 150); text(c, 'B2', w / 2, 168, 120, '#d5d2c6'); for (let i = -4; i < 12; i++) { c.fillStyle = i % 2 ? '#15150f' : '#a88c1e'; c.beginPath(); c.moveTo(i * 48, 512); c.lineTo(i * 48 + 48, 512); c.lineTo(i * 48 + 108, 400); c.lineTo(i * 48 + 60, 400); c.fill(); } speck(c, w, h, 5000, .06); });
  kit('pillar', () => { put(bay, 0xffffff, new THREE.BoxGeometry(.9, 3.3, .9), 0, 1.65, 0); });
  kit('stripe', () => { box(matte, 0x8f8d80, .1, .004, 5.6, 0, .012, 0); });
  kit('duct', () => { cyl(paint, 0x6b706e, .11, .11, 3, .6, 3.02, 0, PI / 2, 0, 12); cyl(paint, 0x7a2018, .05, .05, 3, .95, 3.1, 0, PI / 2, 0, 10); cyl(steel, 0x55585a, .125, .125, .06, .6, 3.02, 1.4, PI / 2, 0, 12); });
  kit('punch', () => {   // 출근 기록기와 카드꽂이
    soft(paint, 0x4b5650, .34, .42, .2, .02, 0, 1.38, B + .1); cyl(matte, 0xb9b7ac, .1, .1, .01, 0, 1.46, B + .203, PI / 2, 0, 24); for (const [a, l] of [[.5, .05], [2.6, .075]]) box(matte, 0x141517, .008, l, .003, Math.sin(a) * l / 2, 1.46 + Math.cos(a) * l / 2, B + .21, 0, 0, -a); box(matte, 0x050505, .16, .014, .02, 0, 1.27, B + .2); box(lit, 0xff2a1a, .02, .02, .01, .12, 1.27, B + .203); box(matte, 0xc6bfa6, .1, .1, .004, 0, 1.31, B + .19);
    box(satin, 0x3a3f42, .3, .72, .05, .42, 1.36, B + .025); for (let i = 0; i < 8; i++) for (const k of [-.07, .07]) if (Math.random() < .7) box(matte, pick([0xc6bfa6, 0xb8b094]), .1, .09, .004, .42 + k, 1.66 - i * .085, B + .055);
  });
  kit('mymug', () => mug(0, 0, 0, 0x9a2a1c));
  kit('coat', () => { soft(matte, 0x2a3140, .5, .6, .1, .04, 0, .82, .3, .06); for (const k of [-1, 1]) soft(matte, 0x2a3140, .11, .56, .1, .04, k * .29, .74, .3, 0, 0, k * .1); soft(matte, 0x1d222d, .24, .08, .13, .03, 0, 1.12, .28); });
  /* 부딪히지 않는 것들 */
  for (const v of [0, 1]) kit('papers' + v, () => { for (let i = 0; i < 22; i++) box(matte, pick([0xbcb8ac, 0xc6c3b8, 0xa79f86, 0x9d968a]), .21, .0015, .297, r(-1.3, 1.3), .003 + i * .0005, r(-1.3, 1.3), 0, r(0, 6)); });
  for (const v of [0, 1]) kit('cables' + v, () => { for (let i = 0; i < 5; i++) { const x = r(-.5, .5), z = r(-.5, .5), l = r(.5, 1.25); pipe(matte, pick([0x0c0c0d, 0x1c1c1e, 0x5b1216, 0x8a7420]), [[x, 3.3, z], [x + r(-.1, .1), 3.3 - l * .6, z + r(-.1, .1)], [x + r(-.25, .25), 3.3 - l, z + r(-.2, .2)], [x + r(-.3, .3), 3.3 - l + r(-.1, .15), z + r(-.3, .3)]], .008, 14); } box(matte, 0x030303, 1.1, .004, 1.1, 0, 3.296, 0); });
  /* ── 줍는 물건(바닥 y = 0) ── */
  const glowing = (w, h, draw, k) => { const m = print(w, h, draw); m.emissive.set(0xffffff); m.emissiveMap = m.map; m.emissiveIntensity = k; return m; };
  const pass = glowing(256, 400, (c, w, h) => { rect(c, '#c4c6c2', 0, 0, w, h); rect(c, '#1f3f66', 0, 0, w, 74); text(c, '출 입 증', w / 2, 40, 38, '#d8dad6'); rect(c, '#8e9695', 68, 96, 120, 150); c.fillStyle = '#4a4f52'; c.beginPath(); c.arc(128, 150, 30, 0, 7); c.fill(); c.beginPath(); c.ellipse(128, 246, 54, 56, 0, PI, 0); c.fill(); rect(c, '#2b2d2f', 60, 266, 136, 10); rect(c, '#6b7072', 80, 290, 96, 8); for (let x = 40; x < 216; x += 3 + rnd(5)) rect(c, '#1b1c1e', x, 330, 1 + rnd(3), 44); }, .22);
  const cell = (x, y, z, rx, rz) => { cyl(satin, 0x1c1d1f, .017, .017, .042, x, y, z, rx, rz, 14); const q = new THREE.Vector3(0, 1, 0).applyEuler(new THREE.Euler(rx, 0, rz)); cyl(satin, 0xa8652c, .0171, .0171, .02, x + q.x * .031, y + q.y * .031, z + q.z * .031, rx, rz, 14); cyl(steel, 0xc0c4c5, .006, .006, .005, x + q.x * .043, y + q.y * .043, z + q.z * .043, rx, rz, 10); };
  kit('battery', () => { cell(-.05, .247, .02, 0, 0); cell(-.01, .247, -.01, 0, 0); cell(.05, .243, .03, PI / 2, .7); });
  kit('coffee', () => { cup(-.03, .226, 0, 1.25); for (const [x, a] of [[.07, .5], [.085, .85]]) soft(satin, 0xa98a2c, .022, .008, .15, .003, x, .231 + a * .006, .01, 0, a); });
  return { office: out, lit, exitSign, snow };
}
