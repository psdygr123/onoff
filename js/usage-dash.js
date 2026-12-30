/* 관리자 화면의 '게임 개선용 통계'. 여러 명을 합친 숫자만 보여 주고, 3명 미만인 칸은 숫자를 가립니다(한 사람이 드러나지 않게).
   자료는 두 곳에서 오며 한 사람이 양쪽에 함께 있지 않습니다: usage(이름 없는 이용 기록)와, 연구 활용에 동의한 분의 events. 뒤의 것은 시행일 전까지만 셉니다(예전 동의에는 '서비스 개선 분석'이 있고 새 연구 동의에는 없음).
   배치: 위쪽 숫자 네 개 → 이야기 순서표(막은 접고, 가장 많이 멈춘 막만 펼침) → 날짜·시간대·플레이 시간·재방문·쓰러진 곳. */
window.OnOff = window.OnOff || {};
OnOff.UsageDash = (function () {
  const { esc } = OnOff.UI, U = OnOff.Usage, DAY = 864e5, KST = 9 * 36e5, FEW = 3, IDLE = 7;
  const GN = [["autelia", "아우텔리아"], ["maze", "인내의 미로"], ["maul", "마율"], ["farm", "나의 작은 농장"]];
  const dayOf = (t) => Math.floor((t + KST) / DAY) * DAY - KST;
  const md = (d) => { const x = new Date(d + KST); return x.getUTCMonth() + 1 + "/" + x.getUTCDate(); };
  const median = (a) => { const s = a.slice().sort((x, y) => x - y), m = s.length >> 1; return !s.length ? 0 : s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
  const uniq = (a) => new Set(a).size;
  const key = (p) => { const m = /^(\d+)-(\d+)$/.exec(p || ""); return m ? +m[1] * 1000 + +m[2] : -1; };

  /* ---------- 이름표: 막·장·장소 이름을 게임 파일에서 읽어 옴(이야기가 늘어나도 따로 고칠 것 없음) ---------- */
  let names = null;
  async function loadNames() {
    if (names) return names;
    const out = { chapters: [], maps: {}, ids: {} }, base = "games/autelia/", get = (u) => fetch(u, { cache: "no-cache" }).then((r) => (r.ok ? r.text() : "")).catch(() => "");
    const list = [...(await get(base + "index.html")).matchAll(/<script[^>]*? src="(js\/(?:data|story|act|area|east|porto|hide)[\w]*\.js)/g)].map((m) => m[1]);
    const texts = (await Promise.all(list.map((f) => get(base + f)))).map((t) => t.replace(/^\s*\/\/.*$/gm, "")), later = [];
    const lits = (x) => [...x.matchAll(/"(\w+)"/g)].map((m) => m[1]);
    texts.forEach((t) => {
      // 목록을 이름으로 적은 곳(ids: TEN.slice(), Q 등)은 같은 파일에서 그 이름의 값을 찾아 씀
      const val = (x) => { const w = /^\s*(\w+)/.exec(x), m = w && !/^\s*["[]/.test(x) && new RegExp("\\b" + w[1] + "\\s*=\\s*(\\[[^\\]]*\\]|\"\\w+\")").exec(t); return lits(m ? m[1] : x); };
      for (const m of t.matchAll(/act:\s*(\d+),\s*ch:\s*(\d+),\s*title:\s*"([^"]+)",\s*ids:\s*(\[[^\]]*\]|[\w.]+)/g)) out.chapters.push({ act: +m[1], ch: +m[2], title: m[3], ids: val(m[4]) });
      // 나중에 장에 이어 붙인 퀘스트: CHAPTERS.find(…).ids.push(…) / .ids.splice(…)
      t.split("\n").forEach((line) => { if (!/CHAPTERS\.find\(/.test(line)) return;
        const at = /act === (\d+)/.exec(line), ch = /\bch === (\d+)/.exec(line), has = /includes\("(\w+)"\)/.exec(line), where = { act: at && +at[1], ch: ch && +ch[1], has: has && has[1] };
        for (const m of line.matchAll(/ids\.splice\([\w.]*indexOf\("(\w+)"\),\s*0,\s*([^)]+)\)/g)) later.push(Object.assign({ before: m[1], add: val(m[2]) }, where));
        for (const m of line.matchAll(/ids\.push\(([^)]*)\)/g)) later.push(Object.assign({ add: val(m[1]) }, where)); });
      // 장소: AU.MAPS.이름 = { name: "…" }, AU.MAPS[변수] = …, add("이름", { name: … }), 이름: { name: …, bg: … }
      for (const m of t.matchAll(/(?:MAPS\.(\w+)\s*=|MAPS\[\s*("?\w+"?)\s*\]\s*=|\badd\(\s*("\w+")\s*,|(\w+)\s*[:=])\s*(?:Object\.assign\(\s*)?(?:"\w+",\s*)?(?:field\((?:"\w+",\s*)?)?\{\s*name:\s*"([^"]+)"(,\s*bg:)?/g)) {
        const id = m[1] || (m[2] || m[3] ? val(m[2] || m[3])[0] : m[6] ? m[4] : ""); if (id) out.maps[id.toLowerCase()] = m[5];
      }
    });
    later.forEach((x) => { const c = out.chapters.find((c) => (x.act == null || c.act === x.act) && (x.ch == null || c.ch === x.ch) && (!x.has || c.ids.includes(x.has))); if (!c) return; const i = x.before ? c.ids.indexOf(x.before) : -1; if (i >= 0) c.ids.splice(i, 0, ...x.add); else c.ids.push(...x.add); });
    out.chapters.forEach((c) => c.ids.forEach((i) => { out.ids[i] = c.act + "-" + c.ch; }));
    out.chapters.sort((a, b) => a.act - b.act || a.ch - b.ch);
    return (names = out);
  }

  /* ---------- 두 자료를 같은 모양(회기)으로 ---------- */
  const parseFalls = (f) => { const o = {}; String(f || "").split(",").forEach((x) => { const m = /^([a-z0-9_]+):(\d+)$/.exec(x); if (m) o[m[1]] = +m[2]; }); return o; };
  const fromUsage = (rows) => rows.map((r) => ({ who: "u" + r.c, code: true, again: !!r.a, d: r.d, h: r.h, g: r.g, m: r.m, p: r.p, z: !!r.z, f: parseFalls(r.f) }));
  function fromEvents(people, nm, since) {
    const out = [], lastCh = nm.chapters[nm.chapters.length - 1], lastId = lastCh && lastCh.ids[lastCh.ids.length - 1];
    people.forEach((r) => {
      if (!r.events || (OnOff.State.user && r.uid === OnOff.State.user.id)) return;
      const by = {}; r.events.forEach((e) => { if (e.sid) (by[e.sid] = by[e.sid] || []).push(e); });
      Object.values(by).forEach((ev) => {
        const s = ev.find((e) => e.type === "session_start"); if (!s || s.data.mode !== "play" || s.t < since || !GN.some(([g]) => g === s.data.game)) return;
        const end = ev.find((e) => e.type === "session_end"), g = s.data.game, x = { who: "r" + r.uid, code: false, again: false, d: dayOf(s.t), h: Math.floor((((s.t + KST) % DAY) + DAY) % DAY / 108e5), g, m: end ? Math.round((end.data.visible_ms || 0) / 300000) * 5 : 0, p: "", z: false, f: {} };
        const reach = (p) => { if (key(p) > key(x.p)) x.p = p; }, fall = (k) => { k = String(k || "").toLowerCase(); if (k) x.f[k] = (x.f[k] || 0) + 1; };
        ev.forEach((e) => { const d = e.data || {};
          if (g === "autelia") { if (e.type === "prologue_scene") reach("0-" + (d.scene | 0)); else if ((e.type === "quest_start" || e.type === "quest_done") && nm.ids[d.quest]) { reach(nm.ids[d.quest]); if (e.type === "quest_done" && d.quest === lastId) x.z = true; } else if (e.type === "died") fall(d.map); }
          else if (g === "maze" && e.type === "stage_end") { reach("1-" + (d.stage | 0)); if (d.result && d.result !== "clear") fall("stage_" + (d.stage | 0)); } });
        out.push(x);
      });
    });
    return out;
  }

  /* ---------- 계산 ---------- */
  function compute(all, game, days, nm) {
    const today = U.today(), from = today - (days - 1) * DAY, S = all.filter((s) => s.g === game), W = S.filter((s) => s.d >= from);
    const P = {}; S.forEach((s) => (P[s.who] = P[s.who] || []).push(s));
    const people = Object.values(P).map((l) => {
      l.sort((a, b) => a.d - b.d || key(a.p) - key(b.p)); let hi = -1; l.forEach((s) => { const k = key(s.p); if (k > hi) hi = k; });
      const first = l[0], last = l[l.length - 1], firstK = l.map((s) => key(s.p)).find((k) => k >= 0);
      const limit = first.code ? first.d + U.CODE_DAYS * DAY : Infinity;   // 코드가 바뀌어 끊긴 것을 '그만둠'으로 세지 않도록: 코드가 살아 있는 동안 7일 넘게 비었을 때만
      return { days: [...new Set(l.map((s) => s.d))], first: first.d, last: last.d, fresh: !first.again, lo: first.again ? (firstK == null ? -1 : firstK) : 0, hi, end: l.some((s) => s.z), stop: last.d <= today - IDLE * DAY && last.d + IDLE * DAY <= limit };
    }).filter((p) => p.last >= from);
    const dayList = Array.from({ length: days }, (_, i) => from + i * DAY), start = W.length ? Math.min(...W.map((s) => s.d)) : today;
    const daily = dayList.map((d) => ({ d, n: uniq(W.filter((s) => s.d === d).map((s) => s.who)) })), live = daily.filter((x) => x.d >= start);
    const hours = Array.from({ length: 8 }, (_, h) => { const a = W.filter((s) => s.h === h); return { n: a.length, who: uniq(a.map((s) => s.who)) }; });
    const lens = [[0, 5, "5분 미만"], [5, 15, "5~15분"], [15, 30, "15~30분"], [30, 60, "30~60분"], [60, 1e9, "60분 이상"]].map(([a, b, k]) => { const x = W.filter((s) => s.m >= a && s.m < b); return { k, n: x.length, who: uniq(x.map((s) => s.who)) }; });
    const fresh = people.filter((p) => p.fresh && p.first >= from);
    const back = [1, 3, 7, 14].map((n) => { const e = fresh.filter((p) => p.first + n * DAY < today); return { n, of: e.length, yes: e.filter((p) => p.days.some((d) => d >= p.first + n * DAY)).length }; });
    const places = {}; W.forEach((s) => Object.entries(s.f).forEach(([k, n]) => { const o = (places[k] = places[k] || { n: 0, who: new Set() }); o.n += n; o.who.add(s.who); }));
    // 순서표: 도달 = 이 기간에 그 장을 거쳐 간 사람, 멈춤 = 그 장을 마지막으로 7일 넘게 오지 않은 사람, 쓰러짐 = 그 장을 하던 날 쓰러진 횟수
    const cell = (k) => { const a = people.filter((p) => p.hi >= 0 && p.lo <= k && k <= p.hi), st = a.filter((p) => p.stop && p.hi === k && !p.end); let falls = 0; const fw = new Set(); W.filter((s) => game === "maze" || key(s.p) === k).forEach((s) => { const n = game === "maze" ? s.f["stage_" + (k % 1000)] || 0 : Object.values(s.f).reduce((x, y) => x + y, 0); if (n) { falls += n; fw.add(s.who); } }); return { reach: a.length, stop: st.length, falls, fw: fw.size }; };
    let acts = [];
    if (game === "autelia") {
      const scenes = Math.max(8, ...S.map((s) => (/^0-/.test(s.p) ? key(s.p) : 0)));
      acts.push({ title: "프롤로그", rows: Array.from({ length: scenes }, (_, i) => Object.assign({ name: i + 1 + "번째 장면", full: "프롤로그 " + (i + 1) + "번째 장면" }, cell(i + 1))) });
      [...new Set(nm.chapters.map((c) => c.act))].forEach((a) => acts.push({ title: a + "막", rows: nm.chapters.filter((c) => c.act === a).map((c) => Object.assign({ name: c.ch + "장 " + c.title, full: a + "막 " + c.ch + "장 " + c.title }, cell(a * 1000 + c.ch))) }));
    } else if (game === "maze") {
      const top = Math.max(0, ...S.map((s) => key(s.p) % 1000));
      acts.push({ title: "단계", flat: true, rows: Array.from({ length: top }, (_, i) => Object.assign({ name: i + 1 + "단계", full: i + 1 + "단계" }, cell(1000 + i + 1))) });
    }
    acts = acts.filter((a) => a.rows.length); acts.forEach((a) => { a.reach = Math.max(0, ...a.rows.map((r) => r.reach)); a.stop = a.rows.reduce((x, r) => x + r.stop, 0); a.falls = a.rows.reduce((x, r) => x + r.falls, 0); a.fw = Math.max(0, ...a.rows.map((r) => r.fw)); });
    const rows = acts.flatMap((a) => a.rows), worst = rows.filter((r) => r.stop >= FEW).sort((a, b) => b.stop - a.stop)[0] || null;
    return { people: people.length, avg: live.length ? live.reduce((a, x) => a + x.n, 0) / live.length : 0, max: Math.max(0, ...daily.map((x) => x.n)), daily, hours, lens, med: median(W.map((s) => s.m)), sessions: W.length, back, places: Object.entries(places).map(([k, v]) => ({ k, n: v.n, who: v.who.size })).sort((a, b) => b.n - a.n), acts, worst, ended: people.filter((p) => p.end).length };
  }

  /* ---------- 그리기 ---------- */
  const few = (n, txt) => (n === 0 ? "0" : n < FEW ? '<span class="us-few" title="3명 미만이라 숫자를 가렸어요">적음</span>' : txt);
  const pct = (a, b) => (b ? Math.round((a / b) * 100) : 0);
  const card = (t, sub, html) => `<section class="panel us-card"><h3>${t}</h3>${sub ? `<p>${sub}</p>` : ""}${html}</section>`;
  const kpi = (l, v, s, small) => `<div class="us-kpi"><span>${l}</span><b${small ? ' class="sm"' : ""}>${v}</b><small>${s}</small></div>`;
  function cols(items, cls) {   // 세로 막대. items: { n(가린 뒤 높이), label, tip, top(위에 쓸 숫자), hi }
    const mx = Math.max(1, ...items.map((x) => x.n));
    return `<div class="us-cols ${cls || ""}">${items.map((x) => `<div title="${esc(x.tip)}"><b>${x.top || ""}</b><i class="${x.hi ? "hi" : ""}${x.few ? " few" : ""}" style="height:${x.few ? 4 : Math.round((x.n / mx) * 100)}px"></i><span>${x.label || ""}</span></div>`).join("")}</div>`;
  }
  const bars = (items) => { const mx = Math.max(1, ...items.map((x) => x.n)); return `<div class="us-bars">${items.map((x) => `<div title="${esc(x.k + ": " + x.tip)}"><span>${esc(x.k)}</span><i class="${x.hi ? "hi" : ""}" style="width:${Math.max(x.n ? 1 : 0, (x.n / (x.of || mx)) * 100)}%"></i><b>${x.txt}</b></div>`).join("")}</div>`; };
  function story(c, game) {
    if (!c.acts.length) return "";
    const mxF = Math.max(1, ...c.acts.flatMap((a) => a.rows.filter((r) => r.fw >= FEW).map((r) => r.falls))), mxR = Math.max(1, ...c.acts.map((a) => a.reach));
    const line = (name, r, head) => { const hi = c.worst && r === c.worst;
      return `<span class="us-n">${esc(name)}</span><span class="us-c" data-l="도달"><i style="width:${r.reach < FEW ? 0 : (r.reach / mxR) * 60}%"></i>${few(r.reach, r.reach + "명")}</span><span class="us-c${hi ? " hi" : ""}" data-l="멈춤"><i style="width:${r.stop < FEW ? 0 : pct(r.stop, r.reach) * 0.5}%"></i>${few(r.stop, `<b>${pct(r.stop, r.reach)}%</b> <small>${r.stop}명</small>`)}</span><span class="us-c" data-l="쓰러짐"><i style="width:${head || r.fw < FEW ? 0 : (r.falls / mxF) * 60}%"></i>${r.falls === 0 ? "0" : few(r.fw, r.falls + "회")}</span>`; };
    const open = c.worst ? c.acts.find((a) => a.rows.includes(c.worst)) : c.acts.slice().sort((a, b) => b.reach - a.reach)[0];
    const head = `<div class="us-row us-head"><span>${game === "maze" ? "단계" : "막·장"}</span><span>도달한 사람</span><span>여기서 멈춘 사람</span><span>쓰러진 횟수</span></div>`;
    const body = c.acts.map((a) => { const inner = a.rows.map((r) => `<div class="us-row${c.worst === r ? " worst" : ""}">${line(r.name, r)}</div>`).join(""); return a.flat ? inner : `<details class="us-act" ${a === open ? "open" : ""}><summary class="us-row">${line(a.title, a, true)}</summary>${inner}</details>`; }).join("");
    return `<section class="panel us-story"><h3>${game === "maze" ? "단계를 따라 어디까지 갔나요?" : "이야기를 따라 어디까지 갔나요?"}</h3><p>멈춘 사람은 그곳을 마지막으로 ${IDLE}일 넘게 오지 않은 사람이고, %는 거기까지 온 사람 가운데 비율입니다. ${game === "autelia" ? "막을 누르면 펼쳐집니다." : ""}</p><div class="us-table">${head}${body}${c.ended ? `<div class="us-row us-end"><span class="us-n">나온 이야기를 끝까지 함</span><span class="us-c" data-l="사람">${few(c.ended, c.ended + "명")}</span><span></span><span></span></div>` : ""}</div></section>`;
  }
  function html(c, game, nm) {
    if (c.people < FEW) return `<section class="panel"><p>이 기간에 이 게임을 한 사람이 아직 ${FEW}명이 안 되어, 한 사람이 드러나지 않도록 통계를 보여 주지 않습니다.</p></section>`;
    const b7 = c.back[2], place = (k) => nm.maps[k] || (/^stage_\d+$/.test(k) ? k.slice(6) + "단계" : k === "prologue" ? "프롤로그" : k);
    const shown = c.places.filter((p) => p.who >= FEW).slice(0, 6), hid = c.places.length - c.places.filter((p) => p.who >= FEW).length;
    const hMax = Math.max(...c.hours.map((x) => (x.who >= FEW ? x.n : 0))), step = c.daily.length > 30 ? 10 : 7;
    const dMax = c.max >= FEW ? c.daily.map((x) => x.n).lastIndexOf(c.max) : -1;
    return `<div class="us-kpis">${kpi("하루 평균 이용자", (Math.round(c.avg * 10) / 10) + "명", c.max < FEW ? "하루 3명 미만" : "가장 많은 날 " + c.max + "명")}${kpi("한 번에 하는 시간", c.med < 5 ? "5분 미만" : Math.round(c.med) + "분", "가운데 값(중앙값), 모두 " + c.sessions + "회")}${kpi("일주일 뒤에도 온 사람", b7.of < FEW ? "-" : b7.yes && b7.yes < FEW ? "적음" : pct(b7.yes, b7.of) + "%", b7.of < FEW ? "아직 셀 수 있는 사람이 적음" : "처음 온 " + b7.of + "명 가운데")}${c.acts.length ? kpi("가장 많이 멈춘 곳", c.worst ? esc(c.worst.full) : "-", c.worst ? c.worst.stop + "명, 온 사람의 " + pct(c.worst.stop, c.worst.reach) + "%" : "아직 뚜렷한 곳이 없음", true) : kpi("이용한 사람", c.people + "명", "이 기간 전체")}</div>
      ${story(c, game)}
      <div class="us-grid">
      ${card("날짜별 이용자", "하루에 게임을 연 사람 수", cols(c.daily.map((x, i) => ({ n: x.n < FEW ? 0 : x.n, few: x.n > 0 && x.n < FEW, tip: md(x.d) + " · " + (x.n === 0 ? "0명" : x.n < FEW ? "적음(3명 미만)" : x.n + "명"), label: i % step === 0 ? md(x.d) : "", hi: i === dMax, top: i === dMax ? x.n : "" })), "day"))}
      ${card("시작한 시각", "3시간 단위, 한국 시각", cols(c.hours.map((x, h) => ({ n: x.who < FEW ? 0 : x.n, few: x.n > 0 && x.who < FEW, tip: h * 3 + "~" + (h * 3 + 3) + "시 · " + (x.n === 0 ? "0회" : x.who < FEW ? "적음(3명 미만)" : x.n + "회"), label: h * 3 + "시", hi: x.who >= FEW && x.n === hMax, top: x.who >= FEW ? x.n : "" }))))}
      ${card("한 번에 하는 시간", "화면을 실제로 본 시간", bars(c.lens.map((x) => ({ k: x.k, n: x.who < FEW ? 0 : x.n, tip: x.who < FEW && x.n ? "적음" : x.n + "회", txt: x.n === 0 ? "0" : few(x.who, x.n + "회") }))))}
      ${card("다시 온 사람", "처음 온 사람 가운데 그 뒤에도 온 비율", bars(c.back.map((x) => { const ok = x.of >= FEW && (x.yes === 0 || x.yes >= FEW); return { k: x.n + "일 뒤에도", n: ok ? pct(x.yes, x.of) : 0, of: 100, tip: ok ? x.of + "명 가운데 " + x.yes + "명" : "적음", txt: x.of < FEW ? "-" : ok ? pct(x.yes, x.of) + "%" : few(1) }; })))}
      ${shown.length && game === "autelia" ? card("많이 쓰러진 곳", "장소별 쓰러진 횟수" + (hid ? " (3명 미만인 " + hid + "곳은 뺌)" : ""), bars(shown.map((x, i) => ({ k: place(x.k), n: x.n, tip: x.n + "회, " + x.who + "명", txt: x.n + "회", hi: i === 0 })))) : ""}
      </div>`;
  }

  function draw(box, data, nm, st, note) {
    const btn = (k, v, l) => `<button type="button" data-us="${k}" data-v="${v}" aria-pressed="${String(st[k]) === String(v)}">${l}</button>`;
    box.innerHTML = `<div class="us-filter" role="group" aria-label="기간과 게임">${[28, 60].map((d) => btn("days", d, "최근 " + d + "일")).join("")}<span></span>${GN.map(([g, l]) => btn("game", g, l)).join("")}</div>${html(compute(data, st.game, st.days, nm), st.game, nm)}<p class="us-foot">${note}</p>`;
    box.querySelectorAll("[data-us]").forEach((b) => b.addEventListener("click", () => { st[b.dataset.us] = b.dataset.us === "days" ? +b.dataset.v : b.dataset.v; draw(box, data, nm, st, note); const n = box.querySelector(`[data-us="${b.dataset.us}"][data-v="${b.dataset.v}"]`); if (n) n.focus(); }));
  }
  async function mount(box, people) {
    box.innerHTML = "<p>불러오는 중…</p>";
    let r; const nm = await loadNames();
    try { r = await OnOff.Cloud.adminUsage(U.KEEP_DAYS); }
    catch (e) { console.warn("이용 기록을 읽지 못했습니다.", e); box.innerHTML = '<section class="panel"><p>이용 기록을 읽지 못했어요. 새 보안 규칙(firestore.rules)이 게시되었는지 확인해 주세요.</p></section>'; return; }
    const ev = fromEvents(U.countResearch() ? people.filter((p) => p.research) : [], nm, U.today() - U.KEEP_DAYS * DAY), data = fromUsage(r.rows).concat(ev);
    const note = ["이름과 아이디 없이 센 숫자이며, 3명 미만인 칸은 '적음'으로 가립니다. 연구에는 쓰지 않습니다.", ev.length ? "연구 활용에 동의한 분의 기록도 숫자에만 합쳤습니다." : U.countResearch() ? "" : "연구 활용에 동의한 분은 이 숫자에 없습니다.", "코드가 " + U.CODE_DAYS + "일마다 바뀌어, 오래 한 사람은 여러 명으로 셀 수 있습니다.", U.active() ? "" : "이용 기록은 " + U.startKo() + "부터 쌓입니다.", r.removed ? U.KEEP_DAYS + "일이 지난 기록 " + r.removed + "건을 방금 지웠습니다." : "", r.cleaned ? "" : "<b>오래된 기록을 지우지 못했습니다. 보안 규칙을 확인해 주세요.</b>", r.full ? "기록이 많아 최근 5,000건만 셌습니다." : ""].filter(Boolean).join(" ");
    draw(box, data, nm, { days: 28, game: "autelia" }, note);
  }
  return { mount, draw, compute, loadNames, fromUsage, fromEvents };
})();
