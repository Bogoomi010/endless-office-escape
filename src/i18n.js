/* 다국어. 열쇠는 한국어 원문이고, 번역이 없으면 원문이 그대로 나온다. 줄마다 [한국어, 영어, 일본어].
   언어를 더할 때는 LANGS, WORDS의 열, MEMO에 하나씩 더한다. 벽에 그려지는 글자가 많아 언어를 바꾸면 새로 불러온다 */
import { ASKED } from './ask.js';
export const LANGS = { ko: '한국어', en: 'English', ja: '日本語' };
const saved = (() => { try { return JSON.parse(localStorage.getItem('endless-office-opt'))?.lang; } catch { return null; } })(), own = (navigator.language || 'ko').slice(0, 2);
export const lang = LANGS[saved] ? saved : LANGS[own] ? own : 'en';

export const WORDS = [
  // 층과 안내판
  ['11층', '11F', '11階'], ['10층', '10F', '10階'], ['7층', '7F', '7階'], ['4층?', '4F?', '4階?'], ['1층 로비', '1F Lobby', '1階 ロビー'], ['0층', 'Level 0', '0階'], ['9층', '9F', '9階'], ['5층', '5F', '5階'], ['지하 2층', 'B2', '地下2階'],
  ['북관 {n}', 'North Wing {n}', '北館 {n}'], ['{n} 아래 {n}', '{n} below {n}', '{n}の下の{n}'], ['점검 중', 'OUT OF ORDER', '点検中'],
  ['남자 화장실', "Men's Room", '男子トイレ'], ['여자 화장실', "Women's Room", '女子トイレ'], ['비상 엘리베이터', 'Service Elevator', '非常用エレベーター'], ['회의실 1', 'Meeting Room 1', '会議室 1'], ['회의실 2', 'Meeting Room 2', '会議室 2'], ['회의실 3', 'Meeting Room 3', '会議室 3'],
  ['연구실', 'Research Lab', '研究室'], ['비즈그룹', 'Business Group', 'ビズグループ'], ['전화부스 1', 'Phone Booth 1', '電話ブース 1'], ['전화부스 2', 'Phone Booth 2', '電話ブース 2'], ['간식 코너', 'Snack Corner', 'おやつコーナー'], ['CEO실', 'CEO Office', 'CEO室'], ['탕비실', 'Pantry', '給湯室'], ['남자 양치실', "Men's Washroom", '男子歯みがき室'], ['여자 양치실', "Women's Washroom", '女子歯みがき室'],
  ['남자 화장심', "Men's Roon", '男子トイし'], ['여자 화장싶', "Womem's Room", '女子トイしレ'], ['비상 엘리베이티', 'Service Elevatcr', '非常用エレベーダー'], ['회의싫 0', 'Meating Room 0', '会義室 0'], ['연구싫', 'Research Lad', '研空室'], ['비즈그릅', 'Buisness Croup', 'ビズグルーブ'], ['받지 마세요', 'DO NOT ANSWER', '出ないでください'], ['간식 없음', 'No Snacks', 'おやつなし'], ['CEO였던 것', 'Was the CEO', 'CEOだったもの'], ['탕비실이었음', 'Was a Pantry', '給湯室でした'], ['남자 양치싫', "Men's Wachroom", '男子歯みがぎ室'], ['여자 양치싫', "Womem's Washroom", '女子歯みがぎ室'],
  // 메뉴와 화면
  ['무한야근 대탈출', 'Endless Overtime', '無限残業 大脱出'], ['시작', 'Start', 'スタート'], ['이어하기', 'Continue', 'つづきから'], ['처음부터', 'Start Over', '最初から'], ['인수인계서', 'Handover Notes', '引き継ぎ書'], ['설정', 'Settings', '設定'], ['언어', 'Language', '言語'], ['사원증', 'STAFF ID', '社員証'], ['이름', 'Name', '名前'], ['사원', 'Staff', '社員'], ['성별', 'Gender', '性別'], ['남', 'M', '男'], ['여', 'F', '女'], ['모두 허구입니다.', 'All of this is fiction.', 'すべてフィクションです。'],
  ['멈춤', 'Paused', '一時停止'], ['계속', 'Resume', '再開'], ['다시', 'Again', 'もう一度'], ['퇴근', 'Clocked Out', '退勤'], ['야근 확정', 'Overtime Approved', '残業確定'], ['정답: ', 'Answer: ', '正解: '], [' 최고 기록', ' Best time', ' ベスト記録'], [' · 따돌린 횟수 {n}', ' · Shaken off {n}×', ' · まいた回数 {n}'],
  ['불러오지 못했습니다.', 'Could not load the game.', '読み込めませんでした。'], ['다시 불러오기', 'Reload', '再読み込み'], ['화면 끊김', 'Display Lost', '画面が切れました'], ['그래픽 연결이 끊겼습니다. 자주 끊기면 설정에서 품질을 낮춰 주세요.', 'The graphics connection was lost. If this keeps happening, lower the quality in Settings.', 'グラフィックの接続が切れました。よく切れるときは、設定で品質を下げてください。'],
  ['전체 화면', 'Full Screen', '全画面'], ['기본값', 'Defaults', '初期設定'], ['닫기', 'Close', '閉じる'], ['다음', 'Next', '次へ'], ['건너뛰기', 'Skip', 'スキップ'], ['출근', 'Clock In', '出勤'], ['업무 인수인계서', 'HANDOVER NOTES', '業務引き継ぎ書'], ['받는 사람: 후임', 'To: my replacement', '宛先: 後任'], ['받는 사람: {n}', 'To: {n}', '宛先: {n}'],
  ['3D 게임 화면', '3D game view', '3Dゲーム画面'], ['지나온 곳이 그려지는 평면도', 'Floor plan of where you have been', '通った場所が描かれる見取り図'], ['체력', 'Stamina', '体力'], ['불러오는 중', 'Loading', '読み込み中'], ['키카드 {a} / {b}', 'Keycards {a} / {b}', 'キーカード {a} / {b}'],
  ['복도에 떠 있는 파란 키카드', 'A blue keycard floating in a hallway', '廊下に浮かぶ青いキーカード'], ['머리를 꺾고 웃으며 걸어오는 야근령', 'The Overtimer walking closer, head bent, smiling', '首を曲げ、笑いながら歩いてくる残業霊'], ['뒷짐을 지고 서 있는 연구소장령', 'The Director standing with hands behind the back', '後ろ手に立つ研究所長霊'], ['누렇게 바랜 벽', 'A wall with a yellowed patch', '黄ばんだ壁'],
  // 조작
  ['이동', 'Move', '移動'], ['앞으로', 'Forward', '前へ'], ['뒤로', 'Back', '後ろへ'], ['왼쪽', 'Left', '左'], ['오른쪽', 'Right', '右'], ['달리기', 'Run', '走る'], ['앉기', 'Crouch', 'しゃがむ'], ['숨기', 'Hide', '隠れる'], ['손전등', 'Light', 'ライト'], ['섬광', 'Flash', '閃光'], ['지도', 'Map', '地図'], ['시점', 'View', '視点'], ['시점 전환', 'Switch View', '視点切替'], ['소리 끄기', 'Mute', '消音'], ['일시정지', 'Pause', '一時停止'],
  ['나가기', 'Get Out', '出る'], ['울리기', 'Ring', '鳴らす'], ['전화 울리기', 'Ring the Phone', '電話を鳴らす'], ['일어서기', 'Stand', '立つ'], ['오른쪽 Shift', 'Right Shift', '右Shift'],
  // 설정
  ['그래픽', 'Graphics', 'グラフィック'], ['품질', 'Quality', '品質'], ['낮음', 'Low', '低'], ['보통', 'Medium', '中'], ['높음', 'High', '高'], ['직접 설정', 'Custom', 'カスタム'], ['해상도', 'Resolution', '解像度'], ['그림자', 'Shadows', '影'], ['끔', 'Off', 'オフ'], ['가구 거리', 'Furniture Distance', '家具の描画距離'], ['조명 수', 'Lights', '照明の数'], ['{n}개', '{n}', '{n}個'],
  ['화면', 'Display', '画面'], ['밝기', 'Brightness', '明るさ'], ['시야각', 'Field of View', '視野角'], ['3인칭 시점', 'Third Person', '三人称視点'], ['미니맵', 'Minimap', 'ミニマップ'], ['단축키', 'Key Hints', 'キー表示'], ['흔들림', 'Head Bob', '画面の揺れ'], ['노이즈', 'Film Grain', 'ノイズ'],
  ['소리', 'Sound', 'サウンド'], ['전체 음량', 'Master Volume', '全体の音量'], ['배경음', 'Ambience', '環境音'], ['유령 소리', 'Ghosts', '幽霊の音'], ['조작', 'Controls', '操作'], ['시점 감도', 'Look Sensitivity', '視点感度'], ['상하 반전', 'Invert Y', '上下反転'], ['달리기 고정', 'Toggle Run', '走るを固定'], ['누를 때만 앉기', 'Hold to Crouch', '押す間だけしゃがむ'], ['키', 'Keys', 'キー'],
  // 짧은 말
  ['화면을 클릭하세요', 'Click the screen', '画面をクリックしてください'], ['스틱을 끝까지 밀면 달립니다', 'Push the stick all the way to run', 'スティックをいっぱいに倒すと走ります'], ['소리 끔', 'Sound off', '消音'], ['소리 켬', 'Sound on', '音あり'],
  ['곧 울린다. 튀자', "It's about to ring. Move.", 'もうすぐ鳴る。逃げよう'], ['눈 떼지 마', "Don't look away", '目を離すな'], ['갔네…', "It's gone…", '行ったか…'], ['태깅 안 먹네. {n}장 더', "Badge won't scan. {n} more", 'タッチが通らない。あと{n}枚'], ['비상계단 열림', 'Stairwell unlocked', '非常階段 解錠'],
  ['뒤쪽 맵 바뀌었네', 'The map behind me changed', '後ろのマップ、変わってる'], ['이 벽 콜리전 없네. 뛰면 뚫린다', 'No collision on this wall. Run through it', 'この壁、当たり判定がない。走れば抜ける'],
  ['센서등이네. 멈추면 꺼진다', 'Motion sensors. Stand still and they go off', 'センサーライトか。止まれば消える'], ['저쪽 불은 누가 켰지', 'Who set off that light', 'あっちの明かり、誰がつけた'], ['방금 누가 출근 찍었다. 숨자', 'Someone just clocked in. Hide', '今、誰か出勤を打刻した。隠れよう'], ['저 차, 운전석 비었는데', "Nobody's driving that car", 'あの車、運転席が空だ'],
  ['카드에 줄 달려 있었네', 'That card was on a string', 'あのカード、糸がついてた'], ['예약됐는데 아무도 없네', 'Booked, but nobody is here', '予約済みなのに誰もいない'], ['이것만 끝내고', 'Just this one thing', 'これだけ終わらせて'], ['일하기', 'Work', '働く'],
  // 회의
  ['딸깍', 'click', 'カチッ'], ['회의 끝', 'Meeting Over', '会議終了'], ['키카드 위치, 지도에 공유됨', 'Keycard location shared on the map', 'キーカードの位置を地図に共有'], ['건전지 충전', 'Battery charged', '電池を充電'],
  ['전원 야근', 'All work late', '全員残業'], ['주말 출근', 'Weekend shift', '週末出勤'], ['휴가 반납', 'Return leave', '休暇返上'], ['회식 참석', 'Team dinner', '飲み会参加'], ['퇴근 금지', 'No going home', '退勤禁止'], ['연차 소멸', 'Leave expired', '有休消滅'],
  ['빈자리는 몇 개인가?', 'How many seats are empty?', '空席はいくつだ?'], ['세 시간짜리 회의다. 몇 시에 끝나나?', 'This meeting takes three hours. When does it end?', '三時間の会議だ。何時に終わる?'], ['오늘 안건에 없는 것은?', "Which is not on today's agenda?", '今日の議題にないのは?'], ['내가 볼펜을 몇 번 눌렀나?', 'How many times did I click my pen?', '私はペンを何回鳴らした?'], ['퇴근하고 싶나?', 'Do you want to go home?', '帰りたいか?'], ['방금 뭐라고 대답했나?', 'What did you just answer?', '今、何と答えた?'],
  ['{n}시', "{n} o'clock", '{n}時'], ['{n}번', '{n} times', '{n}回'], ['아닙니다', 'No, sir', 'いいえ'], ['네', 'Yes', 'はい'], ['지금 당장요', 'Right now', '今すぐに'],
  ...ASKED,
];
// 인수인계서 본문. index.html의 #memo 안 h2, p, li 순서 그대로
export const MEMO = {
  en: ['How to clock out', "Badge won't scan. Filed a ticket with Facilities. Three weeks, still unassigned.",
    '<mark>Collect every blue keycard</mark> and the stairwell unlocks.', 'Stairwells are the green squares on the map.', 'Get down to B2 and you can go home. Late-night taxi claims close at month end.',
    'The Overtimer', 'Walks up smiling. Sent it to QA. Ticket closed: cannot reproduce.',
    'With your light on it sees you from far off. <mark>If spotted, turn a corner and hide.</mark> Locker, or under a desk.', 'Lockers are good for 20 seconds. After that it hears you breathe.', 'Right in your face? <mark>Flash<span class="keys"> (<b data-k="burst"></b>)</span></mark> it. Buys a few seconds.', 'Ring an office phone and it goes there instead.',
    'The Director', 'Stands in corners, facing the wall. Do not go asking for sign-off.',
    '<mark>Only moves when you are not looking.</mark> Keep your eyes on it and back away.', 'Flash it and it leaves for a while. Still shows as active on Slack.', 'Get caught, get a meeting. <mark>Three questions</mark>, all correct, or it never ends. Know the code of conduct. Answer as the Director would.', 'People who answer wrong have their Slack deactivated the next day.',
    'This building', 'Went to the pantry, came back, my desk was gone. Who rolled back the map.',
    '<mark>The halls change behind your back.</mark> Where the map is wiped, that is the spot.', 'Yellowed walls have no collision. <mark>Run at them and you pass through.</mark> Good when chased.', 'In there, if you hear one more set of footsteps, those are mine. <mark>Do not stop.</mark> The door is back the way you came.', 'If someone is sitting at the overtime desk, do not look at the face. I still have not badged out.'],
  ja: ['退勤のしかた', '社員証のタッチが通らない。総務にチケットを出した。3週間、担当者未定。',
    '<mark>青いキーカードを全部集めると</mark>非常階段が開く。', '非常階段は地図の緑のマス。', '地下2階まで下りれば退勤。深夜タクシー代の申請は月末締め。',
    '残業霊', '笑いながら歩いてくる。QAに回したら「再現せず」でチケットを閉じられた。',
    'ライトをつけると遠くからでも見つかる。<mark>見つかったら角を曲がって隠れること。</mark>ロッカーか机の下。', 'ロッカーは20秒まで。過ぎると息の音がもれる。', '目の前まで来たら顔に<mark>閃光<span class="keys">(<b data-k="burst"></b>)</span></mark>。数秒は稼げる。', '社内電話を鳴らしておくと、そっちへ行く。',
    '研究所長霊', '隅で背を向けて立っている。決裁をもらいに行かないこと。',
    '<mark>見ていないときだけ動く。</mark>目を離さず後ろへ下がること。', '閃光を当てるとしばらく離席する。Slackはずっと緑のまま。', '捕まると会議。<mark>質問三つ</mark>に全問正解で終わり。行動規範を覚え、所長の立場で答えること。', '間違えた人は翌日Slackのアカウントが無効になる。',
    'この建物', '給湯室から戻ったら自分の席がない。誰だ、マップをロールバックしたのは。',
    '<mark>背を向けた隙に道が変わる。</mark>地図が消えたところがその近く。', '黄ばんだ壁は当たり判定が抜けてる。<mark>走れば通れる。</mark>追われたときに使う。', 'その先で足音が一つ多かったら、それは自分のだ。<mark>止まらないこと。</mark>ドアは来た道にある。', '残業席に誰か座っていたら顔を見ないこと。自分の退勤タッチ、まだ記録されてない。'],
};

