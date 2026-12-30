/* 제조1-B PC · 에이전트 · 주간 업무 보고 (2026-12-08)
 * 고현우 팀장님 요청: 제조본부 주간 보고 PPT의 동탄 몫(2번 슬라이드 동탄 사업부 · 3번 슬라이드 동탄 공정 리스크)을 자동으로 채움
 *  · 화면 = PowerPoint처럼: 왼쪽 슬라이드 목록 · 가운데 슬라이드 · 오른쪽 작성 도우미
 *  · 틀(wr_tpl.pptx · 주간 보고 2 · 3번 슬라이드 빈 양식)에 KPI관리 (주보용) 숫자를 자동으로 채움
 *    2번 슬라이드 = 성남 · 동탄 · 제조 통합 실적 전부 · 3번 슬라이드 = 동탄 리스크 · 종합판단 (성남 리스크는 성남 담당)
 *  · 숫자: KPI관리 '주간업무보고(기구)' (getWeeklyReport · 서버 요청 1번 · 5분 캐시)
 *  · 3번 슬라이드 동탄 리스크 표 · 종합판단은 슬라이드에서 바로 눌러 고침 (이 PC에 주차별로 기억)
 *  · 'PPT 내려받기' = 지금 보이는 그대로 .pptx (동탄 칸 · 차트 데이터까지)
 *  pcx.js의 wrOpen이 처음 열 때만 이 파일을 불러옴 (앱 시작 속도와 무관) */
