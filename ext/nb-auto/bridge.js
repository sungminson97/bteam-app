// 다리 (확장 저장소 ↔ 페이지): 페이지 안 코드가 확장 저장소의 nb로 시작하는 값만 읽고 쓰게 해 줌
(function () {
  window.addEventListener("message", function (e) {
    if (e.source !== window || !e.data || typeof e.data.nb !== "string") return;
    var d = e.data, key = String(d.key || ""); if (key.indexOf("nb") !== 0) return;
    if (d.nb === "get") chrome.storage.local.get(key, function (o) { window.postMessage({ nb: "got", id: d.id, value: o ? o[key] : undefined }, location.origin); });
    else if (d.nb === "set") { var o = {}; o[key] = d.value; chrome.storage.local.set(o); }
    else if (d.nb === "del") chrome.storage.local.remove(key);
  });
})();
