/* 마음 기록(마음 점검 점수·메모, 활동 소감, 쉼 기록, 기분 메모)이 민감정보 동의에 따라 서버로 가는지·기기에 남는지 시험.
   가짜 서버 하나를 두 기기(브라우저 두 개)가 함께 씀. 실제 서버에는 닿지 않음.
   실행(저장소 맨 위에서): python3 -m http.server 8800 & NODE_PATH=/opt/npm-tools/node_modules node games/autelia/tests/mind_consent.js */
const { chromium } = require("playwright");
const SITE = "http://localhost:" + (process.env.SITE_PORT || "8800"), NS = ":onoff:uid-test:autelia", sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let bad = 0; const t = (n, ok, d) => { console.log((ok ? "PASS " : "FAIL ") + n + (ok ? "" : " :: " + String(JSON.stringify(d)).slice(0, 900))); if (!ok) bad++; };
const srv = { consents: {}, data: {}, writes: 0 };   // 가짜 서버
const MOCK = `window.OnOff=window.OnOff||{};(function(){const no=()=>Promise.resolve();
OnOff.Cloud={enabled:true,ready:Promise.resolve(),bind(f){window.__load().then((x)=>f({id:'uid-test',demo:false,admin:false,name:'시험',email:'',gender:'',adult:true,goals:[],consents:x.consents},{},x.data))},setSave:no,addEvents:(u,e)=>Promise.resolve(e.map((x)=>x.id)),logout:no,isAdmin:()=>Promise.resolve(false),
setGameData:(u,g,d)=>window.__put(g,JSON.stringify(d)),hash:(s)=>{let h=5381;for(let i=0;i<s.length;i++)h=(h*33^s.charCodeAt(i))>>>0;return h.toString(36)+s.length},knowsGameData:()=>true,acceptGameData(){},getGameData:(u,g)=>window.__load().then((x)=>x.data[g]||null),setConsent:(u,i,on)=>window.__consent(i,on)}})();`;
async function device(b) {
  const ctx = await b.newContext({ viewport: { width: 1400, height: 900 } }), p = await ctx.newPage(); p.errs = []; p.on("pageerror", (e) => p.errs.push(e.message));
  await ctx.exposeBinding("__load", () => JSON.parse(JSON.stringify({ consents: srv.consents, data: srv.data })));
  await ctx.exposeBinding("__put", (s, g, d) => { srv.data[g] = JSON.parse(d); srv.writes++; });
  await ctx.exposeBinding("__consent", (s, i, on) => { srv.consents[i] = on ? "2026-12-30" : ""; return srv.consents[i]; });
  await ctx.route(/gstatic\.com/, (r) => r.abort()); await ctx.route("**/js/cloud.js*", (r) => r.fulfill({ contentType: "text/javascript", body: MOCK })); await ctx.route("**/js/firebase-config.js*", (r) => r.fulfill({ contentType: "text/javascript", body: "window.ONOFF_FIREBASE={enabled:false};" }));
  p.ctx = ctx; return p;
}
async function visit(p, hash) { await p.goto("about:blank"); await p.goto(SITE + "/#" + hash); await p.waitForFunction(() => window.OnOff && OnOff.State && OnOff.State.user); }
async function game(p) { await visit(p, "play-autelia"); await p.waitForSelector("#stage iframe"); const f = await (await p.$("#stage iframe")).contentFrame(); await f.waitForFunction(() => window.AU && AU.main && AU.main.platform && AU.G && AU.G.S && document.querySelector("#btn-start"), null, { timeout: 60000 }); return f; }
const settle = () => sleep(4300);   // 게임 1.5초 + 플랫폼 2초 모아 보내기
const local = (p, slot) => p.evaluate(([k]) => JSON.parse(localStorage.getItem(k) || "null"), ["autelia.save" + (slot > 1 ? "." + slot : "") + NS]);
const SECRET = /비밀\d+|"scale":"(PSS|PERMA)"|"satisfaction":[1-5]/;
// 게임의 실제 기능으로 모든 종류의 마음 기록을 남김
const write = (n) => {
  const G = AU.G, S = G.S; AU.main.running = true; S.flags.missionsUnlocked = true; if (S.prologue) S.prologue.state = "COMPLETED"; S.profile.name = "렬이"; G.initMissions();
  const st = S.missions.states, ids = Object.keys(st), take = (f) => { const m = AU.MISSIONS.find((m) => st[m.id] && !["done", "skipped"].includes(st[m.id].state) && !m.__u && f(m)); m.__u = 1; if (st[m.id].state === "locked") st[m.id].state = "available"; if (st[m.id].state === "available") G.setMissionState(m.id, "accept"); return m; };
  const fb = { challenge: 3, meaning: 4, satisfaction: 5, efficacy: 4, mood: "비밀1" + n, note: "비밀2" + n };
  const a = take((m) => AU.MissionEvidence.kind(m) === "record" && (m.span || 1) === 1); if (!G.setMissionState(a.id, "done", fb, { method: "record", text: "비밀3" + n })) throw Error("done");
  const c = take((m) => (m.span || 1) >= 7); G.midCheck(c.id, "비밀4" + n); G.dailyCheck(c.id, "비밀5" + n); G.missionFailNote(c.id, "비밀6" + n); st[c.id].goal = "비밀7" + n; G.setReofferNote(c.id, "비밀8" + n);
  const rid = AU.REST_MISSIONS[0].id; if (!S.skills.unlocked.length) S.skills.unlocked.push(AU.skillsForLevel(9, S.job)[0]);   // 쉼 활동은 첫 스킬을 배운 뒤에 열림
  if (!G.doRestMission(rid, { feeling: "calm", note: "비밀9" + n, did: "비밀10" + n })) throw Error("rest");
  S.memos = Object.assign(S.memos || {}, { pro_a: "비밀11" + n }); (S.mind.deathNotes = S.mind.deathNotes || []).push({ t: new Date().toISOString(), text: "비밀12" + n });
  S.mind.checkins.push({ t: new Date().toISOString(), scale: "PSS", score: 21, max: 40, sub: "S" + n, memo: "비밀13" + n, source: "survey" }); S.level = 3; S.silver = 500 + n; G.save("test"); return { a: a.id, c: c.id, rid };
};
const slotTo = async (p, n) => { const f = await (await p.$("#stage iframe")).contentFrame(); await f.evaluate((n) => { AU.Store.set("autelia.active", n); }, n); await settle(); return game(p); };
const count = (s) => new Set(JSON.stringify(s).match(/비밀\d+/g) || []).size;
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: ["--no-sandbox", "--mute-audio"] });
  try {
    const A = await device(b); let f = await game(A), ids = await f.evaluate(write, 1);
    f = await slotTo(A, 2); await f.evaluate(write, 2); f = await slotTo(A, 3); await f.evaluate(write, 3); f = await slotTo(A, 1); await settle();
    let up = srv.data.autelia; t("미동의: 세 칸 모두 서버에 진행은 있음", up && [1, 2, 3].every((n) => { const s = up.keys["autelia.save" + (n > 1 ? "." + n : "")]; return s && s.silver === 500 + n && s.missions.log.length >= 2 && s.missions.log.some((e) => e.state === "done") && s.rest.log.length === 1; }), up && [1, 2, 3].map((n) => { const s = up.keys["autelia.save" + (n > 1 ? "." + n : "")]; return s && [s.silver, s.missions.log.map((e) => e.state), s.rest.log.length]; }));
    t("미동의: 서버에 마음 기록이 하나도 없음", !SECRET.test(JSON.stringify(srv.data)), JSON.stringify(srv.data).match(SECRET));
    for (const n of [1, 2, 3]) { const s = await local(A, n); t("미동의: 기기 " + n + "번 칸에는 13가지가 모두 있음", count(s) === 13 && s.mind.checkins.length === 1, [count(s), s.mind]); }
    t("미동의: 화면 문장은 '이 기기에만'", await f.evaluate(() => !AU.main.keepsMind() && AU.main.noteWhere().includes("이 기기에만")));
    const book = async (p) => { await visit(p, "space-autelia"); await p.click("#house-book"); await p.waitForFunction(() => !document.querySelector(".bk-pages").innerText.includes("펼치는 중")); let o = ""; for (let i = 0; i < 12; i++) { o += await p.locator(".bk-pages").innerText(); await p.locator(".bk-next").click({ timeout: 1500 }).catch(() => {}); await sleep(700); } return o; };

    // 다른 기기: 진행은 이어지고 마음 기록은 없음. 거기서 더 하고 돌아와도 첫 기기의 글이 남음
    const B = await device(b); let g = await game(B); const s0 = await local(B, 1); t("다른 기기: 진행만 이어짐", s0 && s0.silver === 501 && count(s0) === 0 && s0.mind.checkins.length === 0, s0 && [s0.silver, count(s0)]);
    await g.evaluate(() => { AU.main.running = true; AU.G.S.silver = 900; AU.G.S.mind.checkins.push({ t: new Date().toISOString(), scale: "PERMA", score: 7, sub: "B1", memo: "비밀20" }); AU.G.save("test"); }); await settle();
    t("다른 기기에서 저장해도 서버에 마음 기록 없음", srv.data.autelia.keys["autelia.save"].silver === 900 && !SECRET.test(JSON.stringify(srv.data)));
    await g.evaluate(() => { for (const j of ["missions", "record", "rest", "pro", "log"]) { AU.UI.tab.j = j; AU.UI.tab.jg = "real"; if (AU.UI.anyOpen()) AU.UI.renderWin(); else AU.UI.open("journal"); } }); t("다른 기기: 모험일지가 오류 없이 열림", !B.errs.length, B.errs);
    let bk = await book(A); t("첫 기기의 마음기록 책: 더 최근 서버 진행에 이 기기의 글을 합쳐 보여 줌", ["비밀21", "비밀91", "비밀131"].every((x) => bk.includes(x)), bk.slice(0, 600)); bk = await book(B); t("다른 기기의 마음기록 책: 첫 기기의 글은 없음", !/비밀(21|91|131)/.test(bk), bk.slice(0, 600));
    f = await game(A); for (const n of [1, 2, 3]) { const s = await local(A, n); t("돌아온 기기 " + n + "번 칸: 새 진행 + 글 13가지 그대로", count(s) === 13 && s.silver === (n === 1 ? 900 : 500 + n) && s.mind.checkins.length === 1, [count(s), s.silver, s.mind.checkins.length]); }
    t("게임 안 상태에도 글이 남음", await f.evaluate((ids) => { const S = AU.G.S; return S.missions.log.some((e) => e.id === ids.a && e.reflection && e.reflection.note === "비밀21") && S.missions.states[ids.c].goal === "비밀71" && S.rest.log[0].note === "비밀91" && S.memos.pro_a === "비밀111"; }, ids));

    // 예전 코드가 올려 둔 서버 기록(마음 기록 포함): 새 기기에서 열면 기기에 받아 두고 서버에서는 빠짐
    const full = await local(A, 1); srv.data.autelia = { keys: { "autelia.save": full, "autelia.save.2": await local(A, 2), "autelia.save.3": await local(A, 3), "autelia.active": 1, "autelia.settings": null, "autelia.introSeen": true }, updatedAt: Date.now() + 1000 };
    const C = await device(b); f = await game(C); t("예전 서버 기록: 새 기기에 받아 둠", count(await local(C, 1)) === 13 && count(await local(C, 2)) === 13);
    await f.evaluate(() => { AU.main.running = true; AU.G.save("start"); }); await settle(); t("예전 서버 기록: 다음 저장 때 두 칸 모두 서버에서 빠짐", !SECRET.test(JSON.stringify(srv.data)) && srv.data.autelia.keys["autelia.save.2"].silver === 502, JSON.stringify(srv.data).match(SECRET));
    t("예전 서버 기록: 기기에는 그대로", count(await local(C, 1)) === 13);
    // 이 기기 기록이 더 최근인 경우에도, 서버에만 있던 글은 받아 둔 뒤 올림
    { const s = JSON.parse(JSON.stringify(srv.data.autelia)); s.keys["autelia.save"].memos = { pro_z: "비밀30" }; s.updatedAt = 1; srv.data.autelia = s; f = await game(C); await settle(); t("기기가 더 최근: 서버에만 있던 글을 받아 두고 서버에서는 뺌", (await local(C, 1)).memos.pro_z === "비밀30" && !SECRET.test(JSON.stringify(srv.data)), [(await local(C, 1)).memos]); }

    await visit(B, "games"); await visit(C, "games"); await settle();   // 실제로는 다른 기기에서 로그인하면 먼저 열어 둔 기기는 로그아웃됨
    // 나중에 동의 → 이 기기의 글이 계정에, 다른 기기에서도 보임. 철회 → 서버에서 바로 지움, 기기에는 남음
    await visit(A, "mypage"); t("마이페이지: 동의 전 안내", (await A.locator("#sec-consent").innerText()).includes("적은 기기에만 저장됩니다")); await A.click("#sensitive-on"); await A.waitForSelector("#sensitive-off");
    f = await game(A); t("동의: 화면 문장이 바뀜", await f.evaluate(() => AU.main.keepsMind() && AU.main.noteWhere().includes("내 계정에도")));
    await f.evaluate(() => { AU.main.running = true; AU.G.save("start"); }); await settle(); up = srv.data.autelia.keys; t("동의: 세 칸의 글이 서버에 저장됨", count(up["autelia.save"]) === 13 && count(up["autelia.save.2"]) === 13 && count(up["autelia.save.3"]) === 13, [count(up["autelia.save"]), count(up["autelia.save.2"])]);
    await visit(A, "games"); await settle(); const D = await device(b);   // 한 번에 한 기기에서만 로그인되므로 A의 게임을 먼저 닫음
     g = await game(D); t("동의: 새 기기에서도 글이 보임", count(await local(D, 1)) === 13);
    await g.evaluate(() => { AU.main.running = true; AU.G.S.memos.pro_a = ""; AU.G.save("memo"); }); await settle(); await visit(D, "games"); await settle(); f = await game(A); t("동의: 다른 기기에서 지운 메모는 되살아나지 않음", (await local(A, 1)).memos.pro_a === "", (await local(A, 1)).memos);
    await f.evaluate(() => { AU.main.running = true; AU.G.save("x"); }); await settle(); await visit(A, "mypage"); const w = srv.writes; await A.click("#sensitive-off"); await A.waitForSelector("#sensitive-on");
    t("철회: 서버의 마음 기록이 바로 지워짐", srv.writes === w + 1 && !SECRET.test(JSON.stringify(srv.data)) && srv.data.autelia.keys["autelia.save"].silver === 900, [srv.writes - w, JSON.stringify(srv.data).match(SECRET)]); t("철회: 기기의 글은 남음", count(await local(A, 1)) === 12 && count(await local(A, 2)) === 13);
    f = await game(A); await f.evaluate(() => { AU.main.running = true; AU.G.save("x"); }); await settle(); t("철회 뒤 게임을 해도 서버로 가지 않음", !SECRET.test(JSON.stringify(srv.data)));

    // 빼는 규칙 파일을 읽지 못한 경우: 서버로 아무것도 보내지 않고, 지웠다고 말하지도 않음
    { srv.consents = { sensitive: "2026-12-30" }; const keep = JSON.stringify(srv.data = { autelia: { keys: { "autelia.save": full, "autelia.active": 1 }, updatedAt: 5 } }), E = await device(b); await E.ctx.route("**/private_save.js*", (r) => r.abort());
      await visit(E, "mypage"); const w2 = srv.writes; await E.click("#sensitive-off"); await E.waitForSelector("#sensitive-on"); await sleep(400); const said = await E.evaluate(() => document.body.innerText); await sleep(2600);
      t("규칙 파일 없음: 철회해도 서버로 아무것도 보내지 않음", srv.writes === w2 && JSON.stringify(srv.data) === keep && !srv.consents.sensitive, [srv.writes - w2]);
      t("규칙 파일 없음: 지웠다고 말하지 않음", said.includes("서버 기록은 다음에 게임을 할 때 지웁니다") && !said.includes("마음 기록을 지웠습니다"), said.slice(-300));
      await E.evaluate((d) => OnOff.State.setGameData("autelia", d), { keys: { "autelia.save": full }, updatedAt: 9 }); await sleep(2600); t("규칙 파일 없음: 미동의 계정의 게임 저장도 보내지 않음", srv.writes === w2);
      await E.ctx.unroute("**/private_save.js*"); const h = await game(E); await h.evaluate(() => { AU.main.running = true; AU.G.save("x"); }); await settle(); t("규칙 파일이 돌아오면 다음 저장 때 서버에서 지워짐", srv.writes > w2 && !SECRET.test(JSON.stringify(srv.data)) && count(await local(E, 1)) === 13); await E.ctx.close(); }

    // 합치기 규칙
    const u = await A.evaluate(() => { const P = OnOffPrivate, base = (o) => Object.assign({ journal: [{ t: "2026-12-01" }], mind: { checkins: [] }, missions: { log: [], states: {} }, rest: { log: [] } }, o), out = {};
      out.other = P.merge(base({ journal: [{ t: "2026-12-20" }] }), base({ memos: { a: "x" }, mind: { checkins: [{ sub: "1", t: "a" }] } }));
      out.twice = P.merge(base({ rest: { log: [{ t: "d", id: "r", note: null }, { t: "d", id: "r", note: null }] } }), base({ rest: { log: [{ t: "d", id: "r", note: "하나" }, { t: "d", id: "r", note: "둘" }] } })).rest.log.map((x) => x.note);
      out.restart = P.merge(base({ missions: { log: [], states: { m: { startDate: "2", mid: { t: "2", text: P.MARK } } } } }), base({ missions: { log: [], states: { m: { startDate: "1", mid: { t: "1", text: "옛것" } } } } })).missions.states.m.mid.text === P.MARK;
      out.odd = [null, 1, "x", [], {}, { mind: 3, missions: [], rest: null, memos: 1 }].map((x) => { try { P.strip({ keys: { "autelia.save": x } }); P.merge(x, base({ memos: { a: 1 } })); P.merge(base({}), x); return 1; } catch (e) { return String(e); } }); return out; });
    t("다른 캐릭터에는 메모를 옮기지 않고 마음 점검만 합침", !u.other.memos && u.other.mind.checkins.length === 1, u.other); t("같은 날 두 번 한 활동도 순서대로", u.twice.join() === "하나,둘", u.twice); t("새로 시작한 기간에는 옛 기록을 옮기지 않음", u.restart); t("이상한 저장도 오류 없음", u.odd.every((x) => x === 1), u.odd);
    t("화면 오류 없음", ![A, B, C, D].some((p) => p.errs.length), [A, B, C, D].map((p) => p.errs));
  } catch (e) { console.log("FAIL", e); bad++; } finally { await b.close(); }
  console.log(bad ? bad + "개 실패" : "모두 통과"); process.exit(bad ? 1 : 0);
})();