(function () {
  "use strict";
  var D = document;
  function E(t, c, x) { var e = D.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }
  function q(s, r) { return (r || D).querySelector(s); }
  function qa(s, r) { return Array.prototype.slice.call((r || D).querySelectorAll(s)); }
  function ymdOf(d) { return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2); }
  function todayY() { return ymdOf(new Date()); }
  function addY(k, n) { return ymdOf(new Date(+k.slice(0, 4), +k.slice(5, 7) - 1, +k.slice(8, 10) + n)); }
  function dowOf(k) { return new Date(+k.slice(0, 4), +k.slice(5, 7) - 1, +k.slice(8, 10)).getDay(); }
  function md(k) { return +k.slice(5, 7) + "/" + +k.slice(8, 10); }
  var WDK = "일월화수목금토"; function dw(k) { return WDK[dowOf(k)]; }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }

  /* ───────── 1) 보고 숫자 · 초안 ───────── */
  function wrP(v) { return v == null || v === "" || v === "-" || isNaN(+v) ? "-" : Math.round(+v * 100) + "%"; }
  function wrN(v) { return v == null || v === "" ? "" : isNaN(+v) ? String(v) : String(Math.round(+v * 10) / 10); }
  function wrMon(k) { var w = dowOf(k); return addY(k, w === 0 ? -6 : 1 - w); }
  function nm(n) { return String(n || "").replace(/\s+/g, " ").trim(); }
  function idxRow(n) { var I = window.SR && SR.idx; if (!I || !I.rows) return null; var key = String(n).toUpperCase().replace(/[\s\-_#.()]/g, ""); if (!I._wr) { I._wr = {}; I.rows.forEach(function (r) { var k = String(r[0]).toUpperCase().replace(/[\s\-_#.()]/g, ""); if (!I._wr[k]) I._wr[k] = r; }); } return I._wr[key] || null; }
  function siteOf(n) { var r = idxRow(n); return r ? (r[9] || (/동탄/.test(String(r[4]) + String(r[8])) ? "동탄" : "")) : null; }
  function planOf(d) { var t = todayY(), sun = addY(wrMon(t), 6), done = {}; (d.ship || []).forEach(function (s) { done[s.n] = 1; }); return (d.next || []).filter(function (x) { return x.d >= t && x.d <= sun && !done[x.n] && !/TRACK/i.test(x.t) && (x.site || siteOf(x.n)) === "동탄"; }); }
  function overOf(d) { var t = todayY(); return (d.next || []).filter(function (x) { return x.d >= t && x.wd != null && x.std != null && x.wd - (x.rk || 0) > x.std && !/TRACK/i.test(x.t) && (x.site || siteOf(x.n)) === "동탄"; }).sort(function (a, b) { return a.d < b.d ? -1 : a.d > b.d ? 1 : (b.wd - b.std) - (a.wd - a.std); }); }
  function cardOf(d) { var v = (d.card && d.card.val) || [], ty = (d.type && d.type.dt) || [], m = d.month ? +d.month.slice(5, 7) : +todayY().slice(5, 7); return { m: m, goal: v[1], cum: v[2], rate: v[3], ok: v[4], ng: v[5], pr: v[6], wk: v[7], robot: v[8], conv: v[9], full: ty[1], efem: ty[2], proc: ty[3], rb: ty[4] }; }
  function weeksOf(d) { return ((d.weeks && d.weeks.rows) || []).map(function (r) { var v = r.v, sum = v[0] === "합계"; return { w: String(v[0]), goal: v[2], act: v[3], ok: v[4], ng: v[5], pr: v[6], sum: sum, emp: !sum && v[3] == null }; }); }
  function txtOf(d) {
    var c = cardOf(d), pl = planOf(d), n = (+c.ok || 0) + (+c.ng || 0);
    return { lab0: c.m + "월 누적 출하", v0: wrN(c.cum || 0) + "대", s0: "목표 " + wrN(c.goal) + "대 · 달성 " + wrP(c.rate), v1: wrN(c.ok || 0) + "대", s1: "미준수 " + wrN(c.ng || 0) + "대", v2: n ? wrP(c.pr) : "-", s2: "목표 98%", red2: n > 0 && +c.pr < .98,
      v3: (c.conv == null || c.conv === "" ? "-" : (+c.conv).toFixed(1)) + "대", s3: "FULL " + wrN(c.full || 0) + "·EFEM " + wrN(c.efem || 0) + "·PROC " + wrN(c.proc || 0) + (+c.rb ? "·로봇 " + wrN(c.rb) : ""),
      note: "※ 준수·준수율은 ACM장비 기준 (단품로봇 출하 " + wrN(c.robot || 0) + "대) · 프레임 선입고 장비는 실제 투입일 기준" + (pl.length ? " · 금주 출하 예정 " + pl.length + "대 별도" : "") };
  }
  /* 2026-12-21 'Work Day 초과 예상' → '납기 지연 예상' (쉬운 말) · 해당 장비를 3번 슬라이드에 전부 자동으로 넣음
   *  뜻: 출하 예정일까지 남은 일정대로 가면, 작업 기간(입고 → 출하, 주말 · 휴일 · 제조 외 사유 빼고)이 표준 기간보다 길어지는 장비 */
  var OVG = "납기 지연 예상";
  function ovLine(x) { return nm(x.n) + ": " + md(x.d) + " 출하 · " + (x.wd - (x.rk || 0)) + "일 (표준 " + x.std + "일)"; }   // 칸이 좁아 짧게
  function ovRow(ov) { return { g: OVG, a: ov.length > 3 ? ov.map(function (x) { return nm(x.n) + " " + md(x.d) + " (" + (x.wd - (x.rk || 0)) + "/" + x.std + "일)"; }).join(" · ") : ov.map(ovLine).join("\n"), c: "", s: "", auto: 1 }; }   // 4대 넘으면 한 문단으로 이어 써서 표가 종합판단 칸을 덮지 않게
  function draftOf(d) {
    var c = cardOf(d), pl = planOf(d), ov = overOf(d), miss = d.miss || [], r = [];
    if (miss.length) r.push({ g: "Work Day 미준수", a: miss.length > 3 ? miss.map(function (x) { return nm(x.n) + " " + md(x.d) + " (" + (x.gap || "지연") + ")"; }).join(" · ") : miss.map(function (x) { return nm(x.n) + ": " + md(x.d) + " 출하, 보정 " + (x.gap || "지연"); }).join("\n"), c: miss.map(function (x) { return x.why; }).filter(Boolean).join("\n"), s: "" });
    if (ov.length) r.push(ovRow(ov));
    while (r.length < 3) r.push({ g: "", a: "", c: "", s: "" });
    var wkr = weeksOf(d).filter(function (x) { return !x.sum; })[(+d.wk || 1) - 1] || {};
    var j = "[종합판단] " + c.m + "월 " + (d.wk || "") + "주차 출하 " + wrN(wkr.act || 0) + "대, " + c.m + "월 누적 " + wrN(c.cum || 0) + "대·준수 " + wrN(c.ok || 0) + "대";
    if ((+c.ok || 0) + (+c.ng || 0)) j += "(" + wrP(c.pr) + (miss.length > 3 ? ", 미준수 " + miss.length + "대" : miss.length ? ", " + miss.map(function (x) { return nm(x.n) + " " + (x.gap || "지연"); }).join(", ") : "") + ")";
    if (pl.length) j += ". 금주 출하 예정 " + pl.length + "대(" + pl.map(function (x) { return nm(x.n) + " " + md(x.d); }).join(" · ") + ")";
    if (ov.length) j += ". 납기 지연 예상 " + ov.length + "대" + (ov.length > 3 ? "" : "(" + ov.map(function (x) { return nm(x.n); }).join(" · ") + ")");
    var g = "[개선방향] ", k = 0, N = "①②③";
    if (ov.length) g += N[k++] + " 납기 관리: 지연 예상 장비 공정 일정 주간 점검, 출하일 사전 확보   ";
    if (miss.length) g += N[k++] + " 지연 사유 관리: 미준수 장비 사유 즉시 입력, 원인별 대책 수립   ";
    if (!k) g += "① 출하 일정 관리: 공정별 진행 주간 점검, 주요부품 사전 확보";
    return { r: r.slice(0, 3), j: j, g: g.trim() };
  }
  function runsOf(line) {   // "[종합판단] ..." → 머리말(남색 굵게) · ① 제목: (굵게) · N주차 출하 N대 (굵게)
    var out = [], m = line.match(/^(\[[^\]]+\]\s?)/), rest = line;
    if (m) { out.push({ t: m[1], b: 1, c: "1F4E79" }); rest = line.slice(m[1].length); }
    var re = /([①②③④⑤]\s?[^:：①②③④⑤]{1,20}[:：]\s?)|(\d+주차 출하 )(\d+대)/g, last = 0, x;
    while ((x = re.exec(rest))) { if (x.index > last) out.push({ t: rest.slice(last, x.index), b: 0 }); if (x[1]) out.push({ t: x[1], b: 1 }); else { out.push({ t: x[2], b: 0 }); out.push({ t: x[3], b: 1 }); } last = re.lastIndex; }
    if (last < rest.length) out.push({ t: rest.slice(last), b: 0 });
    return out;
  }
  function dKey(d) { return (d.own ? "wrDraftO_" : "wrDraft2_") + (d.month || "").slice(0, 7) + "_" + (d.wk || ""); }   // 자체 집계 초안은 따로 기억
  function ovSync() {   // 납기 지연 예상 줄은 늘 최신 장비 목록으로 (직접 고친 문안이 아니면)
    if (!S.M || !S.d) return; var ov = overOf(S.d), i = -1;
    S.M.r.forEach(function (x, k) { if (x.g === OVG || x.g === "Work Day 초과 예상") i = k; });
    if (i >= 0 && (S.M.r[i].auto || S.M.r[i].g === "Work Day 초과 예상")) { if (ov.length) { var c0 = S.M.r[i].c, s0 = S.M.r[i].s; S.M.r[i] = ovRow(ov); S.M.r[i].c = c0; S.M.r[i].s = s0; } else S.M.r[i] = { g: "", a: "", c: "", s: "" }; }
    else if (i < 0 && ov.length) { var e = -1; S.M.r.forEach(function (x, k) { if (e < 0 && !x.g && !x.a) e = k; }); if (e >= 0) S.M.r[e] = ovRow(ov); }
    if (S.M.j) S.M.j = S.M.j.replace(/Work Day 초과 예상 (\d+)대/, "납기 지연 예상 $1대");
  }
  function dLoad(d) { try { return JSON.parse(localStorage.getItem(dKey(d)) || "null"); } catch (e) { return null; } }
  function dSave(d, v) { try { v.at = Date.now(); localStorage.setItem(dKey(d), JSON.stringify(v)); } catch (e) {} }

  /* ───────── 2) PPT 파일 (XML) ───────── */
  var X = { A: "http://schemas.openxmlformats.org/drawingml/2006/main", P: "http://schemas.openxmlformats.org/presentationml/2006/main", C: "http://schemas.openxmlformats.org/drawingml/2006/chart", R: "http://schemas.openxmlformats.org/officeDocument/2006/relationships", S: "http://schemas.openxmlformats.org/spreadsheetml/2006/main" };
  function kids(el, ns, tag) { var o = []; if (!el) return o; for (var i = 0; i < el.childNodes.length; i++) { var n = el.childNodes[i]; if (n.nodeType === 1 && (!tag || n.localName === tag) && (!ns || n.namespaceURI === ns)) o.push(n); } return o; }
  function kid(el, ns, tag) { return kids(el, ns, tag)[0] || null; }
  function all(el, ns, tag) { return el ? Array.prototype.slice.call(el.getElementsByTagNameNS(ns, tag)) : []; }
  function textOf(el) { return all(el, X.A, "t").map(function (t) { return t.textContent; }).join(""); }
  function parse(s) { return new DOMParser().parseFromString(s, "application/xml"); }
  function ser(doc) { return new XMLSerializer().serializeToString(doc); }
  function relsOf(xml, base) {   // {rId: 경로}
    var o = {}; if (!xml) return o; var m = parse(xml), parts0 = base.split("/"); parts0.pop();
    Array.prototype.slice.call(m.getElementsByTagName("Relationship")).forEach(function (r) {
      var t = r.getAttribute("Target") || "", mode = r.getAttribute("TargetMode"); if (mode === "External") return;
      var parts = t.charAt(0) === "/" ? [] : parts0.slice(); t.replace(/^\//, "").split("/").forEach(function (s) { if (s === "..") parts.pop(); else if (s !== ".") parts.push(s); });
      o[r.getAttribute("Id")] = { p: parts.join("/"), type: r.getAttribute("Type") || "" };
    });
    return o;
  }
  function relPath(p) { return p.replace(/([^\/]+)$/, "_rels/$1.rels"); }
  var LIB = null;
  function zipLib() {
    if (window.JSZip) return Promise.resolve(window.JSZip);
    if (LIB) return LIB;
    LIB = new Promise(function (res, rej) { var s = D.createElement("script"); s.src = "https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js"; s.onload = function () { window.JSZip ? res(window.JSZip) : rej(new Error("PPT 도구를 불러오지 못했습니다.")); }; s.onerror = function () { LIB = null; rej(new Error("PPT 도구를 불러오지 못했습니다. 인터넷 연결을 확인합니다.")); }; D.head.appendChild(s); });
    return LIB;
  }
  // 파일 열기: 슬라이드 · 레이아웃 · 마스터 · 테마 · 차트 · 그림까지 읽어 둠
  function openPack(buf) {
    var Z, zip, pk = { files: {}, rels: {}, media: {}, slides: [], docs: {} };
    return zipLib().then(function (JZ) { Z = JZ; return Z.loadAsync(buf); }).then(function (z) {
      zip = z; pk.zip = z; pk.Z = Z;
      var names = Object.keys(z.files).filter(function (n) { return !z.files[n].dir && (/\.xml$|\.rels$/.test(n)); });
      return Promise.all(names.map(function (n) { return z.file(n).async("string").then(function (s) { pk.files[n] = s; }); }));
    }).then(function () {
      var pres = parse(pk.files["ppt/presentation.xml"] || ""), pr = relsOf(pk.files["ppt/_rels/presentation.xml.rels"], "ppt/presentation.xml");
      var sz = kid(pres.documentElement, X.P, "sldSz"); pk.W = sz ? +sz.getAttribute("cx") : 12192000; pk.H = sz ? +sz.getAttribute("cy") : 6858000;
      all(pres, X.P, "sldId").forEach(function (s) { var r = pr[s.getAttributeNS(X.R, "id") || s.getAttribute("r:id")]; if (r && pk.files[r.p]) pk.slides.push(r.p); });
      var imgs = Object.keys(zip.files).filter(function (n) { return /^ppt\/media\//.test(n) && /\.(png|jpe?g|gif|bmp|svg)$/i.test(n); });
      return Promise.all(imgs.map(function (n) { return zip.file(n).async("blob").then(function (b) { var t = /\.svg$/i.test(n) ? "image/svg+xml" : /\.png$/i.test(n) ? "image/png" : /\.gif$/i.test(n) ? "image/gif" : "image/jpeg"; pk.media[n] = URL.createObjectURL(new Blob([b], { type: t })); }); }));
    }).then(function () { return pk; });
  }
  function docOf(pk, p) { if (!pk.docs[p] && pk.files[p]) pk.docs[p] = parse(pk.files[p]); return pk.docs[p] || null; }
  function relOf(pk, p) { if (!pk.rels[p]) pk.rels[p] = relsOf(pk.files[relPath(p)], p); return pk.rels[p]; }
  function closePack(pk) { if (!pk) return; Object.keys(pk.media).forEach(function (k) { try { URL.revokeObjectURL(pk.media[k]); } catch (e) {} }); }

  /* ── 동탄 칸 채우기 (문서 객체에 바로) ── */
  function shapeBy(doc, name) { var hit = null; all(doc, X.P, "cNvPr").forEach(function (n) { if (!hit && n.getAttribute("name") === name) { var p = n; while (p && !(p.namespaceURI === X.P && /^(sp|graphicFrame)$/.test(p.localName))) p = p.parentNode; hit = p; } }); return hit; }
  function yOf(el) { var o = all(el, X.A, "off")[0]; return o ? +o.getAttribute("y") : 0; }
  function setRun(r, t, b, col) { var rp = kid(r, X.A, "rPr"), tt = kid(r, X.A, "t"); if (tt) tt.textContent = t; if (rp) { if (b != null) rp.setAttribute("b", b ? "1" : "0"); if (col) { var sf = kid(rp, X.A, "solidFill"), cl = sf && kid(sf, X.A, "srgbClr"); if (cl) cl.setAttribute("val", col); } rp.removeAttribute("err"); } }
  function setParas(tb, lines) {   // lines = [[{t,b,c}], ...] · 같은 순서의 원래 문단 · 글자 모양을 본으로 (없으면 마지막 것)
    var ps = kids(tb, X.A, "p"); if (!ps.length) return; var r00 = null;
    ps.forEach(function (p) { kids(p, X.A, "r").forEach(function (r) { if (!r00) r00 = r; }); });
    var tp = ps.map(function (p) { return { p: p, pPr: kid(p, X.A, "pPr"), end: kid(p, X.A, "endParaRPr"), rs: kids(p, X.A, "r") }; });
    ps.forEach(function (p) { tb.removeChild(p); });
    lines.forEach(function (runs, i) {
      var T = tp[Math.min(i, tp.length - 1)], p = T.p.cloneNode(false); if (T.pPr) p.appendChild(T.pPr.cloneNode(true));
      (runs.length ? runs : [{ t: "" }]).forEach(function (ru, k) { var rt = T.rs[Math.min(k, T.rs.length - 1)] || r00; if (!rt) return; var r = rt.cloneNode(true); setRun(r, ru.t, ru.b, ru.c); p.appendChild(r); });
      if (T.end) p.appendChild(T.end.cloneNode(true)); tb.appendChild(p);
    });
  }
  function bodyOf(el) { return all(el, X.P, "txBody")[0] || all(el, X.A, "txBody")[0]; }
  function cellSet(tc, text, b, col) { var tb = kid(tc, X.A, "txBody"); if (tb) setParas(tb, String(text == null ? "" : text).split("\n").map(function (l) { return [{ t: l, b: b, c: col }]; })); }
  function rowsOf(gf) { var t = all(gf, X.A, "tbl")[0]; return t ? kids(t, X.A, "tr") : []; }
  function seriesName(s) { var tx = kid(s, X.C, "tx"); return tx ? all(tx, X.C, "v").map(function (v) { return v.textContent; }).join("").replace(/\s+/g, "") : ""; }
  function fillChart(doc, cats, data) {
    var n = cats.length, cols = {};
    all(doc, X.C, "ser").forEach(function (s) {
      var vals = data[seriesName(s)]; if (!vals) return;
      var cat = kid(s, X.C, "cat"), val = kid(s, X.C, "val");
      var sr = cat && all(cat, X.C, "strRef")[0];
      if (sr) { var f = kid(sr, X.C, "f"); if (f) f.textContent = f.textContent.replace(/\$(\d+):\$([A-Z]+)\$\d+$/, "$$$1:$$$2$$" + (n + 1)); var sc = kid(sr, X.C, "strCache"); if (sc) { while (sc.firstChild) sc.removeChild(sc.firstChild); var pc = doc.createElementNS(X.C, "c:ptCount"); pc.setAttribute("val", n); sc.appendChild(pc); cats.forEach(function (cv, i) { var pt = doc.createElementNS(X.C, "c:pt"); pt.setAttribute("idx", i); var v = doc.createElementNS(X.C, "c:v"); v.textContent = cv; pt.appendChild(v); sc.appendChild(pt); }); } }
      var nr = val && all(val, X.C, "numRef")[0];
      if (nr) { var f2 = kid(nr, X.C, "f"); if (f2) { var mm = f2.textContent.match(/!\$([A-Z]+)\$/); if (mm) cols[mm[1]] = vals; f2.textContent = f2.textContent.replace(/\$(\d+):\$([A-Z]+)\$\d+$/, "$$$1:$$$2$$" + (n + 1)); } var nc = kid(nr, X.C, "numCache"); if (nc) { var fc = kid(nc, X.C, "formatCode"); while (nc.firstChild) nc.removeChild(nc.firstChild); if (fc) nc.appendChild(fc); var pc2 = doc.createElementNS(X.C, "c:ptCount"); pc2.setAttribute("val", n); nc.appendChild(pc2); vals.forEach(function (x, i) { if (x == null || x === "") return; var pt = doc.createElementNS(X.C, "c:pt"); pt.setAttribute("idx", i); var v = doc.createElementNS(X.C, "c:v"); v.textContent = String(+x); pt.appendChild(v); nc.appendChild(pt); }); } }
    });
    return cols;
  }
  function sheetXml(xml, cats, cols) {
    var doc = parse(xml), sd = doc.getElementsByTagNameNS(X.S, "sheetData")[0]; if (!sd) return xml;
    Array.prototype.slice.call(sd.getElementsByTagNameNS(X.S, "row")).forEach(function (r) { if (+r.getAttribute("r") >= 2) sd.removeChild(r); });
    var L = Object.keys(cols).sort();
    cats.forEach(function (cv, i) {
      var rn = i + 2, row = doc.createElementNS(X.S, "row"); row.setAttribute("r", rn);
      var a = doc.createElementNS(X.S, "c"); a.setAttribute("r", "A" + rn); a.setAttribute("t", "inlineStr"); var is = doc.createElementNS(X.S, "is"), t = doc.createElementNS(X.S, "t"); t.textContent = cv; is.appendChild(t); a.appendChild(is); row.appendChild(a);
      L.forEach(function (c) { var x = cols[c][i]; if (x == null || x === "") return; var e = doc.createElementNS(X.S, "c"); e.setAttribute("r", c + rn); var v = doc.createElementNS(X.S, "v"); v.textContent = String(+x); e.appendChild(v); row.appendChild(e); });
      sd.appendChild(row);
    });
    var dm = doc.getElementsByTagNameNS(X.S, "dimension")[0]; if (dm) dm.setAttribute("ref", "A1:" + (L[L.length - 1] || "D") + (cats.length + 1));
    return ser(doc);
  }
  // 사업부 카드 · 주차 표 문구 (성남 · 동탄 같은 모양)
  function siteTxt(d, key) {
    var cv = key === "sn" ? ["", 0, 0, 0, 0, 0, null, 0, 0, 0] : (d.cards && d.cards[key] && d.cards[key].val) || (d.card && d.card.val) || [], ty = (d.type && d.type[key]) || [], m = d.month ? +d.month.slice(5, 7) : +todayY().slice(5, 7);
    var c = { goal: cv[1], cum: cv[2], rate: cv[3], ok: cv[4], ng: cv[5], pr: cv[6], wk: cv[7], robot: cv[8], conv: cv[9] }, n = (+c.ok || 0) + (+c.ng || 0);
    return { lab0: m + "월 누적 출하", v0: wrN(c.cum || 0) + "대", s0: "목표 " + wrN(c.goal) + "대 · 달성 " + wrP(c.rate), v1: wrN(c.ok || 0) + "대", s1: "미준수 " + wrN(c.ng || 0) + "대", v2: n ? wrP(c.pr) : "-", red2: n > 0 && +c.pr < .98,
      v3: (c.conv == null || c.conv === "" ? "-" : (+c.conv).toFixed(1)) + "대", s3: key === "dt" && d.s3 ? d.s3 : "FULL " + wrN(ty[1] || 0) + "·EFEM " + wrN(ty[2] || 0) + "·PROC " + wrN(ty[3] || 0) + (+ty[4] ? "·로봇 " + wrN(ty[4]) : ""), robot: wrN(c.robot || 0) };
  }
  function weeksRows(w) { return ((w && w.rows) || []).map(function (r) { var v = r.v, sum = v[0] === "합계"; return { w: String(v[0]), goal: v[2], act: v[3], ok: v[4], ng: v[5], pr: v[6], sum: sum, emp: !sum && v[3] == null }; }); }
  function pct1(v) { return v == null || v === "" || isNaN(+v) ? "-" : (Math.round(+v * 1000) / 10).toFixed(1) + "%"; }
  // 채운 곳 기록: fill = 자동으로 채운 도형 · edit = 슬라이드에서 고칠 수 있는 칸
  function fillPack(pk, d, M) {
    var c = cardOf(d), res = { miss: [], s2: "", s3: "", n: 0, fill: new Set(), edit: new Map(), embeds: [], ctext: new Map() }, auth = d.auth || {};
    pk.slides.forEach(function (p) { var s = pk.files[p]; if (!res.s2 && s.indexOf('name="동탄 카드값 0"') >= 0) res.s2 = p; if (!res.s3 && s.indexOf("제조1-B팀") >= 0 && s.indexOf("공정 리스크") >= 0) res.s3 = p; });
    var wkTxt = c.m + "월 " + (d.wk || "") + "주차";
    function paras(doc, name, lines) { var s = shapeBy(doc, name); if (!s) { res.miss.push(name); return null; } setParas(bodyOf(s), lines); res.fill.add(s); res.n++; return s; }
    function one(doc, name, text, col) { return paras(doc, name, [[{ t: text, c: col }]]); }
    function weekTable(doc, name, W) {
      var gf = shapeBy(doc, name); if (!gf) { res.miss.push(name); return; }
      var trs = rowsOf(gf), body = trs.slice(1), tbl = trs[0].parentNode, sumTr = body[body.length - 1], wk = body.slice(0, -1), need = W.filter(function (w) { return !w.sum; }).length;
      while (wk.length > need && wk.length > 1) tbl.removeChild(wk.pop());
      while (wk.length < need) { var cl = wk[wk.length - 1].cloneNode(true); tbl.insertBefore(cl, sumTr); wk.push(cl); }
      var wi = 0;
      W.forEach(function (w) {
        var tr = w.sum ? sumTr : wk[wi++], tcs = kids(tr, X.A, "tc"); if (!tr || tcs.length < 6) return;
        var hasN = (+w.ok || 0) + (+w.ng || 0) > 0, vals = [w.w, wrN(w.goal), w.emp ? "" : wrN(w.act || 0), w.emp ? "" : wrN(w.ok || 0), w.emp ? "" : wrN(w.ng || 0), w.emp ? "" : hasN ? wrP(w.pr) : "-"], reds = [0, 0, 0, 0, !w.sum && +w.ng > 0, hasN && +w.pr < .98];
        vals.forEach(function (v, k) { cellSet(tcs[k], v, k === 0 || w.sum ? 1 : 0, reds[k] ? "DC2626" : "222222"); });
      });
      res.fill.add(gf); res.n++;
    }
    function chart(doc, slideP, name, cats, data) {
      var cf = shapeBy(doc, name), ce = cf && all(cf, X.C, "chart")[0], rid = ce && (ce.getAttributeNS(X.R, "id") || ce.getAttribute("r:id")), rr = rid && relOf(pk, slideP)[rid];
      if (!rr || !pk.files[rr.p]) { res.miss.push(name); return; }
      res.ctext.set(cf, JSON.stringify([cats, data]));
      var cols = fillChart(docOf(pk, rr.p), cats, data), em = null, cr = relOf(pk, rr.p); Object.keys(cr).forEach(function (k) { if (/package$/.test(cr[k].type)) em = cr[k].p; });
      if (em) res.embeds.push({ p: em, cats: cats, cols: cols });
      res.fill.add(cf); res.n++;
    }
    function site(doc, key, label, W) {
      var T = siteTxt(d, key);
      one(doc, label + " 카드라벨 0", T.lab0);
      one(doc, label + " 카드값 0", T.v0); one(doc, label + " 카드보조 0", T.s0);
      one(doc, label + " 카드값 1", T.v1); one(doc, label + " 카드보조 1", T.s1);
      one(doc, label + " 카드값 2", T.v2, T.red2 ? "DC2626" : "0B2A5B"); one(doc, label + " 카드보조 2", "목표 98%");
      one(doc, label + " 카드값 3", T.v3); one(doc, label + " 카드보조 3", T.s3);
      if (auth[key]) one(doc, label + " 작성자", "작성자: " + auth[key]);
      weekTable(doc, label + " 산정표", W);
      var wks = W.filter(function (w) { return !w.sum; });
      chart(doc, res.s2, label + " 주차별 차트", wks.map(function (w) { return w.w; }), { "출하실적": wks.map(function (w) { return w.emp ? null : +w.act || 0; }), "WD준수": wks.map(function (w) { return w.emp ? null : +w.ok || 0; }), "목표": wks.map(function (w) { return w.goal == null ? null : +w.goal; }) });
      return T;
    }
    if (res.s2) {
      var doc = docOf(pk, res.s2), pl = planOf(d);
      one(doc, "Text 0", "제조본부 | " + c.m + "월 장비 출하 실적 현황 (성남·동탄)"); one(doc, "Text 1", wkTxt);
      var Ts = site(doc, "sn", "성남", weeksRows(d.weeks).map(function (w) { return { w: w.w, goal: 0, act: 0, ok: 0, ng: 0, pr: "-", sum: w.sum, emp: false }; }));   // 2026-12-08 성남은 숫자를 받지 않고 모두 0
      one(doc, "성남 비고", "※ 준수·준수율 ACM장비 기준 (단품로봇 " + Ts.robot + "대) · 환산: FULL 1, EFEM·PROC 0.5");
      var Td = site(doc, "dt", "동탄", weeksRows(d.weeks));
      one(doc, "동탄 비고", "※ 준수·준수율은 ACM장비 기준 (단품로봇 출하 " + Td.robot + "대) · 프레임 선입고 장비는 실제 투입일 기준" + (pl.length ? " · 금주 출하 예정 " + pl.length + "대 별도" : ""));
      // 제조 통합 실적
      var bd = d.base ? md(d.base) : md(todayY()), yr = (d.month || todayY()).slice(0, 4);
      paras(doc, "통합 제목", [[{ t: "제조 통합 실적" }, { t: "  " + yr + "년 누적 (" + bd + " 기준) · ACM장비 / 단품로봇 구분 · 목표·KPI는 PO 대수 기준" }]]);
      var tot = d.tot || {};
      [["acm", "ACM", "0B2A5B"], ["rb", "로봇", "17A2B8"]].forEach(function (k) {
        var r = tot[k[0]]; if (!r) { res.miss.push(k[1] + " 카드값"); return; }
        one(doc, k[1] + " 카드값", pct1(r[4]), k[2]);
        var gap = r[6] == null || isNaN(+r[6]) ? "-" : ((+r[6] >= 0 ? "+" : "") + (Math.round(+r[6] * 1000) / 10).toFixed(1) + "%p");
        paras(doc, k[1] + " 카드보조", [[{ t: "목표 " + Math.round(+r[5] * 100) + "% · " }, { t: "Gap " + gap, c: +r[6] < 0 ? "DC2626" : "16A34A" }, { t: " · KPI " + (r[7] || "-") }], [{ t: wrN(r[1]) + "대 중 " + wrN(r[2]) + "대 준수 (지연 " + wrN(r[3]) + "대)" }]]);
      });
      // TYPE별 출하표
      var tyGf = shapeBy(doc, "TYPE별 출하표"), ty = d.type || {};
      if (!tyGf) res.miss.push("TYPE별 출하표"); else {
        var trs2 = rowsOf(tyGf).slice(1), rowsD = [[c.m + "월", ["", 0, 0, 0, 0, 0, 0], "성남 "], [c.m + "월", ty.dt, "동탄 "], [c.m + "월 합계", ty.sum, ""], [yr + " 누적", ty.cum, ""]];
        rowsD.forEach(function (rd, i) { var tr = trs2[i]; if (!tr) return; var tcs = kids(tr, X.A, "tc"), v = rd[1] || []; cellSet(tcs[0], rd[2] + rd[0], 1, "222222"); for (var k = 1; k <= 6 && k < tcs.length; k++) cellSet(tcs[k], v[k] == null ? "" : k === 6 ? (+v[k]).toFixed(1) : wrN(v[k]), i >= 2 ? 1 : 0, k === 6 ? "1F4E79" : "222222"); });
        res.fill.add(tyGf); res.n++;
      }
      // 금월 Work Day 미준수 (성남 · 동탄)
      var ma = d.missAll || d.miss || [], ls = function (st) { var a = ma.filter(function (x) { return (x.site || "동탄") === st; }); return a.length ? a.slice(0, 6).map(function (x) { return nm(x.n) + " (" + String(x.gap || "").replace(/\s*지연$/, "") + ")"; }).join(" · ") + (a.length > 6 ? " 외 " + (a.length - 6) + "대 (3번 슬라이드)" : "") : "없음"; };   // 7대부터는 6대만 쓰고 나머지는 3번 슬라이드에 (칸 넘침 방지)
      paras(doc, "미준수 목록", [[{ t: c.m + "월 Work Day 미준수 (ACM " + ma.length + "대)" }], [{ t: "성남  " }, { t: ls("성남") }], [{ t: "동탄  " }, { t: ls("동탄") }]]);
      if (d.own) ["TRACK 배지 텍스트", "TRACK 배지"].forEach(function (nmS) { var sp = shapeBy(doc, nmS); if (sp && sp.parentNode) sp.parentNode.removeChild(sp); });   // 자체 집계: TRACK 빼기 (12/30 요청 · 숫자에도 원래 TRACK 제외)
      else if (d.track) paras(doc, "TRACK 배지 텍스트", d.trackPlan ? [[{ t: "TRACK(별도) " }, { t: c.m + "월 " + wrN(d.track[2]) + "대 / 계획 " + wrN(d.track[1]) + "대" }, { t: "  Backlog 집계" }]] : [[{ t: "TRACK(별도) " }, { t: c.m + "월 " + wrN(d.track[2]) + "대 / 목표 " + wrN(d.track[1]) + "대" }, { t: "  생산관리 집계" }]]);
      // 월별 출하 · ACM 누적 준수율
      var mon = d.mon || []; if (mon.length) chart(doc, res.s2, "월별 출하·ACM 누적 준수율 차트", mon.map(function (r) { return r[0]; }), { "ACM장비": mon.map(function (r) { return r[1]; }), "단품로봇": mon.map(function (r) { return r[2]; }), "ACM누적준수율": mon.map(function (r) { return r[7] === "-" ? null : r[7]; }) });
    }
    if (res.s3) {
      var d3 = docOf(pk, res.s3), sps = all(d3, X.P, "sp"), gfs = all(d3, X.P, "graphicFrame");
      one(d3, "Text 1", wkTxt);
      if (auth.sn) one(d3, "Text 4", "작성자: " + auth.sn);
      if (auth.dt) one(d3, "Text 9", "작성자: " + auth.dt);
      var hd = sps.filter(function (s) { var t = textOf(s).trim(); return /^동탄/.test(t) && /공정 리스크/.test(t); })[0];
      if (!hd) res.miss.push("동탄 공정 리스크 제목"); else {
        var hy = yOf(hd), tb = gfs.filter(function (g) { return all(g, X.A, "tbl").length && yOf(g) > hy; }).sort(function (a, b) { return yOf(a) - yOf(b); })[0];
        if (!tb) res.miss.push("동탄 리스크 표"); else {
          var rows = rowsOf(tb).slice(1);
          M.r.slice(0, 3).forEach(function (r, i) { var tr = rows[i]; if (!tr) return; var tcs = kids(tr, X.A, "tc"); if (tcs.length < 5) return; cellSet(tcs[1], r.g, 1, "0B2A5B"); cellSet(tcs[2], r.a, 0, "222222"); cellSet(tcs[3], r.c, 0, "222222"); cellSet(tcs[4], r.s, 0, "1F4E79"); ["g", "a", "c", "s"].forEach(function (f, k) { res.edit.set(tcs[k + 1], { r: i, f: f }); }); });
          var r3 = M.r[2] || {}; if (rows[2] && M.r[0] && M.r[0].a && M.r[1] && M.r[1].a && !r3.g && !r3.a && !r3.c && !r3.s) rows[2].parentNode.removeChild(rows[2]);   // 1 · 2줄이 차 있고 3줄이 비면 빼서 아래 종합판단 칸과 겹치지 않게
          res.fill.add(tb); res.n++;
        }
        var ty3 = tb ? yOf(tb) : hy, jd = sps.filter(function (s) { return /^\[종합판단\]/.test(textOf(s).trim()) && yOf(s) > ty3; }).sort(function (a, b) { return yOf(a) - yOf(b); })[0];
        if (!jd) res.miss.push("동탄 종합판단"); else { setParas(bodyOf(jd), [M.j, M.g].map(function (l) { return runsOf(String(l || "").replace(/\n+/g, " ")).map(function (r) { return { t: r.t, b: r.b, c: r.c || "222222" }; }); })); res.edit.set(jd, { j: 1 }); res.fill.add(jd); res.n++; }
      }
    }
    return res;
  }
  function buildFile(pk, res) {   // 지금 문서 → .pptx
    var z = pk.zip, Z = pk.Z;
    Object.keys(pk.docs).forEach(function (p) { z.file(p, ser(pk.docs[p])); });
    return Promise.all(res.embeds.map(function (e) {
      if (!z.file(e.p)) return null;
      return z.file(e.p).async("arraybuffer").then(function (b) { return Z.loadAsync(b); }).then(function (ez) {
        var sp = "xl/worksheets/sheet1.xml"; if (!ez.file(sp)) return;
        return ez.file(sp).async("string").then(function (sx) { ez.file(sp, sheetXml(sx, e.cats, e.cols)); noDir(ez); return ez.generateAsync({ type: "arraybuffer", compression: "DEFLATE" }); }).then(function (nb) { if (nb) z.file(e.p, nb); });
      });
    })).then(function () { noDir(z); return z.generateAsync({ type: "blob", mimeType: "application/vnd.openxmlformats-officedocument.presentationml.presentation", compression: "DEFLATE" }); });
  }
  function noDir(z) { Object.keys(z.files).forEach(function (n) { if (z.files[n].dir) delete z.files[n]; }); }

  /* ───────── 3) 슬라이드 그리기 (이 양식에 쓰인 도형 · 표 · 차트 · 그림) ───────── */
  var BASEW = 960;   // 그리는 기준 폭(px) · 화면에서는 CSS로 맞춰 키움
  function themeOf(pk, layoutP) {
    var lr = relOf(pk, layoutP), mp = null; Object.keys(lr).forEach(function (k) { if (/slideMaster$/.test(lr[k].type)) mp = lr[k].p; });
    var th = null; if (mp) { var mr = relOf(pk, mp); Object.keys(mr).forEach(function (k) { if (/theme$/.test(mr[k].type)) th = mr[k].p; }); }
    var cs = {}, td = th && docOf(pk, th), sch = td && all(td, X.A, "clrScheme")[0];
    if (sch) kids(sch, X.A, null).forEach(function (c) { var v = kid(c, X.A, "srgbClr"), s = kid(c, X.A, "sysClr"); cs[c.localName] = v ? v.getAttribute("val") : s ? s.getAttribute("lastClr") : "000000"; });
    var fonts = { major: "", minor: "" };
    if (td) { var mj = all(td, X.A, "majorFont")[0], mn = all(td, X.A, "minorFont")[0]; if (mj) { var e1 = kid(mj, X.A, "ea"), l1 = kid(mj, X.A, "latin"); fonts.major = (e1 && e1.getAttribute("typeface")) || (l1 && l1.getAttribute("typeface")) || ""; } if (mn) { var e2 = kid(mn, X.A, "ea"), l2 = kid(mn, X.A, "latin"); fonts.minor = (e2 && e2.getAttribute("typeface")) || (l2 && l2.getAttribute("typeface")) || ""; } }
    return { master: mp, cs: cs, fonts: fonts };
  }
  function hexMix(hex, f) { var n = parseInt(hex, 16), r = n >> 16 & 255, g = n >> 8 & 255, b = n & 255; return f(r, g, b); }
  function colorOf(el, th) {   // solidFill 안의 색 → "#RRGGBB" (lumMod · lumOff · tint · shade · alpha 대략)
    if (!el) return null;
    var c = kid(el, X.A, "srgbClr") || kid(el, X.A, "schemeClr") || kid(el, X.A, "sysClr") || kid(el, X.A, "prstClr"); if (!c) return null;
    var hex = c.localName === "srgbClr" ? c.getAttribute("val") : c.localName === "sysClr" ? (c.getAttribute("lastClr") || "000000") : c.localName === "prstClr" ? ({ black: "000000", white: "FFFFFF", red: "FF0000" }[c.getAttribute("val")] || "000000") : (function (v) { var map = { bg1: "lt1", tx1: "dk1", bg2: "lt2", tx2: "dk2" }; return (th && th.cs[map[v] || v]) || "000000"; })(c.getAttribute("val"));
    var lm = kid(c, X.A, "lumMod"), lo = kid(c, X.A, "lumOff"), ti = kid(c, X.A, "tint"), sh = kid(c, X.A, "shade"), al = kid(c, X.A, "alpha");
    var rgb = hexMix(hex, function (r, g, b) { return [r, g, b]; });
    if (lm || lo) { var m = lm ? +lm.getAttribute("val") / 1e5 : 1, o = lo ? +lo.getAttribute("val") / 1e5 : 0; rgb = rgb.map(function (v) { return Math.max(0, Math.min(255, Math.round(v * m + 255 * o))); }); }
    if (ti) { var t = +ti.getAttribute("val") / 1e5; rgb = rgb.map(function (v) { return Math.round(255 - (255 - v) * t); }); }
    if (sh) { var s = +sh.getAttribute("val") / 1e5; rgb = rgb.map(function (v) { return Math.round(v * s); }); }
    var a = al ? +al.getAttribute("val") / 1e5 : 1;
    return a < 1 ? "rgba(" + rgb.join(",") + "," + a + ")" : "#" + rgb.map(function (v) { return ("0" + v.toString(16)).slice(-2); }).join("");
  }
  function fillOf(spPr, style, th) {
    if (spPr) { if (kid(spPr, X.A, "noFill")) return null; var sf = kid(spPr, X.A, "solidFill"); if (sf) return colorOf(sf, th); var gf = kid(spPr, X.A, "gradFill"); if (gf) { var gs = all(gf, X.A, "gs")[0]; if (gs) return colorOf(gs, th); } }
    if (style) { var fr = kid(style, X.A, "fillRef"); if (fr && +fr.getAttribute("idx") > 0 && !(spPr && kid(spPr, X.A, "noFill"))) return colorOf(fr, th); }
    return null;
  }
  function lineOf(spPr, style, th, k) {
    var ln = spPr && kid(spPr, X.A, "ln");
    if (ln) { if (kid(ln, X.A, "noFill")) return null; var sf = kid(ln, X.A, "solidFill"); var w = ln.getAttribute("w"); var dash = kid(ln, X.A, "prstDash"); if (sf) return { c: colorOf(sf, th), w: Math.max(.5, (w ? +w : 12700) * k), d: dash ? dash.getAttribute("val") : "" }; }
    if (style && (!ln || !kids(ln, null, null).length)) { var lr = kid(style, X.A, "lnRef"); if (lr && +lr.getAttribute("idx") > 0 && ln && ln.getAttribute("w")) return { c: colorOf(lr, th), w: +ln.getAttribute("w") * k, d: "" }; }
    return null;
  }
  function xfrmOf(el) { var x = all(el, X.A, "xfrm")[0] || all(el, X.P, "xfrm")[0]; if (!x) return null; var o = kid(x, X.A, "off"), e = kid(x, X.A, "ext"); return { x: o ? +o.getAttribute("x") : 0, y: o ? +o.getAttribute("y") : 0, w: e ? +e.getAttribute("cx") : 0, h: e ? +e.getAttribute("cy") : 0, rot: +(x.getAttribute("rot") || 0) / 60000, fh: x.getAttribute("flipH") === "1", fv: x.getAttribute("flipV") === "1" }; }
  function fontCss(tf, th) { var f = tf || ""; if (/^\+m[jn]-/.test(f)) f = /^\+mj/.test(f) ? th.fonts.major : th.fonts.minor; return (f ? '"' + f.replace(/"/g, "") + '",' : "") + '"맑은 고딕","Malgun Gothic","Apple SD Gothic Neo",Pretendard,"Noto Sans KR",sans-serif'; }
  // 글자 상자: txBody → div (안쪽 여백 · 세로 정렬 · 문단 · 글자)
  function textBox(tb, ctx, box, def) {
    var bp = kid(tb, X.A, "bodyPr"), k = ctx.k, th = ctx.th;
    var ins = function (a, dv) { var v = bp && bp.getAttribute(a); return (v != null ? +v : dv) * k; };
    var wrap = E("div", "tx"); var an = bp && bp.getAttribute("anchor") || (def && def.anchor) || "t";
    wrap.style.cssText = "position:absolute;inset:0;display:flex;flex-direction:column;justify-content:" + (an === "ctr" ? "center" : an === "b" ? "flex-end" : "flex-start") + ";padding:" + ins("tIns", def && def.t != null ? def.t : 45720) + "px " + ins("rIns", def && def.r != null ? def.r : 91440) + "px " + ins("bIns", def && def.b != null ? def.b : 45720) + "px " + ins("lIns", def && def.l != null ? def.l : 91440) + "px;box-sizing:border-box;" + (bp && bp.getAttribute("wrap") === "none" ? "white-space:nowrap;" : "");
    var ls = kid(tb, X.A, "lstStyle"), l1 = ls && kid(ls, X.A, "lvl1pPr"), dr = l1 && kid(l1, X.A, "defRPr");
    var dsz = dr && dr.getAttribute("sz") ? +dr.getAttribute("sz") : def && def.sz || 1800, dcol = dr && colorOf(kid(dr, X.A, "solidFill"), th), dalg = l1 && l1.getAttribute("algn");
    var fs = all(bp, X.A, "normAutofit")[0], scale = fs && fs.getAttribute("fontScale") ? +fs.getAttribute("fontScale") / 1e5 : 1;
    kids(tb, X.A, "p").forEach(function (p) {
      var pp = kid(p, X.A, "pPr"), pd = E("div"), algn = (pp && pp.getAttribute("algn")) || dalg || "l";
      pd.style.textAlign = { ctr: "center", r: "right", just: "justify", dist: "justify" }[algn] || "left";
      var lsp = pp && all(pp, X.A, "lnSpc")[0], pct = lsp && kid(lsp, X.A, "spcPct"); pd.style.lineHeight = pct ? (1.2 * +pct.getAttribute("val") / 1e5).toFixed(2) : "1.2";
      var sb = pp && kid(pp, X.A, "spcBef"), sbp = sb && kid(sb, X.A, "spcPts"); if (sbp) pd.style.marginTop = (+sbp.getAttribute("val") / 100 * 12700 * k) + "px";
      var sa = pp && kid(pp, X.A, "spcAft"), sap = sa && kid(sa, X.A, "spcPts"); if (sap) pd.style.marginBottom = (+sap.getAttribute("val") / 100 * 12700 * k) + "px";
      var mar = pp && pp.getAttribute("marL"); if (mar && +mar) pd.style.paddingLeft = (+mar * k) + "px";
      var any = false, maxSz = 0;
      kids(p, null, null).forEach(function (r) {
        if (r.namespaceURI !== X.A) return;
        if (r.localName === "br") { pd.appendChild(E("br")); return; }
        if (r.localName !== "r" && r.localName !== "fld") return;
        var rp = kid(r, X.A, "rPr"), t = kid(r, X.A, "t"), s = E("span"), txt = t ? t.textContent : "";
        if (r.localName === "fld" && /slidenum/.test(r.getAttribute("type") || "")) txt = String(ctx.no || txt);
        s.textContent = txt;
        var sz = (rp && rp.getAttribute("sz") ? +rp.getAttribute("sz") : dsz) * scale; maxSz = Math.max(maxSz, sz);
        var col = (rp && colorOf(kid(rp, X.A, "solidFill"), th)) || dcol || (def && def.col) || "#000000";
        var lat = rp && (kid(rp, X.A, "ea") || kid(rp, X.A, "latin"));
        var b = rp && rp.getAttribute("b") != null ? rp.getAttribute("b") === "1" : !!(dr && dr.getAttribute("b") === "1") || !!(def && def.b);
        s.style.cssText = "font-size:" + (sz / 100 * 12700 * k).toFixed(2) + "px;color:" + col + ";font-weight:" + (b ? 700 : 400) + ";" + (rp && rp.getAttribute("i") === "1" ? "font-style:italic;" : "") + (rp && rp.getAttribute("u") && rp.getAttribute("u") !== "none" ? "text-decoration:underline;" : "") + "font-family:" + fontCss(lat && lat.getAttribute("typeface"), th) + ";white-space:pre-wrap;";
        pd.appendChild(s); if (txt) any = true;
      });
      if (maxSz) pd.style.fontSize = (maxSz / 100 * 12700 * k).toFixed(2) + "px";   // 줄 높이 기준 = 그 문단 글자 크기 (바깥 글자 크기로 줄이 벌어지지 않게)
      if (!any) { var ep = kid(p, X.A, "endParaRPr"), esz = ep && ep.getAttribute("sz") ? +ep.getAttribute("sz") : dsz; pd.style.fontSize = (esz / 100 * 12700 * k).toFixed(2) + "px"; pd.style.minHeight = (esz / 100 * 12700 * k * 1.2).toFixed(2) + "px"; if (!pd.childNodes.length) pd.appendChild(D.createTextNode("​")); }
      wrap.appendChild(pd);
    });
    box.appendChild(wrap); return wrap;
  }
  function geomCss(spPr, w, h) {
    var pg = spPr && kid(spPr, X.A, "prstGeom"), pr = pg ? pg.getAttribute("prst") : "rect", r = "";
    if (pr === "roundRect") { var gd = pg && all(pg, X.A, "gd")[0], adj = gd ? +(gd.getAttribute("fmla") || "val 16667").replace(/\D/g, "") : 16667; r = "border-radius:" + (Math.min(w, h) * adj / 1e5).toFixed(1) + "px;"; }
    else if (pr === "ellipse") r = "border-radius:50%;";
    return { prst: pr, css: r };
  }
  function drawEl(el, ctx, parent, off) {
    var tag = el.localName, k = ctx.k, th = ctx.th;
    if (tag === "grpSp") {
      var gx = all(el, X.A, "xfrm")[0], o = gx && kid(gx, X.A, "off"), e = gx && kid(gx, X.A, "ext"), co = gx && kid(gx, X.A, "chOff"), ce = gx && kid(gx, X.A, "chExt");
      var sx = e && ce && +ce.getAttribute("cx") ? +e.getAttribute("cx") / +ce.getAttribute("cx") : 1, sy = e && ce && +ce.getAttribute("cy") ? +e.getAttribute("cy") / +ce.getAttribute("cy") : 1;
      var no = { x: (o ? +o.getAttribute("x") : 0), y: (o ? +o.getAttribute("y") : 0), cx: co ? +co.getAttribute("x") : 0, cy: co ? +co.getAttribute("y") : 0, sx: sx, sy: sy, p: off };
      kids(el, X.P, null).forEach(function (c) { if (/^(sp|pic|grpSp|graphicFrame|cxnSp)$/.test(c.localName)) drawEl(c, ctx, parent, no); });
      return;
    }
    if (!/^(sp|pic|graphicFrame|cxnSp)$/.test(tag)) return;
    var nv = all(el, X.P, "nvPr")[0], ph = nv && kid(nv, X.P, "ph");
    if (ctx.layer !== "slide" && ph) return;   // 레이아웃 · 마스터의 개체 틀은 안 그림
    var xf = xfrmOf(tag === "graphicFrame" ? kid(el, X.P, "xfrm") ? el : el : el); if (!xf) return;
    if (tag === "graphicFrame") { var gxf = kid(el, X.P, "xfrm"); if (gxf) { var go = kid(gxf, X.A, "off"), ge = kid(gxf, X.A, "ext"); xf = { x: +go.getAttribute("x"), y: +go.getAttribute("y"), w: +ge.getAttribute("cx"), h: +ge.getAttribute("cy"), rot: 0 }; } }
    var fx = function (v, isX) { var o = off; while (o) { v = isX ? o.x + (v - o.cx) * o.sx : o.y + (v - o.cy) * o.sy; o = o.p; } return v; };
    var X0 = fx(xf.x, 1) * k, Y0 = fx(xf.y, 0) * k, W0 = xf.w * k * (off ? off.sx : 1), H0 = xf.h * k * (off ? off.sy : 1);
    var box = E("div", "el"); box.style.cssText = "position:absolute;left:" + X0.toFixed(2) + "px;top:" + Y0.toFixed(2) + "px;width:" + W0.toFixed(2) + "px;height:" + H0.toFixed(2) + "px;" + (xf.rot ? "transform:rotate(" + xf.rot + "deg);" : "");
    var spPr = kid(el, X.P, "spPr"), style = kid(el, X.P, "style");
    if (ctx.fill && ctx.fill.has(el)) box.classList.add("wfl");
    if (ctx.chg && ctx.chg.has(el)) box.classList.add("wchg");
    if (tag === "cxnSp" || (spPr && all(spPr, X.A, "prstGeom")[0] && all(spPr, X.A, "prstGeom")[0].getAttribute("prst") === "line")) {
      var ln = lineOf(spPr, style, th, k) || { c: "#000", w: 1, d: "" };
      var sv = '<svg width="' + Math.max(1, W0) + '" height="' + Math.max(1, H0) + '" style="position:absolute;left:0;top:0;overflow:visible"><line x1="' + (xf.fh ? W0 : 0) + '" y1="' + (xf.fv ? H0 : 0) + '" x2="' + (xf.fh ? 0 : W0) + '" y2="' + (xf.fv ? 0 : H0) + '" stroke="' + ln.c + '" stroke-width="' + ln.w + '"' + (ln.d && ln.d !== "solid" ? ' stroke-dasharray="' + (ln.w * 4) + ' ' + (ln.w * 3) + '"' : "") + "/></svg>";
      box.innerHTML = sv; parent.appendChild(box); return;
    }
    if (tag === "pic") {
      var bl = all(el, X.A, "blip")[0], rid = bl && (bl.getAttributeNS(X.R, "embed") || bl.getAttribute("r:embed")), rr = rid && ctx.rels[rid];
      if (rr && ctx.pk.media[rr.p]) { var im = E("img"); im.src = ctx.pk.media[rr.p]; im.alt = ""; im.style.cssText = "width:100%;height:100%;display:block;object-fit:fill"; box.appendChild(im); }
      parent.appendChild(box); return;
    }
    if (tag === "graphicFrame") {
      var tbl = all(el, X.A, "tbl")[0];
      if (tbl) { drawTable(tbl, ctx, box); parent.appendChild(box); return; }
      var ch = all(el, X.C, "chart")[0];
      if (ch) { var cr = ctx.rels[ch.getAttributeNS(X.R, "id") || ch.getAttribute("r:id")]; if (cr) { var cd = docOf(ctx.pk, cr.p); if (cd) drawChart(cd, ctx, box, W0, H0); } parent.appendChild(box); return; }
      parent.appendChild(box); return;
    }
    // 도형
    var g = geomCss(spPr, W0, H0), fl = fillOf(spPr, style, th), ln2 = lineOf(spPr, style, th, k);
    var sh = E("div"); sh.style.cssText = "position:absolute;inset:0;box-sizing:border-box;" + g.css + (fl ? "background:" + fl + ";" : "") + (ln2 ? "border:" + ln2.w.toFixed(2) + "px " + (ln2.d && ln2.d !== "solid" ? "dashed" : "solid") + " " + ln2.c + ";" : "");
    box.appendChild(sh);
    var tb = kid(el, X.P, "txBody");
    if (tb && textOf(tb).length + all(tb, X.A, "fld").length) {
      var fr = style && kid(style, X.A, "fontRef"), dcol = fr ? colorOf(fr, th) : null;
      var tw = textBox(tb, ctx, box, { col: dcol });
      var ed = ctx.edit && ctx.edit.get(el); if (ed) markEdit(tw, ed, ctx);
    }
    parent.appendChild(box);
  }
  function drawTable(tbl, ctx, box) {
    var k = ctx.k, th = ctx.th, grid = all(tbl, X.A, "gridCol").map(function (g) { return +g.getAttribute("w") * k; });
    var t = E("table", "ptb"); t.style.cssText = "border-collapse:collapse;table-layout:fixed;width:" + grid.reduce(function (a, b) { return a + b; }, 0).toFixed(2) + "px;position:absolute;left:0;top:0";
    var cg = E("colgroup"); grid.forEach(function (w) { var c = E("col"); c.style.width = w.toFixed(2) + "px"; cg.appendChild(c); }); t.appendChild(cg);
    kids(tbl, X.A, "tr").forEach(function (tr) {
      var r = E("tr"); r.style.height = (+tr.getAttribute("h") * k).toFixed(2) + "px";
      kids(tr, X.A, "tc").forEach(function (tc) {
        if (tc.getAttribute("hMerge") === "1" || tc.getAttribute("vMerge") === "1") return;
        var td = E("td"), pr = kid(tc, X.A, "tcPr");
        if (tc.getAttribute("gridSpan")) td.colSpan = +tc.getAttribute("gridSpan");
        if (tc.getAttribute("rowSpan")) td.rowSpan = +tc.getAttribute("rowSpan");
        var css = "position:relative;padding:0;vertical-align:" + ({ ctr: "middle", b: "bottom" }[pr && pr.getAttribute("anchor")] || "top") + ";";
        var bg = pr && kid(pr, X.A, "solidFill"); if (bg) css += "background:" + colorOf(bg, th) + ";";
        ["L", "R", "T", "B"].forEach(function (s) { var l = pr && kid(pr, X.A, "ln" + s); var side = { L: "left", R: "right", T: "top", B: "bottom" }[s]; if (l && !kid(l, X.A, "noFill")) { var c = colorOf(kid(l, X.A, "solidFill"), th) || "#000"; css += "border-" + side + ":" + Math.max(.5, +(l.getAttribute("w") || 12700) * k).toFixed(2) + "px solid " + c + ";"; } });
        td.style.cssText = css;
        var tb = kid(tc, X.A, "txBody"), inner = E("div"); inner.style.cssText = "position:relative;min-height:100%";
        var m = function (a, dv) { var v = pr && pr.getAttribute(a); return v != null ? +v : dv; };
        if (tb) {
          var holder = E("div"); holder.style.cssText = "position:relative;padding:" + (m("marT", 45720) * k).toFixed(2) + "px " + (m("marR", 91440) * k).toFixed(2) + "px " + (m("marB", 45720) * k).toFixed(2) + "px " + (m("marL", 91440) * k).toFixed(2) + "px";
          var tw = textBox(tb, ctx, holder, { l: 0, r: 0, t: 0, b: 0, sz: 1800 }); tw.style.position = "relative"; tw.style.inset = "auto"; tw.style.padding = "0";
          td.appendChild(holder);
          var ed = ctx.edit && ctx.edit.get(tc); if (ed) markEdit(tw, ed, ctx);
        }
        r.appendChild(td);
      });
      t.appendChild(r);
    });
    box.appendChild(t);
  }
  function numFmt(v, code) {
    if (v == null || v === "") return "";
    code = String(code || "General"); var parts = code.split(";"), c0 = parts[0];
    if (+v === 0 && parts.length > 2 && parts[2] === "") return "";
    var dec = (c0.match(/\.(0+)/) || ["", ""])[1].length;
    if (/%/.test(c0)) return (v * 100).toFixed(dec) + "%";
    if (/^General$/i.test(c0)) return String(Math.round(v * 100) / 100);
    return (+v).toFixed(dec);
  }
  function drawChart(doc, ctx, box, W, H) {
    var k = ctx.k, th = ctx.th, cs = doc.documentElement, pa = all(cs, X.C, "plotArea")[0]; if (!pa) return;
    var txPr = kid(all(cs, X.C, "chart")[0] && cs, X.C, "txPr"), dr0 = txPr && all(txPr, X.A, "defRPr")[0], baseSz = dr0 && dr0.getAttribute("sz") ? +dr0.getAttribute("sz") : 1000;
    var px = function (sz) { return sz / 100 * 12700 * k; };
    var fs = px(baseSz), ff = fontCss("", th);
    var axes = {}; all(pa, X.C, "valAx").concat(all(pa, X.C, "catAx")).forEach(function (a) { var id = kid(a, X.C, "axId").getAttribute("val"), sc = kid(a, X.C, "scaling"), mn = sc && kid(sc, X.C, "min"), mx = sc && kid(sc, X.C, "max"), dl = kid(a, X.C, "delete"), nf = kid(a, X.C, "numFmt"), cr = kid(a, X.C, "crosses"), ax = kid(a, X.C, "axPos"); var tp = all(a, X.A, "defRPr")[0]; axes[id] = { v: a.localName === "valAx", min: mn ? +mn.getAttribute("val") : null, max: mx ? +mx.getAttribute("val") : null, del: dl && dl.getAttribute("val") === "1", fmt: nf ? nf.getAttribute("formatCode") : "General", grid: !!kid(a, X.C, "majorGridlines"), cross: cr ? cr.getAttribute("val") : "", pos: ax ? ax.getAttribute("val") : "", sz: tp && tp.getAttribute("sz") ? +tp.getAttribute("sz") : baseSz, col: tp && colorOf(kid(tp, X.A, "solidFill"), th) }; });
    var groups = [];
    kids(pa, X.C, null).forEach(function (g) {
      if (!/^(barChart|lineChart)$/.test(g.localName)) return;
      var ids = kids(g, X.C, "axId").map(function (a) { return a.getAttribute("val"); }), va = ids.map(function (i) { return axes[i]; }).filter(function (a) { return a && a.v; })[0];
      var gap = kid(g, X.C, "gapWidth"), gdl = kid(g, X.C, "dLbls");
      var ss = kids(g, X.C, "ser").map(function (s) {
        var sp = kid(s, X.C, "spPr"), cat = kid(s, X.C, "cat"), val = kid(s, X.C, "val"), mk = kid(s, X.C, "marker"), dl = kid(s, X.C, "dLbls") || gdl;
        var cats = all(cat, X.C, "pt").map(function (p) { return { i: +p.getAttribute("idx"), v: textOf(p) || all(p, X.C, "v").map(function (v) { return v.textContent; }).join("") }; });
        var nc = val && all(val, X.C, "numCache")[0], fc = nc && kid(nc, X.C, "formatCode"), cnt = nc && kid(nc, X.C, "ptCount"), vals = [];
        var n = cnt ? +cnt.getAttribute("val") : cats.length; for (var i = 0; i < n; i++) vals.push(null);
        if (nc) all(nc, X.C, "pt").forEach(function (p) { vals[+p.getAttribute("idx")] = +all(p, X.C, "v")[0].textContent; });
        var ln = sp && kid(sp, X.A, "ln"), lc = ln && colorOf(kid(ln, X.A, "solidFill"), th), fc2 = sp && colorOf(kid(sp, X.A, "solidFill"), th);
        var dash = ln && kid(ln, X.A, "prstDash"), sym = mk && kid(mk, X.C, "symbol"), msz = mk && kid(mk, X.C, "size"), mpr = mk && kid(mk, X.C, "spPr");
        var show = dl && kid(dl, X.C, "showVal") && kid(dl, X.C, "showVal").getAttribute("val") === "1" && !(kid(dl, X.C, "delete") && kid(dl, X.C, "delete").getAttribute("val") === "1");
        var dlf = dl && kid(dl, X.C, "numFmt"), dtp = dl && all(dl, X.A, "defRPr")[0];
        return { name: seriesName(s) ? all(kid(s, X.C, "tx"), X.C, "v").map(function (v) { return v.textContent; }).join("") : "", cats: cats, vals: vals, fmt: dlf ? dlf.getAttribute("formatCode") : (fc ? fc.textContent : "General"), color: fc2 || lc || "#4472C4", lcol: lc || fc2 || "#4472C4", lw: ln && ln.getAttribute("w") ? +ln.getAttribute("w") * k : 2.25 * 12700 * k, dash: dash ? dash.getAttribute("val") : "", sym: sym ? sym.getAttribute("val") : "none", msz: msz ? +msz.getAttribute("val") : 5, mcol: mpr ? colorOf(kid(mpr, X.A, "solidFill"), th) : null, show: !!show, dsz: dtp && dtp.getAttribute("sz") ? +dtp.getAttribute("sz") : baseSz, dcol: dtp && colorOf(kid(dtp, X.A, "solidFill"), th), dbold: dtp && dtp.getAttribute("b") === "1", order: kid(s, X.C, "order") ? +kid(s, X.C, "order").getAttribute("val") : 0 };
      }).sort(function (a, b) { return a.order - b.order; });
      var grp = kid(g, X.C, "grouping"); groups.push({ type: g.localName, ax: va, gap: gap ? +gap.getAttribute("val") : 150, ser: ss, stack: !!grp && /stacked/i.test(grp.getAttribute("val") || "") });
    });
    if (!groups.length) return;
    var cats = []; groups.forEach(function (g) { g.ser.forEach(function (s) { s.cats.forEach(function (c) { cats[c.i] = c.v; }); }); });
    var nC = cats.length || 1;
    // 제목 · 범례
    var tt = kid(kid(cs, X.C, "chart"), X.C, "title"), atd = kid(kid(cs, X.C, "chart"), X.C, "autoTitleDeleted"), title = tt && !(atd && atd.getAttribute("val") === "1" && !textOf(tt)) ? textOf(tt) : "";
    var tsz = tt && all(tt, X.A, "defRPr")[0] && all(tt, X.A, "defRPr")[0].getAttribute("sz") ? +all(tt, X.A, "defRPr")[0].getAttribute("sz") : 1200;
    var trp = tt && all(tt, X.A, "rPr")[0]; if (trp && trp.getAttribute("sz")) tsz = +trp.getAttribute("sz");
    var lg = kid(kid(cs, X.C, "chart"), X.C, "legend"), lpos = lg ? (kid(lg, X.C, "legendPos") ? kid(lg, X.C, "legendPos").getAttribute("val") : "r") : "";
    var lgp = lg && all(lg, X.A, "defRPr")[0], lsz = lgp && lgp.getAttribute("sz") ? +lgp.getAttribute("sz") : baseSz;
    var all2 = []; groups.forEach(function (g) { g.ser.forEach(function (s) { all2.push({ s: s, t: g.type }); }); });
    var top = 6, bot = 4, sv = [];
    if (title) { sv.push('<text x="' + W / 2 + '" y="' + (top + px(tsz)) + '" text-anchor="middle" font-size="' + px(tsz) + '" font-weight="700" fill="#222">' + esc(title) + '</text>'); top += px(tsz) * 1.5; }
    // 범례 줄 배치 (위 · 아래)
    var lf = px(lsz), lrows = [], cur = [], cw0 = 0, maxW = W - 20;
    all2.forEach(function (it) { var w = 26 + it.s.name.length * lf * 0.95 + 14; if (cw0 + w > maxW && cur.length) { lrows.push(cur); cur = []; cw0 = 0; } cur.push({ it: it, w: w }); cw0 += w; });
    if (cur.length) lrows.push(cur);
    var drawLegend = function (y0) { lrows.forEach(function (row, ri) { var tw = row.reduce(function (a, b) { return a + b.w; }, 0), x = (W - tw) / 2, y = y0 + ri * lf * 1.6; row.forEach(function (c) { var s = c.it.s; if (c.it.t === "barChart") sv.push('<rect x="' + x + '" y="' + (y - lf * .45) + '" width="20" height="' + (lf * .7) + '" fill="' + s.color + '"/>'); else { sv.push('<line x1="' + x + '" x2="' + (x + 20) + '" y1="' + y + '" y2="' + y + '" stroke="' + s.lcol + '" stroke-width="' + Math.max(1, s.lw) + '"' + (s.dash && s.dash !== "solid" ? ' stroke-dasharray="4 3"' : "") + '/>'); if (s.sym !== "none") sv.push('<circle cx="' + (x + 10) + '" cy="' + y + '" r="' + Math.max(1.5, s.msz * .45 * k * 12700 / 12700 * (BASEW / 960)) + '" fill="' + (s.mcol || s.lcol) + '"/>'); } sv.push('<text x="' + (x + 24) + '" y="' + (y + lf * .35) + '" font-size="' + lf + '" fill="#555">' + esc(s.name) + '</text>'); x += c.w; }); }); };
    var lh = lrows.length * lf * 1.6;
    if (lpos === "t") { drawLegend(top + lf * .5); top += lh + 4; } else if (lpos === "b") { bot += lh + 4; }
    // 축 범위
    function rng(ax, gs) {
      var mx = -Infinity, mn = 0; gs.forEach(function (g) { var sum = []; g.ser.forEach(function (s) { s.vals.forEach(function (v, i) { if (v != null) { if (g.stack) { sum[i] = (sum[i] || 0) + v; v = sum[i]; } mx = Math.max(mx, v); mn = Math.min(mn, v); } }); }); });
      if (!isFinite(mx)) mx = 1;
      var lo = ax && ax.min != null ? ax.min : mn, hi = ax && ax.max != null ? ax.max : null;
      if (hi == null) { var span = (mx - lo) || 1, raw = span / 5, p10 = Math.pow(10, Math.floor(Math.log10(raw))), st = [1, 2, 2.5, 5, 10].map(function (m) { return m * p10; }).filter(function (s) { return s >= raw; })[0] || p10 * 10; hi = lo + Math.ceil((mx - lo) / st + (mx === Math.ceil(mx / st) * st ? 1 : 0)) * st; if (hi <= lo) hi = lo + st; return { lo: lo, hi: hi, st: st }; }
      var sp2 = hi - lo, r2 = sp2 / 5, q10 = Math.pow(10, Math.floor(Math.log10(r2))), st2 = [1, 2, 2.5, 5, 10].map(function (m) { return m * q10; }).filter(function (s) { return s >= r2; })[0] || q10 * 10;
      return { lo: lo, hi: hi, st: st2 };
    }
    var prim = groups.filter(function (g) { return !g.ax || g.ax.cross !== "max"; }), secd = groups.filter(function (g) { return g.ax && g.ax.cross === "max"; });
    var R1 = rng(prim[0] && prim[0].ax, prim.length ? prim : groups), R2 = secd.length ? rng(secd[0].ax, secd) : null;
    var a1 = prim[0] && prim[0].ax, a2 = secd[0] && secd[0].ax, afs = px(a1 ? a1.sz : baseSz);
    var lw1 = a1 && a1.del ? 4 : Math.max(String(numFmt(R1.hi, a1 && a1.fmt)).length, 2) * afs * .62 + 8, lw2 = R2 && !(a2 && a2.del) ? Math.max(String(numFmt(R2.hi, a2.fmt)).length, 2) * px(a2.sz) * .62 + 10 : 6;
    var catAx = all(pa, X.C, "catAx")[0], cdel = catAx && kid(catAx, X.C, "delete") && kid(catAx, X.C, "delete").getAttribute("val") === "1", ctp = catAx && all(catAx, X.A, "defRPr")[0], cfs = px(ctp && ctp.getAttribute("sz") ? +ctp.getAttribute("sz") : baseSz);
    bot += cdel ? 4 : cfs * 1.8;
    var L = lw1, Rr = W - lw2, T = top + 6, B = H - bot, cw = (Rr - L) / nC;
    var y1 = function (v) { return B - (B - T) * (v - R1.lo) / (R1.hi - R1.lo); }, y2 = function (v) { return R2 ? B - (B - T) * (v - R2.lo) / (R2.hi - R2.lo) : y1(v); };
    for (var v = R1.lo; v <= R1.hi + 1e-9; v += R1.st) { if (a1 && a1.grid) sv.push('<line x1="' + L + '" x2="' + Rr + '" y1="' + y1(v) + '" y2="' + y1(v) + '" stroke="#E5E7EB" stroke-width="' + Math.max(.5, 9525 * k) + '"/>'); if (!(a1 && a1.del)) sv.push('<text x="' + (L - 4) + '" y="' + (y1(v) + afs * .35) + '" font-size="' + afs + '" text-anchor="end" fill="' + (a1 && a1.col || "#595959") + '">' + esc(numFmt(v, a1 && a1.fmt)) + '</text>'); }
    if (R2 && !(a2 && a2.del)) for (var v2 = R2.lo; v2 <= R2.hi + 1e-9; v2 += R2.st) sv.push('<text x="' + (Rr + 4) + '" y="' + (y2(v2) + px(a2.sz) * .35) + '" font-size="' + px(a2.sz) + '" fill="' + (a2.col || "#595959") + '">' + esc(numFmt(v2, a2.fmt)) + '</text>');
    sv.push('<line x1="' + L + '" x2="' + Rr + '" y1="' + B + '" y2="' + B + '" stroke="#BFBFBF" stroke-width="' + Math.max(.5, 9525 * k) + '"/>');
    if (!cdel) cats.forEach(function (c, i) { sv.push('<text x="' + (L + cw * (i + .5)) + '" y="' + (B + cfs * 1.3) + '" font-size="' + cfs + '" text-anchor="middle" fill="' + (ctp && colorOf(kid(ctp, X.A, "solidFill"), th) || "#595959") + '">' + esc(c) + '</text>'); });
    var labels = [];
    groups.forEach(function (g) {
      var yy = g.ax && g.ax.cross === "max" ? y2 : y1;
      if (g.type === "barChart") {
        var n = g.ser.length || 1, gw = cw / (1 + g.gap / 100), bw = gw / n;
        if (g.stack) {   // 원본 PPT가 쌓은 막대면 그대로 쌓아서 그림
          var base = []; g.ser.forEach(function (s) { s.vals.forEach(function (v, i) { if (v == null) return; var b0 = base[i] || 0, x = L + cw * i + (cw - gw) / 2, ya = yy(b0), yb = yy(b0 + v); sv.push('<rect x="' + x.toFixed(2) + '" y="' + Math.min(ya, yb).toFixed(2) + '" width="' + gw.toFixed(2) + '" height="' + Math.abs(ya - yb).toFixed(2) + '" fill="' + s.color + '"/>'); if (s.show) labels.push([x + gw / 2, (ya + yb) / 2 + px(s.dsz) * .35, numFmt(v, s.fmt), s]); base[i] = b0 + v; }); });
          return;
        }
        g.ser.forEach(function (s, si) { s.vals.forEach(function (v, i) { if (v == null) return; var x = L + cw * i + (cw - gw) / 2 + bw * si, y0 = yy(Math.max(0, R1.lo)), y = yy(v); sv.push('<rect x="' + x.toFixed(2) + '" y="' + Math.min(y, y0).toFixed(2) + '" width="' + bw.toFixed(2) + '" height="' + Math.abs(y0 - y).toFixed(2) + '" fill="' + s.color + '"/>'); if (s.show) labels.push([x + bw / 2, y - px(s.dsz) * .4, numFmt(v, s.fmt), s]); }); });
      } else {
        g.ser.forEach(function (s) {
          var pts = []; s.vals.forEach(function (v, i) { if (v != null) pts.push([L + cw * (i + .5), yy(v), v]); });
          if (pts.length > 1) sv.push('<polyline points="' + pts.map(function (p) { return p[0].toFixed(2) + "," + p[1].toFixed(2); }).join(" ") + '" fill="none" stroke="' + s.lcol + '" stroke-width="' + Math.max(1, s.lw).toFixed(2) + '"' + (s.dash && s.dash !== "solid" ? ' stroke-dasharray="' + (s.lw * 3) + ' ' + (s.lw * 2) + '"' : "") + '/>');
          pts.forEach(function (p) { if (s.sym !== "none") sv.push('<circle cx="' + p[0] + '" cy="' + p[1] + '" r="' + Math.max(1.5, s.msz * 12700 * k * .5).toFixed(2) + '" fill="' + (s.mcol || s.lcol) + '"/>'); if (s.show) labels.push([p[0], p[1] - px(s.dsz) * .7, numFmt(p[2], s.fmt), s]); });
        });
      }
    });
    labels.forEach(function (l) { if (l[2] === "") return; sv.push('<text x="' + l[0].toFixed(2) + '" y="' + l[1].toFixed(2) + '" font-size="' + px(l[3].dsz) + '" text-anchor="middle" font-weight="' + (l[3].dbold ? 700 : 400) + '" fill="' + (l[3].dcol || "#222") + '">' + esc(l[2]) + '</text>'); });
    if (lpos === "b") drawLegend(H - lh + lf * .4);
    box.innerHTML += '<svg width="' + W + '" height="' + H + '" style="position:absolute;left:0;top:0;font-family:' + esc(ff) + '">' + sv.join("") + "</svg>";
  }
  function markEdit(tw, ed, ctx) { tw.setAttribute("contenteditable", "true"); tw.setAttribute("spellcheck", "false"); tw.classList.add("wed"); tw.dataset.ed = JSON.stringify(ed); tw.setAttribute("role", "textbox"); tw.setAttribute("aria-label", ed.j ? "동탄 종합판단 · 개선방향" : "동탄 리스크 " + (ed.r + 1) + "번 " + { g: "구분", a: "대상 장비 / 현황", c: "원인", s: "대책" }[ed.f]); }
  function drawSlide(pk, p, no, opt) {
    var doc = docOf(pk, p), rels = relOf(pk, p), lay = null; Object.keys(rels).forEach(function (k) { if (/slideLayout$/.test(rels[k].type)) lay = rels[k].p; });
    var th = themeOf(pk, lay || ""), k = BASEW / pk.W;
    var root = E("div", "psl"); root.style.cssText = "position:relative;overflow:hidden;width:" + BASEW + "px;height:" + (pk.H * k).toFixed(2) + "px;background:#fff";
    var bgOf = function (d) { var bg = d && all(d, X.P, "bg")[0]; if (!bg) return null; var bp = kid(bg, X.P, "bgPr"); if (bp) return colorOf(kid(bp, X.A, "solidFill"), th); var br = kid(bg, X.P, "bgRef"); return br ? colorOf(br, th) : null; };
    var bgc = bgOf(doc) || bgOf(lay && docOf(pk, lay)) || bgOf(th.master && docOf(pk, th.master)); if (bgc) root.style.background = bgc;
    var layers = [];
    if (th.master) layers.push([th.master, "master"]);
    if (lay) layers.push([lay, "layout"]);
    layers.push([p, "slide"]);
    var lDoc = lay && docOf(pk, lay), showM = !(lDoc && lDoc.documentElement.getAttribute("showMasterSp") === "0") && !(doc.documentElement.getAttribute("showMasterSp") === "0");
    layers.forEach(function (L) {
      if (L[1] === "master" && !showM) return;
      var d = docOf(pk, L[0]), tree = d && all(d, X.P, "spTree")[0]; if (!tree) return;
      var ctx = { pk: pk, k: k, th: th, rels: relOf(pk, L[0]), layer: L[1], no: no, fill: L[1] === "slide" ? opt.fill : null, chg: L[1] === "slide" ? opt.chg : null, edit: L[1] === "slide" && opt.editable ? opt.edit : null };
      kids(tree, X.P, null).forEach(function (c) { try { drawEl(c, ctx, root, null); } catch (e) { console.error(e); } });
    });
    return root;
  }

  /* ───────── 4) 이 PC에 불러온 파일 기억 (IndexedDB) ───────── */
  function idb() { return new Promise(function (res, rej) { try { var r = indexedDB.open("wrPpt", 1); r.onupgradeneeded = function () { r.result.createObjectStore("f"); }; r.onsuccess = function () { res(r.result); }; r.onerror = function () { rej(r.error); }; } catch (e) { rej(e); } }); }
  function fileGet() { return idb().then(function (db) { return new Promise(function (res) { var t = db.transaction("f", "readonly").objectStore("f").get("last"); t.onsuccess = function () { res(t.result || null); }; t.onerror = function () { res(null); }; }); }).catch(function () { return null; }); }
  function filePut(v) { return idb().then(function (db) { return new Promise(function (res) { var t = db.transaction("f", "readwrite"); t.objectStore("f").put(v, "last"); t.oncomplete = function () { res(true); }; t.onerror = function () { res(false); }; }); }).catch(function () { return false; }); }
  function fileDel() { return idb().then(function (db) { return new Promise(function (res) { var t = db.transaction("f", "readwrite"); t.objectStore("f").delete("last"); t.oncomplete = function () { res(true); }; t.onerror = function () { res(false); }; }); }).catch(function () { return false; }); }

  /* ───────── 5) 화면 ───────── */
  var S = { d: null, err: "", busy: false, src: null, pk: null, res: null, cur: 0, M: null, mark: false };
  function open(H) {   // H: pcx.js에서 넘겨주는 것 (rail · pcSync)
    var old = D.getElementById("pcotm"); if (old) old.parentNode.removeChild(old);
    var ov = E("div", "wrp wpp"); ov.id = "pcotm"; var bx = E("div", "fm"); bx.setAttribute("role", "dialog"); bx.setAttribute("aria-label", "에이전트 주간 업무 보고"); ov.appendChild(bx);
    // 위: 제목 · 파일 · 단추 (PowerPoint 리본 느낌)
    var hd = E("div", "wph"), ht = E("div", "wpt"); ht.appendChild(E("span", "cap", "에이전트 · 주간 업무 보고")); var fnm = E("b", "fn", "제조본부 주간 보고"); ht.appendChild(fnm); var fsub = E("span", "fs", ""); ht.appendChild(fsub); hd.appendChild(ht);
    var bts = E("div", "wpb");
    var bD = E("button", "pb bd", "보고 기준일"); bD.type = "button"; bts.appendChild(bD);
    var bR = E("button", "pb", "새로 받기"), bS = E("button", "pb pr", "PPT 내려받기"), bX = E("button", "pb", "닫기");
    var bE = E("button", "pb pr", "엑셀로 받기"); bE.style.display = "none";
    [bR, bS, bE, bX].forEach(function (b) { b.type = "button"; bts.appendChild(b); });
    // 📊 2026-12-23 탭: KPI관리 보고서(그대로) · 자체 집계(Backlog로 직접 계산 · wrown.js)
    var tabs = E("div", "wtab"); tabs.setAttribute("role", "tablist"); tabs.setAttribute("aria-label", "보고 종류");
    var tK = E("button", "on", "KPI관리 보고서"), tO = E("button", null, "자체 집계"), tT = E("button", null, "집계 상세"); [tK, tO, tT].forEach(function (b) { b.type = "button"; b.setAttribute("role", "tab"); tabs.appendChild(b); });
    hd.appendChild(tabs); hd.appendChild(bts); bx.appendChild(hd);
    // 가운데: 슬라이드 목록 | 슬라이드 | 작성 도우미
    var bnr = E("div", "wbn"); bnr.setAttribute("role", "status"); bx.appendChild(bnr);
    var main = E("div", "wpm"), thumbs = E("nav", "wth"), stage = E("div", "wst"), side = E("aside", "wsd");
    thumbs.setAttribute("aria-label", "슬라이드 목록"); main.appendChild(thumbs); main.appendChild(stage); main.appendChild(side); bx.appendChild(main);
    var own = E("div", "wown"); own.style.display = "none"; bx.appendChild(own);
    var foot = E("div", "wpf"), fl = E("span", "l", ""), fr = E("span", "r", ""); foot.appendChild(fl); foot.appendChild(fr); bx.appendChild(foot);
    D.body.appendChild(ov); requestAnimationFrame(function () { ov.classList.add("on"); });
    try { var nv = q('.nv[data-k="wr"]', H.rail); qa(".nv", H.rail).forEach(function (b) { b.classList.toggle("on", b === nv); }); } catch (e) {}
    function status(t, bad, o) { if (MODE === "kpi" ? o : MODE === "tbl" ? !o : (!o && !(S.d && S.d.own))) return; fl.textContent = t; fl.className = "l" + (bad ? " bad" : ""); }   // 탭마다 그 탭 상태 글만 (다른 탭 일이 덮어쓰지 않게)
    var wT = null;
    function waitOn() { var t0 = Date.now(); stage.innerHTML = '<div class="wld"><i></i><span>제조1팀 KPI관리에서 최신 숫자를 받는 중입니다</span><em>0초</em></div>'; clearInterval(wT); wT = setInterval(function () { var e = q(".wld em", stage); if (!e) { clearInterval(wT); return; } e.textContent = Math.floor((Date.now() - t0) / 1000) + "초"; }, 500); }
    // 슬라이드 맞춤 크기
    function fit() { var sl = q(".wsw", stage); if (!sl || !S.pk) return; var r = stage.getBoundingClientRect(), k = Math.min((r.width - 48) / BASEW, (r.height - 40) / (BASEW * S.pk.H / S.pk.W)); sl.style.transform = "scale(" + k + ")"; sl.parentNode.style.width = (BASEW * k) + "px"; sl.parentNode.style.height = (BASEW * S.pk.H / S.pk.W * k) + "px"; }
    var ro = window.ResizeObserver ? new ResizeObserver(fit) : null; if (ro) ro.observe(stage); else window.addEventListener("resize", fit);
    function drawAll(keepScroll) {
      if (!S.pk) return;
      var pk = S.pk, res = S.res;
      thumbs.innerHTML = "";
      pk.slides.forEach(function (p, i) {
        var b = E("button", "tb" + (i === S.cur ? " on" : "")); b.type = "button"; b.setAttribute("aria-label", slideNo(p) + "번 슬라이드");
        b.appendChild(E("span", "n", String(slideNo(p))));
        var fr2 = E("div", "tf"), inner = drawSlide(pk, p, slideNo(p), { fill: null }); inner.style.transform = "scale(" + (170 / BASEW) + ")"; inner.style.transformOrigin = "0 0"; fr2.appendChild(inner); b.appendChild(fr2);
        if (p === res.s2 || p === res.s3) b.appendChild(E("em", null, "동탄"));
        b.onclick = function () { S.cur = i; drawAll(); };
        thumbs.appendChild(b);
      });
      var p0 = pk.slides[S.cur] || pk.slides[0];
      stage.innerHTML = ""; var holder = E("div", "wsh"), wsw = E("div", "wsw" + (S.mark ? " mk" : "")); wsw.style.transformOrigin = "0 0";
      wsw.appendChild(drawSlide(pk, p0, slideNo(p0), { fill: res.fill, edit: res.edit, editable: true, chg: S.chg })); holder.appendChild(wsw); stage.appendChild(holder); fit();
      // 고칠 수 있는 칸: 눌러서 바로 고침 → 다 쓰고 나가면 다시 채움
      qa(".wed", wsw).forEach(function (el) {
        el.onfocus = function () { el.classList.add("on"); };
        el.onkeydown = function (e) { if (e.key === "Escape") { e.stopPropagation(); el.blur(); } };
        el.onblur = function () {
          el.classList.remove("on");
          var ed = JSON.parse(el.dataset.ed), lines = qa(":scope > div", el).map(function (d) { return d.textContent.replace(/​/g, ""); });
          if (!lines.length) lines = [el.textContent];
          if (ed.j) { S.M.j = lines[0] || "[종합판단] "; S.M.g = lines.slice(1).join(" ").trim() || "[개선방향] "; }
          else { S.M.r[ed.r][ed.f] = lines.join("\n").replace(/\n+$/, ""); if (ed.f === "a" || ed.f === "g") delete S.M.r[ed.r].auto; }   // 직접 고친 줄은 자동으로 다시 바꾸지 않음
          dSave(S.d, S.M); refill(true);
        };
      });
      fr.textContent = slideNo(p0) + "번 슬라이드 (" + (S.cur + 1) + " / " + pk.slides.length + ")";
      if (opt2.sel) { var t3 = pk.slides.indexOf(res.s3); }
    }
    var opt2 = {};
    function slideNo(p) { return S.pk.slides.indexOf(p) + 2; }   // 틀 = 주간 보고의 2 · 3번 슬라이드
    function drawSide() {
      side.innerHTML = "";
      var d = S.d, res = S.res;
      var h = E("h4", null, "동탄 작성 도우미"); side.appendChild(h);
      if (!d) { side.appendChild(E("p", "sm", S.err || "보고 숫자를 받는 중입니다.")); return; }
      var c = cardOf(d), t = todayY(), mon = wrMon(t), pl = planOf(d), ov2 = overOf(d);
      var box1 = E("div", "sb"); box1.appendChild(E("b", null, c.m + "월 " + (d.wk || "") + "주차 · " + (d.wkRange || "")));
      if (d.own) box1.appendChild(E("p", null, "Backlog를 " + (d.at || "") + "에 직접 집계한 숫자입니다. 실적은 " + md(d.base) + "(" + dw(d.base) + ")까지 집계합니다." + (d.pre ? " 오늘 이후 " + md(d.base) + "까지 출하 예정인 동탄 " + d.pre + "대를 실적에 미리 포함합니다." : "") + " 주차 목표는 KPI관리 주차 목표(없으면 주 시작 출하 계획)를 씁니다. 목표 · 제조 외 일수는 집계 상세 탭에서 바꿉니다."));
      else box1.appendChild(E("p", null, (d.src === "orig" ? "KPI관리 원본" : "KPI관리 (주보용)") + " 숫자를 " + (d.at || "") + "에 받았습니다." + (d.mode === "rep" && d.rep ? " 보고일은 " + md(d.rep) + "(" + dw(d.rep) + ")이고 실적 기준일은 " + md(d.base) + "(" + dw(d.base) + ")입니다." : d.base ? " 보고 기준일은 " + md(d.base) + "(" + dw(d.base) + ")입니다." : "")));
      if (res) box1.appendChild(E("p", null, "2번 슬라이드 전체와 3번 슬라이드 동탄 칸 " + res.n + "곳을 이 숫자로 자동으로 채웠습니다. 3번 슬라이드 성남 리스크는 성남 담당이 작성합니다."));
      if (res && res.miss.length) box1.appendChild(E("p", "bad", "찾지 못한 칸: " + res.miss.join(", ")));
      side.appendChild(box1);
      if (d.mode === "rep") { if (d.rep && d.rep !== addY(mon, 7)) side.appendChild(E("div", "wn", "KPI관리의 보고일이 " + md(d.rep) + "(" + dw(d.rep) + ")입니다. 다음 주 월요일 " + md(addY(mon, 7)) + "로 바꾸면 이번 주(" + md(mon) + "~" + md(addY(mon, 4)) + ") 실적이 들어갑니다.")); }
      else if (d.base && wrMon(d.base) !== mon) side.appendChild(E("div", "wn", "KPI관리의 보고 기준일이 " + md(d.base) + "(" + dw(d.base) + ")입니다. 이번 주 금요일 " + md(addY(mon, 4)) + "로 바꾸면 주차 숫자가 맞습니다."));
      if (!d.own && (!window.SR || !SR.idx)) side.appendChild(E("div", "wn", "장비 목록을 아직 받지 못해 금주 출하 예정과 납기 지연 예상이 비어 있을 수 있습니다."));
      // 표시 켜기
      var mk = E("label", "tg"), ck = E("input"); ck.type = "checkbox"; ck.checked = S.mark; ck.onchange = function () { S.mark = ck.checked; var w = q(".wsw", stage); if (w) w.classList.toggle("mk", S.mark); }; mk.appendChild(ck); mk.appendChild(E("span", null, "자동으로 채운 칸 표시")); side.appendChild(mk);
      side.appendChild(E("p", "sm", "3번 슬라이드의 동탄 리스크 표와 종합판단은 슬라이드에서 바로 눌러 고칩니다. 고친 문안은 이 PC에 이번 주 보고로 기억합니다."));
      var go3 = E("button", "sbt", "3번 슬라이드 동탄 칸으로"); go3.type = "button"; go3.onclick = function () { var i = S.pk ? S.pk.slides.indexOf(S.res.s3) : -1; if (i >= 0) { S.cur = i; drawAll(); setTimeout(function () { var e = q(".wsw .wed", stage); if (e) e.focus(); }, 60); } }; side.appendChild(go3);
      var rs = E("button", "sbt", "초안 다시 채우기"); rs.type = "button"; rs.onclick = function () { try { localStorage.removeItem(dKey(S.d)); } catch (e) {} S.M = draftOf(S.d); refill(true); }; side.appendChild(rs);
      // 납기 지연 예상 (3번 슬라이드에 자동으로 들어감 · 설명)
      if (ov2.length) {
        var cb = E("div", "sc"); cb.appendChild(E("h5", null, "납기 지연 예상 " + ov2.length + "대 · 3번 슬라이드에 넣었습니다"));
        cb.appendChild(E("p", "sm", "출하 예정일대로 가면 작업 기간(프레임 입고부터 출하까지, 주말 · 휴일 · 제조 외 사유 제외)이 표준 기간보다 길어지는 동탄 장비입니다. 출하 전에 미리 알리는 항목입니다."));
        var ul0 = E("ul", "eq"); ov2.forEach(function (x) { var li = E("li", "ng"); li.appendChild(E("b", null, nm(x.n))); li.appendChild(E("span", null, md(x.d) + " " + dw(x.d) + " 출하 예정 · 작업 " + (x.wd - (x.rk || 0)) + "일 / 표준 " + x.std + "일")); ul0.appendChild(li); }); cb.appendChild(ul0);
        side.appendChild(cb);
      }
      // 이번 달 출하 · 금주 예정 (확인용)
      var shipDt = (d.ship || []).filter(function (x) { return (x.site || siteOf(x.n)) === "동탄"; });
      var lb = E("div", "sc"); lb.appendChild(E("h5", null, c.m + "월 동탄 출하 " + shipDt.length + "대 · 금주 예정 " + pl.length + "대"));
      var ul = E("ul", "eq");
      shipDt.forEach(function (s) { var li = E("li"); li.appendChild(E("b", null, nm(s.n))); li.appendChild(E("span", null, md(s.d) + " " + dw(s.d) + " · " + (s.ok === "준수" ? "준수" : s.ok === "지연" ? "미준수 " + (s.gap || "") : "출하"))); if (s.ok === "지연") li.className = "ng"; ul.appendChild(li); });
      pl.forEach(function (s) { var li = E("li", "pl"); li.appendChild(E("b", null, nm(s.n))); li.appendChild(E("span", null, md(s.d) + " " + dw(s.d) + " · 예정" + (s.wd != null ? " · 작업 " + (s.wd - (s.rk || 0)) + "일 / 표준 " + s.std + "일" : ""))); ul.appendChild(li); });
      if (!ul.childNodes.length) ul.appendChild(E("li", "z", "이번 달 동탄 출하 장비가 아직 없습니다."));
      lb.appendChild(ul); lb.appendChild(E("p", "sm", "확인용 목록이며 PPT에는 들어가지 않습니다.")); side.appendChild(lb);
    }
    function header() {
      if (!S.src || MODE === "tbl") return;
      var c0 = S.d ? cardOf(S.d) : null;
      fnm.textContent = "제조본부 주간 보고" + (S.d && S.d.own ? " · 자체 집계" : "") + (c0 ? " · " + c0.m + "월 " + (S.d.wk || "") + "주차" : "");
      bD.textContent = S.d && S.d.mode === "rep" && S.d.rep ? "보고일 " + md(S.d.rep) + "(" + dw(S.d.rep) + ")" : S.d && S.d.base ? "보고 기준일 " + md(S.d.base) + "(" + dw(S.d.base) + ")" : "보고 기준일";
      fsub.textContent = !S.d ? "" : S.d.own ? "Backlog를 " + (S.d.at || "") + "에 직접 집계한 숫자로 채웠습니다 · 실적은 " + md(S.d.base) + "(" + dw(S.d.base) + ")까지" : S.chk ? SRCN() + " " + (S.d.at || "") + " 기준 숫자입니다 · 최신 숫자를 확인하고 있습니다" : "제조1팀 " + SRCN() + "에서 " + (S.d.at || "") + "에 받은 최신 숫자로 채웠습니다";
    }
    // 채운 칸의 지금 글자 · 차트 숫자 (새로 받기 · 기준일 바꾼 뒤 무엇이 바뀌었는지 비교)
    function snapOf(res) { var o = {}; if (!res) return o; res.fill.forEach(function (el) { var nmE = all(el, X.P, "cNvPr")[0], key = (nmE ? nmE.getAttribute("name") : "") + "|" + yOf(el); o[key] = res.ctext.get(el) || textOf(el); }); return o; }
    function refill(keep, diff) {   // 틀을 다시 열어 채움 (고칠 때마다 · 새로 받을 때)
      if (!S.src || !S.d) { drawSide(); return Promise.resolve(); }
      var t0 = Date.now(), before = diff ? snapOf(S.res) : null; bS.disabled = true;
      return openPack(S.src.buf).then(function (pk) {
        closePack(S.pk); S.pk = pk;
        if (!S.M) { var dr = dLoad(S.d); S.M = dr && dr.r ? dr : draftOf(S.d); while (S.M.r.length < 3) S.M.r.push({ g: "", a: "", c: "", s: "" }); ovSync(); }
        S.res = fillPack(pk, S.d, S.M);
        S.chg = null; var nChg = 0, chgSlides = {};
        if (before) {
          var now = snapOf(S.res); S.chg = new Set();
          S.res.fill.forEach(function (el) { var nmE = all(el, X.P, "cNvPr")[0], key = (nmE ? nmE.getAttribute("name") : "") + "|" + yOf(el); if (before[key] !== now[key]) { S.chg.add(el); nChg++; pk.slides.forEach(function (sp, si) { if (el.ownerDocument === pk.docs[sp]) chgSlides[si] = 1; }); } });
          S.nChg = nChg; S.chgSlides = chgSlides;
        }
        if (!keep) { var i2 = pk.slides.indexOf(S.res.s2); S.cur = i2 >= 0 ? i2 : 0; }
        if (S.cur >= pk.slides.length) S.cur = 0;
        clearInterval(wT); header(); drawAll(); drawSide();
        bS.disabled = !!S.chk; bS.textContent = S.chk ? "최신 확인 중" : "PPT 내려받기";
        if (S.d && S.d.loading) notice(SRCN() + "가 생산관리 자료를 아직 불러오는 중이라 숫자가 0으로 보일 수 있습니다. 잠시 뒤 새로 받기를 누릅니다.", true);
        status(S.res.s2 || S.res.s3 ? SRCN() + " 숫자로 " + S.res.n + "곳을 채웠습니다 · " + (Date.now() - t0) + "ms" : "틀에서 채울 칸을 찾지 못했습니다.", !(S.res.s2 || S.res.s3));
        return nChg;
      }, function (e) { bS.disabled = false; status((e && e.message) || "PPT를 열지 못했습니다.", true); console.error(e); });
    }
    function notice(t, warn) {   // 슬라이드 위 알림 띠 (몇 초 뒤 사라짐)
      bnr.textContent = t; bnr.className = "wbn on" + (warn ? " wr" : ""); clearTimeout(bnr._t); bnr._t = setTimeout(function () { bnr.className = "wbn"; }, 7000);
    }
    function loadData(force) {
      S.busy = true; bR.disabled = true; bR.textContent = "받는 중";
      var idxP = window.SR && SR.idx ? Promise.resolve() : (function () { try { return loadEquipIndex(false); } catch (e) { return Promise.resolve(); } })();
      return Promise.all([call("getWeeklyReport", [!!force]), idxP]).then(function (r) {
        S.busy = false; bR.disabled = false; bR.textContent = "새로 받기";
        var d = r[0];
        if (MODE !== "kpi") { var K = SL.kpi || (SL.kpi = {}); if (!d || d.error) K.err = (d && d.error) || "자료를 받지 못했습니다."; else { if (!K.d || dKey(K.d) !== dKey(d)) K.M = null; K.d = d; K.err = ""; K.pk = null; K.res = null; } return; }   // 다른 탭을 보는 중이면 보관만
        if (!d || d.error) { S.err = (d && d.error) || "자료를 받지 못했습니다."; status(S.err, true); drawSide(); return; }
        var wkChanged = !S.d || dKey(S.d) !== dKey(d); S.d = d; S.err = ""; if (wkChanged) S.M = null;
      }, function (e) { S.busy = false; bR.disabled = false; bR.textContent = "새로 받기"; S.err = (e && e.message) || "서버에 연결할 수 없습니다."; status(S.err, true); drawSide(); });
    }
    function srcLoad() {
      fileDel();   // 예전 'PPT 불러오기'로 기억해 둔 파일은 지움 (이제 늘 틀 + KPI관리 숫자)
      return Promise.resolve().then(function () {
        var v = (window.PCX_V || ""); return fetch("wr_tpl.pptx?v=" + encodeURIComponent(v)).then(function (r) { if (!r.ok) throw new Error("기본 틀을 받지 못했습니다."); return r.arrayBuffer(); }).then(function (b) { S.src = { name: "기본 틀", buf: b, at: Date.now(), tpl: true }; });
      });
    }
    /* ⚡ 2026-12-10 여는 속도: 서버가 10분마다 미리 받아 둔 숫자로 바로 그리고(1~2초), 뒤에서 최신을 받아 바뀐 칸만 노란 테두리로 바꿈
     *  최신 확인이 끝나기 전에는 'PPT 내려받기'를 막아 둠 (예전 숫자로 내려받지 않게) */
    function fresh() {
      S.chk = true; header(); bS.disabled = true; bS.textContent = "최신 확인 중"; var t0 = Date.now();
      return loadData(true).then(function () {
        if (MODE !== "kpi") { S.chk = false; var K = SL.kpi; if (K) K.chk = false; return null; }
        if (S.err) { S.chk = false; header(); bS.disabled = false; bS.textContent = "PPT 내려받기"; notice("최신 숫자를 받지 못했습니다 · 지금 보이는 숫자는 " + (S.d && S.d.at || "") + " 기준입니다 · 새로 받기를 누르면 다시 받습니다", true); return null; }
        S.chk = false; return refill(true, true);
      }).then(function (n) {
        if (n == null) return; bS.textContent = "PPT 내려받기";
        notice((n ? "최신 숫자로 바꿨습니다 · 바뀐 칸 " + n + "곳을 노란 테두리로 표시했습니다" : "최신 숫자와 같습니다") + " · " + ((Date.now() - t0) / 1000).toFixed(1) + "초");
      });
    }
    function start() { status("제조1팀 KPI관리 숫자를 받는 중입니다"); if (MODE === "kpi") waitOn(); return Promise.all([S.src ? null : srcLoad(), loadData(false), zipLib()]).then(function () { if (MODE !== "kpi") return; if (!S.d) { clearInterval(wT); stage.innerHTML = ""; var eb = E("div", "wld"); eb.appendChild(E("span", null, "최신 숫자를 받지 못했습니다. " + (S.err || ""))); var bb = E("button", "pb", "다시 받기"); bb.type = "button"; bb.onclick = function () { start(); }; eb.appendChild(bb); stage.appendChild(eb); return; } var cached = !!S.d.cached; S.chk = cached; return refill(false).then(function () { if (cached) return fresh(); }); }, function (e) { status((e && e.message) || "열지 못했습니다.", true); }); }
    // 📅 보고 기준일 바꾸기 → KPI관리 (주보용) 보고 기준일 칸에 바로 씀 → 주차 · 금주 기간 · 숫자가 그 날짜로 다시 계산됨
    function SRCN() { return S.d && S.d.own ? "자체 집계" : S.d && S.d.src === "copy" ? "KPI관리 (주보용)" : "KPI관리 원본"; }
    function basePop() {
      var old = q(".wdp", hd); if (old) { old.parentNode.removeChild(old); return; }
      if (!S.d) return;
      /* 2026-12-21 원본에서 받을 때: 보고일은 원본에 넣은 날짜를 그대로 따름 (원본엔 쓰지 않음) → 안내만 */
      if (S.d.src !== "copy") {
        var pi = E("div", "wdp"); pi.setAttribute("role", "dialog"); pi.setAttribute("aria-label", "보고일");
        pi.appendChild(E("b", null, S.d.mode === "rep" ? "보고일" : "보고 기준일"));
        pi.appendChild(E("p", null, "보고 숫자는 제조1팀 KPI관리 원본에서 받습니다. 보고일은 원본에 넣은 날짜를 그대로 따릅니다." + (S.d.rep ? " 지금 보고일은 " + md(S.d.rep) + "(" + dw(S.d.rep) + ")이고 실적 기준일은 " + md(S.d.base) + "(" + dw(S.d.base) + ")입니다." : S.d.base ? " 지금 보고 기준일은 " + md(S.d.base) + "(" + dw(S.d.base) + ")입니다." : "")));
        hd.appendChild(pi);
        setTimeout(function () { D.addEventListener("mousedown", function off(e) { if (!pi.contains(e.target) && e.target !== bD) { if (pi.parentNode) pi.parentNode.removeChild(pi); D.removeEventListener("mousedown", off, true); } }, true); }, 0);
        return;
      }
      /* 2026-12-21 새 방식(원본과 같음): 보고일(월요일)을 고르면 실적은 그 전주 금요일 기준 · 예전 방식이면 보고 기준일(금요일) */
      var RM = S.d.mode === "rep", WD = RM ? 1 : 5, WN = RM ? "월요일" : "금요일";
      var t = todayY(), fri = addY(wrMon(t), 4), nmo = addY(wrMon(t), 7), cur = (RM ? S.d.rep : S.d.base) || (RM ? nmo : fri), pick = cur;
      var pp = E("div", "wdp"); pp.setAttribute("role", "dialog"); pp.setAttribute("aria-label", RM ? "보고일 바꾸기" : "보고 기준일 바꾸기");
      pp.appendChild(E("b", null, RM ? "보고일" : "보고 기준일"));
      pp.appendChild(E("p", null, RM ? "고른 월요일을 KPI관리 (주보용)의 보고일 칸에 바로 넣습니다. 실적은 그 전주(월~금) 기준으로 다시 계산됩니다." : "고른 날짜를 KPI관리 (주보용)의 보고 기준일 칸에 바로 넣습니다. 보고 주차 · 금주 기간 · 숫자가 이 날짜에 맞춰 다시 계산됩니다."));
      var qs = E("div", "q");
      (RM ? [[addY(nmo, -7), "이번 주 월요일"], [nmo, "다음 주 월요일"], [addY(nmo, 7), "다다음 주 월요일"]] : [[addY(fri, -7), "지난주 금요일"], [fri, "이번 주 금요일"], [addY(fri, 7), "다음 주 금요일"]]).forEach(function (o) { var b = E("button", null, o[1] + " " + md(o[0])); b.type = "button"; b.dataset.k = o[0]; b.onclick = function () { pick = o[0]; inp.value = pick; mark(); }; qs.appendChild(b); });
      pp.appendChild(qs);
      var row = E("div", "r"), inp = E("input"); inp.type = "date"; inp.value = cur; inp.onchange = function () { pick = inp.value || pick; mark(); }; row.appendChild(inp);
      var tip = E("span", "tp"); row.appendChild(tip); pp.appendChild(row);
      var go = E("button", "pb pr", "KPI관리에 반영"); go.type = "button"; pp.appendChild(go);
      function mark() { qa(".q button", pp).forEach(function (b) { b.classList.toggle("on", b.dataset.k === pick); }); tip.textContent = /^\d{4}-\d{2}-\d{2}$/.test(pick) ? md(pick) + "(" + dw(pick) + ")" + (dowOf(pick) !== WD ? " · " + WN + "이 아닙니다" : RM ? " · 실적 " + md(addY(pick, -3)) + "(금) 기준" : "") + (pick === cur ? " · 지금 날짜와 같습니다" : "") : ""; tip.className = "tp" + (dowOf(pick) !== WD ? " w" : ""); go.disabled = pick === cur; }
      mark();
      go.onclick = function () {
        go.disabled = true; go.textContent = "반영하는 중"; stage.classList.add("ld");
        var t0 = Date.now();
        call("setWeeklyBase", [pick]).then(function (d) {
          if (!d || d.error) throw new Error((d && d.error) || "바꾸지 못했습니다.");
          var wk = !S.d || dKey(S.d) !== dKey(d); S.d = d; if (wk) S.M = null;
          if (pp.parentNode) pp.parentNode.removeChild(pp);
          return refill(true, true).then(function (n) {
            stage.classList.remove("ld");
            notice((d.mode === "rep" && d.rep ? "보고일을 " + md(d.rep) + "(" + dw(d.rep) + ")로 바꿔 KPI관리 (주보용)에 반영했습니다 · 실적 기준일 " + md(d.base) + "(" + dw(d.base) + ")" : "보고 기준일을 " + md(d.base) + "(" + dw(d.base) + ")로 바꿔 KPI관리 (주보용)에 반영했습니다") + " · " + cardOf(d).m + "월 " + (d.wk || "") + "주차 · " + (n ? "바뀐 칸 " + n + "곳을 노란 테두리로 표시했습니다" : "바뀐 숫자는 없습니다") + " · " + ((Date.now() - t0) / 1000).toFixed(1) + "초");
          });
        }).catch(function (e) { stage.classList.remove("ld"); go.disabled = false; go.textContent = "KPI관리에 반영"; tip.textContent = (e && e.message) || "바꾸지 못했습니다."; tip.className = "tp w"; });
      };
      hd.appendChild(pp);
      setTimeout(function () { D.addEventListener("mousedown", function off(e) { if (!pp.contains(e.target) && e.target !== bD) { if (pp.parentNode) pp.parentNode.removeChild(pp); D.removeEventListener("mousedown", off, true); } }, true); }, 0);
    }
    bD.onclick = basePop;
    // 📊 2026-12-23 탭 3개: KPI관리 보고서(그대로) · 자체 집계(같은 PPT를 Backlog로 직접 계산한 숫자로 채움) · 집계 상세(표 · 그래프 · 엑셀)
    //  KPI관리 · 자체 집계는 같은 PPT 화면을 쓰고, 탭을 바꿀 때 숫자 · 초안 · 그린 슬라이드를 따로 보관해 바꿔 끼움
    var MODE = "kpi", OWN = null, OWNL = null, SL = { kpi: null, own: null };
    function ownLoad() {
      if (window.WRO) return Promise.resolve();
      if (!OWNL) OWNL = new Promise(function (res, rej) { var sc = D.createElement("script"); sc.src = "wrown.js?v=" + encodeURIComponent(window.PCX_V || ""); sc.onload = function () { window.WRO ? res() : rej(new Error("x")); }; sc.onerror = function () { OWNL = null; rej(new Error("x")); }; D.head.appendChild(sc); });
      return OWNL.then(function () { window.WRO.init(ownApi()); window.WRO.onData(function () { if (MODE === "own") ownFill(true); else if (SL.own) SL.own.stale = 1; }); });
    }
    function ownApi() { return { call: call, notice: notice, status: function (t, b) { status(t, b, 1); }, onExcel: function (fn) { bE.onclick = function () { bE.disabled = true; bE.textContent = "만드는 중"; fn().then(function (nm2) { status(nm2 + " 파일로 내려받았습니다.", false, 1); }, function (e) { status((e && e.message) || "엑셀을 만들지 못했습니다.", true, 1); }).then(function () { bE.disabled = false; bE.textContent = "엑셀로 받기"; }); }; } }; }
    var SK = ["d", "M", "res", "pk", "cur", "chg", "nChg", "chgSlides", "chk", "err"];
    function stash(k) { var o = {}; SK.forEach(function (f) { o[f] = S[f]; }); SL[k] = o; }
    function unstash(k) { var o = SL[k] || {}; SK.forEach(function (f) { S[f] = o[f] == null ? (f === "cur" ? 0 : f === "chk" ? false : f === "err" ? "" : null) : o[f]; }); return SL[k]; }
    function ownFill(diff) {   // 자체 집계 숫자로 PPT 채우기
      var d = window.WRO && window.WRO.report(); if (!d) return Promise.resolve();
      var wkChanged = !S.d || dKey(S.d) !== dKey(d); S.d = d; if (wkChanged) S.M = null;
      if (!S.src) return Promise.resolve();
      return refill(!!S.pk, diff && !!S.res).then(function (n) { if (diff && n != null) notice(n ? "Backlog로 다시 집계했습니다 · 바뀐 칸 " + n + "곳을 노란 테두리로 표시했습니다" : "Backlog로 다시 집계했습니다 · 바뀐 숫자는 없습니다"); });
    }
    function setMode(k) {
      if (k === MODE) return;
      var old = q(".wdp", hd); if (old) old.parentNode.removeChild(old);
      if (MODE !== "tbl") stash(MODE);   // 지금 PPT 상태 보관
      var prev = MODE; MODE = k; bnr.className = "wbn"; try { localStorage.setItem("wrMode", k); } catch (e) {}
      [[tK, "kpi"], [tO, "own"], [tT, "tbl"]].forEach(function (x) { x[0].classList.toggle("on", x[1] === k); x[0].setAttribute("aria-selected", x[1] === k ? "true" : "false"); });
      main.style.display = k === "tbl" ? "none" : ""; own.style.display = k === "tbl" ? "" : "none";
      bD.style.display = k === "kpi" ? "" : "none"; bS.style.display = k === "tbl" ? "none" : ""; bE.style.display = k === "tbl" ? "" : "none";
      if (k === "kpi") {
        unstash("kpi"); header(); drawSide();
        if (S.pk) { drawAll(true); status(S.res ? SRCN() + " 숫자로 " + S.res.n + "곳을 채웠습니다" : "", false); }
        else if (S.d && S.src) refill(false);
        else { thumbs.innerHTML = ""; fr.textContent = ""; if (S.err) { clearInterval(wT); stage.innerHTML = ""; var eb = E("div", "wld"); eb.appendChild(E("span", null, "최신 숫자를 받지 못했습니다. " + S.err)); var bb = E("button", "pb", "다시 받기"); bb.type = "button"; bb.onclick = function () { start(); }; eb.appendChild(bb); stage.appendChild(eb); status(S.err, true); } else { waitOn(); status("제조1팀 KPI관리 숫자를 받는 중입니다"); } }
        bS.disabled = !!S.chk || !S.res; return;
      }
      if (k === "own") {
        var sl = unstash("own"); header(); bS.disabled = !S.res;
        if (S.pk && !(sl && sl.stale)) { drawAll(true); drawSide(); status("자체 집계 숫자로 " + (S.res ? S.res.n : 0) + "곳을 채웠습니다", false, 1); return; }
        if (sl) sl.stale = 0;
        if (!S.pk) { stage.innerHTML = '<div class="wld"><i></i><span>Backlog로 직접 집계한 숫자로 채우는 중입니다</span></div>'; thumbs.innerHTML = ""; side.innerHTML = ""; }
        fnm.textContent = "제조본부 주간 보고 · 자체 집계"; fsub.textContent = "Backlog로 직접 집계하는 중입니다";
        ownLoad().then(function () { return window.WRO.data(false); }).then(function () { if (MODE !== "own") { SL.own = SL.own || {}; SL.own.stale = 1; return; } return (S.src ? Promise.resolve() : srcLoad()).then(function () { return zipLib(); }).then(function () { return ownFill(false); }); })
          .catch(function (e) { if (MODE !== "own") return; stage.innerHTML = ""; var eb = E("div", "wld"); eb.appendChild(E("span", null, (e && e.message) || "자체 집계를 불러오지 못했습니다. 새로고침한 뒤 다시 엽니다.")); stage.appendChild(eb); });
        return;
      }
      // 집계 상세
      fr.textContent = ""; fnm.textContent = "주간 업무 보고 · 집계 상세"; fsub.textContent = "Backlog로 같은 기준을 직접 계산합니다";
      if (OWN) return;
      var w0 = E("div", "wld"); w0.appendChild(E("i")); w0.appendChild(E("span", null, "집계 상세를 여는 중입니다")); own.innerHTML = ""; own.appendChild(w0);
      ownLoad().then(function () { OWN = window.WRO.mount(own, ownApi()); }, function () { own.innerHTML = ""; var eb = E("div", "wld"); eb.appendChild(E("span", null, "집계 상세를 불러오지 못했습니다. 새로고침한 뒤 다시 엽니다.")); own.appendChild(eb); });
    }
    tK.onclick = function () { setMode("kpi"); }; tO.onclick = function () { setMode("own"); }; tT.onclick = function () { setMode("tbl"); };
    bR.onclick = function () {
      if (MODE !== "kpi") {   // 자체 집계 · 집계 상세: Backlog로 다시 집계
        if (!window.WRO || bR.disabled) return; bR.disabled = true; bR.textContent = "받는 중";
        var go = MODE === "tbl" && OWN ? OWN.refresh() : window.WRO.data(true).then(function () { if (MODE === "own") return ownFill(true); });
        go.then(function () { bR.disabled = false; bR.textContent = "새로 받기"; }, function () { bR.disabled = false; bR.textContent = "새로 받기"; });
        if (SL.own && MODE === "tbl") SL.own.stale = 1;
        return;
      }
      if (S.busy || S.chk) return; stage.classList.add("ld");
      var t0 = Date.now();
      loadData(true).then(function () { if (S.err) return null; return refill(true, true); }).then(function (n) {
        stage.classList.remove("ld"); if (n == null) return;
        var tm = new Date().toTimeString().slice(0, 5), sl = Object.keys(S.chgSlides || {}).map(function (i) { return slideNo(S.pk.slides[+i]) + "번"; }).join(" · ");
        notice(tm + "에 " + SRCN() + "에서 새로 받았습니다 · " + (n ? "바뀐 칸 " + n + "곳" + (sl ? " (" + sl + " 슬라이드)" : "") + "을 노란 테두리로 표시했습니다" : "바뀐 숫자는 없습니다") + " · " + ((Date.now() - t0) / 1000).toFixed(1) + "초");
      }, function () { stage.classList.remove("ld"); });
    };
    bS.onclick = function () {
      if (!S.pk || !S.res) return; bS.disabled = true; bS.textContent = "만드는 중";
      // 내려받을 때는 원본에서 새로 열어 채움 (그리기용으로 쓴 문서를 건드리지 않게)
      openPack(S.src.buf).then(function (pk) { var r = fillPack(pk, S.d, S.M); return buildFile(pk, r).then(function (blob) { closePack(pk); return blob; }); }).then(function (blob) {
        var c = cardOf(S.d), name = "주간업무보고_" + c.m + "월" + (S.d.wk || "") + "주차_기구" + (S.d.own ? "_자체집계" : "") + ".pptx";
        var u = URL.createObjectURL(blob), a = D.createElement("a"); a.href = u; a.download = name; D.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(u); if (a.parentNode) a.parentNode.removeChild(a); }, 4000);
        status(name + " 파일로 내려받았습니다.");
      }, function (e) { status((e && e.message) || "파일을 만들지 못했습니다.", true); console.error(e); }).then(function () { bS.disabled = false; bS.textContent = "PPT 내려받기"; });
    };
    function key(e) {
      if (e.key === "Escape" && !(D.activeElement && D.activeElement.classList && D.activeElement.classList.contains("wed"))) { e.stopPropagation(); close(); return; }
      if (MODE === "tbl") return;
      if ((e.key === "ArrowDown" || e.key === "PageDown" || e.key === "ArrowUp" || e.key === "PageUp") && S.pk && !(D.activeElement && D.activeElement.isContentEditable)) { var n = S.cur + (/Down/.test(e.key) ? 1 : -1); if (n >= 0 && n < S.pk.slides.length) { e.preventDefault(); S.cur = n; drawAll(); } }
    }
    function close() { D.removeEventListener("keydown", key, true); if (ro) ro.disconnect(); ov.classList.remove("on"); setTimeout(function () { if (ov.parentNode) ov.parentNode.removeChild(ov); }, 200); try { H.pcSync(); } catch (e) {} }
    bX.onclick = close; ov.onmousedown = function (e) { if (e.target === ov) close(); }; D.addEventListener("keydown", key, true);
    drawSide();
    S.d = null; S.res = null; S.chg = null; S.chk = false;   // 열 때: 미리 받아 둔 숫자로 바로 그리고 최신은 뒤에서 확인 (확인 전에는 내려받기 막음)
    start();
    try { var lm = localStorage.getItem("wrMode"); if (lm === "own" || lm === "tbl") setMode(lm); } catch (e) {}
  }
  window.WRP = { open: open, _fill: fillPack, _open: openPack, _build: buildFile, _draw: drawSlide };
})();
