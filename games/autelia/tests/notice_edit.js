/* 홈페이지 공지사항 글쓰기 시험(jsdom). 서버 대신 이 파일 안의 가짜 저장소를 씀: 실제 서버에는 닿지 않음.
   실행: NODE_PATH=<jsdom이 있는 node_modules> node tests/notice_edit.js   OUT=<폴더>를 주면 화면의 HTML을 남김 */
const fs = require("fs"), path = require("path"), { JSDOM, VirtualConsole } = require("jsdom");
const ROOT = path.join(__dirname, "..", "..", ".."), read = (f) => fs.readFileSync(path.join(ROOT, f), "utf8"), INDEX = read("index.html");
const FILES = [...INDEX.matchAll(/<script src="([^"]+)"/g)].map((m) => m[1].split("?")[0]).filter((f) => !/^https?:|guard\.js|boot\.js/.test(f));
let pass = 0, fail = 0; const ok = (name, v, more) => { if (v) pass++; else { fail++; console.log("실패:", name, more === undefined ? "" : more); } };
const wait = (ms) => new Promise((r) => setTimeout(r, ms || 15));
/* mode: rules(규칙 게시됨) | norules(게시 전: 모두 거절) | down(서버에 닿지 않음) */
function fake(db, mode, isAdmin) {
  const no = (code) => Promise.reject(Object.assign(new Error(code), { code })), run = (f, admin) => (db.fail ? no("unavailable") : mode === "down" ? no("unavailable") : mode === "norules" || (admin && !isAdmin) ? no("permission-denied") : Promise.resolve(f()));
  const at = (d) => JSON.parse(JSON.stringify(Object.assign({ updatedAt: Date.parse("2027-01-04T03:00:00Z") }, d)));
  return { enabled: true, ready: Promise.resolve(), notices: () => run(() => JSON.parse(JSON.stringify(db.posts))), noticeDrafts: () => run(() => JSON.parse(JSON.stringify(db.drafts)), true),
    noticeDraft: (id, d) => run(() => { db.drafts[id] = at(d); }, true), noticeDraftDrop: (id) => run(() => { delete db.drafts[id]; }, true),
    noticeOpen: (id, d) => run(() => { db.posts[id] = at(d); delete db.drafts[id]; }, true),
    noticeClose: (id, inFile, keep) => run(() => { if (inFile) db.posts[id] = { gone: true }; else delete db.posts[id]; if (keep) db.drafts[id] = at(keep); else delete db.drafts[id]; }, true) };
}
async function open({ hash = "#notice", db = { posts: {}, drafts: {} }, mode = "rules", admin = true }) {
  const errors = [], vc = new VirtualConsole(); vc.on("jsdomError", (e) => { if (!/Not implemented/.test(e.message)) errors.push(e.message); });
  const dom = new JSDOM(INDEX.replace(/<script[^>]*><\/script>/g, ""), { url: "https://example.test/onoff/" + hash, runScripts: "outside-only", pretendToBeVisual: true, virtualConsole: vc }), w = dom.window;
  w.eval("(function () { const R = Date, T = R.parse('2027-01-05T12:00:00+09:00'); Date = class extends R { constructor(...a) { if (a.length) super(...a); else super(T); } static now() { return T; } }; })();");
  w.matchMedia = () => ({ matches: false, addEventListener() {}, addListener() {} }); w.scrollTo = () => {}; w.localStorage.setItem("onoff-usage-notice:2027-01-08", "1");
  for (const f of FILES) { w.eval(read(f)); if (f === "js/notices.js") w.OnOff.NOTICES = w.OnOff.NOTICES.filter((n) => n.id === ID);   // 글이 늘어도 시험이 흔들리지 않게 한 편만 둠
    if (f === "js/cloud.js") w.OnOff.Cloud = new Proxy(fake(db, mode, admin), { get: (t, k) => (k in t ? t[k] : () => Promise.resolve()) }); }
  if (admin !== null) w.OnOff.State._fromCloud({ id: "boss", name: "관리자", admin, consents: {}, goals: [] }, {}, {});
  w.OnOff.App.start(); await wait();
  const $ = (s) => w.document.querySelector(s), $$ = (s) => [...w.document.querySelectorAll(s)];
  const to = async (h) => { w.location.hash = h; await wait(); };
  const click = async (s) => { const el = typeof s === "string" ? $(s) : s; if (!el) throw new Error("없음: " + s); el.dispatchEvent(new w.MouseEvent("click", { bubbles: true, cancelable: true })); await wait(); };
  const type = (s, v) => { const el = $(s); if (!el) throw new Error("없음: " + s); el.value = v; el.dispatchEvent(new w.Event("input", { bubbles: true })); };
  const save = (name) => { if (process.env.OUT) { $$("input").forEach((x) => x.setAttribute("value", x.value)); $$("textarea").forEach((x) => { x.textContent = x.value; }); fs.writeFileSync(path.join(process.env.OUT, name + ".html"), '<body class="' + w.document.body.className + '">' + w.document.body.innerHTML + "</body>"); } };
  return { w, $, $$, to, click, type, errors, save, db };
}
const ID = "update-2026-12-5", FILE_TITLE = "12월 마지막 주 업데이트";

