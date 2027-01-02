/* 홈페이지 1대1 문의 화면 시험(jsdom). 서버 대신 이 파일 안의 가짜 저장소를 씀: 실제 서버에는 닿지 않음. 서버 규칙은 tools/tests/inquiry_rules.js가 따로 시험합니다.
   실행: NODE_PATH=<jsdom이 있는 node_modules> node tests/site_inquiry.js   OUT=<폴더>를 주면 화면의 HTML을 남김 */
const fs = require("fs"), path = require("path"), { JSDOM, VirtualConsole } = require("jsdom");
const ROOT = path.join(__dirname, "..", "..", ".."), read = (f) => fs.readFileSync(path.join(ROOT, f), "utf8"), INDEX = read("index.html");
const FILES = [...INDEX.matchAll(/<script src="([^"]+)"/g)].map((m) => m[1].split("?")[0]).filter((f) => !/^https?:|guard\.js|boot\.js/.test(f));
let pass = 0, fail = 0; const ok = (name, v, more) => { if (v) pass++; else { fail++; console.log("실패:", name, more === undefined ? "" : more); } };
const wait = (ms) => new Promise((r) => setTimeout(r, ms || 15)), NOW = Date.parse("2027-02-10T12:00:00+09:00"), DAY = 864e5;
const no = (code) => Promise.reject(Object.assign(new Error(code), { code })), copy = (x) => JSON.parse(JSON.stringify(x));
function fake(db) {
  const run = (f) => { db.calls = (db.calls || 0) + 1; return db.fail ? no(db.fail) : Promise.resolve().then(f); };
  return { enabled: true, ready: Promise.resolve(), isAdmin: () => Promise.resolve(false),
    askMine: (uid) => run(() => copy(Object.fromEntries(Object.entries(db.rows).filter(([, r]) => r.uid === uid)))), askAll: () => run(() => copy(db.rows)),
    askSend: (uid, slot, d) => run(() => { if (db.last && NOW - db.last < 6e5) return no("permission-denied"); const id = uid + "_" + slot; db.rows[id] = { uid, slot, ...d, at: NOW, answer: "", answeredAt: 0, seen: false }; db.last = NOW; return id; }),
    askLast: () => Promise.resolve(db.last || 0), askAnswer: (id, a, first) => run(() => { if (!db.rows[id]) return no("permission-denied"); Object.assign(db.rows[id], { answer: a, seen: false }, first ? { answeredAt: NOW } : {}); }),
    askSeen: (id) => run(() => { db.rows[id].seen = true; }), askDrop: (id) => run(() => { delete db.rows[id]; }) };
}
const Q = (uid, slot, o) => ({ uid, slot, name: uid === "kim" ? "하늘" : "보리", kind: "game", title: "캐릭터를 잘못 지웠어요", body: "두 번째 칸의 캐릭터를 지웠는데\n되살릴 수 있을까요?", at: NOW - DAY, answer: "", answeredAt: 0, seen: false, ...o });
async function open({ hash = "#ask", db = { rows: {} }, user = { id: "kim", name: "하늘" }, start = "2027-02-01" } = {}) {
  const errors = [], vc = new VirtualConsole(); vc.on("jsdomError", (e) => { if (!/Not implemented/.test(e.message)) errors.push(e.message); });
  const dom = new JSDOM(INDEX.replace(/<script[^>]*><\/script>/g, ""), { url: "https://example.test/onoff/" + hash, runScripts: "outside-only", pretendToBeVisual: true, virtualConsole: vc }), w = dom.window;
  w.eval("(function () { const R = Date, T = " + NOW + "; Date = class extends R { constructor(...a) { if (a.length) super(...a); else super(T); } static now() { return T; } }; })();");
  w.matchMedia = () => ({ matches: false, addEventListener() {}, addListener() {} }); w.scrollTo = () => {};
  for (const f of FILES) { w.eval(read(f)); if (f === "js/cloud.js") w.OnOff.Cloud = new Proxy(fake(db), { get: (t, k) => (k in t ? t[k] : () => Promise.resolve()) }); }
  w.OnOff.Inquiry.START = start; if (user) w.OnOff.State._fromCloud({ consents: {}, goals: [], ...user }, {}, {});
  w.OnOff.App.start(); await wait();
  const $ = (s) => w.document.querySelector(s), $$ = (s) => [...w.document.querySelectorAll(s)];
  const to = async (h) => { w.location.hash = h; await wait(); };
  const click = async (s) => { const el = typeof s === "string" ? $(s) : s; if (!el) throw new Error("없음: " + s); el.dispatchEvent(new w.MouseEvent("click", { bubbles: true, cancelable: true })); if (el.tagName === "A") w.location.hash = el.getAttribute("href"); await wait(); };
  const type = (s, v) => { const el = $(s); if (!el) throw new Error("없음: " + s); if (el.type === "radio") el.checked = true; else el.value = v; el.dispatchEvent(new w.Event("input", { bubbles: true })); };
  const submit = async () => { $(".ask-form").dispatchEvent(new w.Event("submit", { bubbles: true, cancelable: true })); await wait(30); };
  const save = (name) => { if (process.env.OUT) { $$("input").forEach((x) => { x.setAttribute("value", x.value); if (x.checked) x.setAttribute("checked", ""); else x.removeAttribute("checked"); }); $$("textarea").forEach((x) => { x.textContent = x.value; }); fs.writeFileSync(path.join(process.env.OUT, name + ".html"), "<body>" + w.document.body.innerHTML + "</body>"); } };
  return { w, $, $$, to, click, type, submit, save, db, errors, text: () => $("#main").textContent };
}
const BOSS = { id: "boss", name: "관리자", admin: true };

