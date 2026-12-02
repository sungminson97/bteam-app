// 예비본: GitHub의 최신 hub.js를 못 받을 때만 실행됨
window.__nbLocalHub = function () {
// 제조1-B 전자결재 · ERP 자동 입력 — 실제로 일하는 코드 (확장 프로그램은 다리 역할만 하고, 매번 이 코드를 GitHub에서 최신으로 받아 씀)
// → 기능을 고치거나 새로 넣을 때 이 파일만 바꾸면 모든 PC에 바로 반영됨 (확장 다시 설치 필요 없음)
// 확장과 주고받는 말: {nb:"get"|"set"|"del", key, value, id} / 답: {nb:"got", id, value}
// 즐겨찾기 버튼(확장 없이)으로 부를 때도 같은 파일: 버튼을 누르면 window.__nbManual = 1 로 이 파일을 불러옴 · 두 번째부터는 NB.run(true)
if (window.__nbHub) { if (window.__nbManual && window.NB && window.NB.run) window.NB.run(true); } else { window.__nbHub = 1; (function () {
  var NB = window.NB = { ver: "2026-12-02-2" }, seq = 0, wait = {}, APP = "https://sungminson97.github.io";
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
  // 신청서 받는 길 (먼저 오는 것): ① 이 탭을 연 제조1-B 앱 창에 직접 물어봄 ② 탭 이름에 실어 온 것 ③ 확장 저장소 ④ (버튼으로 불렀는데 다 없으면) 붙여 넣기 칸
  var busy = false;
  function formId() { var m = String(location.hash).match(/formId=(\d+)/); return m ? m[1] : ""; }
  function isNewDoc() { return /callComp=UBAP001/.test(location.hash) && !/docID=/.test(location.hash); }
  function loggedIn() { var t = document.body ? document.body.innerText : ""; return t.length > 0 && !/LOG IN/.test(t); }
  function fresh(p) { return p && p.formId && p.title && p.html && (!p.at || Date.now() - p.at < 30 * 60000) ? p : null; }
  function fromOpener() {
    return new Promise(function (r) {
      var o = null; try { o = window.opener; } catch (e) {} if (!o) return r(null);
      var fin = false; function h(e) { if (e.origin !== APP || !e.data || e.data.nb !== "pay") return; fin = true; window.removeEventListener("message", h); r(fresh(e.data.payload)); }
      window.addEventListener("message", h); try { o.postMessage({ nb: "want" }, APP); } catch (e2) { return r(null); }
      setTimeout(function () { if (!fin) { window.removeEventListener("message", h); r(null); } }, 1500);
    });
  }
  function fromName() { try { var n = String(window.name || ""); if (n.indexOf("NBP1") === 0) return fresh(JSON.parse(n.slice(4))); } catch (e) {} return null; }
  function fromExt() { return NB.get("nbPending").then(function (p) { if (p && Date.now() - p.at > 15 * 60000) { NB.del("nbPending"); return null; } return fresh(p); }); }
  function payload(manual) {   // 셋 중 먼저 찾은 것 · 확장이 없으면 확장 쪽은 기다리지 않음
    var nm = fromName(); if (nm) return Promise.resolve(nm);
    var list = [fromOpener()]; if (!manual || window.__nbLoader) list.push(fromExt());
    return new Promise(function (r) { var left = list.length; list.forEach(function (pr) { pr.then(function (p) { if (p) { r(p); r = function () {}; } if (--left === 0) r(null); }, function () { if (--left === 0) r(null); }); }); });
  }
  function used() { NB.del("nbPending"); try { if (String(window.name).indexOf("NBP1") === 0) window.name = ""; } catch (e) {} try { window.opener && window.opener.postMessage({ nb: "used" }, APP); } catch (e2) {} }
  function pasteBox() {   // 앱 창을 못 찾았을 때: 앱에서 '전자결재에 자동 입력'을 누르면 신청서가 복사되어 있음 → 여기에 붙여 넣기
    var old = document.getElementById("nbPaste"); if (old) old.remove();
    var b = document.createElement("div"); b.id = "nbPaste";
    b.style.cssText = "position:fixed;right:24px;bottom:24px;z-index:2147483647;width:340px;padding:18px 18px 14px;border-radius:14px;background:#fff;color:#1f2937;box-shadow:0 18px 48px rgba(0,0,0,.28);font:14px/1.5 'Malgun Gothic',sans-serif";
    b.innerHTML = "<b style='display:block;font-size:15px;margin-bottom:6px'>제조1-B 자동 입력</b><div style='color:#4b5563;margin-bottom:10px'>앱에서 신청서를 찾지 못했습니다. 앱에서 전자결재에 자동 입력을 누른 뒤 아래 칸을 누르고 Ctrl+V를 누릅니다.</div><textarea style='width:100%;height:64px;box-sizing:border-box;border:1px solid #cbd5e1;border-radius:8px;padding:8px;font:13px Malgun Gothic,sans-serif;resize:none' placeholder='여기에 Ctrl+V'></textarea><div style='text-align:right;margin-top:8px'><button type='button' style='border:0;background:#e5e7eb;border-radius:8px;padding:6px 14px;font:600 13px Malgun Gothic,sans-serif;cursor:pointer'>닫기</button></div>";
    document.body.appendChild(b); var ta = b.querySelector("textarea"); ta.focus();
    b.querySelector("button").onclick = function () { b.remove(); };
    ta.addEventListener("paste", function (e) {
      var t = (e.clipboardData && e.clipboardData.getData("text")) || ""; e.preventDefault();
      var i = t.indexOf("NBP1"), p = null; try { if (i >= 0) p = fresh(JSON.parse(t.slice(i + 4))); } catch (e2) {}
      if (!p) { ta.value = ""; ta.placeholder = "제조1-B 신청서가 아닙니다. 앱에서 다시 누른 뒤 붙여 넣습니다."; return; }
      b.remove(); go(p, true);
    });
  }
  var waitLogin = 0;
  function go(p, manual) {
    var host = location.hostname;
    if (host.indexOf("uc.") === 0 && formId() === String(p.formId) && isNewDoc()) {
      if (busy) return; busy = true; NB._done = used; NB._fail = function () { busy = false; };
      if (manual) banner("양식에 신청서를 채우는 중입니다.");
      fill(p); return;
    }
    if (!p.url) return;
    if (host.indexOf("uc.") === 0 && loggedIn() && !/#\/popup/.test(location.hash)) { location.href = p.url; return; }
    if (host.indexOf("uc.") === 0 && /#\/popup/.test(location.hash) && manual) { location.href = p.url; return; }   // 다른 양식에서 눌렀으면 연장근로 양식으로
    if (manual && !loggedIn()) banner("로그인하면 연장근로 양식으로 이동해 채웁니다. 양식이 열린 뒤에도 비어 있으면 즐겨찾기를 한 번 더 누릅니다.");
    if (waitLogin) return;
    var n = 0; waitLogin = 1;
    (function chk() {
      var ok = loggedIn() && (host.indexOf("uc.") === 0 || /전자결재/.test(document.body ? document.body.innerText : ""));
      if (ok) { waitLogin = 0; location.href = p.url; return; } if (++n < 600) setTimeout(chk, 1000); else waitLogin = 0;
    })();
  }
  async function pending(manual) {
    if (busy) { if (manual) banner("이미 채우는 중입니다."); return; }
    var p = await payload(manual);
    if (p) return go(p, manual);
    if (manual) pasteBox();
  }
  NB.run = function (manual) { pending(!!manual); };
  window.addEventListener("hashchange", function () { busy = false; setTimeout(function () { pending(false); }, 300); });
  pending(!!window.__nbManual);
  // ── 2) 다음 자동화(법인카드 등)는 여기에 이어서 추가 ──
})(); }

};
