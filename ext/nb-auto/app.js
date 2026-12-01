// 제조1-B 앱 화면: 확장이 있다는 표시 + 앱이 넘긴 값을 확장 저장소에 보관 (nb로 시작하는 이름만 · 신청서는 15분 · 한 번 쓰면 지움)
(function () {
  try { document.documentElement.setAttribute("data-nb-ext", "1.3.0"); } catch (e) {}
  window.addEventListener("message", function (ev) {
    if (ev.source !== window || !ev.data) return;
    var d = ev.data;
    if (d.type === "NB_AUTO_FILL") {   // 연장근로 등 신청서
      var p = d.payload || {}; if (!p.formId || !p.title || !p.html) return;
      chrome.storage.local.set({ nbPending: { formId: String(p.formId), title: String(p.title), html: String(p.html), url: String(p.url || ""), refs: Array.isArray(p.refs) ? p.refs.slice(0, 10) : [], at: Date.now() } }, function () { window.postMessage({ type: "NB_AUTO_FILL_OK" }, "*"); });
    } else if (d.type === "NB_PUT" && typeof d.key === "string" && d.key.indexOf("nb") === 0) {   // 앞으로 쓸 값 (규칙 · 설정 등)
      var o = {}; o[d.key] = d.value; chrome.storage.local.set(o);
    }
  });
})();
