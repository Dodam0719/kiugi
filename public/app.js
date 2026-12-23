// 나와 가족의 태어난 해 → 동물이 떠날 무렵 각자의 나이. 이 기기(localStorage)에만 저장한다.
const LS = "kiugi.v1";
const st = Object.assign({ people: [{ name: "나", born: "" }], adopt: 2027, saved: [] }, JSON.parse(localStorage.getItem(LS) || "{}"));
const save = () => localStorage.setItem(LS, JSON.stringify(st));
const yr = (v) => (/^\d{4}$/.test(v) && +v >= 1920 && +v <= 2030 ? +v : null);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const known = () => st.people.filter((p) => yr(p.born));

function ageLine(min, max) {
  const ps = known();
  if (!ps.length) return "";
  const a = st.adopt;
  return ps.map((p) => {
    const lo = a + min - p.born, hi = a + max - p.born;
    return `그때 ${esc(p.name || "가족")} <b>${lo}~${hi}세</b>`;
  }).join(", ") + ".";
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
  renderSaved();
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
  else if (t.dataset.share !== undefined) {
    const data = { title: document.title, text: document.querySelector("h1")?.textContent + " — 데려오기 전에 함께할 시간을 재 봤어요.", url: location.href };
    try { if (navigator.share) await navigator.share(data); else { await navigator.clipboard.writeText(data.url); t.textContent = "주소를 복사했어요"; } } catch {}
  }
});

const ad = document.getElementById("adopt");
if (ad) ad.value = st.adopt;
renderPeople();
render();
