/* 기기 기록과 계정 기록이 서로 덮이거나 지워지지 않는지 시험(농장·지갑·로그아웃): 진짜 브라우저 여러 개(= 여러 기기) + 내 컴퓨터 안의 가짜 서버(진짜 규칙 파일). 실제 서버에는 닿지 않습니다.
   준비와 실행은 profile_flow.js 와 같음: OLD_RULES=<2026-11-30 에 게시됐던 규칙> node tools/tests/save_sync.js
   고치기 전 코드로 재현하려면 SITE=<고치기 전 폴더> 를 더함(재현 항목이 FAIL 로 나옴). ONLY=<글자> 는 그 이름이 든 시험만 */
const fs = require("fs"), path = require("path"), F = require("./usage_flow.js"), { t, ROOT, SHOTS } = F, sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const SITE = process.env.SITE || ROOT, PORT = 8851, ONLY = process.env.ONLY || "";
const RULES = { old: process.env.OLD_RULES && fs.readFileSync(process.env.OLD_RULES, "utf8"), new: fs.readFileSync(path.join(ROOT, "firestore.rules"), "utf8") };
const publish = async (k) => { const r = await fetch("http://127.0.0.1:8085/emulator/v1/projects/onandoffdb:securityRules", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ rules: { files: [{ name: "firestore.rules", content: RULES[k] }] } }) }); if (!r.ok) throw new Error(await r.text()); };
const FS = "http://127.0.0.1:8085/v1/projects/onandoffdb/databases/(default)/documents", OWN = { Authorization: "Bearer owner", "Content-Type": "application/json" };
const server = async (id, g) => { const d = await (await fetch(FS + "/users/" + id + "/gameData/" + g, { headers: OWN })).json(); return d.fields ? JSON.parse(d.fields.json.stringValue) : null; };
const put = (id, g, data) => fetch(FS + "/users/" + id + "/gameData/" + g, { method: "PATCH", headers: OWN, body: JSON.stringify({ fields: { json: { stringValue: JSON.stringify(data) }, updatedAt: { timestampValue: new Date().toISOString() } } }) });
const PW = "abcd1234", KEY = (id) => "onoff.farm.v1@" + id + ":farm";
/* 농장 한 벌: xp 와 밭 수로 진행을 구분 */
const farm = (xp, at, plots = 3) => { const N = 9, tiles = []; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) tiles.push({ s: x >= 2 && x <= 6 && y >= 2 && y <= 6 ? "grass" : "locked" }); [[2, 2], [3, 2], [2, 3], [3, 3]].forEach(([x, y]) => { tiles[y * N + x].s = "house"; }); for (let i = 0; i < plots; i++) tiles[5 * N + 2 + i].s = "plot"; tiles[6 * N + 2] = { s: "crop", crop: { k: "carrot", t0: 1 } }; return { v: 1, tiles, house: 1, xp, harvest: { carrot: xp }, created: 1, seenIntro: true, seenGuide: 2, updatedAt: at }; };
const day = (n) => Date.now() - n * 864e5;
const local = (p, id) => p.evaluate((k) => JSON.parse(localStorage.getItem(k) || "null"), KEY(id));
const setLocal = (p, id, f) => p.evaluate(([k, f]) => localStorage.setItem(k, JSON.stringify(f)), [KEY(id), f]);
const login = (p, name) => p.evaluate(([n, w]) => OnOff.State.login(n + "@example.com", w).then((r) => { if (!r.ok) throw new Error(r.error); return OnOff.State.user.id; }), [name, PW]);
const reload = async (p) => { await p.reload(); await p.waitForFunction(() => window.OnOff && OnOff.State.user, null, { timeout: 20000 }); await sleep(300); };
const leave = async (p) => { await p.evaluate(() => { location.hash = "#games"; }); await sleep(400); };
const openFarm = async (p) => { await leave(p); await p.evaluate(() => { location.hash = "#play-farm"; }); await p.waitForSelector("#stage iframe"); const f = await (await p.$("#stage iframe")).contentFrame(); await f.waitForFunction(() => window.FARM && document.querySelector("#tok")); await sleep(500); return f; };
const bump = (f) => f.evaluate(() => { if (document.getElementById("intro").classList.contains("on")) document.getElementById("gClose").click(); FARM.act(2, 6); [...document.querySelectorAll("#pActs button")].find((b) => b.textContent.includes("수확하기")).click(); });   // 진짜 행동 한 번: 당근 수확(경험치 +2)
module.exports = { publish, server, put, login, reload, leave, day, PW, SITE, sleep };

