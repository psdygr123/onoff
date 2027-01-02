/* 계정 기록과 기기 기록 맞추기(2027-01-02).
   - 계정(서버)에 있는 기록이 기준입니다. 로그인하면 어느 기기에서든 그 기록으로 이어 합니다. 기기의 기록은 인터넷이 끊겼거나 아직 올리지 못했을 때를 위한 임시 보관입니다.
   - 기기마다 '계정과 마지막으로 맞춘 기록'의 지문을 적어 둡니다(onoff-sync:<계정>:<게임>). 그래서 기기 시계를 믿지 않고도 누가 바뀌었는지 압니다.
       기기만 바뀜 → 계정에 올림   ·   계정만 바뀜 → 계정 것을 받음   ·   둘 다 바뀜 → 어느 것을 쓸지 여쭘
   - 고르지 않은 쪽은 지우지 않고 이 기기에 보관합니다(onoff-backup:<계정>:<게임>). 마이페이지에서 되돌릴 수 있습니다.
   - 저장 직전에 다른 기기가 먼저 저장했는지 보는 일은 js/cloud.js의 setGameData가 합니다.
   새 게임을 넣으려면 아래 GAMES에 한 벌을 더하면 됩니다. */
window.OnOff = window.OnOff || {};
OnOff.Sync = (function () {
  "use strict";
  const obj = (x) => !!x && typeof x === "object" && !Array.isArray(x), S = () => OnOff.State, KEEP = 12;
  const read = (k) => { try { const v = JSON.parse(localStorage.getItem(k) || "null"); return v; } catch (e) { return null; } };
  const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } };
  const sorted = (v) => (Array.isArray(v) ? v.map(sorted) : obj(v) ? Object.keys(v).sort().reduce((o, k) => { o[k] = sorted(v[k]); return o; }, {}) : v);
  const hash = (v) => OnOff.Cloud.hash(JSON.stringify(sorted(v)));
  const without = (v, ks) => { const o = Object.assign({}, v); ks.forEach((k) => delete o[k]); return o; };

  /* 게임마다: slots(칸 이름), local/save(기기에서 읽고 쓰기), pick(계정 기록에서 칸 꺼내기), pack(계정에 올릴 묶음), blank(시작만 한 기록), sig(진행의 지문), info(고르는 화면에 보일 내용) */
  const FARM_XP = [0, 0, 10, 30, 60, 100, 150, 220, 300, 400], FARM_HOUSE = ["", "천막", "오두막", "나무집", "2층집"];   // games/farm/index.html 의 LV_XP, HOUSE 와 같아야 함
  const GAMES = {
    farm: {
      title: "나의 작은 농장", slots: ["farm"],
      key: (uid) => "onoff.farm.v1@" + uid + ":farm", ok: (v) => obj(v) && Array.isArray(v.tiles) && v.tiles.length === 81,
      local(uid) { const v = read(this.key(uid)); return this.ok(v) ? v : null; },
      save(uid, slot, v) { return write(this.key(uid), v); },
      pick(gd) { return this.ok(gd) ? gd : null; },
      pack(uid) { return this.local(uid); },
      blank: (v) => !v.xp && (v.house || 1) < 2 && v.tiles.every((t) => ["grass", "locked", "house"].includes(t.s)) && v.tiles.filter((t) => t.s === "locked").length === 56,
      sig: (v) => hash(without(v, ["updatedAt", "created", "v", "seenIntro", "seenGuide"])),
      info(v) {
        let lv = 1; for (let i = 2; i < FARM_XP.length; i++) if ((v.xp || 0) >= FARM_XP[i]) lv = i;
        const n = (f) => v.tiles.filter(f).length, field = n((t) => t.s === "plot" || t.s === "crop"), b = n((t) => t.s === "bld"), open = 81 - n((t) => t.s === "locked");
        return { name: "레벨 " + lv, rank: v.xp || 0, at: v.updatedAt, rows: [["경험치", String(v.xp || 0)], ["집", FARM_HOUSE[v.house] || "천막"], ["땅", open + "칸, 밭 " + field + "칸" + (b ? ", 건물·장식 " + b + "개" : "")]] };
      }
    }
  };

  const on = () => !!(OnOff.Cloud && OnOff.Cloud.enabled && OnOff.Cloud.hash), markKey = (uid, g) => "onoff-sync:" + uid + ":" + g, bakKey = (uid, g) => "onoff-backup:" + uid + ":" + g;
  const mark = (uid, g) => { const m = read(markKey(uid, g)); return obj(m) ? m : {}; };
  const setMark = (uid, g, slot, sig) => { const m = mark(uid, g); if (m[slot] === sig) return; m[slot] = sig; write(markKey(uid, g), m); };

  /* 한 칸을 어떻게 할지: same(같음) · up(기기 것을 올림) · down(계정 것을 받음) · ask(둘 다 바뀜) · none */
  function decide(D, l, a, base) {
    if (!l && !a) return "none"; if (!a) return D.blank(l) ? "none" : "up"; if (!l) return "down";
    const sl = D.sig(l), sa = D.sig(a); if (sl === sa) return "same";
    if (sl === base || D.blank(l)) return "down"; if (sa === base || D.blank(a)) return "up";
    return "ask";
  }
  function plan(uid, g) { const D = GAMES[g], gd = S().getGameData(g), m = mark(uid, g); return D.slots.map((slot) => { const l = D.local(uid, slot), a = D.pick(gd, slot); return { slot, l, a, act: decide(D, l, a, m[slot]) }; }); }

  /* ---------- 보관 ---------- */
  const backups = (uid, g) => { const b = read(bakKey(uid, g)); return Array.isArray(b) ? b : []; };
  const keep = (uid, g, slot, from, data) => write(bakKey(uid, g), [{ at: Date.now(), slot, from, data }].concat(backups(uid, g)).slice(0, KEEP));

  /* 정한 대로 기기와 계정을 맞춤. 보관에 실패하면 아무것도 바꾸지 않음 */
  function apply(uid, g, list) {
    const D = GAMES[g], chosen = list.filter((x) => x.asked);
    for (const x of chosen) if (!keep(uid, g, x.slot, x.act === "up" ? "account" : "device", x.act === "up" ? x.a : x.l)) return false;
    let push = false;
    for (const x of list) {
      if (x.act === "down" && !D.save(uid, x.slot, x.a)) return false;
      if (x.act === "up") push = true;
      if (x.a) setMark(uid, g, x.slot, D.sig(x.a));   // 여기까지의 계정 기록은 확인함
    }
    if (push) S().setGameData(g, D.pack(uid));
    return true;
  }

  /* 로그인하거나 홈페이지를 열었을 때: 기기에만 있던 기록을 올림. 계정에 다른 기록이 있으면 건드리지 않고 게임을 열 때 여쭘 */
  function sweep(uid) {
    const u = S().user; if (!on() || !u || u.id !== uid || u.demo) return;
    Object.keys(GAMES).forEach((g) => { try { if (!OnOff.Cloud.knowsGameData || !OnOff.Cloud.knowsGameData(uid, g)) return; const p = plan(uid, g); if (p.some((x) => x.act === "up") && !p.some((x) => x.act === "ask" || x.act === "down")) apply(uid, g, p); } catch (e) { console.warn(e); } });
  }

  /* 게임을 열기 직전. true = 열어도 됨 · "later" = 고르지 않음 · "offline" = 계정도 기기도 기록을 알 수 없음 */
  async function settle(g) {
    const u = S().user, D = GAMES[g]; if (!on() || !u || u.demo || !OnOff.Cloud.getGameData) return true;
    if (!D) { if (S().gameDataHeld(g)) await S().refreshGameData(g); return true; }
    const fresh = await S().refreshGameData(g); if (!S().user || S().user.id !== u.id) return "later";
    if (!fresh && !OnOff.Cloud.knowsGameData(u.id, g)) return D.slots.some((k) => D.local(u.id, k)) ? true : "offline";   // 끊긴 동안은 기기 기록으로 하고, 다시 연결되면 맞춤
    const p = plan(u.id, g), ask = p.filter((x) => x.act === "ask");
    if (ask.length) { const r = await choose(D, ask); if (!r) return "later"; ask.forEach((x) => { x.act = r[x.slot]; x.asked = true; }); }
    if (!apply(u.id, g, p)) { OnOff.UI.toast("이 기기에 보관할 공간이 모자라 아무것도 바꾸지 않았어요."); return "later"; }
    return true;
  }

  /* ---------- 고르는 창 ---------- */
  const when = (t) => { const d = new Date(typeof t === "number" ? t : Date.parse(t)); return isNaN(d) || d.getFullYear() < 2020 ? "알 수 없음" : d.toLocaleString("ko-KR", { year: "numeric", month: "long", day: "numeric", hour: "numeric", minute: "2-digit" }); };
  function choose(D, list) {
    const esc = OnOff.UI.esc, NAME = { up: "이 기기에 있던 기록", down: "내 계정에 있는 기록" };
    const card = (x, act, v, other) => { const i = D.info(v), more = i.rank > D.info(other).rank;
      return `<label class="sync-card"><input type="radio" name="sync-${x.slot}" value="${act}"><span class="sync-body"><small>${NAME[act]}</small><b>${esc(i.name)}${more ? ` <em>더 많이 진행함</em>` : ""}</b>
        <span class="sync-rows">${i.rows.map(([a, b]) => `<span><i>${esc(a)}</i>${esc(b)}</span>`).join("")}<span><i>저장</i>${esc(when(i.at))}</span></span></span></label>`; };
    return new Promise((done) => {
      const d = document.createElement("dialog"), back = document.activeElement; d.className = "reask sync-dlg"; d.setAttribute("aria-labelledby", "sync-h");
      d.innerHTML = `<div class="reask-in"><h2 id="sync-h">어느 기록으로 이어 할까요?</h2>
        <p class="reask-sub">이 기기와 내 계정에 서로 다른 ${esc(D.title)} 기록이 있습니다. 고른 기록이 내 계정의 기록이 되어, 앞으로 어느 기기에서든 그 기록으로 이어집니다.</p>
        ${list.map((x) => `<div class="sync-slot" role="radiogroup" aria-label="${esc(x.label || D.title)}">${x.label ? `<h3>${esc(x.label)}</h3>` : ""}<div class="sync-pair">${card(x, "up", x.l, x.a)}${card(x, "down", x.a, x.l)}</div></div>`).join("")}
        <p class="sync-note">고르지 않은 기록은 지우지 않고 이 기기에 보관합니다. 마이페이지에서 되돌릴 수 있습니다.</p>
        <div class="err-msg" role="alert"></div>
        <div class="reask-act"><button class="btn ghost" type="button" data-s="later">나중에 고르기</button><button class="btn" type="button" data-s="ok">이 기록으로 이어 하기</button></div></div>`;
      const end = (r) => { window.removeEventListener("hashchange", gone); d.close(); d.remove(); if (back && back.focus) try { back.focus(); } catch (e) { /* 무시 */ } done(r); }, gone = () => end(null);
      d.addEventListener("cancel", (e) => { e.preventDefault(); end(null); }); window.addEventListener("hashchange", gone);
      d.addEventListener("click", (e) => { const b = e.target.closest("[data-s]"); if (!b) return; if (b.dataset.s === "later") return end(null);
        const r = {}; list.forEach((x) => { const c = d.querySelector(`input[name="sync-${x.slot}"]:checked`); if (c) r[x.slot] = c.value; });
        if (Object.keys(r).length < list.length) { const m = d.querySelector(".err-msg"); m.textContent = "이어 할 기록을 골라 주세요."; m.classList.add("show"); return; } end(r); });
      document.body.append(d); d.showModal();
    });
  }

  /* ---------- 마이페이지: 보관한 기록 ---------- */
  const all = (uid) => Object.keys(GAMES).flatMap((g) => backups(uid, g).map((b, i) => ({ g, i, b })));
  function box() {
    const u = S().user; if (!on() || !u || u.demo) return ""; const list = all(u.id); if (!list.length) return ""; const esc = OnOff.UI.esc;
    return `<section class="panel" id="sec-kept" aria-labelledby="h-kept"><h2 id="h-kept">보관한 게임 기록</h2>
      <p style="font-size:var(--fs-sm);color:var(--ink-2)">기록을 고를 때 쓰지 않은 기록입니다. 이 기기에만 있고, 되돌리면 지금 기록이 대신 여기에 보관됩니다.</p>
      <ul class="sync-kept">${list.map(({ g, i, b }) => { const D = GAMES[g], f = D.info(b.data, b.slot); return `<li><span><b>${esc(D.title)} · ${esc(f.name)}</b><small>${esc(f.rows.map(([a, x]) => a + " " + x).join(" · "))} · ${esc(when(f.at))}에 저장</small></span><button class="btn ghost sm" type="button" data-kept="${g}:${i}:${b.at}">이 기록으로 되돌리기</button></li>`; }).join("")}</ul></section>`;
  }
  async function restore(id) {
    const [g, i, at] = id.split(":"), u = S().user, D = GAMES[g]; if (!u || !D) return false;
    if ((await settle(g)) !== true) return false;
    const list = backups(u.id, g), n = list.findIndex((b, k) => String(b.at) === at && (k === +i || list.filter((y) => String(y.at) === at).length === 1)); if (n < 0) return false;
    const b = list[n], cur = D.local(u.id, b.slot); list.splice(n, 1); if (cur) list.unshift({ at: Date.now(), slot: b.slot, from: "device", data: cur });
    const data = Object.assign({}, b.data); D.touch ? D.touch(data) : (data.updatedAt = Date.now());
    const before = localStorage.getItem(bakKey(u.id, g));
    if (!write(bakKey(u.id, g), list)) return false;
    if (!D.save(u.id, b.slot, data)) { localStorage.setItem(bakKey(u.id, g), before); return false; }
    S().setGameData(g, D.pack(u.id)); return true;
  }

  return {
    has: (g) => !!GAMES[g], sweep, settle, box, restore, decide: (g, l, a, base) => decide(GAMES[g], l, a, base),
    /* 계정에 들어간 것이 확인됨(js/store.js) */
    landed(uid, g, data) { const D = GAMES[g]; if (D) D.slots.forEach((k) => { const v = D.pick(data, k); setMark(uid, g, k, v ? D.sig(v) : ""); }); },
    /* 로그아웃 때 기기에서 지워도 되는지 */
    notSent(uid, g, v, sent) { const D = GAMES[g]; if (!D.ok(v) || D.blank(v)) return false; const sl = D.sig(v), a = D.pick(sent, D.slots[0]); return !(mark(uid, g)[D.slots[0]] === sl || (a && D.sig(a) === sl)); }
  };
})();
