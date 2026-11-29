/* 서버 연결 시: 저장된 로그인 상태를 확인한 뒤 첫 화면을 그립니다(최대 5초 기다리고, 실패하면 그대로 시작).
   보안 정책(CSP)에서 인라인 스크립트를 막기 위해 index.html 안에 있던 시작 코드를 이 파일로 옮겼습니다. */
(function () {
  var C = OnOff.Cloud;
  Promise.race([C ? C.ready : Promise.resolve(), new Promise(function (r) { setTimeout(r, 5000); })]).then(function () { OnOff.App.start(); });
})();
