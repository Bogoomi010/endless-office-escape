/* 보고서. 미리 알려 주지 않고, 마주친 것만 한 장씩 쌓인다.
   처음에는 마주친 층만 적히고 나머지는 가려져 있다. 겪고 나서(20초를 버티거나 붙잡히면) 사진, 이름, 본 것, 대처가 한꺼번에 드러난다.
   한 줄이 이름, 본 것, 대처이고 칸마다 [한국어, 영어, 일본어] */
export const CASES = {
  ghost: [['야근령', 'The Overtimer', '残業霊'],
    ['웃으면서 걸어옴. QA에 넘겼더니 재현 안 된다고 티켓 닫힘.', 'Walks up smiling. Sent it to QA. Ticket closed: cannot reproduce.', '笑いながら歩いてくる。QAに回したら「再現せず」でチケットを閉じられた。'],
    ['<mark>모퉁이 돌아서 숨기.</mark> 캐비닛은 20초, 넘기면 숨소리 샘. 코앞이면 얼굴에 섬광.', '<mark>Turn a corner and hide.</mark> Lockers are good for 20 seconds, then it hears you breathe. Right in your face? Flash it.', '<mark>角を曲がって隠れる。</mark>ロッカーは20秒まで、過ぎると息の音がもれる。目の前なら顔に閃光。']],
  boss: [['연구소장령', 'The Director', '研究所長霊'],
    ['구석에 등 돌리고 서 있음. 볼 때마다 자리가 앞으로 와 있음.', 'Stands in the corner, facing the wall. A little closer every time I check.', '隅で背を向けて立っている。見るたびに位置が近い。'],
    ['<mark>눈 떼지 말고 뒤로 빠지기.</mark> 잡히면 회의. 질문 셋 다 맞혀야 끝남.', '<mark>Keep your eyes on it and back away.</mark> Get caught, get a meeting. Three questions, all correct.', '<mark>目を離さず後ろへ下がる。</mark>捕まると会議。質問三つに全問正解で終わり。']],
  watch: [['당직', 'The Night Guard', '当直'],
    ['센서등만 켜지면서 이쪽으로 옴. 열쇠 소리 남. 사람은 없음.', 'Sensor lights coming on, one by one, toward me. Keys jingling. Nobody there.', 'センサーライトだけが点きながらこっちへ来る。鍵の音。人はいない。'],
    ['<mark>멈추면 지나감.</mark> 총무팀 말로는 당직 없앤 지 6년 됨.', '<mark>Stand still and it passes.</mark> Facilities says we have not had a guard in six years.', '<mark>止まれば通り過ぎる。</mark>総務いわく、当直は6年前に廃止。']],
  clock: [['출근조', 'The Early Shift', '早番'],
    ['찍 소리 나고 여섯 명이 줄지어 들어옴. 사원증 건 사람 없음.', 'A punch clock beeps and six of them file in. Not one is wearing a badge.', '打刻の音がして六人が列で入ってくる。社員証を下げた人はいない。'],
    ['<mark>다시 찍을 때까지 숨기.</mark> 15초쯤.', '<mark>Hide until it beeps again.</mark> About 15 seconds.', '<mark>もう一度鳴るまで隠れる。</mark>15秒くらい。']],
  car: [['막차', 'The Last Ride', '終電車'],
    ['시동 걸린 차가 주차장을 돎. 운전석 비어 있음. 미등록 차량.', 'A car circling the garage with the engine on. Driver seat empty. Not registered.', 'エンジンのかかった車が駐車場を回っている。運転席は空。未登録車両。'],
    ['<mark>경적 울리면 옆으로.</mark> 달리는 중에는 방향 못 틂.', '<mark>When it honks, step aside.</mark> It cannot steer once it goes.', '<mark>クラクションが鳴ったら横へ。</mark>走り出すと曲がれない。']],
  bait: [['낚시꾼', 'The Angler', '釣り人'],
    ['키카드에 머리카락이 묶여 있음. 천장으로 이어짐.', 'Keycard tied to a hair. The hair goes up into the ceiling.', 'キーカードに髪の毛が結んである。天井に続いている。'],
    ['<mark>거꾸로 도는 건 가짜.</mark> 지도에도 안 찍힘. 섬광 쏘면 끊어짐.', '<mark>If it spins backwards, it is fake.</mark> Not on the map either. A flash cuts it loose.', '<mark>逆に回るのは偽物。</mark>地図にも出ない。閃光で切れる。']],
  room: [['예약된 방', 'The Booked Room', '予約済みの部屋'],
    ['예약 중인 빈 회의실. 돌아볼 때마다 자리가 하나씩 차 있음.', 'Empty meeting room, booked. One more seat taken every time I turn around.', '予約済みの空き会議室。振り返るたびに席が一つ埋まっている。'],
    ['야근령은 못 들어옴. <mark>자리 다 차기 전에 나오기.</mark>', 'The Overtimer cannot come in. <mark>Leave before the seats fill up.</mark>', '残業霊は入れない。<mark>席が埋まる前に出る。</mark>']],
  echo: [['메아리', 'The Echo', 'こだま'],
    ['발소리가 하나 더 남. 뒤에 있는 사람이 내 사원증 걸고 있음.', 'One extra set of footsteps. The one behind me is wearing my badge.', '足音が一つ多い。後ろの人が自分の社員証を下げている。'],
    ['<mark>멈추지 않기.</mark> 문은 왔던 길에 있음.', '<mark>Do not stop.</mark> The door is back the way you came.', '<mark>止まらない。</mark>ドアは来た道にある。']],
};
export const FILED = Object.values(CASES).flat();   // i18n.js의 번역표에 넣는 줄

export const WAIT = 20;   // 마주치고 이만큼 버티면 대처를 적는다
// all: { ghost: { at: '11층', ok: 0|1, pic } }. 마주친 순서대로 쌓인다
export function makeFiles(all, keep, ding) {
  const due = {}, put = loud => { keep(all); if (loud) ding(); };
  return {
    all,
    done: id => !!all[id]?.pic && (!!all[id].ok || id in due),
    meet(id, at, now) { const first = !all[id]; if (first) all[id] = { at, ok: 0 }; if (!all[id].ok && !(id in due)) due[id] = now + WAIT; if (first) put(true); },
    photo(id, pic) { all[id].pic = pic; put(); },
    settle(now) { for (const id in due) if (now >= due[id]) { delete due[id]; all[id].ok = 1; put(true); } },
  };
}
// 자체 검사: 겪기 전에는 대처가 비어 있고, 버티면 한 번만 채워진다
export function filed() {
  let rung = 0; const f = makeFiles({}, () => {}, () => rung++); f.meet('car', '지하 2층', 5); f.meet('car', '지하 2층', 9); f.settle(5 + WAIT - 1); const before = f.all.car.ok; f.settle(5 + WAIT); f.meet('car', '지하 2층', 99); f.settle(Infinity);
  return !before && f.all.car.ok === 1 && rung === 2 && !f.done('car') && Object.values(CASES).every(c => c.length === 3 && c.every(s => s.length === 3));
}
