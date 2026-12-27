/* 이용 기록 보안 규칙 시험(Firestore 에뮬레이터: 내 컴퓨터 안의 가짜 서버). 실제 서버에는 닿지 않습니다.
   준비: 빈 폴더에서 npm i firebase firebase-tools@14 @firebase/rules-unit-testing 뒤, 규칙 파일을 두고 firebase emulators:start --only firestore
   실행: NODE_PATH=<그 폴더>/node_modules RULES=<firestore.rules 경로> node tools/tests/usage_rules.js (포트는 FS_PORT, 기본 8085) */
const fs = require("fs"), path = require("path");
const { initializeTestEnvironment, assertFails, assertSucceeds } = require("@firebase/rules-unit-testing");
const { doc, setDoc, getDoc, getDocs, collection, deleteDoc, addDoc, updateDoc, writeBatch, serverTimestamp, Timestamp, query, where, orderBy, limit, collectionGroup } = require("firebase/firestore");
const DAY = 864e5, KST = 9 * 36e5, day = (n) => Timestamp.fromMillis(Math.floor((Date.now() + KST) / DAY) * DAY - KST - (n || 0) * DAY);
const ID = (n) => String(n).padStart(32, "0"), base = (o) => Object.assign({ v: 1, c: "a".repeat(24), a: false, d: day(0), h: 3, g: "autelia", t: "pc", m: 10, p: "1-4", l: "hide_boss", f: "hide_boss:2,forest:1", z: false, r: "309" }, o);
let bad = 0; const t = async (name, p) => { try { await p; console.log("PASS " + name); } catch (e) { bad++; console.log("FAIL " + name + " :: " + String(e.message).slice(0, 160)); } };
(async () => {
  const env = await initializeTestEnvironment({ projectId: "usage-rules", firestore: { host: "127.0.0.1", port: +(process.env.FS_PORT || 8085), rules: fs.readFileSync(process.env.RULES || path.join(__dirname, "../../firestore.rules"), "utf8") } });
  await env.clearFirestore();
  const prof = (c) => ({ name: "가", gender: "", adult: true, goals: [], goalsFree: "", joined: "2026. 12. 1.", createdAt: Timestamp.now(), consents: Object.assign({ terms: "x", privacy: "x", research: "", sensitive: "" }, c) });
  await env.withSecurityRulesDisabled(async (c) => { const d = c.firestore();
    await setDoc(doc(d, "users/plain"), prof()); await setDoc(doc(d, "users/res"), prof({ research: "y" })); await setDoc(doc(d, "users/off"), prof({ usage: "y" })); await setDoc(doc(d, "users/boss"), prof()); await setDoc(doc(d, "admins/boss"), { ok: true });
    await setDoc(doc(d, "usage/" + ID(91)), base({ d: day(61) })); await setDoc(doc(d, "usage/" + ID(92)), base({ d: day(30) })); await setDoc(doc(d, "usage/" + ID(93)), base({ d: day(3) })); });
  const as = (u) => (u ? env.authenticatedContext(u) : env.unauthenticatedContext()).firestore(), P = as("plain"), B = as("boss"), at = (d, n) => doc(d, "usage/" + ID(n));
  await t("미동의 계정은 만들 수 있음", assertSucceeds(setDoc(at(P, 1), base())));
  await t("이어 쓰기(시간·장소 늘리기) 됨", assertSucceeds(setDoc(at(P, 1), base({ m: 25, p: "2-1", l: "d_road", f: "", z: true }))));
  await t("시간을 줄이는 것은 안 됨", assertFails(setDoc(at(P, 1), base({ m: 5 }))));
  await t("코드를 바꾸는 것은 안 됨", assertFails(setDoc(at(P, 1), base({ m: 30, c: "b".repeat(24) }))));
  await t("연구 동의 계정은 거절", assertFails(setDoc(at(as("res"), 2), base())));
  await t("기록을 끈 계정은 거절", assertFails(setDoc(at(as("off"), 2), base())));
  await t("관리자 계정은 거절", assertFails(setDoc(at(B, 2), base())));
  await t("로그인하지 않으면 거절", assertFails(setDoc(at(as(null), 2), base())));
  await t("프로필이 없는 계정은 거절", assertFails(setDoc(at(as("ghost"), 2), base())));
  for (const [k, o] of [["계정 번호 칸 추가", { uid: "plain" }], ["정확한 시각", { d: Timestamp.now() }], ["사흘 전 날짜", { d: day(3) }], ["내일 날짜", { d: day(-1) }], ["모르는 게임", { g: "x" }], ["1분 단위 시간", { m: 11 }], ["너무 긴 시간", { m: 1000 }], ["코드 자리에 글", { c: "안녕하세요" }], ["장소 자리에 글", { l: "오늘 힘들었다" }], ["쓰러진 곳 자리에 글", { f: "우울해요" }], ["쓰러진 곳 13개", { f: Array.from({ length: 13 }, (_, i) => "m" + i + ":1").join(",") }], ["시간대 9", { h: 9 }]]) await t("거절: " + k, assertFails(setDoc(at(P, 3), base(o))));
  const { r, ...noR } = base(); await t("거절: 빠진 칸", assertFails(setDoc(at(P, 3), noR)));
  await t("거절: 문서 이름 형식", assertFails(setDoc(doc(P, "usage/plain"), base())));
  await t("일반 계정은 읽을 수 없음", assertFails(getDoc(at(P, 1)))); await t("일반 계정은 목록도 안 됨", assertFails(getDocs(collection(P, "usage"))));
  await t("관리자는 읽음", assertSucceeds(getDocs(collection(B, "usage"))));
  await t("관리자는 고칠 수 없음", assertFails(updateDoc(at(B, 1), { m: 60 })));
  await t("관리자는 최근 기록을 지울 수 없음", assertFails(deleteDoc(at(B, 92)))); await t("관리자는 60일 지난 기록을 지움", assertSucceeds(deleteDoc(at(B, 91))));
  await t("이틀 지난 기록은 고칠 수 없음", assertFails(setDoc(at(P, 93), base({ d: day(3), m: 60 }))));
  await t("본인 기기는 문서 이름으로 지움", assertSucceeds(deleteDoc(at(P, 1)))); await t("로그인하지 않으면 못 지움", assertFails(deleteDoc(at(as(null), 92))));
  await t("지운 내역은 관리자만 남김", assertSucceeds(addDoc(collection(B, "usageLog"), { removed: 3, at: serverTimestamp() }))); await t("지운 내역: 일반 계정 거절", assertFails(addDoc(collection(P, "usageLog"), { removed: 3, at: serverTimestamp() })));
  const off = (d, u, v) => { const b = writeBatch(d); b.update(doc(d, "users/" + u), { "consents.usage": v, updatedAt: serverTimestamp() }); b.set(doc(collection(d, "users/" + u + "/consentLog")), { item: "usage", granted: !v, version: "2026-11-30", at: serverTimestamp() }); return b.commit(); };
  await t("기록 끄기", assertSucceeds(off(P, "plain", "2026. 12. 27."))); await t("끈 뒤에는 거절", assertFails(setDoc(at(P, 5), base()))); await t("다시 켜기", assertSucceeds(off(P, "plain", ""))); await t("켠 뒤에는 됨", assertSucceeds(setDoc(at(P, 5), base())));
  await t("남의 설정은 못 바꿈", assertFails(off(P, "off", "")));
  await t("연구 기록은 예전 그대로: 미동의 거절", assertFails(setDoc(doc(P, "users/plain/events/e1"), { game: "autelia", type: "died", at: serverTimestamp(), t: 1, sid: "s", data: {} })));
  await t("연구 기록은 예전 그대로: 동의자 됨", assertSucceeds(setDoc(doc(as("res"), "users/res/events/e1"), { game: "autelia", type: "died", at: serverTimestamp(), t: 1, sid: "s", data: {} })));
  // 관리자는 지금 연구 활용에 동의한 사람의 자료만 읽음
  await env.withSecurityRulesDisabled(async (c) => { const d = c.firestore();
    for (const u of ["plain", "res", "boss"]) { await setDoc(doc(d, `users/${u}/saves/autelia`), { label: "1막", percent: 10, test: false, updatedAt: Timestamp.now() }); await setDoc(doc(d, `users/${u}/gameData/maze`), { json: "{}", updatedAt: Timestamp.now() }); await setDoc(doc(d, `users/${u}/events/x1`), { game: "maze", type: "x", at: Timestamp.now(), t: 1, sid: "s", data: {} }); }
    const old = prof(); delete old.consents.research; await setDoc(doc(d, "users/older"), old); await setDoc(doc(d, "users/older/saves/autelia"), { label: "1막", percent: 10, test: false, updatedAt: Timestamp.now() }); });
  const reads = (d, u) => [["프로필", () => getDoc(doc(d, "users/" + u))], ...["saves/autelia", "gameData/maze", "events/x1"].map((x) => [x, () => getDoc(doc(d, `users/${u}/${x}`))]), ...["saves", "gameData", "events"].map((x) => [x + " 목록", () => getDocs(collection(d, `users/${u}/${x}`))]), ["events 최근순", () => getDocs(query(collection(d, `users/${u}/events`), orderBy("t", "desc"), limit(3000)))]];
  const each = async (label, d, u, ok) => { for (const [n, f] of reads(d, u)) await t(`${label}: ${n}`, (ok ? assertSucceeds : assertFails)(f())); };
  const people = (d) => getDocs(query(collection(d, "users"), where("consents.research", ">", "")));
  await each("관리자, 동의한 사람", B, "res", true); await each("관리자, 미동의", B, "plain", false); await each("관리자 자신(미동의)", B, "boss", true); await each("본인(미동의)", P, "plain", true); await each("일반 계정, 동의한 남", P, "res", false);
  await t("관리자, 예전 형식(연구 동의 칸 없음): 거절", assertFails(getDoc(doc(B, "users/older")))); await t("관리자, 예전 형식 진행: 거절", assertFails(getDoc(doc(B, "users/older/saves/autelia")))); await t("관리자, 없는 사람의 기록: 거절", assertFails(getDocs(collection(B, "users/nobody/saves"))));
  await t("관리자, 조건 없는 전체 목록: 거절", assertFails(getDocs(collection(B, "users")))); await t("관리자, 미동의만 찾는 목록: 거절", assertFails(getDocs(query(collection(B, "users"), where("consents.research", "==", ""))))); await t("관리자, 묶음 검색(collectionGroup): 거절", assertFails(getDocs(collectionGroup(B, "saves")))); await t("일반 계정, 동의자 목록: 거절", assertFails(people(P)));
  const got = await people(B); await t("관리자, 동의자 목록: 동의한 사람만", got.docs.map((x) => x.id).join() === "res" ? Promise.resolve() : Promise.reject(new Error(got.docs.map((x) => x.id).join())));
  const cons = (u, v) => { const d = as(u), b = writeBatch(d); b.update(doc(d, "users/" + u), { "consents.research": v, updatedAt: serverTimestamp() }); b.set(doc(collection(d, "users/" + u + "/consentLog")), { item: "research", granted: !!v, version: "2026-11-30", at: serverTimestamp() }); return b.commit(); };
  await t("동의 철회", assertSucceeds(cons("res", ""))); await each("철회한 뒤 관리자", B, "res", false); await t("철회한 뒤 목록에서 빠짐", people(B).then((x) => { if (!x.empty) throw new Error("남아 있음"); }));
  await t("다시 동의", assertSucceeds(cons("res", "2026. 12. 27."))); await each("다시 동의한 뒤 관리자", B, "res", true);
  await t("관리자는 동의한 사람의 자료도 고칠 수 없음", assertFails(updateDoc(doc(B, "users/res"), { name: "나" }))); await t("관리자는 동의한 사람의 자료도 지울 수 없음", assertFails(deleteDoc(doc(B, "users/res/saves/autelia"))));
  await env.cleanup(); console.log(bad ? bad + "개 실패" : "모두 통과"); process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
