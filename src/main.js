import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { makeProps } from './props.js';
import { makeHero, pose } from './hero.js';
import { makeBoss, stand } from './boss.js';
import { makeGrin } from './grin.js';
import { makeRoom, SEAT } from './meeting.js';
import { makeZero, escapes as endless } from './zero.js';
import { lay } from './plans.js';
import { makeCrew } from './crew.js';
import { CASES, makeFiles, filed } from './file.js';
import { RULES, MINDS, ASKED, sound } from './ask.js';
import { T, lang, dress, complete } from './i18n.js';
dress();

// 빌드 없이 GitHub Pages에서도, Vite에서도 풀리는 표준 경로 표기
const ghostUrl = new URL('./models/ghost.glb', import.meta.url).href, officeUrl = new URL('./models/office.glb', import.meta.url).href;

// 휴대폰은 메모리가 모자라면 탭째 꺼진다. 큰 그림과 소리를 절반 해상도로 쓴다
const lite = matchMedia('(pointer:coarse)').matches;
/* 실사 표면 사진(Poly Haven, CC0). _d 색, _n 요철, _r 거칠기 */
const files = ['carpet', 'plaster', 'concrete', 'wood', 'tile', 'grass', 'table'].flatMap(n => ['d', 'n', 'r'].map(k => `${n}_${k}`)), photo = {}, office = {}; let ghostModel;
// 진행 막대를 옮기고, 화면에 그려질 틈을 준다(숨은 탭에서도 멈추지 않게 rAF 대신 타이머)
let failed; const loading = p => { if (failed) return; document.getElementById('load').value = p; document.getElementById('go').textContent = Math.round(p * 100) + '%'; return new Promise(r => setTimeout(r, 20)); };
try {
  let done = 0; const tick = v => { loading(.05 + .5 * ++done / (files.length + 2)); return v; };
  const glb = u => new GLTFLoader().loadAsync(u).then(r => r.scene);
  await Promise.all([glb(ghostUrl).then(m => ghostModel = m), glb(officeUrl).then(m => { for (const o of m.children) office[o.name] = o.isMesh ? [o] : o.children; }), ...files.map(async name => {
    const t = await new THREE.TextureLoader().loadAsync(new URL(`./textures/${name}.webp`, import.meta.url).href);
    if (lite) { const c = document.createElement('canvas'); c.width = c.height = 512; c.getContext('2d').drawImage(t.image, 0, 0, 512, 512); t.image = c; }
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; t.userData.keep = true; if (name.endsWith('_d')) t.colorSpace = THREE.SRGBColorSpace;
    photo[name] = t;
  })].map(p => p.then(tick)));
} catch (e) { failed = true; const go = document.getElementById('go'); document.getElementById('load').hidden = true; document.getElementById('msg').textContent = T('불러오지 못했습니다.'); go.disabled = false; go.textContent = T('다시 불러오기'); go.onclick = () => location.reload(); throw e; }

const $ = id => document.getElementById(id);
const W = 36, H = 36, C = 3, TALL = 3.3;           // 격자 크기, 칸 한 변(m), 천장 높이
const OPEN = 0, WALL = 1, DESK = 2, CORE = 3, TREE = 4, SHELF = 5, COPIER = 6, FRIDGE = 7, SOFA = 8, GLASS = 9, WINDOW = 10, FROST = 11, CUBE = 12, PLANT = 13, BENCH = 14, STALL = 15, SINK = 16, BOOTH = 17, LOCKER = 18, MEET = 22, WATER = 23, VENDING = 24, BOXES = 25, THING = 26, HULK = 27, CAR = 28, PILLAR = 30;   // 투명 유리는 막혀 있지만 서로 보이고, 반투명 유리(FROST)는 시야도 막는다
const HUG = new Set([SHELF, FRIDGE, COPIER, SOFA, WATER, VENDING, BOXES, STALL, SINK]);   // 벽에 등을 대는 가구
const SPAWN = [14, 8];                                // 승강기 앞
const EXITS = [[22, 26, 1]];                      // 비상계단: [칸 x, 칸 y, 문이 있는 쪽(1 남쪽, -1 북쪽)]
const HALLS = [SPAWN, [25, 14], [8, 14], [25, 22], [22, 26]];   // 야근령이 순찰하는 복도 지점
/* 11층 도면. 글자 하나가 한 칸이다. 글자를 바꾸면 배치가 바뀐다.
   . 바닥  # 벽·기둥  C 승강기 코어  W 창문  G 투명 유리  F 반투명 유리  c 사무 책상  d 회의 탁자  s 책장
   f 냉장고  p 화분  y 간식 탁자  t 화장실 칸  k 세면대·개수대  b 전화부스 책상
   m 복합기  a 소파  q 정수기  v 자판기  x 이사 상자 */
const CODE = { '.':0, '#':1, d:22, C:3, s:5, f:7, G:9, W:10, F:11, c:12, p:13, y:14, t:15, k:16, b:17, m:6, a:8, q:23, v:24, x:25 };
const FLOOR11 = [
  '#########WWWWWWWWWWWWWWWWWWWWWWWWWW#',
  '#t..#t..################F..F..F...W#',
  '#t.k#t.k################F..F..F...W#',
  '#t.k#t.k################Fd.Fd.F.d.W#',
  '#t..#t..####CCCCC#######Fd.Fd.F.d.W#',
  '#...#...####CCCCC#######F..F..F...W#',
  '#...#...####CCCCC#######F..F..F...W#',
  '##.###.#####CCCCC#######FF.FF.FF.FW#',
  'W.................................W#',
  'W................................pW#',
  'W#.##.###.##..GFFFFFFFFF..GGG..GGGW#',
  'W..#..k#q..#..pF.b.F.b.F.........pW#',
  'W.k#..k#f.k#...F...F...F.cc..ccc..W#',
  'W###########...FF.FFF.FF..........W#',
  'W..............F..................W#',
  'W..cccc..cccc..F..cccc..ccc..ccc..W#',
  'W..............F..................W#',
  'W..............F.......#..........W#',
  'W..cccc..cccc..F..cccc.mccc..ccc..W#',
  'W..............F..................W#',
  'W.......#......F..................W#',
  'W..cccc.mcccc..F..cccc..ccc..ccc..W#',
  'W..............F..................W#',
  'W..............F.................pW#',
  'W..cccc..cccc..F..cccc............W#',
  'W..............F...........F.FFFFFW#',
  'W..............F...........F.sss.pW#',
  'W###..###.ccc..F..cccc.....F......W#',
  'Wffv..ss#......F...........F......W#',
  'W.......#......F...........F......W#',
  'W.......#.ccc..F..cccc.#...F..dd..W#',
  'W...y..........F.......x...F......W#',
  'W..............F...........F......W#',
  'W......p......pFp..........Fp....pW#',
  'WWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWW#',
  '####################################',
];
// 있으면 안 될 물건들. [키가 커서 시야를 막는가, 충돌 상자]
const KINDS = { wet: [0, -.17, -.42, .17, .42], cart: [0, -.5, -.28, .82, .28], crt: [0, -.42, -.28, .42, .28], crts: [1, -.4, -.3, 1.06, .35], pile: [1, -.85, -.85, .85, .85], dummy: [0, -.28, -.28, .28, .28], cot: [0, -.98, -.36, .98, .36], server: [1, -.35, -.42, .35, .42],
  ladder: [0, -.27, -.6, .27, .6], party: [0, -.65, -.65, .65, .65], door: [1, -.6, -.1, .6, .4], cabinet: [0, -.68, -.4, .68, .7], bags: [0, -.62, -.6, .62, .6], cases: [0, -.55, -.45, .75, .35], bell: [0, -.24, -.24, .24, .24], work: [0, -1, -.48, 1, .48], mine: [0, -1, -.48, 1, .48] };
// 11층 바닥: 1 나무 마루(복도, 탕비실, 간식 코너, CEO실), 2 화장실·양치실 타일, 0 카펫
const floor11 = (x, y) => (y <= 6 && x <= 7) || (x <= 6 && y >= 10 && y <= 12) ? 2 : (y >= 7 && y <= 9) || (x >= 8 && x <= 10 && y >= 10 && y <= 12) || (x <= 7 && y >= 28) || (x >= 28 && y >= 26) ? 1 : 0;
// 11층 안내판: 글자, x, z(칸 단위), 너비(m)
const SIGNS11 = [['남자 화장실', 2, 7.52, 1.8], ['여자 화장실', 6, 7.52, 1.8], ['비상 엘리베이터', 22, 7.52, 2.2], ['회의실 1', 26, 7, 1.6], ['회의실 2', 29, 7, 1.6], ['회의실 3', 32, 7, 1.6],
  ['연구실', 12.5, 10, 2], ['비즈그룹', 24.5, 10, 2], ['전화부스 1', 17, 13, 1.8], ['전화부스 2', 21, 13, 1.8], ['비즈그룹', 29.5, 10, 2], ['간식 코너', 4.5, 26.48, 2], ['CEO실', 28, 25, 1.6],
  ['탕비실', 9, 9.48, 1.4], ['남자 양치실', 2, 9.48, 1.8], ['여자 양치실', 5, 9.48, 1.8]];
// 이 건물은 회사를 잘못 기억한다. 등을 돌린 사이 안내판이 이렇게 바뀐다
const WRONG = { '남자 화장실': '남자 화장심', '여자 화장실': '여자 화장싶', '비상 엘리베이터': '비상 엘리베이티', '회의실': '회의싫 0', '연구실': '연구싫', '비즈그룹': '비즈그릅', '전화부스': '받지 마세요', '간식 코너': '간식 없음', 'CEO실': 'CEO였던 것', '탕비실': '탕비실이었음', '남자 양치실': '남자 양치싫', '여자 양치실': '여자 양치싫' };
const SIDES = [[0, -1], [0, 1], [-1, 0], [1, 0]];      // 캐비닛이 등을 댄 벽 쪽. 칸 값은 LOCKER + 순번
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
/* gate 이 층으로 내려가는 계단은 0층을 거친다, form 평면(plans.js), bait 가짜 키카드 수
   sensor 센서등과 당직, clock 출근조, car 막차(crew.js) */
const LEVELS = [
  { name:'11층', plan:FLOOR11, exits:[[9, 8, -1], [19, 8, -1]], halls:[SPAWN, [23, 23], [7, 23], [24, 11], [31, 9]], cards:3, ghosts:2, boss:true, speed:4.6, stuff:['wet', 'cart', 'cases', 'cot', 'crt', 'dummy', 'pile'], wall:'#c4c8c6', floor:'#3b3f45', ceil:'#b9bcb8', fog:0x0b0e11, light:.3 },
  { name:'10층', gate:true, stuff:['server', 'cabinet', 'pile', 'cart', 'ladder', 'bags', 'dummy'], cards:4, ghosts:2, clock:true, speed:5, wall:'#9fb0a4', stripe:'#8a9d92', floor:'#59675f', fog:0x0b1210, light:.2 },
  { name:'9층', form:'cubes', sensor:true, exits:[[31, 34, 1], [4, 34, 1]], halls:[SPAWN, [33, 21], [5, 22], [21, 34], [13, 30], [33, 9]], stuff:['bags', 'cart', 'dummy', 'cabinet', 'server'], cards:3, ghosts:2, speed:4.8, wall:'#a9b0ae', floor:'#3d4a52', fog:0x07090b, light:.12 },
  { name:'7층', stuff:['crts', 'crt', 'crts', 'server', 'dummy', 'cabinet', 'cot'], dark:true, cards:3, bait:2, ghosts:2, boss:true, speed:4.8, wall:'#7d858c', stripe:'#6d757c', floor:'#3c4046', fog:0x040506, light:.1 },
  { name:'5층', form:'rooms', clock:true, exits:[[33, 34, 1], [1, 34, 1]], halls:[SPAWN, [33, 16], [1, 22], [17, 23], [33, 29], [9, 30]], stuff:['cases', 'dummy', 'party', 'crt', 'cabinet'], cards:4, ghosts:2, boss:true, speed:4.8, wall:'#8d8796', stripe:'#7c7686', floor:'#4a3f4c', fog:0x0b090d, light:.2 },
  { name:'4층?', stuff:['door', 'party', 'dummy', 'dummy', 'pile', 'cases', 'crts'], lit:true, clock:true, cards:4, bait:2, ghosts:2, speed:4.6, wall:'#cdb95c', stripe:'#bda84a', floor:'#97844a', ceil:'#d8cf9a', fog:0x2a230c, light:.42 },
  { name:'1층 로비', gate:true, stuff:['cases', 'wet', 'party', 'dummy', 'bags', 'door', 'ladder', 'cart'], twin:true, halls:[SPAWN, [26, 24], [6, 24], [26, 10], [22, 26]], cards:5, bait:2, ghosts:3, boss:true, speed:4.7, wall:'#b77b68', stripe:'#a16554', floor:'#553a35', fog:0x120706, light:.18 },
  { name:'지하 2층', form:'park', bare:true, car:true, exits:[[17, 34, 1]], halls:[SPAWN, [30, 16], [4, 16], [17, 23], [30, 30], [4, 30]], stuff:['cart', 'wet', 'bags', 'dummy', 'cases', 'ladder'], cards:4, bait:1, ghosts:2, speed:4.9, wall:'#7f8480', floor:'#5c605e', fog:0x050607, light:.13 },
];

/* ───────── 평면 생성 ───────── */
const idx = (x, y) => y * W + x;
const rnd = n => Math.floor(Math.random() * n);
// 가운데 마당을 북관, 서관, 동관, 구름다리, 사선으로 놓인 남관이 고리처럼 감싼다. 0 바깥, 1 건물, 2 마당
// 저층부(twin)는 북관과 남관을 넓은 유리 복도가 잇고, 그 양옆은 정원이다
let twin = false;
const bridge = (x, y) => twin && ((x >= 13 && x <= 18 && y >= 9 && y <= 26) || (y >= 25 && y <= 26 && x >= 13 && x <= 25));
const southTop = x => x < 14 ? 15 : 20 + (x - 14) * 7 / 16;
function zone(x, y) {
  if (twin) return x < 1 || y < 1 || x > 32 || y > 33 ? 0 : y <= 11 || y >= 23 || (x >= 13 && x <= 18) ? 1 : x >= 3 && x <= 30 ? 2 : 0;
  if (x < 1 || y < 1 || x > 32) return 0;
  if (y <= 9) return 1;
  if (x <= 9 && y <= 22) return 1;
  if (x >= 24 && (y <= 18 || (x <= 27 && y <= 26))) return 1;
  if (y >= southTop(x)) return y <= Math.min(22 + (x - 1) * 12 / 22, 34 - (x - 23) * 7 / 6.5) ? 1 : 0;
  return x >= 10 && x <= 23 ? 2 : 0;
}
const near = (x, y, n, z) => { for (let b = -n; b <= n; b++) for (let a = -n; a <= n; a++) if (zone(x + a, y + b) === z) return true; return false; };
const inCore = (x, y, m) => (x >= 12 - m && x <= 16 + m && y >= 4 - m && y <= 7 + m) || (x >= 21 - m && x <= 24 + m && y >= 27 - m && y <= 29 + m);
const isCore = (x, y) => inCore(x, y, 0);
const isHall = (x, y) => zone(x, y) === 1 && !isCore(x, y) && (inCore(x, y, 1) || bridge(x, y) || near(x, y, 2, 2));
const gate = (x, y) => twin ? (y === 17 && x > 10 && x < 21) || x === 7 || x === 26 : x === 14 || x === 15 || y === 12 || y === 13 || ((x === 18 || x === 19) && y > 14);   // 마당 출입구
const TREES = [[16, 13], [20, 13], [19, 17], [21, 19]], TREES2 = [[5, 14], [9, 19], [10, 14], [22, 20], [24, 14], [28, 18]];

// (sx,sy)에서 각 칸까지의 걸음 수. 갈 수 없으면 -1. 연결 검사와 추격 길찾기에 함께 쓴다.
function field(g, sx, sy) {
  const d = new Int16Array(W * H).fill(-1), q = [idx(sx, sy)];
  d[q[0]] = 0;
  for (let i = 0; i < q.length; i++) for (const s of [1, -1, W, -W]) {
    const n = q[i] + s;
    if (g[n] === OPEN && d[n] < 0) { d[n] = d[q[i]] + 1; q.push(n); }
  }
  return d;
}

function generate({ cards, plan, form, bait = 0, exits: doors = EXITS, halls = HALLS, twin: two = false, stuff: kinds2 = [] }) {
  twin = two; let extra = {};
  for (;;) {
    const g = new Uint8Array(W * H), turn = new Uint8Array(W * H), want = [];   // turn: 가구가 등을 댄 쪽(SIDES 순번)
    if (plan) plan.forEach((row, y) => [...row].forEach((ch, x) => g[idx(x, y)] = CODE[ch])); else if (form) extra = lay(form, g, { W, H, OPEN, WALL, CORE, CUBE, MEET, FROST, GLASS, PLANT, BOXES, SHELF, CAR, PILLAR, rnd }); else {
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++)
      g[idx(x, y)] = isCore(x, y) ? CORE : x % 5 === 0 || y % 5 === 0 ? WALL : OPEN;
    // 방 벽마다 두 칸짜리 문. 일부 벽은 통째로 없앤다.
    const cut = (x, y, dx, dy) => {
      const all = Math.random() < .22, a = all ? 1 : 1 + rnd(3), b = all ? 4 : a + 1;
      if (all || Math.random() < .85) for (let k = a; k <= b; k++) g[idx(x + dx * k, y + dy * k)] = OPEN;
    };
    for (let y = 5; y < H - 1; y += 5) for (let x = 0; x < W - 1; x += 5) cut(x, y, 1, 0);
    for (let x = 5; x < W - 1; x += 5) for (let y = 0; y < H - 1; y += 5) cut(x, y, 0, 1);
    for (let ry = 0; ry < 7; ry++) for (let rx = 0; rx < 7; rx++) {
      const kind = rnd(9), x = rx * 5 + 2, y = ry * 5 + 2, set = (a, b, v) => g[idx(x + a, y + b)] = v;
      if (kind < 3) { set(0, 0, DESK); set(1, 0, DESK); }        // 사무실
      else if (kind === 3) set(rnd(2), rnd(2), WALL);
      else for (const v of [[SHELF, SHELF, SHELF, PLANT], [COPIER, BOXES, SHELF], [FRIDGE, WATER, VENDING], [SOFA, PLANT, WATER], [BOXES, BOXES]][kind - 4]) want.push([rx, ry, v]);   // 자료실, 복사실, 탕비 공간, 휴게실, 창고
    }
    for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
      if (isCore(x, y)) g[idx(x, y)] = CORE;
      if (isHall(x, y)) g[idx(x, y)] = OPEN;
      const z = zone(x, y);
      if (!z) g[idx(x, y)] = WALL;
      if (z === 2) g[idx(x, y)] = (near(x, y, 1, 1) || near(x, y, 1, 0)) && !gate(x, y) ? GLASS : OPEN;
      if (z === 1 && g[idx(x, y)] === WALL && near(x, y, 3, 2) && Math.random() < .35) g[idx(x, y)] = GLASS;
    }
    for (const [x, y] of twin ? TREES2 : TREES) g[idx(x, y)] = TREE;
    }
    let d = field(g, ...SPAWN); const spots = [], open = () => field(g, ...SPAWN).reduce((n, v) => n + (v >= 0), 0);
    g.forEach((v, i) => { if (v === OPEN && d[i] < 0) g[i] = WALL; });
    let floor = open();
    for (const [rx, ry, v] of want) for (let t = 0; t < 16; t++) {
      const x = rx * 5 + 1 + rnd(4), y = ry * 5 + 1 + rnd(4), i = idx(x, y), k = rnd(4), [dx, dy] = SIDES[k], front = idx(x - dx, y - dy);
      if (g[i] !== OPEN || zone(x, y) !== 1 || isHall(x, y) || g[idx(x + dx, y + dy)] !== WALL || g[front] !== OPEN) continue;
      if ([...doors, ...halls].some(([a, b]) => Math.abs(a - x) + Math.abs(b - y) < 2) || SIDES.some(([a, b]) => HUG.has(g[idx(x + a, y + b)]) && turn[idx(x + a, y + b)] !== k)) continue;
      g[i] = v; if (open() === floor - 1) { floor--; turn[i] = k; break; } g[i] = OPEN;   // 길을 끊으면 놓지 않는다
    }
    if (plan || form) g.forEach((v, i) => { if (HUG.has(v)) for (const solid of [[GLASS, FROST], [WALL, CORE, WINDOW]]) SIDES.forEach(([a, b], k) => { if (solid.includes(g[i + a + b * W]) && g[i - a - b * W] === OPEN) turn[i] = k; }); });
    d = field(g, ...SPAWN);
    g.forEach((v, i) => {
      if (v !== OPEN) return;
      if (d[i] > 7 && !within(extra.booked, i % W, Math.floor(i / W)) && (plan || form || (zone(i % W, Math.floor(i / W)) === 1 && !isHall(i % W, Math.floor(i / W))))) spots.push(i);
    });
    // 줍는 물건은 서로 떨어뜨려 놓는다
    const items = [], kinds = [...Array(cards).fill('card'), 'coffee', 'coffee', 'battery', 'battery', ...Array(bait).fill('bait')];
    for (let t = 0; t < 900 && items.length < kinds.length; t++) {
      const i = spots[rnd(spots.length)], x = i % W, y = Math.floor(i / W);
      if (items.every(o => Math.abs(o.x - x) + Math.abs(o.y - y) > 6)) items.push({ x, y, kind: kinds[items.length] });
    }
    if (items.length < kinds.length) continue;
    // 숨는 캐비닛: 벽에 붙이고, 길을 끊지 않는 칸에만 놓는다
    const lockers = [];
    for (let t = 0, n = open(); t < 500 && lockers.length < 8; t++) {
      const i = spots[rnd(spots.length)], x = i % W, y = Math.floor(i / W), k = rnd(4), [dx, dy] = SIDES[k], back = g[idx(x + dx, y + dy)];
      if (g[i] !== OPEN || (back !== WALL && back !== WINDOW) || g[idx(x - dx, y - dy)] !== OPEN || (plan && y === 8)) continue;
      if (SIDES.some(([a, b]) => HUG.has(g[idx(x + a, y + b)])) || items.some(o => o.x === x && o.y === y) || [...doors, ...halls].some(([a, b]) => Math.abs(a - x) + Math.abs(b - y) < 2) || lockers.some(o => Math.abs(o.x - x) + Math.abs(o.y - y) < 7)) continue;
      g[i] = LOCKER + k;
      if (open() === n - 1) { n--; lockers.push({ x, y, dx, dy, px: x * C + dx * 1.05, pz: y * C + dy * 1.05 }); } else g[i] = OPEN;
    }
    // 유인용 전화 세 대와 층마다 다른 물건. 길을 끊지 않는 칸에만 놓는다
    const stuff = [], free = [...d.keys()].filter(i => g[i] === OPEN && d[i] > 3 && !within(extra.booked, i % W, Math.floor(i / W))).sort(() => Math.random() - .5), far = (a, b, x, y) => Math.abs(a - x) + Math.abs(b - y); let n = open();
    for (const i of free) {
      const x = i % W, y = Math.floor(i / W), name = ['bell', 'bell', 'bell', 'mine', 'work', 'work'][stuff.length] || kinds2[stuff.length % kinds2.length]; if (!name || stuff.length > 44) break;
      if (stuff.some(o => far(o.x, o.y, x, y) < (name === 'bell' ? 11 : 3)) || items.some(o => far(o.x, o.y, x, y) < 1) || lockers.some(o => far(o.x, o.y, x, y) < 2) || [...doors, ...halls].some(([a, b]) => far(a, b, x, y) < 2) || SIDES.some(([a, b]) => HUG.has(g[i + a + b * W])) || (plan && floor11(x, y) === 2)) continue;
      const desk = name === 'mine' || name === 'work', k = desk ? SIDES.findIndex(([a, b]) => g[i - a - b * W] === OPEN) : rnd(4); if (desk && (k < 0 || (name === 'mine' && d[i] > 16) || stuff.some(o => o.name === name && far(o.x, o.y, x, y) < 12))) continue;   // 책상은 앞이 트인 곳에 둔다
      g[i] = KINDS[name][0] ? HULK : THING; if (open() === n - 1) { n--; turn[i] = k; stuff.push({ x, y, name, k }); } else g[i] = OPEN;
    }
    if (lockers.length > 4 && stuff.length > 12) return { g, turn, items, lockers, stuff, ...extra };
  }
}

const within = (r, x, y) => !!r && x >= r.x0 && x <= r.x1 && y >= r.y0 && y <= r.y1;

/* 유리 칸막이: 칸 한가운데를 지나는 얇은 판 [x0, z0, x1, z1](칸 중심 기준 m). 그림, 충돌, 시야, 지도가 모두 이 모양을 쓴다 */
const LINK = new Set([WALL, CORE, WINDOW, GLASS, FROST]), PANE = .06;
let panes = [];
function glaze(g) {
  const out = [], solid = i => LINK.has(g[i]);
  g.forEach((v, i) => {
    if (v !== GLASS && v !== FROST) return;
    const arm = (k, o) => solid(i + k) && !(solid(i + o) && solid(i - o) && solid(i + k + o) && solid(i + k - o));   // 나란히 달리는 벽끼리는 잇지 않는다
    let e = arm(1, W), w = arm(-1, W); const n = arm(-W, 1), s = arm(W, 1);
    if (!e && !w && !n && !s) e = w = true;
    // 줄 끝은 칸 끝까지 채워 문 너비를 지킨다. 모서리에서는 바로 옆이 한 칸짜리 문일 때만 채운다
    const end = (a, b, k, corner) => a || (b && (!corner || (g[i + k] === OPEN && solid(i + 2 * k)))) ? 1.5 : PANE, r = out[i] = [];
    if (e || w) r.push([-end(w, e, -1, n || s), -PANE, end(e, w, 1, n || s), PANE]);
    if (n || s) r.push([-PANE, -end(n, s, -W, e || w), PANE, end(s, n, W, e || w)]);
    const deep = { [BOOTH]: .86, [SHELF]: .42 }[g[i + W]]; if (deep) r.push([-1.5, PANE, 1.5, deep]);   // 유리에 붙은 전화부스 책상과 책장
  });
  return out;
}
const thin = r => Math.min(r[2] - r[0], r[3] - r[1]) < .2;

/* ───────── 야근령의 판단 ─────────
   s.stunned    섬광에 눈이 멀었는가
   s.staring    의심하거나 방금 발견해 멈춰 서서 응시하는 중인가
   s.canSee     지금 플레이어가 보이는가
   s.dist       플레이어까지 거리(m)
   s.rushing    이미 돌진을 시작했는가
   s.sinceSeen  마지막으로 본 뒤 지난 시간(초), 본 적 없으면 Infinity
   s.sinceTrace 마지막으로 보거나 들은 뒤 지난 시간(초)
   반환값: 'stun' | 'stare' | 'stalk' 웃으며 걸어옴 | 'chase' 돌진 | 'search' 마지막 흔적 주변을 뒤짐 | 'wander' 포기하고 순찰. 보거나 듣지 않으면 위치를 모른다 */
