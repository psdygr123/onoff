/* 무료 음원으로 받은 배경음 목록(12-30). 곡마다 어느 장소에서 어떤 옛 곡을 대신하는지와 제작자 표시 내용을 함께 적음.
   - 13곡 모두 Komiku의 "It's time for adventure !" 1~4집, CC0 1.0(저작권을 포기한 곡). 이름을 밝힐 의무는 없지만 메뉴의 "음악 제작자"에 적어 둠
   - ready: 곡 파일(assets/audio/bgm/<key>.mp3)을 넣고 반복 자리를 시험한 뒤에만 true. false이면 그 장소는 예전 곡이 그대로 나옴
   - places: { 맵: 대신할 옛 묶음 }. 한 장소가 장면에 따라 두 곡을 쓰는 곳(야영지, 밤의 우물가)이 있어 옛 묶음까지 맞을 때만 바꿈
   - gain: 여린 소리와 큰 소리의 차이가 커서 파일로는 -14 LUFS까지 키우지 못한 곡의 보정. 다른 곡과 비슷한 크기로 들리게 함
   - 같은 곡을 다른 장소나 다른 게임에 쓰지 않음(12-29 사용자 지시). tests/bgm_places.js가 확인
   - 곡 파일은 tools/make_bgm_loop.py로 만듦. 자른 자리는 assets/audio/bgm/무료_음원.md */
window.AU = window.AU || {};
(function () {
  const ZERO = { name: "CC0 1.0", url: "https://creativecommons.org/publicdomain/zero/1.0/" };
  const VOL = [null, "Komikuitstimeforadventure", "Komiku-ItsTimeForAdventureVol2", "Komiku01ChildhoodScene", "Komiku-Its_Time_For_Adventure_Vol4"];
  const song = (key, title, vol, where, places, gain) => ({ key, title, artist: "Komiku", license: ZERO, url: "https://archive.org/details/" + VOL[vol], where, places, gain: gain || 1, ready: true });
  AU.MUSIC = [
    song("hide_fall", "Run ! That boss was a bearing wall !", 4, "무너지는 아지트", { hide_fall: "boss" }),
    song("hide_exit", "Wake up, heroic figure", 4, "아지트를 나오는 길", { hide_exit: "main" }, 1.66),
    song("camp_night", "Un désert", 1, "야영지의 밤", { d_camp: "valley" }, 2.04),
    song("camp_raid", "Fight, run, breath deeply", 2, "야영지 습격", { d_camp: "raid" }),
    song("tamaris_day", "Le Grand Village", 1, "타마리스의 낮", { d_city: "main", d_room: "guild" }, 1.05),
    song("tamaris_night", "Quelques rues sombres", 1, "타마리스의 밤", { d_city_night: "valley", d_well: "valley", d_wellnight: "valley", d_bonfire: "valley" }, 1.12),
    song("green_store", "Tension", 2, "초록 창고", { d_store: "hide_tunnel", d_store_empty: "hide_tunnel" }, 1.68),
    song("vasan", "This one is tough", 2, "바산과의 싸움", { d_store_hall: "boss", d_sluice: "boss" }),
    song("mine", "Save me from my prison, heroic principal character", 3, "우물 아래 갱도", { d_shaft: "hide_tunnel", d_mine: "hide_tunnel", d_cell: "hide_tunnel", d_bunk: "hide_tunnel", d_post: "hide_tunnel", d_dust: "hide_tunnel" }, 1.48),
    song("well_guard", "Battle Theme", 2, "우물을 지키는 밤", { d_wellnight: "raid" }),
    song("dome_fire", "Time", 2, "불타는 서가", { d_domefire: "raid" }, 1.3),
    song("green_dome", "Where you hear the prayer (McGuffin theme)", 4, "초록 돔", { d_dome: "valley", d_understone: "hide_tunnel" }),
    song("green_guard", "Decisive battle with the childhood friend", 3, "초록 수문장과의 싸움", { d_domegate: "boss" })
  ];
  AU.MUSIC.CHANGES = "게임에 맞게 길이를 자르고, 반복해서 이어지도록 다듬고, 소리 크기를 맞췄습니다.";
  AU.musicCredits = () => AU.MUSIC.filter((s) => s.ready);
})();
