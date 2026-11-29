/* 다른 사이트가 온앤오프를 몰래 틀(iframe) 안에 넣어 누르게 만드는 공격(클릭재킹)을 막습니다.
   GitHub Pages는 X-Frame-Options 같은 응답 헤더를 정할 수 없어서, 페이지가 직접 확인합니다.
   같은 사이트(온앤오프) 안에서 열린 경우만 허용하고, 다른 출처의 틀 안이면 화면을 숨깁니다. */
(function () {
  if (window.top === window.self) return;
  var same = false;
  try { same = window.top.location.origin === window.location.origin; } catch (e) { same = false; }
  if (same) return;
  document.documentElement.style.display = "none";
  try { window.top.location.href = window.location.href; } catch (e) { /* 막히면 숨긴 채로 둠 */ }
})();
