// 나와 가족의 태어난 해 → 동물이 떠날 무렵 각자의 나이. 이 기기(localStorage)에만 저장한다.
const LS = "kiugi.v1";
const st = Object.assign({ people: [{ name: "나", born: "" }], adopt: 2027, saved: [] }, JSON.parse(localStorage.getItem(LS) || "{}"));
const save = () => localStorage.setItem(LS, JSON.stringify(st));
const yr = (v) => (/^\d{4}$/.test(v) && +v >= 1920 && +v <= 2030 ? +v : null);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const known = () => st.people.filter((p) => yr(p.born));

function ageLine(min, max) {
  const ps = known();
  const a = st.adopt;
  if (!ps.length) return `<span class="ex">1990년생이라면 그때 ${a + min - 1990}~${a + max - 1990}세.</span>`; // 넣기 전에도 결과가 보이게 예시
  return ps.map((p) => {
    const lo = a + min - p.born, hi = a + max - p.born;
    return `그때 ${esc(p.name || "가족")} <b>${lo}~${hi}세</b>`;
  }).join(", ") + ".";
}

// 함께하는 동안 가족에게 일어날 일. 아이(데려올 때 20세 미만)는 학교, 어른은 환갑·은퇴·기대수명
const KID = [[8, "초등학교 입학"], [14, "중학교 입학"], [17, "고등학교 입학"], [19, "수능"], [20, "성인"]];
const ADULT = [[50, "쉰 살"], [60, "환갑"], [65, "은퇴 나이"], [84, "한국인 기대수명(83.5세)"]];
function events(min, max) {
  const a = st.adopt, out = [];
  for (const p of known()) {
    const age0 = a - p.born;
    for (const [age, what] of age0 < 20 ? KID : ADULT) {
      const y = +p.born + age;
      if (y > a && y <= a + max) out.push({ y, who: p.name || "가족", what, pet: y - a, late: y > a + min });
    }
  }
  return out.sort((x, y) => x.y - y.y);
}

function renderPeople() {
  const box = document.getElementById("people");
  if (!box) return;
  box.innerHTML = st.people.map((p, i) => `<div class="row">${i === 0 ? `<label>나는 ` : `<input class="name" value="${esc(p.name)}" data-name="${i}" aria-label="가족 이름"><label>`}<input inputmode="numeric" maxlength="4" placeholder="${i === 0 ? 1990 : 2020}" value="${esc(p.born)}" data-person="${i}" aria-label="${i === 0 ? "내가" : esc(p.name || "가족이")} 태어난 해">년생</label>${i ? `<button type="button" class="x" data-del="${i}" aria-label="${esc(p.name)} 빼기">빼기</button>` : ""}</div>`).join("");
}