const RUSH = 8.5;   // 이보다 가까워지면 뛴다. 13m 넘게 벌리면 다시 걷는다
function decideGhost(s) {
  if (s.stunned) return 'stun';
  if (s.staring) return 'stare';
  if (s.canSee || s.sinceSeen < 1.5) return (s.rushing && s.dist < 13) || (s.canSee && s.dist < RUSH) ? 'chase' : 'stalk';   // 모퉁이를 돌아도 잠시 기세가 남는다
  return s.sinceTrace < 9 ? 'search' : 'wander';
}

/* ───────── 그리기 도구 ───────── */
const renderer = new THREE.WebGLRenderer({ canvas: $('view'), antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.7;
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(68, 1, .05, 90);
const hemi = new THREE.HemisphereLight(0xfffbe0, 0x8a7a48, 1), lamp = new THREE.PointLight(0xffe2ad, 1, 9);
const torch = new THREE.SpotLight(0xffedc8, 60, 40, .5, .75, 1.6);
torch.castShadow = true; torch.shadow.mapSize.set(1024, 1024); torch.shadow.camera.near = .2; torch.shadow.bias = -.002;
scene.add(hemi, lamp, torch, torch.target);
{ const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(new RoomEnvironment(), .04).texture; pm.dispose(); }   // 금속과 유리에 비칠 주변광
// ponytail: 가까운 형광등 5개만 진짜 빛을 낸다(벽 그림자 없음). 빛샘이 거슬리면 라이트맵으로 교체
const pool = Array.from({ length: 5 }, () => new THREE.PointLight(0xfff0c8, 0, 12, 1.6)); scene.add(...pool);
const guide = new THREE.PointLight(0xffffff, 0, 14, 1.4); scene.add(guide);   // 가장 가까운 비상계단의 불빛
function tex(w, h, draw, rx = 1, ry = 1) {
  const c = document.createElement('canvas'), k = lite && w >= 1024 && h >= 1024 ? .5 : 1; c.width = w * k; c.height = h * k;
  const q = c.getContext('2d', { willReadFrequently: true }), to = q.setTransform; q.setTransform = (...m) => to.apply(q, m.map(v => v * k)); q.scale(k, k); draw(q, w, h);   // CPU로 그린다. GPU 캔버스는 blur 한 번마다 캔버스 크기의 버퍼를 만들어 수 GB를 쓴다
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry);
  t.anisotropy = 8; t.colorSpace = THREE.SRGBColorSpace; return t;
}
const mat = (color, map, roughness = .85) => new THREE.MeshStandardMaterial({ color, roughness, ...(map && { map }) });
/* 사진 재질. 칸마다 무늬가 끊기지 않게 UV를 월드 좌표에서 뽑는다. size는 사진 한 장의 실제 폭(m).
   wall을 주면 색 지도만 가로 6m, 세로는 바닥부터 천장까지로 펼친다 */
function surf(name, size, color = 0xffffff, wall) {
  const m = new THREE.MeshStandardMaterial({ color, map: wall || photo[name + '_d'], normalMap: photo[name + '_n'], roughnessMap: photo[name + '_r'] });
  m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <uv_vertex>', `#include <uv_vertex>
    vec4 wp = vec4(position, 1.);
    #ifdef USE_INSTANCING
      wp = instanceMatrix * wp;
    #endif
    vec3 wn = normal;
    #ifdef USE_INSTANCING
      wn = mat3(instanceMatrix) * wn;
    #endif
    wp = modelMatrix * wp; wn = abs(mat3(modelMatrix) * wn);
    vec2 wuv = (wn.y > max(wn.x, wn.z) ? wp.xz : vec2(wn.x > wn.z ? wp.z : wp.x, wp.y));
    vMapUv = ${wall ? 'vec2(wuv.x / 6., uv.y)' : `wuv / ${size.toFixed(2)}`};
    vNormalMapUv = vRoughnessMapUv = wuv / ${size.toFixed(2)};`); };
  m.customProgramCacheKey = () => name + size + !!wall;
  return m;
}
function box(parent, w, h, d, m, x, y, z) {
  const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); parent.add(o); return o;
}
const rect = (c, col, ...r) => { c.fillStyle = col; c.fillRect(...r); };
const speck = (c, w, h, n, a) => { for (let i = 0; i < n; i++) rect(c, `rgba(${Math.random() < .5 ? '0,0,0' : '255,255,255'},${a})`, rnd(w), rnd(h), 2, 2); };
// 손전등 빛: 밝은 심이 넓고 옅은 빛으로 끊김 없이 잦아든다. 밝기를 식으로 정해 촘촘히 찍으므로 고리나 얼룩이 생기지 않는다
torch.map = tex(512, 512, c => {
  const q = c.createRadialGradient(256, 256, 0, 256, 256, 256);
  for (let i = 0; i <= 64; i++) { const r = i / 64, v = Math.round(255 * (.85 * Math.exp(-((r / .3) ** 2)) + .15 * (1 - r * r) ** 2) ** (1 / 2.2)); q.addColorStop(r, `rgb(${v},${v},${v})`); }
  c.fillStyle = q; c.fillRect(0, 0, 512, 512);
});
const board = map => new THREE.MeshStandardMaterial({ map, emissiveMap: map, emissive: 0xffffff, emissiveIntensity: .1, roughness: .55 });   // 안내판은 빛을 받아야 보인다
function sign(text, bg, fg, w, h) {
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), board(tex(512, Math.round(512 * h / w), (c, a, b) => {
    rect(c, bg, 0, 0, a, b); c.fillStyle = fg; c.font = `700 ${b * .56}px "Malgun Gothic",sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(text, a / 2, b / 2, a * .92); speck(c, a, b, 500, .04);
  })));
}

/* 야근령: 뼈대가 있는 모델을 복제하고, 게임 축(x 오른쪽, y 위, -z 정면) 기준으로 관절을 돌린다 */
ghostModel.updateMatrixWorld(true); ghostModel.traverse(o => {
  if (!o.isMesh) return;
  o.frustumCulled = false; o.geometry.userData.keep = o.material.userData.keep = true; const n = o.material.name, G = o.geometry, A = G.attributes, at = new THREE.Vector3();
  const pos = i => at.fromBufferAttribute(A.position, i).applyMatrix4(o.matrixWorld);
  if (n === 'eyes' || n === 'teeth' || n === 'hair') { o.visible = false; return; }
  // 옛 얼굴은 떼어 내고 그 자리에 grin.js의 얼굴을 붙인다. 머리카락도 새로 단다
  const keep = [], ix = G.index.array; for (let i = 0; i < ix.length; i += 3) { const p = pos(ix[i]); if (Math.abs(p.x) < .16 && n === 'skin' && p.y > 2.3) continue; keep.push(ix[i], ix[i + 1], ix[i + 2]); }
  G.setIndex(keep);
  // 몸은 어둠에 묻히고 손끝만 희다
  if (A.color) { o.material.vertexColors = true; o.material.color.setScalar({ skin: .62, cloth: .1 }[n] || .8); if (n === 'skin') for (let i = 0; i < A.color.count; i++) { const p = pos(i), k = Math.abs(p.x) > .3 && p.y < 1 ? .25 + .75 * Math.min(1, (1 - p.y) / .35) : .17; A.color.setXYZ(i, A.color.getX(i) * k, A.color.getY(i) * k, A.color.getZ(i) * k); } }
});
function makeGhost() {
  const g = new THREE.Group(), body = clone(ghostModel), bones = {}; body.updateMatrixWorld(true);
  body.traverse(b => { if (b.isBone) { const up = b.parent.getWorldQuaternion(new THREE.Quaternion()); bones[b.name] = { b, up, down: up.clone().invert(), rest: b.quaternion.clone(), y: b.position.y }; } });
  const face = makeGrin({ tex }); face.position.set(0, 2.5, -.035); bones.head.b.attach(face);
  g.add(body); g.userData = { bones, body, face };
  return shade(g, .7);
}
const turnE = new THREE.Euler(), turnQ = new THREE.Quaternion(), gazeQ = new THREE.Quaternion(), spot = new THREE.Vector3();
/* rage 0은 팔을 늘어뜨리고 비척거리는 걸음, 1은 네 발로 기는 돌진. kill은 붙잡아 일어선 자세.
   일부러 초당 14~22번만 자세를 바꿔 끊겨 보이게 한다 */
function stalk(g, kill = 0) {
  if (!kill && now - g.tick < (g.mode === 'chase' ? .045 : .07) && now >= g.tick) return;
  g.tick = now;
  const { bones, body } = g.m.userData, r = kill ? 0 : g.rage, s = Math.sin(g.phase), c = Math.cos(g.phase), mix = (a, b) => a + (b - a) * r, jit = a => calm ? 0 : (Math.random() - .5) * a;
  const set = (n, x, y = 0, z = 0) => { const o = bones[n]; turnQ.setFromEuler(turnE.set(x, y, z)); o.b.quaternion.copy(o.down).multiply(turnQ).multiply(o.up).multiply(o.rest); };
  const snap = !calm && Math.sin(now * 1.1 + g.m.id) > .9 ? 1 : 0;                       // 이따금 목이 꺾여 떨린다
  set('hips', mix(-.08, -.25), s * mix(.1, .12), s * mix(.05, .1)); set('spine', mix(-.24, -.55), -s * .08, .06 + s * mix(0, .12)); set('chest', mix(-.38, -.5) + jit(.03), -s * .1, -.05);
  set('neck', mix(.12, .55) - kill * .2, 0, snap * .3); set('head', mix(.42, .75) + jit(.05 + r * .1 + snap * .2), mix(Math.sin(now * .6) * .4, 0) + jit(r * .1), mix(.32 + snap * .5, .25 * Math.sin(now * 2.3)) * (1 - kill * .6) + jit(.04 + r * .1));
  set('jaw', kill ? -.42 + jit(.12) : mix(.3 - snap * .3, -.25) + jit(.05 + r * .15));
  const blind = !kill && g.mode === 'stun' ? 1 : 0;
  for (const [k, side] of [[1, 'R'], [-1, 'L']]) {
    const w = k * s, up = Math.max(0, k * c), hu = Math.max(0, -k * c);                 // 기어갈 때 손은 반대쪽 발과 함께 나간다
    set('thigh' + side, mix(w * .4 + .2, 1.15 + w * .5), 0, k * mix(0, .35)); set('shin' + side, mix(-up * .7 - .25, -1.75 - up * .5)); set('foot' + side, mix(.05, .55));
    set('arm' + side, blind ? 1.25 + jit(.1) : kill ? 1.75 + jit(.12) : mix(.68 - w * .16, 1.5 - w * .55), 0, k * (kill ? .22 : mix(.03, .5))); set('fore' + side, blind ? 2.1 : kill ? .55 : mix(.12, .15 + hu * .7), 0, k * mix(0, -.55)); set('hand' + side, kill ? -.5 + jit(.3) : mix(.1, 1.05));
  }
  // 몸이 어디로 가든 얼굴은 g.gaze 를 향한다. 부모 뼈의 회전을 상쇄해 월드 방향으로 맞춘다
  if (!blind) {
    const h = bones.head; g.m.updateMatrixWorld(true);
    turnQ.setFromEuler(kill ? turnE.set(0, g.m.rotation.y, jit(.16), 'YXZ') : turnE.set(g.gaze[1], g.gaze[0], .22 + snap * .5 + jit(.03 + r * .06), 'YXZ')); turnE.order = 'XYZ';
    h.b.quaternion.copy(h.b.parent.getWorldQuaternion(gazeQ).invert()).multiply(turnQ).multiply(h.up).multiply(h.rest);
  }
  // 웃을 때는 턱이 들썩이고, 걸어올수록 얼굴이 어둠 속에서 또렷해진다
  const ha = calm ? 0 : Math.max(0, Math.sin(now * 17)) * .22 * (now < (g.laugh || 0) ? 1 : 0);
  g.m.userData.face.userData.pose(kill ? kill : blind ? .9 : .03 + r * .45 + ha + jit(r * .2), kill ? .1 : g.mode === 'stalk' || g.mode === 'stare' ? .34 : .1);
  // 가장 낮은 손발이 바닥에 닿도록 높이를 맞춘다
  body.position.set(0, 0, .5 * r); g.m.updateMatrixWorld(true);
  const y = n => bones[n].b.getWorldPosition(spot).y; let low = Math.min(y('footL'), y('footR')) - .09; if (r > .5) low = Math.min(low, y('handL') - .05, y('handR') - .05);
  body.position.y = -low;
}
function shade(g, r) {
  const m = new THREE.Mesh(new THREE.CircleGeometry(r, 20), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, map: tex(64, 64, c => { const q = c.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, '#000a'); q.addColorStop(1, '#0000'); c.fillStyle = q; c.fillRect(0, 0, 64, 64); }) }));
  m.rotation.x = -Math.PI / 2; m.position.y = .02; g.add(m); return g;
}
// 시작 화면은 손전등을 든 채 숨을 고르고, 퇴근에 성공하면 두 팔을 들고 춤춘다
function idle(t) { pose(hero, { breath: calm ? 0 : Math.sin(t * 1.5), pitch: -.5 }); const b = hero.userData.bones; b.head.rotation.set(-.04, calm ? 0 : Math.sin(t * .6) * .22, calm ? 0 : Math.sin(t * .9) * .05); b.hips.rotation.y = .12; }
function dance(t) {
  const s = calm ? 0 : Math.sin(t * 5), b = hero.userData.bones; pose(hero, { phase: t * 5, amp: calm ? 0 : .28, light: false }); b.head.rotation.z = s * .14; b.hips.rotation.z = s * .05;
  for (const [S, k] of [['L', -1], ['R', 1]]) { b['arm' + S].rotation.set(2.3 + k * s * .25, 0, k * .35); b['fore' + S].rotation.x = .75 - k * s * .35; b['hand' + S].rotation.x = .1; }
}

/* ───────── 가구 모델 ───────── */
const cloth = surf('carpet', .5, 0x8d9296), veneer = surf('table', 1.5), glow = tex(256, 144, c => {
  rect(c, '#101d2e', 0, 0, 256, 144); rect(c, '#1d3350', 0, 0, 256, 14); rect(c, '#16283f', 0, 14, 54, 130);
  for (let y = 24; y < 136; y += 9) { rect(c, '#41607f', 8, y, 18 + rnd(24), 3); rect(c, y % 4 ? '#7f9dba' : '#b4925a', 64, y, 30 + rnd(150), 3); }
});
glow.flipY = false;
const lit = new THREE.MeshBasicMaterial({ map: glow });
for (const parts of Object.values(office)) for (const o of parts) {
  if (o.material.name === 'fabric') o.material = cloth; if (o.material.name === 'wood') o.material = veneer;
  o.geometry.userData.keep = o.material.userData.keep = lit.userData.keep = true;
}
await loading(.58);
const props = makeProps({ tex, rect, speck, rnd, surf }); Object.assign(office, props.office);
// 같은 모델은 한 번에 그리고, 설정한 거리 밖은 뺀다
function place(name, spots, material) {
  for (const o of office[name]) {
    const mesh = new THREE.InstancedMesh(o.geometry, material || o.material, spots.length); mesh.frustumCulled = false; mesh.count = 0;
    mesh.userData.flat = /clutter|notes|gear|display|spr|smoke|vent|power|papers|cables/.test(name); mesh.userData.spots = spots; world.add(mesh); world.userData.crowd.push(mesh);
  }
}
function cull() {
  for (const m of world.userData.crowd) {
    let n = 0; for (const s of m.userData.spots) if (Math.hypot(s.elements[12] - P.x, s.elements[14] - P.z) < opt.far) m.setMatrixAt(n++, s);
    m.count = n; m.instanceMatrix.needsUpdate = true;
  }
}
function furnish(made) {
  const list = {}, o = new THREE.Object3D(); world.userData.crowd = [];
  const add = (name, x, y, z, r = 0) => { o.position.set(x, y, z); o.rotation.y = r; o.updateMatrix(); const M = o.matrix.clone(); (list[name] ||= []).push(M); return M; };
  const chair = (x, z, r) => add('chair', x + (Math.random() - .5) * .12, 0, z + (Math.random() - .5) * .16, r + (Math.random() - .5) * (Math.random() < .25 ? 2.4 : .5));
  const desktop = (x, y, z, r) => { for (const n of ['monitor', Math.random() < .28 ? 'on' : 'display', 'gear']) add(n, x, y, z, r); if (Math.random() < .82) add('clutter' + rnd(6), x, y, z, r); };
  map.forEach((v, i) => {
    const x = i % W * C, z = Math.floor(i / W) * C;
    if (v === CUBE) {
      for (const k of [-1.47, 0, 1.47]) add('sidewall', x + k, 0, z);
      for (const k of [-.735, .735]) { add('screenwall', x + k, 0, z); for (const s of [1, -1]) { const r = s > 0 ? 0 : Math.PI; add('seat', x + k, 0, z, r); add('tower', x + k, 0, z, r); desktop(x + k, 0, z, r); if (Math.random() < .35) add('notes', x + k, 0, z, r); if (Math.random() < .88) chair(x + k, z + s * 1.08, r); } }
    }
    if (v === DESK) { add('olddesk', x, 0, z); desktop(x, .04, z - .42, 0); if (Math.random() < .8) chair(x, z + .85, 0); }
    if (v === PILLAR) add('pillar', x, 0, z);
    if (v === MEET) { add('meeting', x, 0, z); if (!within(made.booked, i % W, Math.floor(i / W))) for (const k of [-.55, .55]) for (const s of [1, -1]) chair(x + k, z + s * .92, s > 0 ? 0 : Math.PI); }
    if (v === BOOTH) { add('seat', x, 0, z - 2.94); add('booth', x, 0, z - 2.94); chair(x, z - 1.84, 0); }
    if (v === BENCH) add('bench', x, 0, z); if (v === TREE) add('tree' + rnd(2), x, 0, z, Math.random() * 6);
    if (v === PLANT) { const [a, b] = nook(i); add('plant' + rnd(2), x + a, 0, z + b, Math.random() * 6); }
    if (v >= LOCKER && v < MEET) add('locker', x, 0, z, FACING[v - LOCKER]);
    if (v === WINDOW) SIDES.forEach(([a, b], k) => { const n = map[i - a - b * W]; if (n !== undefined && n !== WINDOW && n !== WALL && n !== CORE) add('window' + rnd(3), x, 0, z, FACING[k]); });
    if (HUG.has(v)) add({ [SHELF]: 'shelf' + rnd(3), [FRIDGE]: 'fridge', [COPIER]: 'copier', [SOFA]: 'sofa', [WATER]: 'water', [VENDING]: 'vending', [BOXES]: 'boxes', [STALL]: 'stall' + rnd(2), [SINK]: L.plan && floor11(i % W, Math.floor(i / W)) === 1 ? 'pantry' : 'sink' }[v], x, 0, z - (v === SHELF && !way[i] && panes[i - W] ? 1.44 : 0), FACING[way[i]]);
  });
  world.userData.dolls = []; world.userData.tvs = [];
  for (const [x, y] of made.cars || []) add('car' + rnd(4), x * C, 0, (y + .5) * C, y % 7 === 4 ? 0 : Math.PI);
  if (L.form === 'park') { for (const y of [11, 18, 25]) for (let x = 3; x < 34; x++) if (x !== 18) for (const k of [.5, 2.5]) add('stripe', (x - .5) * C, 0, (y + k) * C); for (const x of [2, 17, 33]) for (let y = 8; y < 35; y++) add('duct', x * C, 0, y * C); }
  for (const o of stuff) {
    if (o.name === 'work' || o.name === 'mine') continue;   // crew.js가 놓는다
    const M = add(o.name === 'pile' ? 'pile' + rnd(2) : o.name, o.x * C, 0, o.y * C, FACING[o.k]);
    if (o.name === 'dummy') world.userData.dolls.push({ x: o.x * C, z: o.y * C, M, r: FACING[o.k] }); if (o.name.startsWith('crt')) world.userData.tvs.push([o.x * C, o.y * C]);
  }
  { const bare = [...map.keys()].filter(i => map[i] === OPEN).sort(() => Math.random() - .5); bare.slice(0, 26).forEach((i, k) => add(k < 15 ? 'papers' + k % 2 : 'cables' + k % 2, i % W * C, 0, Math.floor(i / W) * C, Math.random() * 6)); }
  // 문
  const doors = [[13, 8, -1], [15, 8, -1], ...(L.plan ? [[22, 8, -1]] : [])]; for (const [x, y] of doors) add('lift', x * C, 0, y * C);
  for (const [x, y, side] of L.exits || EXITS) { add('exit', x * C, 0, y * C, side < 0 ? 0 : Math.PI); doors.push([x, y]); }
  // 벽에는 소화기, 소화전, 시계, 게시판, 화이트보드, 콘센트를 서로 떨어뜨려 단다
  const pinned = world.userData.pinned = new Map(), hung = [], gap = { ext: 8, hydrant: 13, clock: 9, notice: 10, white: 9, power: 3 }, cells = [...map.keys()].filter(i => map[i] === OPEN && !(L.plan && floor11(i % W, Math.floor(i / W)) === 2)).sort(() => Math.random() - .5);
  for (const i of cells) {
    const x = i % W, y = Math.floor(i / W), k = SIDES.findIndex(([a, b]) => [WALL, CORE].includes(map[i + a + b * W])); if (k < 0 || doors.some(([a, b]) => Math.abs(a - x) < 2 && Math.abs(b - y) < 2)) continue;
    const name = Object.keys(gap).find(n => !hung.some(h => h.n === n && Math.abs(h.x - x) + Math.abs(h.y - y) < gap[n]) && !hung.some(h => h.x === x && h.y === y)); if (!name) continue;
    hung.push({ n: name, x, y }); const at = i + SIDES[k][0] + SIDES[k][1] * W, M = add(name, x * C, 0, y * C, FACING[k]); pinned.set(at, [...pinned.get(at) || [], M]);
  }
  map.forEach((v, i) => { const x = i % W, y = Math.floor(i / W); if (v !== OPEN && v !== CUBE) return; if (!(x % 2) && !(y % 2)) add('spr', x * C, 0, y * C); if (x % 4 === 2 && y % 4 === 1) add('vent', x * C, 0, y * C); if (x % 6 === 3 && y % 6 === 4) add('smoke', x * C, 0, y * C); });
  for (const [name, spots] of Object.entries(list)) name === 'on' ? place('display', spots, lit) : place(name, spots);
}

