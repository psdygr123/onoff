/* 홈페이지 공지사항 시험(jsdom: 브라우저 없이 화면 코드만 돌림). 저장소 맨 위 폴더의 파일을 그대로 읽음.
   실행: NODE_PATH=<jsdom이 있는 node_modules> node tests/notice_board.js
   OUT=<폴더> 를 주면 그린 화면의 HTML을 남김(그림으로 볼 때 씀) */
const fs = require("fs"), path = require("path"), { JSDOM, VirtualConsole } = require("jsdom");
const ROOT = path.join(__dirname, "..", "..", ".."), read = (f) => fs.readFileSync(path.join(ROOT, f), "utf8");
const INDEX = read("index.html");
const FILES = [...INDEX.matchAll(/<script src="([^"]+)"/g)].map((m) => m[1].split("?")[0]).filter((f) => !/^https?:|guard\.js|boot\.js/.test(f));
let pass = 0, fail = 0;
const ok = (name, v, more) => { if (v) pass++; else { fail++; console.log("실패:", name, more === undefined ? "" : more); } };

function open({ now, hash = "", store = {}, edit, demo }) {
  const errors = [], vc = new VirtualConsole();
  vc.on("jsdomError", (e) => { if (!/Not implemented/.test(e.message)) errors.push(e.message); });
  const dom = new JSDOM(INDEX.replace(/<script[^>]*><\/script>/g, ""), { url: "https://example.test/onoff/" + hash, runScripts: "outside-only", pretendToBeVisual: true, virtualConsole: vc });
  const w = dom.window, at = Date.parse(now);
  w.eval("Date.now = function () { return " + at + "; };");
  w.matchMedia = () => ({ matches: false, addEventListener() {}, addListener() {} }); w.scrollTo = () => {};
  Object.entries(store).forEach(([k, v]) => w.localStorage.setItem(k, v));
  for (const f of FILES) {
    w.eval(read(f));
    if (edit && f === "js/notices.js") edit(w.OnOff.NOTICES);
    // 서버(Firebase)는 부르지 않고, 연결된 사이트처럼만 보이게 함
    if (f === "js/cloud.js") w.OnOff.Cloud = new Proxy({ enabled: true, ready: Promise.resolve() }, { get: (t, k) => (k in t ? t[k] : () => Promise.resolve()) });
  }
  if (demo) w.OnOff.State.demoLogin();
  w.OnOff.App.start();
  const $ = (s) => w.document.querySelector(s), $$ = (s) => [...w.document.querySelectorAll(s)];
  const to = (h) => new Promise((r) => { w.addEventListener("hashchange", () => setTimeout(r, 0), { once: true }); w.location.hash = h; });
  const click = (el) => el.dispatchEvent(new w.MouseEvent("click", { bubbles: true, cancelable: true }));
  const save = (name) => { if (process.env.OUT) fs.writeFileSync(path.join(process.env.OUT, name + ".html"), '<body class="' + w.document.body.className + '">' + w.document.body.innerHTML + "</body>"); };
  return { w, $, $$, to, click, errors, save };
}
const DAY31 = "2026-12-31T12:00:00+09:00", AFTER = "2027-01-09T12:00:00+09:00", PLAN = /const PLAN = \{[^}]*\}/.exec(read("js/usage.js"))[0], CLOSED = { ["onoff-usage-notice:" + /start: "([^"]+)"/.exec(PLAN)[1] + (/fixed: "[^"]/.test(PLAN) ? ":2" : "")]: "1" };   // 닫은 표시의 이름은 js/usage.js barKey 와 같게(안내를 고쳐 다시 알리면 이름이 바뀜)
// 실제 글에 기대지 않는 시험용 개인정보 글(올린 글이 업데이트뿐이어도 띠와 겹치지 않는지 볼 수 있게)
const PRIV = { id: "test-privacy", kind: "privacy", date: "2026-12-31", title: "시험용 개인정보 공지", sections: [["항목", [["가", "나"]]]], link: { text: "비교해 보기", to: "privacy" } };
const addPriv = (a) => a.unshift(PRIV);
const shown = (p) => p.$$(".nt-rows li").filter((l) => !l.hidden);

(async () => {
  // 목록
  let p = open({ now: DAY31, hash: "#notice", store: CLOSED, edit: addPriv });
  const N = p.w.OnOff.NOTICES;
  ok("적힌 글이 모두 목록에 나옴", p.$$(".nt-rows li").length === N.length && N.length > 0);
  ok("목록 제목", p.$("#main h1").textContent === "공지사항");
  ok("위 메뉴에 현재 표시", p.$('.nav a[href="#notice"]').getAttribute("aria-current") === "page");
  ok("주소가 겹치지 않음", new Set(N.map((n) => n.id)).size === N.length);
  p.click(p.$('[data-nt="update"]'));
  ok("업데이트만 보기", shown(p).length > 0 && shown(p).every((l) => l.dataset.kind === "update"));
  const first = PRIV;
  await p.to("#notice-" + first.id); await p.to("#notice");
  ok("글을 읽고 와도 갈래가 그대로", p.$('[data-nt="update"]').getAttribute("aria-pressed") === "true" && shown(p).every((l) => l.dataset.kind === "update"));

  // 글마다 주소가 있고, 단추가 가는 화면이 실제로 있음
  for (const n of N) {
    await p.to("#notice-" + n.id); p.save("post-" + n.id);
    ok("글 화면 " + n.id, p.$("#main h1").textContent === n.title && p.$$(".nt-post section:not(.nt-words)").length === n.sections.length);
    ok("업데이트 글은 개발자의 말이 항목보다 앞에 있음 " + n.id, n.kind !== "update" || (p.$(".nt-post section").className === "nt-words" && p.$$(".nt-words p").length === n.words.length));
    ok("항목마다 설명이 있음 " + n.id, p.$$(".nt-post li").length > 0 && p.$$(".nt-post li").every((l) => l.querySelector("b") && l.querySelector("span")));
    ok("단추가 가는 화면 " + n.id, !n.link || !!p.w.OnOff.Views[n.link.to.split("-")[0]]);
    ok("이메일 주소와 대표자 이름이 없음 " + n.id, !/@|대표/.test(p.$("#main").textContent));
  }
  await p.to("#notice-" + first.id); p.click(p.$('.nt-act [data-to="privacy"]')); await new Promise((r) => setTimeout(r, 30));
  ok("처리방침의 비교표로 이어짐", p.w.location.hash === "#privacy" && !!p.$(".usage-diff"));
  await p.to("#notice-no-such"); ok("없는 글", /찾으시는 공지가 없습니다/.test(p.$("#main").textContent));
  await p.to("#notice-%3Cimg%20src=x%3E"); ok("이상한 주소", !p.$("#main img") && /찾으시는 공지가 없습니다/.test(p.$("#main").textContent));
  ok("오류 없음", !p.errors.length, p.errors);

  // 첫 화면의 한 줄: 안내 띠가 떠 있으면 업데이트 글, 닫았으면 가장 새로운 글
  p = open({ now: DAY31, edit: addPriv }); p.save("home-bar");
  ok("안내 띠가 있을 때는 업데이트 글", !!p.$("#usage-bar") && p.$(".nt-strip .nt-kind").textContent === "업데이트");
  ok("한 줄은 배너 바로 아래", p.$(".banner").nextElementSibling.className === "nt-strip");
  p = open({ now: DAY31, store: CLOSED, edit: addPriv }); p.save("home");
  ok("안내 띠를 닫았을 때는 맨 위의 글", !p.$("#usage-bar") && p.$(".nt-strip .nt-title").getAttribute("href") === "#notice-" + p.w.OnOff.Notice.list[0].id);
  p = open({ now: DAY31, edit: (a) => { a.splice(0, a.length, PRIV); } });
  ok("보일 글이 없으면 줄도 없음", !p.$(".nt-strip") && !!p.$(".statement"));
  p = open({ now: AFTER, hash: "#notice" });
  const M = p.w.OnOff.NOTICES.length;
  ok("시행일 뒤에도 열림", p.$$(".nt-rows li").length === M && !p.errors.length, p.errors);

  open({ now: DAY31, hash: "#notice", store: CLOSED }).save("list");

  // 태그는 글자로, 틀린 글은 건너뜀, 날짜가 새로운 순서
  p = open({ now: DAY31, hash: "#notice", edit: (a) => a.push(
    { id: "x-1", kind: "update", date: "2027-01-02", title: "<img src=x>", summary: "<b>", lead: "<em>", words: ["<em>"], facts: [["<u>", "<u>"]], sections: [["<i>", [["<i>", "<a>"]]]], tail: "<i>", link: { text: "<s>", to: '"><img src=x>' } },
    { id: "Bad ID", kind: "update", date: "2027-01-03", title: "a" }, { id: "x-2", kind: "etc", date: "2027-01-03", title: "a" }, null) });
  ok("새 날짜가 맨 위, 틀린 글 셋은 빠짐", p.$(".nt-rows b").textContent === "<img src=x>" && p.$$(".nt-rows li").length === M + 1);
  await p.to("#notice-x-1"); ok("태그가 글자로 보임", p.$("#main h1").textContent === "<img src=x>" && !p.$("#main img, #main i, #main em, #main u, #main s"));
  p = open({ now: DAY31, hash: "#notice", edit: (a) => { a.length = 0; } }); ok("글이 하나도 없을 때", !p.$(".nt-none").hidden);

  // 하단 메뉴: 만든 화면만
  const foot = p.$$(".foot-cols a").map((a) => a.getAttribute("href").slice(1));
  ok("하단 메뉴에 빈 링크 없음", foot.length > 0 && foot.every((f) => p.w.OnOff.Views[f]), foot.join());
  ok("하단 메뉴에 공지사항·문의·약관·처리방침", ["notice", "contact", "terms", "privacy"].every((f) => foot.includes(f)), foot.join());

  // 게임 화면의 단추: 새 탭에서 열려 하던 게임이 닫히지 않음
  p = open({ now: DAY31, hash: "#play-autelia", store: CLOSED, demo: true }); p.save("play");
  const b = p.$('.play-acts a[href="#notice"]');
  ok("게임 화면 단추는 새 탭", !!b && b.target === "_blank" && b.rel === "noopener", p.w.location.hash);
  console.log("공지사항 시험: " + pass + " 통과, " + fail + " 실패");
  process.exit(fail ? 1 : 0);
})();