function render() {
  const a = st.adopt;
  for (const el of document.querySelectorAll(".say[data-min]")) {
    const min = +el.dataset.min, max = +el.dataset.max;
    el.innerHTML = `${a}년에 데려오면 <b>${a + min}~${a + max}년</b>까지 함께해요. ${ageLine(min, max)}`;
  }
  for (const el of document.querySelectorAll(".lab[data-endyear]")) el.textContent = a + +el.dataset.endyear;
  const fam = document.getElementById("fam");
  if (fam) {
    const host = fam.closest("[data-min]"), min = +host.dataset.min, max = +host.dataset.max;
    host.querySelector(".say").textContent = `${a}년에 데려오면 ${a + min}~${a + max}년까지 함께할 수 있어요.`;
    const ps = known();
    fam.innerHTML = ps.length
      ? ps.map((p) => { const hi = a + max - p.born; return `<li>${esc(p.name || "가족")} — 데려올 때 ${a - p.born}세, 떠날 무렵 <b>${a + min - p.born}~${hi}세</b>${hi >= 83 ? ' <span class="over">· 한국인 기대수명(83.5세)을 넘어요</span>' : ""}</li>`; }).join("")
      : `<li class="small">위에 태어난 해를 넣으면 가족마다 나이가 나와요.</li>`;
  }
  const ev = document.getElementById("events");
  if (ev && known().length) {
    const min = +ev.dataset.min, max = +ev.dataset.max, list = events(min, max);
    ev.innerHTML = list.length
      ? list.map((x) => `<li><b>${x.y}</b> ${esc(x.who)} ${esc(x.what)} <span class="small">· ${esc(ev.dataset.ko)} ${x.pet}살${x.late ? " (평균 수명 끝자락)" : ""}</span></li>`).join("") + `<li><b>${a + min}~${a + max}</b> ${esc(ev.dataset.ko)}가 떠날 무렵</li>`
      : `<li>함께하는 ${max}년 동안 표시할 가족 행사가 없어요. 아이가 있다면 “가족 더하기”로 넣어 보세요.</li>`;
    const tape = document.querySelector("#evtape .tape"), sc = +document.getElementById("evtape")?.dataset.scale;
    if (tape && sc) { tape.querySelectorAll(".ev").forEach((n) => n.remove()); for (const x of list) tape.insertAdjacentHTML("beforeend", `<i class="ev" style="left:${((x.y - a) / sc) * 100}%" title="${x.y} ${esc(x.who)} ${esc(x.what)}"></i>`); }
  }
  // AI 답 고쳐 쓰기: 빠진 한 줄을 내 나이로
  for (const el of document.querySelectorAll(".fix ins[data-min]")) {
    const min = +el.dataset.min, max = +el.dataset.max, me = known()[0], born = me ? +me.born : 1990;
    el.textContent = `＋ 빠진 한 줄: ${el.dataset.ko}는 평균 ${min}~${max}년을 살아요. ${a}년에 데려오면 ${a + min}~${a + max}년까지, 그때 ${me ? "나는" : "1990년생이라면"} ${a + min - born}~${a + max - born}세예요.`;
  }
  renderMine();
  renderSaved();
}

// 다시 왔을 때: 지난번 본 추천 목록과 이번 측정 목록을 견준다
function renderBack() {
  const box = document.getElementById("back");
  if (!box) return;
  const key = `kiugi.seen.${box.dataset.q}`, now = JSON.parse(box.dataset.list), week = box.dataset.week;
  const last = JSON.parse(localStorage.getItem(key) || "null");
  const link = (ko) => `<a href="/a/${ko.replace(/\s+/g, "-").replace(/[()·,/]/g, "")}/">${esc(ko)}</a>`;
  if (last && last.week !== week) {
    const add = now.filter((k) => !last.list.includes(k)), drop = last.list.filter((k) => !now.includes(k));
    document.getElementById("backtext").innerHTML = `지난번 보신 ${last.week.replace(/-/g, ".")} 측정 뒤로 — ${add.length ? `새로 권한 동물: ${add.map(link).join(", ")}` : "새로 권한 동물 없음"} · ${drop.length ? `빠진 동물: ${drop.map(link).join(", ")}` : "빠진 동물 없음"}.`;
  } else if (last) document.getElementById("backtext").textContent = "아직 새 측정 전이에요. 일요일 측정 뒤에 다시 오면, 이번에 본 목록과 견줘 달라진 동물을 보여 드려요.";
  if (!last || last.week !== week) localStorage.setItem(key, JSON.stringify({ week, list: now }));
}

// 첫 화면 '내 숫자': 나보다 오래 살 수 있는 동물 수, 가장 많이 추천된 강아지·고양이·새를 데려오면 몇 살까지
function renderMine() {
  const box = document.getElementById("mine");
  if (!box) return;
  const me = known()[0], a = st.adopt, life = +box.dataset.life;
  const born = me ? +me.born : 1990;
  const all = JSON.parse(box.dataset.all), top = JSON.parse(box.dataset.top);
  const outlive = all.filter((x) => a + x[3] - born >= life).sort((p, q) => q[3] - p[3]);
  const link = (x) => `<a href="/a/${x[1]}/">${esc(x[0])}</a>`;
  box.querySelector("#minetext").innerHTML = `${me ? "" : `<span class="ex">예시: 1990년생이라면</span><br>`}${a}년에 데려오면 떠날 무렵 내 나이 — AI가 가장 많이 권한 ${top.map((x) => `${link(x)} <b>${a + x[2] - born}~${a + x[3] - born}세</b>`).join(", ")}.<br>AI가 권한 동물 ${all.length}종 중 <b class="over">${outlive.length}종</b>은 내가 한국인 기대수명(${life}세)을 넘도록 살 수 있어요${outlive.length ? `: ${outlive.slice(0, 4).map(link).join(", ")}${outlive.length > 4 ? " 등" : ""}` : ""}.`;
  box.dataset.share = `${born}년생이 ${a}년에 데려오면 떠날 무렵 내 나이: ${top.map((x) => `${x[0]} ${a + x[2] - born}~${a + x[3] - born}세`).join(", ")}. AI가 권한 동물 ${all.length}종 중 ${outlive.length}종은 나보다 오래 살 수 있대요.`;
}

