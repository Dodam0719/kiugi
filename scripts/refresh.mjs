// GenRank.com 답변을 받아 data/raw 에 저장한다. 이미 받은 주는 다시 받지 않는다(측정 주가 바뀔 때만 새로 받음).
// 키는 환경 변수 GENRANK_API_KEY 로만 읽는다(.env). 브라우저로는 절대 보내지 않는다.
import { readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
if (!process.env.GENRANK_API_KEY && existsSync(`${root}/.env`))
  for (const l of readFileSync(`${root}/.env`, "utf8").split("\n")) { const m = l.match(/^(\w+)=(.*)$/); if (m) process.env[m[1]] ??= m[2].trim(); }
const KEY = process.env.GENRANK_API_KEY;
if (!KEY) { console.error("GENRANK_API_KEY 가 없습니다 (.env 확인)"); process.exit(1); }

const BASE = "https://www.genrank.com/api/v2";
const CATS = ["animals-dogs", "animals-cats", "animals-pets"];
const FIRST_WEEK = "2026-10-25";
const raw = `${root}/data/raw`;
mkdirSync(raw, { recursive: true });

let slow = 0;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function get(p) {
  for (let i = 0; i < 4; i++) {
    let res;
    try { res = await fetch(`${BASE}${p}${p.includes("?") ? "&" : "?"}language=ko`, { headers: { Authorization: `Bearer ${KEY}` }, signal: AbortSignal.timeout(20000) }); }
    catch (e) { slow++; console.error(`느린 응답(20초 넘음) ${p}, 다시 시도`); await sleep(5000); continue; } // 느리면 기다렸다 다시, 4번 다 안 되면 아래에서 멈춤
    if (res.status === 429 || res.status === 503) { await sleep((+res.headers.get("retry-after") || 20) * 1000); continue; }
    if (res.status === 404) return null;
    if (!res.ok) throw new Error(`${res.status} ${p}: ${(await res.text()).slice(0, 200)}`);
    return res.json();
  }
  throw new Error(`계속 거절됨: ${p}`);
}
const weeksFrom = (a, b) => { const out = []; for (let d = new Date(a + "T00:00:00Z"); d <= new Date(b + "T00:00:00Z"); d.setUTCDate(d.getUTCDate() + 7)) out.push(d.toISOString().slice(0, 10)); return out; };

let runs;
const fail = (e) => { writeFileSync(`${root}/data/status.json`, JSON.stringify({ ok: false, error: slow ? "GenRank.com 응답이 너무 느려요" : "GenRank.com 응답 없음", at: new Date().toISOString() })); console.error(e.message); process.exit(1); };
try { runs = await get("/runs"); } catch (e) { fail(e); }
const latest = runs.runs.filter((r) => r.scope === "national" && r.status === "completed").map((r) => r.week_start).sort().at(-1);
const index = { latest, fetched_at: new Date().toISOString(), categories: {} };
let calls = 0;
try { for (const cat of CATS) {
  const qs = await get(`/categories/${cat}/questions`);
  const rk = await get(`/categories/${cat}/rankings?limit=100`);
  writeFileSync(`${raw}/rankings_${cat}_${rk.week_start}.json`, JSON.stringify(rk));
  index.categories[cat] = { name: qs.category?.name_ko, questions: qs.questions.map((q) => ({ slug: q.slug, text: q.text, status: q.status })) };
  for (const q of qs.questions) {
    mkdirSync(`${raw}/${q.slug}`, { recursive: true });
    for (const w of weeksFrom(FIRST_WEEK, latest)) {
      const f = `${raw}/${q.slug}/${w}.json`;
      if (existsSync(f)) continue;
      const d = await get(`/questions/${q.slug}/results?week=${w}`); calls++;
      writeFileSync(f, JSON.stringify(d ?? { not_measured: true }));
      await sleep(2100); // 분당 30건 아래로
    }
  }
}
} catch (e) { fail(e); } // 도중에 끊겨도 이미 받은 주는 남고, 화면은 마지막 측정 자료 + 안내 문구
writeFileSync(`${root}/data/status.json`, JSON.stringify({ ok: true, slow, at: new Date().toISOString() }));
writeFileSync(`${root}/data/index.json`, JSON.stringify(index, null, 1));
console.log(`최신 측정 주 ${latest}, 새로 받은 답변 ${calls}건`);
