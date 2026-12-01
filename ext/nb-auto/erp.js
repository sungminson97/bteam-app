// ERP 홈: 로그인 뒤 보관 중인 신청서가 있으면 그 양식으로 바로 이동 (로그인만 하면 이어서 채움)
(function () {
  var tries = 0;
  function loggedIn() { var t = document.body ? document.body.innerText : ""; return /전자결재/.test(t) && !/LOG IN/.test(t); }
  function tick() {
    chrome.storage.local.get("nbPending", function (o) {
      var p = o && o.nbPending; if (!p || Date.now() - p.at > 15 * 60000 || !p.url) return;
      if (loggedIn()) { location.href = p.url; return; }
      if (++tries < 600) setTimeout(tick, 1000);
    });
  }
  tick();
})();