// 가족 약속 카드: 캔버스에 그려 그림으로 저장하거나 보낸다
async function makeCard(btn) {
  const ev = document.getElementById("events"), c = document.getElementById("card"), msg = document.getElementById("cardmsg");
  const ko = ev.dataset.ko, min = +ev.dataset.min, max = +ev.dataset.max, a = st.adopt, ps = known();
  if (!ps.length) { msg.textContent = "먼저 위에 태어난 해를 넣어 주세요."; document.querySelector('[data-person="0"]')?.focus(); return; }
  msg.textContent = "카드를 만드는 중이에요…";
  await document.fonts.ready;
  const x = c.getContext("2d"), F = (w, s) => `${w} ${s}px "Pretendard Variable", Pretendard, sans-serif`;
  x.fillStyle = "#fff"; x.fillRect(0, 0, 1080, 1350);
  x.fillStyle = "#f6c431"; x.fillRect(80, 96, 120, 40);
  x.fillStyle = "#23262d"; x.font = F(800, 72); x.fillText("우리 가족 약속", 80, 240);
  x.font = F(700, 52); x.fillText(`${ko}와 함께할 ${a}~${a + max}년`, 80, 330);
  x.font = F(400, 38); x.fillStyle = "#646b76"; x.fillText(`평균 수명 ${min}~${max}년, 떠나는 날까지 우리가 돌봐요.`, 80, 400);
  let yy = 500; x.fillStyle = "#23262d";
  for (const p of ps.slice(0, 4)) { x.font = F(700, 44); x.fillText(`${p.name || "가족"}  ${a - p.born}세 → ${a + min - p.born}~${a + max - p.born}세`, 80, yy); yy += 72; }
  yy += 20; x.font = F(400, 36);
  for (const e of events(min, max).slice(0, 6)) { x.fillStyle = "#646b76"; x.fillText(`${e.y}`, 80, yy); x.fillStyle = "#23262d"; x.fillText(`${e.who} ${e.what} · ${ko} ${e.pet}살`, 200, yy); yy += 56; }
  x.fillStyle = "#f1f2f4"; x.fillRect(80, 1150, 920, 40); x.fillStyle = "#f6c431"; x.fillRect(80, 1150, 920 * Math.min(1, max / 20), 40);
  x.fillStyle = "#646b76"; x.font = F(400, 28); x.fillText("키우기 전에 · kiugi.pages.dev · 데이터 GenRank.com", 80, 1260);
  c.hidden = false; c.classList.add("card");
  const blob = await new Promise((r) => c.toBlob(r, "image/png"));
  const file = new File([blob], `우리가족약속_${ko}.png`, { type: "image/png" });
  try {
    if (navigator.canShare?.({ files: [file] })) { await navigator.share({ files: [file], title: "우리 가족 약속" }); msg.textContent = "카드를 보냈어요."; }
    else { const l = document.createElement("a"); l.href = URL.createObjectURL(blob); l.download = file.name; l.click(); msg.textContent = "카드를 그림 파일로 저장했어요. 가족 단톡방에 올려 보세요."; }
  } catch { msg.textContent = "카드를 만들었어요. 그림을 길게 눌러 저장할 수 있어요."; }
}

