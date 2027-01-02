/* 이용 기록 흐름 시험: 진짜 브라우저 + 내 컴퓨터 안의 가짜 서버(Firebase 에뮬레이터). 실제 서버에는 아무것도 보내지 않습니다(127.0.0.1 밖으로 나가는 요청은 모두 막음).
   준비: usage_rules.js 와 같은 폴더에서 firebase emulators:start --project onandoffdb (auth 9099, firestore 8085), npm i firebase@10.14.1, playwright, 크로미움
   실행: NODE_PATH=… FB10=<firebase@10.14.1 이 있는 node_modules> CHROME=<크로미움 경로> node tools/tests/usage_flow.js */
const fs = require("fs"), path = require("path"), http = require("http");
const { chromium } = require("playwright");
const ROOT = path.join(__dirname, "../.."), FB10 = process.env.FB10, SHOTS = process.env.SHOTS || "/tmp/usage-shots"; fs.mkdirSync(SHOTS, { recursive: true });
const FS = "http://127.0.0.1:8085/v1/projects/onandoffdb/databases/(default)/documents", OWN = { Authorization: "Bearer owner", "Content-Type": "application/json" };
const DAY = 864e5, KST = 9 * 36e5, ymd = (n) => new Date(Date.now() + KST + n * DAY).toISOString().slice(0, 10), mid = (n) => Math.floor((Date.now() + KST) / DAY) * DAY - KST - n * DAY;
let bad = 0; const t = (n, ok, d) => { console.log((ok ? "PASS " : "FAIL ") + n + (ok ? "" : " :: " + JSON.stringify(d))); if (!ok) { bad++; process.exitCode = 1; } };
const MIME = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css", ".json": "application/json", ".webmanifest": "application/json", ".svg": "image/svg+xml", ".webp": "image/webp", ".png": "image/png", ".woff2": "font/woff2", ".mp3": "audio/mpeg" };
const serve = (root, plan, port) => http.createServer((q, r) => {
  let p = decodeURIComponent(q.url.split("?")[0]); if (p.endsWith("/")) p += "index.html"; const f = path.join(root, p);
  if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  let b = fs.readFileSync(f);
  if (p === "/index.html") b = String(b).replace("connect-src 'self'", "connect-src 'self' http://127.0.0.1:*");
  if (p === "/js/cloud.js") b = String(b).replace("db = firebase.firestore();", "db = firebase.firestore(); auth.useEmulator('http://127.0.0.1:9099', { disableWarnings: true }); db.useEmulator('127.0.0.1', 8085);");
  if (p === "/js/cloud.js") b = b.replace('gateApp = firebase.initializeApp(cfg.config, "id-gate");', "{ gateApp = firebase.initializeApp(cfg.config, 'id-gate'); gateApp.auth().useEmulator('http://127.0.0.1:9099', { disableWarnings: true }); gateApp.firestore().useEmulator('127.0.0.1', 8085); }");
  if (p === "/js/cloud.js") b = b.replace('joinApp = firebase.initializeApp(cfg.config, "join");', "joinApp = firebase.initializeApp(cfg.config, 'join'); joinApp.auth().useEmulator('http://127.0.0.1:9099', { disableWarnings: true }); joinApp.firestore().useEmulator('127.0.0.1', 8085);");
  if (p === "/js/join.js" && plan && plan.join) { const src = String(b); b = src.replace('const START = "";', 'const START = "' + plan.join + '";'); if (b === src) throw new Error("START 를 찾지 못함"); }   // 새 가입을 켠 상태(join_flow.js)
  if (p === "/js/usage.js" && plan !== "shipped") { const src = String(b); b = src.replace(/const PLAN = \{[^}]*\};/, "const PLAN = " + JSON.stringify(plan || { notice: "", start: "" }) + ";"); if (b === src) throw new Error("PLAN 을 찾지 못함"); }   // plan 이 없으면 꺼진 상태, "shipped"면 파일에 적힌 날짜 그대로
  r.writeHead(200, { "Content-Type": MIME[path.extname(f)] || "application/octet-stream", "Cache-Control": "no-store" }); r.end(b);
}).listen(port, "127.0.0.1");
const val = (v) => (v.integerValue != null ? +v.integerValue : v.booleanValue != null ? v.booleanValue : v.timestampValue ? Date.parse(v.timestampValue) : v.stringValue);
async function list(col) { const r = await (await fetch(FS + "/" + col + "?pageSize=300", { headers: OWN })).json(); return (r.documents || []).map((d) => Object.assign({ _id: d.name.split("/").pop() }, Object.fromEntries(Object.entries(d.fields).map(([k, v]) => [k, val(v)])))); }
const enc = (o) => ({ fields: Object.fromEntries(Object.entries(o).map(([k, v]) => [k, k === "d" ? { timestampValue: new Date(v).toISOString() } : typeof v === "number" ? { integerValue: v } : typeof v === "boolean" ? { booleanValue: v } : { stringValue: v }])) });
const put = (p, o) => fetch(FS + "/" + p, { method: "PATCH", headers: OWN, body: JSON.stringify(enc(o)) });
const clear = async () => { await fetch("http://127.0.0.1:8085/emulator/v1/projects/onandoffdb/databases/(default)/documents", { method: "DELETE" }); await fetch("http://127.0.0.1:9099/emulator/v1/projects/onandoffdb/accounts", { method: "DELETE", headers: OWN }); };
module.exports = { serve, list, put, clear, ymd, mid, t, SHOTS, ROOT, DAY };

