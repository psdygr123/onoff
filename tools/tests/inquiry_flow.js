/* 1대1 문의의 서버 호출 시험: 진짜 js/cloud.js를 내 컴퓨터 안의 가짜 서버(로그인 9099, Firestore 8085)에 붙여, 쓰기 → 답 → 읽음 → 지우기 → 탈퇴까지 해 봅니다. 실제 서버에는 닿지 않습니다.
   준비: usage_rules.js의 폴더에서 firebase emulators:start --only firestore,auth --project demo-onoff
   실행: NODE_PATH=<그 폴더>/node_modules OLD_RULES=<문의 규칙이 없는 규칙 파일> node tools/tests/inquiry_flow.js */
const fs = require("fs"), path = require("path"), ROOT = path.join(__dirname, "../.."), P = "demo-onoff";
const RULES = { now: fs.readFileSync(path.join(ROOT, "firestore.rules"), "utf8"), old: fs.readFileSync(process.env.OLD_RULES, "utf8") };
let n = 0, bad = 0; const t = (name, v, more) => { n++; if (!v) bad++; console.log((v ? "PASS " : "FAIL ") + name + (v || more === undefined ? "" : " :: " + JSON.stringify(more))); };
const publish = async (k) => { const r = await fetch(`http://127.0.0.1:8085/emulator/v1/projects/${P}:securityRules`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ rules: { files: [{ name: "firestore.rules", content: RULES[k] }] } }) }); if (!r.ok) throw new Error(await r.text()); };
const code = (p) => p.then(() => "ok", (e) => e.code || String(e));
function site() {   // 기기 하나
  for (const k of Object.keys(require.cache)) if (/node_modules[\\/](firebase|@firebase)[\\/]/.test(k)) delete require.cache[k];
  const firebase = require("firebase/compat/app"), fb = firebase.default || firebase; require("firebase/compat/auth"); require("firebase/compat/firestore");
  const init = fb.initializeApp.bind(fb); let first = null;
  const wrapped = new Proxy(fb, { get: (o, k) => (k === "initializeApp" ? (c, name) => { const a = init(c, name); a.auth().useEmulator("http://127.0.0.1:9099", { disableWarnings: true }); a.firestore().useEmulator("127.0.0.1", 8085); first = first || a; return a; } : o[k]) });
  const win = { ONOFF_FIREBASE: { enabled: true, config: { apiKey: "x", projectId: P, authDomain: P + ".example" } }, firebase: wrapped }; win.window = win;
  Object.assign(win, { OnOff: {}, document: { addEventListener() {}, visibilityState: "visible" }, localStorage: { getItem: () => null, setItem() {}, removeItem() {} }, console: { warn() {}, log() {} }, addEventListener() {} });
  new Function("win", "with (win) {" + fs.readFileSync(path.join(ROOT, "js/cloud.js"), "utf8") + "}")(win); return { c: win.OnOff.Cloud, db: first.firestore(), auth: first.auth(), FV: fb.firestore.FieldValue };
}
async function join(s, mail, name) {
  const u = (await s.auth.createUserWithEmailAndPassword(mail, "abcd1234")).user;
  await s.db.collection("users").doc(u.uid).set({ name, gender: "", adult: true, goals: [], goalsFree: "", joined: "2026. 12. 1.", createdAt: s.FV.serverTimestamp(), consents: { terms: "x", privacy: "x", research: "", sensitive: "" } }); return u.uid;
}
const admin = (method, p, body) => fetch(`http://127.0.0.1:8085/v1/projects/${P}/databases/(default)/documents/${p}`, { method, headers: { Authorization: "Bearer owner", "Content-Type": "application/json" }, body: body && JSON.stringify(body) });
const age = (uid) => admin("PATCH", "inquiryGate/" + uid, { fields: { slot: { integerValue: "0" }, at: { timestampValue: new Date(Date.now() - 66e4).toISOString() } } });
(async () => {
  await fetch(`http://127.0.0.1:8085/emulator/v1/projects/${P}/databases/(default)/documents`, { method: "DELETE" }); await fetch(`http://127.0.0.1:9099/emulator/v1/projects/${P}/accounts`, { method: "DELETE" }); await publish("now");
  const kim = site(), k = await join(kim, "kim@example.com", "하늘"), old = Date.now() - 365 * 864e5, d = { name: "하늘", kind: "game", title: "제목", body: "내용" };
  const id = await kim.c.askSend(k, 0, d); t("쓰기", id === k + "_0"); const mine = await kim.c.askMine(k); t("내 글 읽기", mine[id].title === "제목" && Math.abs(mine[id].at - Date.now()) < 6e4 && mine[id].answeredAt === 0, mine);
  t("마지막으로 쓴 시각", Math.abs((await kim.c.askLast(k)) - Date.now()) < 6e4); t("바로 또 쓰면 거절", (await code(kim.c.askSend(k, 1, d))) === "permission-denied"); t("회원은 전체 목록을 못 읽음", (await code(kim.c.askAll(old))) === "permission-denied");
  await age(k); await kim.c.askSend(k, 1, d); t("10분 뒤 또 씀", Object.keys(await kim.c.askMine(k)).length === 2);
  const lee = site(), l = await join(lee, "lee@example.com", "보리"); t("다른 회원에게는 빈 목록", Object.keys(await lee.c.askMine(l)).length === 0 && (await code(lee.c.askMine(k))) === "permission-denied");
  const boss = site(), b = await join(boss, "boss@example.com", "관리자"); await admin("PATCH", "admins/" + b, { fields: {} }); const all = await boss.c.askAll(old); t("관리자는 모두 읽음", Object.keys(all).length === 2, Object.keys(all));
  await boss.c.askAnswer(id, "답", true); let r = (await kim.c.askMine(k))[id]; t("답이 글쓴이에게 보임", r.answer === "답" && r.answeredAt > 0 && r.seen === false, r); const when = r.answeredAt;
  await kim.c.askSeen(id); t("읽음 표시", (await kim.c.askMine(k))[id].seen === true); await boss.c.askAnswer(id, "고친 답", false); r = (await kim.c.askMine(k))[id]; t("답 고치기: 처음 답한 시각은 그대로", r.answer === "고친 답" && r.answeredAt === when && r.seen === false, r);
  await kim.c.askDrop(id); t("글쓴이가 지움", Object.keys(await kim.c.askMine(k)).length === 1); t("지운 글에 답하면 거절", (await code(boss.c.askAnswer(id, "답", true))) !== "ok", await code(boss.c.askAnswer(id, "답", true)));
  await kim.c.deleteAccount(k, "abcd1234"); const left = await (await admin("GET", "inquiries")).json(), gate = await admin("GET", "inquiryGate/" + k); t("탈퇴하면 문의와 시각 기록이 남지 않음", !left.documents && gate.status === 404 && !kim.auth.currentUser, left);
  await lee.c.deleteAccount(l, "abcd1234"); t("문의를 쓴 적 없는 회원도 탈퇴됨", (await admin("GET", "users/" + l)).status === 404);
  await publish("old"); const park = site(), p = await join(park, "park@example.com", "누리"); t("규칙 게시 전: 쓰기 거절", (await code(park.c.askSend(p, 0, Object.assign({}, d, { name: "누리" })))) === "permission-denied");
  await park.c.deleteAccount(p, "abcd1234"); t("규칙 게시 전에도 탈퇴됨", (await admin("GET", "users/" + p)).status === 404 && !park.auth.currentUser);
  console.log(n + "개 중 " + (bad ? bad + "개 실패" : "모두 통과")); process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