if (require.main === module) (async () => {
  F.serve(SITE, null, PORT); const b = await F.browser();
  const dev = async () => { const p = await F.newPage(b); await F.open(p, PORT); return p; };   // 기기 한 대
  const run = async (n, count, fn) => { if (ONLY && !n.includes(ONLY)) return; await F.clear(); await publish("new"); const ps = []; for (let i = 0; i < count; i++) ps.push(await dev()); try { await fn(...ps); } catch (e) { t(n + ": 끝까지 진행", false, String(e).slice(0, 600)); if (ps[0]) await ps[0].screenshot({ path: SHOTS + "/fail_sync.png" }).catch(() => {}); } t(n + ": 화면 오류 없음", ps.every((p) => !p.errs.length), ps.map((p) => p.errs)); for (const p of ps) await p.context().close(); };
  try {
    /* ---------- 재현: 고치기 전 코드에서는 FAIL ---------- */
    await run("재현 1 밀려난 로그아웃", 2, async (A, B) => {
      const id = await F.reg(A, "kick", false); await setLocal(A, id, farm(50, day(3))); await login(B, "kick"); await A.waitForFunction(() => !OnOff.State.user, null, { timeout: 15000 }); await sleep(1500);
      const l = await local(A, id), s = await server(id, "farm"); t("재현 1: 다른 기기에서 로그인해도 이 기기에만 있던 농장이 남아 있음(기기나 계정에)", (l && l.xp === 50) || (s && s.xp === 50), { l: l && l.xp, s: s && s.xp }); });
    await run("재현 2 직접 로그아웃", 1, async (A) => {
      const id = await F.reg(A, "out", false); await setLocal(A, id, farm(50, day(3))); await A.evaluate(() => OnOff.State.logout()); await sleep(1500);
      const l = await local(A, id), s = await server(id, "farm"); t("재현 2: 로그아웃해도 올리지 못한 농장이 남아 있음", (l && l.xp === 50) || (s && s.xp === 50), { l: l && l.xp, s: s && s.xp }); });
    await run("재현 3 열기만 해도 올라감", 1, async (A) => {
      const id = await F.reg(A, "open", false); await setLocal(A, id, farm(50, day(3))); await openFarm(A); await sleep(3500); const s = await server(id, "farm"); t("재현 3: 농장을 열기만 해도 계정에 올라감", s && s.xp === 50, s && s.xp); });
    await run("재현 4 덜 진행한 기록이 덮음", 1, async (A) => {
      const id = await F.reg(A, "over", false); await put(id, "farm", farm(4, day(0))); await setLocal(A, id, farm(50, day(3))); await reload(A);
      await A.evaluate(() => { location.hash = "#play-farm"; }); await sleep(2500); const fr = await A.$("#stage iframe"); if (fr) { const f = await fr.contentFrame(); await bump(f); await sleep(3500); }
      const l = await local(A, id), bak = await A.evaluate((i) => localStorage.getItem("onoff-backup:" + i + ":farm"), id); t("재현 4: 고르기 전에는 이 기기의 농장이 덮이지 않음", (l && l.xp === 50) || (bak && bak.includes('"xp":50')), { l: l && l.xp, asked: !fr }); });
    if (RULES.old) await run("재현 5 토큰", 1, async (A) => {
      await publish("old"); const id = await F.reg(A, "coin", false); await A.evaluate(() => OnOff.Wallet.fromGame("maze", "stage_end", { result: "clear", stage: 1 })); await sleep(3000); const a = await A.evaluate(() => OnOff.Wallet.balance()); await reload(A); const z = await A.evaluate(() => OnOff.Wallet.balance());
      console.log("INFO 재현 5: 11월 30일 규칙에서 토큰 " + a + "개를 얻고 새로고침하면 " + z + "개, 서버 기록 " + JSON.stringify(await server(id, "wallet"))); });
    /* ---------- 고친 뒤의 행동 ---------- */
    if (SITE === ROOT) {
    const asked = (p) => p.locator("dialog.sync-dlg").count().then((n) => n === 1), goFarm = async (p) => { await leave(p); await p.evaluate(() => { location.hash = "#play-farm"; }); }, pick = async (p, v) => { await p.check(`dialog.sync-dlg input[value="${v}"]`); await p.click('[data-s="ok"]'); await p.waitForSelector("#stage iframe"); await sleep(600); };
    const bak = (p, id) => p.evaluate((i) => JSON.parse(localStorage.getItem("onoff-backup:" + i + ":farm") || "[]").map((b) => [b.from, b.data.xp]), id), xp = async (id) => { const s = await server(id, "farm"); return s && s.xp; }, lx = async (p, id) => { const l = await local(p, id); return l && l.xp; };
    const inFarm = async (p) => (await (await p.$("#stage iframe")).contentFrame()).evaluate(() => FARM.state.xp);
    const split = async (p, name, dev, acc) => { const id = await F.reg(p, name, false); await put(id, "farm", farm(acc, day(0))); await setLocal(p, id, farm(dev, day(3), 6)); await reload(p); return id; };

    await run("고르기: 이 기기 것", 1, async (A) => {
      const id = await split(A, "pickdev", 50, 4); await sleep(2600); t("고르기: 홈페이지를 연 것만으로는 어느 쪽도 바뀌지 않음", (await xp(id)) === 4 && (await lx(A, id)) === 50);
      await goFarm(A); await A.waitForSelector("dialog.sync-dlg"); t("고르기: 게임을 열기 전에 여쭘(미리 고른 것 없음)", (await A.locator("#stage iframe").count()) === 0 && (await A.locator(".sync-dlg input:checked").count()) === 0);
      const x = await A.locator("dialog.sync-dlg").innerText(); t("고르기: 레벨·경험치·저장 시각이 보임", x.includes("레벨 3") && x.includes("레벨 1") && x.includes("더 많이 진행함") && (x.match(/오전|오후/g) || []).length === 2, x); await A.screenshot({ path: SHOTS + "/sync_pc.png" });
      await A.click('[data-s="ok"]'); t("고르기: 안 고르고 누르면 알려 줌", (await A.locator(".sync-dlg .err-msg").innerText()).includes("골라 주세요") && (await asked(A)));
      await pick(A, "up"); t("고르기: 고른 기록으로 게임이 열림", (await inFarm(A)) === 50); await sleep(3000); t("고르기: 이 기기 것이 계정 기록이 되고, 계정에 있던 것은 보관됨", (await xp(id)) === 50 && JSON.stringify(await bak(A, id)) === '[["account",4]]', await bak(A, id));
      await leave(A); await openFarm(A); t("고르기: 다시 열면 묻지 않음", !(await asked(A)) && (await inFarm(A)) === 50); await reload(A); await openFarm(A); t("고르기: 새로 고쳐도 묻지 않음", !(await asked(A)));
      await A.evaluate(() => { location.hash = "#mypage"; }); await A.waitForSelector("#sec-kept"); await A.locator("#sec-kept").screenshot({ path: SHOTS + "/sync_kept.png" }); await A.click("[data-kept]"); await sleep(3500); t("되돌리기: 보관한 기록이 계정 기록이 되고, 쓰던 기록이 대신 보관됨", (await xp(id)) === 4 && (await lx(A, id)) === 4 && JSON.stringify(await bak(A, id)) === '[["device",50]]', [await xp(id), await bak(A, id)]);
      await openFarm(A); t("되돌리기: 게임에 되돌린 기록이 나오고 묻지 않음", !(await asked(A)) && (await inFarm(A)) === 4); });
    await run("고르기: 계정 것", 1, async (A) => {
      const id = await split(A, "pickacc", 50, 4); await goFarm(A); await A.waitForSelector("dialog.sync-dlg"); await pick(A, "down"); await sleep(2600); t("고르기: 계정 것을 고르면 기기 것은 보관됨", (await inFarm(A)) === 4 && (await xp(id)) === 4 && (await lx(A, id)) === 4 && JSON.stringify(await bak(A, id)) === '[["device",50]]', await bak(A, id));
      await A.evaluate(() => OnOff.State.logout()); await sleep(1500); t("로그아웃: 확인된 농장은 지우고 보관한 기록은 남김", (await lx(A, id)) === null && (await bak(A, id)).length === 1); });
    await run("나중에 고르기", 1, async (A) => {
      const id = await split(A, "later", 50, 4); await goFarm(A); await A.waitForSelector("dialog.sync-dlg"); await A.click('[data-s="later"]'); await A.waitForSelector("#sync-again"); await sleep(2600); t("나중에: 아무것도 바뀌지 않고 게임도 열리지 않음", (await xp(id)) === 4 && (await lx(A, id)) === 50 && (await A.locator("#stage iframe").count()) === 0); await A.screenshot({ path: SHOTS + "/sync_later.png" });
      await A.click("#sync-again"); await A.waitForSelector("dialog.sync-dlg"); await A.keyboard.press("Escape"); await A.waitForSelector("#sync-again"); t("나중에: Esc 도 나중에 고르기", (await lx(A, id)) === 50);
      await A.evaluate(() => OnOff.State.logout()); await sleep(1500); t("나중에: 고르지 않고 로그아웃해도 기기 것이 남음", (await lx(A, id)) === 50); await login(A, "later"); await goFarm(A); await A.waitForSelector("dialog.sync-dlg"); t("나중에: 다시 로그인하면 또 여쭘", await asked(A)); });
    await run("두 기기를 번갈아", 2, async (A, B) => {
      const id = await F.reg(A, "turns", false); await setLocal(A, id, farm(0, day(0), 6)); let f = await openFarm(A); await bump(f); await sleep(3500); t("번갈아: 첫 기기의 기록이 올라감", (await xp(id)) === 2, await xp(id));
      for (let i = 0; i < 2; i++) for (const [p, q, n] of [[B, A, "B"], [A, B, "A"]]) { const was = await xp(id); await login(p, "turns"); await q.waitForFunction(() => !OnOff.State.user, null, { timeout: 15000 }); await sleep(800); t("번갈아 " + n + i + ": 밀려난 기기에는 확인된 농장이 남지 않음(공용 기기 보호)", (await lx(q, id)) === null); f = await openFarm(p); t("번갈아 " + n + i + ": 계정 기록으로 바로 이어지고 묻지 않음", !(await asked(p)) && (await inFarm(p)) === was, [await inFarm(p), was]); await f.evaluate(() => { const c = FARM.state.tiles.find((x) => x.s === "plot"); c.s = "crop"; c.crop = { k: "carrot", t0: 1 }; const i = FARM.state.tiles.indexOf(c); FARM.act(i % 9, Math.floor(i / 9)); [...document.querySelectorAll("#pActs button")].find((b) => b.textContent.includes("수확하기")).click(); }); await sleep(3500); t("번갈아 " + n + i + ": 이어서 저장됨", (await xp(id)) === was + 2, [await xp(id), was]); } });
    await run("세 기기", 3, async (A, B, C) => {
      const id = await F.reg(A, "three", false); for (const [p, n] of [[B, 20], [C, 70]]) await setLocal(p, id, farm(n, day(5), n / 10)); await setLocal(A, id, farm(50, day(3))); await openFarm(A); await sleep(3500); t("세 기기: 첫 기기 것이 계정 기록이 됨", (await xp(id)) === 50);
      await login(B, "three"); await goFarm(B); await B.waitForSelector("dialog.sync-dlg"); await pick(B, "down"); await sleep(2600); t("세 기기: 둘째는 계정 것을 고름, 자기 것은 보관", (await xp(id)) === 50 && JSON.stringify(await bak(B, id)) === '[["device",20]]');
      await login(C, "three"); await sleep(2600); t("세 기기: 나중에 나온 셋째 기록이 저절로 덮지 않음", (await xp(id)) === 50 && (await lx(C, id)) === 70); await goFarm(C); await C.waitForSelector("dialog.sync-dlg"); await pick(C, "up"); await sleep(3000); t("세 기기: 셋째 것을 고르면 계정 기록이 되고 앞의 것은 보관", (await xp(id)) === 70 && JSON.stringify(await bak(C, id)) === '[["account",50]]');
      await login(A, "three"); await openFarm(A); t("세 기기: 첫 기기는 묻지 않고 새 계정 기록으로 이어짐", !(await asked(A)) && (await inFarm(A)) === 70); await login(B, "three"); await openFarm(B); t("세 기기: 둘째도 묻지 않음", !(await asked(B)) && (await inFarm(B)) === 70); });
    await run("하는 도중 다른 기기가 저장", 1, async (A) => {
      const id = await F.reg(A, "mid", false); await setLocal(A, id, farm(50, day(3))); const f = await openFarm(A); await sleep(3200); await put(id, "farm", farm(90, day(0))); await bump(f); await sleep(3500);
      t("도중: 그사이 올라온 기록을 덮지 않음", (await xp(id)) === 90 && (await lx(A, id)) === 52, [await xp(id), await lx(A, id)]); await A.evaluate(() => OnOff.State.logout()); await sleep(1500); t("도중: 못 올린 기록은 로그아웃해도 남음", (await lx(A, id)) === 52); await login(A, "mid"); await goFarm(A); await A.waitForSelector("dialog.sync-dlg"); await pick(A, "up"); await sleep(3000); t("도중: 다시 열면 고를 수 있음", (await xp(id)) === 52 && JSON.stringify(await bak(A, id)) === '[["account",90]]'); });
    await run("열어 둔 채 다시 로그인", 1, async (A) => {
      const id = await F.reg(A, "stale", false); await setLocal(A, id, farm(50, day(3))); const f = await openFarm(A); await sleep(3200); await put(id, "farm", farm(90, day(0))); await login(A, "stale"); await sleep(800); await bump(f); await sleep(3500); t("낡은 창: 새로 읽은 계정 기록을 덮지 않음", (await xp(id)) === 90 && (await lx(A, id)) === 52, [await xp(id), await lx(A, id)]);
      await goFarm(A); await A.waitForSelector("dialog.sync-dlg"); await pick(A, "down"); await sleep(2600); t("낡은 창: 다시 열면 고르고, 하던 기록은 보관", (await inFarm(A)) === 90 && (await xp(id)) === 90 && JSON.stringify(await bak(A, id)) === '[["device",52]]'); await bump(await (await A.$("#stage iframe")).contentFrame()); await sleep(3200); t("낡은 창: 고른 뒤에는 다시 저장됨", (await xp(id)) === 92); });
    await run("인터넷이 끊김", 1, async (A) => {
      const id = await F.reg(A, "off", false); await setLocal(A, id, farm(50, day(3))); let f = await openFarm(A); await sleep(3200); await A.context().setOffline(true); await bump(f); await sleep(3000); t("끊김: 기기에는 남음", (await lx(A, id)) === 52 && (await xp(id)) === 50); await A.context().setOffline(false); await sleep(15000); await A.evaluate(() => OnOff.State.flushGameData()); await sleep(2500); t("끊김: 다시 연결되면 올라감", (await xp(id)) === 52, await xp(id));
      await A.context().setOffline(true); await A.evaluate(() => { const i = document.querySelector("#stage iframe").contentWindow, c = i.FARM.state.tiles.find((x) => x.s === "plot"); c.s = "crop"; c.crop = { k: "carrot", t0: 1 }; }); await f.evaluate(() => { const i = FARM.state.tiles.findIndex((x) => x.s === "crop"); FARM.act(i % 9, Math.floor(i / 9)); [...document.querySelectorAll("#pActs button")].find((b) => b.textContent.includes("수확하기")).click(); }); await sleep(3000); await put(id, "farm", farm(99, day(0))); await A.context().setOffline(false); await sleep(15000); await A.evaluate(() => OnOff.State.flushGameData()); await sleep(2500);
      t("끊김: 끊긴 사이 다른 기기가 저장했으면 덮지 않음", (await xp(id)) === 99 && (await lx(A, id)) === 54, [await xp(id), await lx(A, id)]); });
    await run("홈페이지 열기", 1, async (A) => {
      const id = await F.reg(A, "home", false); await setLocal(A, id, farm(50, day(3))); await reload(A); await sleep(3000); t("홈페이지: 기기에만 있던 농장이 열기만 해도 올라감", (await xp(id)) === 50);
      await A.evaluate((k) => localStorage.removeItem(k), KEY(id)); await reload(A); await openFarm(A); t("홈페이지: 기기 기록이 없어도 계정 기록을 가져옴", (await inFarm(A)) === 50); });
    await run("로그아웃 정리", 1, async (A) => {
      const id = await F.reg(A, "clean", false), k = (g) => "onoff." + (g === "maul" ? "maul" : "mindfulmaze") + ".v1@" + id + ":" + g, set = (g, at) => A.evaluate(([key, v]) => localStorage.setItem(key, JSON.stringify(v)), [k(g), { breaths: 5, totals: { tries: 3 }, updatedAt: at }]), has = (g) => A.evaluate((key) => !!localStorage.getItem(key), k(g));
      await put(id, "maul", { breaths: 5, updatedAt: 1000 }); await reload(A); await set("maul", 1000); await set("maze", 1000); await A.evaluate(() => localStorage.setItem("onoff-ack:" + OnOff.State.user.id + ":farm", "1")); await A.evaluate(() => OnOff.State.logout()); await sleep(1500);
      t("로그아웃: 확인된 마율 기록은 지우고, 못 올린 미로 기록은 남김", !(await has("maul")) && (await has("maze"))); t("로그아웃: 안내 확인 표시는 지움", await A.evaluate((i) => !localStorage.getItem("onoff-ack:" + i + ":farm"), id));
      await login(A, "clean"); await A.evaluate(() => OnOff.State.setGameData("maze", { totals: { tries: 3 }, updatedAt: 1000 })); await A.evaluate(() => OnOff.State.logout()); await sleep(2000); t("로그아웃: 마저 올린 뒤에는 지움", !(await has("maze")) && (await server(id, "maze")).updatedAt === 1000); });
    await run("탈퇴", 1, async (A) => {
      const id = await split(A, "gone", 50, 4); await goFarm(A); await A.waitForSelector("dialog.sync-dlg"); await pick(A, "up"); await sleep(2600); const r = await A.evaluate((w) => OnOff.State.deleteAccount(w), PW); await sleep(500); t("탈퇴: 보관한 기록과 표시까지 모두 지움", r.ok && (await A.evaluate((i) => Object.keys(localStorage).filter((k) => k.includes(i)), id)).length === 0, [r, await A.evaluate((i) => Object.keys(localStorage).filter((k) => k.includes(i)), id)]); });
    await run("체험", 1, async (A) => { await A.evaluate(() => OnOff.State.demoLogin()); const f = await openFarm(A); await bump(f).catch(() => {}); t("체험: 묻지 않고 열림", !(await asked(A))); await A.evaluate(() => OnOff.State.logout()); await sleep(500); t("체험: 로그아웃하면 기기에서 지움", (await A.evaluate(() => Object.keys(localStorage).filter((k) => k.includes("@demo:")).length)) === 0); });
    if (RULES.old) await run("서버가 저장을 거절", 1, async (A) => { await publish("old"); const id = await F.reg(A, "deny", false); await setLocal(A, id, farm(50, day(3))); const f = await openFarm(A); await bump(f); await sleep(3500); await A.evaluate(() => OnOff.State.logout()); await sleep(1500); t("거절: 올리지 못했으면 로그아웃해도 남음", (await lx(A, id)) === 52 && (await xp(id)) === null); });
    await run("토큰", 1, async (A) => {
      const id = await F.reg(A, "coin2", false), earn = () => A.evaluate(() => OnOff.Wallet.fromGame("maze", "stage_end", { result: "clear", stage: 1 })); await earn(); await earn(); await sleep(2800); await reload(A); t("토큰: 이제 새로고침해도 남음", (await A.evaluate(() => OnOff.Wallet.balance())) === 2);
      await put(id, "wallet", { balance: 30, earnedTotal: 30, spentTotal: 0, day: "", today: {}, log: [] }); await earn(); await sleep(3000); t("토큰: 그사이 늘어난 계정 지갑을 덮지 않음", (await server(id, "wallet")).balance === 30 && (await A.evaluate(() => OnOff.Wallet.balance())) === 30); await earn(); await sleep(2800); t("토큰: 그 위에 이어서 쌓임", (await server(id, "wallet")).balance === 31); });
    await run("민감정보 철회가 겹침", 1, async (A) => {
      const id = await F.reg(A, "mind", false); await A.evaluate(() => OnOff.State.setConsent("sensitive", true)); const S1 = (lv) => ({ keys: { "autelia.save": { level: lv, mind: { checkins: [{ t: "x", scale: "PSS", score: 9 }] } } }, updatedAt: lv }); await A.evaluate((d) => OnOff.State.setGameData("autelia", d), S1(3)); await sleep(2800); await put(id, "autelia", S1(9));
      const r = await A.evaluate(() => OnOff.State.setConsent("sensitive", false)); const s = await server(id, "autelia"); t("민감정보 철회: 다른 기기가 저장한 진행은 두고 마음 기록만 지움", r.ok && !r.eraseFailed && s.keys["autelia.save"].level === 9 && !JSON.stringify(s).includes("PSS"), [r, s]); });
    await run("휴대폰", 0, async () => { const p = await F.newPage(b, { viewport: { width: 390, height: 780 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }); await F.open(p, PORT); await split(p, "phone", 50, 4); await goFarm(p); await p.waitForSelector("dialog.sync-dlg"); t("휴대폰: 창이 가로로 넘치지 않음", await p.evaluate(() => { const d = document.querySelector(".sync-dlg"); return d.scrollWidth <= d.clientWidth && d.getBoundingClientRect().right <= innerWidth; })); await p.screenshot({ path: SHOTS + "/sync_phone.png" }); await p.context().close(); });
    }
  } finally { await b.close(); }
  console.log(process.exitCode ? "실패 있음" : "모두 통과"); process.exit(process.exitCode || 0);
})().catch((e) => { console.error(e); process.exit(1); });
