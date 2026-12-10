/* 12-09 몬스터별 고유 드랍(재료)과 보스 전리품. 그림은 assets/item/<id>.webp. 재료는 팔 수 있음(sell). 수치는 임시. */
window.AU = window.AU || {};
(function () {
  const M = AU.MONSTERS;
  // [몬스터들, 아이템 id, 이름, 판매가, 설명]
  const T = [
    ["lantern_moth", "moth_wing", "빛나는 나방 날개", 12, "어둠 속에서 은은히 빛나는 날개입니다."], ["marble_sentinel", "marble_chip", "금박 대리석 조각", 14, "파수병의 어깨에서 떨어진 조각입니다."], ["purge_knight", "purge_badge", "부서진 정화 휘장", 14, "태양 무늬가 반쯤 깨진 휘장입니다."], ["moss_mushroom", "moss_cap", "이끼 버섯갓", 14, "숲 냄새가 나는 버섯갓입니다."],
    ["mist_stag", "mist_antler", "안개 사슴뿔", 17, "만지면 서늘한 흰 뿔입니다. 사슴은 해마다 새 뿔을 얻습니다."], ["root_spider", "root_silk", "뿌리 거미 실", 17, "나무뿌리처럼 질긴 실타래입니다."], ["night_cultist", "night_amulet", "밤물결 부적", 18, "물결 무늬가 새겨진 남색 부적입니다."], ["vine_scarecrow", "vine_straw", "포도 덩굴 짚단", 10, "달콤한 냄새가 배어 있는 짚단입니다."],
    ["lake_spirit", "mirror_shard", "거울 물조각", 12, "들여다보면 하늘이 비치는 조각입니다."], ["cliff_griffin", "griffin_feather", "그리핀 깃털", 14, "손에 쥐면 몸이 가벼워지는 듯한 깃털입니다."], ["moon_rabbit", "moon_fluff", "달토끼 솜털", 15, "달꽃 향이 나는 포근한 솜털입니다."], ["frost_crab", "frost_claw", "서리 집게발", 17, "한여름에도 녹지 않는 집게발입니다."],
    ["moss_golem", "golem_core", "이끼 골렘의 핵", 20, "노란 글자가 희미하게 빛나는 돌입니다."], ["snow_leopard", "leopard_fang", "눈꽃 송곳니", 18, "얼음처럼 맑은 송곳니입니다."], ["scorpion", "scorpion_sting", "호박 독침", 18, "호박빛으로 굳은 전갈의 침입니다."], ["scarab", "scarab_shell", "황금 등딱지", 20, "진짜 금은 아니지만 꽤 비슷합니다."],
    ["raider", "raider_pouch", "도적의 주머니", 20, "모래가 절반인 주머니입니다."], ["grimoire", "grimoire_page", "찢긴 마도서 쪽", 21, "쪽 한가운데 그려진 눈이 가끔 깜빡입니다."], ["star_owl", "owl_feather", "별 부엉이 깃", 21, "별자리가 점점이 박힌 깃입니다."], ["salamander", "ember_scale", "불씨 비늘", 22, "아직 따뜻한 비늘입니다."],
    ["forge_golem", "furnace_core", "용광로 핵", 25, "식지 않는 검은 쇠공입니다."], ["shade_wolf", "shade_fur", "그림자 늑대 털", 26, "만지면 연기처럼 흩어지다 다시 뭉칩니다."], ["zealot", "sun_mask", "백광의 해 가면", 27, "눈구멍이 없는 흰 가면입니다. 앞이 보였을까요?"], ["halo_guard", "halo_shard", "빛고리 조각", 30, "아직 따뜻하게 빛나는 금빛 고리 조각입니다."], ["root_worm", "root_bark", "태초의 뿌리 껍질", 28, "세상보다 오래된 나무껍질입니다."],
    ["dawn_wisp", "wisp_light", "새벽빛 구슬", 30, "손바닥 위에서 새벽처럼 밝아집니다."], ["ink_shade", "ink_jar", "그림자 먹물", 30, "글씨를 쓰면 밤에만 보입니다."], ["hero_ghost", "old_medal", "녹슨 전쟁 훈장", 32, "뒷면에 이름이 있었던 흔적만 남았습니다."], ["abyss_eye", "eye_lens", "심연의 수정체", 33, "들여다보면 내가 나를 봅니다."], ["end_hound", "end_claw", "금 간 검은 발톱", 33, "금빛 금이 봉인 문양을 닮았습니다."],
    ["glass_lynx", "glass_claw", "유리 발톱", 22, "햇빛에 비추면 무지개가 생깁니다."], ["star_guard", "star_plate", "별 모양 쇳조각", 23, "파수꾼의 가슴에 달려 있던 별입니다."], ["west_smuggler", "crystal_dust", "검은 결정 가루", 11, "밀수꾼이 숨겨 다니던 가루입니다."],
    ["quarry_beast", "lizard_scale", "결정 도마뱀 비늘", 11, "돌처럼 단단한 비늘입니다."], ["iron_soldier iron_keeper", "iron_pauldron", "흑철 견장", 13, "흑철 병사의 어깨 보호대입니다."], ["lab_thrower lab_injector lab_summoner hide_researcher", "lab_vial", "깨진 실험 약병", 10, "냄새를 맡지 않는 편이 좋겠습니다."], ["crystal_boar", "crystal_tusk", "결정 엄니", 10, "검은 결정이 파고든 엄니입니다."]
  ];
  // 12-11 6막
  T.push(["canal_leech", "leech_crystal", "거머리 결정", 31, "수로 거머리가 삼킨 검은 결정입니다. 물에 담그면 보랏빛이 돕니다."], ["shadow_thief", "thief_hood", "그림자 두건", 31, "쓰면 얼굴이 흐릿해지는 낡은 두건입니다."], ["clock_guard", "clock_spring", "태엽 용수철", 32, "유리 눈 문양이 찍힌 단단한 용수철입니다."], ["crystal_chimera", "chimera_horn", "키메라 결정뿔", 33, "짐승의 뿔에 결정이 덧자란 것입니다."]);
  // 12-11 7막
  T.push(["coral_crab", "coral_claw", "산호 집게발", 34, "산호가 덧자란 단단한 집게발입니다."], ["fog_jelly", "fog_gel", "안개 젤리", 34, "손에 쥐면 차갑고, 놓으면 안개처럼 흩어집니다."], ["drowned_sailor", "rusty_chain", "녹슨 닻 사슬", 35, "가라앉은 배의 닻 사슬 토막입니다."], ["barnacle_golem", "barnacle_shell", "따개비 껍데기", 36, "소금을 먹고 자란 따개비 덩어리입니다."]);
  const item = (id, name, type, sell, desc, rarity) => { if (AU.ITEMS[id]) { console.warn("[드랍] 이름 겹침", id); return; } AU.ITEMS[id] = { name, type, rarity, sell, img: "assets/item/" + id + ".webp", desc }; };
  for (const [ms, id, name, sell, desc] of T) { item(id, name, "etc", sell, desc + " 팔 수 있습니다.", "common"); for (const k of ms.split(" ")) if (M[k]) M[k].drops = [[id, 0.28, 1, 2]].concat(M[k].drops || []); }
  if (M.hide_mutfox) M.hide_mutfox.drops = [["fur", 0.15, 1, 2]].concat(M.hide_mutfox.drops || []);
  const B = [["black_captain", "tro_captain", "부러진 검은 칼자루", 180, "흑철대장이 떨어뜨린 칼자루입니다."], ["archbishop", "tro_cleon", "금 간 태양 장식", 220, "대주교의 관에서 떨어진 장식입니다."], ["nyktea", "tro_nyktea", "초승달 낫 조각", 280, "밤의 사제가 쥐고 있던 낫의 조각입니다."], ["colossus", "tro_colossus", "흑철 거신의 왕관", 330, "아직 붉은 금이 남아 있는 왕관입니다."], ["oneiros", "tro_oneiros", "예언자의 별고리", 380, "이제는 아무것도 가리키지 않는 고리입니다."], ["eos", "tro_eos", "부러진 새벽 창끝", 430, "아직 아침빛을 머금은 창끝입니다."], ["shadow_end", "tro_shadow", "그림자의 찢긴 망토", 480, "금빛 사슬 고리가 한 칸 매달려 있습니다."]];
  B.push(["shadow_eater", "tro_eater", "빈 유리병", 520, "파우스토스가 그림자를 담던 유리병입니다. 이제는 비어 있습니다."]);
  B.push(["phorkys", "tro_phorkys", "부서진 제독의 닻", 560, "밤물결 제독이 들고 있던 닻입니다. 바닷물이 빠지자 그냥 쇳덩이가 되었습니다."]);
  for (const [k, id, name, sell, desc] of B) { item(id, name, "etc", sell, "보스의 전리품입니다. " + desc + " 팔 수 있습니다.", "rare"); if (M[k]) M[k].drops = [[id, 1]].concat(M[k].drops || []); }
})();