async function browser() { return chromium.launch({ executablePath: process.env.CHROME || undefined, args: ["--no-sandbox", "--disable-gpu", "--mute-audio"] }); }
async function newPage(b, opt) {
  const c = await b.newContext(Object.assign({ viewport: { width: 1280, height: 860 }, locale: "ko-KR", timezoneId: "Asia/Seoul" }, opt)), out = []; const p = await c.newPage(); p.setDefaultTimeout(40000);
  await c.route("**/*", (r) => { const u = r.request().url(), m = /gstatic\.com\/firebasejs\/10\.14\.1\/(.+)$/.exec(u); if (m) return r.fulfill({ path: path.join(FB10, "firebase", m[1]), contentType: "text/javascript", headers: { "Access-Control-Allow-Origin": "*" } }); if (/^(http:\/\/127\.0\.0\.1|data:|blob:)/.test(u)) return r.continue(); out.push(u); return r.abort(); });
  p.errs = []; p.on("pageerror", (e) => p.errs.push(String(e))); p.out = out; return p;
}
const open = async (p, port, hash) => { await p.goto("http://127.0.0.1:" + port + "/index.html#" + (hash || "home")); await p.waitForFunction(() => window.OnOff && OnOff.App && document.querySelector(".site-header")); };
const reg = (p, name, research) => p.evaluate(([n, r]) => OnOff.State.register({ email: n + "@example.com", name: n, gender: "", goals: [], goalsFree: "", consents: { terms: "x", privacy: "x", research: r ? new Date().toLocaleDateString("ko-KR", { timeZone: "Asia/Seoul" }) : "", sensitive: "" } }, "abcd1234").then((x) => { if (!x.ok) throw new Error(x.error); return OnOff.State.user.id; }), [name, research]);
// 시행일 전에 가입한 회원으로 만듦(서버에 적힌 가입일을 앞당김)
const joinedLongAgo = async (name) => { const r = await (await fetch(FS + "/users?pageSize=300", { headers: OWN })).json(), d = r.documents.find((x) => x.fields.name.stringValue === name); await fetch("http://127.0.0.1:8085/v1/" + d.name + "?updateMask.fieldPaths=joined", { method: "PATCH", headers: OWN, body: JSON.stringify({ fields: { joined: { stringValue: "2026. 11. 30." } } }) }); };
module.exports.joinedLongAgo = joinedLongAgo;
module.exports.browser = browser; module.exports.newPage = newPage; module.exports.open = open; module.exports.reg = reg;
/* 게임을 열고 실제 게임 창에서 이야기 상태와 사건을 만들어 봄 */
async function play(p, script) {
  await p.evaluate(() => { location.hash = "#play-autelia"; }); await p.waitForSelector("#stage iframe");
  const f = await (await p.$("#stage iframe")).contentFrame(); await f.waitForFunction(() => window.AU && AU.main && AU.main.platform && AU.Telemetry && AU.G && AU.G.S, null, { timeout: 40000 });
  await f.waitForTimeout(400); if (script) await f.evaluate(script); await f.waitForTimeout(300);
}
const leave = async (p) => { await p.evaluate(() => { location.hash = "#games"; }); await p.waitForTimeout(900); };
const story = () => {   // 1막 4장까지 받은 상태에서 두 번 쓰러지고 아지트로 이동
  const S = AU.G.S; AU.main.running = true; if (AU.Prologue) AU.Prologue.on = false;
  AU.CHAPTERS.filter((c) => c.act === 1).forEach((c) => c.ids.slice(0, c.ch === 4 ? 2 : 99).forEach((i) => { S.quests[i] = { state: c.ch === 4 ? "active" : "done", prog: [] }; }));
  S.map = "hide_lab"; AU.Telemetry.send("died", {}); AU.Telemetry.send("died", {}); AU.Telemetry.send("map_enter", { to: "hide_lab" }); AU.Telemetry.send("mission", { mission: "m_a1", state: "done", satisfaction: 5 }); AU.Telemetry.send("dialogue_choice", { choice: "비밀 선택" });
};
if (require.main === module) (async () => {
  await clear(); serve(ROOT, null, 8811); serve(ROOT, { notice: ymd(-9), start: ymd(-1) }, 8812); serve(ROOT, { notice: ymd(-1), start: ymd(7) }, 8813);
  const b = await browser();
  try {
    const run = async (label, port, fn, opt) => { const p = await newPage(b, opt); try { await open(p, port); await fn(p); t(label + ": 화면 오류 없음", !p.errs.length, p.errs); t(label + ": 바깥 서버로 나간 요청 없음", !p.out.length, p.out); } catch (e) { t(label, false, String(e).slice(0, 400)); } await p.context().close(); };
    // 1) 꺼진 상태(배포되는 그대로)
    await run("꺼짐", 8811, async (p) => { await reg(p, "off1", false); await play(p, story); await leave(p);
      t("꺼짐: 아무것도 기록하지 않음", (await list("usage")).length === 0, await list("usage")); t("꺼짐: 기기에도 코드 없음", await p.evaluate(() => !Object.keys(localStorage).some((k) => k.startsWith("onoff-usage"))));
      await p.evaluate(() => { location.hash = "#mypage"; }); t("꺼짐: 마이페이지에 새 항목 없음", !(await p.locator("#main").innerText()).includes("이용 기록 끄기")); });
    // 2) 알림만(시행 전)
    await run("알림", 8813, async (p) => { t("알림: 안내 띠가 보임", await p.locator("#usage-bar").isVisible()); await reg(p, "wait1", false); await play(p, story); await leave(p); t("알림: 시행 전에는 기록하지 않음", (await list("usage")).length === 0);
      await p.evaluate(() => { location.hash = "#privacy"; }); const x = await p.locator("#main").innerText(); t("알림: 처리방침은 옛 문구 + 전후 비교표", x.includes("처리방침·약관 변경 안내") && x.includes("본인만 읽을 수 있는 별도 문서") && !x.includes("[공개 전에 채움]") && x.includes("연락처: 추후 게시") && x.includes("관리자도 기록을 고치거나 지울 수 없습니다") && (await p.locator(".usage-diff tbody tr").count()) >= 20, x.slice(0, 200)); await p.screenshot({ path: SHOTS + "/privacy_notice.png" });
      await p.click('[data-usage="close"]'); await p.reload(); await p.waitForSelector(".site-header"); t("알림: 닫으면 다시 안 나옴", (await p.locator("#usage-bar").count()) === 0); });
    // 3) 켜짐: 미동의 계정
    let plainId = "";
    await run("미동의", 8812, async (p) => { plainId = await reg(p, "plain1", false); await play(p, story); await leave(p);
      const d = await list("usage"), x = d[0] || {}; t("미동의: 문서 하나", d.length === 1, d); t("미동의: 막·장, 장소, 쓰러짐", x.p === "1-4" && x.l === "hide_lab" && x.f === "hide_lab:2", x);
      t("미동의: 정해진 13칸만", Object.keys(x).filter((k) => k !== "_id").sort().join() === "a,c,d,f,g,h,l,m,p,r,t,v,z", Object.keys(x)); t("미동의: 날짜는 0시로", x.d === mid(0), x.d); t("미동의: 게임 버전", /^\d+$/.test(x.r), x.r);
      const raw = JSON.stringify(d); t("미동의: 계정 번호·이름·이메일·미션·선택이 들어가지 않음", ![plainId, "plain1", "example", "m_a1", "비밀"].some((s) => raw.includes(s)), raw); t("미동의: 연구 기록은 없음", (await list("users/" + plainId + "/events")).length === 0);
      await play(p, story); await leave(p); const d2 = await list("usage"); t("미동의: 두 번째 회기도 같은 코드", d2.length === 2 && d2[0].c === d2[1].c, d2);
      await p.evaluate((id) => { const k = "onoff-usage:" + id, v = JSON.parse(localStorage.getItem(k)); v.made -= 31 * 864e5; localStorage.setItem(k, JSON.stringify(v)); }, plainId); await play(p); await leave(p); const d3 = await list("usage"), cs = new Set(d3.map((y) => y.c)); t("미동의: 30일이 지나면 새 코드, '전에 하던 사람' 표시", cs.size === 2 && d3.some((y) => y.a), d3);
      await p.evaluate(() => { location.hash = "#mypage"; }); await p.locator("#usage-off").scrollIntoViewIfNeeded(); await p.screenshot({ path: SHOTS + "/mypage_on.png" });
      await p.click("#usage-off"); await p.waitForSelector("#usage-on"); t("끄기: 이 기기에서 남긴 기록이 모두 지워짐", (await list("usage")).length === 0); await play(p, story); await leave(p); t("끄기: 그 뒤로 기록 없음", (await list("usage")).length === 0);
      await p.evaluate(() => { location.hash = "#mypage"; }); await p.click("#usage-on"); await p.waitForSelector("#usage-off"); await play(p, story); await leave(p); t("다시 켜기: 다시 기록", (await list("usage")).length === 1);
      const r = await p.evaluate(() => OnOff.State.deleteAccount()); t("탈퇴: 기록까지 지워짐", r.ok && (await list("usage")).length === 0, r); });
    // 4) 켜짐: 연구 동의 / 체험 / 관리자 / 로그아웃
    await run("연구 동의", 8812, async (p) => { const id = await reg(p, "res1", true); await play(p, story); await leave(p); await p.waitForTimeout(1500); await p.evaluate(() => OnOff.State.flushEvents()); t("연구 동의: 이용 기록은 없음", (await list("usage")).length === 0); t("연구 동의: 연구 기록은 예전처럼 남음", (await list("users/" + id + "/events")).length > 3); });
    // 활동 평점과 이야기 속 선택: 민감정보와 연구에 모두 동의한 계정만 연구 자료로 보냄(스위치와 상관없음)
    const mindEv = async (p, name, both) => { const id = await reg(p, name, true); if (both) await p.evaluate(() => OnOff.State.setConsent("sensitive", true)); await p.evaluate(() => { const S = OnOff.State; S.addEvent("autelia", "dialogue_choice", { quest: "q", choice: "why" }, "s"); S.addEvent("autelia", "mission", { mission: "m_a1", state: "completed", efficacy: 4, satisfaction: 5, challenge: 3 }, "s"); }); await p.evaluate(() => OnOff.State.flushEvents()); return (await (await fetch(FS + "/users/" + id + "/events?pageSize=50", { headers: OWN })).text()).replace(/\s+/g, ""); };
    await run("연구만 동의(시행 뒤)", 8812, async (p) => { const x = await mindEv(p, "mind1", false); t("연구만 동의: 평점과 선택은 보내지 않고 활동 상태만 보냄", x.includes("m_a1") && !/dialogue_choice|efficacy|satisfaction|challenge/.test(x), x);
      await p.evaluate(() => { location.hash = "#mypage"; }); const y = await p.locator("#main").textContent(); t("시행 뒤: 동의 화면에 평점과 선택이 적혀 있음", y.includes("평점·기분·소감·메모") && y.includes("이야기를 이어 가는 데만") && !y.includes("감정·마음과 관련된 게임 속 선택"));
      await p.evaluate(() => { location.hash = "#privacy"; }); const z = await p.locator("#main").innerText(); t("시행 뒤: 처리방침 1항과 5항도 같은 내용", z.includes("마음 상태를 짐작하는 데 쓰지 않습니다") && z.includes("이야기 속에서 고른 선택은 이야기를 이어 가는 데만 씁니다")); });
    await run("둘 다 동의(시행 뒤)", 8812, async (p) => { const x = await mindEv(p, "mind2", true); t("둘 다 동의: 평점과 선택도 보냄", /dialogue_choice/.test(x) && /satisfaction/.test(x) && /efficacy/.test(x), x); });
    await run("연구만 동의(꺼짐)", 8811, async (p) => { const x = await mindEv(p, "mind3", false); t("꺼짐: 연구만 동의하면 평점과 선택은 보내지 않음", x.includes("m_a1") && !/dialogue_choice|efficacy|satisfaction|challenge/.test(x), x);
      await p.evaluate(() => { location.hash = "#mypage"; }); t("꺼짐: 동의 문구도 지금 그대로", (await p.locator("#main").textContent()).includes("감정·마음과 관련된 게임 속 선택")); });
    await run("체험", 8812, async (p) => { await p.evaluate(() => OnOff.State.demoLogin()); await play(p, story); await leave(p); t("체험: 기록 없음", (await list("usage")).length === 0); });
    await run("로그아웃", 8812, async (p) => { await p.evaluate(() => { location.hash = "#play-autelia"; }); await p.waitForTimeout(700); t("로그아웃: 로그인 화면으로 가고 기록 없음", (await p.evaluate(() => location.hash)) === "#login" && (await list("usage")).length === 0); await p.evaluate(() => { location.hash = "#signup"; }); await p.waitForTimeout(300); t("가입: 기록 안내가 있음", (await p.locator("#main").innerHTML()).includes("동의와 별도로 기록하는 정보")); });
    await run("관리자", 8812, async (p) => { const id = await reg(p, "boss1", false); await put("admins/" + id, { ok: true }); await p.reload(); await p.waitForFunction(() => OnOff.State.user && OnOff.State.user.admin); await play(p, story); await leave(p); t("관리자: 기록 없음", (await list("usage")).length === 0); });
    // 5) 갑자기 닫기
    await run("갑자기 닫기", 8812, async (p) => { await reg(p, "quit1", false); await play(p, story); await p.goto("about:blank"); await new Promise((r) => setTimeout(r, 800)); const d = await list("usage"); t("갑자기 닫기: 시작 기록은 이미 남아 있음", d.length === 1, d); await open(p, 8812); await p.waitForFunction(() => OnOff.State.user); await p.waitForTimeout(1200); const x = (await list("usage"))[0]; t("갑자기 닫기: 다시 오면 마지막 상태를 보냄", x.p === "1-4", x); });
  } finally { await b.close(); }
  console.log(bad ? bad + "개 실패" : "모두 통과"); process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