/* ───────── 층 조립 ───────── */
const FACING = [0, Math.PI, Math.PI / 2, -Math.PI / 2];   // SIDES 순번마다 가구를 돌리는 각도
const spin = ([a, b, c, d], k) => [[a, b, c, d], [-c, -d, -a, -b], [b, -c, d, -a], [-d, a, -b, c]][k];
// 화분은 칸 한가운데가 아니라 벽이나 유리 쪽 구석에 둔다
function nook(i) { let a = 0, b = 0; for (const [dx, dy] of SIDES) if (LINK.has(map[i + dx + dy * W])) { a ||= dx * 1.05; b ||= dy * 1.05; } return [a, b]; }
const spark = tex(64, 64, c => { const q = c.createRadialGradient(32, 32, 0, 32, 32, 32); for (const [t, v] of [[0, 235], [.2, 185], [.5, 105], [.8, 40], [1, 0]]) q.addColorStop(t, `rgb(${v},${v},${v})`); c.fillStyle = q; c.fillRect(0, 0, 64, 64); }); spark.userData.keep = true;   // 줍는 물건의 빛무리
// 11층 창밖: 산 능선 아래 아파트와 도로의 불빛. 한 장을 360도로 두른다
let sky; function night() {
  if (sky) return sky;
  sky = tex(4096, 2048, (c, w, h) => {
    const H0 = h * .5, q = c.createLinearGradient(0, h * .2, 0, H0 + 30); q.addColorStop(0, '#05080d'); q.addColorStop(.75, '#0f1722'); q.addColorStop(1, '#2a2723'); c.fillStyle = q; c.fillRect(0, 0, w, h);
    const wave = (x, k) => [3, 7, 11, 23].reduce((n, f, i) => n + Math.sin(x / w * Math.PI * 2 * f + k * (i + 1)) / (i + 1), 0);
    for (const [k, base, amp, col] of [[1, 62, 24, '#0c1118'], [2.3, 34, 17, '#080c11']]) { c.fillStyle = col; c.beginPath(); c.moveTo(0, h); for (let x = 0; x <= w; x += 6) c.lineTo(x, H0 - base - wave(x, k) * amp); c.lineTo(w, h); c.fill(); }
    rect(c, '#070a0d', 0, H0 + 12, w, h);
    for (let n = 0; n < 420; n++) {   // 먼 건물부터 가까운 건물까지. 아파트는 복도와 계단실에 불이 줄지어 켜 있다
      const near = n / 420, bw = 10 + near * 34 + rnd(12), bh = 12 + rnd(26) + near * 74, x = rnd(w), y = H0 + 14 + near * 95, v = 15 + rnd(9); rect(c, `rgb(${v},${v + 3},${v + 7})`, x, y - bh, bw, bh + 260); rect(c, '#0005', x + bw * .72, y - bh, bw * .28, bh + 260);
      const step = 2.6 + near * 2.4, busy = Math.random() ** 2 * .34 + .03, stair = x + bw * (.3 + Math.random() * .4); for (let b = y - bh + 3; b < y + 150; b += step * 1.3) { if (Math.random() < .8) rect(c, '#b7c0b8a0', stair, b, step * .35, step * .5); for (let a = x + 2; a < x + bw - 2; a += step) if (Math.random() < busy) rect(c, ['#d9a860', '#b9c1c4', '#e2c48c', '#c98d47'][rnd(4)] + (Math.random() < .5 ? 'c0' : '70'), a, b, step * .55, step * .55); }
      if (n % 14 === 0) { c.fillStyle = '#d2281c'; c.beginPath(); c.arc(x + bw / 2, y - bh - 2, 1.5, 0, 7); c.fill(); }
    }
    for (let k = 0; k < 5; k++) { let x = rnd(w), y = H0 + 150 + k * 60; for (let i = 0; i < 260; i++) { x += 5; y += Math.sin(i / 40 + k) * .5; rect(c, '#e09a45', x % w, y, 2, 2); if (i % 3 === 0) rect(c, i % 2 ? '#f0e6cc' : '#c23222', x % w, y + 5, 2.5, 1.6); } }   // 가로등과 차 불빛
    for (let i = 0; i < 350; i++) { const t = Math.random(); rect(c, t < .6 ? '#d8953faa' : t < .85 ? '#e6dcc0aa' : '#b52a1caa', rnd(w), H0 + 70 + Math.random() ** 2 * 420, 3, 2.4); }
    const haze = c.createLinearGradient(0, H0 - 80, 0, H0 + 260); haze.addColorStop(0, '#0000'); haze.addColorStop(.4, '#5a452a26'); haze.addColorStop(1, '#0000'); c.fillStyle = haze; c.fillRect(0, H0 - 80, w, 340);
  }); sky.mapping = THREE.EquirectangularReflectionMapping; sky.userData.keep = true; return sky;
}
let world, map, way = [], spun = [], items, lockers, stuff = [], phones = [], exits = EXITS, ghosts = [], lv = 0, L = LEVELS[0], seen, got = 0;
await loading(.66);
const load = k => { try { return JSON.parse(localStorage.getItem('endless-office-' + k)); } catch { return null; } };
const save = (k, v) => { try { localStorage.setItem('endless-office-' + k, JSON.stringify(v)); } catch {} };
const cast = {}, actor = wrong => { const m = cast[who + !!wrong] ||= makeHero({ tex, rect, speck, shade, wrong, f: who === 'f' }); scene.add(m); return m; };   // 고른 사람만 만들고, 한 번 만든 것은 다시 쓴다
let who = load('who') === 'f' ? 'f' : 'm', hero = actor();
await loading(.7);
const boss = { m: makeBoss({ tex, rect, speck, shade }) }; scene.add(boss.m);
const room = makeRoom({ tex, rect, surf, office, veneer, lit }); room.position.set(-60, 0, -60); scene.add(room);
const nowhere = makeZero({ tex, rect, speck, rnd, surf, office }); scene.add(nowhere.g);
// 발밑에서 goal까지 칸을 따라 speed로 걷는다. 다 왔으면 true
function walk(o, goal, speed, dt) {
  if (!o.next || Math.hypot(o.next[0] * C - o.x, o.next[1] * C - o.z) < .12) o.next = nextCell(side(o), goal);
  const x = o.next[0] * C - o.x, z = o.next[1] * C - o.z, d = Math.hypot(x, z), go = Math.min(d, speed * dt); if (d > .001) { o.x += x / d * go; o.z += z / d * go; o.yaw = Math.atan2(-x, -z); }
  return d - go < .13 && o.next[0] === goal[0] && o.next[1] === goal[1];
}
// 새 식구들이 쓰는 도구. 층과 상태는 그때그때 읽는다
/* 보고서(file.js): 눈에 들어온 것만 적는다. 사진은 그 순간 그려진 화면에서 오려 낸다 */
let snap; const reports = makeFiles(load('cases') || {}, all => save('cases', all), () => { if (state !== 'play') return; sfx('pen', 1); $('note').animate([{ opacity: 0, transform: calm ? 'none' : 'translateY(-12px) rotate(-9deg)' }, { opacity: 1, transform: 'none', offset: .12 }, { opacity: 1, offset: .8 }, { opacity: 0 }], 2600); });
const jot = (id, p) => { reports.meet(id, P.zero ? '0층' : L.name, now); if (p && !reports.all[id].pic) snap = { id, x: p.x, y: p.y || 1.35, z: p.z }; };
const notice = (id, p, far) => { if (!reports.done(id) && Math.hypot(p.x - P.x, p.z - P.z) < far && inView(p)) jot(id, p); };
function shoot() {   // 그린 직후에 불러야 화면이 남아 있다
  const { id, x, y, z } = snap, v = new THREE.Vector3(x, y, z), from = $('view'), W = from.width, H = from.height, d = Math.max(.5, v.distanceTo(cam.position)); v.project(cam); if (v.z > 1 || Math.abs(v.x) > .8) return;   // 가장자리에 걸렸으면 다음에
  const h = Math.min(H, W / .8, H * Math.max(.3, 1.35 / d / Math.tan(cam.fov * Math.PI / 360))), w = h * .8, mid = (c, size, all) => Math.max(0, Math.min(all - size, c * all - size / 2)), out = Object.assign(document.createElement('canvas'), { width: 240, height: 300 });
  out.getContext('2d').drawImage(from, mid(v.x / 2 + .5, w, W), mid(.5 - v.y / 2, h, H), w, h, 0, 0, 240, 300); reports.photo(id, out.toDataURL('image/jpeg', .7));
}
const crew = makeCrew({ look: notice, C, W, TALL, tex, rect, box, office, calm, scene, spark, sfx, puff, beep, toast: (s, ms) => toast(s, ms), walk, side, field, touches: (...a) => touches(...a), sees, inView, convene: () => convene(), standing: (v, i) => standing(v, i),
  speaker: (...a) => ac ? speaker(...a) : undefined, inside: (x, y) => within(world.userData.booked, x, y),
  // 누구에게 붙잡히든 마지막에는 야근령이 온다
  seize(id) { jot(id); const g = ghosts[0]; g.m.position.set(P.x - Math.sin(P.yaw), 0, P.z - Math.cos(P.yaw)); die(g); },
  get P() { return P; }, get now() { return now; }, get L() { return L; }, get lv() { return lv; }, get map() { return map; }, get ghosts() { return ghosts; }, get world() { return world; }, get items() { return items; }, get ac() { return ac; }, get state() { return state; }, get me() { return me; }, get halls() { return L.halls || HALLS; } });
const echo = { m: actor(true), trail: [], at: 0, next: 40 }; echo.m.visible = false;   // 메아리: 몇 초 전의 플레이어
const haze = () => { scene.fog = P.zero ? new THREE.FogExp2(0x8f7b34, .034) : new THREE.FogExp2(L.fog, .058); scene.background = P.zero ? new THREE.Color(0x8f7b34) : L.plan ? night() : new THREE.Color(L.fog); };
function build(n) {
  P.zero = null;
  room.visible = nowhere.g.visible = echo.m.visible = false; document.body.classList.remove('zero'); echo.trail = []; echo.on = 0; echo.next = 40;
  lv = n; L = LEVELS[n]; for (const g of ghosts) { g.m.traverse(o => o.skeleton?.dispose()); if (g.pan) { g.rasp?.s.stop(); g.pan.disconnect(); } }
  if (world) { scene.remove(world); world.traverse(o => { if (!o.geometry?.userData.keep) o.geometry?.dispose(); if (o.isInstancedMesh) o.dispose(); [].concat(o.material || []).forEach(m => { if (m.userData.keep) return; if (!m.map?.userData.keep) m.map?.dispose(); m.dispose(); }); }); }
  world = new THREE.Group(); scene.add(world);
  const made = generate(L); world.userData.booked = made.booked; map = made.g; way = made.turn; panes = glaze(map); spun = [];
  map.forEach((v, i) => { if (HUG.has(v)) spun[i] = v === SHELF && !way[i] && panes[i - W] ? NONE : SOLID[v].map(r => spin(r, way[i])); if (v === PLANT) { const [a, b] = nook(i); spun[i] = [[a - .2, b - .2, a + .2, b + .2]]; } });
  stuff = made.stuff; phones = stuff.filter(o => o.name === 'bell').map(o => ({ x: o.x, y: o.y, till: 0, ready: 0 })); for (const o of stuff) spun[idx(o.x, o.y)] = [spin(KINDS[o.name].slice(1), o.k)];
  items = made.items; lockers = made.lockers; got = 0; seen = new Uint8Array(W * H);
  haze(); props.lit.color.setScalar(L.dark ? .03 : .85);

  // 회벽 사진 위에 층 색, 벽지 무늬, 물 얼룩, 걸레받이를 입힌다(가로 6m)
  const plaster = (c, w, h, rx, ry) => { for (let y = 0; y < ry; y++) for (let x = 0; x < rx; x++) c.drawImage(photo.plaster_d.image, x * w / rx, y * h / ry, w / rx, h / ry); };
  const tint = (c, col, ...r) => { c.globalCompositeOperation = 'multiply'; rect(c, col, ...r); c.globalCompositeOperation = 'source-over'; };
  const paper = surf('plaster', 2, 0xffffff, tex(2048, 1024, (c, w, h) => {
    plaster(c, w, h, 3, 1.65); tint(c, L.wall, 0, 0, w, h);
    if (L.stripe) { c.globalAlpha = .75; for (let x = 0; x < w; x += 128) { tint(c, '#d6d2c8', x, 0, 52, h); c.strokeStyle = L.stripe; c.lineWidth = 5; for (let y = 16; y < h; y += 64) { c.beginPath(); c.moveTo(x + 64, y + 20); c.lineTo(x + 90, y); c.lineTo(x + 116, y + 20); c.stroke(); } } c.globalAlpha = 1; }
    for (let i = 0; i < (L.plan ? 5 : 18); i++) {   // 천장에서 흘러내린 물 자국
      const x = rnd(w), l = 120 + rnd(620), r = 6 + rnd(46), q = c.createLinearGradient(0, 0, 0, l); q.addColorStop(0, `rgba(48,32,14,${.12 + Math.random() * .25})`); q.addColorStop(1, '#30200e00');
      c.filter = 'blur(6px)'; c.fillStyle = q; c.fillRect(x, -10, r, l); c.filter = 'none';
    }
    const q = c.createLinearGradient(0, 0, 0, h); q.addColorStop(0, '#0005'); q.addColorStop(.12, '#0000'); q.addColorStop(.75, '#0000'); q.addColorStop(1, '#000a'); c.fillStyle = q; c.fillRect(0, 0, w, h);
    rect(c, L.plan ? '#3a3c3d' : '#6f6950', 0, h - 32, w, 32); rect(c, L.plan ? '#5a5d5e' : '#a39b7c', 0, h - 32, w, 3); rect(c, '#0009', 0, h - 42, w, 4);
  }));
  const stone = surf('concrete', 2, 0xb9b4a8);
  const open = (x, y) => x >= 0 && y >= 0 && x < W && y < H && map[idx(x, y)] !== WALL && map[idx(x, y)] !== CORE;
  const put = (type, geo, m, y0, keep = () => true) => {
    const at = []; map.forEach((v, i) => { const x = i % W, y = Math.floor(i / W); if (v === type && !(L.plan && (x === W - 1 || y === H - 1)) && keep() && ((type !== WALL && type !== CORE) || open(x + 1, y) || open(x - 1, y) || open(x, y + 1) || open(x, y - 1))) at.push([x * C, y * C]); });
    const mesh = new THREE.InstancedMesh(geo, m, at.length), M = new THREE.Matrix4();
    at.forEach(([x, z], i) => mesh.setMatrixAt(i, M.makeTranslation(x, y0, z)));
    mesh.frustumCulled = false; world.add(mesh); return { mesh, y0, at: new Map(at.map(([x, z], i) => [idx(x / C, z / C), i])) };
  };
  world.userData.walls = put(WALL, new THREE.BoxGeometry(C, TALL, C), paper, TALL / 2); world.userData.signs = [];
  put(CORE, new THREE.BoxGeometry(C, TALL, C), stone, TALL / 2);
  furnish(made);

  // 유리 칸막이: 알루미늄 틀과 1.5m마다 세운 살, 투명 유리에는 충돌 방지 띠, 반투명 유리에는 2.3m까지 시트지
  const parts = { frame: [], sheet: [], strip: [], film: [] }, bar = new THREE.Object3D();
  panes.forEach((rs, i) => rs.filter(thin).forEach(([a, b, c, d]) => {
    const wide = c - a > d - b, len = Math.max(c - a, d - b), frost = map[i] === FROST;
    const part = (to, u, y, l, h, t) => { bar.position.set(i % W * C + (a + c) / 2 + (wide ? u : 0), y, Math.floor(i / W) * C + (b + d) / 2 + (wide ? 0 : u)); bar.scale.set(wide ? l : t, h, wide ? t : l); bar.updateMatrix(); parts[to].push(bar.matrix.clone()); };
    part('frame', 0, .06, len, .12, .1); part('frame', 0, TALL - .04, len, .08, .1); if (frost) part('frame', 0, 2.33, len, .05, .08);
    for (const u of len > 2 ? [-len / 2, 0, len / 2] : [-len / 2, len / 2]) part('frame', u, TALL / 2, .05, TALL, .09);
    part('sheet', 0, TALL / 2, len, TALL - .2, .02);
    if (frost) part('film', 0, 1.21, len, 2.2, .03); else part('strip', 0, 1.25, len, .12, .026);
  }));
  const see = (color, opacity, roughness) => new THREE.MeshStandardMaterial({ color, opacity, roughness, transparent: true, depthWrite: false });
  for (const [k, m] of Object.entries({ frame: mat(0x34393b, null, .45), film: mat(0xa9c4bd, null, .55), sheet: see(0xa8d8cc, .13, .08), strip: see(0xdfeeea, .38, .6) })) {
    const o = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), m, parts[k].length); parts[k].forEach((M, i) => o.setMatrixAt(i, M)); o.frustumCulled = false; world.add(o);
  }
  const tiles = (m, y0, want) => {
    const at = []; map.forEach((v, i) => { const x = i % W, y = Math.floor(i / W); if (v !== WALL && v !== WINDOW && want(x, y)) at.push([x * C, y * C]); });
    const o = new THREE.InstancedMesh(new THREE.BoxGeometry(C, .02, C), m, at.length), M = new THREE.Matrix4(); at.forEach(([x, z], i) => o.setMatrixAt(i, M.makeTranslation(x, y0, z))); o.frustumCulled = false; world.add(o);
  };
  if (L.plan) {
    tiles(surf('wood', 1.7, 0xb8a892), .005, (x, y) => floor11(x, y) === 1);
    const grid = (n, tone, line) => tex(1024, 1024, (c, w) => { const q = w / n; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const v = tone - 3 + rnd(6); rect(c, `rgb(${v},${v},${v - 4})`, x * q, y * q, q, q); } speck(c, w, w, 5000, .035); for (let k = 0; k < n; k++) { rect(c, line, k * q, 0, 5, w); rect(c, line, 0, k * q, w, 5); } });
    const wet = surf('tile', 1.2); wet.map = grid(4, 118, '#4c4b47'); wet.normalScale.set(.12, .12); tiles(wet, .005, (x, y) => floor11(x, y) === 2);   // 화장실: 30cm 바닥 타일, 20cm 벽 타일
    const ceramic = surf('tile', 1.2); ceramic.map = grid(6, 176, '#8b8a84'); ceramic.normalScale.set(.08, .08); const faces = [];
    map.forEach((v, i) => { const x = i % W, y = Math.floor(i / W); if (v !== WALL && floor11(x, y) === 2) SIDES.forEach(([a, b], k) => { if (map[i + a + b * W] === WALL) faces.push(new THREE.Matrix4().makeRotationY(FACING[k]).setPosition((x + a * .497) * C, 1.65, (y + b * .497) * C)); }); });
    const clad = new THREE.InstancedMesh(new THREE.BoxGeometry(C, TALL, .012), ceramic, faces.length); faces.forEach((M, i) => clad.setMatrixAt(i, M)); clad.frustumCulled = false; world.add(clad);
  } else if (!L.form) tiles(surf('grass', 2, 0x9aa890), .005, (x, y) => zone(x, y) === 2);

  const across = L.plan ? W - 3 : W, mid = (L.plan ? 17 : (W - 1) / 2) * C;   // 11층 바닥과 천장은 창 안쪽까지만
  const flat = (m, y, up) => { const p = new THREE.Mesh(new THREE.PlaneGeometry(across * C, across * C), m); p.rotation.x = up ? -Math.PI / 2 : Math.PI / 2; p.position.set(mid, y, mid); world.add(p); };
  // 50cm 카펫 타일을 결이 엇갈리게 깐다
  const pile = L.bare ? surf('concrete', 4, L.floor) : surf('carpet', 1, L.floor); if (!L.bare) pile.map = tex(1024, 1024, c => { for (const [x, y] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { c.save(); c.translate(x * 512 + 256, y * 512 + 256); if ((x + y) % 2) c.rotate(Math.PI / 2); const p = photo.carpet_d.image, q = p.width * .68; c.drawImage(p, 0, 0, q, q, -256, -256, 512, 512); rect(c, (x + y) % 2 ? '#0000000a' : '#ffffff05', -256, -256, 512, 512); rect(c, '#0004', -256, -256, 512, 3); rect(c, '#0004', -256, -256, 3, 512); c.restore(); } });
  pile.normalScale.set(.25, .25); flat(pile, 0, true);
  const ceil = L.bare ? surf('concrete', 3, 0x6a6c68) : mat(0xffffff, tex(1280, 1280, (c, w, h) => {   // 60cm 흡음 텍스와 T바
    const q = w / 5; for (let y = 0; y < 5; y++) for (let x = 0; x < 5; x++) { const v = 196 + rnd(16); rect(c, `rgb(${v},${v},${v - 5})`, x * q, y * q, q, q); }
    for (let i = 0; i < 16000; i++) { c.fillStyle = i % 3 ? '#0000003a' : '#00000022'; c.fillRect(rnd(w), rnd(h), 1 + rnd(3), 1 + rnd(2)); }
    tint(c, L.ceil || '#cfc79f', 0, 0, w, h);
    for (let k = 0; k < 5; k++) { for (const [o, t, col] of [[-5, 10, '#8d8c84'], [-5, 2, '#3c3b37'], [4, 2, '#3c3b37']]) { rect(c, col, (k * q + o + w) % w, 0, t, h); rect(c, col, 0, (k * q + o + h) % h, w, t); } }
  }, across, across), .95);
  flat(ceil, TALL, false);
  // 물에 젖은 텍스와 빠진 텍스는 되풀이되지 않게 한 장씩 따로 붙인다
  const tile = (n, m, tall = .004) => { const list = [...map.keys()].filter(i => map[i] !== WALL && map[i] !== CORE && map[i] !== WINDOW && !(i % W % 2 && Math.floor(i / W) % 2)).sort(() => Math.random() - .5).slice(0, n), o = new THREE.InstancedMesh(new THREE.PlaneGeometry(.585, .585).rotateX(Math.PI / 2), m, list.length); list.forEach((i, k) => o.setMatrixAt(k, new THREE.Matrix4().makeRotationY(rnd(4) * Math.PI / 2).setPosition(i % W * C + (rnd(5) - 2) * .6, TALL - tall, Math.floor(i / W) * C + (rnd(5) - 2) * .6))); o.frustumCulled = false; world.add(o); };
  if (!L.bare) tile(L.plan ? 10 : 46, mat(0xffffff, tex(256, 256, c => { rect(c, '#8f8b7c', 0, 0, 256, 256); for (let k = 0; k < 3; k++) { const x = 60 + rnd(136), y = 60 + rnd(136), g = c.createRadialGradient(x, y, 10, x, y, 60 + rnd(60)); g.addColorStop(0, '#5a3f1a55'); g.addColorStop(.82, '#5a3f1a88'); g.addColorStop(.9, '#4a3212bb'); g.addColorStop(1, '#5a3f1a00'); c.fillStyle = g; c.fillRect(0, 0, 256, 256); } speck(c, 256, 256, 1400, .12); }), .95));
  if (!L.bare) tile(L.plan ? 4 : 16, mat(0x020202, null, 1), .005);
  const panel = (glow, tube) => tex(256, 128, (c, w, h) => { rect(c, glow, 0, 0, w, h); for (const y of [36, 92]) { const q = c.createLinearGradient(0, y - 24, 0, y + 24); q.addColorStop(0, tube + '00'); q.addColorStop(.5, tube); q.addColorStop(1, tube + '00'); c.fillStyle = q; c.fillRect(6, y - 24, w - 12, 48); } for (let x = 0; x < w; x += 8) rect(c, '#00000012', x, 0, 2, h); c.strokeStyle = '#77756c'; c.lineWidth = 7; c.strokeRect(0, 0, w, h); });
  const lampM = new THREE.MeshBasicMaterial({ fog: !L.sensor, map: panel('#b3b1a2', '#ffffff') }), tubes = [];
  map.forEach((v, i) => { const x = i % W, y = Math.floor(i / W); if (v !== WALL && v !== CORE && v !== TREE && v !== GLASS && v !== WINDOW && v !== FROST && v !== PILLAR && x % 2 && y % 2 && Math.random() < .85) tubes.push([x * C, y * C]); });
  const glowM = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: .16, map: tex(64, 64, c => { const q = c.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, '#ffe9a8'); q.addColorStop(1, '#000'); c.fillStyle = q; c.fillRect(0, 0, 64, 64); }) });
  const on = i => !L.dark && (L.lit || L.sensor || i % 3 === 0), alive = tubes.filter((_, i) => on(i)), broken = tubes.filter((_, i) => !on(i)), M = new THREE.Matrix4();
  const spread = (geo, m, list, y) => { const im = new THREE.InstancedMesh(geo, m, list.length); list.forEach(([x, z], i) => im.setMatrixAt(i, M.makeTranslation(x, y, z))); im.frustumCulled = false; world.add(im); return im; };
  const tubeMesh = spread(new THREE.BoxGeometry(1.2, .02, .6).translate(.3, 0, 0), lampM, alive, TALL - .006), white = new THREE.Color(1, 1, 1); alive.forEach((_, i) => tubeMesh.setColorAt(i, white));
  spread(new THREE.BoxGeometry(1.2, .02, .6).translate(.3, 0, 0), mat(0xffffff, panel('#57564f', '#6b6a62'), .4), broken, TALL - .006);
  const glowMesh = spread(new THREE.PlaneGeometry(7, 7).rotateX(-Math.PI / 2), glowM, alive, .035); alive.forEach((_, i) => glowMesh.setColorAt(i, white));
  world.userData.lamp = lampM; world.userData.glow = glowM; world.userData.tubes = tubeMesh; world.userData.pools = glowMesh; world.userData.alive = alive.map(([x, z], i) => ({ x, z, i, bad: i % 5 === 2 })); nearest = [];

  // 북관 코어 남쪽: 고장 난 승강기 / 남관 코어 북쪽: 비상계단
  const S = 7 * C + C / 2 + .02;   // 북관 코어 남쪽 벽
  const s1 = sign(T('점검 중'), '#8f8b7c', '#7c2018', .42, .2); s1.position.set(14 * C, 1.55, S); s1.rotation.z = -.03; world.add(s1);
  const s2 = sign(L.plan || L.form ? T(L.name) : T('북관 {n}', { n: T(L.name) }), '#23282b', '#c9c6ba', 1.5, .36); s2.position.set(14 * C, 2.35, S); world.add(s2); world.userData.signs.push({ x: 14 * C, z: S, to: T('{n} 아래 {n}', { n: T(L.name) }), on: [s2], w: 1.5, h: .36 });
  exits = L.exits || EXITS;
  // 비상계단 표시: 복도에서 옆으로도 보이는 유도등과 빛나는 문틀. 잠겼을 때는 붉고, 키카드를 다 모으면 초록으로 맥동한다(beckon)
  { const edge = new THREE.MeshBasicMaterial({ fog: false }), aura = new THREE.SpriteMaterial({ map: spark, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }), spill = new THREE.MeshBasicMaterial({ map: spark, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
    world.userData.beacon = { edge, aura, spill, halos: exits.map(([x, y, side]) => {
      const g = new THREE.Group(), z = -C / 2; g.position.set(x * C, 0, y * C); g.rotation.y = side < 0 ? 0 : Math.PI; world.add(g);
      for (const k of [-1, 1]) box(g, .05, 2.27, .06, edge, k * .63, 1.135, z + .05); box(g, 1.31, .05, .06, edge, 0, 2.27, z + .05);
      box(g, .05, .44, 1.1, mat(0x24282a, null, .5), 1.1, 2.72, z + .75); box(g, .03, .38, .03, mat(0x24282a, null, .5), 1.1, 3.12, z + .75);
      for (const k of [-1, 1]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(1.02, .38), props.exitSign); p.position.set(1.1 + k * .027, 2.72, z + .75); p.rotation.y = k * Math.PI / 2; g.add(p); }
      const floor = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 4.6), spill); floor.rotation.x = -Math.PI / 2; floor.position.set(0, .04, z + 1.2); g.add(floor);
      const halo = new THREE.Sprite(aura); halo.position.set(0, 2.3, z + .8); g.add(halo); return halo;
    }) }; }
  if (L.plan) {
    for (const [text, x, z, w] of SIGNS11) { const on = []; world.userData.signs.push({ x: x * C, z: z * C, to: T(WRONG[text.replace(/ \d$/, '')]), on, w: w * .72, h: .26 }); for (const f of [1, -1]) { const o = sign(T(text), '#23282b', '#c9c6ba', w * .72, .26); o.position.set(x * C, 2.8, z * C + f * .03); if (f < 0) o.rotation.y = Math.PI; world.add(o); on.push(o); } }
  }

  // 줍는 물건: 크게 키워 허공에 띄우고, 어둠 속에서도 보이게 스스로 빛난다
  for (const o of items) {
    const [size, color] = { card: [.62, 0x35c8ff], bait: [.62, 0x35c8ff], coffee: [.5, 0xffb060], battery: [.5, 0x8dff5a] }[o.kind], m = new THREE.Group(), at = new THREE.Box3();
    if (o.kind === 'card' || o.kind === 'bait') for (const [w, h, d, c, x, y] of [[.62, .4, .04, 0x35c8ff, 0, 0], [.16, .2, .05, 0xffffff, -.17, -.03], [.62, .07, .05, 0x0b3a78, 0, .14]]) box(m, w, h, d, new THREE.MeshBasicMaterial({ color: c }), x, y, 0);   // 멀리서도 카드로 보이는 단순한 모양
    else for (const q of office[o.kind]) m.add(new THREE.Mesh(q.geometry, new THREE.MeshBasicMaterial({ map: q.material.map, color: q.material.color, vertexColors: q.material.vertexColors, side: THREE.DoubleSide })));
    at.setFromObject(m); const k = size / Math.max(...at.getSize(spot).toArray()); m.scale.setScalar(k); m.position.copy(at.getCenter(spot)).multiplyScalar(-k);
    o.r = Math.random() * 6; o.mesh = new THREE.Group(); o.mesh.position.set(o.x * C, 1.1, o.y * C); o.mesh.add(m); world.add(o.mesh);
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: spark, color, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, opacity: .22 })); halo.scale.setScalar(1.9); o.mesh.add(halo);
  }
  crew.build(made);
  // 헐거운 벽 둘: 누렇게 바랜 자리에 달려들면 통과한다
  const { walls, pinned } = world.userData, reach = field(map, ...SPAWN), faces2 = mixed([...map.keys()].filter(i => map[i] === OPEN && reach[i] > 5 && !(L.plan && floor11(i % W, Math.floor(i / W)) === 2)).flatMap(i => SIDES.map(([a, b], k) => ({ i, k, wall: i + a + b * W, a, b })))).filter(o => walls.at.has(o.wall) && !pinned.has(o.wall));
  const stain = new THREE.MeshBasicMaterial({ color: 0x8c8c8c, transparent: true, depthWrite: false, map: tex(256, 512, (c, w, h) => { c.filter = 'blur(16px)'; rect(c, '#b59a35', 44, 44, w - 88, h - 20); c.filter = 'none'; c.globalCompositeOperation = 'source-atop'; for (let x = 0; x < w; x += 26) rect(c, '#8f7826', x, 0, 9, h); speck(c, w, h, 1500, .04); }) });
  world.userData.soft = []; for (const o of faces2) { if (world.userData.soft.length > 1) break; if (world.userData.soft.some(q => Math.abs(q.i % W - o.i % W) + Math.abs(Math.floor(q.i / W) - Math.floor(o.i / W)) < 12)) continue;  o.x = (o.i % W + o.a * .5) * C; o.z = (Math.floor(o.i / W) + o.b * .5) * C; const p = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 2.6), stain); p.position.set(o.x - o.a * .015, 1.3, o.z - o.b * .015); p.rotation.y = FACING[o.k]; world.add(p); world.userData.soft.push(o); }
  world.userData.stain = stain;
  ghosts = (L.halls || HALLS).slice(1).slice(0, L.ghosts).map(([x, y], i) => {
    const m = makeGhost(); m.position.set(x * C, 0, y * C); world.add(m);
    return { m, cell: [x, y], next: [x, y], goal: null, last: null, flank: i % 2, seenAt: -Infinity, heardAt: -Infinity, tracedAt: -Infinity, notice: -Infinity, yell: -Infinity, doubt: 0, beam: -9, rushAt: -9, wait: 0, giggle: 0, laugh: 0, pause: 0, stun: 0, gaze: [0, 0], mode: 'wander', phase: 0, rage: 0, tick: -9 };
  });
  Object.assign(P, { x: SPAWN[0] * C, z: SPAWN[1] * C, yaw: Math.PI, pitch: -.04, ty: Math.PI, tp: 0, vx: 0, vz: 0, spd: 0, eye: 1.85, camD: 0, stam: 1, rest: 0, buzz: 0, fear: 0, phase: 0, noise: 0,
    running: false, tired: false, duck: false, crouch: false, hidden: false, locker: null, inside: 0, sprint: false, light: true, batt: 1, glare: 1, cold: 0, squat: 0, burstAt: -9, out: 0, blackout: L.sensor ? 1e9 : 45 + rnd(40), told: -9, hot: false, zero: null, drift: 14 });
  world.traverse(o => { if (o.isMesh) { o.receiveShadow = true; o.castShadow = !o.material.isMeshBasicMaterial && !o.material.transparent && !o.userData.flat; } });
  hero.rotation.y = Math.PI; now = 0; spoke = -9; Object.assign(boss, { wake: 6, meets: 0, held: false, stage: 0, tilt: 0, stretch: 0, next: null, click: 0, wait: 0 }); boss.m.visible = false;
}

