/* 단계별 기능 가이드: 처음 그 기능이 필요해지거나(첫 아이템·첫 레벨업·첫 스킬 등) 처음 창을 열 때 한 번씩 알려 줍니다.
   - 트리거 카드: 화면 오른쪽 위에 "○ 키를 눌러 보세요"를 띄우고, 사용자가 그 창을 열면 사라집니다.
   - 창 안내: 창을 처음 열면 창 맨 위에 설명 상자가 나오고 '이해했어요'를 누르면 다시 나오지 않습니다.
   - 전체 매뉴얼은 H 키(기능 안내)에서 언제든 볼 수 있습니다. 개발 확인용 주소(dev=1)에서는 자동으로 나오지 않습니다. */
window.AU = window.AU || {};
(function () {
  "use strict";
  const AU = window.AU, h = (t, a, ...c) => { const e = document.createElement(t); for (const [k, v] of Object.entries(a || {})) { if (k === "class") e.className = v; else if (k === "text") e.textContent = v; else e.setAttribute(k, v); } for (const x of c.flat()) if (x != null) e.append(x.nodeType ? x : document.createTextNode(x)); return e; };
  const K = (a) => AU.keyLabel(AU.Input.bindings[a]);
  const off = () => /[?&]dev=1/.test(location.search) || (AU.Prologue && AU.Prologue.on);
  const flags = () => AU.G.S.flags;

  /* 트리거 카드: 어떤 창을 열라고 안내하는지(win)와 문구 */
  const TRIG = {
    item: { win: "inventory", title: "첫 물건을 얻었습니다", lines: () => ["얻은 물건은 가방에 들어갑니다.", "[" + K("inventory") + "] 키를 눌러 인벤토리를 열어 보세요."] },
    equip: { win: "equipment", title: "장비를 얻었습니다", lines: () => ["인벤토리에서 장비를 골라 [장착]할 수 있습니다.", "[" + K("equipment") + "] 키로 장비창을 열어 장착한 장비를 확인하세요."] },
    levelup: { win: "stats", title: "레벨이 올랐습니다", lines: () => ["능력치가 어떻게 달라졌는지 볼 수 있습니다.", "[" + K("stats") + "] 키를 눌러 스탯창을 열어 보세요."] },
    skill: { win: "skills", title: "스킬을 배웠습니다", lines: () => ["스킬은 {{단축 슬롯에 놓아야}} 쓸 수 있습니다.", "[" + K("skills") + "] 키를 눌러 스킬창을 열어 보세요."] },
    quest: { win: "quests", title: "퀘스트를 받았습니다", lines: () => ["진행 상황은 왼쪽 '목표'에 나옵니다.", "자세한 내용은 [" + K("quests") + "] 키 퀘스트창에서 볼 수 있습니다."] },
    map: { win: "worldmap", title: "다른 지역이 있습니다", lines: () => ["지역 이동과 설명은 월드맵에서 볼 수 있습니다.", "[" + K("worldmap") + "] 키를 눌러 보세요."] }
  };

  /* 창 안내: 창을 처음 열 때 창 위쪽에 나오는 설명 */
  const WIN = {
    inventory: () => ["가진 물건 목록입니다. 물건을 누르면 오른쪽에 설명이 나옵니다.", "회복약은 [사용], 장비는 [장착]을 누르면 바로 씁니다.", "재료는 마을 상인에게 팔 수 있습니다. 물건은 몬스터가 떨어뜨리면 바닥에서 [" + K("interact") + "] 키로 직접 줍습니다."],
    equipment: () => ["무기·모자·상의·하의·신발·목걸이를 끼는 곳입니다. 가운데에 입은 모습이 보여요.", "장비마다 착용 레벨(Lv.5·Lv.10)이 있고, 레벨이 모자라면 🔒 표시가 붙어요.", "방어력이 높을수록 받는 피해가 줄어요. 나보다 레벨이 높은 몬스터는 단단하고 아프게 때리니 레벨을 올려 도전하세요."],
    stats: () => {
      const P = AU.CONFIG.stats.perPoint, f = (k) => P[k] ? Object.entries(P[k]).map(([a, v]) => ({ atk: "공격력", hp: "최대 체력", dodge: "회피", crit: "치명타", eff: "스킬 효율", def: "방어력" }[a] || a) + " +" + v).join(", ") : "", L = AU.CONFIG.levels;
      return ["1단계 — 능력치가 하는 일: STR(힘)은 공격력(1점당 " + f("STR") + "), VIT(체력)은 최대 체력(1점당 " + f("VIT") + "), AGI(민첩)는 회피(1점당 " + f("AGI") + "), DEX(기교)는 치명타(1점당 " + f("DEX") + "), WIL(의지)은 스킬 피로도 감소(1점당 " + f("WIL") + ")입니다.",
        "2단계 — 포인트는 언제 생기나: 1~" + L.autoGrowthUntil + "레벨은 능력치가 자동으로 오릅니다. 포인트는 Lv." + L.autoGrowthUntil + " 제페토에게 '힘의 각성'을 받을 때 처음 " + L.freePointsOnJobChange + "점이 생기고, 그 뒤 레벨이 오를 때마다 " + L.freePointsPerLevel + "점씩 더해집니다.",
        "3단계 — 나누는 법: 원하는 능력치 옆 [＋] 버튼으로 포인트를 올려 보고, 마음에 들면 아래 [적용]을 눌러 확정합니다. 확정 전에는 [초기화]로 되돌릴 수 있습니다.",
        "4단계 — 알아둘 점: [적용]을 누르기 전까지는 포인트가 확정되지 않으니 천천히 나눠 보세요. 마음 스탯(PERMA)은 포인트가 아니라 일상 활동 미션으로만 오릅니다."];
    },
    skills: () => ["1단계 — 스킬 장착: 스킬은 {{단축 슬롯에 놓아야}} 쓸 수 있습니다. 위쪽 '단축 슬롯'은 1~5번이고, 아래 '배운 스킬'에서 스킬의 슬롯 버튼을 눌러 원하는 번호에 놓습니다. 빼려면 [해제]를 누르세요.",
      "2단계 — 사용 방법: 전투 중 장착한 슬롯 번호 키(1~5)를 누르면 그 스킬이 나갑니다. 기본 공격은 슬롯 없이 언제나 쓸 수 있습니다.",
      "3단계 — 사용하면 줄어드는 것: 스킬을 쓸 때마다 {{피로도}}(스킬을 쓸수록 쌓이는 수치, 화면 아래 피로도 바)가 쌓입니다. 체력이나 은화는 줄지 않습니다. 피로도가 가득 차면 {{스킬을 못 씁니다}}(기본 공격은 가능).",
      "4단계 — 피로도 회복: 모험일지의 '쉼' 일상 미션을 하면 하루 5번까지, 한 번에 지금 피로도의 절반이 회복됩니다. 5번을 넘기면 미션은 할 수 있지만 회복은 되지 않습니다. 피로회복제로도 줄일 수 있고, 매주 월요일에는 피로도가 0으로 풀립니다.",
      "5단계 — 새 스킬: 스킬은 레벨이 오르면 늘어나며, 새로 배우면 빈 슬롯에 자동으로 놓입니다."],
    quests: () => ["진행 중·완료한 퀘스트와 목표를 보는 곳입니다.", "머리 위에 ? 가 뜬 NPC에게 받고, 목표를 마치면 ▼ 가 뜬 NPC에게 돌아가 보고합니다.", "색으로 종류를 구분합니다: 금색 ★ 메인 이야기, 파란 ✦ 서브 이야기, 청록 ◆ 길드 의뢰(오늘·이번 주 반복).", "다음에 어디로 가야 하는지는 왼쪽 '목표'창에도 방향으로 나옵니다."],
    worldmap: () => ["갈 수 있는 지역과 이어진 길을 보여 줍니다.", "지역을 누르면 설명이 나오고, 실제 이동은 마을 끝의 출구(화살표)에서 위 방향키로 합니다."],
    journal: () => ["마음에 남은 장면 정리와 감정 메모, 일상 활동 미션, 마음 기록(설문과 내 방 바로가기)을 보는 곳입니다.", "미션은 선택 사항이며, 하면 마음 스탯(PERMA)과 훈련 포인트가 오릅니다.", "피로도를 줄이는 쉼 미션은 스킬을 배우는 Lv.10부터 열립니다."],
    shop: () => ["위쪽 목록에서 살 물건을, 가방에서 팔 물건을 고릅니다.", "{{은화가 모자라면}} 살 수 없습니다. 재료는 상인에게 팔아 은화로 바꿀 수 있습니다."]
  };

  const G = AU.Guide = {
    card: null, waiting: null, queue: [],
    seen(id) { return !!flags()["gd_" + id]; },
    mark(id) { flags()["gd_" + id] = true; },
    /* 트리거 카드 표시(한 번만) */
    trigger(id) {
      if (off() || this.seen(id) || !TRIG[id]) return;
      this.mark(id); this.queue.push(id); this.next();
    },
    next() {
      if (this.card || !this.queue.length) return;
      const id = this.queue.shift(), T = TRIG[id], root = document.getElementById("ui"); if (!root) return;
      // 이미 그 창을 한 번이라도 열어 봤다면 카드가 필요 없음
      if (flags()["gdw_" + T.win]) return this.next();
      const card = h("div", { class: "guidecard" }, h("div", { class: "gtitle", text: T.title }), T.lines().map((l) => h("p", null, AU.keyRich(l))), h("button", { type: "button", class: "gclose", text: "나중에" }));
      card.querySelector(".gclose").onclick = () => this.dismiss();
      root.append(card); this.card = card; this.waiting = T.win;
    },
    dismiss() { if (this.card) { this.card.remove(); this.card = null; this.waiting = null; } this.next(); },
    /* UI.open에서 호출: 기다리던 창이 열리면 카드를 닫음 */
    opened(name) { if (this.waiting === name) this.dismiss(); if (this.card) this.card.style.display = "none"; },
    closed() { if (this.card) this.card.style.display = ""; },
    /* 창 안내 상자(처음 열 때만, 창 맨 위에 붙음). renderWin마다 호출되어도 '이해했어요'를 누르기 전까지 유지 */
    winBox(name) {
      if (off() || !WIN[name] || flags()["gdw_" + name]) return null;
      const lines = WIN[name](), box = h("div", { class: "guidebox" }, h("b", { text: "처음 열었네요 — 이 창은 이렇게 씁니다" }), h("ul", null, lines.map((l) => h("li", null, AU.keyRich(l)))));
      const b = h("button", { type: "button", class: "btn primary", text: "이해했어요" }); b.onclick = () => { flags()["gdw_" + name] = true; AU.G.save("guide"); if (AU.UI.cur) AU.UI.renderWin(); };
      box.append(b); return box;
    }
  };
  AU.Ev.on("levelup", () => G.trigger("levelup"));
  AU.Ev.on("jobchange", () => G.trigger("skill"));
  // 11-30: 한 번에 여러 레벨이 올라 5를 건너뛰어도, 또는 이미 Lv.5 이상인데 설명을 못 본 경우에도(지역 이동 때) 한 번 보여 줌
  const dashGuide = (e, late) => {
    if (!e || e.level < AU.CONFIG.dash.level || flags().gd_dash) return;
    if (!late) AU.G.toast("이동기를 배웠습니다! [" + K("dash") + "] 키 — 최대 3번 충전, 10초마다 1번 충전", "good");
    if (off() || !AU.RealBridge || !AU.RealBridge.prompt) return;
    flags().gd_dash = true; AU.G.save("guide");
    const D = AU.CONFIG.dash;   // Lv.5 이동기 설명(한 번만): 레벨업 연출이 끝난 뒤 안내창을 띄움
    setTimeout(() => AU.RealBridge.prompt("새 기술: 이동기를 배웠어요",
      "바라보는 방향으로 짧게 빠르게 달려 나가는 기술입니다.\n\n[" + K("dash") + "] 키를 누르면 쓸 수 있고, 달리는 동안은 잠깐 공격을 받지 않습니다.\n\n최대 **" + D.max + "번**까지 모아 둘 수 있고, **" + D.recharge + "초마다 1번**씩 다시 채워집니다. 화면 아래 이동기 칸의 ●○로 남은 횟수를 볼 수 있어요.\n\n몬스터의 공격을 피하거나 먼 거리를 빠르게 지나갈 때 써 보세요.",
      [{ text: "알겠어요", value: "ok", primary: true }]), late ? 1200 : 2800);
  };
  AU.Ev.on("levelup", (e) => dashGuide(e, false));
  /* 11-30 Lv.11 스탯 분배 설명(한 번만): 레벨업마다 포인트가 생기기 시작하는 때. 이미 지났는데 못 봤으면 다음 지역 이동 때 */
  const statLv = AU.CONFIG.levels.autoGrowthUntil + 1;
  const statGuide = (lv, late) => {
    if (lv < statLv || flags().gd_stat || off() || !AU.RealBridge || !AU.RealBridge.prompt) return;
    flags().gd_stat = true; AU.G.save("guide");
    const P = AU.CONFIG.stats.perPoint, L = AU.CONFIG.levels;
    setTimeout(() => AU.RealBridge.prompt("스탯 포인트를 나눠 보세요",
      "이제부터 레벨이 오를 때마다 **스탯 포인트 " + L.freePointsPerLevel + "점**이 생겨요. 지금 남은 포인트는 **" + AU.G.S.freePoints + "점**이에요.\n\n" +
      "· **STR(힘)** 공격력 +" + P.STR.atk + " — 몬스터를 빨리 잡고 싶을 때\n· **VIT(체력)** 최대 HP +" + P.VIT.hp + ", 방어력 +" + P.VIT.def + " — 오래 버티고 싶을 때\n· **AGI(민첩)** 회피 +" + P.AGI.dodge + "% — 공격을 피하고 싶을 때\n· **DEX(기교)** 치명타 +" + P.DEX.crit + "% — 한 방을 크게\n· **WIL(의지)** 스킬 피로도 감소 — 스킬을 자주 쓸 때\n\n" +
      "나보다 레벨이 높은 몬스터는 단단하고 아프게 때려요. 포인트를 꼭 나눠 두세요. 스탯창은 [" + K("stats") + "] 키로 열어요.",
      [{ text: "스탯창 열기", value: "go", primary: true }, { text: "나중에", value: "later" }]).then((v) => { if (v === "go" && AU.UI) AU.UI.open("stats"); }), late ? 1200 : 2800);
  };
  AU.Ev.on("levelup", (e) => { if (e) statGuide(e.level, false); });
  AU.Ev.on("mapchange", () => { try { const S = AU.G && AU.G.S; if (S && !S.flags.gd_stat && S.level >= statLv && S.flags.gd_dash) statGuide(S.level, true); /* 이동기 설명과 겹치지 않게(이동기 먼저, 다음 이동 때 스탯) */ } catch (e) { /* 무시 */ } });
  AU.Ev.on("mapchange", () => { try { const S = AU.G && AU.G.S; if (S && !S.flags.gd_dash && S.level >= AU.CONFIG.dash.level) dashGuide({ level: S.level }, true); } catch (e) { /* 무시 */ } });
  AU.Ev.on("awaken", () => G.trigger("skill"));
  AU.Ev.on("mapchange", () => { if (AU.G && AU.G.S && AU.G.S.map && AU.MAPS[AU.G.S.map] && !AU.MAPS[AU.G.S.map].safe) G.trigger("map"); });
})();
