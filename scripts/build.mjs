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

const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const slug = (s) => s.replace(/\s+/g, "-").replace(/[()·,/]/g, "");
const KIND = { dog: "강아지", cat: "고양이", bird: "앵무새", fish: "물고기", shrimp: "새우" };
const MODEL = (m) => ({ "anthropic/claude-haiku-5.5": "Claude", "openai/gpt-6-luna": "ChatGPT", "google/gemini-3.5-flash-lite": "Gemini", "google/gemini-3.6-flash": "Gemini", "serpapi/google-ai-overview": "구글 AI 개요", "serpapi/google-ai-mode": "구글 AI 모드", "serpapi/naver-ai-mode": "네이버 AI탭", "serpapi/naver-ai-overview": "네이버 AI 브리핑", "serpapi/bing-copilot": "Copilot" })[m] || m.split("/").pop();
const wk = (w) => w.replace(/^(\d+)-(\d+)-(\d+)$/, (_, y, m, d) => `${+y}.${+m}.${+d}`);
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
</head><body><header class="top"><div class="wrap"><a class="mark" href="/"><i aria-hidden="true"></i>키우기 전에</a><nav class="top"><a href="/"${nav === "home" ? ' aria-current="page"' : ""}>재 보기</a><a href="/findings/"${nav === "find" ? ' aria-current="page"' : ""}>AI가 빠뜨린 것</a><a href="/saved/"${nav === "saved" ? ' aria-current="page"' : ""}>담은 동물</a></nav></div></header>
<main class="wrap">${status.ok ? "" : `<p class="notice">GenRank.com 새 측정을 읽지 못해 ${wk(D.latest)} 측정 자료를 보여 주고 있어요. (${esc(status.error || "")})</p>`}${body}</main>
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
  return `<ol class="list">${items.map(({ a, n }) => `<li><div class="head"><a href="/a/${slug(a.ko)}/">${esc(a.ko)}</a><span class="n">AI 답 ${n}개가 추천</span></div>${say(a)}${tape(a, sm)}<div class="scale"><span>데려온 해</span><span>${sm}년 뒤</span></div></li>`).join("")}</ol>`;
}

// 첫 화면: 가장 많이 물은 '아파트 강아지' 질문
const homeQ = qs.find((q) => q.slug === "dog-breeds-apartment-living-ko") || qs[0];
const chips = (cur) => `<nav class="qs" aria-label="AI에게 물은 질문">${qs.filter((q) => q.status === "active").map((q) => `<a href="/q/${q.slug}/"${q.slug === cur ? ' aria-current="page"' : ""}>${esc(qShort(q.text))}</a>`).join("")}</nav>`;
const qHead = (q) => `<p class="small">AI 6곳에 매주 묻는 질문 <a href="${GR}/q/${q.slug}">“${esc(q.text)}”</a> · ${q.weeks.length}주 동안 답 ${q.answers}개 · 수명을 말한 답 <b>${q.withLife}개</b></p>`;

urls.push(page({ file: "/index.html", nav: "home", title: "키우기 전에 — AI가 추천한 반려동물, 함께할 시간을 재 보세요", desc: "AI가 '키우기 좋다'고 한 강아지·고양이·앵무새의 평균 수명을 내 나이로 바꿔 봅니다. 이 아이가 떠날 때 나는 몇 살일까요.",
  body: `<h1>데려오기 전에,<br>함께할 시간을 재 보세요</h1><p class="lede">AI가 “키우기 좋다”고 한 동물이 몇 년을 사는지, 그때 나와 가족은 몇 살인지 줄자로 보여 줍니다.</p>${whoBox}${chips(homeQ.slug)}${qHead(homeQ)}${listFor(homeQ)}` }));

for (const q of qs) urls.push(page({ file: `/q/${q.slug}/index.html`, nav: "home", title: `${qShort(q.text)} — 함께할 시간 재 보기 | 키우기 전에`, desc: `“${q.text}” AI 답에 나온 동물의 평균 수명과, 그때 나의 나이.`,
  body: `<h1>${esc(q.text)}</h1><p class="lede">AI가 꼽은 동물을 데려오면 몇 년을 함께하는지 재 봅니다.</p>${whoBox}${chips(q.slug)}${qHead(q)}${q.status !== "active" ? `<p class="notice">GenRank.com이 이 질문을 더 묻지 않아요. ${wk(q.weeks.at(-1))} 측정까지의 답입니다.</p>` : ""}${listFor(q)}` }));

