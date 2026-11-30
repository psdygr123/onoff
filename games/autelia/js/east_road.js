/* 12-01 막간 지역: 동쪽 해안 절벽길(east_road)
   - 1막(아지트 심부의 움브라)을 마치면 포르투 노바 동쪽 끝의 '동쪽 길'이 열림.
   - 2막 본 이야기는 팀에서 정하므로, 여기서는 1막의 검은 결정 흔적을 동쪽에서 다시 확인하는 서브 의뢰 3단계(막간)만 둠.
     길은 무너진 다리 앞에서 끊기고 "그 너머는 2막에서"로 마무리.
   - 몬스터 3종은 기존 그림(들여우·멧돼지)에 색 필터(tint)를 씌운 '검은 결정에 물든' 변이종. 최대 레벨(15) 플레이어에 맞춘 세기. */
window.AU = window.AU || {};
(function () {
  const BG = (n) => ({ path: "assets/bg/" + n + ".webp" });
  Object.assign(AU.ASSETS, { east_road_a: BG("east_road_a"), east_road_b: BG("east_road_b") });

  /* ---------- 몬스터: 기존 그림 + 색 필터 ---------- */
  const F = AU.MONSTERS.fox, B = AU.MONSTERS.wild_boar;
  AU.MONSTERS.ash_fox = Object.assign({}, F, { name: "잿빛 들여우", lv: 13, hp: 480, atk: 52, speed: 95, chase: 170, exp: 480, silver: [8, 18], silverRate: 0.16,
    drops: [["fur", 0.2, 1, 2], ["fox_tail", 0.08], ["potion", 0.06]], sw: Math.round(F.sw * 1.08), tint: "grayscale(0.75) brightness(0.82) contrast(1.15)" });
  AU.MONSTERS.dark_boar = Object.assign({}, B, { name: "검은 엄니 멧돼지", lv: 15, hp: 720, atk: 62, exp: 650, silver: [10, 24], silverRate: 0.18,
    drops: [["boar_tusk", 0.2], ["black_crystal", 0.35, 1, 1, "q_e2"], ["potion", 0.07]], tint: "brightness(0.5) saturate(0.45) contrast(1.25) drop-shadow(0 0 4px rgba(170, 110, 255, 0.75))" });
  AU.MONSTERS.crystal_boar = Object.assign({}, B, { name: "검은 결정 우두머리", lv: 16, hp: 2600, atk: 70, exp: 1500, silver: [60, 90], silverRate: 1, chase: 260,
    drops: [["potion", 0.5, 1, 2]], sw: Math.round(B.sw * 1.35), w: Math.round(B.w * 1.3), h: Math.round(B.h * 1.3), elite: true, noRespawn: true,   // 우두머리: 쓰러뜨리면 지역에 다시 들어올 때까지 나오지 않음(은화 반복 사냥 방지)
    tint: "brightness(0.42) saturate(0.35) contrast(1.35) drop-shadow(0 0 9px rgba(190, 120, 255, 0.95))" });

  /* ---------- 맵 ---------- */
  const W = 2640;   // 배경 두 장을 게임 높이 720에 맞추면 1362 + 1279px(첫 장은 길 높이를 맞추려고 아래를 조금 잘라 더 넓음)
  AU.MAPS.east_road = {
    name: "동쪽 해안 절벽길", bg: "east_road_a", bgs: ["east_road_a", "east_road_b"], width: W, safe: false,
    platforms: [{ x: 0, y: 590, w: W }], ropes: [],
    portals: [{ x: 50, to: "porto", toX: AU.MAPS.porto.width - 170, label: "포르투 노바" },
              { x: W - 60, to: "east_road", toX: W - 60, label: "무너진 다리", lock: "다리가 무너져 더는 갈 수 없습니다. 이 너머의 이야기는 2막에서 이어집니다." }],
    npcs: [],
    spawns: [
      { type: "ash_fox", x: 420 }, { type: "ash_fox", x: 700 }, { type: "ash_fox", x: 980 }, { type: "ash_fox", x: 1260 },
      { type: "dark_boar", x: 1560 }, { type: "dark_boar", x: 1800 }, { type: "dark_boar", x: 2020 },
      { type: "crystal_boar", x: 2400, min: 2250, max: 2540 }
    ],
    start: 120,
    area: { x: 90, y: 40, desc: "포르투 노바 동쪽 문 밖의 해안 절벽길입니다. 안쪽으로 갈수록 바위틈에 검은 결정이 돋아 있고, 물든 짐승들이 돌아다닙니다. 끝은 무너진 다리입니다." }
  };
  // 포르투 노바 동쪽 끝 '동쪽 길': 1막(움브라)을 마치면 열림
  const gate = (AU.MAPS.porto.portals || []).find((p) => p.label === "동쪽 길");
  if (gate) { delete gate.lock; Object.assign(gate, { to: "east_road", toX: 120, reqQuest: "q_h1f", reqText: "아직은 갈 수 없는 길입니다. 1막을 마치면 열립니다." }); }
  AU.AREA_LINKS.push(["porto", "east_road"]);
  const south = AU.WORLD_REGIONS.find((r) => r.id === "south"); if (south && !south.maps.includes("east_road")) south.maps.push("east_road");

  /* ---------- 막간 의뢰 3단계(길드장 카시안) ---------- */
  const base = { type: "sub", giver: "porto_foreman", minLevel: 14 };
  AU.QUESTS.q_e1 = Object.assign({}, base, {
    title: "[막간] 동쪽 길의 잿빛 여우", pre: ["q_h1f"], area: "east_road",
    desc: "동쪽 해안 절벽길의 잿빛 들여우를 8마리 처치합니다.", objectives: [{ kind: "kill", target: "ash_fox", count: 8 }],
    offer: ["아지트 일은 정말 수고 많았네. 그런데 동쪽 길에서 이상한 보고가 들어오고 있어.", "털빛이 잿빛으로 바랜 여우들이 행인을 덮친다더군. 아지트에서 본 검은 기운이 떠오르지 않나?", "동쪽 끝 문으로 나가 잿빛 여우를 여덟 마리쯤 줄여 주게. 무리하지는 말고."],
    reminder: ["동쪽 해안 절벽길의 잿빛 여우 여덟 마리일세. 포르투 동쪽 끝 문으로 나가면 되네."],
    done: ["역시 자네구먼. 털이 그렇게 바랜 건 처음 본다는 사람이 많더군.", "흔적이 더 있을지도 모르니, 조금만 더 도와주게."],
    reward: { exp: 0, silver: 300, items: [["potion", 3]] }, next: null
  });
  AU.QUESTS.q_e2 = Object.assign({}, base, {
    title: "[막간] 검은 결정의 조각", pre: ["q_e1"], area: "east_road",
    desc: "동쪽 길 안쪽의 검은 엄니 멧돼지에게서 검은 결정을 5개 모아 카시안에게 가져갑니다.", objectives: [{ kind: "collect", item: "black_crystal", count: 5 }],
    offer: ["길 안쪽에는 엄니가 검게 물든 멧돼지가 있다더군.", "그 녀석들 몸에서 검은 결정이 떨어진다는 말이 있네. 다섯 개만 가져와 주게. 아지트의 것과 같은지 확인해 봐야겠어."],
    reminder: ["검은 엄니 멧돼지에게서 나오는 검은 결정 다섯 개일세. 길 안쪽에 있네."],
    done: ["...아지트에서 본 것과 같군. 누군가 이걸 동쪽에도 퍼뜨리고 있다는 뜻이야.", "마지막으로 하나만 더 부탁하지."],
    reward: { exp: 0, silver: 400, items: [["potion", 3]] }
  });
  AU.QUESTS.q_e3 = Object.assign({}, base, {
    title: "[막간] 절벽 끝의 우두머리", pre: ["q_e2"], area: "east_road",
    desc: "동쪽 길 끝, 무너진 다리 앞의 검은 결정 우두머리를 쓰러뜨립니다.", objectives: [{ kind: "kill", target: "crystal_boar", count: 1 }],
    offer: ["무너진 다리 앞에 몸 전체가 결정으로 뒤덮인 큰 멧돼지가 버티고 있다더군.", "그 녀석이 길을 막고 있는 한 동쪽 소식은 끊긴 채일세. 쓰러뜨려 주게. 회복약은 넉넉히 챙기고."],
    reminder: ["무너진 다리 앞의 검은 결정 우두머리일세. 몸조심하게."],
    done: ["해냈군. 이제 적어도 그 길로 다니는 사람들은 안심하겠어.", "하지만 다리가 무너진 이상, 그 너머는 아직 알 수 없네. 길이 다시 이어지면 그때 또 부탁하지."],
    reward: { exp: 0, silver: 600, items: [["potion", 5]] }, setFlags: { a2_preview_done: true },
    after: ["동쪽 길은 무너진 다리 앞에서 끊겨 있습니다. 그 너머의 이야기는 2막에서 이어집니다."]
  });
  const k = AU.NPCS.porto_foreman; if (k) for (const id of ["q_e1", "q_e2", "q_e3"]) if (!k.quests.includes(id)) k.quests.push(id);
})();
