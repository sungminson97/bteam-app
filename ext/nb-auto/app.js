// 제조1-B 앱 화면: 확장 프로그램이 있다는 표시 + 앱이 보낸 신청서를 잠시 보관 (15분 · 한 번 쓰면 지움)
(function () {
  try { document.documentElement.setAttribute("data-nb-ext", "1.1.0"); } catch (e) {}
  window.addEventListener("message", function (ev) {
    if (ev.source !== window || !ev.data || ev.data.type !== "NB_AUTO_FILL") return;
    var p = ev.data.payload || {};
    if (!p.formId || !p.title || !p.html) return;
    chrome.storage.local.set({ nbPending: { formId: String(p.formId), title: String(p.title), html: String(p.html), url: String(p.url || ""), refs: Array.isArray(p.refs) ? p.refs.slice(0, 10) : [], at: Date.now() } }, function () {
      window.postMessage({ type: "NB_AUTO_FILL_OK" }, "*");
    });
  });
})();
