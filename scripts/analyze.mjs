// data/raw 의 GenRank.com 답변 원문 + data/lifespan.json(공식 수명) → data/derived.json
// 동물마다: 어느 질문에서 몇 번 추천됐는지, 그 답 중 '수명'을 말한 답이 몇 개인지, 수명을 말한 문장(원문 그대로)
import { readFileSync, writeFileSync, readdirSync, existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const raw = `${root}/data/raw`;
const index = JSON.parse(readFileSync(`${root}/data/index.json`, "utf8"));
const life = JSON.parse(readFileSync(`${root}/data/lifespan.json`, "utf8")).items;

const KIND = { "animals-dogs": "dog", "animals-cats": "cat", "animals-pets": "small" };
const norm = (s) => s.replace(/\s|\(.*?\)|（.*?）|·/g, "").toLowerCase();
// 공식 수명 표를 이름·별칭으로 찾는다
const lifeBy = new Map();
for (const it of life) for (const n of [it.ko, ...(it.aliases || [])]) lifeBy.set(norm(n), it);
// 표의 이름과 같은 동물을 가리키는 GenRank 이름(괄호 속 별칭 포함)을 찾는다
function findLife(name) {
  if (lifeBy.has(norm(name))) return lifeBy.get(norm(name));
  for (const part of name.split(/[()（）,/·]/).map((s) => s.trim()).filter(Boolean)) if (lifeBy.has(norm(part))) return lifeBy.get(norm(part));
  return null;
}

// 출처 링크 제목("[… 수명 …](https://…)")과 주소는 AI가 한 말이 아니라서 빼고 센다
const said = (t) => t.replace(/\[[^\]]*\]\([^)]*\)/g, " ").replace(/https?:\/\/\S+/g, " ");
const animals = new Map(); // key = 수명표 항목 ko (같은 동물의 여러 GenRank 이름을 하나로)
const questions = [];
// 강아지·고양이를 권하면서 AI가 무엇을 말했나: 주제마다 '그 낱말이 든 답'을 센다. 털을 물은 질문은 털 이야기가 나올 수밖에 없어 뺀다
const TOPICS = { 성격: /성격|온순|친화|차분|애교/, 털: /털/, "산책·운동": /산책|운동|활동량/, "짖음·소리": /짖|소음/, 질병: /질환|질병|슬개골|호흡기/, 돈: /비용|만 ?원|병원비|양육비/, 수명: /수명/ };
const HAIR_Q = ["dogs-best-general", "cats-best-general"];
const topics = { answers: 0, questions: 0, skipped: HAIR_Q, counts: Object.fromEntries(Object.keys(TOPICS).map((k) => [k, 0])) };
for (const [cat, c] of Object.entries(index.categories)) {
  for (const q of c.questions) {
    const dir = `${raw}/${q.slug}`;
    if (!existsSync(dir)) continue;
    const qa = { slug: q.slug, text: q.text, status: q.status, cat, kind: KIND[cat], weeks: [], answers: 0, withLife: 0, counts: {}, series: [], quotes: [] };
    const topical = KIND[cat] !== "small" && !HAIR_Q.includes(q.slug);
    const before = topics.answers;
    for (const f of readdirSync(dir).sort()) {
      const d = JSON.parse(readFileSync(`${dir}/${f}`, "utf8"));
      if (d.not_measured) continue;
      qa.weeks.push(d.week_start);
      const wk = { week: d.week_start, answers: 0, withLife: 0, counts: {} };
      qa.series.push(wk);
      for (const r of d.responses) {
        if (r.status !== "ok") continue;
        qa.answers++; wk.answers++;
        const text = said(r.response_text);
        if (topical) { topics.answers++; for (const [k, re] of Object.entries(TOPICS)) if (re.test(text)) topics.counts[k]++; }
        if (/수명/.test(text)) {
          qa.withLife++; wk.withLife++;
          const m = text.replace(/\*\*/g, "").split(/(?<=[.!?。])\s+|\n+/).find((x) => /수명/.test(x));
          if (m && qa.quotes.length < 30) qa.quotes.push({ text: m.replace(/[|#*]/g, " ").replace(/\s+/g, " ").trim().slice(0, 160), model: r.model_id, week: d.week_start });
        }
        const seen = new Set();
        for (const e of r.entities) {
          const L = findLife(e.name);
          if (!L || seen.has(L.ko)) continue;
          seen.add(L.ko);
          let a = animals.get(L.ko);
          if (!a) animals.set(L.ko, (a = { ko: L.ko, en: L.en, kind: L.kind, life: L, genrank: [], recs: 0, recsWithLife: 0, questions: {}, quotes: [] }));
          if (!a.genrank.some((g) => g.id === e.id)) a.genrank.push({ id: e.id, slug: e.slug, name: e.name });
          a.recs++;
          a.questions[q.slug] = (a.questions[q.slug] || 0) + 1;
          qa.counts[L.ko] = (qa.counts[L.ko] || 0) + 1;
          wk.counts[L.ko] = (wk.counts[L.ko] || 0) + 1;
          // 이 동물 이름 가까이에서 수명을 말한 문장을 원문에서 그대로 뽑는다
          const names = [e.name, L.ko, ...(L.aliases || [])].flatMap((n) => n.split(/[()（）,/]/)).map((s) => s.trim()).filter((s) => s.length > 1);
          const sentences = said(r.response_text).replace(/\*\*/g, "").split(/(?<=[.!?。])\s+|\n+/);
          let hit = null;
          for (let i = 0; i < sentences.length && !hit; i++) {
            if (!names.some((n) => sentences[i].includes(n))) continue;
            for (let k = i; k < Math.min(i + 6, sentences.length); k++) {
              if (k > i && names.every((n) => !sentences[k].includes(n)) && /^[#|]|^\d+\.|^- \*?\*?[가-힣]/.test(sentences[k]) && k > i + 1) break;
              if (/수명/.test(sentences[k])) { hit = sentences[k].replace(/[|#*]/g, " ").replace(/\s+/g, " ").trim(); break; }
            }
          }
          // 추천 문장 원문(수명 말 없는 것): 'AI 답 고쳐 쓰기'에 쓴다. 가장 최근 주 것을 남긴다
          if (!hit && !/수명/.test(text)) {
            // 표·통계 줄은 빼고, '품종: 설명' 꼴의 권하는 문장을 고른다
            const rec = sentences.map((x) => x.replace(/^[-•*\s]*/, "")).find((x) => names.some((n) => x.startsWith(n)) && /[:：]/.test(x.slice(0, 20)) && !/[|%]/.test(x) && /좋|적합|잘 맞|무난|추천|어울/.test(x) && x.length > 20);
            if (rec && (!a.rec || d.week_start > a.rec.week || (d.week_start === a.rec.week && q.slug === "dog-breeds-apartment-living-ko"))) a.rec = { text: rec.replace(/^[-•\s]*|[|#*]/g, "").replace(/\s+/g, " ").trim().slice(0, 140), model: r.model_id, week: d.week_start, q: q.slug };
          }
          if (hit) { a.recsWithLife++; if (a.quotes.length < 40) a.quotes.push({ text: hit.slice(0, 160), model: r.model_id, week: d.week_start, q: q.slug }); }
        }
      }
    }
    if (topics.answers > before) topics.questions++;
    // 추천 1번당 평균 수명(최소·최대의 가운데), 이번 주와 지난주에 새로 나오거나 빠진 동물
    let sum = 0, n = 0;
    for (const [ko, c] of Object.entries(qa.counts)) { const L = lifeBy.get(norm(ko)); if (L?.min && L?.max) { sum += ((L.min + L.max) / 2) * c; n += c; } }
    qa.avgLife = n ? +(sum / n).toFixed(1) : null;
    const [prev, last] = qa.series.slice(-2);
    if (prev && last) { qa.added = Object.keys(last.counts).filter((k) => !prev.counts[k]); qa.dropped = Object.keys(prev.counts).filter((k) => !last.counts[k]); }
    questions.push(qa);
  }
}
const out = { latest: index.latest, built_at: new Date().toISOString(), topics, questions, animals: [...animals.values()].sort((a, b) => b.recs - a.recs) };
writeFileSync(`${root}/data/derived.json`, JSON.stringify(out, null, 1));
console.log(`질문 ${questions.length}개, 동물 ${out.animals.length}종 (수명표에 없는 GenRank 이름은 뺌)`);
