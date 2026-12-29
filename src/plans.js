/* 층마다 다른 평면. 36x36 칸 배열 g를 채운다. 승강기 코어(x 12~16, y 4~7)와 그 앞 복도(y 8~9)는 모든 층이 같다.
   돌려주는 값: booked 늘 예약된 회의실의 안쪽 칸과 문, cars 주차된 차 [x, y](y와 y+1 두 칸을 쓴다) */
export function lay(form, g, K) {
  const { W, H, OPEN, WALL, CORE, CUBE, MEET, FROST, GLASS, PLANT, BOXES, SHELF, CAR, PILLAR, rnd } = K, at = (x, y) => y * W + x, out = { cars: [] };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) g[at(x, y)] = x >= 12 && x <= 16 && y >= 4 && y <= 7 ? CORE : !x || !y || x === W - 1 || y === H - 1 || y < 8 ? WALL : OPEN;
  ({
    // 끝이 안 보이는 칸막이 책상. 통로는 x가 4칸마다, 반투명 칸막이가 구역을 나눈다
    cubes() {
      for (let y = 11; y < 34; y += 3) for (let x = 2; x < 34; x++) if (x % 4 !== 1 && Math.random() < .9) g[at(x, y)] = CUBE;
      for (const x of [9, 17, 25]) for (let y = 10; y < 34; y++) if (y % 6 > 1) g[at(x, y)] = FROST;
      for (const x of [5, 13, 21, 29]) for (const y of [15, 27]) g[at(x, y)] = WALL;
      for (const [a, b] of [[1, 9], [19, 26], [28, 34]]) { const door = a + 1 + rnd(b - a - 1); for (let y = 2; y < 7; y++) for (let x = a; x <= b; x++) g[at(x, y)] = OPEN; g[at(door, 7)] = g[at(door + 1, 7)] = OPEN; }   // 북쪽 방 셋
    },
    // 똑같은 회의실 열여섯 개. 그중 하나는 늘 예약돼 있다
    rooms() {
      const single = [];
      for (let ry = 0; ry < 4; ry++) for (let rx = 0; rx < 4; rx++) {
        const x0 = rx * 8 + 4, y0 = ry * 7 + 11, front = [WALL, FROST, FROST, GLASS][rnd(4)], doors = Math.random() < .45 ? [1] : [rnd(2)]; if (doors[0] === 1 && Math.random() < .45) doors.push(0);
        for (let y = y0 - 1; y <= y0 + 3; y++) for (let x = x0 - 1; x <= x0 + 4; x++) if (y < H - 1) g[at(x, y)] = x < x0 || x > x0 + 3 ? WALL : y < y0 || y > y0 + 2 ? front : OPEN;
        const cut = doors.map(d => ry > 2 ? 0 : d).filter((d, i, a) => a.indexOf(d) === i).map(d => { const x = x0 + rnd(2) * 3, y = d ? y0 + 3 : y0 - 1; g[at(x, y)] = OPEN; return [x, y, d ? 1 : -1]; });
        g[at(x0 + 1, y0 + 1)] = g[at(x0 + 2, y0 + 1)] = MEET;
        if (cut.length === 1 && rx + ry > 1) single.push({ x0, y0, x1: x0 + 3, y1: y0 + 2, door: cut[0] });
        else if (Math.random() < .6) g[at(cut[0][0] === x0 ? x0 + 3 : x0, y0 + (cut[0][2] > 0 ? 0 : 2))] = [PLANT, BOXES, SHELF][rnd(3)];
      }
      out.booked = single[rnd(single.length)];
    },
    // 주차장: 등을 맞댄 주차 칸 네 줄, 사이는 차가 도는 길
    park() {
      for (const y of [11, 18, 25]) for (let x = 3; x < 33; x++) {
        if (x === 17 || x === 18) continue;
        if (x % 5 === 0) { g[at(x, y + 1)] = PILLAR; continue; }
        if ((x === 9 || x === 26) && y !== 18) { for (let k = 0; k < 4; k++) g[at(x, y + k)] = WALL; continue; }
        for (const k of [0, 2]) if (Math.random() < .42) { g[at(x, y + k)] = CAR; g[at(x, y + k + 1)] = CAR + 1; out.cars.push([x, y + k]); }
      }
      for (const [a, b] of [[2, 9], [20, 30]]) { for (let y = 3; y < 7; y++) for (let x = a; x <= b; x++) g[at(x, y)] = OPEN; g[at(a + 3, 7)] = g[at(a + 4, 7)] = OPEN; }   // 기계실
    },
  })[form]();
  return out;
}
