// 예비본: GitHub의 최신 hub.js를 못 받을 때만 실행됨
window.__nbLocalHub = function () {
// 제조1-B 전자결재 · ERP 자동 입력 — 실제로 일하는 코드 (확장 프로그램은 다리 역할만 하고, 매번 이 코드를 GitHub에서 최신으로 받아 씀)
// → 기능을 고치거나 새로 넣을 때 이 파일만 바꾸면 모든 PC에 바로 반영됨 (확장 다시 설치 필요 없음)
// 확장과 주고받는 말: {nb:"get"|"set"|"del", key, value, id} / 답: {nb:"got", id, value}
if (!window.__nbHub) { window.__nbHub = 1; (function () {
  var NB = window.NB = { ver: "2026-12-02-1" }, seq = 0, wait = {};
  window.addEventListener("message", function (e) { if (e.source !== window || !e.data || e.data.nb !== "got") return; var cb = wait[e.data.id]; if (cb) { delete wait[e.data.id]; cb(e.data.value); } });
  NB.get = function (key) { return new Promise(function (r) { var id = ++seq; wait[id] = r; window.postMessage({ nb: "get", id: id, key: key }, location.origin); setTimeout(function () { if (wait[id]) { delete wait[id]; r(undefined); } }, 3000); }); };
  NB.set = function (key, value) { window.postMessage({ nb: "set", key: key, value: value }, location.origin); };
  NB.del = function (key) { window.postMessage({ nb: "del", key: key }, location.origin); };
  function ed() { var f = document.querySelector("iframe[id^='editorView']") || document.querySelector("iframe"); return f && f.contentWindow; }
  function titleInput() {
    var a = [].slice.call(document.querySelectorAll("input[maxlength='200']"));
    for (var i = 0; i < a.length; i++) { var tr = a[i].closest("tr"), c = tr && tr.querySelector("th,td"); if (c && /제\s*목/.test(c.innerText)) return a[i]; }
    return a[0] || null;
  }
  function setVal(inp, v) {
    var set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set; set.call(inp, v);
    ["input", "change", "blur"].forEach(function (t) { inp.dispatchEvent(new Event(t, { bubbles: true })); });
  }
  function banner(msg, bad) {
    var b = document.getElementById("nbAutoBar"); if (!b) { b = document.createElement("div"); b.id = "nbAutoBar"; document.body.appendChild(b); }
    b.style.cssText = "position:fixed;left:50%;bottom:22px;transform:translateX(-50%);z-index:2147483647;padding:12px 20px;border-radius:12px;font:600 14px/1.4 'Malgun Gothic',sans-serif;color:#fff;box-shadow:0 12px 32px rgba(0,0,0,.3);background:" + (bad ? "#c2410c" : "#15803d");
    b.textContent = msg; clearTimeout(b._t); b._t = setTimeout(function () { b.remove(); }, 9000);
  }
  function liData(li) {   // 수신및참조 자동완성 목록 한 줄의 부서 · 사람 정보 (그룹웨어 화면 내부 값)
    var k = Object.keys(li).find(function (x) { return x.indexOf("__reactInternalInstance") === 0 || x.indexOf("__reactFiber") === 0; }); if (!k) return null;
    var n = li[k], i = 0; while (n && i < 8) { var p = n.memoizedProps; if (p && p.value && p.value.data) return p.value; n = n.return; i++; } return null;
  }
  function sleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function chips() { return [].slice.call(document.querySelectorAll("[class*='OBTAutoCompleteChips_item']")).map(function (e) { return e.innerText.trim(); }); }
  function refInput() { return document.querySelector("[class*='OBTAutoCompleteChips_inputWrapper'] input"); }
  async function addRef(r) {   // r = { q: 검색어, id: 부서 id 또는 사람 이름, label: 칩 글자 }
    if (chips().some(function (c) { return c.indexOf(r.label) >= 0; })) return true;
    var inp = refInput(); if (!inp) return false;
    inp.focus(); var set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set; set.call(inp, r.q); inp.dispatchEvent(new Event("input", { bubbles: true }));
    for (var t = 0; t < 20; t++) {
      await sleep(200);
      var lis = [].slice.call(document.querySelectorAll("li")).filter(function (e) { return e.offsetParent && liData(e); });
      var hit = lis.find(function (e) { var v = liData(e).data || {}; return v.dept_id === r.id || (v.org_div === "u" && v.user_nm === r.id) || (r.user && v.user_nm === r.id); });
      if (hit) { ["mousedown", "mouseup", "click"].forEach(function (ev) { hit.dispatchEvent(new MouseEvent(ev, { bubbles: true, cancelable: true, view: window })); }); await sleep(400); return true; }
    }
    set.call(inp, ""); inp.dispatchEvent(new Event("input", { bubbles: true })); return false;
  }
  function skipTemp() {   // '작성 중이던 임시 저장 본문이 있습니다' → 취소 (앱에서 만든 내용으로 채움)
    var box = [].slice.call(document.querySelectorAll("[class*='OBTConfirm']")).find(function (e) { return /임시 저장/.test(e.innerText || ""); });
    if (!box) return false;
    var b = [].slice.call(box.querySelectorAll("button")).find(function (x) { return (x.innerText || "").trim() === "취소"; });
    if (b) { b.click(); return true; } return false;
  }
  function fill(d) {
    var t0 = Date.now();
    (function wait() {
      skipTemp();
      var w = ed(), ti = titleInput(), ok = false;
      try { ok = !!(w && w.fnSetEditorHTMLCode && w.fnGetEditorHTMLCode && ti && w.fnGetEditorHTMLCode(false, 0).length > 500); } catch (e) {}
      if (!ok) { if (Date.now() - t0 < 30000) return setTimeout(wait, 400); NB._fail && NB._fail(); banner("양식을 다 불러오지 못해 자동 입력을 못 했습니다. 새로고침하면 다시 채웁니다.", true); return; }
      setTimeout(function () {   // 양식 기본 내용이 다 들어온 다음에 덮어씀
        try {
          setVal(ti, d.title);
          w.fnSetEditorHTMLCode(d.html, false, 0);
          setTimeout(async function () {   // 양식이 늦게 기본 내용을 다시 넣었으면 한 번 더 → 수신및참조
            skipTemp();
            try { if (w.fnGetEditorHTMLCode(false, 0).indexOf("연장 근무 사유: ") < 0 && d.html.indexOf("연장 근무 사유") >= 0) w.fnSetEditorHTMLCode(d.html, false, 0); if (ti.value !== d.title) setVal(ti, d.title); } catch (e2) {}
            var miss = [];
            for (var i = 0; i < (d.refs || []).length; i++) { var ok2 = false; try { ok2 = await addRef(d.refs[i]); } catch (e3) {} if (!ok2) miss.push(d.refs[i].label); }
            try { ti.focus(); ti.blur(); } catch (e4) {}
            NB._done && NB._done();
            banner(miss.length ? "제목과 본문을 채웠습니다. 수신및참조 " + miss.join(" · ") + "은(는) 직접 넣어야 합니다." : "제조1-B에서 제목 · 본문 · 수신및참조를 자동으로 채웠습니다. 결재선과 내용을 확인한 뒤 상신합니다.", miss.length > 0);
          }, 1500);
        } catch (e) { NB._fail && NB._fail(); banner("자동 입력 중 문제가 생겼습니다. 앱의 본문 복사로 붙여 넣습니다.", true); }
      }, 700);
    })();
  }

  // ── 1) 연장근로 등: 앱에서 넘긴 신청서를 양식에 채움 · 로그인 뒤엔 그 양식으로 이동 ──
  var busy = false;
  function formId() { var m = String(location.hash).match(/formId=(\d+)/); return m ? m[1] : ""; }
  function isNewDoc() { return /callComp=UBAP001/.test(location.hash) && !/docID=/.test(location.hash); }
  function loggedIn() { var t = document.body ? document.body.innerText : ""; return t.length > 0 && !/LOG IN/.test(t); }
  async function pending() {
    var p = await NB.get("nbPending"); if (!p || busy) return;
    if (Date.now() - p.at > 15 * 60000) { NB.del("nbPending"); return; }
    var host = location.hostname;
    if (host.indexOf("uc.") === 0 && formId() === String(p.formId) && isNewDoc()) {
      busy = true; NB._done = function () { NB.del("nbPending"); }; NB._fail = function () { busy = false; };
      fill(p); return;
    }
    if (!p.url) return;
    if (host.indexOf("uc.") === 0 && !/#\/popup/.test(location.hash) && loggedIn()) { location.href = p.url; return; }
    if (host.indexOf("erp.") === 0) { var n = 0; (function chk() { if (/전자결재/.test(document.body ? document.body.innerText : "") && loggedIn()) { location.href = p.url; return; } if (++n < 600) setTimeout(chk, 1000); })(); }
  }
  window.addEventListener("hashchange", function () { busy = false; setTimeout(pending, 300); });
  pending();
  // ── 2) 다음 자동화(법인카드 등)는 여기에 이어서 추가 ──
})(); }

};
