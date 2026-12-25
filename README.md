# 키우기 전에

AI가 “키우기 좋다”고 추천한 반려동물의 평균 수명을 **내 나이**로 바꿔 보여 주는 웹입니다.
“이 아이가 떠날 때 나는 몇 살일까”를 데려오기 전에 재 봅니다.

- 주소: https://kiugi.pages.dev
- 시연 영상: https://youtube.com/shorts/ucHYfOabytQ
- 폭별 확인(320~1280px): [docs/폭별확인.md](docs/폭별확인.md)
- 만든 곳: 도담랩
- 데이터 출처: [GenRank.com](https://www.genrank.com/ko-kr) (Source: GenRank.com)

## 무엇을 하나

1. GenRank.com이 AI 6곳(ChatGPT, Claude, Gemini, 구글 AI 개요, 네이버 AI 브리핑·AI탭 등)에 매주 묻는 반려동물 질문의 **답변 원문**을 받습니다.
2. 답에 나온 동물을 공식 평균 수명(AKC, VCA 동물병원, PDSA 등, `data/lifespan.json`에 출처 주소와 인용 포함)과 맞춥니다.
3. 사용자가 태어난 해와 데려올 해를 넣으면, 동물이 떠날 무렵 나와 가족이 몇 살인지 줄자 그림으로 보여 줍니다.
4. 답변 원문에서 AI가 **수명을 말했는지** 세어, 동물마다·질문마다 보여 줍니다.

데이터에서 찾은 사실(2026.10.25~12.20, 답 815개): 강아지 품종을 추천한 답 중 ‘수명’을 말한 답은 9%, 고양이는 2%, 앵무새는 76%.

## 쓰는 GenRank.com API (v2, 모두 GET, `language=ko`)

| 경로 | 쓰는 곳 |
|---|---|
| `/runs` | 최신 측정 주 확인 (새 측정이 끝났을 때만 새로 받음) |
| `/categories/{key}/questions` | 강아지·고양이·기타 반려동물 질문 목록 |
| `/categories/{key}/rankings` | 측정 주의 동물 순위 |
| `/questions/{slug}/results?week=` | 질문별·주별 AI 답변 원문과 언급 동물 |

카테고리: `animals-dogs`, `animals-cats`, `animals-pets`.

## 실행

Node 20 이상. 따로 설치할 패키지가 없습니다.

```bash
echo "GENRANK_API_KEY=grk_..." > .env   # 키는 .env에만. 저장소와 브라우저에는 넣지 않습니다.
node scripts/refresh.mjs   # API 답변을 data/raw에 저장 (이미 받은 주는 건너뜀 = 캐시)
node scripts/analyze.mjs   # data/raw + data/lifespan.json → data/derived.json
node scripts/build.mjs     # data/derived.json → dist/ (정적 HTML 112쪽)
```

- 모든 내용은 첫 HTML에 들어 있습니다(검색 노출). 페이지마다 제목·설명·og:image가 있고 동물·질문마다 주소가 따로 있습니다.
- 브라우저는 나이 계산만 합니다(`public/app.js`). 태어난 해는 그 기기의 localStorage에만 저장됩니다.
- API를 읽지 못하면 `data/status.json`에 오류를 적고, 마지막으로 받은 측정 주의 자료를 안내 문구와 함께 보여 줍니다.
- GenRank 답변 원문(`data/raw`)은 저장소에 올리지 않습니다. 화면에 쓰는 요약과 인용만 `data/derived.json`에 있습니다.

## 배포

Cloudflare Pages: `npx wrangler@4.20.0 pages deploy dist --project-name kiugi`

## 만든 방법

기획·코드·데이터 정리는 Claude(Anthropic)와 함께 했습니다. 평균 수명 표는 Claude가 공식 자료 페이지를 직접 읽고 출처 주소와 인용을 붙였고, 출처끼리 다른 숫자는 `note`에 적었습니다.

평균 수명은 개체마다 다르며 수의사 상담을 대신하지 않습니다.
