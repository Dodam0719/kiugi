// 폭별 확인: 배포 사이트를 여러 화면 폭으로 열어 가로 넘침을 재고 화면을 찍는다 → docs/폭별/*.png, docs/폭별확인.md
// 실행: node --experimental-websocket scripts/widths.mjs
import { spawn } from "node:child_process";
import { mkdtempSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const SITE = process.env.SITE || "https://kiugi.pages.dev";
const W = [320, 375, 430, 768, 1280];
const P = [["/", "첫 화면"], ["/a/아마존앵무/", "동물 쪽"], ["/findings/", "AI가 빠뜨린 것"]];
const prof = mkdtempSync(path.join(tmpdir(), "kiugi-w-"));
const chrome = spawn("/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", ["--headless=new", "--remote-debugging-port=9334", `--user-data-dir=${prof}`, "--hide-scrollbars", "about:blank"], { stdio: "ignore" });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let list; for (let i = 0; i < 50 && !list; i++) { await sleep(200); list = await fetch("http://127.0.0.1:9334/json/list").then((r) => r.json()).catch(() => null); }
const ws = new WebSocket(list.find((t) => t.type === "page").webSocketDebuggerUrl);
await new Promise((r) => (ws.onopen = r));
let id = 0; const wait = new Map();
ws.onmessage = ({ data }) => { const m = JSON.parse(data); if (m.id && wait.has(m.id)) { wait.get(m.id)(m.result); wait.delete(m.id); } };
const send = (method, params = {}) => new Promise((r) => { const i = ++id; wait.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
const js = async (e) => (await send("Runtime.evaluate", { expression: e, awaitPromise: true, returnByValue: true }))?.result?.value;
await send("Page.enable");
const rows = [];
for (const [u, name] of P) for (const w of W) {
  await send("Emulation.setDeviceMetricsOverride", { width: w, height: 800, deviceScaleFactor: 1, mobile: w < 768 });
  await send("Page.navigate", { url: SITE + encodeURI(u) });
  for (let i = 0; i < 60; i++) { await sleep(150); if ((await js("document.readyState")) === "complete") break; }
  await js("document.fonts.ready.then(()=>1)");
  // 태어난 해를 넣은 상태로 잰다(나이 문장이 가장 긴 상태)
  await js(`(()=>{const i=document.querySelector('[data-person="0"]');if(i){i.value='1988';i.dispatchEvent(new Event('input',{bubbles:true}))}})()`);
  await sleep(300);
  const r = await js(`(()=>{const over=[...document.querySelectorAll('body *')].filter(e=>{const b=e.getBoundingClientRect();return b.width&&b.right>innerWidth+1&&!e.closest('.qs')}).map(e=>e.tagName.toLowerCase()+(e.className?'.'+String(e.className).split(' ')[0]:''));return {sw:document.documentElement.scrollWidth,over:[...new Set(over)].slice(0,5),small:[...document.querySelectorAll('a,button,input')].filter(e=>{const b=e.getBoundingClientRect();return b.width&&b.height&&b.height<24&&!e.closest('footer,.small,.src,.by,p,td,li .head')}).length}})()`);
  const file = `docs/폭별/${name.replace(/\s/g, "")}_${w}.png`;
  const shot = await send("Page.captureScreenshot", { format: "png" });
  writeFileSync(`${root}/${file}`, Buffer.from(shot.data, "base64"));
  rows.push({ name, w, ...r, file });
}
ws.close(); chrome.kill(); await sleep(800); try { rmSync(prof, { recursive: true, force: true }); } catch {}
const ok = rows.every((r) => r.sw <= r.w && !r.over.length);
const md = `# 폭별 확인

배포 사이트(${SITE})를 화면 폭 ${W.join(", ")}px로 열고, 태어난 해(1988)를 넣은 상태에서 쟀습니다. ${new Date().toISOString().slice(0, 10)} 측정, \`scripts/widths.mjs\`로 다시 잴 수 있습니다.

- 가로 넘침: 문서 폭(scrollWidth)이 화면 폭보다 큰지, 화면 밖으로 나간 요소가 있는지 (질문 칩 줄은 옆으로 미는 줄이라 뺌)
- 결과: ${ok ? "모든 폭에서 가로 넘침 없음" : "넘침 있음 — 아래 표 참고"}

| 쪽 | 폭 | 문서 폭 | 화면 밖 요소 | 화면 |
|---|---|---|---|---|
${rows.map((r) => `| ${r.name} | ${r.w} | ${r.sw} | ${r.over.length ? r.over.join(", ") : "없음"} | [보기](${r.file.replace("docs/", "")}) |`).join("\n")}
`;
writeFileSync(`${root}/docs/폭별확인.md`, md);
console.log(ok ? "넘침 없음" : "넘침 있음"); console.log(rows.map((r) => `${r.name} ${r.w}: ${r.sw} ${r.over.join(",")}`).join("\n"));