/* ───────── 소리 ─────────
   Freesound CC0 녹음을 tools/sounds.sh로 가공한 파일. 소리를 못 받아도 게임은 그대로 진행된다 */
const LOOPS = { room: 'amb', hum: 'amb', bed: 'amb', tense: 'amb', chase: 'amb', breath: 'master' }, SHOTS = ['rasp', 'chair', 'scream', 'sting', 'chime', 'suck', 'crack', 'pen', 'shut', 'open', 'lift', 'thud', 'printer', 'flick', 'laugh', 'laugh2', 'ring', 'tick', 'snow'];
// 대사(src/voices). b_는 연구소장령, g_는 야근령
const LINES = [...['sit', 'pen', 'home', 'echo', 'good', 'next', 'wrong', 'late', 'end'].map(n => 'b_' + n), ...['where', 'notyet', 'here', 'found', 'together', 'who', 'light', 'come'].map(n => 'g_' + n)];
const fetched = url => fetch(url.href).then(r => r.arrayBuffer()).catch(() => null), raw = Object.fromEntries([...[...Object.keys(LOOPS), ...SHOTS].map(n => [n, fetched(new URL(`./sounds/${n}.mp3`, import.meta.url))]), ...LINES.map(n => [n, fetched(new URL(`./voices/${n}.mp3`, import.meta.url))])]), snd = {}, layer = {};
let ac, master, muff, amb, mon, hush, muted = false;
const volume = () => { if (!master) return; master.gain.value = muted ? 0 : .5 * opt.vol; amb.gain.value = opt.amb; mon.gain.value = opt.mon; };
function audio() {
  if (ac) return void ac.resume();
  try {
    ac = new (window.AudioContext || window.webkitAudioContext)(lite ? { sampleRate: 24000 } : {}); [master, amb, mon] = [0, 0, 0].map(() => ac.createGain()); volume(); { const c = ac.createDynamicsCompressor(); c.threshold.value = -14; c.ratio.value = 14; c.attack.value = .002; c.release.value = .18; const out = ac.createGain(); out.gain.value = .8; master.connect(c).connect(out).connect(ac.destination); }   // 비명과 추격음이 겹쳐도 찢어지지 않게
    muff = ac.createBiquadFilter(); muff.frequency.value = 20000; muff.connect(master); amb.connect(muff); mon.connect(muff);   // 캐비닛 안에서는 바깥 소리가 먹먹해진다
    hush = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const d = hush.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const hall = ac.createConvolver(), ir = ac.createBuffer(2, ac.sampleRate * 1.6, ac.sampleRate), wet = ac.createGain(); wet.gain.value = .3;   // 빈 복도의 울림
    for (const c of [0, 1]) { const a = ir.getChannelData(c); for (let i = 0; i < a.length; i++) a[i] = (Math.random() * 2 - 1) * (1 - i / a.length) ** 4; }
    hall.buffer = ir; mon.connect(hall).connect(wet).connect(muff);
    for (const n in raw) raw[n].then(b => ac.decodeAudioData(b)).then(b => { snd[n] = b; if (LOOPS[n]) layer[n] = loopOf(n, { amb, master }[LOOPS[n]]); if (n === 'lift' && state === 'play') sfx(n, .5); }).catch(() => {});
  } catch { ac = null; }
}
const tv = {};   // 가장 가까운 텔레비전의 지직거림
// 이름으로 소리 한 번. 매번 높이가 조금씩 달라 같은 소리로 들리지 않는다
function sfx(name, vol, out = master, rate = 1) {
  if (!snd[name]) return;
  const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = snd[name]; s.playbackRate.value = rate * (.94 + Math.random() * .12); g.gain.value = vol; s.connect(g).connect(out); s.start();
}
// 연구소장령의 말. 플레이어가 일찍 답하면 하던 말을 사그라뜨리고 받는다. 걸리는 시간(초)을 돌려준다
let talk; function say(name) {
  if (!ac || !snd[name]) { hushUp(); return 1; }
  let left = talk ? talk.over - ac.currentTime : 0; if (left < 0 || left > 1) { hushUp(); left = 0; }   // 앞말이 거의 끝났으면 마저 듣는다
  talk = ac.createBufferSource(); const g = talk.vol = ac.createGain(); g.gain.value = 1.5; talk.buffer = snd[name]; talk.connect(g).connect(master); talk.start(ac.currentTime + left); const len = talk.buffer.duration - .4 + left; talk.over = ac.currentTime + len; return len;   // 끝의 여운은 다음 장면에 걸친다
}
const hushUp = () => { if (talk) { talk.vol.gain.setTargetAtTime(0, ac.currentTime, .07); talk.stop(ac.currentTime + .5); } talk = null; };   // 뚝 끊지 않고 사그라들게
// 야근령의 말은 있는 방향에서 들린다
let spoke = -9; function speak(g, name) {
  if (now - spoke < 4 && now >= spoke) return; spoke = now; g.laugh = now + 1.6; if (g.pan) { g.pan.setPosition(g.m.position.x, 2, g.m.position.z); sfx(name, 2.4 + (g.dist || 0) / 4, g.pan); }
}
// 계속 도는 소리. 파일 양 끝 0.05초는 압축으로 뭉개져 빼고 돌린다
function loopOf(name, out) {
  const s = ac.createBufferSource(), g = ac.createGain(), b = snd[name]; s.buffer = b; s.loop = true; s.loopStart = .05; s.loopEnd = b.duration - .05; g.gain.value = 0; s.connect(g).connect(out); s.start(0, .05 + Math.random() * (b.duration - .1)); return { s, g, v: 0 };
}
function fade(l, v, k = .5) { if (l && l.v !== v && (Math.abs(l.v - v) > .01 || !v)) { l.v = v; l.g.gain.setTargetAtTime(v, ac.currentTime, k); } }
function speaker(x, y, z, out = mon, ref = 2.5) { const p = ac.createPanner(); p.panningModel = 'HRTF'; p.refDistance = ref; p.rolloffFactor = 1.5; p.setPosition(x, y, z); p.connect(out); return p; }
// 상황에 맞춰 층을 쌓는다: 탐색은 낮은 배경음, 수색은 긴장음, 추격은 추격음. 유령이 다가오면 형광등 소리부터 꺼진다
const deep = () => lv / (LEVELS.length - 1);   // 0 첫 층, 1 마지막 층
function mix() {
  if (!ac) return;
  const on = state === 'play', fear = on ? P.fear || 0 : 0, modes = on ? ghosts.map(g => g.mode) : [], hunted = modes.includes('chase'), inside = on && P.locker, quiet = (1 - fear) ** 2, zero = on && P.zero, mute = state === 'swap', lights = P.out > 0 || (L.dark && !zero) ? 0 : 1;
  fade(layer.room, mute ? 0 : .55 * (1 - (zero ? 1 : .7) * fear), mute ? .02 : .5); fade(layer.hum, mute ? 0 : (zero ? .6 : .16) * quiet * lights, mute ? .02 : .25); fade(layer.bed, on && !zero && !hunted ?   // 0층에는 음악이 없다. 귀를 채우던 형광등 소리가 줄어들면 가까이 온 것이다
    (.3 + .24 * deep()) * (1 - .5 * fear) : 0, 1.5);
  fade(layer.tense, state === 'haul' ? 1 : !on || zero || hunted ? 0 : modes.includes('search') ? .8 : modes.includes('stare') || modes.includes('stalk') ? 1 : fear * .55, .8); fade(layer.chase, hunted ? .75 : 0, hunted ? .15 : 1.2);
  fade(layer.breath, !on ? 0 : inside ? P.inside > 20 ? 1 : P.inside > 13 ? .5 : .2 : P.stam < .4 || fear > .75 ? .35 : 0, .3);
  layer.breath?.s.playbackRate.setTargetAtTime(inside && P.inside < 20 ? .85 : 1.15, ac.currentTime, .5); if (layer.bed) layer.bed.s.playbackRate.value = 1 - .2 * deep();   // 층이 내려갈수록 늘어진다
  const f = inside ? 750 : 20000; if (muff.f !== f) { muff.f = f; muff.frequency.setTargetAtTime(f, ac.currentTime, .08); }
  if (snd.snow && !tv.l) { tv.p = speaker(0, 1, 0, amb, 1.4); tv.l = loopOf('snow', tv.p); }
  if (tv.l) { const t = world.userData.tvs.map(([x, z]) => [Math.hypot(x - P.x, z - P.z), x, z]).sort((a, b) => a[0] - b[0])[0]; if (t) tv.p.setPosition(t[1], .8, t[2]); fade(tv.l, on && !zero && t && t[0] < 16 ? .7 : 0, .2); }
  if (!on || zero) for (const g of ghosts) fade(g.rasp, 0, .2); crew.hum(on && !zero);
  fade(boss.chair, on && boss.m.visible && now - boss.roll < .15 ? 1.6 : 0, .06);
}
// 잡음을 걸러 발소리를 만든다
function puff(freq, dur, vol, out = master, type = 'lowpass') {
  if (!ac) return;
  const t = ac.currentTime, s = ac.createBufferSource(), q = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = hush;
  q.type = type; q.frequency.value = freq * (.88 + Math.random() * .24);
  g.gain.setValueAtTime(.001, t); g.gain.linearRampToValueAtTime(vol, t + dur * .12); g.gain.exponentialRampToValueAtTime(.001, t + dur);
  s.connect(q).connect(g).connect(out); s.start(t, Math.random() * 1.5, dur);
}
// 야근령 소리는 있는 방향에서 들린다
function voice(g) {
  if (!ac) return;
  const p = g.m.position;
  g.pan ??= speaker(p.x, 2, p.z); if (!g.rasp && snd.rasp) g.rasp = loopOf('rasp', g.pan);
  if (g.mode === 'stalk' && now > g.giggle) {   // 웃음과 속삭임을 번갈아 낸다
    if (g.told = !g.told) { g.laugh = now + 4; g.giggle = now + 6.5; g.pan.setPosition(p.x, 2, p.z); sfx(Math.random() < .55 ? 'laugh' : 'laugh2', 2 + (g.dist || 0) / 5, g.pan); }
    else { g.giggle = now + 5 + Math.random() * 2; speak(g, any(['g_where', 'g_notyet', 'g_together', 'g_come', P.light ? 'g_light' : 'g_come'])); }
  }   // 멀어도 들리게
  const calmNow = g.mode !== 'chase', on = Math.sin(now * .9 + g.m.id) > (calmNow ? .1 : -.6);   // 막힌 숨이 끊겼다 이어진다
  fade(g.rasp, on ? calmNow ? 1.6 : 2.4 : .15, .15); g.rasp?.s.playbackRate.setTargetAtTime(calmNow ? .85 : 1.3, ac.currentTime, .2);
  g.pan.setPosition(p.x, 2, p.z);
}
function beep(f0, f1, dur, vol, type = 'sine', wait = 0, out = master) {
  if (!ac) return;
  const t = ac.currentTime + wait, o = ac.createOscillator(), g = ac.createGain(); o.type = type;
  o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dur); o.connect(g).connect(out); o.start(t); o.stop(t + dur);
}

/* ───────── 진행 상태와 저장 ───────── */
const P = {}; let state = 'menu', now = 0, total = 0, heart = 0, caughtBy, deadT = 0, toastT, escapes = 0;
/* ───────── 설정 ───────── */
const BINDS = { forward: ['앞으로', 'KeyW'], back: ['뒤로', 'KeyS'], left: ['왼쪽', 'KeyA'], right: ['오른쪽', 'KeyD'], run: ['달리기', 'ShiftLeft'], duck: ['앉기', 'KeyC'], use: ['숨기', 'KeyE'], light: ['손전등', 'KeyF'], burst: ['섬광', 'KeyQ'], map: ['지도', 'KeyM'], view: ['시점 전환', 'KeyV'], mute: ['소리 끄기', 'KeyN'], pause: ['일시정지', 'KeyP'] };
const QUALITY = { low: { res: .6, shadow: 0, far: 18, lights: 2 }, mid: { res: .85, shadow: 512, far: 26, lights: 3 }, high: { res: 1, shadow: 1024, far: 34, lights: 5 } };
const defaults = () => ({ lang, quality: matchMedia('(pointer:coarse)').matches ? 'low' : 'high', ...QUALITY[matchMedia('(pointer:coarse)').matches ? 'low' : 'high'], bright: 1, grain: true, fov: 72, bob: !calm, third: false, minimap: true, tips: true, fps: false,
  vol: 1, amb: 1, mon: 1, sens: 1, invert: false, runToggle: false, duckHold: false, keys: Object.fromEntries(Object.entries(BINDS).map(([k, v]) => [k, v[1]])) });
const opt = { ...defaults(), ...load('opt') }; opt.keys = { ...defaults().keys, ...opt.keys };
const pct = v => Math.round(v * 100) + '%';
// [값 이름, 표시 이름, 종류, 범위 또는 선택지, 표시 방법]
const ROWS = [['그래픽'],
  ['quality', '품질', 'pick', { low: '낮음', mid: '보통', high: '높음', custom: '직접 설정' }],
  ['res', '해상도', 'range', [.4, 1, .05], pct], ['shadow', '그림자', 'pick', { 0: '끔', 512: '보통', 1024: '높음' }], ['far', '가구 거리', 'range', [12, 40, 1], v => v + 'm'], ['lights', '조명 수', 'range', [1, 5, 1], v => T('{n}개', { n: v })],
  ['화면'], ['bright', '밝기', 'range', [.6, 1.8, .05], pct], ['fov', '시야각', 'range', [55, 95, 1], v => v + '°'], ['third', '3인칭 시점', 'check'], ['minimap', '미니맵', 'check'], ['tips', '단축키', 'check'], ['bob', '흔들림', 'check'], ['grain', '노이즈', 'check'], ['fps', 'FPS', 'check'],
  ['소리'], ['vol', '전체 음량', 'range', [0, 1.6, .05], pct], ['amb', '배경음', 'range', [0, 1.5, .05], pct], ['mon', '유령 소리', 'range', [0, 1.5, .05], pct],
  ['조작'], ['sens', '시점 감도', 'range', [.2, 3, .05], v => v.toFixed(2)], ['invert', '상하 반전', 'check'], ['runToggle', '달리기 고정', 'check'], ['duckHold', '누를 때만 앉기', 'check']];
const keyName = c => ({ ShiftLeft: 'Shift', ShiftRight: T('오른쪽 Shift'), ControlLeft: 'Ctrl', AltLeft: 'Alt', Space: 'Space', CapsLock: 'Caps' }[c] || c.replace(/^(Key|Digit)/, ''));
function applyOpts() {
  save('opt', opt); volume();
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75) * opt.res); renderer.toneMappingExposure = 1.7 * opt.bright;
  torch.castShadow = opt.shadow > 0;
  if (opt.shadow && torch.shadow.mapSize.x !== opt.shadow) { torch.shadow.mapSize.set(opt.shadow, opt.shadow); torch.shadow.map?.dispose(); torch.shadow.map = null; }
  pool.forEach((l, i) => l.visible = i < opt.lights); guide.visible = opt.lights > 0;
  $('grain').hidden = !opt.grain; $('fps').hidden = !opt.fps; $('tips').hidden = !opt.tips; $('map').hidden = !opt.minimap && !$('map').classList.contains('big');
  for (const e of document.querySelectorAll('[data-k]')) e.textContent = keyName(opt.keys[e.dataset.k]);
}
let waiting;   // 새 키를 기다리는 동작 이름
function drawOpts() {
  const box = $('rows'), at = document.activeElement?.id; box.textContent = ''; let into = box;
  const el = (tag, props, parent) => parent.appendChild(Object.assign(document.createElement(tag), props));
  const row = (name, id) => { const r = el('div', { className: 'row' }, into); el('label', { textContent: name, htmlFor: id }, r); return r; };
  for (const [key, name, kind, range, fmt] of ROWS) {
    if (touch && ['tips', 'runToggle', 'duckHold'].includes(key)) continue;   // 키보드에만 해당
    if (!name) { el('h3', { textContent: T(key) }, box); continue; }
    const id = 'o-' + key, r = row(T(name), id), set = v => { opt[key] = v; if (key === 'quality') Object.assign(opt, QUALITY[v]); else if (key in QUALITY.low) opt.quality = 'custom'; applyOpts(); };
    if (kind === 'check') { const e = el('input', { id, type: 'checkbox', checked: opt[key] }, r); e.onchange = () => set(e.checked); }
    else if (kind === 'pick') { const e = el('select', { id }, r); for (const [v, t] of Object.entries(range)) el('option', { value: v, textContent: T(t) }, e); e.value = opt[key]; e.onchange = () => { set(key === 'shadow' ? +e.value : e.value); drawOpts(); }; }
    else { const e = el('input', { id, type: 'range', min: range[0], max: range[1], step: range[2] }, r), o = el('output', { textContent: fmt(opt[key]) }, r); e.value = opt[key]; e.oninput = () => { set(+e.value); o.textContent = fmt(+e.value); $('o-quality').value = opt.quality; }; }
  }
  into = el('div', { className: 'keys' }, box); el('h3', { textContent: T('키') }, into);
  for (const [k, [name]] of Object.entries(BINDS)) el('button', { id: 'k-' + k, textContent: waiting === k ? '…' : keyName(opt.keys[k]), onclick: () => { waiting = k; drawOpts(); } }, row(T(name), 'k-' + k));
  if (at) $(at)?.focus();
}
$('bOpts').onclick = () => { waiting = null; drawOpts(); $('opts').showModal(); };
$('oClose').onclick = () => $('opts').close(); $('opts').onclose = () => { waiting = null; };
$('oReset').onclick = () => { waiting = null; Object.assign(opt, defaults()); applyOpts(); drawOpts(); };
$('oFull').hidden = !document.fullscreenEnabled; $('oFull').onclick = () => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(() => {});
$('opts').addEventListener('keydown', e => {
  if (!waiting) return;
  e.preventDefault(); e.stopPropagation(); const mine = opt.keys[waiting];
  if (/^(Arrow|Meta|Tab|F\d)/.test(e.code) || !e.code) return;                    // 방향키는 늘 이동·시점용
  if (e.code !== 'Escape') { for (const k in opt.keys) if (opt.keys[k] === e.code) opt.keys[k] = mine; opt.keys[waiting] = e.code; applyOpts(); }   // 이미 쓰는 키면 서로 맞바꾼다
  waiting = null; drawOpts();
}, true); let nearest = [];
const clock = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
function toast(s, ms = 3500) { $('toast').textContent = T(s); $('toast').style.opacity = 1; clearTimeout(toastT); toastT = setTimeout(() => $('toast').style.opacity = 0, ms); }
function hud() { $('floor').textContent = T(L.name); const c = $('cards'); c.setAttribute('role', 'img'); c.setAttribute('aria-label', T('키카드 {a} / {b}', { a: got, b: L.cards })); c.replaceChildren(...Array.from({ length: L.cards }, (_, i) => Object.assign(document.createElement('i'), { className: i < got ? 'on' : '' }))); }
function show(next, title, msg, btn, fresh) {
  state = next; $('panel').hidden = false; $('hud').hidden = $('quiz').hidden = true; $('ttl').textContent = T(title); $('msg').textContent = T(msg);
  $('go').textContent = T(btn); $('fresh').hidden = !fresh; $('bLang').hidden = next !== 'won';   // 언어를 바꾸면 새로 불러오므로 층 도중에는 감춘다
  shelf(); $('dread').style.opacity = 0; keys.clear(); stick = look = null; drawStick(); if (next === 'paused') ac?.suspend(); document.exitPointerLock?.(); $('go').focus();
}
function play() { state = 'play'; $('scare').style.opacity = 0; $('quiz').hidden = true; $('panel').hidden = true; $('panel').querySelector('small').hidden = true; $('hud').hidden = false; document.activeElement?.blur(); hud(); audio(); lock(); }
async function lock() {
  if (matchMedia('(pointer:coarse)').matches || document.pointerLockElement) return;
  const v = $('view');
  try { await v.requestPointerLock({ unadjustedMovement: true }); }        // 운영체제 마우스 가속을 끈 입력
  catch { try { await v.requestPointerLock(); } catch { if (state === 'play') toast('화면을 클릭하세요'); } }
}
function pause() { if (state === 'play') show('paused', '멈춤', '', '계속', true); }
let passed;   // 0층을 이미 지나온 층
function begin(n, t) {
  total = t; if (!n) escapes = 0; reports.settle(Infinity); snap = null; build(n); play(); if (L.gate && passed !== n) slip(); else title(L.name); sfx('lift', .5); if (touch && !load('ran')) { save('ran', 1); toast('스틱을 끝까지 밀면 달립니다', 6000); }
}
function title(a, b = '') { const c = $('card'); c.firstChild.textContent = T(a); c.lastChild.textContent = T(b); c.animate([{ opacity: 1 }, { opacity: 1, offset: .65 }, { opacity: 0 }], 2600); }
function cleared() {
  if (lv < LEVELS.length - 1) { save('run', { lv: lv + 1, total }); begin(lv + 1, total); return; }
  beep(300, 900, .5, .3, 'triangle'); const best = load('best8'), record = !best || total < best; if (record) save('best8', total); save('run', null);
  build(0); show('won', '퇴근', clock(total) + (record ? T(' 최고 기록') : '') + (escapes ? T(' · 따돌린 횟수 {n}', { n: escapes }) : ''), '다시');
}

