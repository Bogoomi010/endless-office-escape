/* 0층: 끝없이 이어지는 노란 방. 저장된 지도가 없고, 칸 좌표를 넣으면 벽이 있는지 계산해 낸다. 그래서 어디까지 걸어도 이어지고, 돌아오면 그대로다.
   칸 (x, y)는 [x*C, (x+1)*C]를 차지한다. 벽은 칸의 북쪽(k 0)과 서쪽(k 1) 모서리에만 선다 */
import * as THREE from 'three';

const C = 3, REACH = 13, T = .1, TALL = 2.7;   // 칸 한 변, 그리는 반경(칸), 벽 두께의 절반, 천장 높이
let seed = 1;
function hash(x, y, s) { let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(s * 7919 + seed, 1440662683); h = Math.imul(h ^ (h >>> 13), 1274126177); h = Math.imul(h ^ (h >>> 15), 2246822519); return ((h ^ (h >>> 16)) >>> 0) / 2 ** 32; }
const area = (x, y) => Math.floor(hash(Math.floor(x / 6), Math.floor(y / 6), 2) * 3);   // 0 기둥만 선 넓은 홀, 1 드문드문 나뉜 방, 2 빽빽한 미로
// 벽의 길이 비율(0 없음, .5 반쪽, 1 전체). 북쪽과 서쪽 가운데 한쪽은 늘 열려 있어 갇힌 방이 생기지 않는다
export function wall(x, y, k) {
  if (k === (hash(x >> 1, y >> 1, 1) < .5 ? 0 : 1) || hash(x, y, 3 + k) > [.08, .6, .95][area(x, y)]) return 0;
  return hash(x, y, 5 + k) < .22 ? .5 : 1;
}
const post = (x, y) => area(x, y) === 0 || wall(x, y, 0) || wall(x, y, 1) || wall(x - 1, y, 0) === 1 || wall(x, y - 1, 1) === 1;
const thick = (x, y) => area(x, y) === 0 ? .26 : T;

