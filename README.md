# 키우기 전에

AI가 “키우기 좋다”고 추천한 반려동물의 평균 수명을 **내 나이**로 바꿔 보여 주는 웹입니다. 데려오기 전에 “이 아이가 떠날 때 나는 몇 살일까”를 재 봅니다.

- 주소: https://kiugi.pages.dev · 시연 영상: https://youtube.com/shorts/ucHYfOabytQ
- 데이터 출처: [GenRank.com](https://www.genrank.com/ko-kr) · 만든 곳: 도담랩

![첫 화면(375px)](docs/폭별/첫화면_375.png)

## 누가, 언제 여나

아이가 “강아지 키우자”고 졸라서, 밤에 AI에게 **“아파트에서 키우기 좋은 강아지 추천해 줘”**라고 물어본 부모. AI가 시추를 권한 바로 그때, 주말에 데리러 가기 전에 엽니다. 태어난 해를 넣으면 그 자리에서 **“39세에 만나 49~57세에 헤어져요”**가 나옵니다.

## 쓰는 GenRank.com API

기본 주소 `https://www.genrank.com/api/v2`, 모두 GET, `language=ko`. 호출 코드는 [scripts/refresh.mjs](scripts/refresh.mjs).

- `/runs` — 최신 측정 주. 새 주가 나왔을 때만 새로 받습니다.
- `/categories/{key}/questions` — 반려동물 질문 목록 (`animals-dogs`, `animals-cats`, `animals-pets`)
- `/categories/{key}/rankings` — 측정 주의 동물 순위
- `/questions/{slug}/results?week=` — 주별 AI 답변 원문

## 실행

Node 20 이상, 설치할 패키지 없음.

```bash
echo "GENRANK_API_KEY=grk_..." > .env   # 키는 .env에만. 저장소와 브라우저에는 없음
node scripts/refresh.mjs   # 답변 받기 (이미 받은 주는 저장한 것을 씀)
node scripts/analyze.mjs   # 세기 → data/derived.json
node scripts/build.mjs     # dist/에 정적 HTML
```

요청마다 20초 제한을 둡니다. 느리거나 실패하면 지난 측정 자료를 안내 문구와 함께 보여 줍니다.

## 할 수 있는 일

1. **내 줄자**: 내 0~100세 줄자에서 고른 동물과 함께할 해만 노랗게 칠합니다. 아이를 더하면 아이의 줄자가 나란히 나옵니다. 아마존앵무는 노란 칸이 내 기대수명을 넘어갑니다.
2. **AI 답 고쳐 쓰기**: AI가 실제로 쓴 추천 문장 끝에, 빠진 한 줄(수명과 그때 내 나이)을 빨간 글씨로 덧붙여 보냅니다.
3. **후보 견주기 → 가족 약속 카드**: 내 나이에 맞는 후보 3종을 담아 견주고, 누가 언제까지 돌볼지 그림 한 장으로 가족에게 보냅니다.
4. **매주 다시 오기**: 일요일 새 측정 뒤에, 지난 방문 때와 견줘 AI가 새로 권하거나 뺀 동물을 보여 줍니다. 이미 키우는 사람은 [함께 재기](https://kiugi.pages.dev/together/)에서 남은 봄을 셉니다.

## 데이터에서 찾은 사실 (2026.10.25~12.27)

- 강아지·고양이를 추천한 AI 답 576개에서 털 이야기는 459개, **수명은 19개**. 털이 24배 많았습니다.
- 아파트·훈련 쉬운·털 안 빠지는·많이 키우는 강아지를 물은 답 288개 가운데 **수명을 말한 답은 0개**. 권한 품종은 평균 13.6년을 삽니다.
- 수명이 짧은 중대형견을 물을 때만 12개 답이 “대형견은 수명이 짧다”고 말했습니다. [세는 방법](https://kiugi.pages.dev/findings/)

## 화면과 디자인

주인공은 노란 줄자 하나입니다. 흰 종이, 먹색 글자, 줄자 노랑, 경고 빨강, 가족 일 초록만 씁니다. 본문 17px, 버튼과 입력 칸 높이 44px 이상, 320~1280px에서 가로 넘침 없음(실제로 잰 값과 화면 사진 20장: [폭별 확인](docs/폭별확인.md)).

- 색·글꼴·휴대폰 배치: [docs/디자인.md](docs/디자인.md) · 꾸밈 코드: [public/style.css](public/style.css)
- 기능과 쪽 주소를 하나씩 풀어 쓴 글: [docs/자세히.md](docs/자세히.md)

기획·코드·데이터 정리는 Claude(Anthropic)와 함께 했습니다. 평균 수명은 공식 자료(AKC, CFA, VCA 등, `data/lifespan.json`)이고 개체마다 다릅니다.