/* ───────── 입력 ───────── */
const keys = new Set(); let stick, look;
const turn = (dx, dy, k) => { k *= opt.sens; P.yaw -= dx * k; P.pitch = Math.max(-1.35, Math.min(1.35, P.pitch - (opt.invert ? -dy : dy) * k)); };
const phoneNear = () => phones.find(o => now > o.ready && Math.hypot(o.x * C - P.x, o.y * C - P.z) < 1.9);
const lockerNear = () => lockers.find(l => Math.hypot(l.px - P.x, l.pz - P.z) < 1.8);
function use() {   // 캐비닛에 들어가거나 나온다
  if (P.work) return void (P.work = null);
  const l = P.locker || lockerNear(), w = !l && crew.workNear(), o = !l && !w && phoneNear(); if (w) return crew.sit(w); if (o) { o.at = now + 2.5; o.till = now + 14; o.ready = now + 75; beep(1200, 1200, .05, .15, 'square'); toast('곧 울린다. 튀자'); }   // 걸어 두고 자리를 뜬다
  if (!l) return;
  sfx(P.locker ? 'open' : 'shut', .5);
  P.vx = P.vz = P.spd = P.inside = 0; P.duck = P.crouch = false;
  if (P.locker) { P.locker = null; P.hidden = false; P.x = l.x * C - l.dx * .2; P.z = l.y * C - l.dy * .2; return; }
  P.locker = l; P.x = l.px; P.z = l.pz; P.pitch = 0;
  const out = Math.atan2(l.dx, l.dy); P.yaw = P.ty = P.out0 = out + Math.PI * 2 * Math.round((P.yaw - out) / Math.PI / 2);
}
const duck = () => P.duck = !P.locker && !P.crouch, flash = () => { P.light = !P.light; beep(P.light ? 1500 : 900, 500, .03, .15, 'square'); };
const BURST = .3;   // 섬광 한 번에 쓰는 건전지
function burst() {   // 정면 11m 안에서 얼굴을 보고 있는 야근령의 눈을 멀게 한다
  if (P.locker || P.hidden || now - P.burstAt < 1.2) return;
  if (P.batt < BURST) { beep(300, 200, .08, .15, 'square'); return; }
  P.batt -= BURST; P.burstAt = now; puff(5200, .16, .9, master, 'highpass'); beep(2600, 700, .22, .22);
  const fx = -Math.sin(P.yaw), fz = -Math.cos(P.yaw); let hit = false;
  for (const g of ghosts) {
    const x = g.m.position.x - P.x, z = g.m.position.z - P.z, d = Math.hypot(x, z);
    if (d < 11 && x * fx + z * fz > d * .8 && sees(P.x, P.z, g.m.position.x, g.m.position.z)) { hit = true; g.stun = now + 4; g.seenAt = g.heardAt = g.tracedAt = g.notice = -Infinity; g.next = null; voice(g); sfx('scream', 1.6, g.pan, 1.3); }
  }
  crew.burst((x, z, far) => { const a = x - P.x, b = z - P.z, d = Math.hypot(a, b); return d < far && a * fx + b * fz > d * .7 && sees(P.x, P.z, x, z); });
  { const x = boss.m.position.x - P.x, z = boss.m.position.z - P.z, d = Math.hypot(x, z); if (boss.m.visible && d < 11 && x * fx + z * fz > d * .8 && sees(P.x, P.z, P.x + x, P.z + z)) { boss.m.visible = false; boss.wake = now + 25 + rnd(15); } }
  if (hit) P.cold = now + 8;
}
function drawStick() { const e = $('stick'), k = stick ? Math.min(1, 1.3 / (Math.hypot(stick.dx, stick.dy) || 1)) : 0; e.classList.toggle('held', !!stick); e.style.left = stick ? stick.x + 'px' : ''; e.style.top = stick ? stick.y + 'px' : ''; e.firstChild.style.transform = stick ? `translate(${stick.dx * k * 50}px,${stick.dy * k * 50}px)` : ''; }
$('go').onclick = () => { if (state === 'paused') return play(); if (state === 'over') return begin(lv, total); if (state === 'lost') return location.reload(); wide(); const r = state === 'menu' && load('run'); const on = () => begin(r.lv, +r.total || 0); r && LEVELS[r.lv] ? me ? on() : enter(on) : hired(); };
$('fresh').onclick = () => enter(() => { save('run', null); work(); });   // 사원증 창을 취소하면 기록이 남도록 출근을 누른 뒤에 지운다
// 첫 출근 때는 전임자의 인수인계서부터 읽는다. 그 뒤로는 메뉴에서 다시 볼 수 있다. 보고서도 같은 종이를 쓴다
let sheets = [], sheet = 0, after = null;
const leaf = n => { sheet = n; const last = n === sheets.length - 1; for (const s of $('memo').querySelectorAll('section')) s.hidden = s !== sheets[n]; $('memo').querySelector('output').textContent = sheets.length > 1 ? `${n + 1} / ${sheets.length}` : ''; $('mNext').textContent = T(last ? after ? '출근' : '닫기' : '다음'); $('mSkip').textContent = T(after ? '건너뛰기' : '이전'); $('mSkip').hidden = after ? last : !n; $('memo').scrollTop = 0; };
const spread = (list, n, name, by) => { sheets = list; const [b, s] = $('memo').querySelector('header').children; b.textContent = T(name); s.textContent = T(me ? by : '받는 사람: 후임', { n: me }); $('memo').setAttribute('aria-label', T(name)); leaf(n); $('memo').showModal(); };
const read = then => { after = then; spread([$('how')], 0, '업무 인수인계서', '받는 사람: {n}'); }, signed = () => { $('memo').close(); if (after) { save('read', 1); after(); } }, work = () => load('read') ? begin(0, 0) : read(() => begin(0, 0));
const known = () => Object.keys(reports.all).filter(id => CASES[id]), shelf = () => { const n = known().length; $('bCase').hidden = !n; $('bCase').textContent = T('보고서') + ' ' + n; };
function cases() {   // 마주친 순서대로 묶고, 마지막 장부터 편다. 겪기 전에는 층만 보인다
  const el = (tag, set, ...kids) => { const e = Object.assign(document.createElement(tag), set); e.append(...kids); return e; };
  const list = known().map(id => { const { at, ok, pic } = reports.all[id], [name, saw, how] = CASES[id].map(s => T(s[0])), title = ok ? name : T('미확인'); return el('section', {},
    el('figure', {}, el('img', { alt: title, src: ok && pic || 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7' }), el('figcaption', { textContent: T(at) })), el('div', {}, el('h2', { textContent: title }), el('p', ok ? { textContent: saw } : { className: 'cut', ariaHidden: true }), el('ul', {}, ...(ok ? [el('li', { innerHTML: how })] : [el('li', { className: 'cut', ariaLabel: title }), el('li', { className: 'cut', ariaHidden: true })])))); });
  $('cases').replaceChildren(...list); after = null; spread(list, list.length - 1, '보고서', '작성자: {n}');
}
shelf();
/* 사원증: 시작할 때마다 이름을 적고 사람을 고른다(지난 것이 남아 있다). 이 브라우저에만 남고, 목에 건 사원증과 인수인계서, 야근 결재에 찍힌다 */
let me = String(load('name') || '').slice(0, 12), signIn;
const wear = () => { for (const m of [hero, echo.m]) m.userData.badge(me, $('bdPic')); };
const enter = then => { signIn = then; $('bdName').value = me; form.who.value = who; $('bdGo').textContent = T(load('read') || then !== work ? '출근' : '다음'); $('badge').showModal(); $('bdName').select(); }, hired = () => enter(work);
const form = $('badge').querySelector('form'), mug = () => { $('bdPic').src = `./src/memo/photo-${who}.webp`; };   // 사진을 다 받으면 onload가 목에 건 사원증도 다시 찍는다
form.onchange = e => { if (e.target.name !== 'who') return; const from = [hero, echo.m]; who = form.who.value; hero = actor(); echo.m = actor(true); from.forEach((m, i) => { const to = [hero, echo.m][i]; to.position.copy(m.position); to.rotation.copy(m.rotation); to.visible = m.visible; if (m !== to) scene.remove(m); }); mug(); };
form.who.value = who; mug();
form.onsubmit = () => { save('who', who); save('name', me = $('bdName').value.trim()); wear(); signIn(); };
$('bdPic').onload = wear; wear(); document.fonts?.ready.then(wear);
$('bMemo').onclick = () => read(null); $('bCase').onclick = cases; $('memo').onclick = e => { if (e.target === $('memo') && !after) signed(); }; $('mSkip').onclick = () => after ? signed() : leaf(sheet - 1); $('mNext').onclick = () => sheet < sheets.length - 1 ? leaf(sheet + 1) : signed();
const bigMap = () => { $('map').classList.toggle('big'); applyOpts(); drawMap(); }, view = () => { opt.third = !opt.third; save('opt', opt); };
/* 터치: 스틱을 잡은 채 다른 손가락으로 누르면 click이 오지 않아 pointerdown으로 받는다. 키보드나 화면 낭독기의 click(detail 0)도 받는다 */
let touch; const useTouch = v => { if (touch !== v) document.body.classList.toggle('touch', touch = v); }; useTouch(matchMedia('(pointer:coarse)').matches);
addEventListener('pointerdown', e => useTouch(e.pointerType === 'touch'), true);
for (const [id, run] of [['bAct', () => P.locker || (!P.hidden && (P.work || lockerNear() || crew.workNear() || phoneNear())) ? use() : duck()], ['bLight', flash], ['bBurst', burst], ['bPause', pause]]) {
  const b = $(id); b.onpointerdown = e => { e.preventDefault(); b.classList.add('down'); navigator.vibrate?.(12); run(); }; b.onclick = e => { if (!e.detail) run(); };
  b.onpointerup = b.onpointercancel = b.onlostpointercapture = () => b.classList.remove('down');
}
$('map').onpointerdown = bigMap;   // 미니맵을 누르면 커지고, 다시 누르면 작아진다
// 휴대폰은 시작할 때 전체 화면 가로로 바꾼다. 지원하지 않는 기기(아이폰)는 그대로 진행한다
const wide = () => { if (touch && !document.fullscreenElement) document.documentElement.requestFullscreen?.({ navigationUI: 'hide' }).then(() => screen.orientation.lock('landscape')).catch(() => {}); };
// 화면 가운데 안내(키보드)와 상황 버튼(터치)을 함께 바꾼다
function cue() {
  const near = !P.locker && !P.hidden && lockerNear(), job = !P.locker && !P.hidden && !P.work && !near && crew.workNear(), call = !P.locker && !P.hidden && !near && !job && !P.work && phoneNear(), desk = !P.zero && !P.locker && !P.crouch && !near && !call && !job && !P.work && touches(P.x, P.z, .75, v => UNDER[v] ? standing(v) : NONE), b = $('bAct'), can = P.batt >= BURST && !P.locker && !P.hidden;
  $('pose').textContent = P.locker ? keyName(opt.keys.use) + ' ' + T('나가기') : P.work ? keyName(opt.keys.use) + ' ' + T('일어서기') : job ? keyName(opt.keys.use) + ' ' + T('일하기') : P.crouch ? '' : near ? keyName(opt.keys.use) + ' ' + T('숨기') : call ? keyName(opt.keys.use) + ' ' + T('전화 울리기') : desk ? keyName(opt.keys.duck) + ' ' + T('앉기') : '';
  const [icon, word] = P.locker ? ['out', '나가기'] : P.work ? ['stand', '일어서기'] : near ? ['hide', '숨기'] : job ? ['duck', '일하기'] : call ? ['ring', '울리기'] : P.crouch ? ['stand', '일어서기'] : ['duck', '앉기'];
  if (b.lastChild.textContent !== T(word)) { b.lastChild.textContent = T(word); b.querySelector('use').setAttribute('href', '#i-' + icon); }
  b.classList.toggle('hot', !!(near || call || job || desk)); $('bLight').classList.toggle('on', P.light && P.batt > 0);
  $('bBurst').classList.toggle('off', !can); $('bBurst').classList.toggle('low', P.batt < BURST); $('bBurst').classList.toggle('hot', can && ghosts.some(g => g.dist < 11 && ['chase', 'stare', 'stalk'].includes(g.mode))); $('bBurst').style.setProperty('--v', P.batt);
  $('stick').style.setProperty('--v', P.stam); $('stick').classList.toggle('tired', P.tired); $('stick').classList.toggle('run', P.running);
}
addEventListener('keydown', e => {
  if (state === 'quiz' && /^(Digit|Numpad)[123]$/.test(e.code)) return answer(+e.code.at(-1) - 1);
  if (state !== 'play') return;
  if (/^(Arrow|Space|Tab)/.test(e.code)) e.preventDefault();
  keys.add(e.code); if (e.repeat) return;
  const is = k => e.code === opt.keys[k];
  if (is('map')) bigMap(); if (is('view')) view(); if (is('duck')) opt.duckHold ? P.duck = !P.locker : duck(); if (is('use')) use(); if (is('light')) flash(); if (is('burst')) burst(); if (is('run')) P.sprint = !P.sprint; if (is('pause') || e.code === 'Escape') pause();
  if (is('mute')) { muted = !muted; volume(); toast(muted ? '소리 끔' : '소리 켬'); }
});
addEventListener('keyup', e => { keys.delete(e.code); if (opt.duckHold && e.code === opt.keys.duck) P.duck = false; });
addEventListener('blur', pause);
addEventListener('pointermove', e => { gazeAt = [e.clientX / innerWidth - .5, e.clientY / innerHeight - .5]; });   // 회의실에서는 커서 쪽을 본다
document.addEventListener('visibilitychange', () => document.hidden && pause());
document.addEventListener('pointerlockchange', () => { if (!document.pointerLockElement) pause(); });
document.addEventListener('mousemove', e => { if (document.pointerLockElement && state === 'play' && Math.abs(e.movementX) + Math.abs(e.movementY) < 500) turn(e.movementX, e.movementY, .0024); });
$('view').addEventListener('pointerdown', e => {
  if (state !== 'play') return;
  if (e.pointerType === 'mouse') lock(); else $('view').setPointerCapture(e.pointerId);
  const o = { id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, dy: 0 };
  if (e.pointerType !== 'mouse' && e.clientX < innerWidth / 2) { stick = o; drawStick(); } else look = o;
});
$('view').addEventListener('pointermove', e => {
  if (stick?.id === e.pointerId) { stick.dx = (e.clientX - stick.x) / 60; stick.dy = (e.clientY - stick.y) / 60; drawStick(); }
  else if (look?.id === e.pointerId && !document.pointerLockElement) { turn(e.clientX - look.x, e.clientY - look.y, .005); look.x = e.clientX; look.y = e.clientY; }
});
for (const n of ['pointerup', 'pointercancel']) $('view').addEventListener(n, e => { if (stick?.id === e.pointerId) { stick = null; drawStick(); } if (look?.id === e.pointerId) look = null; });

/* ───────── 매 프레임 ───────── */
const cellOf = v => Math.round(v / C);
/* 가구의 실제 크기 [x0, z0, x1, z1](칸 중심 기준 m). 없는 종류는 칸 전체가 막힌다 */
const FULL = [[-1.5, -1.5, 1.5, 1.5]], NONE = [], R = .38;
const SOLID = { [DESK]: [[-1, -.48, 1, .48]], [MEET]: [[-1.4, -.65, 1.4, .65]], [TREE]: [[-.2, -.2, .2, .2]],
  // 벽에 붙는 가구는 등이 북쪽일 때의 모양이다. 실제 방향으로 돌린 것이 spun
  [SHELF]: [[-1.47, -1.5, 1.47, -1.14]], [COPIER]: [[-.83, -1.5, .66, -.75]], [FRIDGE]: [[-.64, -1.5, .64, -.75]], [SOFA]: [[-.9, -1.5, .9, -.66], [-.5, -.23, .5, .27]], [WATER]: [[-.2, -1.5, .25, -1.05]], [VENDING]: [[-.52, -1.5, .52, -.62]], [BOXES]: [[-.8, -1.5, .9, -.85]],
  [CUBE]: [[-1.5, -.85, 1.5, .85]], [PLANT]: [[-.35, -.35, .35, .35]], [BENCH]: [[-1.05, -.98, 1.05, .98]], [STALL]: [[-1.5, -1.5, 1.5, 0]], [LOCKER]: [[-.6, -1.5, .6, -.6]], [LOCKER + 1]: [[-.6, .6, .6, 1.5]], [LOCKER + 2]: [[-1.5, -.6, -.6, .6]], [LOCKER + 3]: [[.6, -.6, 1.5, .6]],
  [SINK]: [[-1.5, -1.5, 1.5, -.9]], [BOOTH]: NONE, [THING]: [[-.6, -.6, .6, .6]], [HULK]: [[-.6, -.6, .6, .6]], [CAR]: [[-.9, -.7, .9, 1.5]], [CAR + 1]: [[-.9, -1.5, .9, .7]], [PILLAR]: [[-.45, -.45, .45, .45]] };
// 앉으면 책상 상판 밑으로 들어갈 수 있고 칸막이만 막는다
const UNDER = { [DESK]: [[-1, -.48, -.52, .48], [.52, -.48, 1, .48], [-1, -.48, 1, -.4]], [MEET]: [[-1.02, -.5, -.88, .5], [.88, -.5, 1.02, .5]], [CUBE]: [[-1.5, -.03, 1.5, .03], [-1.5, -.85, -1.44, .85], [-.03, -.85, .03, .85], [1.44, -.85, 1.5, .85]] };
const LOW = new Set([DESK, MEET, CUBE, BENCH, COPIER, SOFA, WATER, BOXES, SINK, PLANT, BOOTH, THING, CAR, CAR + 1]);
const standing = (v, i) => spun[i] || SOLID[v] || panes[i] || FULL, ducking = (v, i) => UNDER[v] || standing(v, i), tall = (v, i) => LOW.has(v) ? NONE : standing(v, i);
const opaque = (v, i) => v === GLASS || v === WINDOW ? NONE : !LOW.has(v) ? standing(v, i) : P.hidden ? ducking(v, i) : P.crouch ? standing(v, i) : NONE;
// 반지름 r인 원을 막힌 상자 밖으로 밀어낸다. 닿았으면 true
function push(p, r, shape) {
  let hit = false; if (P.zero) { for (const b of nowhere.boxes(p.x, p.z, r)) hit = shove(p, r, ...b) || hit; return hit; }
  for (let cy = cellOf(p.z - r); cy <= cellOf(p.z + r); cy++) for (let cx = cellOf(p.x - r); cx <= cellOf(p.x + r); cx++) {
    const i = idx(cx, cy), v = map[i]; if (!v) continue;
    for (const [a, b, c, d] of shape(v, i)) hit = shove(p, r, cx * C + a, cy * C + b, cx * C + c, cy * C + d) || hit;
  }
  return hit;
}
function shove(p, r, x0, z0, x1, z1) {
  const dx = p.x - Math.max(x0, Math.min(x1, p.x)), dz = p.z - Math.max(z0, Math.min(z1, p.z)), q = Math.hypot(dx, dz);
  if (q >= r) return false;
  if (q > 1e-6) { p.x += dx / q * (r - q); p.z += dz / q * (r - q); return true; }
  const out = [p.x - x0, x1 - p.x, p.z - z0, z1 - p.z], m = Math.min(...out), k = out.indexOf(m);   // 중심이 안에 있으면 가까운 면으로
  if (k < 2) p.x += (k ? 1 : -1) * (m + r); else p.z += (k > 2 ? 1 : -1) * (m + r);
  return true;
}
const touches = (x, z, r, shape) => push({ x, z }, r, shape);
function sees(ax, az, bx, bz) {
  const n = Math.ceil(Math.hypot(bx - ax, bz - az) / .3);
  for (let i = 1; i < n; i++) if (touches(ax + (bx - ax) * i / n, az + (bz - az) * i / n, .1, opaque)) return false;
  return true;
}
const ease = (rate, dt) => 1 - Math.exp(-rate * dt);
function bars() { $('stam').style.opacity = P.stam > .98 && P.batt > .5 ? .35 : .9; $('bar').style.width = P.stam * 100 + '%'; $('batt').style.width = P.batt * 100 + '%'; $('batt').style.opacity = P.light && !P.locker ? 1 : .35; $('stam').classList.toggle('tired', P.tired && P.stam < .25); }
// 캐비닛 안: 문틈으로 내다보기만 한다. 20초가 넘으면 숨소리가 새어 나가 오래 버틸 수 없다
function hideInside(dt) {
  P.inside += dt; P.hidden = true; P.running = P.crouch = P.duck = false; P.spd = P.vx = P.vz = 0;
  P.yaw = Math.max(P.out0 - .8, Math.min(P.out0 + .8, P.yaw)); P.pitch = Math.max(-.5, Math.min(.5, P.pitch));
  P.stam = Math.min(1, P.stam + .2 * dt); P.noise = P.inside > 20 ? 15 : 0;
  hero.position.set(P.x, 0, P.z); bars(); cue();
}
const footfall = (hard, vol, out) => { puff(hard ? 900 : 380, hard ? .09 : .13, vol, out); beep(hard ? 120 : 85, 45, .08, vol * .4, 'triangle', 0, out); if (P.zero) puff(1500, .19, vol * .3, out, 'bandpass'); };   // 0층의 카펫은 젖어 있다
function movePlayer(dt) {
  if (P.locker) return hideInside(dt);
  const k = (...a) => a.some(c => keys.has(c)) ? 1 : 0;
  if (P.work) { if (stick || k(opt.keys.forward, opt.keys.back, opt.keys.left, opt.keys.right)) P.work = null; else { crew.toil(dt); hero.position.set(P.x, 0, P.z); bars(); return cue(); } }   // 움직이면 일어난다
  P.yaw += (k('ArrowLeft') - k('ArrowRight')) * 2.4 * opt.sens * dt;
  const b = opt.keys; let f = k(b.forward, 'ArrowUp') - k(b.back, 'ArrowDown'), s = k(b.right) - k(b.left), run = opt.runToggle ? P.sprint : k(b.run);
  if (stick) { f = -stick.dy; s = stick.dx; run = Math.hypot(f, s) > 1.15; }
  const len = Math.hypot(f, s), go = len > .15; if (len > 1) { f /= len; s /= len; } if (!go) { f = s = 0; if (!k(b.run)) P.sprint = false; }
  if (run && go) P.duck = false;                                             // 달리면 일어난다
  P.hidden = P.crouch && touches(P.x, P.z, .1, standing);                    // 몸이 책상 밑에 들어가야 숨은 것
  P.crouch = P.duck || (P.crouch && touches(P.x, P.z, R - .03, standing));   // 머리 위에 책상이 있으면 일어설 수 없다
  P.buzz = Math.max(0, P.buzz - dt);
  P.tired = P.stam <= 0 || (P.tired && P.stam < .25);
  P.running = !!(go && run && !P.tired && !P.crouch && f > -.3);
  P.rest = P.running ? .6 : P.rest - dt;                                     // 멈춘 뒤 0.6초부터 회복
  P.stam = Math.max(0, Math.min(1, P.stam + (P.running ? (P.buzz ? 0 : -.14) : P.rest > 0 ? 0 : P.spd < 1 ? .28 : .18) * dt));
  const v = P.running ? 7.2 : P.crouch ? 2.2 : f < 0 ? 3.6 : 4.4, sn = Math.sin(P.yaw), cs = Math.cos(P.yaw), a = ease(go ? 12 : 16, dt);
  P.vx += ((-sn * f + cs * s) * v - P.vx) * a; P.vz += ((-cs * f - sn * s) * v - P.vz) * a;
  const ox = P.x, oz = P.z, shape = P.crouch ? ducking : standing;
  P.x += P.vx * dt; P.z += P.vz * dt; push(P, R, shape); push(P, R, shape);
  P.vx = (P.x - ox) / dt; P.vz = (P.z - oz) / dt; P.spd = Math.hypot(P.vx, P.vz);   // 벽에 막힌 만큼 속도도 줄어 미끄러지듯 움직인다
  P.noise = P.crouch || P.spd < 1 ? 0 : P.running ? 15 : 5;                  // 발소리가 들리는 거리(m)
  const was = Math.floor(P.phase / Math.PI); P.phase += P.spd * dt * 2.15;
  if (Math.floor(P.phase / Math.PI) !== was) {
    const hard = !P.zero && L.plan && floor11(cellOf(P.x), cellOf(P.z)), vol = P.running ? .8 : P.crouch ? .1 : .38;
    footfall(hard, vol);
  }
  { const t = (P.spd > .5 ? Math.atan2(-P.vx, -P.vz) : P.yaw) - hero.rotation.y; hero.rotation.y += Math.atan2(Math.sin(t), Math.cos(t)) * ease(12, dt); }
  hero.position.set(P.x, 0, P.z); P.squat += ((P.crouch ? 1 : 0) - P.squat) * ease(12, dt); hero.userData.lens.color.setHex(P.light && P.batt > 0 ? 0xfff1cf : 0x22211f); pose(hero, { phase: P.phase, amp: Math.min(1, P.spd * .14), crouch: P.squat, pitch: P.pitch, breath: Math.sin(now * 1.6) });
  if (P.light) P.batt = Math.max(0, P.batt - dt / 200);
  bars(); cue();
  const cx = cellOf(P.x), cy = cellOf(P.z);
  for (let y = Math.max(0, cy - 3); y <= Math.min(H - 1, cy + 3); y++) for (let x = Math.max(0, cx - 3); x <= Math.min(W - 1, cx + 3); x++) seen[idx(x, y)] = 1;
}
// 가리는 것이 없으면 아무리 멀어도 들킨다. 손전등을 끄거나 앉아야 짧아지고, 쫓는 중이 아니면 등 뒤는 바로 곁만 느낀다
function ghostSees(g, dist) {
  const p = g.m.position, a = g.m.rotation.y, front = (-Math.sin(a) * (P.x - p.x) - Math.cos(a) * (P.z - p.z)) / (dist || 1), on = P.light && P.batt > 0, hot = ['chase', 'stalk', 'stare'].includes(g.mode);
  if (P.safe || (P.hidden && !(g.mode === 'chase' && dist < 6))) return false;
  const lit = on || L.lit || P.work || (L.sensor && P.spd > 1 && !P.crouch), range = P.crouch ? lit ? 16 : 9 : lit ? 60 : 18;   // 센서등은 움직이는 나를 비춘다
  return dist < (hot || front > .25 ? range : 3) && sees(p.x, p.z, P.x, P.z);
}
// 손전등 빛이 야근령을 비추거나 그 눈앞의 벽에 닿았는가
function beamOn(g, dist) {
  if (!P.light || P.batt <= 0 || P.locker || P.hidden || L.lit || now < P.cold) return false;
  const p = g.m.position, fx = -Math.sin(P.yaw), fz = -Math.cos(P.yaw); if (dist < 45 && fx * (p.x - P.x) + fz * (p.z - P.z) > dist * .96 && sees(P.x, P.z, p.x, p.z)) return true;
  let r = 1; while (r < 14 && !touches(P.x + fx * r, P.z + fz * r, .05, opaque)) r += .4; r -= .5;
  const x = P.x + fx * r, z = P.z + fz * r, d = Math.hypot(x - p.x, z - p.z), a = g.m.rotation.y; return d < 9 && -Math.sin(a) * (x - p.x) - Math.cos(a) * (z - p.z) > d * .3 && sees(p.x, p.z, x, z);
}
const nearCell = (x, y, n) => { for (let t = 0; t < 12; t++) { const a = x + rnd(n * 2 + 1) - n, b = y + rnd(n * 2 + 1) - n; if (a > 0 && b > 0 && a < W && b < H && map[idx(a, b)] === OPEN) return [a, b]; } };
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), clamp = (v, m) => Math.max(-m, Math.min(m, v));
// 곧장 걸어갈 수 있는가. 코앞에서는 가구를 넘어오고 벽만 막는다
function clear(a, b, dist) {
  const shape = dist < 3.2 ? (v, i) => SOLID[v] ? NONE : standing(v, i) : standing, n = Math.ceil(dist / .3);
  for (let i = 1; i < n; i++) if (touches(a.x + (b.x - a.x) * i / n, a.z + (b.z - a.z) * i / n, .25, shape)) return false;
  return true;
}
// 유리 칸은 판의 양쪽으로 나뉜다. 길찾기에는 같은 편에 있는 가장 가까운 바닥 칸을 쓴다
function side(p) {
  const x = cellOf(p.x), y = cellOf(p.z); let best = [x, y], near = Infinity; if (!panes[idx(x, y)]) return best;
  for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) {
    const at = { x: (x + a) * C, z: (y + b) * C }, d = Math.hypot(at.x - p.x, at.z - p.z);
    if (map[idx(x + a, y + b)] === OPEN && d < near && clear(p, at, d)) { near = d; best = [x + a, y + b]; }
  }
  return best;
}
// goal까지 가는 길에서 다음에 디딜 칸. 대각선은 양옆이 트였을 때만 간다
function nextCell([cx, cy], goal) {
  // ponytail: 칸에 닿을 때마다 전체 BFS(1296칸). 지도가 수십 배 커지면 A*로 교체
  const d = field(map, ...goal); let best = d[idx(cx, cy)], next = [cx, cy]; if (best < 0) best = Infinity;   // 가구 칸에서 빠져나올 때
  for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
    if (a && b && (map[idx(cx + a, cy)] || map[idx(cx, cy + b)])) continue;
    const v = d[idx(cx + a, cy + b)]; if (v >= 0 && v < best) { best = v; next = [cx + a, cy + b]; }
  }
  return next;
}
// 두 번째 야근령은 이따금 플레이어가 갈 만한 곳을 먼저 지킨다
function ambush(here) {
  const to = got < L.cards ? items.filter(o => o.kind === 'card' && !o.taken).map(o => [o.x, o.y]) : exits;
  return to.reduce((a, b) => Math.hypot(b[0] - here[0], b[1] - here[1]) < Math.hypot(a[0] - here[0], a[1] - here[1]) ? b : a, to[0] || here);
}
// 순찰할 곳. 숨었거나 막 따돌린 플레이어에게서는 멀리 떠나고, 평소에는 가끔 근처를 돈다
function patrol(g, here) {
  const halls = L.halls || HALLS, r = Math.random();
  if (now < P.cold) return halls.map(h => [Math.hypot(h[0] - here[0], h[1] - here[1]) * (.7 + Math.random() * .6), h]).sort((a, b) => b[0] - a[0])[0][1];
  return (r < .3 && nearCell(...here, 9)) || (g.flank && r < .6 && ambush(here)) || halls[rnd(halls.length)];
}
function moveGhost(g, dt) {
  if (now < 8) return 99;   // 시작 직후 8초는 봐준다
  const p = g.m.position, dist = Math.hypot(P.x - p.x, P.z - p.z), here = side(P), was = g.mode;
  const stunned = now < g.stun, canSee = !stunned && ghostSees(g, dist);
  if (canSee) {
    if (now - g.seenAt > 5) { g.notice = now; g.wait = dist > 9 ? 1.5 : .45; g.giggle = now + 1; g.told = false; if (was === 'search') { voice(g); speak(g, 'g_found'); } sfx('sting', .7); beep(52, 40, .9, .5); if (!P.taught) { P.taught = true; if (!touch) toast(keyName(opt.keys.burst) + ' ' + T('섬광')); } }
    g.seenAt = now;
  }
  if (dist < P.noise) g.heardAt = now;
  // sure: 숨은 자리까지 아는가. 들어가는 걸 봤거나 숨소리를 들었을 때만 숨은 플레이어를 끌어낸다
  if (stunned) g.sure = false; else if (canSee || g.heardAt === now) g.sure = true; else if (!P.hidden && now - g.seenAt > 1) g.sure = false;
  if (!stunned && (canSee || g.heardAt === now || (g.sure && now - g.seenAt < 1))) { g.last = here; g.tracedAt = now; }
  // 불빛을 보면 멈춰 서서 그쪽을 본 뒤 확인하러 온다
  if (!canSee && !stunned && (was === 'wander' || was === 'search') && now - g.beam > 5 && (g.peep = (g.peep || 0) - dt) < 0) { g.peep = .2; if (beamOn(g, dist)) { g.beam = now; g.doubt = now + 1.7; g.last = here; g.tracedAt = now + 3; g.next = null; voice(g); sfx('crack', 3, g.pan); speak(g, 'g_who'); } }
  g.dist = dist; g.mode = decideGhost({ stunned, staring: (now - g.notice < g.wait || now < g.doubt) && dist > 3, canSee, dist, rushing: was === 'chase', sinceSeen: now - g.seenAt, sinceTrace: now - g.tracedAt });
  if (g.mode === 'wander') g.sure = false;
  if (g.mode === 'search' && !g.last) g.mode = 'wander';
  if (g.mode === 'chase' && was !== 'chase') { P.hot = true; if (now - g.yell > 6) { g.yell = g.rushAt = now; P.buzz = Math.max(P.buzz, 1.5); voice(g); sfx('scream', 2.4, g.pan); } }   // 달려드는 순간 잠깐은 지치지 않는다
  const speed = { stun: 0, stare: 0, stalk: dist > 18 ? 3.4 : 2.7, chase: L.speed + (now - g.rushAt < 1.2 ? 1.6 : .2), search: now < g.pause ? 0 : 3.9, wander: 3.2 }[g.mode];
  const own = side(p), same = (a, b) => a[0] === b[0] && a[1] === b[1], direct = canSee && dist < 9 && clear(p, P, dist);
  let tx = P.x, tz = P.z;
  if (direct) g.next = null;
  else {
    if (!g.next || g.mode !== was || Math.hypot(g.next[0] * C - p.x, g.next[1] * C - p.z) < .12) {
      if (g.mode === 'wander') { if (!g.goal || was !== 'wander' || same(g.goal, own)) g.goal = patrol(g, here); }
      else g.goal = null;
      if (g.mode === 'search' && same(g.last, own)) {   // 흔적이 끊긴 곳 주변을 뒤진다. 가까운 캐비닛은 문틈으로 들여다본다
        if (g.peek && same(own, [g.peek.x - g.peek.dx, g.peek.y - g.peek.dy])) { g.pause = now + 2.2; g.look = g.peek; g.peek = null; voice(g); sfx('crack', 2.4, g.pan); speak(g, 'g_here'); }
        else { const l = Math.random() < .45 && lockers.find(l => l !== g.look && Math.abs(l.x - own[0]) + Math.abs(l.y - own[1]) < 7); g.peek = l || null; g.last = l ? [l.x - l.dx, l.y - l.dy] : nearCell(...own, 4) || g.last; }
      }
      g.next = panes[idx(cellOf(p.x), cellOf(p.z))] ? own : nextCell(own, g.mode === 'wander' ? g.goal : g.last || here);
      if (within(world.userData.booked, ...g.next)) { g.next = own; g.last = g.goal = null; g.tracedAt = -Infinity; }   // 예약된 방에는 들어가지 않는다
    }
    tx = g.next[0] * C; tz = g.next[1] * C;
  }
  const d = Math.hypot(tx - p.x, tz - p.z), step = Math.min(d, speed * dt);
  if (d > .001) { p.x += (tx - p.x) / d * step; p.z += (tz - p.z) / d * step; }
  // 쫓는 동안은 플레이어를 노려보고, 놓치면 두리번거린다
  const at = Math.atan2(p.x - P.x, p.z - P.z), knows = ['stare', 'stalk', 'chase'].includes(g.mode), peeking = g.mode === 'search' && now < g.pause, head = peeking ? Math.atan2(p.x - g.look.px, p.z - g.look.pz) : d > .05 && speed ? Math.atan2(p.x - tx, p.z - tz) : knows ? at : g.m.rotation.y;
  const body = knows ? at + clamp(wrap(head - at), 1.3) : head;
  g.m.rotation.y += wrap(body - g.m.rotation.y) * ease(g.mode === 'chase' ? 10 : 5, dt);
  const yaw = knows ? at : g.m.rotation.y + (peeking ? 0 : Math.sin(now * 1.3 + g.m.id) * 1.1), pitch = knows ? Math.atan2(P.eye - (2.3 - g.rage * 1.2), Math.max(1, dist)) : -.15;
  g.gaze[0] += wrap(yaw - g.gaze[0]) * ease(knows ? 14 : 3, dt); g.gaze[1] += (pitch - g.gaze[1]) * ease(8, dt);
  const beat = Math.floor(g.phase / Math.PI); g.phase += dt * speed * 1.7; g.rage += ((g.mode === 'chase' ? 1 : 0) - g.rage) * ease(6, dt); stalk(g); voice(g);
  if (g.pan && Math.floor(g.phase / Math.PI) !== beat) { puff(260, .2, g.mode === 'chase' ? 3 : 1.8, g.pan); if (beat % 3 === 0) sfx('crack', 1.8, g.pan); }
  if (dist < 1.15 && g.mode !== 'stun' && !P.safe && !(P.hidden && !g.sure) && clear(p, P, dist)) die(g);
  return dist;
}
function die(by, how = 'dead') { jot(by === boss ? 'boss' : by === echo ? 'echo' : 'ghost'); state = how; reports.settle(Infinity); caughtBy = by; deadT = 0; hushUp(); $('toast').style.opacity = 0; $('hud').hidden = $('quiz').hidden = true; for (const n in layer) fade(layer[n], 0, .02); beep(38, 30, .3, .5); }
/* 붙잡힌 순간: 0.16초 암전과 정적 → 얼굴이 화면을 덮치며 크게 흔들림 → 0.85초에 한 번 더 달려듦 → 어둠 속 웃음소리. 번쩍임은 한 번뿐이고, 움직임 줄이기 설정이면 흔들지 않는다 */
function scare(dt) {
  const was = deadT, T = deadT += dt, a = Math.max(0, T - .16), b = Math.max(0, T - .85), at = t => was < t && T >= t, m = caughtBy.m, veil = $('scare').style, f = spot; hero.visible = false;
  if (at(.32) && caughtBy !== boss) jot('ghost', m.position);
  if (at(.16)) { sfx('scream', 2, master, 1.15); sfx('sting', 1.6); puff(3000, .5, 1.2, master, 'highpass'); beep(70, 26, 1.3, 1); navigator.vibrate?.([220, 60, 420]); }
  if (at(.85)) { sfx('scream', 1.8, master, .75); puff(500, .4, 1.4); beep(90, 24, .8, 1); }
  if (at(1.6)) sfx('laugh', 1.1, master, .9);
  const out = new THREE.Vector3(), near = .3 + .55 * Math.exp(-a * 12) - .07 * (1 - Math.exp(-b * 16)), wide = Math.min(1.1, .55 + a * 3 + (b ? .3 : 0));
  out.set(P.x - m.position.x, 0, P.z - m.position.z).normalize(); m.rotation.y = Math.atan2(-out.x, -out.z); stalk(caughtBy, wide); m.updateMatrixWorld(true); m.userData.face.getWorldPosition(f); f.y -= .035;
  const k = calm ? 0 : .02 + .13 * Math.exp(-a * 3.2) + (b ? .12 * Math.exp(-b * 5) : 0), j = n => (Math.random() - .5) * n * k;
  cam.position.copy(f).addScaledVector(out, near + .17).add(new THREE.Vector3(j(1), j(1) - .03, j(1))); cam.lookAt(f.x + j(2), f.y - .03 + j(2), f.z + j(2)); if (!calm) cam.rotateZ(j(3) + Math.sin(T * 37) * k * .8);
  cam.fov = calm ? 60 : 54 + 56 * Math.exp(-a * 8) + (b ? 26 * Math.exp(-b * 9) : 0); cam.updateProjectionMatrix();
  veil.background = T < .16 || T > 1.6 ? '#000' : !calm && T < .21 ? '#fff' : '#7a0000'; veil.opacity = T < .16 ? 1 : T > 1.6 ? 1 : !calm && T < .21 ? .7 : .34 * Math.exp(-a * 1.6);
  if (T > 2.5) { veil.opacity = .8; show('over', '야근 확정', '', '다시', true); $('msg').textContent = me; }
}
/* 회의에서 틀린 순간: 의자째 넘어감 → 바닥을 뚫고 떨어짐(노클립) → 발목을 잡혀 직원들이 늘어선 복도로 끌려감 → 이미 내가 앉아 있는 야근 책상 앞에서 열린 얼굴이 덮침.
   끄는 동안 연구소장령은 등을 돌린 채 걷고 고개만 돌려 내려다본다. 누르면 마지막 암전으로 건너뛴다 */
const CUT = 2.8, STOP = 7.6, BLACK = 9.7;
const solved = () => T('정답: ') + Q.a;   // haul 안에서는 T가 시간이라 번역 함수를 부를 수 없다
function haul(dt) {
  const was = deadT, T = deadT += dt, at = t => was < t && T >= t, { hall, end, door, legs, dolls, stare } = room.userData, m = boss.m, p = m.position, b = m.userData.bones, veil = $('scare').style, z0 = room.position.z, soft = calm ? 0 : 1;
  const blink = s => { Q.dark = s; sfx('flick', .8); }, hit = v => { sfx('thud', v); beep(70, 30, .3, .5 * v); if (v > 1) navigator.vibrate?.(120); };
  Q.dark -= dt; hall.visible = T > CUT; end.visible = true; door.visible = false; for (const o of legs) o.visible = true; Q.gone ??= 0; Q.stride ??= 0; Q.grip ??= new THREE.Vector3();
  cam.fov = Math.min(92, Math.max(66, Math.atan(.62 / cam.aspect) * 360 / Math.PI)); cam.updateProjectionMatrix();
  if (T < CUT) {
    if (at(.02)) { Q.dark = 0; sfx('chair', .8); } if (at(.42)) { hit(1.6); puff(300, .4, 1.2); } if (at(.95)) blink(.16); if (at(1.75)) { sfx('suck', 1.4); sfx('crack', 1.2); }
    const sink = Math.max(0, T - 1.75), f = Math.min(1, T / .42) ** 2, back = Math.max(0, T - .42), near = T > .95 ? 1 : 0, x = room.position.x; stare(1);
    cam.position.set(x, 1.3 - 1.06 * f + soft * .07 * Math.abs(Math.sin(back * 16)) * Math.exp(-back * 7) - 5.5 * sink * sink, z0 + 2.9 + .75 * f);
    p.set(x + (near ? .3 : 1.65), 0, z0 + (near ? 2.5 : .7)); m.rotation.y = Math.atan2(p.x - x, p.z - cam.position.z); stand(m, { stage: 2, tilt: .5, stretch: near * .3 });
    cam.rotation.set(.04 + 1.1 * f - .3 * ease(4, back) + .35 * ease(3, sink), 0, soft * (.28 * f + Math.sin(back * 22) * .05 * Math.exp(-back * 5)), 'YXZ');
  } else {
    const x = room.position.x + hall.position.x, go = Math.min(1, Math.max(0, (STOP - T) / .5)), pull = Math.abs(Math.sin(Q.stride)), step = Math.floor(Q.stride / Math.PI);
    const v = 2.3 * go * (.55 + .45 * pull); Q.gone += v * dt; Q.stride += v * dt * 4.1;
    if (Math.floor(Q.stride / Math.PI) > step) { hit(.8); puff(420, .5, .9); }   // 걸음마다 한 번씩 끌어당긴다
    if (at(CUT + .02)) hit(1.8); if (at(4.6)) { blink(.22); sfx('crack', 2); }   // 불이 나간 사이 고개만 뒤로 꺾인다
    if (at(5.8)) say('b_end'); if (at(STOP + .15)) { blink(.2); hit(1.2); } if (at(BLACK - .55)) { sfx('suck', 1.6); sfx('sting', 1.2); } if (at(BLACK)) sfx('shut', 1.6);
    const z = z0 + 4.5 - Q.gone, free = T > STOP + .15, lean = ease(1.6, Math.max(0, T - STOP - .2)), open = Math.min(1, Math.max(0, (T - BLACK + .6) / .5)), jolt = soft * go * (pull - .6);
    cam.position.set(x + soft * Math.sin(Q.stride) * .05 * go, .34 + jolt * .035, z); const tall = cam.aspect < 1 ? .16 : 0; cam.rotation.set(.38 + tall + jolt * .03, -gazeAt[0] * .7, soft * (Math.sin(Q.stride) * .05 * go - .06), 'YXZ');
    if (free) { p.set(x + .12, 0, z - 1.35 + lean * .2); m.rotation.y = Math.PI; stand(m, { stage: 2, tilt: .35, stretch: lean * .5, open }); b.spine.rotation.x -= lean * .3; b.head.rotation.x -= lean * .25; }
    else {
      p.set(x - .12, Math.abs(Math.cos(Q.stride)) * .02, z - 1.62); m.rotation.y = 0; stand(m, { stage: T > 4.7 ? 1 : 0, tilt: T > 4.7 ? .3 : 0, sway: soft * Math.sin(T * 2) });
      if (T > 4.7) b.neck.rotation.x = .4;   // 젖혀진 목으로 바닥의 플레이어를 내려다본다
      for (const [S, k] of [['L', 1], ['R', -1]]) { const w = Math.sin(Q.stride) * k * go; b['thigh' + S].rotation.x = w * .5; b['shin' + S].rotation.x = -Math.max(0, Math.cos(Q.stride) * k) * .8 * go; }
      b.armL.rotation.set(Math.sin(Q.stride) * .3 * go, 0, -.06); b.foreL.rotation.set(.15, 0, 0); b.handL.rotation.set(0, 0, 0); b.armR.rotation.set(-.6, 0, .05); b.foreR.rotation.set(0, 0, 0); b.handR.rotation.set(0, 0, 0);
    }
    m.updateMatrixWorld(true); const drop = Math.min(1, Math.max(0, (T - STOP - .15) / .25)) ** 2; if (!free) b.handR.getWorldPosition(Q.grip);
    legs.forEach((o, i) => { o.position.set(i ? .13 : -.13, .12, z - z0 - .5); if (i) o.lookAt(Q.grip.x, Q.grip.y * (1 - drop) + .1 * drop, Q.grip.z); else o.lookAt(x - .3 + soft * Math.sin(Q.stride * .5) * .05, .09, z - 1.4); });
    deskMe(false); for (const o of dolls) o.rotation.y = Math.atan2(-o.position.x, z - z0 - o.position.z);
    b.head.getWorldPosition(spot); cam.rotation.x += lean * (Math.atan2(spot.y - cam.position.y, z - spot.z) - .12 - cam.rotation.x);
    if (open) { m.userData.face.getWorldPosition(spot); cam.position.lerp(spot, open * open * .85); }
  }
  veil.background = '#000'; veil.opacity = T > BLACK ? 1 : Math.max(0, 1 - Math.abs(T - CUT) / .16, soft ? 0 : Math.min(1, (T - BLACK + .3) / .3));
  if (T > BLACK + .6) { m.visible = false; veil.opacity = .6; cam.position.set(room.position.x + hall.position.x - .7, 1.15, z0 - 7.6); cam.rotation.set(-.1, 0, 0); deskMe(true); show('over', '야근 확정', solved(), '다시', true); }
}
// 야근 책상에 이미 앉아 있는 나. 다 끝나면 고개만 뒤로 돌아가 있다
function deskMe(turned) {
  const b = hero.userData.bones, h = room.userData.hall.position; hero.visible = true; hero.position.set(room.position.x + h.x, 0, room.position.z - 9.25); hero.rotation.y = 0; pose(hero, { light: false }); hero.userData.lens.color.setHex(0xfff1cf);
  b.hips.position.y = .56; for (const S of 'LR') { b['thigh' + S].rotation.x = 1.5; b['shin' + S].rotation.x = -1.5; b['foot' + S].rotation.x = 0; b['arm' + S].rotation.x = .75; b['fore' + S].rotation.x = .75; }
  b.head.rotation.y = turned ? Math.PI : 0;
}
const skippable = () => state === 'swap' ? deadT > 1.2 && deadT < HOME : state === 'haul' && deadT > 1 && deadT < BLACK - .001;
const skip = e => { if (!skippable()) return; e.preventDefault(); if (state === 'swap') deadT = HOME; else { deadT = BLACK - .001; hushUp(); } };
addEventListener('keydown', skip); addEventListener('pointerdown', skip);
function moveCamera(x, z, dt) {
  const cp = Math.cos(P.pitch), fx = -Math.sin(P.yaw) * cp, fy = Math.sin(P.pitch), fz = -Math.cos(P.yaw) * cp, third = opt.third && !P.hidden;
  const cs = Math.cos(P.yaw), sn = Math.sin(P.yaw), rx = cs * .22, rz = -sn * .22;   // 멀어질수록 오른쪽 어깨 너머로
  P.eye += ((P.crouch ? .6 : P.work ? 1.3 : 1.85) - P.eye) * ease(11, dt);
  let d = 0;
  if (third) while (d < 3.6 && !touches(x + (rx - fx) * (d + .1), z + (rz - fz) * (d + .1), .2, tall)) d += .1;
  P.camD = d = Math.min(d, P.camD + dt * 7);                                  // 벽에 닿으면 바로 당기고, 떨어질 때는 천천히
  const amp = opt.bob && !third ? Math.min(.075, P.spd * .011) : 0, side = Math.sin(P.phase) * amp * .6;
  cam.position.set(x + (rx - fx) * d + cs * side, Math.max(.25, Math.min(TALL - .2, P.eye + (third ? .35 : 0) + Math.abs(Math.sin(P.phase)) * amp - fy * d)), z + (rz - fz) * d - sn * side);
  cam.lookAt(cam.position.x + fx, cam.position.y + fy, cam.position.z + fz);
  if (amp) cam.rotateZ(-(P.vx * cs - P.vz * sn) * .0025);
  hero.visible = d > 1.4; $('aim').hidden = third;
  ac?.listener.setPosition(x, P.eye, z); ac?.listener.setOrientation(fx, fy, fz, 0, 1, 0);
}
const mc = $('map').getContext('2d');
function drawMap() {
  const s = 19, ox = 18, oy = 16, c = mc; c.clearRect(0, 0, 720, 740); rect(c, '#0d0e0ccc', 0, 0, 720, 740);
  const zoom = touch && !$('map').classList.contains('big') ? 2.6 : 1, mx = 360 - (ox + (P.x / C + .5) * s) * zoom, my = 370 - (oy + (P.z / C + .5) * s) * zoom;   // 휴대폰의 작은 지도는 내 주변만 크게
  c.save(); if (zoom > 1) c.setTransform(zoom, 0, 0, zoom, mx, my);
  c.strokeStyle = '#ffffff08'; c.lineWidth = 1; c.beginPath(); for (let x = 0; x < 720; x += s) { c.moveTo(x + ox, 0); c.lineTo(x + ox, 740); } for (let y = 0; y < 740; y += s) { c.moveTo(0, y + oy); c.lineTo(720, y + oy); } c.stroke();
  map.forEach((v, i) => { if (!seen[i]) return; const x = ox + i % W * s, y = oy + Math.floor(i / W) * s; if (v === OPEN) rect(c, '#c9c2a01c', x, y, s, s); else if (v >= LOCKER && v < MEET) rect(c, '#c98a45', x + 3, y + 3, s - 6, s - 6); else if (panes[i]) { rect(c, '#c9c2a01c', x, y, s, s); for (const [a, b, e, f] of panes[i].filter(thin)) rect(c, v === FROST ? '#7f9a8c' : '#8b9a9e', x + (a / C + .5) * s - 1, y + (b / C + .5) * s - 1, (e - a) / C * s + 2, (f - b) / C * s + 2); } else if (v === WINDOW) rect(c, '#4d5a60', x, y, s, s); else if (v === DESK || v > TREE) { c.strokeStyle = '#7d7763'; c.strokeRect(x + 2, y + 5, s - 4, s - 10); } else rect(c, v === TREE ? '#5f7a4c' : v === CORE ? '#6d6a5c' : '#a29c84', x, y, s, s); });
  const dot = (gx, gy, col, r) => { c.fillStyle = col; c.beginPath(); c.arc(ox + (gx + .5) * s, oy + (gy + .5) * s, r, 0, 7); c.fill(); };
  for (const [ex, ey, side] of exits) rect(c, '#4fae7c', ox + ex * s, oy + (ey + side) * s, s, s);                      // 비상계단은 처음부터 표시
  // 색을 가려내기 어려워도 알 수 있게 모양을 달리한다: 키카드는 카드, 건전지는 세모, 전화는 마름모, 커피는 동그라미
  const sign = (gx, gy, col, pts) => { c.fillStyle = col; c.beginPath(); for (const [a, b] of pts) c.lineTo(ox + (gx + .5) * s + a, oy + (gy + .5) * s + b); c.fill(); };
  for (const o of phones) if (seen[idx(o.x, o.y)]) sign(o.x, o.y, now > o.ready ? '#e0483a' : '#5a2a26', [[0, -9], [9, 0], [0, 9], [-9, 0]]);
  for (const o of items) if (!o.taken && o.kind !== 'bait' && (o.known || seen[idx(o.x, o.y)])) o.kind === 'card' ? sign(o.x, o.y, '#7cc4d6', [[-6, -9], [6, -9], [6, 9], [-6, 9]]) : o.kind === 'battery' ? sign(o.x, o.y, '#9cc46f', [[0, -10], [10, 8], [-10, 8]]) : dot(o.x, o.y, '#d39a6a', 7);
  const px = P.x / C, py = P.z / C; dot(px, py, '#f0dc8a', 8);
  c.strokeStyle = '#f0dc8a'; c.lineWidth = 4; c.beginPath(); c.moveTo(ox + (px + .5) * s, oy + (py + .5) * s); c.lineTo(ox + (px + .5 - Math.sin(P.yaw) * 1.1) * s, oy + (py + .5 - Math.cos(P.yaw) * 1.1) * s); c.stroke();
  c.restore();
  if (zoom > 1) for (const [ex, ey, side] of exits) {   // 멀리 있는 비상계단은 가장자리에 방향으로 표시
    const x = (ox + (ex + .5) * s) * zoom + mx - 360, y = (oy + (ey + side + .5) * s) * zoom + my - 370, d = Math.hypot(x, y);
    if (d > 310) { c.fillStyle = '#4fae7c'; c.beginPath(); c.arc(360 + x / d * 310, 370 + y / d * 310, 24, 0, 7); c.fill(); }
  }
}
/* ───────── 연구소장령 ─────────
   구석을 보고 등을 돌린 채 기다린다(lurk). 한 번 눈에 띄거나 바로 옆을 지나가면 따라붙는데, 시야 밖에 있을 때만 움직인다. 붙잡히면 회의실로 끌려가 질문 세 개에 답해야 한다 */
const watched = () => inView(boss.m.position);
function inView(p) {
  const x = p.x - P.x, z = p.z - P.z, d = Math.hypot(x, z), half = Math.atan(Math.tan(cam.fov * Math.PI / 360) * cam.aspect) + .1 + Math.min(.7, .7 / d);
  if (Math.abs(wrap(Math.atan2(-x, -z) - P.yaw)) > half || d > 28) return false;
  return [0, .45, -.45].some(k => sees(P.x, P.z, p.x - z / d * k, p.z + x / d * k));   // 모서리에 반만 걸쳐도 본 것이다
}
function moveBoss(dt) {
  const b = boss, p = b.m.position; if (!L.boss || now < b.wake) return void (b.m.visible = false);
  if (!b.m.visible) {   // 가로세로로 벽이 만나는 구석을 골라 숨는다
    const d = field(map, ...side(P)), solid = i => [WALL, CORE, WINDOW, FROST].includes(map[i]), pick = i => [solid(i - 1) ? -1 : solid(i + 1) ? 1 : 0, solid(i - W) ? -1 : solid(i + W) ? 1 : 0];
    const nook = [...d.keys()].filter(i => map[i] === OPEN && d[i] > 4 && pick(i).every(Boolean) && !(L.plan && floor11(i % W, Math.floor(i / W)) === 2)).sort((a, b) => d[a] - d[b]), i = nook[rnd(Math.min(6, nook.length))];   // 가까운 구석 여섯 곳 중 하나. 화장실과 양치실은 뺀다
    if (i === undefined) return; const [sx, sz] = pick(i), x = i % W * C, z = Math.floor(i / W) * C, k = touches(x + sx * .7, z + sz * .7, .3, standing) ? 0 : .7; p.set(x + sx * k, 0, z + sz * k); if (watched()) return;
    Object.assign(b, { lurk: true, seen: false, next: null, held: false, stretch: 0, stage: 0, tilt: 0 }); b.m.rotation.y = Math.atan2(-sx, -sz); b.m.visible = true;
  }
  const dist = Math.hypot(p.x - P.x, p.z - P.z), at = Math.atan2(p.x - P.x, p.z - P.z), hid = P.hidden || P.locker || P.safe, busy = ghosts.some(g => g.mode === 'chase' || g.mode === 'stare');   // 야근령에게 쫓기는 동안은 움직이지도 붙잡지도 않는다
  if (watched()) {
    if (!b.held) {
      b.held = b.seen = true;
      if (!b.lurk) { b.stage = dist < 4.5 ? 2 : Math.random() < .35 ? 1 : 3; b.tilt = (Math.random() < .5 ? -1 : 1) * (.05 + Math.random() * (b.stage === 3 ? .2 : .5)); b.m.rotation.y = b.stage === 1 ? at + Math.PI : at; }
      if (dist < 9) { beep(58, 41, 1.4, .5); sfx('chime', .45); }
      if (!P.met && dist < 20) { P.met = true; toast('저 사람 아까도 저기 있었나'); }
    }
    b.stretch = Math.min(1, b.stretch + dt * (b.stage === 2 ? .12 : .06)); b.wait = .35;   // 보고 있어도 목만은 아주 천천히 늘어난다
  } else {
    b.held = false; b.wait = busy ? 3 : b.wait - dt; if (dist > 36) return void (b.m.visible = false);   // 너무 멀어지면 다른 구석에서 다시 기다린다
    if (b.lurk && (b.seen || !hid && dist < 6 && clear(p, P, dist))) { b.lurk = false; b.wait = .5; }
    if (!b.lurk && b.wait < 0 && !(hid && dist < 3.2)) {
      const own = side(p), here = side(P), near = dist < 4 && clear(p, P, dist); let tx = P.x, tz = P.z;
      if (!near) { if (!b.next || Math.hypot(b.next[0] * C - p.x, b.next[1] * C - p.z) < .12) b.next = panes[idx(cellOf(p.x), cellOf(p.z))] && Math.hypot(own[0] * C - p.x, own[1] * C - p.z) > .12 ? own : nextCell(own, here); tx = b.next[0] * C; tz = b.next[1] * C; } else b.next = null;
      const d = Math.hypot(tx - p.x, tz - p.z), go = Math.min(d, 3.3 * dt); if (ac) { boss.pan ??= speaker(0, 1, 0, mon, 3); if (!boss.chair && snd.chair) boss.chair = loopOf('chair', boss.pan); boss.pan.setPosition(p.x, 1, p.z); } if (d > .001) { b.roll = now;   // 안 볼 때만 의자 바퀴 소리가 다가온다
        p.x += (tx - p.x) / d * go; p.z += (tz - p.z) / d * go; b.m.rotation.y = Math.atan2(p.x - tx, p.z - tz); }
      if ((b.click -= dt) < 0) { b.click = Math.max(.16, dist / 14); click(); }   // 가까울수록 빨라진다
    }
  }
  stand(b.m, { stage: b.stage, tilt: b.tilt, stretch: b.stretch * [0, .6, 1, .6][b.stage], sway: calm ? 0 : Math.sin(now * .7) }); b.m.userData.face.material.uniforms.t.value = calm ? 0 : now;
  if (dist < 1.2 && !hid && !busy && clear(p, P, dist)) { state = 'meet'; b.t = 0; $('toast').style.opacity = 0; $('hud').hidden = true; b.from = cam.position.clone(); b.look = cam.getWorldDirection(new THREE.Vector3()); sfx('suck', 1); beep(48, 190, 1.4, .7); }
}
function click() { sfx('pen', 2.2, boss.pan); }   // 볼펜 '딸깍'
// 얼굴 속으로 끌려 들어가는 1.3초. 끝나면 회의실이다
function meet(dt) {
  const b = boss, k = Math.min(1, (b.t += dt) / 1.3), e = k * k * (3 - 2 * k), at = Math.atan2(b.m.position.x - P.x, b.m.position.z - P.z); hero.visible = false; b.m.rotation.y = at;
  stand(b.m, { stage: 2, stretch: .5 * (1 - e), open: e }); b.m.updateMatrixWorld(true);
  const f = b.m.userData.face, to = f.getWorldPosition(new THREE.Vector3()), out = new THREE.Vector3(0, 0, -1).transformDirection(f.matrixWorld);
  cam.position.lerpVectors(b.from, to.clone().addScaledVector(out, .3 - .22 * e), Math.min(1, e * 1.6)); cam.lookAt(b.from.clone().addScaledVector(b.look, 2).lerp(to.addScaledVector(out, -1), Math.min(1, e * 2.2))); if (!calm) cam.rotateZ(e * e * .5);
  if (k >= 1) convene();
}
/* 회의: 시간이 줄수록 연구소장령이 직원들 뒤를 돌아 다가온다. 틀리거나 늦으면 끝, 다 맞히면 가까운 키카드를 알려 준다 */
let Q, gazeAt = [0, 0]; const AGENDA = ['전원 야근', '주말 출근', '휴가 반납', '회식 참석', '퇴근 금지', '연차 소멸'], any = a => a[rnd(a.length)], mixed = a => a.map(v => [Math.random(), v]).sort((x, y) => x[0] - y[0]).map(v => v[1]), around = (n, min, max) => mixed([n - 2, n - 1, n + 1, n + 2, n + 3].filter(v => v >= min && v <= max)).slice(0, 2);
// 행동수칙, 소장의 입장, 방 안을 한 번 더 셈해야 하는 것 순으로 하나씩 묻는다. 이미 나온 문장은 다 돌 때까지 다시 나오지 않는다
const asked = new Set(), paper = list => { let left = list.filter(q => !asked.has(q)); if (!left.length) { list.forEach(q => asked.delete(q)); left = list; } const q = any(left); asked.add(q); const [ask, ...rest] = q.map(c => T(c[0])); return [ask, rest[0], rest.slice(1)]; };
// 각 질문은 [물음, 정답, 오답 둘]
const ASK = {
  rule: () => paper(RULES),
  mind: () => paper(MINDS),
  empty: () => ['빈자리는 몇 개인가?', T('{n}개', { n: 8 - Q.staff }), around(8 - Q.staff, 1, 8).map(n => T('{n}개', { n }))],
  due: () => ['세 시간짜리 회의다. 몇 시에 끝나나?', T('{n}시', { n: (Q.hours + 2) % 12 + 1 }), [Q.hours % 12 + 1, (Q.hours + 1) % 12 + 1].map(n => T('{n}시', { n }))],
  gone: () => ['오늘 안건에 없는 것은?', T(any(AGENDA.filter(v => !Q.lines.includes(T(v))))), mixed(Q.lines).slice(0, 2)],
  pen: () => ['내가 볼펜을 몇 번 눌렀나?', T('{n}번', { n: Q.pens }), around(Q.pens, 1, 9).map(n => T('{n}번', { n }))],
  home: () => ['퇴근하고 싶나?', T('아닙니다'), [T('네'), T('지금 당장요')]],
  echo: () => ['방금 뭐라고 대답했나?', Q.a, mixed(Q.all.filter(v => v !== Q.a)).slice(0, 2)],
};
// 질문에 쓰는 글자는 미리 받아 둔다. 나눠 받는 글꼴이라 처음 나오는 글자만 다른 모양으로 보일 수 있다
document.fonts?.load('40px "Black Han Sans"', [...new Set(ASKED.map(c => c[0]).join('') + '빈자리는 몇 개인가? 세 시간짜리 회의다. 시에 끝나나 오늘 안건에 없는 것은 내가 볼펜을 번 눌렀나 퇴근하고 싶나 방금 뭐라고 대답했나 딸깍 끝')].join('')).catch(() => {});
function convene() {
  $('hud').hidden = true;
  state = 'quiz'; P.work = null; world.visible = false; room.visible = true; boss.meets++; Q = { n: 0, left: [any(['empty', 'due', 'gone', 'pen', 'home']), 'mind', 'rule'], look: [0, 0] };
  document.exitPointerLock?.(); keys.clear(); stick = look = null; drawStick(); gazeAt = [0, 0]; sfx('shut', .8); ask(); say('b_sit');
}
function ask() {
  let name = Q.left.pop(); if (Q.n > 1 && Math.random() < .3) name = 'echo'; Object.assign(Q, { name, staff: 3 + rnd(5), hours: 1 + rnd(12), lines: mixed(AGENDA).slice(0, 3).map(s => T(s)), pens: 3 + rnd(4), clicks: 0, t: 0, open: false, dark: .3, limit: ['rule', 'mind'].includes(name) ? Math.max(9, 18 - Q.n - boss.meets * 1.5) : Math.max(6, 13 - Q.n - boss.meets * 1.2) });   // 읽을 것이 많은 질문은 더 준다
  room.userData.set(Q); const [q, a, wrong] = ASK[name](); Object.assign(Q, { q, a: String(a), all: mixed([a, ...wrong]).map(String) }); sfx('flick', .6);
  $('quiz').hidden = false; $('quizQ').textContent = ''; $('quizA').hidden = $('quizT').hidden = true; [...$('quizA').children].forEach((b, i) => { b.lastChild.textContent = Q.all[i]; b.className = ''; });
}
function answer(i) {
  if (state !== 'quiz' || !Q.open || Q.done) return; const b = $('quizA').children[i], ok = Q.all[i] === Q.a; b.className = ok ? 'yes' : 'no'; Q.done = true; Q.t = 0; Q.ok = ok;
  if (ok) { [520, 780].forEach((f, i) => beep(f, f, .14, .2, 'triangle', i * .07)); Q.n++; Q.wait = say(Q.n > 2 ? 'b_end' : any(['b_good', 'b_next'])); } else { beep(110, 60, .5, .5, 'sawtooth'); Q.dark = 9; Q.wait = say('b_wrong'); }
}
for (const [i, b] of [...$('quizA').children].entries()) b.onclick = () => answer(i);
function quiz(dt) {
  const lead = Q.n ? 1 : 1.3, pre = lead + (Q.name === 'pen' ? .3 + Q.pens * .42 : 0);   // 첫 질문은 '앉게'가 끝난 뒤에
  Q.t += dt; Q.dark -= dt;
  if (!Q.open) {   // 묻기 전: 볼펜 소리를 센다
    if (Q.name === 'pen' && Q.clicks < Q.pens && Q.t > lead + Q.clicks * .42) { Q.clicks++; sfx('pen', 1.4); $('quizQ').textContent = T('딸깍'); $('quizQ').animate([{ transform: 'scale(1.25)' }, { transform: 'none' }], 160); }
    if (Q.t > pre) { Q.open = true; Q.done = false; Q.t = 0; Q.beat = 1; jot('boss', boss.m.position); if (LINES.includes('b_' + Q.name)) say('b_' + Q.name); else sfx('pen', 1.4); $('quizQ').textContent = T(Q.q); $('quizA').hidden = $('quizT').hidden = false; }
  } else if (Q.done) { if (Q.t > Q.wait) { if (!Q.ok) return die(boss, 'haul'); if (Q.n > 2) return adjourn(); Q.open = Q.done = false; ask(); }
  } else {
    if ((Q.beat -= dt) < 0) { const last = Q.limit - Q.t; Q.beat = last < 3 ? .34 : last < 6 ? .6 : 1; sfx('tick', 1.2); if (last < 3) beep(60, 40, .14, .5); }
    if (Q.t > Q.limit) { Q.done = true; Q.ok = false; Q.t = 0; Q.dark = 9; Q.wait = say('b_late'); }
  }
  // 등이 깜빡일 때마다 한 걸음씩 가까워진다
  const k = !Q.open ? 0 : Q.done ? (Q.ok ? 0 : 1) : Math.floor(Q.t / Q.limit * 7) / 7; if (k > 0 && k !== Q.k && !Q.done) { Q.dark = .13; sfx('flick', .35); } Q.k = k;
  const z = -3.9 + 4.6 * k, p = boss.m.position, side = Math.sin(Math.min(1, k * 1.4) * Math.PI / 2) * 1.65; p.set(room.position.x + side, 0, room.position.z + z); boss.m.visible = true; boss.m.rotation.y = Math.atan2(side - SEAT[0], z - SEAT[2]);
  stand(boss.m, { stage: k > .55 ? 2 : 0, tilt: k * .5, stretch: k * .6, sway: calm ? 0 : Math.sin(Q.t) }); room.userData.stare(k);
  Q.look[0] += (-gazeAt[0] * 1.5 - Q.look[0]) * ease(9, dt); Q.look[1] += (-gazeAt[1] * .8 - Q.look[1]) * ease(9, dt);
  const j = calm ? 0 : k * .012, r = () => (Math.random() - .5) * j; cam.position.set(room.position.x + SEAT[0] + r(), SEAT[1] + r(), room.position.z + SEAT[2]); cam.rotation.set(Q.look[1] + .04, Q.look[0], 0, 'YXZ'); cam.rotation.order = 'XYZ';
  $('quizT').firstChild.style.width = Math.max(0, 1 - (Q.done ? 1 : Q.t / Q.limit)) * 100 + '%'; $('quizT').className = Q.limit - Q.t < 3 ? 'low' : '';
}
// 모두 맞혔다: 낯선 자리에서 깨어나고, 가장 가까운 키카드가 지도에 뜬다
function adjourn() {
  const c = items.filter(o => o.kind === 'card' && !o.taken).sort((a, b) => Math.hypot(a.x * C - P.x, a.y * C - P.z) - Math.hypot(b.x * C - P.x, b.y * C - P.z))[0]; if (c) c.known = true;
  P.batt = 1; surface(); play(); title('회의 끝', c ? '키카드 위치, 지도에 공유됨' : '건전지 충전'); if (document.hidden) pause();
}
// 야근령에게서 먼 낯선 자리로 나온다
function surface() {
  const b = boss, d = field(map, ...SPAWN), open = mixed([...d.keys()].filter(i => map[i] === OPEN && d[i] >= 0)), away = (i, o) => Math.hypot(i % W * C - o.x, Math.floor(i / W) * C - o.z);
  const i = L.gate && passed !== lv ? idx(...SPAWN) : open.find(i => ghosts.every(g => away(i, g.m.position) > 20) && away(i, P) > 15) ?? open[0];
  Object.assign(P, { x: i % W * C, z: Math.floor(i / W) * C, vx: 0, vz: 0, spd: 0, duck: false, crouch: false, yaw: rnd(4) * Math.PI / 2, pitch: 0, tp: 0, cold: now + 8, stam: 1, zero: null }); P.ty = P.yaw; passed = lv; haze();
  for (const g of ghosts) { g.next = g.last = null; g.seenAt = g.heardAt = g.tracedAt = -Infinity; }
  room.visible = nowhere.g.visible = echo.m.visible = false; echo.trail = []; echo.on = 0; echo.next = now + 30; document.body.classList.remove('zero'); world.visible = true; $('quiz').hidden = true; b.wake = now + 75 + rnd(30); b.m.visible = false; hud();
}
/* ───────── 뒤틀림 ─────────
   백룸은 현실을 잘못 베낀 곳이다. 등 뒤에서 벽 한 칸이 다른 자리로 옮겨 가고(지도에서도 그 둘레가 지워진다), 안내판 글자가 틀려진다 */
const behind = (x, z, near = 7, far = 30) => { const a = x - P.x, b = z - P.z, d = Math.hypot(a, b); return d > near && d < far && Math.abs(wrap(Math.atan2(-a, -b) - P.yaw)) > 1.9; };
function shift(can) {
  const { walls, pinned, soft } = world.userData, xy = i => [i % W, Math.floor(i / W)], plain = (i, near = [OPEN]) => { const [x, y] = xy(i); return exits.every(([a, b]) => Math.abs(a - x) + Math.abs(b - y) > 2) && !within(world.userData.booked, x, y) && x > 1 && y > 1 && x < W - 2 && y < H - 2 && SIDES.every(([a, b]) => { const n = i + a + b * W; return near.includes(map[n]) || walls.at.has(n) && map[n] === WALL; }) && !(L.plan && (floor11(x, y) === 2 || SIGNS11.some(([, a, b]) => Math.abs(a - x) < 1.6 && Math.abs(b - y) < 1.6))); };
  const clearOf = i => { const [x, y] = xy(i), far = (a, b) => Math.abs(a - x) + Math.abs(b - y) > 1; return [...exits, ...(L.halls || HALLS)].every(([a, b]) => Math.abs(a - x) + Math.abs(b - y) > 2) && [...items.filter(o => !o.taken), ...soft.map(o => ({ x: o.i % W, y: Math.floor(o.i / W) }))].every(o => far(o.x, o.y)); };
  const from = mixed([...walls.at.keys()].filter(i => soft.every(o => o.wall !== i) && plain(i, [OPEN, DESK, MEET, CUBE, THING, HULK]) && can(i) && ((map[i - 1] === OPEN && map[i + 1] === OPEN) || (map[i - W] === OPEN && map[i + W] === OPEN)))), to = mixed([...map.keys()].filter(i => map[i] === OPEN && !(i % W % 2 && Math.floor(i / W) % 2) && plain(i) && can(i) && clearOf(i) && SIDES.some(([a, b]) => map[i + a + b * W] === WALL)));
  const lost = () => { const d = field(map, ...SPAWN); let n = 0; map.forEach((v, i) => { if (v === OPEN && d[i] < 0) n++; }); return n; }, was = lost();
  for (const a of from.slice(0, 12)) for (const b of to.slice(0, 8)) {
    if (Math.abs(a % W - b % W) + Math.abs(Math.floor(a / W) - Math.floor(b / W)) < 2) continue;
    map[a] = OPEN; map[b] = WALL; if (lost() > was) { map[a] = WALL; map[b] = OPEN; continue; }   // 갇히는 곳이 생기면 물린다
    const k = walls.at.get(a), [x, y] = xy(b); walls.at.delete(a); walls.at.set(b, k); walls.mesh.setMatrixAt(k, new THREE.Matrix4().makeTranslation(x * C, walls.y0, y * C)); walls.mesh.instanceMatrix.needsUpdate = true;
    for (const M of pinned.get(a) || []) M.elements[13] = -50;   // 벽에 걸린 것도 함께 사라진다
    for (const c of [a, b]) for (let v = -1; v <= 1; v++) for (let u = -1; u <= 1; u++) seen[c + u + v * W] = 0;
    return [a, b];
  }
}
function drift(dt) {
  if ((P.drift -= dt) < 0) {
    P.drift = 20 - 8 * deep() + rnd(8); const o = world.userData.signs.find(o => o.to && behind(o.x, o.z, 2));
    if (o) { for (const m of o.on) { const n = sign(o.to, '#23282b', '#c9c6ba', o.w, o.h); m.material.map.dispose(); m.material.dispose(); n.geometry.dispose(); m.material = n.material; } o.to = null; }
    const moved = shift(i => { const x = i % W * C, z = Math.floor(i / W) * C; return behind(x, z) && [...ghosts, boss].every(g => Math.hypot(g.m.position.x - x, g.m.position.z - z) > 8); });
    if (moved) { if (ac) sfx('thud', 1.6, speaker(moved[1] % W * C, 1, Math.floor(moved[1] / W) * C, mon, 5), .55); if (!load('drift')) { save('drift', 1); toast('뒤쪽 맵 바뀌었네', 4000); } }
  }
  world.userData.stain.opacity = calm ? .75 : .7 + .2 * Math.sin(now * 2.1) * Math.sin(now * 13);
  for (const o of world.userData.soft) {
    const a = P.x - o.x, b = P.z - o.z; if (Math.abs(a * o.a + b * o.b) > R + .25 || Math.abs(a * o.b + b * o.a) > .8) continue;
    if (P.running) return slip(); if (now - P.told > 5) { P.told = now; toast('이 벽 콜리전 없네. 뛰면 뚫린다'); }
  }
}
/* ───────── 메아리와 0층 ─────────
   메아리는 몇 초 전의 플레이어다. 걸었던 길을 그대로 뒤따라 걷고, 고개만 늘 지금의 플레이어를 본다. 0층에서는 닿으면 자리를 빼앗긴다.
   판단하는 머리는 없다. 늦게 재생되는 기록일 뿐이라, 멈추면 따라잡히고 왔던 길로 돌아가면 마주친다 */
const face = (m, p) => { m.userData.bones.head.rotation.y = wrap(Math.atan2(m.position.x - p.x, m.position.z - p.z) - m.rotation.y); };
function record(keep) {   // 초당 30번만 남긴다
  const T = echo.trail; if (T.length && now - T.at(-1)[0] < 1 / 30) return;
  T.push([now, P.x, P.z, hero.rotation.y, P.phase, Math.min(1, P.spd * .14), P.squat]); if (now - T[0][0] > keep) { T.shift(); echo.at = Math.max(0, echo.at - 1); }
}
// late초 전의 모습으로 옮긴다. 그때의 기록이 없으면 false
function follow(late, vol) {
  const T = echo.trail, t = now - late, m = echo.m; if (!T.length || T[0][0] > t) return false;
  if (echo.at >= T.length || T[echo.at][0] > t) echo.at = 0; while (echo.at < T.length - 2 && T[echo.at + 1][0] <= t) echo.at++;
  const a = T[echo.at], b = T[echo.at + 1] || a, k = Math.min(1, (t - a[0]) / (b[0] - a[0] || 1)), mix = i => a[i] + (b[i] - a[i]) * k, phase = mix(4);
  m.position.set(mix(1), 0, mix(2)); m.rotation.y = a[3]; m.visible = true; pose(m, { phase, amp: mix(5), crouch: mix(6), light: false }); face(m, P); m.userData.lens.color.setHex(0x111111);
  if (ac) { echo.pan ??= speaker(0, 1, 0, mon, 3); echo.pan.setPosition(m.position.x, .3, m.position.z); }
  const n = Math.floor(phase / Math.PI); if (n !== echo.foot && ac && a[5] > .1) footfall(false, vol, echo.pan); echo.foot = n; return true;
}
const ZERO = 3000;   // 0층은 건물에서 멀리 떨어진 좌표에 있다
/* 현실에서 미끄러져 0층으로. 22m쯤 걸으면 메아리가 뒤따르기 시작하고, 90m를 걸으면 지나온 길, 메아리의 뒤편에 문이 생긴다 */
function slip() {
  world.visible = boss.m.visible = false; for (const g of ghosts) { g.mode = 'wander'; } P.hot = false; P.zero = { t: 0, walked: 0, on: 0 }; nowhere.enter(); haze(); document.body.classList.add('zero');
  Object.assign(P, { x: ZERO + 1.5, z: ZERO + 1.5, vx: 0, vz: 0, stam: 1, fear: 0, out: 0, duck: false, tired: false }); echo.trail = []; echo.at = 0; echo.m.visible = false; $('dread').style.opacity = 0;
  sfx('suck', 1.6); sfx('thud', 1.2); if (!calm) $('scare').animate([{ opacity: 1 }, { opacity: 0 }], 700); title('0층');
}
// 메아리가 몇 초 뒤에 있는가. 버틸수록 좁혀진다. 두 번째 0층은 더 빠르다
const lateness = t => Math.max(lv > 1 ? 3 : 3.6, (lv > 1 ? 6.5 : 8) - t * .06);
function zero(dt) {
  const o = P.zero, e = echo.m; movePlayer(dt); record(70); nowhere.update(P.x, P.z); o.t += dt; o.walked += P.spd * dt;
  if (!o.on && o.walked > 22 && o.t > 7) { o.on = o.t; sfx('flick', .7); }
  const late = lateness(o.t - o.on), here = o.on && follow(late, 2.2), dist = here ? Math.hypot(e.position.x - P.x, e.position.z - P.z) : 99;
  P.fear = Math.max(0, 1 - dist / 14); nowhere.it.value.set(e.position.x, e.position.z, here ? Math.min(9, (o.t - o.on) * 3) : 0); $('grain').style.opacity = .05 + P.fear * .1;
  heart -= dt; if (P.fear > .35 && heart < 0) { heart = 1.1 - P.fear * .6; beep(70, 38, .16, .2 + P.fear * .5); }
  const d = nowhere.door, away = Math.hypot(d.position.x - P.x, d.position.z - P.z);
  if (here && o.walked > 90 && (!d.visible || (away > 50 && o.t > o.moved + 6))) {   // 지나온 길 가운데 메아리보다 뒤, 16m 넘게 떨어진 가장 가까운 곳
    const at = echo.trail.findLast(q => q[0] < now - late - 2 && Math.hypot(q[1] - P.x, q[2] - P.z) > 16); if (at) { o.moved = o.t; nowhere.open(at[1], at[2], at[3]); }
  } else if (d.visible) {
    if ((P.call = (P.call ?? 0) - dt) < 0) { P.call = 2.4; ring(d.position.x, 1.6, d.position.z); }
    if (away < .8) { surface(); sfx('open', 1.2); if (!calm) $('scare').animate([{ opacity: 1 }, { opacity: 0 }], 700); return title(L.name); }
  }
  if (here) notice('echo', e.position, 16); if (dist < .8) { die(echo, 'swap'); P.zero = null; }
}
/* 자리를 빼앗긴 순간: 소리가 모두 끊긴 채 나와 마주 본다 → 바닥에 남은 내 눈앞에서 메아리가 내 대신 문으로 걸어간다 → 문 앞에서 고개만 돌려 돌아보고 퇴근한다 → 불이 꺼진다. 누르면 건너뛴다 */
const LEAVE = 1.9, HOME = 8.6;
function swap(dt) {
  const was = deadT, T = deadT += dt, at = t => was < t && T >= t, m = echo.m, b = m.userData.bones, veil = $('scare').style, { hall, end, door, legs } = room.userData; hero.visible = false; cam.fov = 62; cam.updateProjectionMatrix(); veil.background = '#000'; veil.opacity = 0;
  if (T < LEAVE) {
    if (!echo.from) { echo.from = Math.atan2(P.x - m.position.x, P.z - m.position.z); }
    const a = echo.from, near = .95 - .5 * ease(2.2, T), tilt = ease(1.6, Math.max(0, T - .5)) * .5; m.position.set(P.x - Math.sin(a) * near, 0, P.z - Math.cos(a) * near); m.rotation.y = a + Math.PI; pose(m, { light: false }); b.head.rotation.set(0, 0, tilt); nowhere.it.value.set(P.x, P.z, 300);
    cam.position.set(P.x, 1.78, P.z); cam.rotation.set(0, wrap(a - P.yaw) * ease(9, T) + P.yaw, 0, 'YXZ'); if (at(1.2)) { jot('echo', { ...m.position, y: 1.6 }); sfx('crack', 1.4); } if (at(1.6)) sfx('suck', 1.5); return;
  }
  const x = room.position.x + hall.position.x, z0 = room.position.z, t = T - LEAVE, gone = T > HOME - .9, walk = Math.min(4, Math.max(0, t - .5) * .95), look = Math.min(1, Math.max(0, (t - 5) / .35)) * (t < 5.7 ? 1 : 0);
  if (at(LEAVE)) { nowhere.g.visible = false; room.visible = hall.visible = door.visible = true; end.visible = false; for (const o of legs) o.visible = false; door.position.z = -3.8; hit(); } if (at(LEAVE + 5)) sfx('crack', 1.6); if (at(HOME - .9)) sfx('shut', 1.6);
  const step = Math.floor(walk * 2.15 / Math.PI); if (step !== echo.foot && walk < 4) footfall(true, .9 / (1 + walk * .25)); echo.foot = step;
  m.visible = !gone; m.position.set(x, 0, z0 + 1.2 - walk); m.rotation.y = 0; pose(m, { phase: walk * 2.15, amp: walk > 0 && walk < 4 ? .4 : 0 }); b.head.rotation.y = Math.PI * look; m.userData.lens.color.setHex(0xfff1cf);
  cam.position.set(x + .35, .34, z0 + 3.2); cam.rotation.set(.13, .05, .38, 'YXZ'); veil.opacity = t < .35 ? 1 : gone ? Math.min(1, (T - HOME + .9) * 4) : 0;
  if (T > HOME) { echo.from = null; m.visible = false; veil.opacity = .85; show('over', '야근 확정', '', '다시', true); $('msg').textContent = me; }
  function hit() { sfx('thud', 1.4); }
}
/* 건물 안의 메아리: 0층을 지나온 뒤로는 이따금 발소리가 하나 더 들린다. 내가 멈춰도 멈추지 않고 다가오다가, 돌아보면 잠깐 마주 서 있고 등이 깜빡이면 없다. 해치지는 않는다 */
function haunt(dt) {
  record(12); const e = echo, m = e.m; if (!lv) return;
  const quiet = !P.hidden && !P.locker && ghosts.every(g => g.mode === 'wander' && g.dist > 12) && !(boss.m.visible && !boss.lurk), gone = () => { e.on = 0; e.next = now + 45 + rnd(40); m.visible = false; };
  if (!e.on) { if (quiet && now > e.next && P.spd > 2 && follow(5, 0)) { const far = Math.hypot(m.position.x - P.x, m.position.z - P.z); m.visible = false; if (far > 9 && !inView(m.position)) { e.on = now; e.seen = 0; } } return; }
  if (!quiet || now - e.on > 30) return gone();
  if (inView(m.position)) { face(m, P); m.visible = true; if (!e.seen) beep(52, 40, .9, .5); if ((e.seen += dt) > .8) { P.out = .45; sfx('flick', 1); gone(); } return; }
  if (e.seen) return gone(); follow(5, 1.7); if (Math.hypot(m.position.x - P.x, m.position.z - P.z) < 2.6) { sfx('crack', 1.6, e.pan); gone(); }
}
function step(dt) {
  now += dt; total += dt; reports.settle(now); if (P.zero) return zero(dt);
  movePlayer(dt); if (state !== 'play') return; if ((P.hidden || P.safe) && !P.noise) P.cold = now + 12;   // 숨은 곳에서 나와도 한동안은 야근령이 이쪽으로 순찰하지 않는다. 캐비닛에서 숨소리가 새면 다시 온다
  for (const o of items) {
    if (o.taken) continue;
    o.mesh.rotation.y = now * (o.kind === 'bait' ? -1.6 : 1.6) + o.r; o.mesh.position.y = 1.1 + (calm ? 0 : Math.sin(now * 2.6 + o.r) * .09);
    if (Math.hypot(o.x * C - P.x, o.y * C - P.z) > 1.3) continue;
    if (o.kind === 'bait') { crew.bite(o); continue; }
    o.taken = true; o.mesh.visible = false;
    if (o.kind === 'battery') { P.batt = Math.min(1, P.batt + .6); }
    else if (o.kind === 'coffee') { P.stam = 1; P.buzz = 8; P.tired = false; }
    else { got++; hud(); if (got === L.cards) toast('비상계단 열림'); }
    [520, 660, 880].forEach((f, i) => beep(f, f, .16, .2, 'triangle', i * .08));
  }
  if ((P.knock = (P.knock ?? 9) - dt) < 0) {   // 멀리서 나는 소리: 쿵, 쇳소리, 혼자 돌아가는 복사기
    P.knock = 9 + Math.random() * 14; const n = ['thud', 'thud', 'chime', 'printer'][rnd(4)], a = Math.random() * 7, all = [...map.keys()].filter(i => map[i] === COPIER), i = all[rnd(all.length)], here = n === 'printer' && i !== undefined;
    if (ac) sfx(n, 1.1, speaker(here ? i % W * C : P.x + Math.cos(a) * 9, 1.2, here ? Math.floor(i / W) * C : P.z + Math.sin(a) * 9, amb, 5), n === 'chime' ? .8 : 1);
  }
  if (ac && got >= L.cards && (P.call = (P.call ?? 0) - dt) < 0) { P.call = 2.4; const [x, y, side] = nearExit(); ring(x * C, 2.4, (y + side * .4) * C); }
  if (P.out > 0 && (P.out = Math.max(0, P.out - dt)) === 0) sfx('flick', .5);
  if (!L.dark && (P.blackout -= dt) < 0) { P.blackout = 60 + rnd(50); P.out = 7; sfx('flick', .7); sfx('thud', .5, amb, .7); }   // 이따금 층 전체가 정전된다
  for (const o of phones) if (now > o.at && now < o.till) {   // 울리는 동안, 쫓고 있지 않은 야근령은 전화로 간다
    if ((o.rung = (o.rung ?? 0) - dt) < 0) { o.rung = 2.6; if (ac) sfx('ring', 2.4, speaker(o.x * C, 1, o.y * C, mon, 6)); }
    for (const g of ghosts) if (g.mode === 'wander' || g.mode === 'search') { g.last = side({ x: o.x * C, z: o.y * C }); const k = SIDES.find(([a, b]) => map[idx(o.x + a, o.y + b)] === OPEN); if (k) g.last = [o.x + k[0], o.y + k[1]]; g.tracedAt = now; g.sure = false; if (!o.led?.has(g)) { (o.led ||= new Set()).add(g); g.next = g.peek = null; } }
  } else if (now > o.till) o.led = null;
  if (frame % 15 === 0) for (const d of world.userData.dolls) {   // 마네킹은 보지 않는 사이에만 돌아선다
    const to = Math.atan2(P.x - d.x, P.z - d.z), far = Math.hypot(P.x - d.x, P.z - d.z); if (far > 22 || Math.abs(wrap(to - d.r)) < .35 || inView(d)) continue;
    d.r = to; d.M.makeRotationY(to).setPosition(d.x, 0, d.z); if (ac && far < 9) sfx('crack', 1.3, speaker(d.x, 1.6, d.z, mon, 2));
  }
  let near = 99; for (const g of ghosts) if (state === 'play') near = Math.min(near, moveGhost(g, dt));
  if (state === 'play') { const far = L.lit || P.light ? 14 : 6; for (const g of ghosts) notice('ghost', g.m.position, far); if (boss.m.visible) notice('boss', boss.m.position, far); crew.update(dt); if (state !== 'play') return; moveBoss(dt); drift(dt); if (P.zero) return; haunt(dt); }
  const fear = Math.max(0, 1 - near / 16); P.fear = fear; const hunted = ghosts.some(g => g.mode === 'chase'), stalked = ghosts.some(g => g.mode === 'stalk'); $('dread').style.opacity = hunted ? Math.max(.5, fear) : stalked ? Math.max(.3, fear) : fear;
  if (P.hot && state === 'play' && ghosts.every(g => g.mode === 'wander' || g.mode === 'stun' || (g.mode === 'search' && now - g.seenAt > 5))) { P.hot = false; P.stam = 1; P.tired = false; escapes++; toast('갔네…'); [440, 660, 990].forEach((f, i) => beep(f, f, .18, .22, 'triangle', i * .09)); } $('dread').classList.toggle('chase', hunted); $('grain').style.opacity = .05 + fear * .08;
  heart -= dt; if (fear > .1 && heart < 0) { heart = 1.1 - fear * .7; beep(70, 38, .16, .2 + fear * .5); }
  if (state === 'play' && exits.some(([ex, ey, side]) => Math.hypot(ex * C - P.x, (ey + side * .2) * C - P.z) < 1.5)) {
    if (got >= L.cards) return cleared();
    if (now - (P.told || -9) > 3 || P.told > now) { P.told = now; toast(T('태깅 안 먹네. {n}장 더', { n: L.cards - got })); }
  }
}
const ring = (x, y, z) => { if (ac) { const out = speaker(x, y, z, mon, 7); [880, 660].forEach((f, i) => beep(f, f, .5, .5, 'triangle', i * .22, out)); } };
// 비상계단이 부른다: 열리면 문틀, 유도등, 바닥 빛이 함께 맥동하고 그 방향에서 띵동 소리가 난다
const nearExit = () => exits.reduce((a, b) => Math.hypot(b[0] * C - P.x, b[1] * C - P.z) < Math.hypot(a[0] * C - P.x, a[1] * C - P.z) ? b : a);
function beckon(t) {
  const { edge, aura, spill, halos } = world.userData.beacon, open = got >= L.cards, beat = !open ? .3 : calm ? 1 : .8 + .2 * Math.sin(t * 4), [x, y, side] = nearExit();
  for (const m of [edge, aura, spill, guide]) m.color.setHex(open ? 0x2dff8c : 0xff3a24);
  edge.color.multiplyScalar(open ? beat : .55); aura.opacity = beat * .34; spill.opacity = beat * .6; props.exitSign.color.setScalar(open ? 1.5 * beat : .6); for (const h of halos) h.scale.setScalar(open ? 5 : 2);
  guide.position.set(x * C, 2, (y + side * .15) * C); guide.intensity = open ? 12 * beat : 1.2;
}
function tubesNear(flick, t) {
  const { alive, tubes, pools } = world.userData, d2 = o => Math.hypot(o.x - P.x, o.z - P.z), on = o => L.sensor ? now < o.till : !P.work || d2(o) < 2 + 26 * (1 - P.work.v), some = L.sensor || P.work, col = new THREE.Color();   // 일하는 동안에는 먼 등부터 꺼진다
  if ((some || tubes.userData.some) && frame % 3 === 0) { for (const o of alive) { const v = on(o) ? 1 : .04; if (o.v === v) continue; o.v = v; tubes.setColorAt(o.i, col.setScalar(v)); pools.setColorAt(o.i, col.setScalar(v > .5 ? 1 : 0)); tubes.instanceColor.needsUpdate = pools.instanceColor.needsUpdate = true; } tubes.userData.some = some; }
  if (frame % (some ? 3 : 10) === 0 || !nearest.length) nearest = alive.filter(on).map(o => [d2(o), o]).sort((a, b) => a[0] - b[0]).slice(0, 6).map(e => e[1]);
  const edge = nearest[5] ? d2(nearest[5]) : 99;
  pool.forEach((l, i) => {
    const o = nearest[i]; if (!o) return void (l.intensity = 0);
    const k = !on(o) ? .04 : o.bad && !calm && Math.sin(t * 23 + o.x) + Math.sin(t * 7.3 + o.z) > .5 ? .15 : 1;   // 수명이 다 된 등
    l.position.set(o.x, TALL - .35, o.z); l.intensity = 13 * flick * k * Math.max(0, Math.min(1, (edge - d2(o)) / 2.5));   // 다음 등으로 바뀔 때 튀지 않게
    tubes.setColorAt(o.i, col.setScalar(k)); tubes.instanceColor.needsUpdate = true;
  });
}
let prev = 0, frame = 0, shots = 0, since = 0;
function loop(ms) {
  requestAnimationFrame(loop);
  const dt = Math.max(.001, Math.min(.05, (ms - prev) / 1000 || 0)), t = ms / 1000; prev = ms;
  const w = innerWidth, h = innerHeight, size = renderer.getSize(new THREE.Vector2());
  if (size.x !== w || size.y !== h) { renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); }
  if (frame % 12 === 0) cull();
  $('slats').hidden = state !== 'play' || !P.locker; $('skip').hidden = !skippable();
  if (opt.fps && (shots++, ms - since > 500)) { $('fps').textContent = Math.round(shots * 1000 / (ms - since)) + ' FPS'; shots = 0; since = ms; }
  const fov = opt.fov + (state === 'play' && P.running && opt.bob ? 7 : 0);
  if (state === 'quiz') { cam.fov = Math.min(88, Math.max(52, Math.atan(.78 / cam.aspect) * 360 / Math.PI)) - 8 * (Q.k || 0); cam.updateProjectionMatrix(); } else if (!['dead', 'haul', 'swap'].includes(state) && Math.abs(cam.fov - fov) > .05) { cam.fov += (fov - cam.fov) * ease(8, dt); cam.updateProjectionMatrix(); }
  const flick = state === 'dead' ? .04 : P.out > 0 ? .06 : !calm && Math.sin(t * 1.7) + Math.sin(t * 4.3) + Math.sin(t * 31) * .3 > 1.6 ? .35 : 1;
  hemi.intensity = Math.max(.5, L.light * 1.15) * flick; scene.environmentIntensity = L.light * .2 * flick; world.userData.lamp.color.setScalar(flick); world.userData.glow.opacity = .16 * flick * flick; tubesNear(flick, t); beckon(t);
  if (state === 'play') { step(dt); if (state === 'play') moveCamera(P.x, P.z, dt); if (++frame % 6 === 0) drawMap(); }
  else if (state === 'dead') {
    scare(dt);
  } else if (state === 'meet') { now += dt; meet(dt);
  } else if (state === 'quiz') { quiz(dt);
  } else if (state === 'haul') { haul(dt);
  } else if (state === 'swap') { swap(dt);
  } else if (state === 'menu' || state === 'won') {
    hero.visible = true; hero.position.set(P.x, 0, P.z); hero.rotation.y = Math.PI + Math.sin(t * .8) * (calm ? 0 : .35); (state === 'won' ? dance : idle)(t); hero.userData.lens.color.setHex(0xfff1cf); echo.m.visible = state === 'won'; if (state === 'won') { echo.m.position.set(P.x - 1.75, 0, P.z - .75); echo.m.rotation.y = Math.PI; pose(echo.m, { light: false }); face(echo.m, cam.position); }   // 퇴근한 건 한 명이 아니다
    const wide = w > 700; cam.position.set(P.x + (wide ? .3 : 0), 1.88, P.z + (wide ? 2.05 : 3.1)); cam.lookAt(P.x - (wide ? .62 : 0), wide ? 1.3 : .55, P.z);
  }
  mix(); const front = state === 'menu' || state === 'won', fx = -Math.sin(P.yaw), fz = -Math.cos(P.yaw);
  // 메뉴에서는 얼굴을 아래에서 비추고, 플레이 중에는 손전등이 시선을 따라간다
  if (front) { lamp.position.set(P.x + .7, .7, P.z + 1.9); lamp.intensity = 7 * (flick < 1 ? .45 : 1); }
  else { lamp.position.set(P.x - fx * 1.2, 2.6, P.z - fz * 1.2); lamp.intensity = .5; }
  if (state === 'dead') { lamp.position.set(cam.position.x, cam.position.y - .34, cam.position.z); lamp.intensity = .8; }   // 턱 밑에서 비춘다
  if (room.visible) { const left = state === 'swap', on = Q?.dark > 0 && !left ? .05 : 1, { hall } = room.userData; for (const l of pool) l.intensity = 0; hemi.intensity = .5 * on; scene.environmentIntensity = .03; room.userData.lamp.color.setScalar(on); lamp.position.set(room.position.x, 2.7, room.position.z - .3); lamp.intensity = 11 * on;
    if (hall.visible) {   // 머리 위의 등 셋과 책상 불빛
      const x = room.position.x + hall.position.x, n = Math.round((5.5 + room.position.z - cam.position.z) / 3); lamp.position.set(x, 1.5, room.position.z - 9.4); lamp.intensity = left ? 0 : 5; hemi.intensity *= left ? .12 : .5;
      for (let i = 0; i < 3; i++) { pool[i].position.set(x, 2.45, left ? echo.m.position.z + .8 - i * 2 : room.position.z + 5.5 - 3 * (n + i)); pool[i].intensity = left ? echo.m.visible ? 1.6 : 0 : [.9, .5, 1.6][i] * on; }
    } }
  if (nowhere.g.visible) {   // 0층은 환하다. 형광등 다섯과 문만 진짜 빛을 낸다
    const o = P.zero, near = nowhere.lamps(P.x, P.z), end = near[5]?.[0] ?? 99, e = echo.m.visible ? echo.m.position : null; lamp.intensity = 0; hemi.intensity = .85; scene.environmentIntensity = .05;
    pool.forEach((l, i) => { const q = near[i]; if (!q) return void (l.intensity = 0); l.color.copy(q[3]); l.position.set(q[1], 2.35, q[2]); l.intensity = 5 * Math.min(1, (end - q[0]) / 2) * (e ? Math.min(1, Math.max(0, Math.hypot(q[1] - e.x, q[2] - e.z) - 3) / 5) : 1); });
    guide.color.setHex(0x2dff8c); guide.position.copy(nowhere.door.position).setY(1.6); guide.intensity = nowhere.door.visible ? 9 : 0;
    if (state === 'swap') { for (const l of [...pool, guide]) l.intensity = 0; hemi.intensity = .05; scene.environmentIntensity = .01; lamp.position.set(cam.position.x + .12, cam.position.y - .5, cam.position.z); lamp.intensity = .55; }   // 턱 밑의 빛 하나만 남는다
  } else for (const l of pool) l.color.setHex(0xfff0c8);
  if (frame % 3 === 0 && !calm) props.snow.map.offset.set(Math.random(), Math.random());
  // 손전등은 오른손에 들려 있어 시선을 조금 늦게 따라온다
  P.ty += (P.yaw - P.ty) * ease(16, dt); P.tp += (P.pitch - P.tp) * ease(16, dt);
  const tx = -Math.sin(P.ty), tz = -Math.cos(P.ty), cp = Math.cos(P.tp), low = P.eye - .2 + Math.sin(P.phase * 2) * .012;
  torch.position.set(P.x - tz * .2, low, P.z + tx * .2); torch.target.position.set(P.x + tx * cp * 8, low + Math.sin(P.tp) * 8, P.z + tz * cp * 8);
  const weak = !calm && ((P.fear > .35 && Math.random() < P.fear * .35) || (P.batt < .12 && Math.sin(t * 19) + Math.sin(t * 7) > .9));   // 야근령이 가깝거나 건전지가 닳으면 깜빡인다
  let reach = .4; while (reach < 6 && !touches(P.x + tx * reach, P.z + tz * reach, .05, opaque)) reach += .1;
  if (P.tp < -.1) reach = Math.min(reach, low * .7 / Math.sin(-P.tp));                // 바닥이나 책상을 내려다볼 때
  for (const g of boss.m.visible ? [...ghosts, boss] : ghosts) { const gx = g.m.position.x - P.x, gz = g.m.position.z - P.z, d = Math.hypot(gx, gz); if (gx * tx + gz * tz > d * .85) reach = Math.min(reach, Math.max(.4, d - .4)); }
  P.glare += (Math.min(1, (.25 + reach) ** 1.4 / 10) - P.glare) * ease(8, dt);   // 코앞의 벽이 하얗게 타지 않게 줄인다
  torch.intensity = front || !P.light || P.locker || ['dead', 'meet', 'quiz', 'haul', 'swap'].includes(state) ? 0 : 105 * P.glare * (P.batt > 0 ? 1 : .22) * (weak ? .15 : 1);
  if (state === 'play') torch.intensity += (calm ? 90 : 420) * Math.exp(-(now - P.burstAt) * 7);
  renderer.render(scene, cam); if (snap && !(state === 'play' && P.out > 0)) shoot(); snap = null;   // 불이 꺼져 있으면 다음에 보일 때 찍는다
}

/* 주소 끝에 #selftest 를 붙이면 콘솔에서 평면 생성 규칙을 검사한다 */
if (location.hash === '#selftest') {
  let bad = 0; const wrong = {};   // 벽을 등지지 않았거나 앞이 막힌 가구
  for (const l of LEVELS) for (let i = 0; i < 300; i++) {
    const { g, turn, items, lockers, stuff } = generate(l), d = field(g, ...SPAWN);
    if (lockers.length < 5 || lockers.some(o => d[idx(o.x - o.dx, o.y - o.dy)] < 0)) bad++;
    if (['bell', 'bell', 'bell', 'mine', 'work', 'work'].some((n, i) => stuff[i].name !== n) || stuff.some(o => !SIDES.some(([a, b]) => d[idx(o.x + a, o.y + b)] >= 0))) bad++;
    if (items.filter(o => o.kind === 'card').length !== l.cards || items.some(o => d[idx(o.x, o.y)] < 0) || (l.exits || EXITS).some(([x, y]) => d[idx(x, y)] < 0) || (l.halls || HALLS).some(h => d[idx(...h)] < 0) || (!l.plan && !g[idx(17, 15)] && d[idx(17, 15)] < 0) || (l.plan && g.some((v, i) => v === OPEN && d[i] < 0))) bad++;
    g.forEach((v, i) => { if (!HUG.has(v)) return; const [a, b] = SIDES[turn[i]], back = g[i + a + b * W], front = g[i - a - b * W]; if (!LINK.has(back) || LINK.has(front)) { bad++; wrong[v] = (wrong[v] || 0) + 1; } });
    for (let x = 0; x < W; x++) if (!g[idx(x, 0)] || !g[idx(x, H - 1)]) bad++;
    for (let y = 0; y < H; y++) if (!g[idx(0, y)] || !g[idx(W - 1, y)]) bad++;
  }
  const ok = (c, why) => { if (!c) { bad++; console.log('실패: ' + why); } }, ghost = o => decideGhost({ canSee: false, sinceSeen: Infinity, sinceTrace: Infinity, ...o });
  ok(ghost({ canSee: true, dist: 30 }) === 'stalk' && ghost({ canSee: true, dist: 12, rushing: true }) === 'chase' && ghost({ canSee: true, dist: 16, rushing: true }) === 'stalk' && ghost({ canSee: true, dist: 30, staring: true }) === 'stare' && ghost({ canSee: true, dist: 5 }) === 'chase' && ghost({ canSee: true, stunned: true }) === 'stun' && ghost({ sinceTrace: 5 }) === 'search' && ghost({}) === 'wander', '야근령 판단');
  { const keep = map; map = new Uint8Array(W * H); map[idx(5, 5)] = DESK; const z = 5 * C + .4;
    ok(touches(5 * C, z, R, standing) && !touches(5 * C, z, R, ducking), '책상 밑은 앉아야 들어간다');
    const p = { x: 5 * C, z }; push(p, R, standing); ok(!touches(p.x, p.z, R - .01, standing), '밀어내면 겹치지 않는다');
    const old = panes; map.fill(0); map[idx(4, 5)] = map[idx(7, 5)] = WALL; map[idx(5, 5)] = map[idx(6, 5)] = GLASS; panes = glaze(map);
    ok(touches(16.5, 15, .1, standing) && !touches(16.5, 15.6, R, standing) && !clear({ x: 16.5, z: 14.5 }, { x: 16.5, z: 15.5 }, 1) && side({ x: 16, z: 14.5 })[1] === 4 && side({ x: 16, z: 15.5 })[1] === 6, '얇은 유리는 막되 바로 앞까지 갈 수 있다'); map = keep; panes = old; }
  { build(0); const p = boss.m.position; P.x = 48; P.z = 27; p.set(42, 0, 27); cam.aspect = 1.7; P.yaw = Math.PI / 2; const seen = watched(); P.yaw = -Math.PI / 2; ok(seen && !watched(), '연구소장령은 시야에 있을 때만 멈춘다'); }
  for (let n = 0; n < LEVELS.length; n++) {   // 11층은 아직 진짜 회사에 가까워 옮길 벽이 없을 때도 있다
    build(n); let moves = 0; const gone = () => { const d = field(map, ...SPAWN); return map.reduce((s, v, i) => s + (v === OPEN && d[i] < 0), 0); }, before = gone();
    for (let i = 0; i < 25; i++) if (shift(() => true)) moves++;
    ok((!n || L.form || moves) && gone() <= before && world.userData.walls.at.size === world.userData.walls.mesh.count && [...world.userData.walls.at.keys()].every(i => map[i] === WALL) && world.userData.soft.length === 2, `${LEVELS[n].name}: 벽이 옮겨 가도 갇히지 않는다 (${moves}번)`);
  }
  ok(complete(), '번역이 빠짐없다'); ok(filed(), '보고서는 겪은 뒤에 채워진다'); ok(sound(), '질문마다 선택지 셋이 서로 다르다'); ok(LEVELS.every(l => l.ghosts > 1 && (l.halls || HALLS).length > l.ghosts), '어느 층에나 야근령이 둘 이상이다');
  ok(endless(), '0층에는 갇힌 방이 없다');
  { P.zero = {}; nowhere.enter(); const p = { x: 3001.5, z: 3001.5 }; for (let i = 0; i < 4000; i++) { p.x += Math.cos(i / 90) * .1; p.z += Math.sin(i / 400) * .1; push(p, R); push(p, R); } ok(!touches(p.x, p.z, R - .03) , '0층 벽을 뚫지 않는다'); nowhere.g.visible = false; P.zero = null; }
  console.log(bad ? `selftest 실패 ${bad} ${JSON.stringify(wrong)}` : `selftest 통과: 평면 ${LEVELS.length * 300}개`);
  window.dev = { reports, jot, notice, crew, field, side, ask, get within() { return within; }, echo, nowhere, zero, swap, haunt, surface, shift, slip, drift, office, room, die, convene, answer, get Q() { return Q; }, boss, stand, watched, get hero() { return hero; }, pose, cam, scene, P, burst, LEVELS, keys, opt, moveGhost, touches, standing, pause, use, stalk, begin, step, loop, renderer, get s() { return { state, deadT, lv, got, items, lockers, phones, ghosts, now, map, world, stuff }; } };
}
// 그래픽 연결이 끊기면 하얗게 멈춘 화면 대신 안내를 띄운다. 다시 불러오면 이 층부터 이어진다
$('view').addEventListener('webglcontextlost', () => {
  if (state === 'lost') return; if (state !== 'menu' && state !== 'won') save('run', { lv, total });
  $('view').hidden = $('load').hidden = true; show('lost', '화면 끊김', '그래픽 연결이 끊겼습니다. 자주 끊기면 설정에서 품질을 낮춰 주세요.', '다시 불러오기'); $('go').disabled = false;
});
applyOpts(); await loading(.8); build(0); await loading(.9); await renderer.compileAsync(scene, cam);
if (state === 'menu') { loop(performance.now()); $('load').hidden = true; $('go').disabled = false; $('go').textContent = T('시작'); }
if (state === 'menu') { const r = load('run'); if (r && LEVELS[r.lv]) { $('go').textContent = T('이어하기'); $('fresh').hidden = false; } }
