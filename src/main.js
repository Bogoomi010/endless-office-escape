import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { makeProps } from './props.js';
import { makeHero, pose } from './hero.js';
import { makeBoss, stand } from './boss.js';

// 빌드 없이 GitHub Pages에서도, Vite에서도 풀리는 표준 경로 표기
const ghostUrl = new URL('./models/ghost.glb', import.meta.url).href, officeUrl = new URL('./models/office.glb', import.meta.url).href;

/* 실사 표면 사진(Poly Haven, CC0). _d 색, _n 요철, _r 거칠기 */
const files = ['carpet', 'plaster', 'concrete', 'wood', 'tile', 'grass', 'table'].flatMap(n => ['d', 'n', 'r'].map(k => `${n}_${k}`)), photo = {}, office = {}; let ghostModel;
try {
  const glb = u => new GLTFLoader().loadAsync(u).then(r => r.scene);
  await Promise.all([glb(ghostUrl).then(m => ghostModel = m), glb(officeUrl).then(m => { for (const o of m.children) office[o.name] = o.isMesh ? [o] : o.children; }), ...files.map(async name => {
    const t = await new THREE.TextureLoader().loadAsync(new URL(`./textures/${name}.webp`, import.meta.url).href);
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; t.userData.keep = true; if (name.endsWith('_d')) t.colorSpace = THREE.SRGBColorSpace;
    photo[name] = t;
  })]);
} catch (e) { document.getElementById('msg').textContent = '게임 파일을 불러오지 못했습니다. 연결을 확인하고 새로고침해 주세요.'; throw e; }

const $ = id => document.getElementById(id);
const W = 36, H = 36, C = 3, TALL = 3.3;           // 격자 크기, 칸 한 변(m), 천장 높이
const OPEN = 0, WALL = 1, DESK = 2, CORE = 3, TREE = 4, SHELF = 5, COPIER = 6, FRIDGE = 7, SOFA = 8, GLASS = 9, WINDOW = 10, FROST = 11, CUBE = 12, PLANT = 13, BENCH = 14, STALL = 15, SINK = 16, BOOTH = 17, LOCKER = 18, MEET = 22, WATER = 23, VENDING = 24, BOXES = 25;   // 투명 유리는 막혀 있지만 서로 보이고, 반투명 유리(FROST)는 시야도 막는다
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
// 11층 바닥: 1 나무 마루(복도, 탕비실, 간식 코너, CEO실), 2 화장실·양치실 타일, 0 카펫
const floor11 = (x, y) => (y <= 6 && x <= 7) || (x <= 6 && y >= 10 && y <= 12) ? 2 : (y >= 7 && y <= 9) || (x >= 8 && x <= 10 && y >= 10 && y <= 12) || (x <= 7 && y >= 28) || (x >= 28 && y >= 26) ? 1 : 0;
// 11층 안내판: 글자, x, z(칸 단위), 너비(m)
const SIGNS11 = [['남자 화장실', 2, 7.52, 1.8], ['여자 화장실', 6, 7.52, 1.8], ['비상 엘리베이터', 22, 7.52, 2.2], ['회의실 1', 26, 7, 1.6], ['회의실 2', 29, 7, 1.6], ['회의실 3', 32, 7, 1.6],
  ['연구실', 12.5, 10, 2], ['비즈그룹', 24.5, 10, 2], ['전화부스 1', 17, 13, 1.8], ['전화부스 2', 21, 13, 1.8], ['비즈그룹', 29.5, 10, 2], ['간식 코너', 4.5, 26.48, 2], ['CEO실', 28, 25, 1.6],
  ['탕비실', 9, 9.48, 1.4], ['남자 양치실', 2, 9.48, 1.8], ['여자 양치실', 5, 9.48, 1.8]];