for (const a of animals) {
  const qList = Object.entries(a.questions).sort((x, y) => y[1] - x[1]).map(([s, n]) => { const q = qs.find((x) => x.slug === s); return q ? `<li><a href="/q/${s}/">${esc(q.text)}</a> — AI 답 ${n}개 (<a href="${GR}/q/${s}">GenRank.com</a>)</li>` : ""; }).join("");
  const quotes = a.quotes.slice(-5).reverse();
  const sm = scaleOf([a]);
  const over = ADOPT + a.life.max;
  urls.push(page({ file: `/a/${slug(a.ko)}/index.html`, nav: "home", title: `${a.ko}, 데려오면 몇 년 함께할까 — 평균 수명 ${a.life.min}~${a.life.max}년 | 키우기 전에`, desc: `AI 답 ${a.recs}개가 ${a.ko}를 추천했고, 그중 수명을 말한 답은 ${a.recsWithLife}개였어요. 평균 수명 ${a.life.min}~${a.life.max}년.`,
    body: `<p class="small">${KIND[a.kind] || ""} · <a href="${GR}/e/${encodeURIComponent(a.genrank[0].slug)}">GenRank.com에서 보기</a></p><h1>${esc(a.ko)}</h1>
<p class="big" data-min="${a.life.min}" data-max="${a.life.max}">${a.life.min}~${a.life.max}<span class="u">년</span></p>${srcLine(a)}
<blockquote>“${esc(a.life.quote)}” — ${esc(a.life.source)}</blockquote>
<h2>그때 우리 가족은</h2>${whoBox}<div data-min="${a.life.min}" data-max="${a.life.max}"><p class="say">${ADOPT}년에 데려오면 ${ADOPT + a.life.max}년까지 함께할 수 있어요.</p><ul class="fam" id="fam"></ul></div>${tape(a, sm)}<div class="scale"><span>데려온 해</span><span>${sm}년 뒤</span></div>
<div class="actions"><button class="btn main" type="button" data-save="${esc(a.ko)}" data-min="${a.life.min}" data-max="${a.life.max}" data-href="/a/${slug(a.ko)}/">후보에 담기</button><button class="btn" type="button" data-share>가족에게 보내기</button></div>
<h2>AI는 수명을 말했을까</h2><p>${D.questions[0] ? `${wk(qs[0].weeks[0])}부터 ${wk(D.latest)}까지` : ""} AI 답 <b>${a.recs}개</b>가 ${esc(a.ko)}를 추천했고, 그 가운데 ${esc(a.ko)}의 수명을 말한 답은 <b class="${a.recsWithLife / a.recs < 0.2 ? "over" : ""}">${a.recsWithLife}개(${pct(a.recsWithLife, a.recs)}%)</b>였어요.</p>
${quotes.length ? `<ul class="quotes">${quotes.map((x) => `<li><blockquote>${esc(x.text)}<span class="by">${MODEL(x.model)} · ${wk(x.week)} 측정 · <a href="${GR}/q/${x.q}">질문 원문</a></span></blockquote></li>`).join("")}</ul>` : `<p class="empty">수명을 말한 답이 없었어요.</p>`}
<h2>어떤 질문에서 추천됐나</h2><ul>${qList}</ul>` }));
}

