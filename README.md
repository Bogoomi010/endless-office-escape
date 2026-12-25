# 무한야근 대탈출

```
yarn          # 처음 한 번
yarn dev      # 개발 서버
yarn build    # dist/ 에 배포용 파일 생성
```

`main`에 올리면 GitHub Pages가 저장소 파일을 빌드 없이 그대로 배포합니다. three 버전을 바꿀 때는 `package.json`과 `index.html`의 importmap을 함께 고치세요.

주소 끝에 `#selftest`를 붙이면 콘솔에서 평면 생성, 충돌, 야근령과 연구소장령의 판단을 검사합니다.

텍스처(`src/textures`): [Poly Haven](https://polyhaven.com), CC0. dirty_carpet, painted_plaster_wall, concrete_wall_006, laminate_floor_02, floor_tiles_02, leafy_grass, wood_table_001을 줄이고 일부는 무채색으로 바꿔 사용.

모델(`src/models`)
- `office.glb`: 철제 책상은 Poly Haven `metal_office_desk`(CC0), 나머지 가구는 `tools/office.py`로 제작
- `ghost.glb`: `tools/ghost_mesh.py`(조형)와 `tools/ghost_rig.py`(채색, 뼈대)로 제작. 다시 만들 때만 Blender와 uv가 필요하고, 명령은 각 파일 맨 위에 있습니다.

소리(`src/sounds`): [Freesound](https://freesound.org), CC0. 아래 녹음을 `tools/sounds.sh`로 가공. 주소는 `https://freesound.org/s/번호/`

670070 Kinoton, 269721 seth-m, 232446 mmaruska, 830016 Moss___6, 815133 AlixTwix6, 718592 JoMungus, 841252 222abc, 369871 SpliceSound, 805634 giddster, 378249 CawawaC, 432248 jodybruchon, 450792 kyles, 554906 Nox_Sound, 841263 tonijsstrods, 439435 maxmaxmaxmaxmaxmaxmax, 383879 deleted_user_7146007, 686444 dogwelder, 325459 insanity54, 456433 mycompasstv, 154906 unfa, 478760 f-r-a-g-i-l-e

대사(`src/voices`): [Qwen3-TTS](https://github.com/QwenLM/Qwen3-TTS)(Apache 2.0)로 새로 설계한 합성 음성. 실제 인물의 목소리가 아닙니다. `b_`는 연구소장령, `g_`는 야근령
