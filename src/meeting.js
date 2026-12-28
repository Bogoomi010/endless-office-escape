/* 회의실: 연구소장령에게 붙잡히면 끌려오는 방. 긴 탁자 끝에 플레이어가 앉고(원점에서 +z 2.9m), 얼굴 없는 직원들이 양옆에 앉아 있다.
   질문의 답이 되는 벽시계, 화이트보드, 직원 수를 set()으로 바꾼다.
   틀리면 끌려가는 복도(hall)도 여기 있다. 같은 복도에서 끝(end)만 감추면 앞뒤로 끝이 없는 0층이 된다 */
import * as THREE from 'three';

export const SEAT = [0, 1.3, 2.9];
export function makeRoom({ tex, rect, surf, office, veneer, lit }) {
  const g = new THREE.Group(), PI = Math.PI, add = (geo, m, x, y, z, into = g) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); into.add(o); return o; };
  const wall = surf('plaster', 2, 0x6f7470), floor = surf('carpet', 1, 0x33302f), dark = new THREE.MeshStandardMaterial({ color: 0x17191a, roughness: .5 }), slab = (w, h, m, x, y, z, rx, ry) => { const o = add(new THREE.PlaneGeometry(w, h), m, x, y, z); o.rotation.set(rx, ry, 0); };
  slab(6, 10, floor, 0, 0, 0, -PI / 2, 0); slab(6, 10, new THREE.MeshStandardMaterial({ color: 0x3a3b39, roughness: 1 }), 0, 3, 0, PI / 2, 0);
  slab(6, 3, wall, 0, 1.5, -5, 0, 0); slab(6, 3, wall, 0, 1.5, 5, 0, PI); slab(10, 3, wall, -3, 1.5, 0, 0, PI / 2); slab(10, 3, wall, 3, 1.5, 0, 0, -PI / 2);
  add(new THREE.BoxGeometry(1.3, .05, 5.1), veneer, 0, .735, -.65); for (const z of [-2.6, 1.3]) add(new THREE.BoxGeometry(.7, .71, .08), dark, 0, .355, z);
  const lamp = new THREE.MeshBasicMaterial({ color: 0xfff4d8 }); add(new THREE.BoxGeometry(.3, .03, 3.4), lamp, 0, 2.97, -.6);
  // 양옆에 네 자리씩
  const model = (name, into) => { for (const q of office[name]) into.add(new THREE.Mesh(q.geometry, q.material)); return into; }, seats = [];
  for (const z of [1.15, .05, -1.05, -2.15]) for (const k of [-1, 1]) {
    const o = new THREE.Group(), chair = model('chair', new THREE.Group()), head = model('head', new THREE.Group()), body = model('sitter', new THREE.Group()); chair.rotation.y = PI; head.position.y = 1.18; body.add(head);
    o.add(chair, body); o.position.set(k * 1.12, 0, z); o.rotation.y = -k * PI / 2; g.add(o); seats.push({ body, head, k, z });
  }
  // 숫자가 큰 벽시계
  const dial = add(new THREE.CylinderGeometry(.46, .46, .05, 40).rotateX(PI / 2), dark, 1.75, 2.1, -4.95), sheet = (draw, w, h) => { const map = tex(w, h, draw); return new THREE.MeshStandardMaterial({ map, emissiveMap: map, emissive: 0xffffff, emissiveIntensity: .35 }); };
  add(new THREE.CircleGeometry(.42, 40), sheet((c, w) => { rect(c, '#cfcabb', 0, 0, w, w); c.translate(w / 2, w / 2); c.fillStyle = '#141414'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '700 46px "Malgun Gothic",sans-serif'; for (let i = 1; i <= 12; i++) c.fillText(i, Math.sin(i * PI / 6) * 100, -Math.cos(i * PI / 6) * 100); }, 256, 256), 0, 0, .03, dial);
  const hand = (l, w) => { const p = new THREE.Group(); p.position.z = .04; add(new THREE.BoxGeometry(w, l, .006), dark, 0, l / 2 - .03, 0, p); dial.add(p); return p; }, hour = hand(.24, .034), minute = hand(.36, .018);
  // 화이트보드
  add(new THREE.BoxGeometry(2.7, 1.5, .04), dark, -1.6, 2.05, -4.96); let pen; const white = sheet((c, w, h) => { pen = c; rect(c, '#d2d3cd', 0, 0, w, h); }, 1024, 560); add(new THREE.PlaneGeometry(2.6, 1.4), white, -1.6, 2.05, -4.93);
  // 끌려가는 복도: 노란 벽 양옆에 직원들이 서 있고, 끝에 불 켜진 야근 책상이 있다. 카메라는 -z로 끌려간다
  const hall = new THREE.Group(), end = new THREE.Group(), yellow = surf('plaster', 2, 0xb39a3f), skirt = new THREE.MeshStandardMaterial({ color: 0x4a4022, roughness: .8 }), plane = (w, h, m, x, y, z, rx, ry) => add(new THREE.PlaneGeometry(w, h), m, x, y, z, hall).rotation.set(rx, ry, 0);
  hall.position.x = 14; hall.visible = false; hall.add(end); g.add(hall);
  plane(3, 66, surf('carpet', 1, 0x6e6136), 0, 0, 0, -PI / 2, 0); plane(3, 66, surf('plaster', 2, 0x8f8559), 0, 2.7, 0, PI / 2, 0); add(new THREE.PlaneGeometry(3, 2.7), yellow, 0, 1.35, -11, end);
  for (const k of [-1, 1]) { plane(66, 2.7, yellow, k * 1.5, 1.35, 0, 0, -k * PI / 2); add(new THREE.BoxGeometry(.03, .12, 66), skirt, k * 1.49, .06, 0, hall); }
  for (let z = 32.5; z > -33; z -= 3) add(new THREE.BoxGeometry(1.1, .02, .5), lamp, 0, 2.69, z, hall);
  const dolls = [];   // 셋 중 하나는 천장을 바닥으로 알고 거꾸로 서 있다
  for (let i = 0; i < 12; i++) { const o = model('dummy', new THREE.Group()); const up = i % 3 === 2; o.position.set((i % 2 ? 1 : -1) * (up ? .78 : 1.14), up ? 2.68 : 0, 3 - i * 1.05); if (up) o.rotation.z = PI; end.add(o); dolls.push(o); }
  const desk = model('olddesk', new THREE.Group()), top = model('monitor', new THREE.Group()), seat = model('chair', new THREE.Group()); for (const q of office.display) top.add(new THREE.Mesh(q.geometry, lit)); top.position.set(0, .04, -.42); seat.position.z = .95; seat.rotation.y = .5; desk.add(top, seat); desk.position.z = -10.1; end.add(desk);
  const door = model('door', new THREE.Group()); door.visible = false; hall.add(door);
  // 플레이어의 두 다리. 엉덩이가 원점이고 발끝이 +z라 lookAt으로 발목이 갈 곳을 가리킨다
  const wool = new THREE.MeshStandardMaterial({ color: 0x1f1b30, roughness: .95 }), sock = new THREE.MeshStandardMaterial({ color: 0x0c0c0e, roughness: 1 }), shoe = new THREE.MeshStandardMaterial({ color: 0x070708, roughness: .2 }), legs = [0, 1].map(() => {
    const o = new THREE.Group(); add(new THREE.CylinderGeometry(.054, .084, 1.3, 24).rotateX(PI / 2), wool, 0, 0, .17, o); add(new THREE.CylinderGeometry(.036, .04, .1, 14).rotateX(PI / 2), sock, 0, 0, .86, o);
    add(new THREE.SphereGeometry(1, 20, 14).scale(.05, .135, .042), shoe, 0, .07, .94, o); hall.add(o); return o;
  });
  g.userData = {
    lamp, seats, hall, end, door, dolls, legs,
    set({ staff, hours, lines }) {
      const on = seats.map((_, i) => i).sort(() => Math.random() - .5).slice(0, staff); seats.forEach((s, i) => s.body.visible = on.includes(i));
      hour.rotation.z = -hours * PI / 6; minute.rotation.z = 0;
      rect(pen, '#d2d3cd', 0, 0, 1024, 560); pen.textAlign = 'left'; pen.textBaseline = 'middle'; pen.font = '700 112px "Malgun Gothic",sans-serif'; lines.forEach((s, i) => { pen.fillStyle = i ? '#3b4048' : '#8c1a14'; pen.fillText(`${i + 1}. ${s}`, 70, 95 + i * 150, 900); }); white.map.needsUpdate = true;
    },
    // 다가올수록 직원들이 하나씩 이쪽을 돌아본다. k 0~1
    stare(k) { seats.forEach((s, i) => { const to = i / seats.length < k ? Math.atan2(-s.k * 1.12, 2.9 - s.z) + s.k * PI / 2 : 0; s.head.rotation.y += (to - s.head.rotation.y) * .5; s.head.rotation.z = to ? s.k * .28 : 0; }); },
  };
  g.visible = false; return g;
}
