/* 야근령 말고도 이 건물에 남아 있는 것들. 저마다 통하는 행동이 다르다.
   당직(sensor)  보이지 않는다. 지나가는 자리의 센서등만 켜진다. 움직이는 것만 붙잡으므로 멈추면 산다
   출근조(clock) 기록기가 '찍' 하면 줄지어 들어온다. 다시 '찍' 할 때까지 숨으면 산다
   막차(car)     운전석이 빈 차. 전조등에 걸리면 경적을 울리고 곧장 달려온다. 방향을 못 바꾸므로 옆으로 피하면 산다
   낚시꾼(bait)  천장에서 머리카락으로 가짜 키카드를 드리운다. 지도에 안 뜨고 거꾸로 돈다
   예약된 방(booked) 야근령이 못 들어온다. 대신 빈자리가 차고, 다 차면 회의가 시작된다
   물건: 야근 단말(work)은 앉아 있으면 충전되지만 끝까지 채우면 야근이다. 내 책상(mine)은 층마다 하나씩 비어 간다
   붙잡히면 마지막에는 늘 야근령이 데리러 온다(k.seize) */
import * as THREE from 'three';
import { makeGrin } from './grin.js';

const { PI } = Math, SEATS = 8;
export function makeCrew(k) {
  const { C, TALL, tex, rect, box, office, calm, sfx, puff, beep, speaker, walk } = k, rnd = n => Math.floor(Math.random() * n), any = a => a[rnd(a.length)];
  const far = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), model = (name, into = new THREE.Group()) => { for (const q of office[name]) into.add(new THREE.Mesh(q.geometry, q.material)); return into; };
  const told = new Set(), hint = s => { if (!told.has(s)) { told.add(s); k.toast(s, 4000); } }, hid = () => k.P.hidden || k.P.locker || k.P.safe;
  const mats = c => new THREE.MeshStandardMaterial({ color: c, roughness: .8 }), glow = c => new THREE.MeshBasicMaterial({ color: c });
  const halls = () => k.halls.map(([x, y]) => ({ c: [x, y], x: x * C, z: y * C })), farHall = () => halls().sort((a, b) => far(b, k.P) - far(a, k.P))[rnd(2)];
  const call = () => { for (const g of k.ghosts) { g.last = k.side(k.P); g.tracedAt = k.now; g.next = null; } };   // 소란이 나면 야근령이 그쪽으로 온다
  // 막차의 전조등과 낚시꾼의 얼굴은 층이 바뀌어도 다시 쓴다
  const beam = new THREE.SpotLight(0xffe9c0, 0, 30, .42, .6, 1.3), face = makeGrin({ tex }), hair = new THREE.Group(); beam.visible = face.visible = false; k.scene.add(beam, beam.target, face); face.add(hair); face.scale.setScalar(1.35);
  { const m = new THREE.MeshBasicMaterial({ color: 0x030303 }); for (let i = 0; i < 46; i++) { const a = PI * (i / 45) - PI / 2, o = new THREE.Mesh(new THREE.CylinderGeometry(.004, .012, 1.5, 4), m); o.position.set(Math.sin(a) * .115, -.62 + rnd(20) / 100, .05 + Math.cos(a) * .06); o.rotation.set(rnd(10) / 90, 0, Math.sin(a) * .1); hair.add(o); } }
  let s = {}, engine;

  /* ── 센서등과 당직 ── */
  function trip(x, z, r, hold) {
    for (const o of k.world.userData.alive) if (Math.hypot(o.x - x, o.z - z) < r) { if (o.till < k.now) sfx('flick', .5, speaker(o.x, 3, o.z)); o.till = Math.max(o.till, k.now + hold); }
  }
  function sensor(dt) {
    const P = k.P, w = s.watch, moving = P.spd > 1 && !P.crouch && !P.locker;
    if (moving) { trip(P.x, P.z, 5.5, 2.2); w.trace = k.side(P); w.heard = k.now; }
    if (k.now > 5) hint('센서등이네'); if (k.now < w.wake) return;
    if (!w.on) { w.on = true; Object.assign(w, farHall()); }
    trip(w.x, w.z, 4.4, 1.1); const d = far(w, P);
    if (d < 18 && !moving) hint('저쪽 불은 누가 켰지'); k.look('watch', { x: w.x, y: 2.6, z: w.z }, 18);
    if (moving && !P.safe && d < (k.now < w.stop ? 2.6 : 1.5)) return k.seize('watch');
    if (k.now < w.stop) return;   // 마지막으로 불이 켜졌던 자리에서 기다린다
    const x = w.x, z = w.z;
    if (w.trace && k.now - w.heard < 7) { if (walk(w, w.trace, 4.8, dt)) { w.stop = k.now + 3; w.trace = w.goal = null; } }
    else if (!w.goal || walk(w, w.goal, 3, dt)) w.goal = farHall().c;
    w.gone = (w.gone || 0) + Math.hypot(w.x - x, w.z - z); if (w.gone > 1.5) { w.gone = 0; const out = speaker(w.x, .3, w.z); puff(800, .1, 2.2, out); if (rnd(3) === 0) sfx('chime', .35, out, 2.2); }   // 구두 소리와 열쇠 꾸러미
  }

  /* ── 출근 기록기와 출근조 ── */
  const stamp = () => { beep(1900, 1900, .07, .5, 'square'); beep(1500, 1500, .09, .4, 'square', .12); puff(2600, .12, 1.4, undefined, 'bandpass'); };
  function clock(dt) {
    const c = s.clock, P = k.P;
    if (!c.at) {
      if (k.now < c.next || P.work || k.ghosts.some(g => g.mode === 'chase')) return;
      c.at = k.now; c.goal = k.side(P); c.beat = 0; c.trail = []; c.lead = null; stamp(); hint('방금 누가 출근 찍었다'); return;
    }
    const t = k.now - c.at; if (t < 5.5) return;
    if (!c.lead) {   // 플레이어에게서 여남은 칸 떨어진, 안 보이는 곳에서 들어온다
      const d = k.field(k.map, ...c.goal), at = [...d.keys()].filter(i => d[i] > 8 && d[i] < 15 && !k.inside(i % k.W, Math.floor(i / k.W)) && !k.inView({ x: i % k.W * C, z: Math.floor(i / k.W) * C })), i = any(at.length ? at : [...d.keys()].filter(i => d[i] > 5));
      c.lead = { x: i % k.W * C, z: Math.floor(i / k.W) * C, yaw: 0 };
    }
    if (t > 20) { stamp(); c.at = 0; c.next = k.now + 65 + rnd(40); for (const m of c.men) m.visible = false; return; }
    const seen = !hid() && far(c.lead, P) < 10 && k.sees(c.lead.x, c.lead.z, P.x, P.z);
    if ((c.beat -= dt) < 0) {   // 걷지 않고 한 박자마다 한 걸음씩 옮겨 가 있다
      c.beat = seen ? .28 : .42; if (seen) c.goal = k.side(P); if (walk(c.lead, c.goal, seen ? 5.6 : 4, c.beat)) { c.goal = any(k.halls); c.lead.next = null; }
      c.trail.unshift([c.lead.x, c.lead.z, c.lead.yaw]); c.trail.length = Math.min(c.trail.length, 24); const out = speaker(c.lead.x, .3, c.lead.z); puff(520, .1, 3, out); puff(380, .14, 2.4, out); c.odd = !c.odd;
      c.men.forEach((m, i) => { const q = c.trail[i]; m.visible = !!q; if (q) { m.position.set(q[0], 0, q[1]); m.rotation.set(0, q[2] + PI, calm ? 0 : (c.odd === !!(i % 2) ? 1 : -1) * .07); } });
    }
    if (c.men[0].visible) k.look('clock', c.men[0].position, 14); if (!hid() && c.men.some(m => m.visible && far(m.position, P) < 1.3)) k.seize('clock');
  }

  /* ── 막차 ── */
  function drive(dt) {
    const o = s.car, P = k.P, m = o.m; if (k.now < o.wake) return; if (!o.lit) { o.lit = true; o.cones.visible = beam.visible = true; sfx('open', 1.5, speaker(o.x, 1, o.z, undefined, 6)); }
    const d = far(o, P); let go = 0; k.look('car', o, 20);
    if (o.t >= 0) {   // 경적 → 0.9초 뒤 그때 겨눈 방향으로만 달린다
      if ((o.t += dt) < .9) o.yaw = Math.atan2(o.x - P.x, o.z - P.z);
      else { go = 11.5; const x = o.x - Math.sin(o.yaw) * go * dt, z = o.z - Math.cos(o.yaw) * go * dt; if (k.touches(x, z, .95, k.standing) || o.t > 3.4) { const out = speaker(o.x, 1, o.z, undefined, 6); sfx('thud', 3, out); puff(1800, .5, 2, out); o.t = -1; o.rest = k.now + 3; o.next = null; } else { o.x = x; o.z = z; } }
    } else if (k.now > o.rest) {
      go = 4.4; if (!o.goal || walk(o, o.goal, go, dt)) o.goal = any(k.halls);
      const front = (-Math.sin(m.rotation.y) * (P.x - o.x) - Math.cos(m.rotation.y) * (P.z - o.z)) / (d || 1);
      if (d < 26 && front > .9 && !hid() && k.sees(o.x, o.z, P.x, P.z)) { o.t = 0; const out = speaker(o.x, 1, o.z, undefined, 8); for (const f of [392, 494]) beep(f, f, .8, 1.4, 'sawtooth', 0, out); call(); hint('저 차, 운전석 비었는데'); }
    }
    const turn = Math.atan2(Math.sin(o.yaw - m.rotation.y), Math.cos(o.yaw - m.rotation.y)); m.rotation.y += turn * (1 - Math.exp(-(o.t >= 0 ? 9 : 3.5) * dt)); m.position.set(o.x, calm ? 0 : Math.sin(k.now * 31) * .004, o.z);
    const fx = -Math.sin(m.rotation.y), fz = -Math.cos(m.rotation.y); beam.position.set(o.x + fx * 2.2, .75, o.z + fz * 2.2); beam.target.position.set(o.x + fx * 12, .5, o.z + fz * 12); beam.intensity = o.t >= 0 ? 260 : 110; o.go = go;
    // 차는 길쭉하다. 앞뒤로 나란한 원 둘로 닿았는지 본다
    if (!P.locker && !P.safe && [1.2, -1.2].some(q => Math.hypot(o.x + fx * q - P.x, o.z + fz * q - P.z) < 1.25)) k.seize('car');
  }

  /* ── 낚시꾼 ── */
  function bite(o) {
    const P = k.P, a = P.yaw; o.taken = true; o.mesh.visible = false; s.bite = { t: 0, x: P.x - Math.sin(a) * .8, z: P.z - Math.cos(a) * .8 };
    P.batt = Math.max(0, P.batt - .35); P.stam = 0; P.light = false; sfx('scream', 2, undefined, 1.25); sfx('sting', 1.4); call(); hint('카드에 줄 달려 있었네');
  }
  function dangle(dt) {
    const b = s.bite; if (!b) return void (face.visible = false);
    b.t += dt; if (b.t > .3) k.look('bait', { x: b.x, y: k.P.eye, z: b.z }, 3); const down = Math.min(1, b.t / .13), up = Math.max(0, b.t - 1) * 5; face.visible = true;
    face.position.set(b.x, k.P.eye + 1.4 * (1 - down) + up, b.z); face.rotation.set(0, Math.atan2(b.x - k.P.x, b.z - k.P.z), PI + (calm ? 0 : Math.sin(b.t * 41) * .06)); face.userData.pose(Math.min(1, b.t * 3), .34);   // 거꾸로 매달려 있다
    if (up > 2) { s.bite = null; face.visible = false; }
  }

  /* ── 늘 예약된 회의실 ── */
  function meeting(dt) {
    const b = s.room, P = k.P, was = P.safe; P.safe = !P.zero && k.inside(Math.round(P.x / C), Math.round(P.z / C));
    if (!P.safe) {
      if (!was) return; b.seats.forEach(q => q.man.visible = false); b.sat = Math.min(SEATS - 2, ++b.visits * 2); pull();   // 나올 때마다 의자 둘이 더 당겨져 있다
      const out = speaker(b.x, 1.2, b.z, undefined, 4); for (let i = 0; i < 46; i++) setTimeout(() => puff(1300, .05, 2 * (1 - i / 50), out, 'bandpass'), 500 + i * 38 + Math.random() * 60);   // 등 뒤의 박수
      return;
    }
    if (!was) { b.t = 4; hint('예약됐는데 아무도 없네'); }
    const sat = b.seats.find(o => o.man.visible); if (sat) k.look('room', sat, 12);
    P.noise = 0; const q = b.seats[b.sat]; b.t -= dt;
    if (q && b.t < 0 && (b.t < -3 || !k.inView({ x: q.x, z: q.z }))) { if (b.t < -3) P.out = .12; q.man.visible = true; b.sat++; b.t = 3; pull(); sfx('chair', 1.2, speaker(q.x, .5, q.z)); if (b.sat === SEATS) b.t = 1.4; }
    for (const o of b.seats) if (o.man.visible) { const to = Math.atan2(P.x - o.x, P.z - o.z) - o.g.rotation.y; o.head.rotation.y = Math.max(-2.2, Math.min(2.2, Math.atan2(Math.sin(to), Math.cos(to)))); }
    if (b.sat === SEATS && b.t < 0) { b.sat = 0; b.visits = 0; P.safe = false; for (const o of b.seats) o.man.visible = false; pull(); k.convene(); }
  }
  const pull = () => s.room.seats.forEach((q, i) => { q.g.position.z = q.home + q.side * (i < s.room.sat ? .42 : 0); });

  /* ── 야근 단말 ── */
  const bar = o => { const c = o.pen; rect(c, '#0b1626', 0, 0, 256, 144); rect(c, '#1d3350', 0, 0, 256, 12); for (let i = 0; i < 9; i++) rect(c, i < o.v * 9 ? '#6d92b8' : '#1a2c44', 20, 26 + i * 8, 60 + (i * 53) % 150, 4); rect(c, '#22384f', 20, 112, 216, 16); rect(c, o.v > .75 ? '#c23a28' : '#d8b04a', 20, 112, 216 * o.v, 16); o.map.needsUpdate = true; };
  function toil(dt) {
    const P = k.P, o = P.work, a = o.r; P.x = o.x + Math.sin(a) * 1.02; P.z = o.z + Math.cos(a) * 1.02; P.vx = P.vz = P.spd = P.noise = 0; P.running = P.crouch = P.duck = P.hidden = false;
    P.yaw = a + Math.max(-1.9, Math.min(1.9, Math.atan2(Math.sin(P.yaw - a), Math.cos(P.yaw - a)))); const was = Math.floor(o.v * 9); o.v = Math.min(1, o.v + dt / 16); P.batt = Math.min(1, P.batt + dt * .08); P.stam = Math.min(1, P.stam + dt * .3);
    if ((o.key = (o.key || 0) - dt) < 0) { o.key = .09 + Math.random() * .22; puff(3200, .025, .22, undefined, 'bandpass'); } if (Math.floor(o.v * 9) !== was) { bar(o); sfx('flick', .5); }
    if (o.v >= 1) { P.work = null; k.seize(); }
  }

  /* ── 층을 새로 지을 때 ── */
  function build(made) {
    const { L, lv, world, P } = k, put = (g, x, z, r = 0) => { g.position.set(x, 0, z); g.rotation.y = r; world.add(g); return g; }, turn = [0, PI, PI / 2, -PI / 2];
    s = { works: [] }; beam.visible = face.visible = false; beam.intensity = 0; Object.assign(P, { work: null, safe: false });
    if (L.sensor) { s.watch = { wake: 34, stop: 0, heard: -99 }; for (const o of world.userData.alive) o.till = 0; }
    if (L.clock) { s.clock = { next: 40 + rnd(25), men: Array.from({ length: 6 }, () => { const m = put(model('dummy'), 0, 0); m.visible = false; return m; }) }; put(model('punch'), 12 * C, 8 * C); }
    if (L.car) {
      const at = halls()[2], m = put(model('car1'), at.x, at.z), cones = new THREE.Group(), air = new THREE.MeshBasicMaterial({ color: 0xffe2b0, transparent: true, opacity: .05, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }); m.add(cones); cones.visible = false;
      for (const q of [-.62, .62]) { box(cones, .3, .13, .04, glow(0xfff3d6), q, .68, -2.2); const o = new THREE.Mesh(new THREE.ConeGeometry(1.5, 9, 20, 1, true).translate(0, -4.5, 0).rotateX(PI / 2), air); o.position.set(q, .68, -2.2); cones.add(o); }
      s.car = { ...at, m, cones, yaw: 0, t: -1, wake: 22, rest: 0 };
    }
    if (made.booked) {
      const b = made.booked, x = (b.x0 + 1.5) * C, z = (b.y0 + 1) * C, [dx, dy, side] = b.door, seats = [];
      for (let i = 0; i < SEATS; i++) { const q = i % 2 ? 1 : -1, g = new THREE.Group(), man = new THREE.Group(), head = model('head'); head.position.y = 1.18; model('sitter', man).add(head); man.visible = false; const chair = model('chair'); chair.rotation.y = PI; g.add(chair, man); put(g, x + ((i >> 1) - 1.5) * 1.3, z + q * .95, q > 0 ? PI : 0); seats.push({ g, man, head, home: z + q * .95, side: q, x: g.position.x, z: z + q * .95 }); }
      const red = new THREE.Group(), m = glow(0xff2414); box(red, .34, .13, .09, m, 0, 2.72, 0); box(red, .05, .5, .05, mats(0x24282a), 0, 3.05, 0); put(red, dx * C, dy * C + side * .1); const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: k.spark, color: 0xff2414, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: .5 })); halo.scale.setScalar(1.6); halo.position.y = 2.72; red.add(halo);
      s.room = { x, z, seats, sat: 0, visits: 0, t: 0 };
    }
    for (const o of made.stuff) {
      if (o.name !== 'work' && o.name !== 'mine') continue; const r = turn[o.k], g = put(model('olddesk'), o.x * C, o.y * C, r), top = (name, z = -.42) => { const m = model(name); m.position.set(0, .04, z); g.add(m); return m; };
      if (o.name === 'work') {
        let pen; const map = tex(256, 144, c => pen = c); map.flipY = false; const w = { x: o.x * C, z: o.y * C, r, v: 0, pen, map }, m = new THREE.MeshBasicMaterial({ map }); bar(w); s.works.push(w);
        top('monitor'); top('gear'); for (const q of office.display) { const e = new THREE.Mesh(q.geometry, m); e.position.set(0, .04, -.42); g.add(e); } const c = model('chair'); c.position.z = 1; g.add(c);
        const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: k.spark, color: 0x6fa8ff, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: .3 })); halo.scale.setScalar(2.4); halo.position.set(0, 1.15, .1); g.add(halo);
      } else {   // 내 책상: 물건에서 이름으로, 층마다 하나씩 없어진다
        const has = n => lv < n, Y = .79, add = (w, h, d, c, x, y, z, m = mats(c)) => box(g, w, h, d, m, x, y, z), lampM = glow(0xffd9a0);
        add(.16, .02, .16, 0x1c1e20, .72, Y, -.2); add(.02, .42, .02, 0x1c1e20, .72, Y + .2, -.2); add(.2, .06, .12, 0, .66, Y + .42, -.14, lampM); const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: k.spark, color: 0xffb860, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: .35 })); halo.scale.setScalar(2); halo.position.set(.6, Y + .4, 0); g.add(halo);
        if (has(6)) { top('monitor'); top('gear'); const c = model('chair'); c.position.z = .95; c.rotation.y = .4; g.add(c); if (has(2)) { const coat = model('coat'); c.add(coat); } }
        if (has(1)) { const m = model('mymug'); m.position.set(-.6, Y, .1); g.add(m); }
        if (has(4)) { const pic = tex(128, 96, (c, w, h) => { rect(c, '#8fa3ad', 0, 0, w, h); rect(c, '#5f7358', 0, 66, w, 30); [26, 64, 102].forEach((x, i) => { if (i === 1 && !has(3)) return; c.fillStyle = ['#3a4a63', '#1f3f66', '#6b3a34'][i]; c.beginPath(); c.ellipse(x, 88, 17, 34, 0, 0, 7); c.fill(); c.fillStyle = '#c9a184'; c.beginPath(); c.arc(x, 44, 11, 0, 7); c.fill(); c.fillStyle = '#17120f'; c.beginPath(); c.arc(x, 40, 11, PI, 0); c.fill(); }); }); const f = box(g, .3, .23, .02, mats(0x2b211a), .3, Y + .12, -.3), p = new THREE.Mesh(new THREE.PlaneGeometry(.26, .19), new THREE.MeshBasicMaterial({ map: pic, color: 0x9a9a9a })); f.rotation.x = p.rotation.x = -.16; p.position.set(.3, Y + .122, -.288); g.add(p); }
        const plate = tex(256, 64, (c, w, h) => { rect(c, '#23282b', 0, 0, w, h); if (has(5)) { c.fillStyle = '#d9d6cc'; c.font = '700 38px "Malgun Gothic",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(k.me, w / 2, h / 2, w * .9); } }), n = new THREE.Mesh(new THREE.PlaneGeometry(.34, .085), new THREE.MeshBasicMaterial({ map: plate, color: 0xb0b0b0 })); n.position.set(-.15, Y + .05, .36); n.rotation.x = -.35; g.add(n); add(.34, .08, .03, 0x15181a, -.15, Y + .035, .335);
      }
    }
    // 낚시꾼의 머리카락과 천장 구멍
    for (const o of k.items) if (o.kind === 'bait') { const h = new THREE.MeshBasicMaterial({ color: 0x020202 }); box(world, .012, TALL - 1.25, .012, h, o.x * C, (TALL + 1.25) / 2, o.y * C); const c = new THREE.Mesh(new THREE.CircleGeometry(.34, 20).rotateX(PI / 2), h); c.position.set(o.x * C, TALL - .012, o.y * C); world.add(c); }
  }
  // 엔진 소리는 게임이 멈추면 함께 멎는다
  function hum(on) {
    const o = s.car, ac = k.ac, run = on && o?.lit; if (!ac || (!run && !engine)) return;
    if (!engine) { engine = { o: ac.createOscillator(), q: ac.createBiquadFilter(), g: ac.createGain(), p: speaker(0, .5, 0, undefined, 5) }; engine.o.type = 'sawtooth'; engine.q.frequency.value = 170; engine.g.gain.value = 0; engine.o.connect(engine.q).connect(engine.g).connect(engine.p); engine.o.start(); }
    if (run) { engine.p.setPosition(o.x, .5, o.z); engine.o.frequency.setTargetAtTime(34 + (o.go || 0) * 5, ac.currentTime, .15); } engine.g.gain.setTargetAtTime(run ? .9 : 0, ac.currentTime, .1);
  }
  return {
    build, bite, hum, toil, get s() { return s; },
    workNear: () => s.works?.find(o => o.v < 1 && Math.hypot(o.x - k.P.x, o.z - k.P.z) < 1.9), sit(o) { k.P.work = o; k.P.yaw = o.r; hint('이것만 끝내고'); sfx('chair', .8); },
    // 섬광을 맞으면 머리카락이 끊긴다
    burst(hit) { for (const o of k.items) if (o.kind === 'bait' && !o.taken && hit(o.x * C, o.y * C, 7)) { k.look('bait', { x: o.x * C, z: o.y * C }, 9); o.taken = true; o.mesh.visible = false; sfx('laugh2', 1.4, speaker(o.x * C, 3, o.y * C), .8); } },
    update(dt) { dangle(dt); for (const [on, f] of [[s.room, meeting], [s.watch, sensor], [s.clock, clock], [s.car, drive]]) if (on && k.state === 'play') f(dt); },
  };
}
