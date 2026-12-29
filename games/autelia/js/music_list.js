/* 무료 음원으로 받은 배경음 목록(12-30). 곡마다 어느 장소에서 어떤 옛 곡을 대신하는지와 제작자 표시 내용을 함께 적음.
   - ready: 곡 파일(assets/audio/bgm/<key>.mp3)을 넣고 반복 자리를 시험한 뒤에만 true. false이면 그 장소는 예전 곡이 그대로 나옴
   - places: { 맵: 대신할 옛 묶음 }. 한 장소가 장면에 따라 두 곡을 쓰는 곳(야영지, 밤의 우물가)이 있어 옛 묶음까지 맞을 때만 바꿈
   - 같은 곡을 다른 장소나 다른 게임에 쓰지 않음(12-29 사용자 지시). tests/bgm_places.js가 확인
   - CC BY 4.0 곡은 메뉴의 "음악 제작자"에 곡, 제작자, 조건과 링크, 바꾼 점이 보여야 함. 빼지 말 것 */
window.AU = window.AU || {};
(function () {
  const CALVO = "Leonardo Calvo (Soundrack)", BY = { name: "CC BY 4.0", url: "https://creativecommons.org/licenses/by/4.0/" }, ZERO = { name: "CC0 1.0", url: "https://creativecommons.org/publicdomain/zero/1.0/" };
  const camp = (n) => "https://soundrack.bandcamp.com/track/" + n, arc = (n) => "https://archive.org/details/" + n;
  const by = (key, title, page, where, places) => ({ key, title, artist: CALVO, license: BY, url: camp(page), where, places, ready: false });
  const cc0 = (key, title, page, where, places) => ({ key, title, artist: "Komiku", license: ZERO, url: arc(page), where, places, ready: false });
  AU.MUSIC = [
    cc0("hide_fall", "Run ! That boss was a bearing wall !", "Komiku-Its_Time_For_Adventure_Vol4", "무너지는 아지트", { hide_fall: "boss" }),
    cc0("hide_exit", "Wake up, heroic figure", "Komiku-Its_Time_For_Adventure_Vol4", "아지트를 나오는 길", { hide_exit: "main" }),
    by("camp_night", "Dark Desert", "dark-desert", "야영지의 밤", { d_camp: "valley" }),
    cc0("camp_raid", "Fight, run, breath deeply", "Komiku-ItsTimeForAdventureVol2", "야영지 습격", { d_camp: "raid" }),
    by("tamaris_day", "Arabic Town", "arabic-town", "타마리스의 낮", { d_city: "main", d_room: "guild" }),
    by("tamaris_night", "Oasis Fog", "oasis-fog", "타마리스의 밤", { d_city_night: "valley", d_well: "valley", d_wellnight: "valley", d_bonfire: "valley" }),
    by("green_store", "Suspicious", "suspicious", "초록 창고", { d_store: "hide_tunnel", d_store_empty: "hide_tunnel" }),
    cc0("vasan", "This one is tough", "Komiku-ItsTimeForAdventureVol2", "바산과의 싸움", { d_store_hall: "boss", d_sluice: "boss" }),
    by("mine", "Catacomb", "catacomb", "우물 아래 갱도", { d_shaft: "hide_tunnel", d_mine: "hide_tunnel", d_cell: "hide_tunnel", d_bunk: "hide_tunnel", d_post: "hide_tunnel", d_dust: "hide_tunnel" }),
    cc0("well_guard", "Battle Theme", "Komiku-ItsTimeForAdventureVol2", "우물을 지키는 밤", { d_wellnight: "raid" }),
    by("dome_fire", "Hearhbeat", "hearhbeat", "불타는 서가", { d_domefire: "raid" }),
    by("green_dome", "Castle Dawn", "castle-dawn", "초록 돔", { d_dome: "valley", d_understone: "hide_tunnel" }),
    by("green_guard", "Until Death", "until-death", "초록 수문장과의 싸움", { d_domegate: "boss" })
  ];
  AU.MUSIC.CHANGES = "게임에 맞게 길이를 자르고 처음과 끝을 이었으며, 소리 크기를 맞췄습니다.";
  AU.musicCredits = () => AU.MUSIC.filter((s) => s.ready);
})();
