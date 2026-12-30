/* 연구 자료(행동 기록)로 보내는 사건에서 이야기 속 선택과 활동 평점이 두 동의(연구 활용 + 민감정보)가 모두 있을 때만 나가는지 시험.
   진짜 게임을 플랫폼 안에서 열고, 가짜 서버로 보낸 것을 모두 받아 봄. 실제 서버에는 닿지 않음.
   실행(저장소 맨 위에서): python3 -m http.server 8800 & NODE_PATH=/opt/npm-tools/node_modules node games/autelia/tests/research_events.js */
const { chromium } = require("playwright");
const SITE = "http://localhost:" + (process.env.SITE_PORT || "8800"), sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let bad = 0; const t = (n, ok, d) => { console.log((ok ? "PASS " : "FAIL ") + n + (ok ? "" : " :: " + String(JSON.stringify(d)).slice(0, 900))); if (!ok) bad++; };
const MOCK = `window.OnOff=window.OnOff||{};(function(){const no=()=>Promise.resolve();
OnOff.Cloud={enabled:true,ready:Promise.resolve(),bind(f){window.__load().then((x)=>f({id:'uid-ev',demo:false,admin:false,name:'시험',email:'',gender:'',adult:true,goals:[],consents:x},{},{}))},setSave:no,logout:no,isAdmin:()=>Promise.resolve(false),setGameData:no,
addEvents:(u,e)=>window.__events(JSON.stringify(e)).then(()=>e.map((x)=>x.id)),setConsent:(u,i,on)=>window.__consent(i,on)}})();`;
async function person(b, consents, norule) {
  const ctx = await b.newContext({ viewport: { width: 1400, height: 900 } }), p = await ctx.newPage(); p.sent = []; p.errs = []; p.consents = consents; p.on("pageerror", (e) => p.errs.push(e.message));
  await ctx.exposeBinding("__load", () => p.consents); await ctx.exposeBinding("__events", (s, e) => { p.sent.push(...JSON.parse(e)); }); await ctx.exposeBinding("__consent", (s, i, on) => (p.consents[i] = on ? "2026-12-30" : ""));
  await ctx.route(/gstatic\.com/, (r) => r.abort()); await ctx.route("**/js/cloud.js*", (r) => r.fulfill({ contentType: "text/javascript", body: MOCK })); await ctx.route("**/js/firebase-config.js*", (r) => r.fulfill({ contentType: "text/javascript", body: "window.ONOFF_FIREBASE={enabled:false};" }));
  if (norule) await ctx.route((u) => u.pathname === "/games/autelia/js/private_save.js", (r) => r.abort());
  p.ctx = ctx; return p;
}
const visit = async (p, hash) => { await p.goto("about:blank"); await p.goto(SITE + "/#" + hash); await p.waitForFunction(() => window.OnOff && OnOff.State && OnOff.State.user); };
const flush = async (p) => { await p.evaluate(() => OnOff.State.flushEvents()); await sleep(300); };
const queue = (p) => p.evaluate(() => JSON.parse(localStorage.getItem("onoff-evq:uid-ev") || "[]"));
// 게임이 보내는 사건을 모두 한 번 이상 일으킴
const act = () => {
  const G = AU.G, S = G.S, Ev = AU.Ev; AU.main.running = true; S.flags.missionsUnlocked = true; if (S.prologue) S.prologue.state = "COMPLETED"; G.initMissions();
  Ev.emit("levelup", { level: 4 }); Ev.emit("jobchange", { job: "mage" }); Ev.emit("questStart", { id: "q_a1" }); Ev.emit("dead"); Ev.emit("mapchange", { id: "porto" }); Ev.emit("fatigue", { delta: 3, to: 9, source: "skill" }); Ev.emit("awaken", {});
  const st = S.missions.states, next = () => { const m = AU.MISSIONS.find((m) => !m.__u && (m.span || 1) === 1 && AU.MissionEvidence.kind(m) === "record" && !["done", "skipped"].includes(st[m.id].state)); m.__u = 1; if (st[m.id].state === "locked") st[m.id].state = "available"; if (st[m.id].state === "available" && !G.setMissionState(m.id, "accept")) throw Error("accept"); return m.id; };
  const fb = { challenge: 3, meaning: 4, satisfaction: 5, efficacy: 4, mood: "비밀기분", note: "비밀글" }, a = next(), c = next();
  if (!G.setMissionState(a, "attempt") || !G.setMissionState(a, "partial", fb, { method: "record", text: "비밀인증" }) || !G.setMissionState(a, "retry") || !G.setMissionState(a, "done", fb, { method: "record", text: "비밀인증" }) || !G.setMissionState(c, "skip")) throw Error("mission");
  if (!S.skills.unlocked.length) S.skills.unlocked.push(AU.skillsForLevel(9, S.job)[0]); if (!G.doRestMission(AU.REST_MISSIONS[0].id, { feeling: "calm", note: "비밀쉼", did: "비밀쉼2" })) throw Error("rest");
  const qid = Object.keys(AU.QUESTS).find((q) => AU.QUESTS[q].objectives.some((o) => o.kind === "choice")), i = AU.QUESTS[qid].objectives.findIndex((o) => o.kind === "choice"), o = AU.QUESTS[qid].objectives[i];
  S.quests[qid] = { state: "active", prog: AU.QUESTS[qid].objectives.map(() => 0) }; if (!G.applyChoice(qid, i, (o.options || AU.QUESTS[qid].choice.options)[0])) throw Error("choice");
  S.quests[qid] = { state: "ready", prog: AU.QUESTS[qid].objectives.map(() => 1) }; if (!G.turnIn(qid)) throw Error("turnIn");
  AU.Telemetry.send("prologue_scene", { scene: 1, of: 9 }); AU.Telemetry.send("prologue_done", {});
  return { a, c, qid };
};
const others = (p) => p.evaluate(() => { const S = OnOff.State; S.addEvent("maul", "tab_visit", { tab: "bubble", dwell_ms: 9000, bubbles_added: 2, text_len_mean: 17 }, "s"); S.addEvent("maze", "stage_end", { stage: 2, result: "clear" }, "s"); S.addEvent("farm", "farm_cook", { dish: "soup" }, "s"); });
const play = async (p) => { await visit(p, "play-autelia"); await p.waitForSelector("#stage iframe"); const f = await (await p.$("#stage iframe")).contentFrame(); await f.waitForFunction(() => window.AU && AU.main && AU.main.platform && AU.G && AU.G.S && AU.Telemetry && document.querySelector("#btn-start"), null, { timeout: 60000 }); const r = await f.evaluate(act); await sleep(300); await others(p); return r; };
const PLAIN = ["level_up", "job_change", "quest_start", "died", "map_enter", "fatigue", "awaken", "quest_done", "rest", "mission", "prologue_scene", "prologue_done"], RATING = ["efficacy", "satisfaction", "challenge"];
const types = (x) => new Set(x.filter((e) => e.game === "autelia").map((e) => e.type)), mission = (x) => x.filter((e) => e.type === "mission");
const clean = (x) => !x.some((e) => e.type === "dialogue_choice" || "choice" in e.data || RATING.some((k) => k in e.data)) && !JSON.stringify(x).includes("비밀");
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: ["--no-sandbox", "--mute-audio"] }), D = "2026-12-30";
  try {
    // 1) 연구만 동의
    const A = await person(b, { terms: D, privacy: D, research: D, sensitive: "" }), r = await play(A); const q0 = await queue(A); await flush(A);
    t("연구만: 기기에 모아 두는 단계에서도 선택과 평점이 없음", q0.length > 10 && clean(q0), q0); t("연구만: 이야기 속 선택은 보내지 않음", !types(A.sent).has("dialogue_choice"), [...types(A.sent)]);
    for (const k of RATING) t("연구만: 활동 평점 " + k + " 없음", mission(A.sent).length >= 6 && !A.sent.some((e) => k in e.data), mission(A.sent));
    t("연구만: 활동 상태는 그대로(수락·시도·일부·다시·완료·건너뜀)", ["accept", "attempt", "partial", "retry", "done", "skip"].every((s) => mission(A.sent).some((e) => e.data.state === s)) && mission(A.sent).some((e) => e.data.mission === r.a && e.data.state === "done" && e.data.evidence === true && "level" in e.data), mission(A.sent));
    for (const k of PLAIN) t("연구만: " + k + " 는 그대로 보냄", types(A.sent).has(k), [...types(A.sent)]);
    t("연구만: 다른 게임 기록은 그대로", ["tab_visit", "stage_end", "farm_cook", "session_start"].every((k) => A.sent.some((e) => e.type === k)), A.sent.map((e) => e.type)); t("걱정 글의 평균 길이는 보내지 않고 나머지 수치만 보냄", A.sent.some((e) => e.type === "tab_visit" && e.data.bubbles_added === 2) && !JSON.stringify(A.sent).includes("text_len")); t("연구만: 직접 쓴 글은 어디에도 없음", clean(A.sent));
    // 2) 둘 다 동의
    const B = await person(b, { terms: D, privacy: D, research: D, sensitive: D }); await play(B); await flush(B); const done = mission(B.sent).find((e) => e.data.state === "done"), ch = B.sent.find((e) => e.type === "dialogue_choice");
    t("둘 다: 이야기 속 선택을 보냄", ch && ch.data.choice && ch.data.quest, ch); t("둘 다: 평점 세 가지를 보냄", done && done.data.efficacy === 4 && done.data.satisfaction === 5 && done.data.challenge === 3, done); t("둘 다: 걱정 글의 평균 길이는 없음", B.sent.some((e) => e.type === "tab_visit") && !JSON.stringify(B.sent).includes("text_len")); t("둘 다: 직접 쓴 글은 없음", !JSON.stringify(B.sent).includes("비밀")); t("둘 다: 나머지 사건도 같음", PLAIN.every((k) => types(B.sent).has(k)));
    // 3) 둘 다 동의했다가 민감정보만 철회: 아직 보내지 않고 모아 둔 것에서도 뺌
    await play(B); const n = B.sent.length, q1 = await queue(B); t("철회 전: 모아 둔 것에 선택과 평점이 있음", q1.length && !clean(q1)); await B.evaluate(() => OnOff.State.setConsent("sensitive", false)); await flush(B); const late = B.sent.slice(n);
    t("민감정보만 철회: 모아 둔 선택과 평점은 보내지 않음", late.length > 10 && clean(late) && mission(late).length > 3, late.length); t("민감정보만 철회: 기기에도 남지 않음", (await queue(B)).length === 0);
    // 4) 나중에 동의: 그 뒤의 것만 보냄
    await A.evaluate(() => OnOff.State.setConsent("sensitive", true)); await flush(A); t("나중에 동의: 전의 선택과 평점이 뒤늦게 가지 않음", clean(A.sent)); const m = A.sent.length; await play(A); await flush(A); t("나중에 동의: 그 뒤로는 보냄", !clean(A.sent.slice(m)) && types(A.sent.slice(m)).has("dialogue_choice"));
    // 5) 연구에 동의하지 않음(민감정보만 동의, 둘 다 미동의)
    for (const [name, sens] of [["민감정보만 동의", D], ["둘 다 미동의", ""]]) { const C = await person(b, { terms: D, privacy: D, research: "", sensitive: sens }); await play(C); await flush(C); t(name + ": 아무것도 보내지 않음", C.sent.length === 0 && (await queue(C)).length === 0, C.sent); await C.ctx.close(); }
    // 6) 예전 코드가 기기에 모아 둔 것 + 빼는 규칙 파일을 읽지 못한 경우
    const old = [{ id: "o1", game: "autelia", type: "dialogue_choice", t: 1, sid: "s", data: { quest: "q", choice: "why" } }, { id: "o2", game: "autelia", type: "mission", t: 1, sid: "s", data: { mission: "m", state: "done", efficacy: 4, satisfaction: 5, challenge: 3, mood_new: 2 } }, { id: "o3", game: "maul", type: "tab_visit", t: 1, sid: "s", data: { tab: "zen", text_len_mean: 12 } }];
    const seed = (p) => p.evaluate((x) => { localStorage.setItem("onoff-evq:uid-ev", JSON.stringify(x)); }, old), only = { terms: D, privacy: D, research: D, sensitive: "" };
    const E = await person(b, Object.assign({}, only)); await visit(E, "games"); await seed(E); await flush(E); t("예전 코드가 모아 둔 것: 선택과 평점, 글 길이를 빼고 보냄", !JSON.stringify(E.sent).includes("text_len") && E.sent.map((e) => e.id).join() === "o2,o3" && JSON.stringify(E.sent[0].data) === '{"mission":"m","state":"done"}' && !(await queue(E)).length, E.sent);
    const F = await person(b, Object.assign({}, only), true); await visit(F, "games"); await seed(F); await F.evaluate(() => OnOff.State.addEvent("autelia", "level_up", { to: 2 }, "s")); await flush(F); t("규칙 파일 없음: 아우텔리아 사건은 보내지 않고 다른 게임만 보냄", F.sent.map((e) => e.id).join() === "o3", F.sent);
    t("화면 오류 없음", ![A, B, E].some((p) => p.errs.length), [A, B, E].map((p) => p.errs));
  } catch (e) { console.log("FAIL", e); bad++; } finally { await b.close(); }
  console.log(bad ? bad + "개 실패" : "모두 통과"); process.exit(bad ? 1 : 0);
})();
