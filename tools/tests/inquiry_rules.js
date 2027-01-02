/* 1대1 문의 보안 규칙 시험(Firestore 에뮬레이터: 내 컴퓨터 안의 가짜 서버). 실제 서버에는 닿지 않습니다.
   준비와 실행은 usage_rules.js와 같음: NODE_PATH=<그 폴더>/node_modules RULES=<firestore.rules 경로> node tools/tests/inquiry_rules.js (포트는 FS_PORT, 기본 8085) */
const fs = require("fs"), path = require("path");
const { initializeTestEnvironment, assertFails, assertSucceeds } = require("@firebase/rules-unit-testing");
const { doc, getDoc, getDocs, setDoc, collection, deleteDoc, updateDoc, writeBatch, serverTimestamp, query, where, orderBy, limit, Timestamp } = require("firebase/firestore");
let bad = 0, n = 0; const t = async (name, p) => { n++; try { await p; console.log("PASS " + name); } catch (e) { bad++; console.log("FAIL " + name + " :: " + String(e.message).slice(0, 200)); } };
const ago = (ms) => Timestamp.fromMillis(Date.now() - ms), MIN = 6e4, DAY = 864e5;
(async () => {
  const env = await initializeTestEnvironment({ projectId: "inquiry-rules", firestore: { host: "127.0.0.1", port: +(process.env.FS_PORT || 8085), rules: fs.readFileSync(process.env.RULES || path.join(__dirname, "../../firestore.rules"), "utf8") } });
  await env.clearFirestore(); const raw = (f) => env.withSecurityRulesDisabled((c) => f(c.firestore()));
  const prof = (name) => ({ name, gender: "", adult: true, goals: [], goalsFree: "", joined: "2026. 12. 1.", createdAt: Timestamp.now(), consents: { terms: "x", privacy: "x", research: "", sensitive: "" } });
  await raw(async (d) => { await setDoc(doc(d, "admins/boss"), {}); await setDoc(doc(d, "users/boss"), prof("관리자")); await setDoc(doc(d, "users/kim"), prof("하늘")); await setDoc(doc(d, "users/lee"), prof("보리")); });
  const as = (u) => (u ? env.authenticatedContext(u) : env.unauthenticatedContext()).firestore(), K = as("kim"), L = as("lee"), B = as("boss"), N = as(null), G = as("ghost");
  const q = (d, id) => doc(d, "inquiries/" + id), gate = (d, u) => doc(d, "inquiryGate/" + u), NAME = { kim: "하늘", lee: "보리", ghost: "유령", boss: "관리자" };
  const body = (u, slot, o) => Object.assign({ uid: u, slot, name: NAME[u], kind: "game", title: "제목", body: "내용", at: serverTimestamp(), answer: "", answeredAt: null, seen: false }, o);
  const send = (d, u, slot, o, g, id) => { const b = writeBatch(d); b.set(q(d, id || u + "_" + slot), body(u, slot, o)); if (g !== null) b.set(gate(d, u), Object.assign({ slot, at: serverTimestamp() }, g)); return b.commit(); };
  const later = (u) => raw((d) => setDoc(gate(d, u), { slot: 0, at: ago(11 * MIN) }));   // 10분이 지난 것으로

  await t("회원은 쓸 수 있음", assertSucceeds(send(K, "kim", 0)));
  await t("쓴 직후 또 쓰면 거절", assertFails(send(K, "kim", 1)));
  await raw((d) => setDoc(gate(d, "kim"), { slot: 0, at: ago(9 * MIN) })); await t("9분 뒤에도 거절", assertFails(send(K, "kim", 1)));
  await later("kim"); await t("10분이 지나면 쓸 수 있음", assertSucceeds(send(K, "kim", 1)));
  await later("kim"); await t("시각을 적지 않고 쓰면 거절", assertFails(send(K, "kim", 2, {}, null)));
  await t("시각 기록을 지우고 다시 쓰기 거절", assertFails(deleteDoc(gate(K, "kim"))));
  await t("시각을 앞당겨 적기 거절", assertFails(setDoc(gate(K, "kim"), { slot: 0, at: ago(DAY) })));
  await t("시각은 다른 번호로 적고 쓰기 거절", assertFails(send(K, "kim", 2, {}, { slot: 3 })));
  const two = writeBatch(K); two.set(q(K, "kim_2"), body("kim", 2)); two.set(q(K, "kim_3"), body("kim", 3)); two.set(gate(K, "kim"), { slot: 2, at: serverTimestamp() }); await t("한 번에 두 개 쓰기 거절", assertFails(two.commit()));
  await t("있는 글 위에 덮어쓰기 거절", assertFails(send(K, "kim", 0, { title: "바꿈" })));
  for (const [k, a] of [["열한 번째 번호", [10]], ["음수 번호", [-1]], ["글자 번호", ["1a"]], ["번호와 다른 이름", [4, {}, {}, "kim_5"]], ["남의 이름의 문서", [4, {}, {}, "lee_4"]], ["남의 계정 번호", [4, { uid: "lee" }]], ["남의 닉네임", [4, { name: "관리자" }]], ["모르는 종류", [4, { kind: "etc2" }]], ["빈 제목", [4, { title: "" }]], ["긴 제목", [4, { title: "가".repeat(61) }]], ["빈 내용", [4, { body: "" }]], ["긴 내용", [4, { body: "가".repeat(2001) }]], ["스스로 답 달기", [4, { answer: "네" }]], ["지어낸 시각", [4, { at: ago(DAY) }]], ["모르는 칸", [4, { email: "a@b.c" }]], ["읽음으로 쓰기", [4, { seen: true }]]])
    await t("거절: " + k, assertFails(send(K, "kim", ...a)));
  await t("가장 긴 글은 됨", assertSucceeds(send(K, "kim", 9, { title: "가".repeat(60), body: "가".repeat(2000) })));
  await t("로그인하지 않으면 쓸 수 없음", assertFails(send(N, "ghost", 0))); await t("가입 정보가 없는 계정은 쓸 수 없음", assertFails(send(G, "ghost", 0)));

  await t("글쓴이는 내 글을 읽음", assertSucceeds(getDoc(q(K, "kim_0")))); await t("글쓴이는 내 목록을 읽음", assertSucceeds(getDocs(query(collection(K, "inquiries"), where("uid", "==", "kim")))));
  for (const [who, d] of [["다른 회원", L], ["로그인하지 않은 사람", N]]) {
    await t(who + ": 글 읽기 거절", assertFails(getDoc(q(d, "kim_0")))); await t(who + ": 남의 목록 거절", assertFails(getDocs(query(collection(d, "inquiries"), where("uid", "==", "kim"))))); await t(who + ": 전체 목록 거절", assertFails(getDocs(query(collection(d, "inquiries"), limit(1)))));
    await t(who + ": 답 쓰기 거절", assertFails(updateDoc(q(d, "kim_0"), { answer: "네", answeredAt: serverTimestamp(), seen: false }))); await t(who + ": 지우기 거절", assertFails(deleteDoc(q(d, "kim_0")))); await t(who + ": 마지막 시각 읽기 거절", assertFails(getDoc(gate(d, "kim"))));
  }
  await t("글쓴이는 답을 쓸 수 없음", assertFails(updateDoc(q(K, "kim_0"), { answer: "네", answeredAt: serverTimestamp(), seen: false }))); await t("글쓴이는 보낸 글을 고칠 수 없음", assertFails(updateDoc(q(K, "kim_0"), { body: "바꿈" })));
  await t("답이 없는 글은 읽음 표시 거절", assertFails(updateDoc(q(K, "kim_0"), { seen: true })));
  await t("관리자는 글을 읽음", assertSucceeds(getDoc(q(B, "kim_0")))); await t("관리자는 목록을 읽음", assertSucceeds(getDocs(query(collection(B, "inquiries"), orderBy("at", "desc"), limit(200))))); await t("관리자는 기다리는 글을 읽음", assertSucceeds(getDocs(query(collection(B, "inquiries"), where("answer", "==", ""), limit(200)))));
  const put = (o) => updateDoc(q(B, "kim_0"), Object.assign({ answer: "답", answeredAt: serverTimestamp(), seen: false }, o));
  for (const [k, o] of [["빈 답", { answer: "" }], ["긴 답", { answer: "가".repeat(3001) }], ["글쓴이의 글까지 고치기", { body: "바꿈" }], ["글쓴이 이름 바꾸기", { name: "가" }], ["지어낸 답한 시각", { answeredAt: ago(DAY) }], ["읽음으로 답하기", { seen: true }]]) await t("관리자 거절: " + k, assertFails(put(o)));
  await t("관리자는 답할 수 있음", assertSucceeds(put())); await t("글쓴이는 읽음 표시를 남김", assertSucceeds(updateDoc(q(K, "kim_0"), { seen: true }))); await t("글쓴이는 읽음을 되돌릴 수 없음", assertFails(updateDoc(q(K, "kim_0"), { seen: false })));
  await t("관리자는 답을 고칠 수 있음(처음 답한 시각은 그대로)", assertSucceeds(updateDoc(q(B, "kim_0"), { answer: "고친 답", seen: false }))); await t("관리자는 답한 시각을 새로 적을 수 없음", assertFails(put()));
  await t("관리자는 남의 이름으로 문의를 쓸 수 없음", assertFails(send(B, "kim", 5))); await t("관리자는 기간이 남은 글을 지울 수 없음", assertFails(deleteDoc(q(B, "kim_0"))));
  const old = (id, at, ans) => raw((d) => setDoc(q(d, id), body("lee", +id.slice(-1), { at: ago(at * DAY), answer: ans ? "답" : "", answeredAt: ans ? ago(ans * DAY) : null })));
  await old("lee_1", 366); await old("lee_2", 364); await old("lee_3", 700, 366); await old("lee_4", 700, 364);
  await t("답하지 않고 1년이 지난 글은 관리자가 지움", assertSucceeds(deleteDoc(q(B, "lee_1")))); await t("1년이 되지 않은 글은 지울 수 없음", assertFails(deleteDoc(q(B, "lee_2"))));
  await t("답한 지 1년이 지난 글은 관리자가 지움", assertSucceeds(deleteDoc(q(B, "lee_3")))); await t("쓴 지 오래돼도 답한 지 1년이 안 되면 지울 수 없음", assertFails(deleteDoc(q(B, "lee_4"))));
  await t("글쓴이는 언제든 지움", assertSucceeds(deleteDoc(q(K, "kim_0")))); await t("지운 자리에는 10분이 지나야 다시 씀", assertFails(send(K, "kim", 0))); await later("kim"); await t("10분 뒤 지운 자리에 다시 씀", assertSucceeds(send(K, "kim", 0)));
  const leave = writeBatch(L); leave.delete(doc(L, "users/lee")); leave.delete(gate(L, "lee")); await t("탈퇴: 시각 기록이 없어도 함께 지워짐", assertSucceeds(leave.commit()));
  const leave2 = writeBatch(K); leave2.delete(doc(K, "users/kim")); leave2.delete(gate(K, "kim")); await t("탈퇴할 때는 시각 기록을 지울 수 있음", assertSucceeds(leave2.commit())); await t("탈퇴한 계정으로 쓰기 거절", assertFails(send(K, "kim", 6)));
  await env.cleanup(); console.log(n + "개 중 " + (bad ? bad + "개 실패" : "모두 통과")); process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