(async () => {
  // 누구에게 보이는지
  let p = await open({ admin: null }); ok("로그인하지 않으면 단추 없음", !p.$('a[href="#write"]') && p.$$(".nt-rows li").length === 1);
  await p.to("#write"); ok("로그인하지 않으면 글쓰기 화면이 열리지 않음", !p.$(".ne") && /글을 쓸 수 없는/.test(p.$("#main").textContent));
  p = await open({ admin: false }); ok("일반 계정은 단추 없음", !p.$('a[href="#write"]')); await p.to("#write-" + ID); ok("일반 계정은 수정 화면이 열리지 않음", !p.$(".ne"));
  p = await open({ mode: "norules" }); ok("규칙을 게시하기 전에는 관리자에게도 단추 없음", !p.$('a[href="#write"]') && p.$$(".nt-rows li").length === 1 && !p.errors.length);
  await p.to("#notice-" + ID); ok("규칙을 게시하기 전에도 파일의 글은 보임", p.$("#main h1").textContent === FILE_TITLE && !p.$("[data-nt-del]"));
  await p.to("#write"); ok("규칙을 게시하기 전에는 까닭을 알려 줌", /보안 규칙이 아직 게시되지/.test(p.$("#main").textContent));
  p = await open({ mode: "down" }); ok("서버에 닿지 않아도 파일의 글이 보임", p.$$(".nt-rows li").length === 1 && !p.errors.length);
  p = await open({ mode: "down", hash: "#home" }); ok("서버에 닿지 않아도 첫 화면의 한 줄이 보임", p.$(".nt-strip .nt-title").textContent === FILE_TITLE);

  // 새 글: 쓰기 → 임시 저장 → 공개
  const db = { posts: {}, drafts: {} }; p = await open({ db }); ok("관리자에게 글쓰기 단추", !!p.$('a[href="#write"]')); p.save("e-list0");
  await p.to("#write"); ok("새 글은 두 묶음으로 시작", p.$$(".ne-sec").length === 2 && p.$('[data-f="date"]').value === "2027-01-05");
  await p.click('[data-do="open"]'); ok("제목 없이는 공개되지 않음", /제목이 있어야/.test(p.$(".ne-msg").textContent) && !Object.keys(db.posts).length);
  p.type("#ne-title", "1월 첫 주 업데이트"); await p.click('[data-do="open"]'); ok("내용 없이는 공개되지 않음", /내용이 비어/.test(p.$(".ne-msg").textContent) && !Object.keys(db.posts).length);
  p.type("#ne-words", "첫 문단\n둘째 줄\n\n둘째 문단"); p.type('[data-i="0.0.t"]', "<b>이름"); p.type('[data-i="0.0.d"]', "설명 <img src=x>");
  ok("미리 보기에 바로 나옴", p.$(".ne-paper h1").textContent === "1월 첫 주 업데이트" && p.$$(".ne-paper .nt-words p").length === 2 && p.$(".ne-paper li b").textContent === "<b>이름" && !p.$(".ne-paper img"));
  ok("빈 묶음은 미리 보기에 없음", p.$$(".ne-paper section:not(.nt-words)").length === 1);
  await p.click('[data-do="add"][data-at="0"]'); p.type('[data-i="0.1.t"]', "둘째 항목"); await p.click('[data-do="up"][data-at="0.1"]');
  ok("항목 자리 바꾸기", p.$('[data-i="0.0.t"]').value === "둘째 항목" && p.$(".ne-paper li b").textContent === "둘째 항목");
  await p.click('[data-do="del"][data-at="0.0"]'); ok("항목 지우기", p.$$(".ne-paper li").length === 1); await p.click('[data-do="undo"]'); ok("지운 항목 되돌리기", p.$$(".ne-paper li").length === 2);
  await p.click('[data-do="fold"]'); ok("모두 접기", p.$$(".ne-sec").every((d) => !d.open)); await p.click('[data-do="add-sec"]'); ok("접은 묶음은 접힌 채로, 새 묶음은 펼침", p.$$(".ne-sec").map((d) => d.open).join() === "false,false,true");
  await p.click('[data-do="del"][data-at="2"]'); await p.click('[data-do="unfold"]');
  await p.click('[data-do="save"]'); const nid = Object.keys(db.drafts)[0];
  ok("임시 저장: 작성 중인 글에만", nid === "update-2027-01-05" && !Object.keys(db.posts).length && /임시 저장됨/.test(p.$(".ne-state").textContent) && p.w.location.hash === "#write-" + nid, nid);
  p.save("e-edit"); await p.to("#notice"); ok("목록에 작성 중인 글", p.$$(".nt-drafts li").length === 1 && p.$$(".nt-rows li").length === 1); p.save("e-list");
  let q = await open({ db, admin: null }); ok("다른 사람에게는 작성 중인 글이 보이지 않음", !/1월 첫 주/.test(q.$("#main").textContent)); await q.to("#notice-" + nid); ok("주소를 알아도 보이지 않음", /찾으시는 공지가 없습니다/.test(q.$("#main").textContent));
  p = await open({ db, hash: "#write-" + nid }); ok("작성 중인 글 이어 쓰기", p.$("#ne-title").value === "1월 첫 주 업데이트" && p.$("#ne-words").value === "첫 문단\n둘째 줄\n\n둘째 문단" && p.$$(".ne-sec").length === 1);
  await p.click('[data-do="open"]'); ok("공개", !!db.posts[nid] && !db.drafts[nid] && db.posts[nid].edited === "" && p.w.location.hash === "#notice-" + nid && p.$("#main h1").textContent === "1월 첫 주 업데이트", p.w.location.hash);
  q = await open({ db, admin: null }); ok("공개한 글이 모두에게, 새 날짜가 위", q.$$(".nt-rows b").map((b) => b.textContent).join() === "1월 첫 주 업데이트," + FILE_TITLE);
  q = await open({ db, admin: null, hash: "#notice-" + nid }); ok("서버에만 있는 글의 주소로 바로 들어옴", q.$("#main h1").textContent === "1월 첫 주 업데이트" && !q.$("#main img"));
  q = await open({ db, admin: null, hash: "#home" }); ok("첫 화면의 한 줄도 새 글", q.$(".nt-strip .nt-title").textContent === "1월 첫 주 업데이트" && q.$$(".nt-strip").length === 1);

  // 파일에 있는 글 고치기
  p = await open({ db, hash: "#notice-" + ID }); await wait(); ok("파일의 글에도 수정·삭제", !!p.$(`a[href="#write-${ID}"]`) && !!p.$("[data-nt-del]"));
  const before = JSON.stringify(p.w.OnOff.Notice.list.find((n) => n.id === ID).sections); await p.to("#write-" + ID);
  ok("고치는 화면에 글이 그대로 옮겨짐", p.$$(".ne-sec").length === 2 && p.$$(".ne-item").length === 8 && p.$("#ne-fact0").value === "12월 27일 ~ 31일" && p.$$(".ne-paper li").length === 8); p.save("e-file");
  p.type("#ne-title", FILE_TITLE + " 안내"); await p.click('[data-do="save"]'); q = await open({ db, admin: null, hash: "#notice-" + ID }); ok("임시 저장만 하면 공개한 글은 그대로", q.$("#main h1").textContent === FILE_TITLE);
  await p.click('[data-do="open"]'); q = await open({ db, admin: null, hash: "#notice-" + ID }); ok("다시 공개하면 바뀐 글과 수정 날짜", q.$("#main h1").textContent === FILE_TITLE + " 안내" && /1월 5일 수정/.test(q.$(".nt-meta").textContent) && JSON.stringify(q.w.OnOff.Notice.list.find((n) => n.id === ID).sections) === before);
  q = await open({ db, admin: null, mode: "down", hash: "#notice-" + ID }); ok("서버에 닿지 않으면 파일의 글", q.$("#main h1").textContent === FILE_TITLE);

  // 저장하지 않고 나가기
  p = await open({ db, hash: "#write-" + ID }); p.type("#ne-title", "고치는 중"); await p.to("#games"); ok("저장하지 않은 글이 있으면 머무름", !!p.$(".ne") && p.w.location.hash === "#write-" + ID && /저장하지 않은 글/.test(p.$(".ne-msg").textContent) && p.$("#ne-title").value === "고치는 중"); p.save("e-leave");
  const ev = new p.w.Event("beforeunload", { cancelable: true }); p.w.dispatchEvent(ev); ok("창을 닫을 때도 물어봄", ev.defaultPrevented);
  await p.click('[data-do="stay"]'); ok("계속 쓰기", p.$(".ne-msg").hidden && !!p.$(".ne")); await p.to("#games"); await p.click('[data-do="save-leave"]'); ok("임시 저장하고 나가기", p.w.location.hash === "#games" && !p.$(".ne") && db.drafts[ID].title === "고치는 중");
  const ev2 = new p.w.Event("beforeunload", { cancelable: true }); p.w.dispatchEvent(ev2); ok("나간 뒤에는 묻지 않음", !ev2.defaultPrevented);
  await p.to("#write-" + ID); await p.click('[data-do="drop"]'); await p.click('[data-do="drop-yes"]'); ok("작성 중인 내용 버리기", !db.drafts[ID] && !!db.posts[ID] && p.w.location.hash === "#notice");
  await p.to("#write"); p.type("#ne-title", "버릴 글"); await p.to("#notice"); await p.click('[data-do="leave"]'); ok("저장하지 않고 나가기", !p.$(".ne") && !Object.keys(db.drafts).length);
  await p.to("#write"); p.type("#ne-title", "연결이 끊긴 글"); db.fail = true; await p.click('[data-do="save"]'); ok("저장에 실패하면 글이 남고 까닭을 알려 줌", /저장하지 못했습니다/.test(p.$(".ne-msg").textContent) && p.$("#ne-title").value === "연결이 끊긴 글" && !p.$('[data-do="save"]').disabled);
  db.fail = false; await p.click('[data-do="save"]'); ok("다시 누르면 저장", Object.values(db.drafts).some((d) => d.title === "연결이 끊긴 글") && p.$(".ne-msg").hidden);

  // 지우기와 비공개
  p = await open({ db, hash: "#notice-" + nid }); await p.click("[data-nt-del]"); ok("지우기 전에 물어봄", !!p.$(".nt-ask") && !!db.posts[nid]); p.save("e-ask"); await p.click('[data-nt-do="keep"]'); ok("그대로 두기", !p.$(".nt-ask") && !!db.posts[nid]);
  await p.click("[data-nt-del]"); await p.click('[data-nt-do="hide"]'); ok("비공개로 바꾸면 작성 중인 글로", !db.posts[nid] && db.drafts[nid].title === "1월 첫 주 업데이트" && p.w.location.hash === "#notice" && !/1월 첫 주/.test(p.$(".nt-rows").textContent));
  await p.to("#notice-" + ID); await p.click("[data-nt-del]"); await p.click('[data-nt-do="delete"]'); q = await open({ db, admin: null }); ok("파일의 글을 지우면 다시 나오지 않음", db.posts[ID].gone === true && q.$$(".nt-rows li").length === 0 && !q.$(".nt-none").hidden);

  // 서버의 글이 이상한 모양이어도 화면이 멈추지 않음
  const odd = { posts: { "x-1": { kind: "update", date: "2027-01-06", title: "이상한 글", summary: 3, body: "{" , edited: "어제" }, "x-2": { kind: "etc", date: "2027-01-06", title: "a", body: "{}" }, "x-3": { kind: "update", date: "2027-01-06", title: "단추", body: JSON.stringify({ words: "글자", sections: [["가", "나"], 3], link: { to: "javascript:alert(1)", text: "누르기" } }) } }, drafts: {} };
  p = await open({ db: odd, admin: null }); ok("틀린 글은 빼고 보임", p.$$(".nt-rows li").length === 3 && !p.errors.length, p.errors); await p.to("#notice-x-3"); ok("모르는 곳으로 가는 단추는 없음", p.$$(".nt-act button").length === 1); await p.to("#notice-x-1"); ok("내용이 깨진 글도 열림", p.$("#main h1").textContent === "이상한 글" && !p.errors.length);
  console.log("공지사항 글쓰기 시험: " + pass + " 통과, " + fail + " 실패"); process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
