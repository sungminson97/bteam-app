// 전자결재 양식 페이지 안에서 실행: 양식이 다 뜨면 제목 · 본문을 채우고 위에 안내 띠를 띄움 (상신은 사람이 직접)
(function () {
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
      if (!ok) { if (Date.now() - t0 < 30000) return setTimeout(wait, 400); window.postMessage({ type: "NB_FILL_FAIL" }, location.origin); banner("양식을 다 불러오지 못해 자동 입력을 못 했습니다. 새로고침하면 다시 채웁니다.", true); return; }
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
            window.postMessage({ type: "NB_FILL_DONE" }, location.origin);
            banner(miss.length ? "제목과 본문을 채웠습니다. 수신및참조 " + miss.join(" · ") + "은(는) 직접 넣어야 합니다." : "제조1-B에서 제목 · 본문 · 수신및참조를 자동으로 채웠습니다. 결재선과 내용을 확인한 뒤 상신합니다.", miss.length > 0);
          }, 1500);
        } catch (e) { window.postMessage({ type: "NB_FILL_FAIL" }, location.origin); banner("자동 입력 중 문제가 생겼습니다. 앱의 본문 복사로 붙여 넣습니다.", true); }
      }, 700);
    })();
  }
  // 최신 채우기 코드를 GitHub에서 불러옴 (확장 프로그램을 다시 설치하지 않아도 고친 내용이 바로 반영) · 못 불러오면 확장 안의 코드로 채움
  function run(d) {
    if (window.NB_FILL) { try { window.NB_FILL(d); return; } catch (e) {} }
    var done = false, sc = document.createElement("script"); sc.charset = "utf-8";
    sc.src = "https://sungminson97.github.io/bteam-app/ext/fill.js?v=" + Math.floor(Date.now() / 60000);
    sc.onload = function () { if (done) return; done = true; try { (window.NB_FILL || fill)(d); } catch (e) { fill(d); } };
    sc.onerror = function () { if (done) return; done = true; fill(d); };
    setTimeout(function () { if (!done) { done = true; fill(d); } }, 6000);
    (document.head || document.documentElement).appendChild(sc);
  }
  window.addEventListener("message", function (ev) { if (ev.source === window && ev.data && ev.data.type === "NB_FILL_DO") run(ev.data); });
})();
