/* 관리자 '게임 개선용 통계' 화면 시험. 가짜 서버(에뮬레이터)에 예시 기록을 넣고 숫자·가리기·지우기를 확인하고 그림을 남깁니다. 실행 방법은 usage_flow.js 와 같습니다. */
const { serve, list, put, clear, ymd, mid, t, SHOTS, ROOT, DAY, browser, newPage, open, reg } = require("./usage_flow.js");
const FS = "http://127.0.0.1:8085/v1/projects/onandoffdb/databases/(default)/documents", OWN = { Authorization: "Bearer owner", "Content-Type": "application/json" };
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, pick = (w) => { let x = rnd() * w.reduce((a, b) => a + b[1], 0); for (const [k, n] of w) if ((x -= n) < 0) return k; return w[0][0]; };
const hex = (n) => Array.from({ length: n }, () => Math.floor(rnd() * 16).toString(16)).join("");
const PATH = ["0-1", "0-2", "0-3", "0-4", "0-5", "0-6", "0-7", "0-8", "1-1", "1-2", "1-3", "1-4", "2-1"], QUIT = [0.01, 0.01, 0.03, 0.01, 0.1, 0.01, 0.01, 0.01, 0.08, 0.07, 0.1, 0.32, 0.1];
const PLACE = { "1-1": "docks_inner", "1-2": "forest", "1-3": "valley", "1-4": "hide_boss", "2-1": "d_road" };
function sample() {   // 예시: 60일 동안 새로 온 사람 170명이 이야기를 따라가다 저마다 다른 곳에서 멈춤
  const out = [];
  for (let i = 0; i < 170; i++) {
    let day = Math.floor(59 * (1 - Math.pow(rnd(), 0.8))), at = 0, c = hex(24), quit = false; const start = day, pc = rnd() < 0.8 ? "pc" : "touch";
    while (day >= 0 && !quit && start - day < 30) {
      const m = Math.max(0, Math.round((8 + rnd() * rnd() * 90) / 5) * 5), step = at < 8 ? 3 + Math.floor(rnd() * 5) : rnd() < 0.45 ? 1 : 0;
      for (let k = 0; k < step && !quit && at < 12; k++) { if (rnd() < QUIT[at]) quit = true; else at++; }
      const p = PATH[at], pl = p[0] === "0" ? "prologue" : rnd() < 0.55 || p !== "1-4" ? PLACE[p] : "hide_lab", f = [];
      if (p === "1-4") { f.push("hide_boss:" + (1 + Math.floor(rnd() * 4))); if (rnd() < 0.6) f.push("hide_lab:" + (1 + Math.floor(rnd() * 3))); } else if (rnd() < 0.3 && PLACE[p]) f.push(PLACE[p] + ":1");
      out.push({ v: 1, c, a: false, d: mid(day), h: pick([[0, 9], [1, 2], [2, 4], [3, 9], [4, 20], [5, 26], [6, 45], [7, 58]]), g: "autelia", t: pc, m, p, l: pl, f: f.join(","), z: at === 12 && rnd() < 0.3, r: "309" });
      if (rnd() < 0.35) out.push({ v: 1, c, a: false, d: mid(day), h: pick([[4, 2], [6, 3], [7, 4]]), g: "maze", t: pc, m: 5 + 5 * Math.floor(rnd() * 4), p: "1-" + (1 + Math.floor(rnd() * rnd() * 12)), l: "stage_3", f: rnd() < 0.6 ? "stage_" + (1 + Math.floor(rnd() * 7)) + ":" + (1 + Math.floor(rnd() * 5)) : "", z: false, r: "" });
      day -= pick([[1, 5], [2, 3], [3, 2], [5, 1], [9, 1]]); if (rnd() < 0.06) quit = true;
    }
  }
  return out;
}
async function seedDocs(rows) {
  for (let i = 0; i < rows.length; i += 400) await fetch(FS + ":commit", { method: "POST", headers: OWN, body: JSON.stringify({ writes: rows.slice(i, i + 400).map((o) => ({ update: { name: "projects/onandoffdb/databases/(default)/documents/usage/" + hex(32), fields: Object.fromEntries(Object.entries(o).map(([k, v]) => [k, k === "d" ? { timestampValue: new Date(v).toISOString() } : typeof v === "number" ? { integerValue: v } : typeof v === "boolean" ? { booleanValue: v } : { stringValue: v }])) } })) }) });
}
(async () => {
  await clear(); const srv = serve(ROOT, { notice: ymd(-70), start: ymd(-62) }, 8821); const b = await browser(); let code = 0;
  try {
    const p = await newPage(b), id = await (async () => { await open(p, 8821); return reg(p, "boss2", false); })(); await put("admins/" + id, { ok: true });
    const go = async () => { await p.goto("about:blank"); await open(p, 8821); await p.waitForFunction(() => OnOff.State.user && OnOff.State.user.admin); await p.evaluate(() => { location.hash = "#admin"; }); await p.waitForSelector("#us-use .us-filter"); };
    // 사람이 두 명뿐이면 아무 숫자도 안 보임
    const one = (c, o) => Object.assign({ v: 1, c: c.repeat(24), a: false, d: mid(10), h: 7, g: "autelia", t: "pc", m: 20, p: "1-4", l: "hide_boss", f: "hide_boss:5", z: false, r: "309" }, o);
    await seedDocs([one("a"), one("b")]); await go(); let x = await p.locator("#us-use").innerText(); t("2명: 통계를 보여 주지 않음", x.includes("아직 3명이 안 되어") && !/hide|아지트|20분/.test(x), x);
    // 셋이 멈추고 한 명만 다른 곳: 한 명인 칸은 가림
    await seedDocs([one("c"), one("d", { p: "1-2", f: "forest:7", l: "forest" })]); await go(); x = await p.locator("#us-use").innerText();
    t("4명: 3명이 멈춘 곳은 나오고", x.includes("1막 4장 그림자 아지트") && /3명, 온 사람의 100%/.test(x), x); t("4명: 한 명이 7번 쓰러진 곳은 숫자를 가림", !x.includes("7회") && x.includes("적음"), x);
    // 이름표가 진짜 게임의 장 목록·장소 이름과 같은지(게임이 바뀌어 읽는 방법이 어긋나면 여기서 알 수 있음)
    { const gp = await newPage(b); await gp.goto("http://127.0.0.1:8821/games/autelia/index.html"); await gp.waitForFunction(() => window.AU && AU.CHAPTERS && AU.MAPS && document.readyState === "complete", null, { timeout: 60000 });
      const real = await gp.evaluate(() => ({ ch: AU.CHAPTERS.map((c) => [c.act, c.ch, c.title, c.ids]).sort((a, b) => a[0] - b[0] || a[1] - b[1]), maps: Object.fromEntries(Object.entries(AU.MAPS).map(([k, m]) => [k.toLowerCase(), m.name])) })); await gp.context().close();
      const ours = await p.evaluate(() => OnOff.UsageDash.loadNames().then((n) => ({ ch: n.chapters.map((c) => [c.act, c.ch, c.title, c.ids]), maps: n.maps }))), bad = Object.keys(real.maps).filter((k) => k.indexOf("pro_") !== 0 && ours.maps[k] !== real.maps[k]);
      t("장 이름표가 게임과 같음(" + real.ch.length + "장)", JSON.stringify(ours.ch) === JSON.stringify(real.ch), [ours.ch, real.ch]); t("프롤로그 밖 장소 이름표가 게임과 같음(" + Object.keys(real.maps).length + "곳)", !bad.length, bad.map((k) => [k, ours.maps[k], real.maps[k]])); }
    // 지난 기록 지우기
    await seedDocs(Array.from({ length: 5 }, () => one("e", { d: mid(70) }))); await go(); const left = await list("usage"), log = await list("usageLog"); t("60일 지난 기록 5건을 지우고 내역을 남김", left.length === 4 && log.length === 1 && log[0].removed === 5, [left.length, log]);
    // 예시 170명
    await clear(); await p.evaluate(() => { try { localStorage.clear(); } catch (e) {} }); await p.context().clearCookies(); await p.context().close();
    const q = await newPage(b, { viewport: { width: 1280, height: 900 }, deviceScaleFactor: 1.5, colorScheme: "light" }); await open(q, 8821); const id2 = await reg(q, "boss3", false); await put("admins/" + id2, { ok: true }); const rows = sample(); await seedDocs(rows);
    await q.goto("about:blank"); await open(q, 8821); await q.waitForFunction(() => OnOff.State.user && OnOff.State.user.admin); await q.evaluate(() => { try { localStorage.setItem("onoff-usage-notice:" + OnOff.Usage.start, "1"); } catch (e) {} location.hash = "#admin"; }); await q.waitForSelector("#us-use .us-filter");
    const mark = () => q.evaluate(() => { const h = document.querySelector(".adm h1"); if (h && !document.getElementById("ex")) h.insertAdjacentHTML("beforeend", ' <span id="ex" style="font:700 15px var(--font-ui);background:#9A4B2E;color:#fff;padding:5px 12px;border-radius:3px;vertical-align:middle">예시 데이터 · 실제 기록 아님</span>'); });
    await mark(); await q.addStyleTag({ content: '.adm{padding:32px 36px!important;width:1220px!important;max-width:none!important}.adm{box-sizing:border-box}@media(max-width:700px){.adm{width:auto!important;padding:20px 14px!important}}' }); await q.evaluate(() => document.fonts.ready); await q.locator(".adm").screenshot({ path: SHOTS + "/dash_autelia.png" });
    const day0 = new Set(rows.filter((r) => r.g === "autelia" && r.d === mid(0)).map((r) => r.c)).size, tip = await q.locator(".us-cols.day > div").last().getAttribute("title"); t("오늘 이용자 수가 넣은 자료와 같음", tip.endsWith(day0 < 3 ? (day0 ? "적음(3명 미만)" : "0명") : day0 + "명"), [tip, day0]);
    const w = rows.filter((r) => r.g === "autelia" && r.d >= mid(27)).map((r) => r.m).sort((a, c) => a - c), med = w.length % 2 ? w[w.length >> 1] : (w[(w.length >> 1) - 1] + w[w.length >> 1]) / 2; t("플레이 시간 가운데 값이 같음", (await q.locator(".us-kpi b").nth(1).innerText()) === Math.round(med) + "분", med);
    t("가장 많이 멈춘 막만 펼쳐짐", (await q.locator(".us-act[open]").count()) === 1 && (await q.locator(".us-act[open] .worst").count()) === 1);
    await q.click('[data-us="game"][data-v="maze"]'); await q.locator(".adm").screenshot({ path: SHOTS + "/dash_maze.png" }); await q.click('[data-us="game"][data-v="maul"]'); t("기록 없는 게임", (await q.locator("#us-use").innerText()).includes("아직 3명이 안 되어"));
    // 시행일부터 연구 동의자의 행동 기록은 게임 통계에 세지 않음(셀 수 있는 모양의 기록 3명을 줘도 숫자가 안 나옴)
    { const r = await q.evaluate(async () => { const U = OnOff.Usage, at = Date.now() - 2 * U.DAY, ppl = [1, 2, 3].map((i) => ({ uid: "fake" + i, research: true, events: [{ type: "session_start", t: at, sid: "s" + i, data: { mode: "play", game: "maul" } }, { type: "session_end", t: at + 6e5, sid: "s" + i, data: { visible_ms: 6e5 } }] })), box = document.createElement("div");
        const would = OnOff.UsageDash.fromEvents(ppl, await OnOff.UsageDash.loadNames(), 0).length; await OnOff.UsageDash.mount(box, ppl); box.querySelector('[data-us="game"][data-v="maul"]').click(); return { would, count: U.countResearch(), txt: box.textContent }; });
      t("시행 뒤: 연구 동의자는 게임 통계에서 빠지고 그렇다고 적힘", r.would === 3 && !r.count && r.txt.includes("아직 3명이 안 되어") && r.txt.includes("연구 활용에 동의한 분은 이 숫자에 없습니다"), r); }
    await q.click("#us-tab-res"); t("연구 자료 칸은 따로", await q.locator("#us-res").isVisible() && !(await q.locator("#us-use").isVisible())); await q.click("#us-tab-use"); await q.click('[data-us="game"][data-v="autelia"]');
    await q.setViewportSize({ width: 390, height: 844 }); await q.waitForTimeout(200); await q.locator(".adm").screenshot({ path: SHOTS + "/dash_mobile.png" }); t("휴대폰 너비에서 옆으로 넘치지 않음", await q.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), await q.evaluate(() => document.documentElement.scrollWidth));
    // 연구 자료 칸: 동의한 사람만 받아 오고, 철회하면 바로 빠짐(보안 규칙이 걸린 상태)
    await q.setViewportSize({ width: 1280, height: 900 }); const nm = await newPage(b); await open(nm, 8821); const no = await reg(nm, "plainz", false); await nm.evaluate((id) => OnOff.Cloud.setSave(id, "autelia", { label: "비공개라벨", percent: 77 }), no); await nm.context().close();
    const rp = await newPage(b); await open(rp, 8821); const yes = await reg(rp, "resz", true); await rp.evaluate(async (id) => { await OnOff.Cloud.setSave(id, "autelia", { label: "동의라벨", percent: 33 }); await OnOff.Cloud.setGameData(id, "maze", { unlocked: 2, totals: { tries: 4, clears: 2, crashes: 2, playMs: 60000 } }); await OnOff.Cloud.addEvents(id, [{ id: "ev1", game: "platform", type: "session_end", t: Date.now(), sid: "s1", data: { game: "maze", visible_ms: 120000 } }]); }, yes);
    const seen = () => q.evaluate(async () => (await OnOff.Cloud.adminLoad()).map((r) => ({ uid: r.uid, saves: r.saves, maze: !!r.gameData.maze, ev: r.events.length }))); let s1 = await seen(); t("연구 자료: 동의한 사람만 받아 옴", s1.length === 1 && s1[0].uid === yes && s1[0].saves.autelia.percent === 33 && s1[0].maze && s1[0].ev >= 1, s1);
    await q.click("#adm-reload"); await q.waitForSelector("#us-tab-res"); await q.click("#us-tab-res"); const rt = await q.locator("#us-res").innerText(); t("연구 자료 화면: 동의자 기록이 나오고 미동의자 것은 없음", rt.includes("동의라벨") && rt.includes("33%") && !rt.includes("비공개라벨") && rt.includes("Authentication"), rt.slice(0, 400)); await q.locator(".adm").screenshot({ path: SHOTS + "/dash_research.png" });
    await rp.evaluate((id) => OnOff.Cloud.setConsent(id, "research", false), yes); s1 = await seen(); t("철회하면 목록에서 바로 빠짐", s1.length === 0, s1); const direct = await q.evaluate(async (id) => { const d = firebase.firestore().collection("users").doc(id), o = []; for (const f of [() => d.get(), () => d.collection("saves").get(), () => d.collection("gameData").get(), () => d.collection("events").get()]) o.push(await f().then(() => "읽힘", (e) => e.code)); return o; }, yes); t("철회한 사람의 자료를 직접 열어도 막힘", direct.every((x) => x === "permission-denied"), direct);
    await q.click("#adm-reload"); await q.waitForSelector("#us-tab-res"); await q.click("#us-tab-res"); t("동의자가 0명이어도 화면이 열림", (await q.locator("#us-res").innerText()).includes("동의한 참여자가 아직 없습니다")); await rp.context().close();
    t("화면 오류 없음", !q.errs.length, q.errs);
  } catch (e) { console.error("FAIL", e); code = 1; } finally { await b.close(); }
  process.exit(code || process.exitCode || 0);
})();
