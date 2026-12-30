/* 공지사항 보안 규칙 시험(Firestore 에뮬레이터: 내 컴퓨터 안의 가짜 서버). 실제 서버에는 닿지 않습니다.
   준비와 실행은 usage_rules.js와 같음: NODE_PATH=<그 폴더>/node_modules RULES=<firestore.rules 경로> node tools/tests/notice_rules.js (포트는 FS_PORT, 기본 8085) */
const fs = require("fs"), path = require("path");
const { initializeTestEnvironment, assertFails, assertSucceeds } = require("@firebase/rules-unit-testing");
const { doc, setDoc, getDoc, getDocs, collection, deleteDoc, updateDoc, serverTimestamp, query, limit, Timestamp } = require("firebase/firestore");
const post = (o) => Object.assign({ kind: "update", date: "2027-01-04", edited: "", title: "1월 첫 주 업데이트", summary: "", body: "{}", updatedAt: serverTimestamp() }, o);
let bad = 0; const t = async (name, p) => { try { await p; console.log("PASS " + name); } catch (e) { bad++; console.log("FAIL " + name + " :: " + String(e.message).slice(0, 160)); } };
(async () => {
  const env = await initializeTestEnvironment({ projectId: "notice-rules", firestore: { host: "127.0.0.1", port: +(process.env.FS_PORT || 8085), rules: fs.readFileSync(process.env.RULES || path.join(__dirname, "../../firestore.rules"), "utf8") } });
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(async (c) => { await setDoc(doc(c.firestore(), "admins/boss"), {}); });
  const as = (u) => (u ? env.authenticatedContext(u) : env.unauthenticatedContext()).firestore(), B = as("boss"), P = as("plain"), N = as(null);
  const open = (d, id) => doc(d, "notices/" + (id || "update-2027-01-1")), draft = (d, id) => doc(d, "noticeDrafts/" + (id || "update-2027-01-1"));

  await t("관리자는 공개할 수 있음", assertSucceeds(setDoc(open(B), post())));
  await t("관리자는 고칠 수 있음", assertSucceeds(setDoc(open(B), post({ edited: "2027-01-05" }))));
  await t("관리자는 임시 저장할 수 있음(제목이 없어도)", assertSucceeds(setDoc(draft(B), post({ title: "" }))));
  await t("관리자는 내렸다는 표시를 남길 수 있음", assertSucceeds(setDoc(open(B, "update-2026-12-5"), { gone: true, updatedAt: serverTimestamp() })));
  for (const [who, d] of [["로그인하지 않은 사람", N], ["일반 계정", P]]) {
    await t(who + ": 공개한 글 읽기", assertSucceeds(getDoc(open(d)))); await t(who + ": 공개한 글 목록", assertSucceeds(getDocs(query(collection(d, "notices"), limit(100)))));
    await t(who + ": 끝없는 목록은 거절", assertFails(getDocs(collection(d, "notices"))));
    await t(who + ": 임시 저장 글 읽기 거절", assertFails(getDoc(draft(d)))); await t(who + ": 임시 저장 목록 거절", assertFails(getDocs(query(collection(d, "noticeDrafts"), limit(100)))));
    await t(who + ": 쓰기 거절", assertFails(setDoc(open(d, "update-x-1"), post()))); await t(who + ": 고치기 거절", assertFails(updateDoc(open(d), { title: "바꿈", updatedAt: serverTimestamp() })));
    await t(who + ": 지우기 거절", assertFails(deleteDoc(open(d)))); await t(who + ": 임시 저장 쓰기 거절", assertFails(setDoc(draft(d, "update-x-1"), post()))); await t(who + ": 임시 저장 지우기 거절", assertFails(deleteDoc(draft(d))));
  }
  await t("일반 계정은 스스로 관리자가 될 수 없음", assertFails(setDoc(doc(P, "admins/plain"), {})));
  for (const [k, o] of [["제목 없이 공개", { title: "" }], ["긴 제목", { title: "가".repeat(81) }], ["모르는 종류", { kind: "etc" }], ["날짜 형식", { date: "2027.1.4" }], ["고친 날 형식", { edited: "어제" }], ["너무 긴 내용", { body: "가".repeat(20001) }], ["모르는 칸", { uid: "boss" }], ["지어낸 시각", { updatedAt: Timestamp.fromMillis(0) }], ["내용이 글자가 아님", { body: {} }]])
    await t("거절: " + k, assertFails(setDoc(open(B, "update-x-2"), post(o))));
  const { body, ...noBody } = post(); await t("거절: 빠진 칸", assertFails(setDoc(open(B, "update-x-2"), noBody)));
  await t("거절: 문서 이름 형식", assertFails(setDoc(open(B, "Bad_ID"), post()))); await t("거절: 내렸다는 표시에 다른 칸", assertFails(setDoc(open(B, "update-x-2"), { gone: true, title: "가", updatedAt: serverTimestamp() })));
  await t("관리자는 임시 저장 목록을 읽음", assertSucceeds(getDocs(collection(B, "noticeDrafts"))));
  await t("관리자는 지울 수 있음", assertSucceeds(deleteDoc(open(B)))); await t("관리자는 임시 저장을 지울 수 있음", assertSucceeds(deleteDoc(draft(B))));
  await env.cleanup(); console.log(bad ? bad + "개 실패" : "모두 통과"); process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