(async () => {
  // 여는 날 전: 어디에도 보이지 않음
  ok("파일의 여는 날은 아직 비어 있음", /const START = "";/.test(read("js/inquiry.js")));
  let p = await open({ start: "" }); ok("여는 날이 없으면 화면이 없고 서버에 묻지 않음", /준비 중/.test(p.text()) && !p.$('.site-footer a[href="#ask"]') && !p.db.calls);
  await p.to("#help"); ok("여는 날이 없으면 고객센터에도 단추 없음", !p.$('.fq-ask [data-to="ask"]'));
  p = await open({ start: "2027-02-11" }); ok("하루 전에도 없음", /준비 중/.test(p.text())); p = await open({ start: "2027-02-10" }); ok("그날부터 열림", !!p.$('a[href="#ask-new"]') && !!p.$('.site-footer a[href="#ask"]'));
  // 로그인
  p = await open({ user: null }); ok("로그인하지 않으면 로그인 화면으로", p.w.location.hash === "#login" && p.w.OnOff.State.pending === "ask" && !p.db.calls);
  p = await open({ user: { id: "d", name: "체험", demo: true } }); ok("체험 계정은 쓸 수 없고 이메일을 안내", /체험 계정으로는/.test(p.text()) && !!p.$('#main a[href="#contact"]') && !p.db.calls);
  await p.to("#ask-new"); ok("체험 계정은 쓰기 화면도 없음", !p.$(".ask-form"));
  p = await open({ user: { id: "v", name: "새회원", needVerify: true } }); ok("메일 확인 전에는 확인 화면으로", p.w.location.hash === "#verify");

  // 쓰기
  let db = { rows: { lee_0: Q("lee", 0, { title: "남의 글" }) } }; p = await open({ db }); ok("처음에는 비어 있음(남의 글은 안 보임)", /아직 쓴 문의가 없습니다/.test(p.text()) && !/남의 글/.test(p.text()));
  await p.click('a[href="#ask-new"]'); ok("쓰기 화면의 안내", /비밀번호, 주민등록번호, 건강/.test(p.text()) && /109/.test(p.text()) && /메일은 가지 않습니다/.test(p.text()));
  await p.submit(); ok("빈 글은 보내지 않고 첫 칸으로", p.$$(".field.invalid").length === 3 && p.w.document.activeElement.name === "ask-kind" && !db.rows.kim_0);
  p.type('input[value="game"]'); p.type("#ask-title", "  <img src=x onerror=alert(1)>  "); p.type("#ask-body", "첫 줄\n둘째 줄"); ok("적으면 안내가 사라지고 글자 수가 바뀜", !p.$(".field.invalid") && p.$('[data-count="body"]').textContent === "8 / 2000자"); p.save("ask-new");
  await p.to("#help"); await p.to("#ask-new"); ok("다른 화면에 다녀와도 쓰던 글이 남음", p.$("#ask-body").value === "첫 줄\n둘째 줄" && p.$('input[value="game"]').checked);
  db.fail = "unavailable"; await p.submit(); ok("보내지 못하면 글을 남기고 알려 줌", /보내지 못했습니다/.test(p.$("[data-ask-msg]").textContent) && p.$("#ask-body").value.length === 8 && !p.$('button[type="submit"]').disabled); db.fail = "";
  await p.submit(); ok("보내면 그 글로", p.w.location.hash === "#ask-kim_0" && db.rows.kim_0.title === "<img src=x onerror=alert(1)>" && db.rows.kim_0.name === "하늘" && /답변 대기/.test(p.text()));
  ok("글에 적은 태그는 글자로만 보임", !p.$("#main img") && p.$("#main h1").textContent === "<img src=x onerror=alert(1)>");
  await p.to("#ask-new"); ok("보낸 뒤에는 빈 칸", p.$("#ask-body").value === ""); p.type('input[value="etc"]'); p.type("#ask-title", "또"); p.type("#ask-body", "또"); await p.submit(); ok("10분 안에는 까닭을 알려 줌", /10분에 한 번/.test(p.text()) && /10분 뒤에/.test(p.$("[data-ask-msg]").textContent) && p.$("#ask-title").value === "또");
  await p.to("#ask-lee_0"); ok("남의 글 주소로는 볼 수 없음", /찾으시는 문의가 없습니다/.test(p.text()) && !/남의 글/.test(p.text()));
  // 열 개
  db = { rows: Object.fromEntries(Array.from({ length: 10 }, (_, i) => ["kim_" + i, Q("kim", i)])) }; p = await open({ db, hash: "#ask-new" }); ok("열 개면 지우라고 안내", /10개까지/.test(p.text()) && !p.$(".ask-form"));
  await p.to("#ask-kim_4"); await p.click('[data-ask="ask-drop"]'); ok("지우기 전에 물음", !!p.$(".nt-ask") && !!db.rows.kim_4); await p.click('[data-ask="keep"]'); ok("그대로 두기", !p.$(".nt-ask") && !!db.rows.kim_4);
  await p.click('[data-ask="ask-drop"]'); await p.click('[data-ask="drop"]'); ok("지우면 목록으로", p.w.location.hash === "#ask" && !db.rows.kim_4 && p.$$(".ask-rows li").length === 9);
  await p.to("#ask-new"); p.type('input[value="etc"]'); p.type("#ask-title", "빈자리"); p.type("#ask-body", "빈자리"); await p.submit(); ok("지운 자리에 씀", db.rows.kim_4 && db.rows.kim_4.title === "빈자리");

  // 답 보기
  db = { rows: { kim_0: Q("kim", 0, { answer: "답입니다.\n감사합니다.", answeredAt: NOW - 36e5 }), kim_1: Q("kim", 1, { kind: "save", title: "다른 기기에서 농장이 안 보여요", at: NOW - 2 * DAY }), kim_2: Q("kim", 2, { kind: "account", title: "이메일을 바꾸고 싶어요", at: NOW - 5 * DAY, answer: "네", answeredAt: NOW - 4 * DAY, seen: true }) } };
  p = await open({ db, hash: "#home" }); ok("새 답변이 있으면 위쪽에 한 줄", /새 답변/.test(p.$(".ask-bar").textContent) && p.$(".ask-bar a").getAttribute("href") === "#ask-kim_0"); p.save("ask-bar");
  await p.to("#ask"); ok("목록의 표시", p.$$(".ask-s").map((x) => x.textContent).join() === "새 답변,답변 대기,답변 완료"); p.save("ask-list");
  await p.click(".ask-bar a"); ok("답이 보이고 한 줄이 사라짐", /답입니다/.test(p.$(".ask-answer").textContent) && !p.$(".ask-bar") && db.rows.kim_0.seen === true && p.$("#main h1").textContent === "캐릭터를 잘못 지웠어요"); p.save("ask-post");
  ok("회원에게는 답 쓰는 칸이 없음", !p.$("#ask-answer")); await p.to("#ask"); ok("본 뒤에는 답변 완료", p.$$(".ask-s")[0].textContent === "답변 완료");
  const calls = db.calls; await p.to("#home"); await p.to("#games"); ok("화면을 옮길 때마다 묻지 않음", db.calls === calls);
  p.w.OnOff.State.logout(); await wait(); await p.to("#home"); ok("로그아웃하면 아무것도 남지 않음", !p.$(".ask-bar"));

  // 기간이 지난 글
  db = { rows: { kim_0: Q("kim", 0, { title: "오래된 글", at: NOW - 366 * DAY }), kim_1: Q("kim", 1, { title: "답한 지 얼마 안 된 글", at: NOW - 500 * DAY, answer: "네", answeredAt: NOW - 200 * DAY, seen: true }) } };
  p = await open({ db }); ok("1년이 지난 글은 보이지 않고 지워짐", !db.rows.kim_0 && !!db.rows.kim_1 && p.$$(".ask-rows li").length === 1);

  // 운영자
  db = { rows: { kim_0: Q("kim", 0), lee_0: Q("lee", 0, { kind: "save", title: "농장 토큰이 줄었어요", at: NOW - 340 * DAY }), lee_1: Q("lee", 1, { title: "지난 문의", at: NOW - 9 * DAY, answer: "네", answeredAt: NOW - 8 * DAY, seen: true }), lee_2: Q("lee", 2, { title: "아주 오래됨", at: NOW - 400 * DAY }) } };
  p = await open({ db, user: BOSS }); ok("운영자에게 기다리는 수", p.$(".nav-admin .ask-n").textContent === "2" && !p.$(".ask-bar"));
  ok("오래 기다린 글이 먼저, 곧 지워질 날도 보임", p.$$(".ask-rows b").map((x) => x.textContent).join() === "농장 토큰이 줄었어요,캐릭터를 잘못 지웠어요" && /에 지워짐/.test(p.$(".ask-rows li").textContent) && /기록과 저장 · 보리/.test(p.text())); p.save("ask-inbox");
  ok("기간이 지난 글은 운영자가 열 때 지워짐", !db.rows.lee_2); ok("계정 번호는 글자로 보이지 않음", !/lee|kim/.test(p.text()));
  await p.click('[data-ask-tab="done"]'); ok("답변 완료 갈래", p.$$(".ask-rows li").length === 1 && /지난 문의/.test(p.text())); await p.click('[data-ask-tab="all"]'); ok("전체 갈래", p.$$(".ask-rows li").length === 3);
  await p.to("#ask-kim_0"); ok("답 쓰기 화면", !!p.$("#ask-answer") && /하늘/.test(p.text()) && !p.$('[data-ask="ask-drop"]')); await p.submit(); ok("빈 답은 보내지 않음", /답변을 적어/.test(p.text()) && !db.rows.kim_0.answer);
  p.type("#ask-answer", "안녕하세요. 지운 캐릭터는 되살릴 수 없습니다."); p.save("ask-answer"); await p.to("#ask"); await p.to("#ask-kim_0"); ok("쓰던 답이 남음", /안녕하세요/.test(p.$("#ask-answer").value));
  await p.submit(); ok("답하면 목록으로, 수가 줄어듦", p.w.location.hash === "#ask" && /안녕하세요/.test(db.rows.kim_0.answer) && db.rows.kim_0.answeredAt === NOW && p.$(".nav-admin .ask-n").textContent === "1");
  await p.to("#ask-lee_1"); ok("보낸 답은 고칠 수 있음", p.$("#ask-answer").value === "네" && /고쳐서 보내기/.test(p.text())); p.type("#ask-answer", "고친 답"); await p.submit(); ok("고치면 처음 답한 날은 그대로, 다시 새 답", db.rows.lee_1.answer === "고친 답" && db.rows.lee_1.answeredAt === NOW - 8 * DAY && !db.rows.lee_1.seen);
  await p.to("#ask-lee_0"); delete db.rows.lee_0; p.type("#ask-answer", "답"); await p.submit(); ok("그사이 글쓴이가 지웠으면 알려 줌", /글쓴이가 지운/.test(p.text()));
  await p.to("#admin"); ok("관리자 화면에서 이어짐", !!p.$('.ask-inbox a[href="#ask"]'));
  ok("오류 없음", !p.errors.length, p.errors);

  // 서버가 거절하거나 닿지 않을 때
  db = { rows: {}, fail: "permission-denied" }; p = await open({ db }); ok("규칙을 게시하기 전이면 이메일을 안내", /불러오지 못했습니다/.test(p.text()) && !!p.$('#main a[href="#contact"]') && !p.errors.length);
  db.fail = ""; await p.click('[data-ask="again"]'); await wait(); ok("다시 불러오기", /아직 쓴 문의가 없습니다/.test(p.text()));

  // 화면의 숫자와 규칙의 숫자가 같은지
  const R = read("firestore.rules"), M = p.w.OnOff.Inquiry.MAX, has = (s) => R.includes(s);
  ok("규칙과 같은 숫자", has("d.title.size() <= " + M.title) && has("d.body.size() <= " + M.body) && has("answer.size() <= " + M.answer) && has("d.slot <= " + (M.keep - 1)) && has("duration.value(" + p.w.OnOff.Inquiry.KEEP / DAY + ", 'd')") && has("duration.value(10, 'm')") && Object.keys(p.w.OnOff.Inquiry.KINDS).every((k) => has("'" + k + "'")));
  console.log("1대1 문의 시험: " + pass + " 통과, " + fail + " 실패"); process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