const SIDES = [[0, -1], [0, 1], [-1, 0], [1, 0]];      // 캐비닛이 등을 댄 벽 쪽. 칸 값은 LOCKER + 순번
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const LEVELS = [
  { name:'11층', plan:FLOOR11, exits:[[9, 8, -1], [19, 8, -1]], halls:[SPAWN, [23, 23], [7, 23], [24, 11], [31, 9]], cards:3, ghosts:1, boss:true, speed:4.9, wall:'#c4c8c6', floor:'#3b3f45', ceil:'#b9bcb8', fog:0x0b0e11, light:.3,
    say:'새벽 3시 12분. 아무도 없어야 합니다.', memo:'그것은 벽 너머에서도 당신 쪽을 보고 있습니다. 숨으면 놓치고, 강한 빛에는 잠시 눈이 멉니다. 두리번거리면 놓친 겁니다. 추신. 흰 바지를 입은 분은 연구소장님이 아닙니다. 소장님은 오늘 휴가입니다. 구석에 서 있는 것을 보셨다면 이미 따라오고 있을 겁니다.' },
  { name:'10층', cards:4, ghosts:1, speed:5.5, wall:'#9fb0a4', stripe:'#8a9d92', floor:'#59675f', fog:0x0b1210, light:.2,
    say:'분명 한 층 내려왔는데, 또 사무실입니다.', memo:'책상 밑은 안전합니다. 단, 들어가는 모습을 들키지 않았을 때만요. 김 대리는 들켰습니다.' },
  { name:'7층', dark:true, cards:3, ghosts:1, boss:true, speed:5.4, wall:'#7d858c', stripe:'#6d757c', floor:'#3c4046', fog:0x040506, light:.1,
    say:'전기가 끊긴 층. 건전지를 아끼세요.', memo:'손전등을 끄면 그것도 잘 못 봅니다. 발소리가 들리면 끄고, 앉고, 기다리세요.' },
  { name:'4층?', lit:true, cards:4, ghosts:2, speed:5.3, wall:'#cdb95c', stripe:'#bda84a', floor:'#97844a', ceil:'#d8cf9a', fog:0x2a230c, light:.42,
    say:'이 건물에는 4층이 없습니다.', memo:'여기는 도면에 없는 층입니다. 형광등 소리가 멈추면 벽에서 떨어지세요. 우리는 셋이었는데 지금은 저 혼자입니다.' },
  { name:'1층 로비', twin:true, halls:[SPAWN, [26, 24], [6, 24], [26, 10], [22, 26]], cards:5, ghosts:2, boss:true, speed:5.6, wall:'#b77b68', stripe:'#a16554', floor:'#553a35', fog:0x120706, light:.18,
    say:'두 건물을 잇는 넓은 복도 끝에 출구가 있습니다. 저것들도 그걸 압니다.', memo:'퇴근 기록: 0명. 마지막 줄에 당신의 이름이 미리 적혀 있습니다. 시간은 비어 있습니다.' },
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

function generate({ cards, plan, exits: doors = EXITS, halls = HALLS, twin: two = false }) {
  twin = two;
  for (;;) {
    const g = new Uint8Array(W * H), turn = new Uint8Array(W * H), want = [];   // turn: 가구가 등을 댄 쪽(SIDES 순번)
    if (plan) plan.forEach((row, y) => [...row].forEach((ch, x) => g[idx(x, y)] = CODE[ch])); else {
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
    if (plan) g.forEach((v, i) => { if (HUG.has(v)) for (const solid of [[GLASS, FROST], [WALL, CORE, WINDOW]]) SIDES.forEach(([a, b], k) => { if (solid.includes(g[i + a + b * W]) && g[i - a - b * W] === OPEN) turn[i] = k; }); });
    d = field(g, ...SPAWN);
    g.forEach((v, i) => {
      if (v !== OPEN) return;
      if (d[i] > 7 && (plan || (zone(i % W, Math.floor(i / W)) === 1 && !isHall(i % W, Math.floor(i / W))))) spots.push(i);
    });
    // 줍는 물건은 서로 떨어뜨려 놓는다
    const items = [], kinds = [...Array(cards).fill('card'), 'coffee', 'coffee', 'battery', 'battery', 'memo'];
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
    if (lockers.length > 4) return { g, turn, items, lockers };
  }
}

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
   s.staring    방금 발견하고 멈춰 서서 응시하는 중인가
   s.canSee     지금 플레이어가 보이는가
   s.sinceSeen  마지막으로 본 뒤 지난 시간(초), 본 적 없으면 Infinity
   s.traced     보이지 않아도 어디 있는지 아는가. 숨거나 섬광을 맞히면 끊긴다
   s.sinceTrace 위치를 놓친 뒤 지난 시간(초)
   반환값: 'stun' | 'stare' | 'chase' 돌진 | 'stalk' 어디든 걸어서 따라옴 | 'search' 놓친 곳 주변을 뒤짐 | 'wander' 포기하고 떠남 */
function decideGhost(s) {
  if (s.stunned) return 'stun';
  if (s.staring) return 'stare';
  if (s.canSee || s.sinceSeen < (s.traced ? 2.5 : 1)) return 'chase';   // 모퉁이를 돌아도 잠시 기세가 남는다
  if (s.traced) return 'stalk';
  return s.sinceTrace < 10 ? 'search' : 'wander';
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
function tex(w, h, draw, rx = 1, ry = 1) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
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
// 손전등 빛의 결: 밝은 심, 반사경 고리, 렌즈 얼룩
torch.map = tex(512, 512, c => {
  rect(c, '#000', 0, 0, 512, 512); const q = c.createRadialGradient(256, 256, 0, 256, 256, 256); for (const [t, v] of [[0, 255], [.16, 240], [.32, 150], [.38, 162], [.44, 112], [.7, 58], [.78, 66], [.88, 24], [1, 0]]) q.addColorStop(t, `rgb(${v},${v},${v})`); c.fillStyle = q; c.fillRect(0, 0, 512, 512);
  c.filter = 'blur(9px)'; for (let i = 0; i < 26; i++) { c.fillStyle = i % 2 ? '#0000001c' : '#ffffff12'; c.beginPath(); c.ellipse(rnd(512), rnd(512), 14 + rnd(60), 8 + rnd(30), rnd(6), 0, 7); c.fill(); } c.filter = 'none';
});
const board = map => new THREE.MeshStandardMaterial({ map, emissiveMap: map, emissive: 0xffffff, emissiveIntensity: .1, roughness: .55 });   // 안내판은 빛을 받아야 보인다
function sign(text, bg, fg, w, h) {
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), board(tex(512, Math.round(512 * h / w), (c, a, b) => {
    rect(c, bg, 0, 0, a, b); c.fillStyle = fg; c.font = `700 ${b * .56}px "Malgun Gothic",sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(text, a / 2, b / 2, a * .92); speck(c, a, b, 500, .04);
  })));
}

/* 야근령: 뼈대가 있는 모델을 복제하고, 게임 축(x 오른쪽, y 위, -z 정면) 기준으로 관절을 돌린다 */
ghostModel.traverse(o => {
  if (!o.isMesh) return;
  o.frustumCulled = false; o.geometry.userData.keep = o.material.userData.keep = true;
  if (o.geometry.attributes.color) { o.material.vertexColors = true; o.material.color.setScalar({ skin: .62, cloth: .38, hair: .3 }[o.material.name] || .8); }
  if (o.material.name === 'hair') o.material.roughness = .8;
  if (o.material.name === 'eyes') { o.material.fog = false; o.material.emissiveIntensity = 5; }
});
function makeGhost() {
  const g = new THREE.Group(), body = clone(ghostModel), bones = {}; body.updateMatrixWorld(true);
  body.traverse(b => { if (b.isBone) { const up = b.parent.getWorldQuaternion(new THREE.Quaternion()); bones[b.name] = { b, up, down: up.clone().invert(), rest: b.quaternion.clone(), y: b.position.y }; } });
  // 멀리 어둠 속에서도 보이는 점 같은 눈빛
  const at = [-1, 1].map(k => bones.head.b.worldToLocal(new THREE.Vector3(k * .042, 2.54, -.135))), eyes = new THREE.Points(new THREE.BufferGeometry().setFromPoints(at), new THREE.PointsMaterial({ color: 0xffd9a8, size: 2.6 * renderer.getPixelRatio(), sizeAttenuation: false, fog: false }));
  eyes.frustumCulled = false; bones.head.b.add(eyes);
  g.add(body); g.userData = { bones, body };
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
  if (!kill && !blind) {
    const h = bones.head; g.m.updateMatrixWorld(true);
    turnQ.setFromEuler(turnE.set(g.gaze[1], g.gaze[0], .22 + snap * .5 + jit(.03 + r * .06), 'YXZ')); turnE.order = 'XYZ';
    h.b.quaternion.copy(h.b.parent.getWorldQuaternion(gazeQ).invert()).multiply(turnQ).multiply(h.up).multiply(h.rest);
  }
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
const props = makeProps({ tex, rect, speck, rnd, surf }); Object.assign(office, props.office);
// 같은 모델은 한 번에 그리고, 설정한 거리 밖은 뺀다
function place(name, spots, material) {
  for (const o of office[name]) {
    const mesh = new THREE.InstancedMesh(o.geometry, material || o.material, spots.length); mesh.frustumCulled = false; mesh.count = 0;
    mesh.userData.flat = /clutter|notes|gear|display|spr|smoke|vent|power/.test(name); mesh.userData.spots = spots; world.add(mesh); world.userData.crowd.push(mesh);
  }
}
function cull() {
  for (const m of world.userData.crowd) {
    let n = 0; for (const s of m.userData.spots) if (Math.hypot(s.elements[12] - P.x, s.elements[14] - P.z) < opt.far) m.setMatrixAt(n++, s);
    m.count = n; m.instanceMatrix.needsUpdate = true;
  }
}
function furnish() {
  const list = {}, o = new THREE.Object3D(); world.userData.crowd = [];
  const add = (name, x, y, z, r = 0) => { o.position.set(x, y, z); o.rotation.y = r; o.updateMatrix(); (list[name] ||= []).push(o.matrix.clone()); };
  const chair = (x, z, r) => add('chair', x + (Math.random() - .5) * .12, 0, z + (Math.random() - .5) * .16, r + (Math.random() - .5) * (Math.random() < .25 ? 2.4 : .5));
  const desktop = (x, y, z, r) => { for (const n of ['monitor', Math.random() < .28 ? 'on' : 'display', 'gear']) add(n, x, y, z, r); if (Math.random() < .82) add('clutter' + rnd(6), x, y, z, r); };
  map.forEach((v, i) => {
    const x = i % W * C, z = Math.floor(i / W) * C;
    if (v === CUBE) {
      for (const k of [-1.47, 0, 1.47]) add('sidewall', x + k, 0, z);
      for (const k of [-.735, .735]) { add('screenwall', x + k, 0, z); for (const s of [1, -1]) { const r = s > 0 ? 0 : Math.PI; add('seat', x + k, 0, z, r); add('tower', x + k, 0, z, r); desktop(x + k, 0, z, r); if (Math.random() < .35) add('notes', x + k, 0, z, r); if (Math.random() < .88) chair(x + k, z + s * 1.08, r); } }
    }
    if (v === DESK) { add('olddesk', x, 0, z); desktop(x, .04, z - .42, 0); if (Math.random() < .8) chair(x, z + .85, 0); }
    if (v === MEET) { add('meeting', x, 0, z); for (const k of [-.55, .55]) for (const s of [1, -1]) chair(x + k, z + s * .92, s > 0 ? 0 : Math.PI); }
    if (v === BOOTH) { add('seat', x, 0, z - 2.94); add('booth', x, 0, z - 2.94); chair(x, z - 1.84, 0); }
    if (v === BENCH) add('bench', x, 0, z); if (v === TREE) add('tree' + rnd(2), x, 0, z, Math.random() * 6);
    if (v === PLANT) { const [a, b] = nook(i); add('plant' + rnd(2), x + a, 0, z + b, Math.random() * 6); }
    if (v >= LOCKER && v < MEET) add('locker', x, 0, z, FACING[v - LOCKER]);
    if (v === WINDOW) SIDES.forEach(([a, b], k) => { const n = map[i - a - b * W]; if (n !== undefined && n !== WINDOW && n !== WALL && n !== CORE) add('window' + rnd(3), x, 0, z, FACING[k]); });
    if (HUG.has(v)) add({ [SHELF]: 'shelf' + rnd(3), [FRIDGE]: 'fridge', [COPIER]: 'copier', [SOFA]: 'sofa', [WATER]: 'water', [VENDING]: 'vending', [BOXES]: 'boxes', [STALL]: 'stall' + rnd(2), [SINK]: L.plan && floor11(i % W, Math.floor(i / W)) === 1 ? 'pantry' : 'sink' }[v], x, 0, z - (v === SHELF && !way[i] && panes[i - W] ? 1.44 : 0), FACING[way[i]]);
  });
  // 문
  const doors = [[13, 8, -1], [15, 8, -1], ...(L.plan ? [[22, 8, -1]] : [])]; for (const [x, y] of doors) add('lift', x * C, 0, y * C);
  for (const [x, y, side] of L.exits || EXITS) { add('exit', x * C, 0, y * C, side < 0 ? 0 : Math.PI); doors.push([x, y]); }
  // 벽에는 소화기, 소화전, 시계, 게시판, 화이트보드, 콘센트를 서로 떨어뜨려 단다
  const hung = [], gap = { ext: 8, hydrant: 13, clock: 9, notice: 10, white: 9, power: 3 }, cells = [...map.keys()].filter(i => map[i] === OPEN && !(L.plan && floor11(i % W, Math.floor(i / W)) === 2)).sort(() => Math.random() - .5);
  for (const i of cells) {
    const x = i % W, y = Math.floor(i / W), k = SIDES.findIndex(([a, b]) => [WALL, CORE].includes(map[i + a + b * W])); if (k < 0 || doors.some(([a, b]) => Math.abs(a - x) < 2 && Math.abs(b - y) < 2)) continue;
    const name = Object.keys(gap).find(n => !hung.some(h => h.n === n && Math.abs(h.x - x) + Math.abs(h.y - y) < gap[n]) && !hung.some(h => h.x === x && h.y === y)); if (!name) continue;
    hung.push({ n: name, x, y }); add(name, x * C, 0, y * C, FACING[k]);
  }
  map.forEach((v, i) => { const x = i % W, y = Math.floor(i / W); if (v !== OPEN && v !== CUBE) return; if (!(x % 2) && !(y % 2)) add('spr', x * C, 0, y * C); if (x % 4 === 2 && y % 4 === 1) add('vent', x * C, 0, y * C); if (x % 6 === 3 && y % 6 === 4) add('smoke', x * C, 0, y * C); });
  // 줍는 물건은 빼놓은 의자나 복사지 상자 위에 놓여 있다
  for (const o of items) { o.r = Math.random() * 6; add(o.kind === 'card' || o.kind === 'memo' ? 'chair' : 'ream', o.x * C, 0, o.y * C, o.r); }
  for (const [name, spots] of Object.entries(list)) name === 'on' ? place('display', spots, lit) : place(name, spots);
}

/* ───────── 층 조립 ───────── */
const FACING = [0, Math.PI, Math.PI / 2, -Math.PI / 2];   // SIDES 순번마다 가구를 돌리는 각도
const spin = ([a, b, c, d], k) => [[a, b, c, d], [-c, -d, -a, -b], [b, -c, d, -a], [-d, a, -b, c]][k];
// 화분은 칸 한가운데가 아니라 벽이나 유리 쪽 구석에 둔다
function nook(i) { let a = 0, b = 0; for (const [dx, dy] of SIDES) if (LINK.has(map[i + dx + dy * W])) { a ||= dx * 1.05; b ||= dy * 1.05; } return [a, b]; }
const spark = tex(64, 64, c => { const q = c.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, '#fffbe8'); q.addColorStop(.12, '#fff4cc99'); q.addColorStop(.4, '#ffe9a81c'); q.addColorStop(1, '#0000'); c.fillStyle = q; c.fillRect(0, 0, 64, 64); }); spark.userData.keep = true;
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
    c.filter = 'blur(1px)'; for (let i = 0; i < 350; i++) { const t = Math.random(); rect(c, t < .6 ? '#d8953faa' : t < .85 ? '#e6dcc0aa' : '#b52a1caa', rnd(w), H0 + 70 + Math.random() ** 2 * 420, 3, 2.4); } c.filter = 'none';
    const haze = c.createLinearGradient(0, H0 - 80, 0, H0 + 260); haze.addColorStop(0, '#0000'); haze.addColorStop(.4, '#5a452a26'); haze.addColorStop(1, '#0000'); c.fillStyle = haze; c.fillRect(0, H0 - 80, w, 340);
  }); sky.mapping = THREE.EquirectangularReflectionMapping; sky.userData.keep = true; return sky;
}
let world, map, way = [], spun = [], items, lockers, exits = EXITS, ghosts = [], lv = 0, L = LEVELS[0], seen, got = 0;
const hero = makeHero({ tex, rect, speck, shade }); scene.add(hero);
const boss = { m: makeBoss({ tex, rect, speck, shade }) }; scene.add(boss.m);
function build(n) {
  lv = n; L = LEVELS[n]; for (const g of ghosts) if (g.pan) { g.hiss.stop(); g.pan.disconnect(); }
  if (world) { scene.remove(world); world.traverse(o => { if (!o.geometry?.userData.keep) o.geometry?.dispose(); if (o.isInstancedMesh) o.dispose(); [].concat(o.material || []).forEach(m => { if (m.userData.keep) return; if (!m.map?.userData.keep) m.map?.dispose(); m.dispose(); }); }); }
  world = new THREE.Group(); scene.add(world);
  const made = generate(L); map = made.g; way = made.turn; panes = glaze(map); spun = [];
  map.forEach((v, i) => { if (HUG.has(v)) spun[i] = v === SHELF && !way[i] && panes[i - W] ? NONE : SOLID[v].map(r => spin(r, way[i])); if (v === PLANT) { const [a, b] = nook(i); spun[i] = [[a - .2, b - .2, a + .2, b + .2]]; } });
  items = made.items; lockers = made.lockers; got = 0; seen = new Uint8Array(W * H);
  scene.fog = new THREE.FogExp2(L.fog, .058); scene.background = L.plan ? night() : new THREE.Color(L.fog); props.lit.color.setScalar(L.dark ? .03 : .85);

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
    mesh.frustumCulled = false; world.add(mesh);
  };
  put(WALL, new THREE.BoxGeometry(C, TALL, C), paper, TALL / 2);
  put(CORE, new THREE.BoxGeometry(C, TALL, C), stone, TALL / 2);
  furnish();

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
  } else tiles(surf('grass', 2, 0x9aa890), .005, (x, y) => zone(x, y) === 2);

  const across = L.plan ? W - 3 : W, mid = (L.plan ? 17 : (W - 1) / 2) * C;   // 11층 바닥과 천장은 창 안쪽까지만
  const flat = (m, y, up) => { const p = new THREE.Mesh(new THREE.PlaneGeometry(across * C, across * C), m); p.rotation.x = up ? -Math.PI / 2 : Math.PI / 2; p.position.set(mid, y, mid); world.add(p); };
  // 50cm 카펫 타일을 결이 엇갈리게 깐다
  const pile = surf('carpet', 1, L.floor); pile.map = tex(1024, 1024, c => { for (const [x, y] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { c.save(); c.translate(x * 512 + 256, y * 512 + 256); if ((x + y) % 2) c.rotate(Math.PI / 2); c.drawImage(photo.carpet_d.image, 0, 0, 700, 700, -256, -256, 512, 512); rect(c, (x + y) % 2 ? '#0000000a' : '#ffffff05', -256, -256, 512, 512); rect(c, '#0004', -256, -256, 512, 3); rect(c, '#0004', -256, -256, 3, 512); c.restore(); } });
  pile.normalScale.set(.25, .25); flat(pile, 0, true);
  const ceil = mat(0xffffff, tex(1280, 1280, (c, w, h) => {   // 60cm 흡음 텍스와 T바
    const q = w / 5; for (let y = 0; y < 5; y++) for (let x = 0; x < 5; x++) { const v = 196 + rnd(16); rect(c, `rgb(${v},${v},${v - 5})`, x * q, y * q, q, q); }
    for (let i = 0; i < 16000; i++) { c.fillStyle = i % 3 ? '#0000003a' : '#00000022'; c.fillRect(rnd(w), rnd(h), 1 + rnd(3), 1 + rnd(2)); }
    tint(c, L.ceil || '#cfc79f', 0, 0, w, h);
    for (let k = 0; k < 5; k++) { for (const [o, t, col] of [[-5, 10, '#8d8c84'], [-5, 2, '#3c3b37'], [4, 2, '#3c3b37']]) { rect(c, col, (k * q + o + w) % w, 0, t, h); rect(c, col, 0, (k * q + o + h) % h, w, t); } }
  }, across, across), .95);
  flat(ceil, TALL, false);
  // 물에 젖은 텍스와 빠진 텍스는 되풀이되지 않게 한 장씩 따로 붙인다
  const tile = (n, m, tall = .004) => { const list = [...map.keys()].filter(i => map[i] !== WALL && map[i] !== CORE && map[i] !== WINDOW && !(i % W % 2 && Math.floor(i / W) % 2)).sort(() => Math.random() - .5).slice(0, n), o = new THREE.InstancedMesh(new THREE.PlaneGeometry(.585, .585).rotateX(Math.PI / 2), m, list.length); list.forEach((i, k) => o.setMatrixAt(k, new THREE.Matrix4().makeRotationY(rnd(4) * Math.PI / 2).setPosition(i % W * C + (rnd(5) - 2) * .6, TALL - tall, Math.floor(i / W) * C + (rnd(5) - 2) * .6))); o.frustumCulled = false; world.add(o); };
  tile(L.plan ? 10 : 46, mat(0xffffff, tex(256, 256, c => { rect(c, '#8f8b7c', 0, 0, 256, 256); for (let k = 0; k < 3; k++) { const x = 60 + rnd(136), y = 60 + rnd(136), g = c.createRadialGradient(x, y, 10, x, y, 60 + rnd(60)); g.addColorStop(0, '#5a3f1a55'); g.addColorStop(.82, '#5a3f1a88'); g.addColorStop(.9, '#4a3212bb'); g.addColorStop(1, '#5a3f1a00'); c.fillStyle = g; c.fillRect(0, 0, 256, 256); } speck(c, 256, 256, 1400, .12); }), .95));
  tile(L.plan ? 4 : 16, mat(0x020202, null, 1), .005);
  const panel = (glow, tube) => tex(256, 128, (c, w, h) => { rect(c, glow, 0, 0, w, h); for (const y of [36, 92]) { const q = c.createLinearGradient(0, y - 24, 0, y + 24); q.addColorStop(0, tube + '00'); q.addColorStop(.5, tube); q.addColorStop(1, tube + '00'); c.fillStyle = q; c.fillRect(6, y - 24, w - 12, 48); } for (let x = 0; x < w; x += 8) rect(c, '#00000012', x, 0, 2, h); c.strokeStyle = '#77756c'; c.lineWidth = 7; c.strokeRect(0, 0, w, h); });
  const lampM = new THREE.MeshBasicMaterial({ map: panel('#b3b1a2', '#ffffff') }), tubes = [];
  map.forEach((v, i) => { const x = i % W, y = Math.floor(i / W); if (v !== WALL && v !== CORE && v !== TREE && v !== GLASS && v !== WINDOW && v !== FROST && x % 2 && y % 2 && Math.random() < .85) tubes.push([x * C, y * C]); });
  const glowM = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: .16, map: tex(64, 64, c => { const q = c.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, '#ffe9a8'); q.addColorStop(1, '#000'); c.fillStyle = q; c.fillRect(0, 0, 64, 64); }) });
  const on = i => !L.dark && (L.lit || i % 3 === 0), alive = tubes.filter((_, i) => on(i)), broken = tubes.filter((_, i) => !on(i)), M = new THREE.Matrix4();
  const spread = (geo, m, list, y) => { const im = new THREE.InstancedMesh(geo, m, list.length); list.forEach(([x, z], i) => im.setMatrixAt(i, M.makeTranslation(x, y, z))); im.frustumCulled = false; world.add(im); return im; };
  const tubeMesh = spread(new THREE.BoxGeometry(1.2, .02, .6).translate(.3, 0, 0), lampM, alive, TALL - .006), white = new THREE.Color(1, 1, 1); alive.forEach((_, i) => tubeMesh.setColorAt(i, white));
  spread(new THREE.BoxGeometry(1.2, .02, .6).translate(.3, 0, 0), mat(0xffffff, panel('#57564f', '#6b6a62'), .4), broken, TALL - .006);
  spread(new THREE.PlaneGeometry(7, 7).rotateX(-Math.PI / 2), glowM, alive, .035);
  world.userData.lamp = lampM; world.userData.glow = glowM; world.userData.tubes = tubeMesh; world.userData.alive = alive.map(([x, z], i) => ({ x, z, i, bad: i % 5 === 2 })); nearest = [];

  // 북관 코어 남쪽: 고장 난 승강기 / 남관 코어 북쪽: 비상계단
  const S = 7 * C + C / 2 + .02;   // 북관 코어 남쪽 벽
  const s1 = sign('점검 중', '#8f8b7c', '#7c2018', .42, .2); s1.position.set(14 * C, 1.55, S); s1.rotation.z = -.03; world.add(s1);
  const s2 = sign(L.plan ? L.name : '북관 ' + L.name, '#23282b', '#c9c6ba', 1.5, .36); s2.position.set(14 * C, 2.35, S); world.add(s2);
  exits = L.exits || EXITS;
  if (L.plan) {
    for (const [text, x, z, w] of SIGNS11) for (const f of [1, -1]) { const o = sign(text, '#23282b', '#c9c6ba', w * .72, .26); o.position.set(x * C, 2.8, z * C + f * .03); if (f < 0) o.rotation.y = Math.PI; world.add(o); }
  }

  for (const o of items) {
    o.mesh = new THREE.Group(); o.mesh.position.set(o.x * C, 0, o.y * C); o.mesh.rotation.y = o.r; world.add(o.mesh);
    for (const q of office[o.kind]) o.mesh.add(new THREE.Mesh(q.geometry, q.material));
    o.glint = new THREE.Sprite(new THREE.SpriteMaterial({ map: spark, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 })); o.glint.scale.setScalar(.34); o.glint.position.y = o.kind === 'card' || o.kind === 'memo' ? .57 : .3; o.mesh.add(o.glint);   // 비닐과 금속에 언뜻 비치는 반짝임
  }
  ghosts = (L.halls || HALLS).slice(1).slice(0, L.ghosts).map(([x, y], i) => {
    const m = makeGhost(); m.position.set(x * C, 0, y * C); world.add(m);
    return { m, cell: [x, y], next: [x, y], goal: null, last: null, flank: i % 2, seenAt: -Infinity, heardAt: -Infinity, tracedAt: -Infinity, notice: -Infinity, yell: -Infinity, stun: 0, gaze: [0, 0], mode: 'wander', phase: 0, rage: 0, tick: -9 };
  });
  Object.assign(P, { x: SPAWN[0] * C, z: SPAWN[1] * C, yaw: Math.PI, pitch: -.04, ty: Math.PI, tp: 0, vx: 0, vz: 0, spd: 0, eye: 1.85, camD: 0, stam: 1, rest: 0, buzz: 0, breath: 0, fear: 0, phase: 0, noise: 0,
    running: false, tired: false, duck: false, crouch: false, hidden: false, locker: null, inside: 0, sprint: false, light: true, batt: 1, glare: 1, cold: 0, squat: 0, burstAt: -9, out: 0, blackout: 45 + rnd(40), told: -9 });
  world.traverse(o => { if (o.isMesh) { o.receiveShadow = true; o.castShadow = !o.material.isMeshBasicMaterial && !o.material.transparent && !o.userData.flat; } });
  hero.rotation.y = Math.PI; now = 0; Object.assign(boss, { wake: 6, held: false, stage: 0, tilt: 0, stretch: 0, next: null, click: 0, wait: 0 }); boss.m.visible = false;
}

/* ───────── 소리 ───────── */
let ac, master, amb, mon, hush, drone, muted = false;
const volume = () => { if (!master) return; master.gain.value = muted ? 0 : .5 * opt.vol; amb.gain.value = opt.amb; mon.gain.value = opt.mon; };
function audio() {
  if (ac) return void ac.resume();
  try {
    ac = new (window.AudioContext || window.webkitAudioContext)(); [master, amb, mon] = [0, 0, 0].map(() => ac.createGain()); volume(); master.connect(ac.destination); amb.connect(master); mon.connect(master);
    hush = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const d = hush.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const hum = (f, v, out) => { const o = ac.createOscillator(), g = ac.createGain(); o.type = 'sawtooth'; o.frequency.value = f; g.gain.value = v; o.connect(g).connect(out); o.start(); };
    for (const [f, v] of [[120, .02], [241, .007], [43, .06], [45.5, .06]]) hum(f, v, amb);
    drone = ac.createGain(); drone.gain.value = 0; drone.connect(master); for (const f of [98, 104, 147]) hum(f, .09, drone);   // 쫓길 때만 커지는 불협화음
  } catch { ac = null; }
}
// 잡음을 걸러 발소리와 숨소리를 만든다
function puff(freq, dur, vol, out = master, type = 'lowpass') {
  if (!ac) return;
  const t = ac.currentTime, s = ac.createBufferSource(), q = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = hush;
  q.type = type; q.frequency.value = freq * (.88 + Math.random() * .24);
  g.gain.setValueAtTime(.001, t); g.gain.linearRampToValueAtTime(vol, t + dur * .12); g.gain.exponentialRampToValueAtTime(.001, t + dur);
  s.connect(q).connect(g).connect(out); s.start(t, Math.random() * 1.5, dur);
}
// 비명: 서로 어긋난 톱니파를 떨리게 하고 일그러뜨린 뒤 거친 숨을 섞는다
const crush = new Float32Array(257).map((_, i) => Math.tanh((i / 128 - 1) * 9));
function scream(dur, vol, out = mon) {
  if (!ac) return;
  const t = ac.currentTime, g = ac.createGain(), w = ac.createWaveShaper(), q = ac.createBiquadFilter(); w.curve = crush; q.type = 'bandpass'; q.frequency.value = 1500; q.Q.value = .8;
  g.gain.setValueAtTime(.001, t); g.gain.linearRampToValueAtTime(vol, t + .04); g.gain.setValueAtTime(vol, t + dur * .6); g.gain.exponentialRampToValueAtTime(.001, t + dur); w.connect(q).connect(g).connect(out);
  for (const f of [430, 611, 655, 1240]) {
    const o = ac.createOscillator(), v = ac.createGain(); o.type = 'sawtooth'; v.gain.value = .22; o.frequency.setValueAtTime(f * .55, t);
    for (let k = .05; k < dur; k += .035) o.frequency.linearRampToValueAtTime(f * (1.25 - .5 * k / dur) * (.86 + Math.random() * .28), t + k);
    o.connect(v).connect(w); o.start(t); o.stop(t + dur);
  }
  puff(2600, dur, vol * .8, out, 'bandpass');
}
// 야근령 소리는 있는 방향에서 들린다
function voice(g) {
  if (!ac) return;
  const p = g.m.position;
  if (!g.pan) {
    g.pan = ac.createPanner(); g.pan.panningModel = 'HRTF'; g.pan.refDistance = 2.5; g.pan.rolloffFactor = 1.5; g.pan.connect(mon);
    g.hiss = ac.createOscillator(); g.hiss.type = 'sawtooth'; g.croak = ac.createGain();   // 목을 긁는 '끄으으으' 소리
    const q = ac.createBiquadFilter(), hi = ac.createBiquadFilter(); q.type = 'bandpass'; q.frequency.value = 750; q.Q.value = 1.6; hi.type = 'highpass'; hi.frequency.value = 260; g.hiss.connect(q).connect(hi).connect(g.croak).connect(g.pan); g.hiss.start();
  }
  const calmNow = g.mode !== 'chase', on = Math.sin(now * .9 + g.m.id) > (calmNow ? .1 : -.6);
  g.hiss.frequency.setTargetAtTime((calmNow ? 19 : 34) + Math.sin(now * 3) * 5, ac.currentTime, .1); g.croak.gain.setTargetAtTime(on ? 3.2 : 0, ac.currentTime, .12);
  g.pan.setPosition(p.x, 2, p.z);
}
function beep(f0, f1, dur, vol, type = 'sine', wait = 0) {
  if (!ac) return;
  const t = ac.currentTime + wait, o = ac.createOscillator(), g = ac.createGain(); o.type = type;
  o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dur); o.connect(g).connect(master); o.start(t); o.stop(t + dur);
}

/* ───────── 진행 상태와 저장 ───────── */
const P = {}; let state = 'menu', now = 0, total = 0, heart = 0, caughtBy, deadT = 0, toastT;
const load = k => { try { return JSON.parse(localStorage.getItem('endless-office-' + k)); } catch { return null; } };
const save = (k, v) => { try { localStorage.setItem('endless-office-' + k, JSON.stringify(v)); } catch {} };
/* ───────── 설정 ───────── */
const BINDS = { forward: ['앞으로', 'KeyW'], back: ['뒤로', 'KeyS'], left: ['왼쪽', 'KeyA'], right: ['오른쪽', 'KeyD'], run: ['달리기', 'ShiftLeft'], duck: ['앉기', 'KeyC'], use: ['숨기', 'KeyE'], light: ['손전등', 'KeyF'], burst: ['섬광', 'KeyQ'], map: ['지도', 'KeyM'], view: ['시점 전환', 'KeyV'], mute: ['소리 끄기', 'KeyN'], pause: ['일시정지', 'KeyP'] };
const QUALITY = { low: { res: .6, shadow: 0, far: 18, lights: 2 }, mid: { res: .85, shadow: 512, far: 26, lights: 3 }, high: { res: 1, shadow: 1024, far: 34, lights: 5 } };
const defaults = () => ({ quality: matchMedia('(pointer:coarse)').matches ? 'low' : 'high', ...QUALITY[matchMedia('(pointer:coarse)').matches ? 'low' : 'high'], bright: 1, grain: true, fov: 72, bob: !calm, third: false, minimap: true, tips: true, fps: false,
  vol: 1, amb: 1, mon: 1, sens: 1, invert: false, runToggle: false, duckHold: false, keys: Object.fromEntries(Object.entries(BINDS).map(([k, v]) => [k, v[1]])) });
const opt = { ...defaults(), ...load('opt') }; opt.keys = { ...defaults().keys, ...opt.keys };
const pct = v => Math.round(v * 100) + '%';
// [값 이름, 표시 이름, 종류, 범위 또는 선택지, 표시 방법]
const ROWS = [['그래픽'],
  ['quality', '전체 품질', 'pick', { low: '낮음 (휴대폰, 내장 그래픽)', mid: '보통', high: '높음', custom: '직접 설정' }],
  ['res', '해상도', 'range', [.4, 1, .05], pct], ['shadow', '손전등 그림자', 'pick', { 0: '끔', 512: '보통', 1024: '높음' }], ['far', '가구가 보이는 거리', 'range', [12, 40, 1], v => v + 'm'], ['lights', '실시간 조명 수', 'range', [1, 5, 1], v => v + '개'],
  ['화면'], ['bright', '밝기', 'range', [.6, 1.8, .05], pct], ['fov', '시야각', 'range', [55, 95, 1], v => v + '°'], ['third', '3인칭 시점', 'check'], ['minimap', '미니맵 항상 표시', 'check'], ['tips', '단축키 안내', 'check'], ['bob', '걸을 때 흔들림', 'check'], ['grain', '화면 노이즈', 'check'], ['fps', 'FPS 표시', 'check'],
  ['소리'], ['vol', '전체 음량', 'range', [0, 1.6, .05], pct], ['amb', '배경음', 'range', [0, 1.5, .05], pct], ['mon', '야근령 소리', 'range', [0, 1.5, .05], pct],
  ['조작'], ['sens', '시점 감도', 'range', [.2, 3, .05], v => v.toFixed(2)], ['invert', '상하 반전', 'check'], ['runToggle', '달리기: 한 번 눌러 유지', 'check'], ['duckHold', '앉기: 누르는 동안만', 'check']];
const keyName = c => ({ ShiftLeft: 'Shift', ShiftRight: '오른쪽 Shift', ControlLeft: 'Ctrl', AltLeft: 'Alt', Space: 'Space', CapsLock: 'Caps' }[c] || c.replace(/^(Key|Digit)/, ''));
function applyOpts() {
  save('opt', opt); volume();
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75) * opt.res); renderer.toneMappingExposure = 1.7 * opt.bright;
  torch.castShadow = opt.shadow > 0;
  if (opt.shadow && torch.shadow.mapSize.x !== opt.shadow) { torch.shadow.mapSize.set(opt.shadow, opt.shadow); torch.shadow.map?.dispose(); torch.shadow.map = null; }
  pool.forEach((l, i) => l.visible = i < opt.lights);
  $('grain').hidden = !opt.grain; $('fps').hidden = !opt.fps; $('tips').hidden = !opt.tips; $('map').hidden = !opt.minimap && !$('map').classList.contains('big');
  for (const e of document.querySelectorAll('[data-k]')) e.textContent = keyName(opt.keys[e.dataset.k]);
}
let waiting;   // 새 키를 기다리는 동작 이름
function drawOpts() {
  const box = $('rows'), at = document.activeElement?.id; box.textContent = ''; let into = box;
  const el = (tag, props, parent) => parent.appendChild(Object.assign(document.createElement(tag), props));
  const row = (name, id) => { const r = el('div', { className: 'row' }, into); el('label', { textContent: name, htmlFor: id }, r); return r; };
  for (const [key, name, kind, range, fmt] of ROWS) {
    if (!name) { el('h3', { textContent: key }, box); continue; }
    const id = 'o-' + key, r = row(name, id), set = v => { opt[key] = v; if (key === 'quality') Object.assign(opt, QUALITY[v]); else if (key in QUALITY.low) opt.quality = 'custom'; applyOpts(); };
    if (kind === 'check') { const e = el('input', { id, type: 'checkbox', checked: opt[key] }, r); e.onchange = () => set(e.checked); }
    else if (kind === 'pick') { const e = el('select', { id }, r); for (const [v, t] of Object.entries(range)) el('option', { value: v, textContent: t }, e); e.value = opt[key]; e.onchange = () => { set(key === 'shadow' ? +e.value : e.value); drawOpts(); }; }
    else { const e = el('input', { id, type: 'range', min: range[0], max: range[1], step: range[2] }, r), o = el('output', { textContent: fmt(opt[key]) }, r); e.value = opt[key]; e.oninput = () => { set(+e.value); o.textContent = fmt(+e.value); $('o-quality').value = opt.quality; }; }
  }
  into = el('div', { className: 'keys' }, box); el('h3', { textContent: '키 변경 (누른 뒤 새 키 입력, Esc 취소)' }, into);
  for (const [k, [name]] of Object.entries(BINDS)) el('button', { id: 'k-' + k, textContent: waiting === k ? '키를 누르세요…' : keyName(opt.keys[k]), onclick: () => { waiting = k; drawOpts(); } }, row(name, 'k-' + k));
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
const clock = s => `${Math.floor(s / 60)}분 ${String(Math.floor(s % 60)).padStart(2, '0')}초`;
function toast(s, ms = 2600) { $('toast').textContent = s; $('toast').style.opacity = 1; clearTimeout(toastT); toastT = setTimeout(() => $('toast').style.opacity = 0, ms); }
function hud() { $('floor').textContent = L.name; $('cards').textContent = `키카드 ${got} / ${L.cards}`; }
function show(next, title, msg, btn, fresh) {
  state = next; $('panel').hidden = false; $('hud').hidden = true; $('ttl').textContent = title; $('msg').textContent = msg;
  $('go').textContent = btn; $('fresh').hidden = !fresh; $('help').hidden = next === 'won' || next === 'over';
  $('dread').style.opacity = 0; keys.clear(); stick = look = null; drawStick(); drone?.gain.setTargetAtTime(0, ac.currentTime, .1); if (next === 'paused') ac?.suspend(); document.exitPointerLock?.(); $('go').focus();
}
function play() { state = 'play'; $('panel').hidden = true; $('hud').hidden = false; document.activeElement?.blur(); hud(); audio(); lock(); }
async function lock() {
  if (matchMedia('(pointer:coarse)').matches || document.pointerLockElement) return;
  const v = $('view');
  try { await v.requestPointerLock({ unadjustedMovement: true }); }        // 운영체제 마우스 가속을 끈 입력
  catch { try { await v.requestPointerLock(); } catch { if (state === 'play') toast('화면을 클릭하면 시점이 고정됩니다'); } }
}
function pause() { if (state === 'play') show('paused', '잠시 멈춤', `${L.name}, 키카드 ${got} / ${L.cards}. 야근령도 같이 쉬고 있습니다.`, '계속하기', true); }
function begin(n, t) { total = t; build(n); play(); toast(`키카드 ${L.cards}장을 모아 비상계단으로 가세요`, 6000);
  title(L.name, L.say); }
function title(a, b) { const c = $('card'); c.firstChild.textContent = a; c.lastChild.textContent = b; c.animate([{ opacity: 1 }, { opacity: 1, offset: .65 }, { opacity: 0 }], 2600); }
function cleared() {
  beep(300, 900, .5, .3, 'triangle');
  if (lv < LEVELS.length - 1) { save('run', { lv: lv + 1, total }); begin(lv + 1, total); return; }
  const best = load('best5'), record = !best || total < best; if (record) save('best5', total); save('run', null);
  build(0); show('won', '퇴근 성공!', `${clock(total)} 만에 건물을 빠져나왔습니다. ${record ? '최고 기록입니다.' : '최고 기록은 ' + clock(best) + '입니다.'}`, '한 번 더');
}

/* ───────── 입력 ───────── */
const keys = new Set(); let stick, look;
const turn = (dx, dy, k) => { k *= opt.sens; P.yaw -= dx * k; P.pitch = Math.max(-1.35, Math.min(1.35, P.pitch - (opt.invert ? -dy : dy) * k)); };
const lockerNear = () => lockers.find(l => Math.hypot(l.px - P.x, l.pz - P.z) < 1.8);
function use() {   // 캐비닛에 들어가거나 나온다
  const l = P.locker || lockerNear(); if (!l) return;
  puff(1400, .22, .4); beep(180, 70, .16, .2, 'square');
  P.vx = P.vz = P.spd = P.inside = 0; P.duck = P.crouch = false;
  if (P.locker) { P.locker = null; P.hidden = false; P.x = l.x * C - l.dx * .2; P.z = l.y * C - l.dy * .2; return; }
  P.locker = l; P.x = l.px; P.z = l.pz; P.pitch = 0;
  const out = Math.atan2(l.dx, l.dy); P.yaw = P.ty = P.out0 = out + Math.PI * 2 * Math.round((P.yaw - out) / Math.PI / 2);
}
const duck = () => P.duck = !P.locker && !P.crouch, flash = () => { P.light = !P.light; beep(P.light ? 1500 : 900, 500, .03, .15, 'square'); };
const BURST = .3;   // 섬광 한 번에 쓰는 건전지
function burst() {   // 정면 11m 안에서 얼굴을 보고 있는 야근령의 눈을 멀게 한다
  if (P.locker || P.hidden || now - P.burstAt < 1.2) return;
  if (P.batt < BURST) { beep(300, 200, .08, .15, 'square'); return toast('건전지가 모자라 섬광을 쓸 수 없습니다'); }
  P.batt -= BURST; P.burstAt = now; puff(5200, .16, .9, master, 'highpass'); beep(2600, 700, .22, .22);
  const fx = -Math.sin(P.yaw), fz = -Math.cos(P.yaw); let hit = false;
  for (const g of ghosts) {
    const x = g.m.position.x - P.x, z = g.m.position.z - P.z, d = Math.hypot(x, z);
    if (d < 11 && x * fx + z * fz > d * .8 && sees(P.x, P.z, g.m.position.x, g.m.position.z)) { hit = true; g.stun = now + 4; g.seenAt = g.heardAt = g.notice = -Infinity; g.next = null; voice(g); scream(.9, 1.2, g.pan); }
  }
  { const x = boss.m.position.x - P.x, z = boss.m.position.z - P.z, d = Math.hypot(x, z); if (boss.m.visible && d < 11 && x * fx + z * fz > d * .8 && sees(P.x, P.z, P.x + x, P.z + z)) { boss.m.visible = false; boss.wake = now + 25 + rnd(15); if (!hit) return toast('섬광이 꺼지자 그 자리에는 아무도 없습니다'); } }
  if (hit) { P.cold = now + 8; toast('눈이 멀었습니다. 지금 달아나세요'); } else toast('빗나갔습니다');
}
function drawStick() { const e = $('stick'); e.hidden = !stick; if (!stick) return; const k = Math.min(1, 1.3 / (Math.hypot(stick.dx, stick.dy) || 1)); e.style.left = stick.x + 'px'; e.style.top = stick.y + 'px'; e.firstChild.style.transform = `translate(${stick.dx * k * 50}px,${stick.dy * k * 50}px)`; }
$('go').onclick = () => { if (state === 'paused') return play(); if (state === 'over') return begin(lv, total); const r = state === 'menu' && load('run'); r && LEVELS[r.lv] ? begin(r.lv, +r.total || 0) : begin(0, 0); };
$('fresh').onclick = () => { save('run', null); begin(0, 0); };
const bigMap = () => { $('map').classList.toggle('big'); applyOpts(); }, view = () => { opt.third = !opt.third; save('opt', opt); };
$('bMap').onclick = bigMap; $('bCam').onclick = view; $('bPause').onclick = pause; $('bDuck').onclick = duck; $('bUse').onclick = use; $('bLight').onclick = flash; $('bBurst').onclick = burst;
addEventListener('keydown', e => {
  if (state !== 'play') return;
  if (/^(Arrow|Space|Tab)/.test(e.code)) e.preventDefault();
  keys.add(e.code); if (e.repeat) return;
  const is = k => e.code === opt.keys[k];
  if (is('map')) bigMap(); if (is('view')) view(); if (is('duck')) opt.duckHold ? P.duck = !P.locker : duck(); if (is('use')) use(); if (is('light')) flash(); if (is('burst')) burst(); if (is('run')) P.sprint = !P.sprint; if (is('pause') || e.code === 'Escape') pause();
  if (is('mute')) { muted = !muted; volume(); toast(muted ? '소리 끔' : '소리 켬'); }
});
addEventListener('keyup', e => { keys.delete(e.code); if (opt.duckHold && e.code === opt.keys.duck) P.duck = false; });
addEventListener('blur', pause);
document.addEventListener('visibilitychange', () => document.hidden && pause());
document.addEventListener('pointerlockchange', () => { if (!document.pointerLockElement) pause(); });
document.addEventListener('mousemove', e => { if (document.pointerLockElement && state === 'play' && Math.abs(e.movementX) + Math.abs(e.movementY) < 500) turn(e.movementX, e.movementY, .0024); });
$('view').addEventListener('pointerdown', e => {
  if (state !== 'play') return;
  if (e.pointerType === 'mouse') lock();
  $('view').setPointerCapture?.(e.pointerId);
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
  [SINK]: [[-1.5, -1.5, 1.5, -.9]], [BOOTH]: NONE };
// 앉으면 책상 상판 밑으로 들어갈 수 있고 칸막이만 막는다
const UNDER = { [DESK]: [[-1, -.48, -.52, .48], [.52, -.48, 1, .48], [-1, -.48, 1, -.4]], [MEET]: [[-1.02, -.5, -.88, .5], [.88, -.5, 1.02, .5]], [CUBE]: [[-1.5, -.03, 1.5, .03], [-1.5, -.85, -1.44, .85], [-.03, -.85, .03, .85], [1.44, -.85, 1.5, .85]] };
const LOW = new Set([DESK, MEET, CUBE, BENCH, COPIER, SOFA, WATER, BOXES, SINK, PLANT, BOOTH]);
const standing = (v, i) => spun[i] || SOLID[v] || panes[i] || FULL, ducking = (v, i) => UNDER[v] || standing(v, i), tall = (v, i) => LOW.has(v) ? NONE : standing(v, i);
const opaque = (v, i) => v === GLASS || v === WINDOW ? NONE : !LOW.has(v) ? standing(v, i) : P.hidden ? ducking(v, i) : P.crouch ? standing(v, i) : NONE;
// 반지름 r인 원을 막힌 상자 밖으로 밀어낸다. 닿았으면 true
function push(p, r, shape) {
  let hit = false;
  for (let cy = cellOf(p.z - r); cy <= cellOf(p.z + r); cy++) for (let cx = cellOf(p.x - r); cx <= cellOf(p.x + r); cx++) {
    const i = idx(cx, cy), v = map[i]; if (!v) continue;
    for (const [a, b, c, d] of shape(v, i)) {
      const x0 = cx * C + a, z0 = cy * C + b, x1 = cx * C + c, z1 = cy * C + d;
      const dx = p.x - Math.max(x0, Math.min(x1, p.x)), dz = p.z - Math.max(z0, Math.min(z1, p.z)), q = Math.hypot(dx, dz);
      if (q >= r) continue;
      hit = true;
      if (q > 1e-6) { p.x += dx / q * (r - q); p.z += dz / q * (r - q); continue; }
      const out = [p.x - x0, x1 - p.x, p.z - z0, z1 - p.z], m = Math.min(...out), k = out.indexOf(m);   // 중심이 안에 있으면 가까운 면으로
      if (k < 2) p.x += (k ? 1 : -1) * (m + r); else p.z += (k > 2 ? 1 : -1) * (m + r);
    }
  }
  return hit;
}
const touches = (x, z, r, shape) => push({ x, z }, r, shape);
function sees(ax, az, bx, bz) {
  const n = Math.ceil(Math.hypot(bx - ax, bz - az) / .3);
  for (let i = 1; i < n; i++) if (touches(ax + (bx - ax) * i / n, az + (bz - az) * i / n, .1, opaque)) return false;
  return true;
}
const ease = (rate, dt) => 1 - Math.exp(-rate * dt);
function bars() { $('stam').style.opacity = P.stam > .98 && P.batt > .5 ? .35 : .9; $('bar').style.width = P.stam * 100 + '%'; $('batt').style.width = P.batt * 100 + '%'; $('batt').style.opacity = P.light && !P.locker ? 1 : .35; }
// 캐비닛 안: 문틈으로 내다보기만 한다. 20초가 넘으면 숨소리가 새어 나가 오래 버틸 수 없다
function hideInside(dt) {
  P.inside += dt; P.hidden = true; P.running = P.crouch = P.duck = false; P.spd = P.vx = P.vz = 0;
  P.yaw = Math.max(P.out0 - .8, Math.min(P.out0 + .8, P.yaw)); P.pitch = Math.max(-.5, Math.min(.5, P.pitch));
  P.stam = Math.min(1, P.stam + .2 * dt); P.noise = P.inside > 20 ? 15 : 0;
  if (P.inside > 13 && (P.breath -= dt) < 0) { P.breath = P.inside > 20 ? .7 : 1.4; puff(750, .45, P.inside > 20 ? .35 : .15, master, 'bandpass'); }
  const exit = keyName(opt.keys.use) + ' 나가기'; hero.position.set(P.x, 0, P.z); bars();
  $('pose').textContent = P.inside > 20 ? '숨소리가 새어 나갑니다! ' + exit : P.inside > 13 ? '숨이 찹니다. ' + exit : '캐비닛에 숨음. ' + exit;
}
function movePlayer(dt) {
  if (P.locker) return hideInside(dt);
  const k = (...a) => a.some(c => keys.has(c)) ? 1 : 0;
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
  P.stam = Math.max(0, Math.min(1, P.stam + (P.running ? (P.buzz ? 0 : -.19) : P.rest > 0 ? 0 : P.spd < 1 ? .2 : .13) * dt));
  const v = P.running ? 7.2 : P.crouch ? 2.2 : f < 0 ? 3.6 : 4.4, sn = Math.sin(P.yaw), cs = Math.cos(P.yaw), a = ease(go ? 12 : 16, dt);
  P.vx += ((-sn * f + cs * s) * v - P.vx) * a; P.vz += ((-cs * f - sn * s) * v - P.vz) * a;
  const ox = P.x, oz = P.z, shape = P.crouch ? ducking : standing;
  P.x += P.vx * dt; P.z += P.vz * dt; push(P, R, shape); push(P, R, shape);
  P.vx = (P.x - ox) / dt; P.vz = (P.z - oz) / dt; P.spd = Math.hypot(P.vx, P.vz);   // 벽에 막힌 만큼 속도도 줄어 미끄러지듯 움직인다
  P.noise = P.crouch || P.spd < 1 ? 0 : P.running ? 15 : 5;                  // 발소리가 들리는 거리(m)
  const was = Math.floor(P.phase / Math.PI); P.phase += P.spd * dt * 2.15;
  if (Math.floor(P.phase / Math.PI) !== was) {
    const hard = L.plan && floor11(cellOf(P.x), cellOf(P.z)), vol = P.running ? .8 : P.crouch ? .1 : .38;
    puff(hard ? 900 : 380, hard ? .09 : .13, vol); beep(hard ? 120 : 85, 45, .08, vol * .4, 'triangle');
  }
  if ((P.stam < .4 || P.fear > .75) && (P.breath -= dt) < 0) { P.breath = .55 + P.stam * .8; puff(750, .42, .16, master, 'bandpass'); }
  { const t = (P.spd > .5 ? Math.atan2(-P.vx, -P.vz) : P.yaw) - hero.rotation.y; hero.rotation.y += Math.atan2(Math.sin(t), Math.cos(t)) * ease(12, dt); }
  hero.position.set(P.x, 0, P.z); P.squat += ((P.crouch ? 1 : 0) - P.squat) * ease(12, dt); hero.userData.lens.color.setHex(P.light && P.batt > 0 ? 0xfff1cf : 0x22211f); pose(hero, { phase: P.phase, amp: Math.min(1, P.spd * .14), crouch: P.squat, pitch: P.pitch, breath: Math.sin(now * 1.6) });
  if (P.light) P.batt = Math.max(0, P.batt - dt / 200);
  bars();
  $('pose').textContent = P.hidden ? '책상 밑에 숨음' : lockerNear() ? keyName(opt.keys.use) + ' 캐비닛에 숨기' : touches(P.x, P.z, .75, v => UNDER[v] ? standing(v) : NONE) ? (P.crouch ? '책상 밑으로 들어가면 숨습니다' : keyName(opt.keys.duck) + ' 앉아서 책상 밑에 숨기') : P.crouch ? '웅크림' : '';
  const cx = cellOf(P.x), cy = cellOf(P.z);
  for (let y = Math.max(0, cy - 3); y <= Math.min(H - 1, cy + 3); y++) for (let x = Math.max(0, cx - 3); x <= Math.min(W - 1, cx + 3); x++) seen[idx(x, y)] = 1;
}
// 얼마나 멀리서 보이는가: 손전등을 끄거나 앉으면 짧아지고, 위치를 놓쳤을 때는 등 뒤를 바로 곁만 느낀다
function ghostSees(g, dist) {
  const p = g.m.position, a = g.m.rotation.y, front = (-Math.sin(a) * (P.x - p.x) - Math.cos(a) * (P.z - p.z)) / (dist || 1), chasing = g.mode === 'chase';
  if (P.hidden && !(chasing && dist < 6)) return false;
  const range = 18 * (P.light || L.lit ? 1 : .55) * (P.crouch ? .6 : 1);
  return dist < (chasing || now > P.cold || front > .1 ? range : 3) && sees(p.x, p.z, P.x, P.z);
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
// 두 번째 야근령은 뒤쫓는 대신 플레이어가 갈 만한 곳을 먼저 막는다
function ambush(here) {
  const to = got < L.cards ? items.filter(o => o.kind === 'card' && !o.taken).map(o => [o.x, o.y]) : exits;
  return to.reduce((a, b) => Math.hypot(b[0] - here[0], b[1] - here[1]) < Math.hypot(a[0] - here[0], a[1] - here[1]) ? b : a, to[0] || here);
}
function moveGhost(g, dt) {
  if (now < 8) return 99;   // 시작 직후 8초는 봐준다
  const p = g.m.position, dist = Math.hypot(P.x - p.x, P.z - p.z), here = side(P), was = g.mode;
  const stunned = now < g.stun, canSee = !stunned && ghostSees(g, dist), traced = !P.hidden && now > P.cold;
  if (canSee) {
    if (now - g.seenAt > 5) { g.notice = now; beep(1900, 1500, .7, .09, 'sine'); beep(52, 40, .9, .5); if (!P.taught) { P.taught = true; toast(`${keyName(opt.keys.burst)} 섬광을 얼굴에 비추면 잠시 눈이 멉니다`, 5000); } }
    g.seenAt = now;
  }
  if (dist < P.noise) g.heardAt = now;
  if (traced || canSee || g.heardAt === now) { g.last = here; g.tracedAt = now; }
  else if (P.hidden && g.tracedAt >= now - dt * 1.5) g.last = now - g.seenAt < .5 ? here : nearCell(...here, 4) || here;   // 들어가는 걸 봤으면 곧장 오고, 몰래 숨었으면 근처라는 것만 안다
  g.mode = decideGhost({ stunned, staring: now - g.notice < .9 && dist > 3, canSee, sinceSeen: now - g.seenAt, traced, sinceTrace: now - g.tracedAt });
  if (g.mode === 'search' && !g.last) g.mode = 'wander';
  if (g.mode === 'chase' && was !== 'chase' && now - g.yell > 6) { g.yell = now; voice(g); scream(1.3, 1.6, g.pan); if (now - g.notice > 5) toast('야근령이 쫓아옵니다'); }
  if (g.mode === 'search' && was !== 'search' && P.hidden) toast('야근령이 당신을 놓쳤습니다. 근처를 뒤집니다');
  // 뛰는 소리를 들었거나 멀리 떨어졌으면 걸음을 재촉한다
  const speed = { stun: 0, stare: 0, chase: L.speed, stalk: now - g.heardAt < 2 && P.running ? 4 : dist > 24 ? 4 : 3, search: 3.4, wander: 2.6 }[g.mode];
  const own = side(p), same = (a, b) => a[0] === b[0] && a[1] === b[1], direct = canSee && dist < 9 && clear(p, P, dist);
  let tx = P.x, tz = P.z;
  if (direct) g.next = null;
  else {
    if (!g.next || g.mode !== was || Math.hypot(g.next[0] * C - p.x, g.next[1] * C - p.z) < .12) {
      if (g.mode === 'wander') { if (!g.goal || same(g.goal, own)) g.goal = (L.halls || HALLS).map(h => [Math.hypot(h[0] - here[0], h[1] - here[1]) * (.5 + Math.random()), h]).sort((a, b) => b[0] - a[0])[0][1]; }   // 플레이어와 먼 쪽으로 떠난다
      else g.goal = null;
      if (g.mode === 'search' && same(g.last, own)) g.last = nearCell(...own, 4) || g.last;   // 흔적이 끊긴 곳 주변을 뒤진다
      g.next = panes[idx(cellOf(p.x), cellOf(p.z))] ? own : nextCell(own, g.mode === 'wander' ? g.goal : g.mode === 'stalk' && g.flank && dist > 10 ? ambush(here) : g.last || here);
    }
    tx = g.next[0] * C; tz = g.next[1] * C;
  }
  const d = Math.hypot(tx - p.x, tz - p.z), step = Math.min(d, speed * dt);
  if (d > .001) { p.x += (tx - p.x) / d * step; p.z += (tz - p.z) / d * step; }
  // 위치를 아는 동안은 벽 너머에서도 플레이어를 노려보고, 놓치면 두리번거린다
  const at = Math.atan2(p.x - P.x, p.z - P.z), knows = g.mode === 'stare' || g.mode === 'chase' || g.mode === 'stalk', head = d > .05 && speed ? Math.atan2(p.x - tx, p.z - tz) : knows ? at : g.m.rotation.y;
  const body = knows ? at + clamp(wrap(head - at), 1.3) : head;
  g.m.rotation.y += wrap(body - g.m.rotation.y) * ease(g.mode === 'chase' ? 10 : 5, dt);
  const yaw = knows ? at : g.m.rotation.y + Math.sin(now * 1.3 + g.m.id) * 1.1, pitch = knows ? Math.atan2(P.eye - (2.3 - g.rage * 1.2), Math.max(1, dist)) : -.15;
  g.gaze[0] += wrap(yaw - g.gaze[0]) * ease(knows ? 14 : 3, dt); g.gaze[1] += (pitch - g.gaze[1]) * ease(8, dt);
  const beat = Math.floor(g.phase / Math.PI); g.phase += dt * speed * 1.7; g.rage += ((g.mode === 'chase' ? 1 : 0) - g.rage) * ease(6, dt); stalk(g); voice(g);
  if (g.pan && Math.floor(g.phase / Math.PI) !== beat) puff(260, .2, g.mode === 'chase' ? 3 : 1.8, g.pan);
  if (dist < 1.15 && g.mode !== 'stun' && !(P.hidden && g.mode === 'wander') && clear(p, P, dist)) { state = 'dead'; $('toast').style.opacity = 0; caughtBy = g; deadT = 0; $('hud').hidden = true; scream(1.5, .75); beep(60, 28, 1.2, .8); }
  return dist;
}
function moveCamera(x, z, dt) {
  const cp = Math.cos(P.pitch), fx = -Math.sin(P.yaw) * cp, fy = Math.sin(P.pitch), fz = -Math.cos(P.yaw) * cp, third = opt.third && !P.hidden;
  const cs = Math.cos(P.yaw), sn = Math.sin(P.yaw), rx = cs * .22, rz = -sn * .22;   // 멀어질수록 오른쪽 어깨 너머로
  P.eye += ((P.crouch ? .6 : 1.85) - P.eye) * ease(11, dt);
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
  c.strokeStyle = '#ffffff08'; c.lineWidth = 1; c.beginPath(); for (let x = 0; x < 720; x += s) { c.moveTo(x + ox, 0); c.lineTo(x + ox, 740); } for (let y = 0; y < 740; y += s) { c.moveTo(0, y + oy); c.lineTo(720, y + oy); } c.stroke();
  map.forEach((v, i) => { if (!seen[i]) return; const x = ox + i % W * s, y = oy + Math.floor(i / W) * s; if (v === OPEN) rect(c, '#c9c2a01c', x, y, s, s); else if (v >= LOCKER && v < MEET) rect(c, '#c98a45', x + 3, y + 3, s - 6, s - 6); else if (panes[i]) { rect(c, '#c9c2a01c', x, y, s, s); for (const [a, b, e, f] of panes[i].filter(thin)) rect(c, v === FROST ? '#7f9a8c' : '#8b9a9e', x + (a / C + .5) * s - 1, y + (b / C + .5) * s - 1, (e - a) / C * s + 2, (f - b) / C * s + 2); } else if (v === WINDOW) rect(c, '#4d5a60', x, y, s, s); else if (v === DESK || v > TREE) { c.strokeStyle = '#7d7763'; c.strokeRect(x + 2, y + 5, s - 4, s - 10); } else rect(c, v === TREE ? '#5f7a4c' : v === CORE ? '#6d6a5c' : '#a29c84', x, y, s, s); });
  const dot = (gx, gy, col, r) => { c.fillStyle = col; c.beginPath(); c.arc(ox + (gx + .5) * s, oy + (gy + .5) * s, r, 0, 7); c.fill(); };
  for (const [ex, ey, side] of exits) rect(c, '#4fae7c', ox + ex * s, oy + (ey + side) * s, s, s);                      // 비상계단은 처음부터 표시
  for (const o of items) if (!o.taken && seen[idx(o.x, o.y)]) dot(o.x, o.y, { coffee: '#d39a6a', battery: '#9cc46f', memo: '#fff', card: '#7cc4d6' }[o.kind], 7);
  const px = P.x / C, py = P.z / C; dot(px, py, '#f0dc8a', 8);
  c.strokeStyle = '#f0dc8a'; c.lineWidth = 4; c.beginPath(); c.moveTo(ox + (px + .5) * s, oy + (py + .5) * s); c.lineTo(ox + (px + .5 - Math.sin(P.yaw) * 1.1) * s, oy + (py + .5 - Math.cos(P.yaw) * 1.1) * s); c.stroke();
  c.fillStyle = '#b8b296'; c.font = '700 22px "Gothic A1","Malgun Gothic",sans-serif'; c.fillText(`${L.name} 평면도 (가상)`, 20, 725); c.fillStyle = '#4fae7c'; c.fillText('■ 비상계단', 590, 725); c.fillStyle = '#c98a45'; c.fillText('■ 캐비닛', 480, 725);
}
/* ───────── 연구소장령 ─────────
   구석을 보고 등을 돌린 채 기다린다(lurk). 한 번 눈에 띄거나 바로 옆을 지나가면 따라붙는데, 시야 밖에 있을 때만 움직인다. 붙잡혀도 죽지 않지만 얼굴 속 복도로 끌려가 '회의'를 한다 */
function watched() {
  const p = boss.m.position, x = p.x - P.x, z = p.z - P.z, d = Math.hypot(x, z), half = Math.atan(Math.tan(cam.fov * Math.PI / 360) * cam.aspect) + .1 + Math.min(.7, .7 / d);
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
  const dist = Math.hypot(p.x - P.x, p.z - P.z), at = Math.atan2(p.x - P.x, p.z - P.z), hid = P.hidden || P.locker;
  if (watched()) {
    if (!b.held) {
      b.held = b.seen = true;
      if (!b.lurk) { b.stage = dist < 4.5 ? 2 : Math.random() < .35 ? 1 : 3; b.tilt = (Math.random() < .5 ? -1 : 1) * (.05 + Math.random() * (b.stage === 3 ? .2 : .5)); b.m.rotation.y = b.stage === 1 ? at + Math.PI : at; }
      if (dist < 9) { beep(58, 41, 1.4, .5); beep(1480, 1390, .9, .05); }
      if (!P.met && dist < 20) { P.met = true; toast('보고 있는 동안은 움직이지 않습니다. 눈을 떼면 뒤따라옵니다', 5000); }
    }
    b.stretch = Math.min(1, b.stretch + dt * (b.stage === 2 ? .12 : .06)); b.wait = .35;   // 보고 있어도 목만은 아주 천천히 늘어난다
  } else {
    b.held = false; b.wait -= dt; if (dist > 36) return void (b.m.visible = false);   // 너무 멀어지면 다른 구석에서 다시 기다린다
    if (b.lurk && (b.seen || !hid && dist < 6 && clear(p, P, dist))) { b.lurk = false; b.wait = .5; }
    if (!b.lurk && b.wait < 0 && !(hid && dist < 3.2)) {
      const own = side(p), here = side(P), near = dist < 4 && clear(p, P, dist); let tx = P.x, tz = P.z;
      if (!near) { if (!b.next || Math.hypot(b.next[0] * C - p.x, b.next[1] * C - p.z) < .12) b.next = panes[idx(cellOf(p.x), cellOf(p.z))] && Math.hypot(own[0] * C - p.x, own[1] * C - p.z) > .12 ? own : nextCell(own, here); tx = b.next[0] * C; tz = b.next[1] * C; } else b.next = null;
      const d = Math.hypot(tx - p.x, tz - p.z), go = Math.min(d, 3.7 * dt); if (d > .001) { p.x += (tx - p.x) / d * go; p.z += (tz - p.z) / d * go; b.m.rotation.y = Math.atan2(p.x - tx, p.z - tz); }
      if ((b.click -= dt) < 0) { b.click = Math.max(.16, dist / 14); click(p); }   // 가까울수록 빨라진다
    }
  }
  stand(b.m, { stage: b.stage, tilt: b.tilt, stretch: b.stretch * [0, .6, 1, .6][b.stage], sway: calm ? 0 : Math.sin(now * .7) }); b.m.userData.face.material.uniforms.t.value = calm ? 0 : now;
  if (dist < 1.2 && !hid && clear(p, P, dist)) { state = 'meet'; b.t = 0; $('toast').style.opacity = 0; $('hud').hidden = true; b.from = cam.position.clone(); b.look = cam.getWorldDirection(new THREE.Vector3()); puff(420, 1.5, 1.6, master, 'bandpass'); beep(48, 190, 1.4, .7); }
}
function click(p) {   // 볼펜 '딸깍'
  if (!ac) return; const o = ac.createPanner(); o.panningModel = 'HRTF'; o.refDistance = 3; o.setPosition(p.x, 1.2, p.z); o.connect(mon);
  puff(4200, .02, 3.2, o, 'highpass'); setTimeout(() => { puff(3300, .025, 2.4, o, 'highpass'); setTimeout(() => o.disconnect(), 200); }, 75);
}
// 얼굴 속으로 끌려 들어가는 1.3초. 끝나면 회의가 끝난 뒤의 낯선 자리에서 깨어난다
function meet(dt) {
  const b = boss, k = Math.min(1, (b.t += dt) / 1.3), e = k * k * (3 - 2 * k), at = Math.atan2(b.m.position.x - P.x, b.m.position.z - P.z); hero.visible = false; b.m.rotation.y = at;
  stand(b.m, { stage: 2, stretch: .5 * (1 - e), open: e }); b.m.updateMatrixWorld(true);
  const f = b.m.userData.face, to = f.getWorldPosition(new THREE.Vector3()), out = new THREE.Vector3(0, 0, -1).transformDirection(f.matrixWorld);
  cam.position.lerpVectors(b.from, to.clone().addScaledVector(out, .3 - .22 * e), Math.min(1, e * 1.6)); cam.lookAt(b.from.clone().addScaledVector(b.look, 2).lerp(to.addScaledVector(out, -1), Math.min(1, e * 2.2))); if (!calm) cam.rotateZ(e * e * .5);
  if (k < 1) return;
  const d = field(map, ...SPAWN), open = [...d.keys()].filter(i => map[i] === OPEN && d[i] >= 0).sort(() => Math.random() - .5), away = (i, o) => Math.hypot(i % W * C - o.x, Math.floor(i / W) * C - o.z);
  const i = open.find(i => ghosts.every(g => away(i, g.m.position) > 20) && away(i, P) > 15) ?? open[0];
  Object.assign(P, { x: i % W * C, z: Math.floor(i / W) * C, vx: 0, vz: 0, spd: 0, duck: false, crouch: false, yaw: rnd(4) * Math.PI / 2, pitch: 0, tp: 0, cold: now + 8, batt: Math.max(0, P.batt - .1) }); P.ty = P.yaw;
  for (const g of ghosts) { g.next = g.last = null; g.seenAt = g.heardAt = g.tracedAt = -Infinity; }
  total += 180; b.wake = now + 60 + rnd(30); b.m.visible = false; state = 'play'; $('hud').hidden = false; title('회의', '3분이 지났습니다. 무슨 이야기를 했는지 기억나지 않습니다.'); if (document.hidden) pause();
}
function step(dt) {
  now += dt; total += dt;
  movePlayer(dt); if (P.hidden) P.cold = now + 4;   // 숨은 곳에서 나와도 4초는 위치를 모른다
  for (const o of items) {
    if (o.taken) continue;
    o.glint.material.opacity = .12 + .5 * Math.max(0, Math.sin(now * 1.7 + o.r)) ** 6;
    if (Math.hypot(o.x * C - P.x, o.y * C - P.z) > 1.3) continue;
    o.taken = true; o.mesh.visible = false;
    if (o.kind === 'memo') { toast(`쪽지: ${L.memo}`, 9000); puff(3000, .25, .3, master, 'highpass'); continue; }
    if (o.kind === 'battery') { P.batt = Math.min(1, P.batt + .6); toast('건전지를 갈아 끼웠습니다'); }
    else if (o.kind === 'coffee') { P.stam = 1; P.buzz = 8; P.tired = false; toast('믹스커피! 8초 동안 지치지 않습니다'); }
    else { got++; hud(); toast(got === L.cards ? '비상계단이 열렸습니다' : `키카드 ${got} / ${L.cards}`); }
    [520, 660, 880].forEach((f, i) => beep(f, f, .16, .2, 'triangle', i * .08));
  }
  if ((P.knock = (P.knock ?? 9) - dt) < 0) { P.knock = 9 + Math.random() * 14; const f = 60 + rnd(90); for (let i = 0; i < 1 + rnd(3); i++) beep(f, f * .5, .5, .12, 'triangle', i * .42); }   // 멀리서 나는 쿵 소리
  P.out = Math.max(0, P.out - dt);
  if (!L.dark && (P.blackout -= dt) < 0) { P.blackout = 60 + rnd(50); P.out = 7; beep(240, 30, 1.2, .35, 'sawtooth'); }   // 이따금 층 전체가 정전된다
  let near = 99; for (const g of ghosts) if (state === 'play') near = Math.min(near, moveGhost(g, dt));
  if (state === 'play') moveBoss(dt);
  const fear = Math.max(0, 1 - near / 16); P.fear = fear; const hunted = ghosts.some(g => g.mode === 'chase'); $('dread').style.opacity = hunted ? Math.max(.5, fear) : fear; $('dread').classList.toggle('chase', hunted); $('grain').style.opacity = .05 + fear * .08;
  drone?.gain.setTargetAtTime(hunted ? 1 : 0, ac.currentTime, .4);
  heart -= dt; if (fear > .1 && heart < 0) { heart = 1.1 - fear * .7; beep(70, 38, .16, .2 + fear * .5); }
  if (state === 'play' && exits.some(([ex, ey, side]) => Math.hypot(ex * C - P.x, (ey + side * .2) * C - P.z) < 1.5)) {
    if (got >= L.cards) return cleared();
    if (now - (P.told || -9) > 3 || P.told > now) { P.told = now; toast(`잠겨 있습니다. 키카드 ${L.cards - got}장이 더 필요합니다`); }
  }
  $('time').textContent = clock(total);
}
function tubesNear(flick, t) {
  const { alive, tubes } = world.userData, d2 = o => Math.hypot(o.x - P.x, o.z - P.z);
  if (frame % 10 === 0 || !nearest.length) nearest = alive.map(o => [d2(o), o]).sort((a, b) => a[0] - b[0]).slice(0, 6).map(e => e[1]);
  const edge = nearest[5] ? d2(nearest[5]) : 99, col = new THREE.Color();
  pool.forEach((l, i) => {
    const o = nearest[i]; if (!o) return void (l.intensity = 0);
    const k = o.bad && !calm && Math.sin(t * 23 + o.x) + Math.sin(t * 7.3 + o.z) > .5 ? .15 : 1;   // 수명이 다 된 등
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
  $('slats').hidden = state !== 'play' || !P.locker;
  if (opt.fps && (shots++, ms - since > 500)) { $('fps').textContent = Math.round(shots * 1000 / (ms - since)) + ' FPS'; shots = 0; since = ms; }
  const fov = opt.fov + (state === 'play' && P.running && opt.bob ? 7 : 0);
  if (Math.abs(cam.fov - fov) > .05) { cam.fov += (fov - cam.fov) * ease(8, dt); cam.updateProjectionMatrix(); }
  const flick = P.out > 0 ? .06 : !calm && Math.sin(t * 1.7) + Math.sin(t * 4.3) + Math.sin(t * 31) * .3 > 1.6 ? .35 : 1;
  hemi.intensity = Math.max(.5, L.light * 1.15) * flick; scene.environmentIntensity = L.light * .2 * flick; world.userData.lamp.color.setScalar(flick); world.userData.glow.opacity = .16 * flick * flick; tubesNear(flick, t);
  if (state === 'play') { step(dt); if (state === 'play') moveCamera(P.x, P.z, dt); if (++frame % 6 === 0) drawMap(); }
  else if (state === 'dead') {
    deadT += dt; const g = caughtBy.m, p = g.position; hero.visible = false; g.rotation.y = Math.atan2(p.x - P.x, p.z - P.z);
    stalk(caughtBy, 1); const h = g.userData.bones.head.b.getWorldPosition(new THREE.Vector3()), away = new THREE.Vector3(P.x - p.x, 0, P.z - p.z).normalize();
    const near = .34 + .75 * Math.exp(-deadT * 5), k = calm ? 0 : .045;                   // 벌어진 입이 화면을 덮칠 때까지 파고든다
    cam.position.set(h.x + away.x * (near + .1), h.y - .06, h.z + away.z * (near + .1)); cam.lookAt(h.x + (Math.random() - .5) * k, h.y - .02 + (Math.random() - .5) * k, h.z + (Math.random() - .5) * k); if (!calm) cam.rotateZ(Math.sin(deadT * 31) * .05);
    if (deadT > 1.3) show('over', '야근 확정', `${P.locker ? '숨은 곳을 들켜 끌려 나왔습니다.' : L.name + '에서 야근령에게 붙잡혔습니다.'} 다시 하면 이 층부터 시작합니다.`, '이 층 다시', true);
  } else if (state === 'meet') { now += dt; meet(dt);
  } else if (state === 'menu' || state === 'won') {
    hero.visible = true; hero.position.set(P.x, 0, P.z); hero.rotation.y = Math.PI + Math.sin(t * .8) * (calm ? 0 : .35); (state === 'won' ? dance : idle)(t); hero.userData.lens.color.setHex(0xfff1cf);
    const wide = w > 700; cam.position.set(P.x + (wide ? .3 : 0), 1.88, P.z + (wide ? 2.05 : 3.1)); cam.lookAt(P.x - (wide ? .62 : 0), wide ? 1.3 : .55, P.z);
  }
  const front = state === 'menu' || state === 'won', fx = -Math.sin(P.yaw), fz = -Math.cos(P.yaw);
  // 메뉴에서는 얼굴을 아래에서 비추고, 플레이 중에는 손전등이 시선을 따라간다
  if (front) { lamp.position.set(P.x + .7, .7, P.z + 1.9); lamp.intensity = 7 * (flick < 1 ? .45 : 1); }
  else { lamp.position.set(P.x - fx * 1.2, 2.6, P.z - fz * 1.2); lamp.intensity = .5; }
  if (state === 'dead') { lamp.position.set(cam.position.x, cam.position.y - .28, cam.position.z); lamp.intensity = .5; }   // 턱 밑에서 비춘다
  // 손전등은 오른손에 들려 있어 시선을 조금 늦게 따라온다
  P.ty += (P.yaw - P.ty) * ease(16, dt); P.tp += (P.pitch - P.tp) * ease(16, dt);
  const tx = -Math.sin(P.ty), tz = -Math.cos(P.ty), cp = Math.cos(P.tp), low = P.eye - .2 + Math.sin(P.phase * 2) * .012;
  torch.position.set(P.x - tz * .2, low, P.z + tx * .2); torch.target.position.set(P.x + tx * cp * 8, low + Math.sin(P.tp) * 8, P.z + tz * cp * 8);
  const weak = !calm && ((P.fear > .35 && Math.random() < P.fear * .35) || (P.batt < .12 && Math.sin(t * 19) + Math.sin(t * 7) > .9));   // 야근령이 가깝거나 건전지가 닳으면 깜빡인다
  let reach = .4; while (reach < 6 && !touches(P.x + tx * reach, P.z + tz * reach, .05, opaque)) reach += .1;
  if (P.tp < -.1) reach = Math.min(reach, low * .7 / Math.sin(-P.tp));                // 바닥이나 책상을 내려다볼 때
  for (const g of boss.m.visible ? [...ghosts, boss] : ghosts) { const gx = g.m.position.x - P.x, gz = g.m.position.z - P.z, d = Math.hypot(gx, gz); if (gx * tx + gz * tz > d * .85) reach = Math.min(reach, Math.max(.4, d - .4)); }
  P.glare += (Math.min(1, (.25 + reach) ** 1.4 / 10) - P.glare) * ease(8, dt);   // 코앞의 벽이 하얗게 타지 않게 줄인다
  torch.intensity = front || !P.light || P.locker || state === 'dead' || state === 'meet' ? 0 : 105 * P.glare * (P.batt > 0 ? 1 : .22) * (weak ? .15 : 1);
  if (state === 'play') torch.intensity += (calm ? 90 : 420) * Math.exp(-(now - P.burstAt) * 7);
  renderer.render(scene, cam);
}

/* 주소 끝에 #selftest 를 붙이면 콘솔에서 평면 생성 규칙을 검사한다 */
if (location.hash === '#selftest') {
  let bad = 0; const wrong = {};   // 벽을 등지지 않았거나 앞이 막힌 가구
  for (const l of LEVELS) for (let i = 0; i < 300; i++) {
    const { g, turn, items, lockers } = generate(l), d = field(g, ...SPAWN);
    if (lockers.length < 5 || lockers.some(o => d[idx(o.x - o.dx, o.y - o.dy)] < 0)) bad++;
    if (items.filter(o => o.kind === 'card').length !== l.cards || items.some(o => d[idx(o.x, o.y)] < 0) || (l.exits || EXITS).some(([x, y]) => d[idx(x, y)] < 0) || (l.halls || HALLS).some(h => d[idx(...h)] < 0) || (!l.plan && d[idx(17, 15)] < 0) || (l.plan && g.some((v, i) => v === OPEN && d[i] < 0))) bad++;
    g.forEach((v, i) => { if (!HUG.has(v)) return; const [a, b] = SIDES[turn[i]], back = g[i + a + b * W], front = g[i - a - b * W]; if (!LINK.has(back) || LINK.has(front)) { bad++; wrong[v] = (wrong[v] || 0) + 1; } });
    for (let x = 0; x < W; x++) if (!g[idx(x, 0)] || !g[idx(x, H - 1)]) bad++;
    for (let y = 0; y < H; y++) if (!g[idx(0, y)] || !g[idx(W - 1, y)]) bad++;
  }
  const ok = (c, why) => { if (!c) { bad++; console.log('실패: ' + why); } }, ghost = o => decideGhost({ canSee: false, sinceSeen: Infinity, sinceTrace: Infinity, ...o });
  ok(ghost({ canSee: true }) === 'chase' && ghost({ canSee: true, stunned: true }) === 'stun' && ghost({ traced: true, sinceSeen: 9 }) === 'stalk' && ghost({ sinceTrace: 5 }) === 'search' && ghost({}) === 'wander', '야근령 판단');
  { const keep = map; map = new Uint8Array(W * H); map[idx(5, 5)] = DESK; const z = 5 * C + .4;
    ok(touches(5 * C, z, R, standing) && !touches(5 * C, z, R, ducking), '책상 밑은 앉아야 들어간다');
    const p = { x: 5 * C, z }; push(p, R, standing); ok(!touches(p.x, p.z, R - .01, standing), '밀어내면 겹치지 않는다');
    const old = panes; map.fill(0); map[idx(4, 5)] = map[idx(7, 5)] = WALL; map[idx(5, 5)] = map[idx(6, 5)] = GLASS; panes = glaze(map);
    ok(touches(16.5, 15, .1, standing) && !touches(16.5, 15.6, R, standing) && !clear({ x: 16.5, z: 14.5 }, { x: 16.5, z: 15.5 }, 1) && side({ x: 16, z: 14.5 })[1] === 4 && side({ x: 16, z: 15.5 })[1] === 6, '얇은 유리는 막되 바로 앞까지 갈 수 있다'); map = keep; panes = old; }
  { build(0); const p = boss.m.position; P.x = 48; P.z = 27; p.set(42, 0, 27); cam.aspect = 1.7; P.yaw = Math.PI / 2; const seen = watched(); P.yaw = -Math.PI / 2; ok(seen && !watched(), '연구소장령은 시야에 있을 때만 멈춘다'); }
  console.log(bad ? `selftest 실패 ${bad} ${JSON.stringify(wrong)}` : `selftest 통과: 평면 ${LEVELS.length * 300}개`);
  window.dev = { boss, stand, watched, hero, pose, cam, scene, P, burst, LEVELS, keys, opt, moveGhost, touches, standing, pause, use, stalk, begin, step, loop, renderer, get s() { return { state, lv, got, items, lockers, ghosts, now, map }; } };
}
applyOpts(); build(0); $('go').disabled = false; $('go').textContent = '탈출 시작';
{ const r = load('run'); if (r && LEVELS[r.lv]) { $('go').textContent = LEVELS[r.lv].name + '부터 이어하기'; $('fresh').hidden = false; } }
requestAnimationFrame(loop);
