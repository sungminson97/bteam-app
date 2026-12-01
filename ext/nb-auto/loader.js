// 불러오기: 전자결재 · ERP 화면이 열릴 때마다 GitHub에서 최신 hub.js를 받아 실행 (10분마다 새로 받음) · 못 받으면 확장 안의 예비본 실행
(function () {
  if (window.__nbLoader) return; window.__nbLoader = 1;
  var done = false, sc = document.createElement("script"); sc.charset = "utf-8";
  sc.src = "https://sungminson97.github.io/bteam-app/ext/hub.js?v=" + Math.floor(Date.now() / 600000);
  function local() { if (done) return; done = true; if (!window.__nbHub && window.__nbLocalHub) try { window.__nbLocalHub(); } catch (e) {} }
  sc.onload = function () { done = true; if (!window.__nbHub) { done = false; local(); } };
  sc.onerror = local; setTimeout(local, 8000);
  (document.head || document.documentElement).appendChild(sc);
})();
