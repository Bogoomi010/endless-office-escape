# 무한야근 대탈출

```
yarn          # 처음 한 번
yarn dev      # 개발 서버
yarn build    # dist/ 에 배포용 파일 생성
```

`main`에 올리면 GitHub Pages가 저장소 파일을 빌드 없이 그대로 배포합니다. three 버전을 바꿀 때는 `package.json`과 `index.html`의 importmap을 함께 고치세요.

주소 끝에 `#selftest`를 붙이면 콘솔에서 평면 생성, 충돌, 야근령과 연구소장령의 판단을 검사합니다.

언어는 한국어, 영어, 일본어입니다. 처음에는 브라우저 언어를 따르고, 메인 메뉴의 언어 버튼으로 바꿉니다. 문구는 `src/i18n.js`에 있으며 목소리는 모든 언어에서 한국어입니다. 문구를 새로 넣거나 고치면 이 표도 함께 고치세요.

시작할 때 사원증에 적은 이름과 성별은 브라우저(`localStorage`)에만 저장됩니다. 이름은 주인공(`src/hero.js`)의 사원증과 인수인계서에 찍힙니다. 주인공은 남녀 두 명이며, 생김새를 고치면 사원증 사진(`src/memo/photo-m.webp`, `photo-f.webp`)도 다시 찍으세요.

0층(`src/zero.js`)은 끝없는 방을 좌표에서 계산해 냅니다. 뒤따라오는 메아리는 플레이어의 움직임을 몇 초 늦게 되풀이한 것입니다.

층은 `src/main.js`의 `LEVELS`에 한 줄씩 있습니다. 9층, 5층, 지하 2층의 구조는 `src/plans.js`, 야근령 말고 다른 것들(당직, 출근조, 막차, 가짜 출입증, 예약된 회의실)과 야근 단말, 내 책상은 `src/crew.js`에 있습니다.

연구소장령의 행동수칙·소장 입장 질문은 `src/ask.js`에 있습니다. 한 줄이 질문, 정답, 오답, 오답 순서이고 세 언어를 함께 적습니다. 이 질문에는 아직 목소리가 없어 펜 소리가 대신 납니다.

인수인계서에는 퇴근하는 법만 있습니다. 나머지는 마주칠 때마다 보고서(`src/file.js`)로 한 장씩 쌓입니다. 처음에는 마주친 층만 보이고, 20초를 버티거나 붙잡힌 뒤에 사진(마주친 순간의 게임 화면), 이름, 본 것, 대처가 드러납니다. 기록은 브라우저(`localStorage`)에만 저장됩니다. 새 몬스터를 넣으면 `CASES`에 한 줄 더하고 눈에 띄는 자리에서 `look`을 부르세요.

텍스처(`src/textures`): [Poly Haven](https://polyhaven.com), CC0. dirty_carpet, painted_plaster_wall, concrete_wall_006, laminate_floor_02, floor_tiles_02, leafy_grass, wood_table_001을 줄이고 일부는 무채색으로 바꿔 사용.

모델(`src/models`)
- `office.glb`: 철제 책상은 Poly Haven `metal_office_desk`(CC0), 나머지 가구는 `tools/office.py`로 제작
- `ghost.glb`: `tools/ghost_mesh.py`(조형)와 `tools/ghost_rig.py`(채색, 뼈대)로 제작. 다시 만들 때만 Blender와 uv가 필요하고, 명령은 각 파일 맨 위에 있습니다.

소리(`src/sounds`): [Freesound](https://freesound.org), CC0. 아래 녹음을 `tools/sounds.sh`로 가공. 주소는 `https://freesound.org/s/번호/`

670070 Kinoton, 269721 seth-m, 232446 mmaruska, 830016 Moss___6, 815133 AlixTwix6, 718592 JoMungus, 841252 222abc, 369871 SpliceSound, 805634 giddster, 378249 CawawaC, 432248 jodybruchon, 450792 kyles, 554906 Nox_Sound, 841263 tonijsstrods, 439435 maxmaxmaxmaxmaxmaxmax, 383879 deleted_user_7146007, 686444 dogwelder, 325459 insanity54, 456433 mycompasstv, 154906 unfa, 478760 f-r-a-g-i-l-e

대사(`src/voices`): [Qwen3-TTS](https://github.com/QwenLM/Qwen3-TTS)(Apache 2.0)로 새로 설계한 합성 음성. 실제 인물의 목소리가 아닙니다. `b_`는 연구소장령, `g_`는 야근령
