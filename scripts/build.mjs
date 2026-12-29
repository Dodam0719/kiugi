// data/derived.json → dist/ 정적 사이트. 화면 내용은 첫 HTML에 다 들어간다(검색 노출).
// 나이 계산만 브라우저(public/app.js)에서 한다. API 키는 여기서도 쓰지 않는다.
import { readFileSync, writeFileSync, mkdirSync, rmSync, cpSync, existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const D = JSON.parse(readFileSync(`${root}/data/derived.json`, "utf8"));
const status = existsSync(`${root}/data/status.json`) ? JSON.parse(readFileSync(`${root}/data/status.json`, "utf8")) : { ok: true };
const SITE = process.env.SITE_URL || "https://kiugi.pages.dev";
const GR = "https://www.genrank.com/ko-kr";
const ADOPT = 2027; // 기본 '데려올 해'. 사람마다 바꿀 수 있다.
const LIFE_KR = 83.5; // 통계청 2023년 생명표 기대수명
const out = `${root}/dist`;
rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
cpSync(`${root}/public`, out, { recursive: true });

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const slug = (s) => s.replace(/\s+/g, "-").replace(/[()·,/]/g, "");
const KIND = { dog: "강아지", cat: "고양이", bird: "앵무새", fish: "물고기", shrimp: "새우" };
const MODEL = (m) => ({ "anthropic/claude-haiku-5.5": "Claude", "openai/gpt-6-luna": "ChatGPT", "google/gemini-3.5-flash-lite": "Gemini", "google/gemini-3.6-flash": "Gemini", "serpapi/google-ai-overview": "구글 AI 개요", "serpapi/google-ai-mode": "구글 AI 모드", "serpapi/naver-ai-mode": "네이버 AI탭", "serpapi/naver-ai-overview": "네이버 AI 브리핑", "serpapi/bing-copilot": "Copilot" })[m] || m.split("/").pop();
const wk = (w) => w.replace(/^(\d+)-(\d+)-(\d+)$/, (_, y, m, d) => `${+y}.${+m}.${+d}`);
// 받침에 맞는 조사
const jo = (w, a, b) => { const c = w.charCodeAt(w.length - 1) - 0xac00; return w + (c >= 0 && c < 11172 && c % 28 ? a : b); };
const pct = (a, b) => (b ? Math.round((a / b) * 100) : 0);

const animals = D.animals.filter((a) => a.life.min && a.life.max); // 최소·최대가 다 있는 동물만
const byKo = new Map(animals.map((a) => [a.ko, a]));
const qs = D.questions.filter((q) => q.answers > 0);
const qShort = (t) => t.replace(/[?？]$/, "").replace(/ 추천해 줘| 뭐 있어| 뭐야| 알려줘/g, "");

function tape(a, scaleMax) {
  const yr = `calc(100% / ${scaleMax})`;
  const w = (y) => `${Math.min(100, (y / scaleMax) * 100)}%`;
  return `<div class="tape" style="--yr:${yr}" role="img" aria-label="${esc(a.ko)} 평균 수명 ${a.life.min}~${a.life.max}년">
<div class="life range" style="width:${w(a.life.max)}"></div><div class="life" style="width:${w(a.life.min)}"></div>
<div class="ticks"></div><div class="ticks5"></div>
<span class="lab" style="left:min(${w(a.life.max)}, calc(100% - 28px))" data-endyear="${a.life.max}">${ADOPT + a.life.max}</span>
</div>`;
}
const scaleOf = (list) => Math.max(20, Math.ceil(Math.max(...list.map((a) => a.life.max)) / 5) * 5);
const say = (a) => `<p class="say" data-min="${a.life.min}" data-max="${a.life.max}">${ADOPT}년에 데려오면 <b>${ADOPT + a.life.min}~${ADOPT + a.life.max}년</b>까지 함께해요. <span class="ages"></span></p>`;
const srcLine = (a) => `<p class="src">평균 수명 ${a.life.min}~${a.life.max}년 · <a href="${esc(a.life.url)}" rel="noopener">${esc(a.life.source)}</a></p>`;

function page({ file, title, desc, body, nav = "", og = "/og.png" }) {
  const url = `${SITE}${file.replace(/index\.html$/, "")}`;
  const html = `<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title><meta name="description" content="${esc(desc)}"><link rel="canonical" href="${esc(url)}">
<meta property="og:type" content="website"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:url" content="${esc(url)}"><meta property="og:image" content="${SITE}${og}"><meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="/favicon.svg"><link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css"><link rel="stylesheet" href="/style.css">
</head><body><header class="top"><div class="wrap"><a class="mark" href="/"><i aria-hidden="true"></i>키우기 전에</a><nav class="top"><a href="/"${nav === "home" ? ' aria-current="page"' : ""}>재 보기</a><a href="/findings/"${nav === "find" ? ' aria-current="page"' : ""}>빠뜨린 것</a><a href="/together/"${nav === "together" ? ' aria-current="page"' : ""}>함께 재기</a><a href="/saved/"${nav === "saved" ? ' aria-current="page"' : ""}>담은 동물</a></nav></div></header>
<main class="wrap">${status.ok ? (status.slow ? `<p class="notice">GenRank.com 응답이 느려 ${status.slow}번 다시 받았어요. 측정 주 ${wk(D.latest)} 자료예요.</p>` : "") : `<p class="notice">GenRank.com 새 측정을 읽지 못해 ${wk(D.latest)} 측정 자료를 보여 주고 있어요. (${esc(status.error || "")})</p>`}${body}</main>
<footer class="wrap"><p>데이터 출처: <a href="https://www.genrank.com/ko-kr">GenRank.com</a> · 측정 주 ${wk(D.latest)} (매주 일요일 새 측정) · 답변 원문 ${D.questions.reduce((s, q) => s + q.answers, 0).toLocaleString()}개, ${wk(D.questions[0].weeks[0])}~${wk(D.latest)}</p><p>평균 수명은 미국애견협회(AKC), 고양이애호가협회(CFA), VCA 동물병원 등 공식 자료입니다. 개체마다 다르며 수의사 상담을 대신하지 않습니다.</p><p>만든 곳: 도담랩 · <a href="https://github.com/Dodam0719/kiugi">소스 코드</a></p></footer>
<script src="/app.js" defer></script></body></html>`;
  mkdirSync(path.dirname(`${out}${file}`), { recursive: true });
  writeFileSync(`${out}${file}`, html);
  return url;
}

const urls = [];
const whoBox = `<section class="who" aria-label="나와 가족의 나이"><div id="people"><div class="row"><label>나는 <input inputmode="numeric" maxlength="4" placeholder="1990" data-person="0" aria-label="내가 태어난 해">년생</label></div></div>
<div class="row"><button type="button" id="addp">가족 더하기</button><label>데려올 해 <input id="adopt" inputmode="numeric" maxlength="4" value="${ADOPT}" aria-label="데려올 해"></label></div>
<p class="hint small">태어난 해는 이 기기에만 저장돼요. 아이가 있다면 아이도 더해 보세요.</p></section>`;

function listFor(q, limit = 30) {
  const items = Object.entries(q.counts).map(([ko, n]) => ({ a: byKo.get(ko), n })).filter((x) => x.a).sort((x, y) => y.n - x.n).slice(0, limit);
  if (!items.length) return `<p class="empty">이 질문에는 공식 수명 자료와 맞춘 동물이 아직 없어요.</p>`;
  const sm = scaleOf(items.map((x) => x.a));
  return `<ol class="list">${items.map(({ a, n }) => `<li><div class="head"><a href="/a/${slug(a.ko)}/">${esc(a.ko)}</a><span class="n"><a href="${GR}/e/${encodeURIComponent(a.genrank[0].slug)}" title="GenRank.com에서 ${esc(a.ko)} 보기">AI 답 ${n}개가 추천</a></span></div>${say(a)}${tape(a, sm)}<div class="scale"><span>데려온 해</span><span>${sm}년 뒤</span></div></li>`).join("")}</ol>`;
}

// 첫 화면: 가장 많이 물은 '아파트 강아지' 질문
const homeQ = qs.find((q) => q.slug === "dog-breeds-apartment-living-ko") || qs[0];
const chips = (cur) => `<nav class="qs" aria-label="AI에게 물은 질문">${qs.filter((q) => q.status === "active").map((q) => `<a href="/q/${q.slug}/"${q.slug === cur ? ' aria-current="page"' : ""}>${esc(qShort(q.text))}</a>`).join("")}</nav>`;
const qHead = (q) => `<p class="small">AI 6곳에 매주 묻는 질문 <a href="${GR}/q/${q.slug}">“${esc(q.text)}”</a> · ${q.weeks.length}주 동안 답 ${q.answers}개 · 수명을 말한 답 <b${q.withLife ? "" : ' class="over"'}>${q.withLife}개</b>${q.avgLife ? ` · 추천된 동물의 평균 수명 <b>${q.avgLife}년</b>` : ""}</p>`;
const aLink = (ko) => (byKo.has(ko) ? `<a href="/a/${slug(ko)}/">${esc(ko)}</a>` : esc(ko));
const weekly = (q) => (q.added?.length || q.dropped?.length) ? `<section class="week" aria-label="이번 주 달라진 것"><h2 class="h3">이번 주(${wk(q.weeks.at(-1))} 측정) 달라진 것</h2>
<p>${q.added?.length ? `새로 추천: ${q.added.map(aLink).join(", ")}` : "새로 추천된 동물 없음"}<br>${q.dropped?.length ? `지난주엔 있었는데 빠짐: ${q.dropped.map(aLink).join(", ")}` : "빠진 동물 없음"}</p>
<p class="small">GenRank.com은 매주 일요일 새로 측정해요. 다음 주에 다시 오면 AI의 추천이 어떻게 바뀌었는지 볼 수 있어요.</p></section>` : "";
// 첫 화면의 발견: 수명을 한 번도 말하지 않은 강아지 질문들 vs '대형견은 수명이 짧다'고 경고한 중대형견 질문
const SHORT = { "dog-breeds-apartment-living-ko": "아파트", "dog-breeds-easiest-train-ko": "훈련 쉬운", "dogs-best-general": "털 안 빠지는", "dogs-best-general-3": "많이 키우는", "dog-breeds-families-ko": "가족" };
const zeroDog = qs.filter((q) => q.kind === "dog" && q.status === "active" && q.withLife === 0);
const bigDog = qs.find((q) => q.slug === "dogs-best-general-2");
const zN = zeroDog.reduce((s, q) => s + q.answers, 0);
const zAvg = +(zeroDog.reduce((s, q) => s + q.avgLife * q.answers, 0) / zN).toFixed(1);
const bigQuote = bigDog?.quotes.filter((x) => /대형견.*수명이 짧/.test(x.text)).map((x) => ({ ...x, text: x.text.replace(/^[-•\s]*(주의점|수명)?\s*:?\s*/, "") })).sort((x, y) => x.text.length - y.text.length)[0];
// 첫 화면의 발견: AI가 강아지·고양이를 권하며 말한 것. 줄자 길이 = 그 이야기를 한 답의 비율
const TP = D.topics, tp = Object.entries(TP.counts).sort((x, y) => y[1] - x[1]);
const times = Math.round(TP.counts["털"] / TP.counts["수명"]);
const topicTape = `<dl class="topics">${tp.map(([k, n]) => `<div${k === "수명" ? ' class="low"' : ""}><dt>${k}</dt><dd><span class="t"><i style="width:${((n / TP.answers) * 100).toFixed(1)}%"></i></span><b>${n}</b></dd></div>`).join("")}</dl>`;
const finding = `<section class="found" aria-label="데이터에서 찾은 사실"><h2>AI는 털 이야기를<br>수명보다 ${times}배 많이 했어요</h2>
<p class="what">강아지·고양이를 추천한 AI 답 ${TP.answers}개에서, 그 이야기를 한 답을 세었어요. <b>몇 년을 사는지 말한 답은 ${TP.counts["수명"]}개뿐이에요.</b></p>${topicTape}
<p class="what small">아파트에서 키울 강아지처럼 많이 묻는 질문 ${zeroDog.length}개(${zeroDog.map((q) => `<a href="${GR}/q/${q.slug}" title="${esc(q.text)}">${esc(SHORT[q.slug] || qShort(q.text))}</a>`).join(", ")})에서는 답 ${zN}개 가운데 수명을 말한 답이 하나도 없었어요. 이 답들이 권한 품종은 평균 ${zAvg}년을 삽니다.</p>
<p class="small">${wk(qs[0].weeks[0])}~${wk(D.latest)} GenRank.com 측정. 털을 물은 질문은 빼고 세었어요. <a href="/findings/">어떻게 세었나</a></p></section>`;

// AI 답 고쳐 쓰기: AI가 실제로 쓴 추천 문장 끝에, 빠진 한 줄(수명·그때 내 나이)을 빨간 글씨로 덧붙인다
const fix = (a) => a.rec ? `<figure class="fix"><blockquote>${esc(a.rec.text)}<ins data-min="${a.life.min}" data-max="${a.life.max}" data-ko="${esc(a.ko)}">＋ 빠진 한 줄: ${esc(jo(a.ko, "은", "는"))} 평균 ${a.life.min}~${a.life.max}년을 살아요.</ins></blockquote>
<figcaption>${MODEL(a.rec.model)} 답 원문 · ${wk(a.rec.week)} 측정 · <a href="${GR}/q/${a.rec.q}">질문 원문</a> · <a href="${esc(a.life.url)}" rel="noopener">수명 출처 ${esc(a.life.source)}</a></figcaption>
<button class="btn" type="button" data-share data-fix="${esc(a.ko)}">고쳐 쓴 답 보내기</button></figure>` : "";
const fixKinds = ["dog", "cat", "bird"].map((k) => animals.filter((a) => a.kind === k && a.rec).sort((x, y) => y.recs - x.recs)[0]).filter(Boolean);
const fixBox = `<section class="fixes" aria-label="AI 답 고쳐 쓰기"><h2 class="h3">AI 답 고쳐 쓰기</h2><p class="small">AI가 실제로 한 추천에, 빠진 한 줄을 덧붙였어요. 태어난 해를 넣으면 그 줄이 내 나이로 바뀌어요.</p>${fixKinds.map(fix).join("")}</section>`;

// 다시 올 이유: 다음 측정일(매주 일요일)과, 지난 방문 뒤 달라진 추천(기기에 저장한 지난 목록과 견줌)
const nextSun = (() => { const d = new Date(`${D.latest}T00:00:00Z`); d.setUTCDate(d.getUTCDate() + 7); return d.toISOString().slice(0, 10); })();
const comeBack = (q) => `<section class="back" id="back" data-q="${q.slug}" data-week="${q.weeks.at(-1)}" data-list="${esc(JSON.stringify(Object.keys(q.series.at(-1)?.counts || {})))}"><h2 class="h3">다음 측정: ${wk(nextSun)}(일)</h2><p id="backtext">GenRank.com이 일요일마다 AI 6곳에 다시 물어요. 다음에 오면, 지난번 본 뒤로 AI가 새로 권하거나 빼 버린 동물을 여기에 보여 줘요.</p><div class="actions"><a class="btn" href="/kiugi-weekly.ics" download>매주 일요일 알림 캘린더에 넣기</a></div></section>`;

// 내 숫자: 태어난 해 하나로, AI가 권한 동물 전부를 내 나이로 바꿔 한 줄로 보여 준다(사람마다 결과가 다름)
const top = (k) => animals.filter((a) => a.kind === k).sort((x, y) => y.recs - x.recs)[0];
const mine = `<section class="mine" id="mine" aria-live="polite" data-life="${LIFE_KR}" data-top="${esc(JSON.stringify(["dog", "cat", "bird"].map(top).filter(Boolean).map((a) => [a.ko, slug(a.ko), a.life.min, a.life.max])))}" data-all="${esc(JSON.stringify(animals.map((a) => [a.ko, slug(a.ko), a.life.min, a.life.max, a.recs])))}">
<h2 class="h3">내 숫자</h2><p id="minetext">태어난 해를 넣으면, AI가 권한 동물 ${animals.length}종을 모두 내 나이로 바꿔 한 줄로 보여 줘요.</p>
<div class="actions"><button class="btn main" type="button" id="pick3">내 나이에 맞는 후보 3종 담고 견주기</button><a class="btn" id="minecard" href="/a/${slug(top("dog").ko)}/#next">가족 약속 카드 만들기</a><button class="btn" type="button" data-share id="mineshare">내 결과 보내기</button></div></section>
`;
// 첫 화면의 주인공: 내 0~100세 줄자에서 이 동물과 함께할 해만 노랗게. 넣기 전에는 1990년생 예시(app.js renderHero와 같은 모양)
const first = Object.entries(homeQ.counts).map(([ko, n]) => ({ a: byKo.get(ko), n })).filter((x) => x.a).sort((x, y) => y.n - x.n)[0].a;
const pickOpts = Object.entries(KIND).map(([k, name]) => { const l = animals.filter((a) => a.kind === k).sort((x, y) => y.recs - x.recs); return l.length ? `<optgroup label="${name}">${l.map((a) => `<option value="${esc(a.ko)}" data-min="${a.life.min}" data-max="${a.life.max}" data-recs="${a.recs}" data-slug="${esc(slug(a.ko))}" data-gr="${GR}/e/${encodeURIComponent(a.genrank[0].slug)}"${a === first ? " selected" : ""}>${esc(a.ko)}</option>`).join("")}</optgroup>` : ""; }).join("");
const exAge = ADOPT - 1990;
const hero = `<section class="who hero" aria-label="내 나이로 재 보기"><div id="people"><div class="row"><label>나는 <input inputmode="numeric" maxlength="4" placeholder="1990" data-person="0" aria-label="내가 태어난 해">년생</label></div></div>
<div class="row"><label>AI가 권한 동물 <select id="pickone">${pickOpts}</select></label></div>
<div id="heroout" aria-live="polite" data-life="${LIFE_KR}" data-wk="${wk(D.latest)}"><p class="ex">예시: 1990년생이라면</p><p class="meet"><b>${exAge}세</b>에 만나<br><b>${exAge + first.life.min}~${exAge + first.life.max}세</b>에 헤어져요</p>
<div class="tape mylife" style="--yr:2%"><div class="lived" style="width:${exAge}%"></div><div class="life range" style="left:${exAge}%;width:${first.life.max}%"></div><div class="life" style="left:${exAge}%;width:${first.life.min}%"></div><div class="ticks"></div><div class="ticks5"></div><i class="me" style="left:${LIFE_KR}%"></i></div><div class="scale"><span>태어난 날</span><span>빨간 선: 기대수명 ${LIFE_KR}세</span><span>100세</span></div>
<p class="small">노란 칸이 ${esc(jo(first.ko, "과", "와"))} 함께할 ${first.life.min}~${first.life.max}년이에요. <a href="${GR}/e/${encodeURIComponent(first.genrank[0].slug)}">AI 답 ${first.recs}개가 추천</a> · <a href="/a/${slug(first.ko)}/">수명 근거와 할 일</a> · ${wk(D.latest)} GenRank.com 측정</p></div>
<div class="row more"><button type="button" id="addp">가족 더하기</button><label>데려올 해 <input id="adopt" inputmode="numeric" maxlength="4" value="${ADOPT}" aria-label="데려올 해"></label></div>
<p class="hint small">태어난 해는 이 기기에만 저장돼요. 아이를 더하면 아이의 줄자도 나와요.</p></section>`;
urls.push(page({ file: "/index.html", nav: "home", title: "키우기 전에 — AI가 추천한 반려동물, 함께할 시간을 재 보세요", desc: "AI가 “키우기 좋다”고 한 강아지·고양이·앵무새의 평균 수명을 내 나이로 바꿔 봅니다. 이 아이가 떠날 때 나는 몇 살일까요.",
  body: `<h1>데려오기 전에,<br>함께할 시간을 재 보세요</h1><p class="petline" id="petline" hidden></p>${hero}${mine}${finding}${fixBox}${comeBack(homeQ)}${weekly(homeQ)}${chips(homeQ.slug)}${qHead(homeQ)}${listFor(homeQ)}` }));

for (const q of qs) urls.push(page({ file: `/q/${q.slug}/index.html`, nav: "home", title: `${qShort(q.text)} — 함께할 시간 재 보기 | 키우기 전에`, desc: `“${q.text}” AI 답에 나온 동물의 평균 수명과, 그때 나의 나이.`,
  body: `<h1>${esc(q.text)}</h1><p class="lede">AI가 꼽은 동물을 데려오면 몇 년을 함께하는지 재 봅니다.</p>${whoBox}${chips(q.slug)}${qHead(q)}${q.status !== "active" ? `<p class="notice">GenRank.com이 이 질문을 더 묻지 않아요. ${wk(q.weeks.at(-1))} 측정까지의 답입니다.</p>` : ""}${listFor(q)}${weekly(q)}` }));

for (const a of animals) {
  const qList = Object.entries(a.questions).sort((x, y) => y[1] - x[1]).map(([s, n]) => { const q = qs.find((x) => x.slug === s); return q ? `<li><a href="/q/${s}/">${esc(q.text)}</a> — AI 답 ${n}개 (<a href="${GR}/q/${s}">GenRank.com</a>)</li>` : ""; }).join("");
  const quotes = a.quotes.slice(-5).reverse();
  const sm = scaleOf([a]);
  // 견줘 볼 후보: 같은 종류에서 많이 추천된 동물 중 더 짧게·더 길게 사는 하나씩
  const same = animals.filter((b) => b.kind === a.kind && b.ko !== a.ko).sort((x, y) => y.recs - x.recs);
  const alts = [same.find((b) => b.life.max <= a.life.max - 3), same.find((b) => b.life.max >= a.life.max + 3)].filter(Boolean);
  urls.push(page({ file: `/a/${slug(a.ko)}/index.html`, nav: "home", title: `${a.ko}, 데려오면 몇 년 함께할까 — 평균 수명 ${a.life.min}~${a.life.max}년 | 키우기 전에`, desc: `${a.ko} 평균 수명 ${a.life.min}~${a.life.max}년. 데려오면 몇 살까지 함께하는지 내 나이로 재 봅니다. AI 답 ${a.recs}개가 ${jo(a.ko, "을", "를")} 추천했고, 그중 수명을 말한 답은 ${a.recsWithLife}개였어요. `,
    body: `<p class="small">${KIND[a.kind] || ""} · <a href="${GR}/e/${encodeURIComponent(a.genrank[0].slug)}">GenRank.com에서 보기</a></p><h1>${esc(a.ko)}</h1>
<p class="big" data-min="${a.life.min}" data-max="${a.life.max}">${a.life.min}~${a.life.max}<span class="u">년</span></p>${srcLine(a)}
<blockquote>“${esc(a.life.quote)}” — ${esc(a.life.source)}</blockquote>
${a.rec ? `<h2>AI 답 고쳐 쓰기</h2>${fix(a)}` : ""}
<h2>그때 우리 가족은</h2>${whoBox}<div data-min="${a.life.min}" data-max="${a.life.max}"><p class="say">${ADOPT}년에 데려오면 ${ADOPT + a.life.max}년까지 함께할 수 있어요.</p><ul class="fam" id="fam"></ul></div><div id="evtape" data-scale="${sm}">${tape(a, sm)}</div><div class="scale"><span>데려온 해</span><span>${sm}년 뒤</span></div>
<h2>함께하는 동안 우리 집에 일어날 일</h2><ol class="events" id="events" data-ko="${esc(a.ko)}" data-min="${a.life.min}" data-max="${a.life.max}"><li class="small">위에 태어난 해를 넣으면, ${esc(jo(a.ko, "과", "와"))} 함께하는 동안 가족에게 일어날 일(아이 입학·수능, 내 환갑 등)이 해마다 나와요.</li></ol>
<h2 id="next">다음에 할 일</h2><ol class="next">
<li><b>가족과 약속하기</b> — 누가 언제까지 돌볼지 한 장으로 정리해 가족에게 보내요.<div class="actions"><button class="btn main" type="button" data-card>가족 약속 카드 만들기</button><button class="btn" type="button" data-share>링크 보내기</button></div><canvas id="card" width="1080" height="1350" hidden></canvas><p class="small" id="cardmsg" role="status"></p></li>
<li><b>다른 후보와 견주기</b> — ${alts.length ? alts.map((b) => `<a href="/a/${slug(b.ko)}/">${esc(b.ko)}</a>(${b.life.min}~${b.life.max}년)`).join(", ") + "와 함께할 시간을 견줘 봐요." : "같은 종류의 다른 동물과 견줘 봐요."}<div class="actions"><button class="btn" type="button" data-save="${esc(a.ko)}" data-min="${a.life.min}" data-max="${a.life.max}" data-href="/a/${slug(a.ko)}/">후보에 담기</button></div></li>
<li><b>AI 답 원문 보기</b> — <a href="${GR}/e/${encodeURIComponent(a.genrank[0].slug)}">GenRank.com에서 ${esc(a.ko)}</a>를 추천한 AI 답을 직접 읽어 봐요.</li></ol>
<h2>AI는 수명을 말했을까</h2><p>${D.questions[0] ? `${wk(qs[0].weeks[0])}부터 ${wk(D.latest)}까지` : ""} AI 답 <b>${a.recs}개</b>가 ${esc(jo(a.ko, "을", "를"))} 추천했고, 그 가운데 ${esc(a.ko)}의 수명을 말한 답은 <b class="${a.recsWithLife / a.recs < 0.2 ? "over" : ""}">${a.recsWithLife}개(${pct(a.recsWithLife, a.recs)}%)</b>였어요.</p>
${quotes.length ? `<ul class="quotes">${quotes.map((x) => `<li><blockquote>${esc(x.text)}<span class="by">${MODEL(x.model)} · ${wk(x.week)} 측정 · <a href="${GR}/q/${x.q}">질문 원문</a></span></blockquote></li>`).join("")}</ul>` : `<p class="empty">수명을 말한 답이 없었어요.</p>`}
<h2>어떤 질문에서 추천됐나</h2><ul>${qList}</ul>` }));
}

// 발견: 종류별로 '수명'을 말한 답의 비율, 질문별로 '추천된 동물의 평균 수명'과 함께
const group = (kinds) => { let n = 0, l = 0; for (const q of qs) if (kinds.includes(q.kind)) { n += q.answers; l += q.withLife; } return { n, l }; };
const dog = group(["dog"]), cat = group(["cat"]);
const bird = qs.filter((q) => q.slug === "pets-best-general-2").reduce((s, q) => ({ n: s.n + q.answers, l: s.l + q.withLife }), { n: 0, l: 0 });
const row = (label, g) => `<div class="v">${pct(g.l, g.n)}%</div><div><b>${label}</b> 답 ${g.n}개 중 ${g.l}개<div class="bar"><i style="width:${pct(g.l, g.n)}%"></i></div></div>`;
const longBirds = animals.filter((a) => a.kind === "bird" && a.life.max >= 40);
const dogQs = qs.filter((q) => q.kind === "dog" && q.answers > 20).sort((x, y) => x.avgLife - y.avgLife);
urls.push(page({ file: "/findings/index.html", nav: "find", title: `AI는 털 이야기를 수명보다 ${times}배 많이 했다 | 키우기 전에`, desc: `작은 강아지를 물은 AI 답 ${zN}개 중 수명을 말한 답은 0개. 수명이 더 짧은 중대형견을 물을 때만 수명을 말했어요. GenRank.com 답변 원문 9주치를 세었습니다.`,
  body: `<h1>AI가 반려동물을 권하며<br>빠뜨린 것</h1><p class="lede">GenRank.com이 AI 6곳에 매주 묻는 반려동물 질문 ${qs.length}개, ${wk(qs[0].weeks[0])}~${wk(D.latest)} 답변 원문 ${qs.reduce((s, q) => s + q.answers, 0)}개를 세었습니다.</p>
${finding}
<h2>오래 사는 강아지일수록 말하지 않았어요</h2><p>강아지 질문마다 추천된 품종의 평균 수명과, 수명을 말한 답이에요.</p>
<table><thead><tr><th>질문</th><th>추천된 품종 평균 수명</th><th>수명을 말한 답</th></tr></thead><tbody>${dogQs.map((q) => `<tr><td><a href="/q/${q.slug}/">${esc(qShort(q.text))}</a> <a class="small" href="${GR}/q/${q.slug}">원문</a></td><td>${q.avgLife}년</td><td${q.withLife ? "" : ' class="over"'}>${q.withLife} / ${q.answers}</td></tr>`).join("")}</tbody></table>
<p>수명을 말한 답은 대부분 “대형견은 수명이 짧은 편”이라는 경고였어요. 14년 가까이 사는 작은 품종을 권할 때는 그 시간이 얼마나 긴지 말하지 않았어요.</p>
<h2>종류마다</h2><section class="stat">${row("강아지 품종 질문", dog)}${row("고양이 품종 질문", cat)}${row("앵무새 질문", bird)}</section>
<h2>나보다 오래 살 수 있는 새</h2><p>“키우기 좋은 앵무새”라는 질문에 AI가 꼽은 새 중에는 평균 수명이 40년이 넘는 새도 있어요. 한국인 기대수명은 ${LIFE_KR}세예요(통계청 2023년 생명표).</p>
<ol class="list">${longBirds.map((a) => `<li><div class="head"><a href="/a/${slug(a.ko)}/">${esc(a.ko)}</a><span class="n">AI 답 ${a.recs}개가 추천</span></div>${say(a)}${tape(a, 80)}<div class="scale"><span>데려온 해</span><span>80년 뒤</span></div>${srcLine(a)}</li>`).join("")}</ol>
<h2>질문 전체</h2><table><thead><tr><th>질문</th><th>답</th><th>수명을 말한 답</th></tr></thead><tbody>${qs.map((q) => `<tr><td><a href="/q/${q.slug}/">${esc(q.text)}</a> <a class="small" href="${GR}/q/${q.slug}">원문</a></td><td>${q.answers}</td><td>${q.withLife} (${pct(q.withLife, q.answers)}%)</td></tr>`).join("")}</tbody></table>
<h2>어떻게 세었나</h2><p class="small">주제는 강아지·고양이 질문 ${TP.questions}개의 답 ${TP.answers}개에서 낱말이 들어 있는지로 셌어요(예: 털은 ‘털’, 돈은 ‘비용·만 원·병원비·양육비’, 수명은 ‘수명’). 한 답이 여러 주제에 들어갈 수 있어요. 털이 안 빠지는 품종을 물은 질문 ${TP.skipped.length}개는 뺐어요. GenRank.com API v2의 /questions/{slug}/results 로 받은 답변 원문(response_text)에 ‘수명’이 들어 있는지 셌어요. 답 끝에 붙은 출처 링크의 제목(예: “골든리트리버 수명 성격…” 블로그 제목)은 AI가 한 말이 아니라서 빼고 셌어요(12월 25일에 바꿈. 링크 제목까지 세면 강아지 9%, 고양이 2%). 평균 수명은 추천 1번마다 그 품종 평균 수명의 가운데 값을 더해 나눴어요. ‘몇 년을 산다’처럼 ‘수명’ 없이 말한 답은 빠졌을 수 있어요.</p>` }));

// 함께 재기: 이미 키우는 사람. 오늘이 줄자 어디쯤인지, 앞으로 함께할 봄이 몇 번인지, 이번 주 함께한 일 한 줄
const pick = ["dog", "cat", "bird", "fish", "shrimp"].map((k) => { const l = animals.filter((a) => a.kind === k); return l.length ? `<optgroup label="${KIND[k]}">${l.map((a) => `<option value="${esc(a.ko)}" data-min="${a.life.min}" data-max="${a.life.max}">${esc(a.ko)}</option>`).join("")}</optgroup>` : ""; }).join("");
urls.push(page({ file: "/together/index.html", nav: "together", title: "함께 재기 — 우리 아이와 함께할 봄은 몇 번 남았을까 | 키우기 전에", desc: "이미 키우는 강아지·고양이의 오늘을 줄자 위에 놓고, 앞으로 함께할 봄과 주말이 몇 번인지 세어 봅니다.",
  body: `<h1>앞으로 함께할 봄은<br>몇 번일까요</h1><p class="lede">이미 함께 살고 있다면, 오늘이 줄자의 어디쯤인지 재 보세요.</p>
<form class="who" id="pet"><div class="row"><label>이름 <input class="name" id="petname" maxlength="12" placeholder="두부"></label><label>종류 <select id="petkind">${pick}</select></label></div>
<div class="row"><label>태어난 달 <input class="ym" id="petborn" type="month" min="1960-01"></label></div><p class="hint small">정확히 몰라도 괜찮아요. 병원에서 들은 나이로 넣어 보세요. 이 기기에만 저장돼요.</p></form>
<section id="petout" aria-live="polite"><p class="empty">종류와 태어난 달을 넣으면, 오늘의 자리와 앞으로 함께할 봄이 나와요.</p></section>
<section id="petlog" hidden><h2>이번 주 함께한 일</h2><p>한 주에 한 줄이면 돼요. 적은 날은 줄자 위에 초록 눈금으로 남아요.</p><form class="row log" id="logform"><label class="sr" for="logtext">이번 주 함께한 일</label><input id="logtext" maxlength="60" placeholder="한강까지 걸었다" required><button class="btn main" type="submit">적기</button></form><ul class="events" id="loglist"></ul></section>
<p class="small">평균 수명으로 셈한 값이에요. 많은 아이들이 평균보다 오래 함께합니다. 건강이 걱정되면 수의사와 이야기해 보세요.</p>` }));

urls.push(page({ file: "/saved/index.html", nav: "saved", title: "담은 동물 — 나란히 재 보기 | 키우기 전에", desc: "후보로 담은 동물의 수명을 나란히 놓고 봅니다.",
  body: `<h1>담은 동물</h1><p class="lede">후보로 담은 동물을 나란히 놓고 함께할 시간을 견줘 봐요. 이 기기에만 저장돼요.</p>${whoBox}<ol class="list" id="savedlist"></ol><p class="empty" id="savedempty">아직 담은 동물이 없어요. <a href="/">동물 고르러 가기</a></p>
<section class="nextbox" id="savednext"><h2 class="h3">다음에 할 일</h2><ol class="next"><li><b>하나 고르기</b> — 가족 모두가 끝까지 돌볼 수 있는 나이인지 위 줄자로 견줘 보고, 고른 동물 쪽에서 <b>가족 약속 카드</b>를 만들어 보내요.</li>
<li><b>보호소에서 먼저 찾아보기</b> — 같은 품종이 보호소에서 새 가족을 기다리고 있을 수 있어요. <a href="https://www.animal.go.kr/front/awtis/protection/protectionList.do" rel="noopener">국가동물보호정보시스템 보호 동물 조회</a></li>
<li><b>다음 측정 뒤 다시 보기</b> — ${wk(nextSun)}(일) 새 측정에서 AI 추천이 바뀌면 첫 화면에 알려 드려요.</li></ol></section>` }));

page({ file: "/404.html", title: "없는 쪽이에요 | 키우기 전에", desc: "주소를 다시 확인해 주세요.", body: `<h1>없는 쪽이에요</h1><p class="lede">주소가 바뀌었거나 아직 자료가 없는 동물이에요.</p><p><a class="btn main" href="/">처음 화면에서 동물 고르기</a></p>` });
writeFileSync(`${out}/sitemap.xml`, `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.map((u) => `<url><loc>${esc(u)}</loc></url>`).join("")}</urlset>`);
writeFileSync(`${out}/kiugi-weekly.ics`, ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//kiugi//ko", "BEGIN:VEVENT", `UID:kiugi-weekly@kiugi.pages.dev`, `DTSTAMP:${D.latest.replace(/-/g, "")}T000000Z`, `DTSTART;VALUE=DATE:${nextSun.replace(/-/g, "")}`, "RRULE:FREQ=WEEKLY;BYDAY=SU", "SUMMARY:키우기 전에 — AI 반려동물 추천 새 측정", `DESCRIPTION:이번 주 AI가 새로 권하거나 뺀 동물 보기 ${SITE}/`, `URL:${SITE}/`, "END:VEVENT", "END:VCALENDAR", ""].join("\r\n"));
writeFileSync(`${out}/robots.txt`, `User-agent: *\nAllow: /\nSitemap: ${SITE}/sitemap.xml\n`);
console.log(`페이지 ${urls.length}개 → dist/`);