// 발견: 종류별로 '수명'을 말한 답의 비율
const group = (kinds) => { let n = 0, l = 0; for (const q of qs) if (kinds.includes(q.kind)) { n += q.answers; l += q.withLife; } return { n, l }; };
const dog = group(["dog"]), cat = group(["cat"]);
const bird = qs.filter((q) => q.slug === "pets-best-general-2").reduce((s, q) => ({ n: s.n + q.answers, l: s.l + q.withLife }), { n: 0, l: 0 });
const row = (label, g) => `<div class="v">${pct(g.l, g.n)}%</div><div><b>${label}</b> 답 ${g.n}개 중 ${g.l}개<div class="bar"><i style="width:${pct(g.l, g.n)}%"></i></div></div>`;
const longBirds = animals.filter((a) => a.kind === "bird" && a.life.max >= 40);
urls.push(page({ file: "/findings/index.html", nav: "find", title: "AI는 강아지를 추천하며 수명을 거의 말하지 않았다 | 키우기 전에", desc: `강아지 품종을 추천한 AI 답 ${dog.n}개 중 '수명'을 말한 답은 ${dog.l}개(${pct(dog.l, dog.n)}%). GenRank.com 답변 원문 9주치를 세었습니다.`,
  body: `<h1>AI는 강아지를 추천하며<br>수명을 거의 말하지 않았어요</h1><p class="lede">GenRank.com이 AI 6곳에 매주 묻는 반려동물 질문 ${qs.length}개, ${wk(qs[0].weeks[0])}~${wk(D.latest)} 답변 원문을 세었습니다. ‘수명’이라는 말이 들어간 답의 비율입니다.</p>
<section class="stat">${row("강아지 품종 질문", dog)}${row("고양이 품종 질문", cat)}${row("앵무새 질문", bird)}</section>
<p>앵무새를 물으면 대부분 수명을 말해요. 그런데 10~16년을 함께하는 강아지와 고양이는 거의 말하지 않았어요. 가족에게 맞는 품종을 물었는데, 그 가족이 몇 년을 함께해야 하는지는 빠져 있었어요.</p>
<h2>나보다 오래 살 수 있는 새</h2><p>“키우기 좋은 앵무새”라는 질문에 AI가 꼽은 새 중에는 평균 수명이 40년이 넘는 새도 있어요. 한국인 기대수명은 ${LIFE_KR}세예요(통계청 2023년 생명표).</p>
<ol class="list">${longBirds.map((a) => `<li><div class="head"><a href="/a/${slug(a.ko)}/">${esc(a.ko)}</a><span class="n">AI 답 ${a.recs}개가 추천</span></div>${say(a)}${tape(a, 80)}<div class="scale"><span>데려온 해</span><span>80년 뒤</span></div>${srcLine(a)}</li>`).join("")}</ol>
<h2>질문마다</h2><table><thead><tr><th>질문</th><th>답</th><th>수명을 말한 답</th></tr></thead><tbody>${qs.map((q) => `<tr><td><a href="/q/${q.slug}/">${esc(q.text)}</a> <a class="small" href="${GR}/q/${q.slug}">원문</a></td><td>${q.answers}</td><td>${q.withLife} (${pct(q.withLife, q.answers)}%)</td></tr>`).join("")}</tbody></table>
<h2>어떻게 세었나</h2><p class="small">GenRank.com API v2의 /questions/{slug}/results 로 받은 답변 원문(response_text)에 ‘수명’이 들어 있는지 셌어요. 동물마다의 숫자는 그 동물 이름 가까운 문장에서 ‘수명’을 말한 경우만 셌어요. ‘몇 년을 산다’처럼 ‘수명’ 없이 말한 답은 빠졌을 수 있어요.</p>` }));

urls.push(page({ file: "/saved/index.html", nav: "saved", title: "담은 동물 — 나란히 재 보기 | 키우기 전에", desc: "후보로 담은 동물의 수명을 나란히 놓고 봅니다.",
  body: `<h1>담은 동물</h1><p class="lede">후보로 담은 동물을 나란히 놓고 함께할 시간을 견줘 봐요. 이 기기에만 저장돼요.</p>${whoBox}<ol class="list" id="savedlist"></ol><p class="empty" id="savedempty">아직 담은 동물이 없어요. <a href="/">동물 고르러 가기</a></p>` }));

page({ file: "/404.html", title: "없는 쪽이에요 | 키우기 전에", desc: "주소를 다시 확인해 주세요.", body: `<h1>없는 쪽이에요</h1><p class="lede">주소가 바뀌었거나 아직 자료가 없는 동물이에요.</p><p><a class="btn main" href="/">처음 화면에서 동물 고르기</a></p>` });
writeFileSync(`${out}/sitemap.xml`, `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.map((u) => `<url><loc>${esc(u)}</loc></url>`).join("")}</urlset>`);
writeFileSync(`${out}/robots.txt`, `User-agent: *\nAllow: /\nSitemap: ${SITE}/sitemap.xml\n`);
console.log(`페이지 ${urls.length}개 → dist/`);
