// 전자결재(그룹웨어): 보관 중인 신청서를 양식에 넘겨 줌 (실제 입력은 uc_main.js가 페이지 안에서 함)
(function () {
  function hashFormId() { var m = String(location.hash).match(/formId=(\d+)/); return m ? m[1] : ""; }
  function isNewDoc() { return /callComp=UBAP001/.test(location.hash) && !/docID=/.test(location.hash); }
  var sent = false;
  function run() {
    chrome.storage.local.get("nbPending", function (o) {
      var p = o && o.nbPending; if (!p) return;
      if (Date.now() - p.at > 15 * 60000) { chrome.storage.local.remove("nbPending"); return; }
      if (hashFormId() === p.formId && isNewDoc()) {
        if (sent) return; sent = true;
        window.postMessage({ type: "NB_FILL_DO", title: p.title, html: p.html, refs: p.refs || [] }, location.origin);
      } else if (!/#\/popup/.test(location.hash) && p.url && document.body && !/LOG IN/.test(document.body.innerText)) {
        location.href = p.url;   // 로그인 뒤 그룹웨어 홈으로 왔으면 양식으로 이동
      }
    });
  }
  window.addEventListener("message", function (ev) {
    if (ev.source !== window || !ev.data) return;
    if (ev.data.type === "NB_FILL_DONE") chrome.storage.local.remove("nbPending");
    if (ev.data.type === "NB_FILL_FAIL") sent = false;
  });
  window.addEventListener("hashchange", function () { sent = false; setTimeout(run, 300); });
  run();
})();