export function makeZero({ tex, rect, speck, rnd, surf, office }) {
  const g = new THREE.Group(), it = { value: new THREE.Vector3(0, 0, 0) }; g.visible = false;   // it: 메아리의 x, z와 그 둘레에서 빛이 죽는 반경
  // 메아리 가까이에서는 벽도 등도 안개도 까맣게 꺼진다
  const dies = m => {
    const old = m.onBeforeCompile, key = m.customProgramCacheKey(); m.onBeforeCompile = s => {
      old.call(m, s); s.uniforms.it = it;
      s.vertexShader = 'varying vec2 vAt;\n' + s.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
        vec4 at4 = vec4(transformed, 1.);
        #ifdef USE_INSTANCING
          at4 = instanceMatrix * at4;
        #endif
        vAt = (modelMatrix * at4).xz;`);
      s.fragmentShader = 'varying vec2 vAt; uniform vec3 it;\n' + s.fragmentShader.replace('#include <dithering_fragment>', '#include <dithering_fragment>\n gl_FragColor.rgb *= it.z > 0. ? smoothstep(it.z * .3, it.z, distance(vAt, it.xy)) : 1.;');
    }; m.customProgramCacheKey = () => key + 'dies'; return m;
  };
  const paper = dies(surf('plaster', 2, 0xffffff, tex(1024, 512, (c, w, h) => {   // 누런 벽지: 바랜 줄무늬, 물 얼룩, 걸레받이
    rect(c, '#c2a94e', 0, 0, w, h);
    for (let x = 0; x < w; x += 32) { rect(c, '#b59b42', x, 0, 13, h); c.strokeStyle = '#a88f3b'; c.lineWidth = 1.5; for (let y = 6; y < h; y += 22) { c.beginPath(); c.moveTo(x + 17, y + 7); c.lineTo(x + 22.5, y); c.lineTo(x + 28, y + 7); c.stroke(); } }
    for (let i = 0; i < 9; i++) { const x = rnd(w), l = 60 + rnd(300), q = c.createLinearGradient(0, h, 0, h - l); q.addColorStop(0, '#5a451a66'); q.addColorStop(1, '#5a451a00'); c.filter = 'blur(7px)'; c.fillStyle = q; c.fillRect(x, h - l, 20 + rnd(110), l); c.filter = 'none'; }   // 젖은 카펫에서 빨아올린 물
    const q = c.createLinearGradient(0, 0, 0, h); q.addColorStop(0, '#3a2c0a66'); q.addColorStop(.12, '#3a2c0a00'); q.addColorStop(.8, '#3a2c0a00'); q.addColorStop(1, '#2a1f0699'); c.fillStyle = q; c.fillRect(0, 0, w, h);
    speck(c, w, h, 2600, .03); rect(c, '#8f7d45', 0, h - 18, w, 18); rect(c, '#4a3c1a', 0, h - 20, w, 2);
  })));
  const rug = dies(surf('carpet', 1.4, 0xa8925a)), roof = dies(surf('plaster', 3, 0xffffff));
  roof.map = tex(1024, 1024, (c, w) => { const q = w / 5; for (let y = 0; y < 5; y++) for (let x = 0; x < 5; x++) { const v = 206 + rnd(14); rect(c, `rgb(${v},${v - 8},${v - 52})`, x * q, y * q, q, q); } for (let i = 0; i < 11000; i++) rect(c, i % 3 ? '#0000002e' : '#0000001a', rnd(w), rnd(w), 1 + rnd(3), 1 + rnd(2)); for (let k = 0; k < 5; k++) { rect(c, '#8f8657', k * q - 4, 0, 8, w); rect(c, '#8f8657', 0, k * q - 4, w, 8); } });
  const flat = (m, y, up) => { const p = new THREE.Mesh(new THREE.PlaneGeometry(C * REACH * 2, C * REACH * 2).rotateX(up ? -Math.PI / 2 : Math.PI / 2), m); p.position.y = y; p.receiveShadow = true; g.add(p); return p; }, floor = flat(rug, 0, true), top = flat(roof, TALL, false);
  const many = (geo, m, n) => { const o = new THREE.InstancedMesh(geo, m, n); o.frustumCulled = false; o.count = 0; g.add(o); return o; }, N = (REACH * 2 + 1) ** 2, block = new THREE.BoxGeometry(1, TALL, 1).translate(0, TALL / 2, 0);
  const walls = many(block, paper, N * 2); walls.castShadow = walls.receiveShadow = true;
  const tubes = many(new THREE.BoxGeometry(1.2, .02, .6), dies(new THREE.MeshBasicMaterial({ color: 0xffffff })), N), pools = many(new THREE.PlaneGeometry(6, 6).rotateX(-Math.PI / 2), dies(new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: .13, map: tex(64, 64, c => { const q = c.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, '#fff0b8'); q.addColorStop(1, '#000'); c.fillStyle = q; c.fillRect(0, 0, 64, 64); }) })), N);
  // 나가는 문. 둘레의 형광등까지 초록으로 물들어 멀리서도 보인다
  const door = new THREE.Group(), edge = new THREE.MeshBasicMaterial({ color: 0x0c8f48, fog: false }); for (const q of office.door) door.add(new THREE.Mesh(q.geometry, q.material)); g.add(door);
  for (const [w, h, x, y] of [[.05, 2.3, -.62, 1.15], [.05, 2.3, .62, 1.15], [1.29, .05, 0, 2.32]]) { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, .2), edge); o.position.set(x, y, 0); door.add(o); }

  const lamp = (x, y) => hash(x, y, 9) < .5, M = new THREE.Matrix4(), warm = new THREE.Color(0xfff6d2), green = new THREE.Color(0x35ff90);
  const tint = (x, z) => door.visible && Math.hypot(x - door.position.x, z - door.position.z) < 9 ? green : warm;
  let cx, cy;
  function build() {
    let n = 0, l = 0; const put = (x, z, w, d) => walls.setMatrixAt(n++, M.makeScale(w, 1, d).setPosition(x, 0, z));
    for (let y = cy - REACH; y <= cy + REACH; y++) for (let x = cx - REACH; x <= cx + REACH; x++) {
      const a = wall(x, y, 0), b = wall(x, y, 1), s = thick(x, y), len = v => C * v - 2 * T;
      if (a) put(x * C + T + len(a) / 2, y * C, len(a), T * 2); if (b) put(x * C, y * C + T + len(b) / 2, T * 2, len(b)); if (post(x, y)) put(x * C, y * C, s * 2, s * 2);
      if (lamp(x, y)) { const u = (x + .5) * C, v = (y + .5) * C, col = tint(u, v); tubes.setMatrixAt(l, M.makeTranslation(u, TALL - .006, v)); tubes.setColorAt(l, col); pools.setMatrixAt(l, M.makeTranslation(u, .02, v)); pools.setColorAt(l++, col); }
    }
    walls.count = n; tubes.count = pools.count = l; for (const o of [walls, tubes, pools]) { o.instanceMatrix.needsUpdate = true; if (o.instanceColor) o.instanceColor.needsUpdate = true; }
    for (const o of [floor, top]) { o.position.x = (cx + .5) * C; o.position.z = (cy + .5) * C; }
  }
  return {
    g, door, it,
    enter() { seed = rnd(1e9); cx = undefined; door.visible = false; it.value.z = 0; g.visible = true; },
    open(x, z, yaw) { door.position.set(x, 0, z); door.rotation.y = yaw; door.visible = true; build(); },
    update(x, z) { const a = Math.floor(x / C), b = Math.floor(z / C); if (a !== cx || b !== cy) { cx = a; cy = b; build(); } },
    // 충돌 상자 [x0, z0, x1, z1](m). 점 둘레 r 안에 걸칠 수 있는 것만
    boxes(px, pz, r) {
      const out = []; for (let y = Math.floor((pz - r - T) / C); y <= Math.floor((pz + r + .3) / C); y++) for (let x = Math.floor((px - r - T) / C); x <= Math.floor((px + r + .3) / C); x++) {
        const a = wall(x, y, 0), b = wall(x, y, 1), s = thick(x, y), X = x * C, Y = y * C;
        if (a) out.push([X, Y - T, X + C * a - T, Y + T]); if (b) out.push([X - T, Y, X + T, Y + C * b - T]); if (post(x, y)) out.push([X - s, Y - s, X + s, Y + s]);
      } return out;
    },
    // 가까운 형광등부터 [거리, x, z, 색]
    lamps(px, pz) { const out = [], a = Math.floor(px / C), b = Math.floor(pz / C); for (let y = b - 3; y <= b + 3; y++) for (let x = a - 3; x <= a + 3; x++) if (lamp(x, y)) { const u = (x + .5) * C, v = (y + .5) * C; out.push([Math.hypot(u - px, v - pz), u, v, tint(u, v)]); } return out.sort((p, q) => p[0] - q[0]); },
  };
}

// 자체 검사: 아무 칸에서나 40칸 밖까지 걸어 나갈 수 있는가
export function escapes(tries = 60) {
  let bad = 0; const keep = seed;
  for (let t = 0; t < tries; t++) {
    seed = t * 7717 + 5; const S = 40, seen = new Set(['0,0']), q = [[0, 0]]; let out = false;
    while (q.length && !out) { const [x, y] = q.pop(); if (Math.max(Math.abs(x), Math.abs(y)) >= S) { out = true; break; } for (const [a, b, shut] of [[x, y - 1, wall(x, y, 0)], [x, y + 1, wall(x, y + 1, 0)], [x - 1, y, wall(x, y, 1)], [x + 1, y, wall(x + 1, y, 1)]]) if (shut < 1 && !seen.has(a + ',' + b)) { seen.add(a + ',' + b); q.push([a, b]); } }
    if (!out) bad++;
  }
  seed = keep; return !bad;
}
