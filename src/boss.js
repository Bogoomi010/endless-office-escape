/* 연구소장령: 웨이브 장발에 새치가 섞인 점잖은 중년. 멀리서는 멀쩡하지만 이목구비가 초점이 안 맞은 사진처럼 흐리고,
   오래 보고 있으면 얼굴이 열리며 그 안에 끝없는 노란 복도가 드러난다. 특정인을 본뜬 얼굴은 없다 */
import * as THREE from 'three';
import { tailor, JOINTS, bell, ramp } from './hero.js';
import { makeFace } from './face.js';

const { PI } = Math, { head: _, ...rest } = JOINTS;
const BODY = { ...rest, neck: ['chest', 0, 1.5, .012], head: ['neck', 0, 1.58, .01], hair: ['head', 0, 1.62, .01] };

export function makeBoss(kit) {
  const { tex, rect, shade } = kit, { put, grid, loft, ringAt, cloth, plain, facing, lower, sew } = tailor(BODY, kit);
  const knit = cloth('#23303a', '#141c23', .96), chino = cloth('#d6d1c2', '#a9a392', .9), skin = plain('#7b5b49', .7), leather = plain(0x1d120b, .4), sole = plain(0x0b0a09, .9), button = plain(0x8f8b80, .5);
  // 반사가 있으면 손전등에 하얗게 뜨므로 머리카락은 무광이다
  const strands = (...cols) => new THREE.MeshLambertMaterial({ side: THREE.DoubleSide, map: tex(256, 64, (c, w, h) => { rect(c, cols[0], 0, 0, w, h); for (let i = 0; i < 420; i++) rect(c, cols[i % cols.length], Math.random() * w, 0, 1, h); }) });
  const dark = strands('#14110f', '#0d0b0a', '#1d1916', '#110e0c', '#25201d'), grey = strands('#4a4643', '#1b1715', '#7a7672', '#2b2826', '#928e8a', '#14110f');
  lower({ wool: chino, leather, sole, loose: .009, crease: .3 });

  /* 카라셔츠: 밖으로 빼 입은 반소매 */
  const J = [[.8, 0, .006, .212, .142, .156, 2.4], [.88, 0, .006, .207, .137, .154, 2.4], [.96, 0, .006, .192, .124, .14, 2.3], [1.07, 0, .003, .174, .11, .117, 2.3], [1.2, 0, 0, .181, .117, .12, 2.3], [1.32, 0, 0, .193, .122, .124, 2.4], [1.41, 0, .002, .191, .113, .12, 2.4], [1.465, 0, .006, .179, .094, .108, 2.3], [1.508, 0, .012, .143, .074, .088, 2.1], [1.54, 0, .016, .086, .062, .07, 2], [1.555, 0, .018, .064, .056, .06, 2]];
  const torso = (x, y) => { const up = ramp(y, 1.12, 1.34), mid = ramp(y, .96, 1.12); return { chest: up, spine: (1 - up) * mid, hips: (1 - up) * (1 - mid) }; };
  const drape = (q, y) => .005 * bell(y, .98, .12) * Math.sin(y * 70 + Math.cos(q) * 4) + .0035 * Math.sin(y * 24 + q * 3) + .004 * bell(y, .81, .07) * Math.sin(q * 9);
  loft(knit, torso, J, { n: 64, sub: 6, fold: drape });
  const front = facing(J, drape), patch = (m, nu, nv, at) => put(m, grid(nu, nv, (a, b) => { const [x, y, o] = at(a, b); return [x, y, front(x, y) - o]; }), torso);
  patch(knit, 4, 16, (a, b) => [(a - .5) * .034, 1.54 - b * .2, .0015 + .003 * Math.min(1, a * 6, (1 - a) * 6)]);
  for (const y of [1.49, 1.43, 1.37]) put(button, new THREE.SphereGeometry(.0065, 12, 8).scale(1, 1, .4).translate(0, y, front(0, y) - .005), torso);
  loft(knit, 'chest', [[1.515, 0, .015, .09, .07, .078], [1.55, 0, .016, .074, .064, .068], [1.578, 0, .016, .063, .058, .06], [1.582, 0, .016, .058, .054, .056]], { from: PI * 1.1, to: PI * 2.9, n: 36 });
  for (const k of [-1, 1]) patch(knit, 8, 8, (a, b) => { const x = .006 + a * .068, y = 1.553 - a * .006 - b * (.03 + .04 * a * (a < .82 ? 1 : (1 - a) * 5)); return [k * x, y, .008 + .004 * Math.min(1, (1 - b) * 5)]; });   // 카라 끝

  /* 팔: 반소매 아래로 핏기 없는 긴 팔과 긴 손가락 */
  for (const [k, S] of [[-1, 'L'], [1, 'R']]) {
    const at = r => [r[0], k * r[1], ...r.slice(2)], h = 'hand' + S;
    const arm = (x, y) => { const hand = 1 - ramp(y, .9, .95), lo = 1 - ramp(y, 1.13, 1.23), up = ramp(y, 1.4, 1.53) * .55; return { [h]: hand, ['fore' + S]: lo * (1 - hand), ['arm' + S]: (1 - lo) * (1 - up), chest: up }; };
    loft(knit, arm, [[1.225, .222, .006, .053, .06], [1.24, .222, .006, .055, .062], [1.3, .214, .005, .054, .064], [1.38, .2, .004, .053, .068], [1.44, .188, .004, .051, .07], [1.482, .172, .007, .046, .064], [1.507, .142, .01, .034, .045], [1.513, .128, .012, .01, .014]].map(at), { n: 30, sub: 6, fold: (q, y) => .003 * Math.sin(y * 70 + q * 2) });
    loft(skin, arm, [[.9, .247, -.011, .018, .025], [.95, .246, -.01, .021, .026], [1.06, .241, -.002, .031, .034], [1.14, .234, .004, .032, .036], [1.18, .231, .006, .029, .034], [1.25, .222, .006, .035, .038], [1.36, .208, .005, .038, .042]].map(at), { n: 18, sub: 5, fold: (q, y) => .0012 * Math.sin(q * 5 + y * 60) });
    loft(skin, h, [[.825, .25, -.014, .01, .034, .032, 2.6], [.84, .25, -.014, .014, .038, .036, 2.6], [.87, .249, -.013, .015, .037, .034, 2.5], [.905, .248, -.011, .017, .026, .026]].map(at), { n: 18 });
    for (const [z, l] of [[-.04, .12], [-.021, .14], [-.002, .133], [.015, .108]]) loft(skin, h, [[.838 - l, .226, z - .002, .002, .002], [.842 - l, .227, z - .002, .0045, .0045], [.838 - l * .68, .238, z, .0068, .0068], [.838 - l * .62, .239, z, .0076, .0078], [.838 - l * .34, .248, z, .0066, .0068], [.838 - l * .28, .249, z, .0082, .0084], [.842, .25, z, .0085, .009]].map(at), { n: 9, sub: 4 });
    put(skin, new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[.25, .885, -.034], [.242, .85, -.058], [.234, .81, -.064], [.23, .775, -.06]].map(([x, y, z]) => new THREE.Vector3(k * x, y, z))), 12, .0078, 8), h);
  }

  /* 목과 얼굴 */
  const hole = { value: 0 }, open = m => {   // hole이 커지는 만큼 얼굴 가운데부터 없앤다
    m.onBeforeCompile = q => {
      q.uniforms.hole = hole;
      q.vertexShader = q.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vRest;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvRest = position;');
      q.fragmentShader = q.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vRest; uniform float hole;').replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
        vec2 e = (vRest.xy - vec2(0., 1.712)) / vec2(.056, .082); float rim = atan(e.x, e.y); if (vRest.z < 0. && length(e) + .05 * sin(rim * 5. + 1.) + .03 * sin(rim * 13.) < hole * 1.1 - .1) discard;`);
    };
    return m;
  };
  makeFace({ tex, put, grid, ringAt, open, weight: (x, y) => { const up = ramp(y, 1.53, 1.6), lo = 1 - ramp(y, 1.47, 1.53); return { chest: lo, neck: (1 - lo) * (1 - up), head: up }; },
    rings: [[1.46, 0, .014, .058, .054, .058], [1.52, 0, .012, .05, .05, .052], [1.59, 0, .012, .049, .051, .053], [1.609, 0, .009, .05, .07, .056], [1.625, 0, .006, .056, .088, .064], [1.665, 0, .006, .069, .093, .082], [1.71, 0, .006, .075, .093, .098], [1.76, 0, .008, .077, .095, .104], [1.8, 0, .01, .071, .087, .098], [1.83, 0, .012, .05, .058, .068], [1.845, 0, .014, .012, .014, .016]] });

  /* 머리카락: 가운데 가르마에서 양옆으로 흘러 턱 아래에서 바깥으로 말린다 */
  const H = [[1.54, 0, .012, .122, .088, .122], [1.57, 0, .012, .13, .096, .128], [1.61, 0, .012, .134, .104, .132], [1.66, 0, .012, .13, .108, .133], [1.71, 0, .012, .118, .112, .13], [1.77, 0, .012, .103, .112, .123], [1.82, 0, .012, .076, .09, .1], [1.852, 0, .012, .044, .054, .06], [1.868, 0, .012, .006, .008, .008]], at = Array.from({ length: 101 }, (_, i) => ringAt(H, i / 100));
  const ring = y => { let i = at.findIndex(r => r[0] >= y); i = i < 1 ? (i ? 100 : 1) : i; const a = at[i - 1], t = Math.max(0, Math.min(1, (y - a[0]) / (at[i][0] - a[0]))); return a.map((v, k) => v + (at[i][k] - v) * t); };
  const edge = y => PI - .02 - .98 * ramp(1.825 - y, 0, .11) + .22 * ramp(1.69 - y, 0, .13);   // 앞머리가 얼굴 옆으로 갈라지는 선
  const hang = (x, y) => { const up = ramp(y, 1.54, 1.68); return { head: up, hair: 1 - up }; };
  const lay = (k, f, y, off, wob) => { const r = ring(y), low = ramp(1.78 - y, 0, .2), q = f * edge(y) + low * .07 * Math.sin(y * 44 + wob), o = off + low * .009 * Math.sin(y * 50 + wob * .6 + 1) + .02 * ramp(1.6 - y, 0, .05), s = Math.sin(q), c = Math.cos(q); return [k * s * (r[3] + o), y, r[2] + c * ((c < 0 ? r[4] : r[5]) + o)]; };
  for (const k of [-1, 1]) {
    put(dark, grid(70, 40, (a, b) => { const y = 1.868 - b * (.268 + .016 * Math.sin(a * 23)); return [...lay(k, a, y, -.004 + .004 * Math.abs(Math.sin(a * 34 + y * 7)) * ramp(1.868 - y, 0, .05), a * 5), a * 2, y]; }), hang);
    for (let i = 0; i < 380; i++) {
      const f = i < 300 ? Math.random() ** .75 : Math.random() * .4 - .06, top = 1.866 - Math.random() * (i % 3 ? .012 : .1), tip = 1.548 + Math.random() * .07, off = Math.random() * .013, w = .014 + Math.random() * .022, wob = f * 5 + Math.random() * 1.4, m = Math.random() < .1 + .38 * f ** 3 ? grey : dark, u = Math.random();
      put(m, grid(1, 17, (a, b) => { const y = top + (tip - top) * b; return [...lay(k, Math.min(1.02, f + (a - .5) * w * Math.min(1, b * 6 + .2, (1 - b) * 4 + .04)), y, off * Math.min(1, b * 5) + .002 * Math.sin(a * PI), wob), u + a * .12, b]; }), hang);
    }
  }

  const g = sew(1.17);
  /* 얼굴 속 복도: 판 한 장에 시선 방향으로 벽까지의 거리를 계산해 깊은 공간처럼 그린다 */
  const face = new THREE.Mesh(new THREE.PlaneGeometry(.134, .194).rotateY(PI), new THREE.ShaderMaterial({
    uniforms: { t: { value: 0 }, glow: { value: 1 } },
    vertexShader: 'varying vec3 p, c; void main() { p = position; c = (inverse(modelMatrix) * vec4(cameraPosition, 1.)).xyz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `varying vec3 p, c; uniform float t, glow;
      void main() {
        if (length(p.xy / vec2(.066, .096)) > 1.) discard;
        vec2 h = vec2(.085, .125); vec3 d = normalize(p - c); vec2 k = (sign(d.xy) * h - p.xy) / d.xy;
        float end = 3.2 / max(d.z, .001), n = min(min(k.x, k.y), end); vec3 q = p + d * n, col;
        float cell = fract(q.z / .3), lamp = exp(-abs(cell - .5) * 5.);
        if (n == end) { col = vec3(.2, .15, .05); if (length((q.xy + vec2(0., .055)) / vec2(.022, .06)) < 1. || length((q.xy - vec2(0., .02)) / vec2(.012, .016)) < 1.) col = vec3(.01); }   // 복도 끝에 누군가 서 있다
        else if (k.x < k.y) { col = vec3(.72, .52, .1) * (.82 + .18 * step(.5, fract(q.z * 34.))); if (q.y < -.108) col = vec3(.36, .28, .11); }
        else if (q.y > 0.) { col = vec3(.5, .41, .16); if (abs(cell - .5) < .2 && abs(q.x) < .036) col = vec3(2.6, 2.4, 1.7) * step(.06, abs(fract(floor(q.z / .3) * .37 + t * .13) - .5)); }
        else col = vec3(.36, .25, .07) * (.9 + .1 * sin(q.x * 400.) * sin(q.z * 400.));
        gl_FragColor = vec4(col * (.2 + .62 * lamp) * exp(-q.z * .4) * glow, 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` }));
  face.position.set(0, .132, -.03); g.userData.bones.head.add(face); Object.assign(g.userData, { face, hole }); g.visible = false;
  g.traverse(o => { if (o.isSkinnedMesh) o.castShadow = true; });
  return shade(g, .5);
}

/* 볼 때마다 조금씩 더 틀린 자세. stage 0 뒷짐 지고 섬(3도 같은 자세), 1 등을 돌린 채 머리만 이쪽, 2 허리를 굽혀 들여다봄.
   stretch만큼 목과 팔이 늘어나고 얼굴이 열린다 */
export function stand(boss, { stage = 0, tilt = 0, stretch = 0, sway = 0, open = 0 }) {
  const { bones: b, face, hole } = boss.userData, bow = stage === 2 ? 1 : 0;
  for (const n in b) { b[n].rotation.set(0, 0, 0); b[n].position.copy(b[n].userData.rest); }
  b.hips.position.z += bow * .06; b.spine.rotation.x = -.04 - bow * .34; b.chest.rotation.x = -.05 - bow * .42;
  b.neck.rotation.set(bow * -.25, stage === 1 ? PI * .45 : 0, tilt * .3); b.head.position.y += stretch * .42;
  b.head.rotation.set(bow * .8, stage === 1 ? PI * .55 : 0, tilt); b.hair.rotation.set(bow * .1 + sway * .02, 0, -tilt * .7 + sway * .03);
  for (const [S, k] of [['L', -1], ['R', 1]]) {
    if (bow) { b['arm' + S].rotation.set(.75, 0, k * .1); b['fore' + S].rotation.x = .12; b['hand' + S].rotation.x = -.1; b['fore' + S].position.y -= stretch * .16; b['hand' + S].position.y -= stretch * .22; }
    else { b['arm' + S].rotation.set(-.62, 0, k * .2); b['fore' + S].rotation.set(.1, 0, -k * 1.05); b['hand' + S].rotation.set(0, 0, -k * .25); }
  }
  hole.value = Math.min(1, stretch * 1.7) + open * 4; face.visible = hole.value > 0; face.position.z = -.03 - open * .17; face.scale.setScalar(1 + open * 3);
}