function renderSaved() {
  const list = document.getElementById("savedlist");
  if (!list) return;
  document.getElementById("savedempty").hidden = st.saved.length > 0;
  const sm = Math.max(20, Math.ceil(Math.max(0, ...st.saved.map((s) => s.max)) / 5) * 5);
  list.innerHTML = st.saved.map((s) => `<li><div class="head"><a href="${esc(s.href)}">${esc(s.ko)}</a><button class="btn" type="button" data-unsave="${esc(s.ko)}">빼기</button></div>
<p class="say">${st.adopt}년에 데려오면 <b>${st.adopt + s.min}~${st.adopt + s.max}년</b>까지 함께해요. ${ageLine(s.min, s.max)}</p>
<div class="tape" style="--yr:calc(100% / ${sm})"><div class="life range" style="width:${(s.max / sm) * 100}%"></div><div class="life" style="width:${(s.min / sm) * 100}%"></div><div class="ticks"></div><div class="ticks5"></div></div><div class="scale"><span>데려온 해</span><span>${sm}년 뒤</span></div></li>`).join("");
}

document.addEventListener("input", (e) => {
  const t = e.target;
  if (t.dataset.person !== undefined) st.people[+t.dataset.person].born = t.value.trim();
  else if (t.dataset.name !== undefined) st.people[+t.dataset.name].name = t.value.trim();
  else if (t.id === "adopt") { if (!yr(t.value)) return; st.adopt = +t.value; }
  else return;
  save(); render();
});
document.addEventListener("click", async (e) => {
  const t = e.target.closest("button");
  if (!t) return;
  if (t.id === "addp") { st.people.push({ name: st.people.length === 1 ? "아이" : "가족", born: "" }); save(); renderPeople(); render(); document.querySelector(`[data-person="${st.people.length - 1}"]`)?.focus(); }
  else if (t.dataset.del) { st.people.splice(+t.dataset.del, 1); save(); renderPeople(); render(); }
  else if (t.dataset.save) {
    if (!st.saved.some((s) => s.ko === t.dataset.save)) st.saved.push({ ko: t.dataset.save, min: +t.dataset.min, max: +t.dataset.max, href: t.dataset.href });
    save(); t.textContent = "담았어요 · 담은 동물 보기"; t.onclick = () => (location.href = "/saved/");
  } else if (t.dataset.unsave) { st.saved = st.saved.filter((s) => s.ko !== t.dataset.unsave); save(); renderSaved(); }
  else if (t.dataset.card !== undefined) makeCard(t);
  else if (t.id === "pick3") {
    // 떠날 무렵 내 나이가 한국인 기대수명보다 10년 이상 앞서는 동물 중, AI가 가장 많이 권한 3종
    const box = document.getElementById("mine"), me = known()[0];
    if (!me) { document.getElementById("minetext").insertAdjacentHTML("afterbegin", "<b>먼저 위에 태어난 해를 넣어 주세요.</b><br>"); document.querySelector('[data-person="0"]')?.focus(); return; }
    const all = JSON.parse(box.dataset.all), life = +box.dataset.life;
    const fit = all.filter((x) => st.adopt + x[3] - me.born <= life - 10).sort((p, q) => q[4] - p[4]).slice(0, 3);
    for (const x of fit) if (!st.saved.some((s) => s.ko === x[0])) st.saved.push({ ko: x[0], min: x[2], max: x[3], href: `/a/${x[1]}/` });
    save(); location.href = "/saved/";
  }
  else if (t.dataset.share !== undefined) {
    const fixText = t.dataset.fix && t.closest(".fix") ? `AI가 “${t.dataset.fix}” 추천하면서 빠뜨린 한 줄 — ${t.closest(".fix").querySelector("ins").textContent.replace(/^＋ 빠진 한 줄: /, "")}` : "";
    const data = { title: document.title, text: fixText || (t.id === "mineshare" && document.getElementById("mine").dataset.share) || document.querySelector("h1")?.textContent + " — 데려오기 전에 함께할 시간을 재 봤어요.", url: location.href };
    try { if (navigator.share) await navigator.share(data); else { await navigator.clipboard.writeText(`${data.text} ${data.url}`); t.textContent = "결과와 주소를 복사했어요"; } } catch {}
  }
});

const ad = document.getElementById("adopt");
if (ad) ad.value = st.adopt;
renderPeople();
render();
renderBack();
