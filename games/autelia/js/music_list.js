/* 무료 음원으로 받은 배경음 목록(12-30). 곡마다 어느 장소에서 어떤 옛 곡을 대신하는지와 제작자 표시 내용을 함께 적음.
   - 1막의 2곡과 2막 싸움의 3곡은 Komiku의 "It's time for adventure !" 2집과 4집, CC0 1.0(저작권을 포기한 곡). 이름을 밝힐 의무는 없지만 함께 적어 둠
   - 2막의 사막풍 8곡은 Kevin MacLeod, CC BY 4.0(12-30 사용자가 고름). 이름을 밝히는 것이 쓰는 조건이라 credit(제작자가 누리집에 적어 둔 문구 그대로)과 CHANGES(바꾼 점)를 메뉴의 "음악 제작자"에서 빼면 안 됨
   - ready: 곡 파일(assets/audio/bgm/<key>.mp3)을 넣고 반복 자리를 시험한 뒤에만 true. false이면 그 장소는 예전 곡이 그대로 나옴
   - places: { 맵: 대신할 옛 묶음 }. 한 장소가 장면에 따라 두 곡을 쓰는 곳(야영지, 밤의 우물가)이 있어 옛 묶음까지 맞을 때만 바꿈
   - ver: 같은 이름의 파일을 새 곡으로 갈 때 올림. 브라우저가 저장해 둔 옛 곡을 쓰지 않게 함
   - gain: 여린 소리와 큰 소리의 차이가 커서 파일로는 -14 LUFS까지 키우지 못한 곡의 보정. 다른 곡과 비슷한 크기로 들리게 함
   - 같은 곡을 다른 장소나 다른 게임에 쓰지 않음(12-29 사용자 지시). tests/bgm_places.js가 확인
   - 곡 파일은 tools/make_bgm_loop.py로 만듦. 자른 자리는 assets/audio/bgm/무료_음원.md */
window.AU = window.AU || {};
(function () {
  const ZERO = { name: "CC0 1.0", url: "https://creativecommons.org/publicdomain/zero/1.0/" }, BY = { name: "CC BY 4.0", url: "https://creativecommons.org/licenses/by/4.0/" };
  const VOL = [null, "Komikuitstimeforadventure", "Komiku-ItsTimeForAdventureVol2", "Komiku01ChildhoodScene", "Komiku-Its_Time_For_Adventure_Vol4"];
  const make = (o) => Object.assign({ gain: 1, ver: 1, ready: true }, o);
  const komiku = (key, title, vol, where, places, gain) => make({ key, title, artist: "Komiku", license: ZERO, url: "https://archive.org/details/" + VOL[vol], where, places, gain: gain || 1 });
  const macleod = (key, title, where, places, gain) => make({ key, title, artist: "Kevin MacLeod", license: BY, url: "https://incompetech.com/music/royalty-free/music.html", where, places, gain: gain || 1, ver: 2,
    credit: ['"' + title + '" Kevin MacLeod (incompetech.com)', "Licensed under Creative Commons: By Attribution 4.0 License", "http://creativecommons.org/licenses/by/4.0/"] });
  AU.MUSIC = [
    komiku("hide_fall", "Run ! That boss was a bearing wall !", 4, "무너지는 아지트", { hide_fall: "boss" }),
    komiku("hide_exit", "Wake up, heroic figure", 4, "아지트를 나오는 길", { hide_exit: "main" }, 1.66),
    macleod("camp_night", "Tabuk", "야영지의 밤", { d_camp: "valley" }, 1.27),
    komiku("camp_raid", "Fight, run, breath deeply", 2, "야영지 습격", { d_camp: "raid" }),
    macleod("tamaris_day", "Old Road", "타마리스의 낮", { d_city: "main", d_room: "guild" }, 1.15),
    macleod("tamaris_night", "Mystery Bazaar", "타마리스의 밤", { d_city_night: "valley", d_well: "valley", d_wellnight: "valley", d_bonfire: "valley" }, 1.76),
    macleod("green_store", "Hidden Wonders", "초록 창고", { d_store: "hide_tunnel", d_store_empty: "hide_tunnel" }, 1.64),
    macleod("vasan", "Return of the Mummy", "바산과의 싸움", { d_store_hall: "boss", d_sluice: "boss" }, 1.07),
    macleod("mine", "Ritual", "우물 아래 갱도", { d_shaft: "hide_tunnel", d_mine: "hide_tunnel", d_cell: "hide_tunnel", d_bunk: "hide_tunnel", d_post: "hide_tunnel", d_dust: "hide_tunnel" }, 1.7),
    komiku("well_guard", "Battle Theme", 2, "우물을 지키는 밤", { d_wellnight: "raid" }),
    komiku("dome_fire", "Time", 2, "불타는 서가", { d_domefire: "raid" }, 1.3),
    macleod("green_dome", "Temple of the Manes", "초록 돔", { d_dome: "valley", d_understone: "hide_tunnel" }, 2.02),
    macleod("green_guard", "Curse of the Scarab", "초록 수문장과의 싸움", { d_domegate: "boss" }, 1.5)
  ];
  AU.MUSIC.CHANGES = "게임에 맞게 길이를 자르고, 반복해서 이어지도록 다듬고, 소리 크기를 맞췄습니다.";
  AU.musicCredits = () => AU.MUSIC.filter((s) => s.ready);
})();