const at = Object.keys(LANGS).indexOf(lang), book = new Map(WORDS.map(w => [w[0], w[at]]));
export const T = (s, v) => (book.get(s) ?? s).replace(/\{(\w+)\}/g, (m, k) => v?.[k] ?? m);
const pick = k => { try { localStorage.setItem('endless-office-opt', JSON.stringify({ ...JSON.parse(localStorage.getItem('endless-office-opt')), lang: k })); } catch {} location.reload(); };
// 언어를 고르는 창을 만들고, 페이지에 적힌 글을 한 번 바꾼다
export function dress() {
  document.documentElement.lang = lang; const box = document.getElementById('langs'); document.getElementById('bLang').onclick = () => box.showModal(); box.onclick = e => { if (e.target === box) box.close(); };   // 창 바깥을 눌러도 닫힌다
  for (const [k, name] of Object.entries(LANGS)) { const b = document.createElement('button'); b.textContent = name; b.lang = k; b.setAttribute('aria-pressed', k === lang); b.onclick = () => k === lang ? box.close() : pick(k); box.append(b); }
  if (lang === 'ko') return;
  if (lang === 'ja') document.head.append(Object.assign(document.createElement('link'), { rel: 'stylesheet', href: 'https://fonts.googleapis.com/css2?family=Dela+Gothic+One&family=Yomogi&display=swap' }));
  document.title = T(document.title); document.querySelectorAll('#memo :is(h2,p,li)').forEach((e, i) => e.innerHTML = MEMO[lang][i]);
  for (const e of document.querySelectorAll('[aria-label],[alt],[placeholder]')) for (const k of ['aria-label', 'alt', 'placeholder']) if (e.hasAttribute(k)) e.setAttribute(k, T(e.getAttribute(k)));
  const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); for (let n; n = walk.nextNode();) { const s = n.data.trim(); if (book.has(s)) n.data = n.data.replace(s, T(s)); }
}
// 자체 검사: 빠진 칸이 없고, 끼워 넣는 자리와 인수인계서 줄 수가 언어마다 같은가
export const complete = () => { const slots = s => (s.match(/\{\w+\}/g) || []).sort().join(), n = document.querySelectorAll('#memo :is(h2,p,li)').length; return book.size === WORDS.length && WORDS.every(w => w.length === 3 && w.every(s => s && slots(s) === slots(w[0]))) && Object.values(MEMO).every(m => m.length === n); };
