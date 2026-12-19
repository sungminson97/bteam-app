/* 제조1-B PC · AI 비서 파일 만들기 (2026-12-19)
 *  · 답을 엑셀(.xlsx) · PPT(.pptx)로 바로 만들어 내려받음 — 이 PC 브라우저에서 만듦 (서버 요청 없음)
 *  · 도구(lib/exceljs.min.js · lib/pptxgen.bundle.js)는 처음 누를 때 한 번만 받음 (앱 시작 속도와 무관)
 *  · window.AIOUT.xlsx(answer, meta) / window.AIOUT.pptx(answer, meta) · meta = { q, at, me } */
(function () {
  "use strict";
  var D = document, V = window.PCX_V || "";
  var NAVY = "0B1530", BLUE = "4F8CFF", PURPLE = "8A6BFF", GREEN = "2FBF7A", ORANGE = "F2A65A", SOFT = "F3F5FA", LINE = "DDE2EC", SUB = "5A6378", MUTE = "8A92A6", INK = "141A2E";
  var FONT = "맑은 고딕";
  var LIBS = {};
  function lib(path, test) {
    if (test()) return Promise.resolve();
    if (!LIBS[path]) LIBS[path] = new Promise(function (res, rej) {
      var s = D.createElement("script"); s.src = path + "?v=" + encodeURIComponent(V);
      s.onload = function () { test() ? res() : rej(new Error("도구를 불러오지 못했습니다")); };
      s.onerror = function () { LIBS[path] = null; rej(new Error("도구를 불러오지 못했습니다")); };
      D.head.appendChild(s);
    });
    return LIBS[path];
  }
  function now() { var d = new Date(), p = function (n) { return ("0" + n).slice(-2); }; return { ymd: d.getFullYear() + "." + p(d.getMonth() + 1) + "." + p(d.getDate()), tag: String(d.getFullYear()).slice(2) + p(d.getMonth() + 1) + p(d.getDate()) + "_" + p(d.getHours()) + p(d.getMinutes()) }; }
  function fname(t, ext) { var s = String(t || "AI 비서").replace(/[\\/:*?"<>|\r\n]+/g, " ").replace(/\s+/g, " ").trim().slice(0, 40) || "AI 비서"; return "AI비서_" + s + "_" + now().tag + "." + ext; }
  function plain(s) { return String(s == null ? "" : s).replace(/\*\*/g, ""); }
  // '15.25일' · '92%' · '143.5시간' · '1,204' → { n, unit }
  function num(v) {
    var m = /^\s*(-?[\d,]*\.?\d+)\s*(일|시간|건|대|명|%|점|회|개|분|초|원)?\s*$/.exec(String(v == null ? "" : v));
    if (!m) return null; var n = parseFloat(m[1].replace(/,/g, "")); return isNaN(n) ? null : { n: n, u: m[2] || "" };
  }
  function wlen(s) { s = String(s == null ? "" : s); var w = 0; for (var i = 0; i < s.length; i++) w += s.charCodeAt(i) > 255 ? 2 : 1.05; return w; }

  // ───────── 엑셀 ─────────
  function xlsx(a, meta) {
    meta = meta || {};
    return lib("lib/exceljs.min.js", function () { return !!window.ExcelJS; }).then(function () {
      var wb = new window.ExcelJS.Workbook(); wb.creator = "제조1-B AI 비서"; wb.created = new Date();
      var tables = [];
      if (a.table) tables.push({ name: "답변", head: a.table.head, rows: a.table.rows, title: plain(a.title), text: plain(a.text) });
      ((a.deck && a.deck.slides) || []).forEach(function (s, i) {
        if (s.table) tables.push({ name: "표 " + (i + 1), head: s.table.head, rows: s.table.rows, title: plain(s.head), text: plain(s.lead) });
        else if (s.chart && s.chart.labels && s.chart.labels.length) tables.push({ name: "그래프 " + (i + 1), head: ["항목"].concat(s.chart.series.map(function (z) { return z.name + (s.chart.unit ? " (" + s.chart.unit + ")" : ""); })), rows: s.chart.labels.map(function (l, k) { return [l].concat(s.chart.series.map(function (z) { return z.values[k] == null ? "" : String(z.values[k]); })); }), title: plain(s.head), text: plain(s.lead) });
      });
      if (!tables.length) tables.push({ name: "답변", head: ["내용"], rows: String(plain(a.text) || plain(a.title)).split(/\n+/).filter(Boolean).map(function (x) { return [x]; }), title: plain(a.title), text: "" });
      var used = {};
      tables.forEach(function (T) {
        var nm = T.name.slice(0, 28); if (used[nm]) nm = nm + " " + (++used[nm]); used[nm] = 1;
        var ws = wb.addWorksheet(nm, { views: [{ showGridLines: false }], pageSetup: { orientation: "landscape", fitToPage: true, fitToWidth: 1, fitToHeight: 0, margins: { left: 0.4, right: 0.4, top: 0.5, bottom: 0.5, header: 0.2, footer: 0.2 } } });
        var nc = Math.max(1, T.head.length), last = String.fromCharCode(64 + Math.min(nc, 26));
        var put = function (r, text, st) { ws.mergeCells("A" + r + ":" + last + r); var c = ws.getCell("A" + r); c.value = text; c.font = Object.assign({ name: FONT, size: 10, color: { argb: "FF" + SUB } }, st || {}); c.alignment = { vertical: "middle", wrapText: true }; return c; };
        put(1, T.title || plain(a.title) || "AI 비서 답변", { size: 16, bold: true, color: { argb: "FF" + NAVY } }); ws.getRow(1).height = 30;
        put(2, "질문  " + (meta.q || "-"), { size: 10, color: { argb: "FF" + INK } }); ws.getRow(2).height = 18;
        put(3, "기준  " + now().ymd + (meta.at ? " " + meta.at : "") + "  ·  근거  " + (a.src || "앱 자료") + "  ·  제조1-B AI 비서" + (meta.me ? "  ·  " + meta.me : ""), { size: 9.5, color: { argb: "FF" + MUTE } });
        var r0 = 5;
        if (T.text) { var tc = put(4, T.text, { size: 10.5, color: { argb: "FF" + INK } }); ws.getRow(4).height = Math.min(90, 16 * Math.max(1, Math.ceil(wlen(T.text) / Math.max(40, nc * 14)))); r0 = 6; }
        var hr = ws.getRow(r0); hr.values = T.head.map(plain); hr.height = 24;
        hr.eachCell(function (c) { c.font = { name: FONT, size: 10.5, bold: true, color: { argb: "FFFFFFFF" } }; c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF" + NAVY } }; c.alignment = { vertical: "middle", horizontal: "center", wrapText: true }; c.border = { top: { style: "thin", color: { argb: "FF" + NAVY } }, bottom: { style: "thin", color: { argb: "FF" + NAVY } }, left: { style: "thin", color: { argb: "FF2A3552" } }, right: { style: "thin", color: { argb: "FF2A3552" } } }; });
        var isNumCol = T.head.map(function (_, ci) { var k = 0, n = 0; T.rows.forEach(function (rw) { var v = rw[ci]; if (v === "" || v == null || v === "-") return; k++; if (num(v)) n++; }); return k > 0 && n / k >= 0.8; });
        var widths = T.head.map(function (h) { return wlen(h) + 4; });
        T.rows.forEach(function (rw, ri) {
          var row = ws.getRow(r0 + 1 + ri); row.height = 20;
          for (var ci = 0; ci < nc; ci++) {
            var raw = plain(rw[ci] == null ? "" : rw[ci]), c = row.getCell(ci + 1), p = isNumCol[ci] ? num(raw) : null;
            if (p) { c.value = p.n; c.numFmt = (Math.round(p.n) === p.n ? "#,##0" : "#,##0.0#") + (p.u ? '"' + (p.u === "%" ? "%" : p.u) + '"' : ""); c.alignment = { vertical: "middle", horizontal: "right" }; }
            else { c.value = raw; c.alignment = { vertical: "middle", horizontal: ci === 0 || wlen(raw) > 14 ? "left" : "center", wrapText: true }; }
            c.font = { name: FONT, size: 10.5, bold: ci === 0, color: { argb: "FF" + (/^D-(DAY|[0-3])$/.test(raw) ? "E5483D" : INK) } };
            if (ri % 2 === 1) c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF" + SOFT } };
            c.border = { bottom: { style: "thin", color: { argb: "FF" + LINE } }, left: { style: "thin", color: { argb: "FF" + LINE } }, right: { style: "thin", color: { argb: "FF" + LINE } } };
            widths[ci] = Math.max(widths[ci], wlen(raw) + 3);
          }
        });
        // 합계 줄: 숫자 칸이 있고 줄이 2개 이상이면 (같은 단위일 때만)
        var sumCols = isNumCol.map(function (b, ci) { if (!b || ci === 0) return false; var us = {}; T.rows.forEach(function (rw) { var p = num(rw[ci]); if (p) us[p.u] = 1; }); var k = Object.keys(us); return k.length === 1 && k[0] !== "%"; });
        if (T.rows.length >= 2 && sumCols.some(Boolean)) {
          var sr = ws.getRow(r0 + 1 + T.rows.length); sr.height = 22; sr.getCell(1).value = "합계";
          for (var cj = 0; cj < nc; cj++) {
            var cc = sr.getCell(cj + 1), col = String.fromCharCode(65 + cj);
            if (sumCols[cj]) { cc.value = { formula: "SUBTOTAL(9," + col + (r0 + 1) + ":" + col + (r0 + T.rows.length) + ")" }; var u0 = num(T.rows.filter(function (rw) { return num(rw[cj]); })[0][cj]).u; cc.numFmt = "#,##0.0#" + (u0 ? '"' + u0 + '"' : ""); cc.alignment = { horizontal: "right", vertical: "middle" }; }
            cc.font = { name: FONT, size: 10.5, bold: true, color: { argb: "FF" + NAVY } }; cc.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFE8EEFF" } };
            cc.border = { top: { style: "thin", color: { argb: "FF" + NAVY } }, bottom: { style: "thin", color: { argb: "FF" + NAVY } } };
          }
        }
        ws.autoFilter = { from: { row: r0, column: 1 }, to: { row: r0 + T.rows.length, column: nc } };
        ws.views = [{ state: "frozen", ySplit: r0, xSplit: 0, showGridLines: false, activeCell: "A" + (r0 + 1) }];
        ws.columns.forEach(function (col, ci) { if (ci < nc) col.width = Math.max(8, Math.min(48, widths[ci])); });
        ws.headerFooter.oddFooter = "&L&8제조1-B AI 비서&R&8&P / &N";
      });
      return wb.xlsx.writeBuffer().then(function (buf) {
        var bl = new Blob([buf], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }), u = URL.createObjectURL(bl), el = D.createElement("a");
        el.href = u; el.download = fname(plain((a.deck && a.deck.title) || a.title).replace(/[.。]\s*$/, ""), "xlsx"); D.body.appendChild(el); el.click(); setTimeout(function () { URL.revokeObjectURL(u); el.remove(); }, 1500);
        return el.download;
      });
    });
  }

  // ───────── PPT ─────────
  function autoDeck(a) {   // 파일을 안 말한 답도 PPT로: 결론 + 표 (+ 숫자 칸이 있으면 그래프)
    var sl = [], t = a.table;
    if (t) {
      var ci = -1; t.head.forEach(function (h, i) { if (ci < 0 && i > 0 && t.rows.length >= 2 && t.rows.every(function (r) { return num(r[i]); })) ci = i; });
      var lab = t.head.findIndex ? t.head.findIndex(function (h, i) { return i !== ci && t.rows.every(function (r) { return !num(r[i]); }); }) : 0; if (lab < 0) lab = 0;
      if (ci > 0 && t.rows.length <= 20) sl.push({ head: plain(a.title), lead: plain(a.text).split(/\n/)[0], chart: { type: "bar", unit: num(t.rows[0][ci]).u, labels: t.rows.map(function (r) { return plain(r[lab]); }), series: [{ name: plain(t.head[ci]), values: t.rows.map(function (r) { return num(r[ci]).n; }) }] } });
      sl.push({ head: sl.length ? "세부 내역" : plain(a.title), lead: sl.length ? "" : plain(a.text).split(/\n/)[0], table: t });
    } else sl.push({ head: plain(a.title), bullets: plain(a.text).split(/\n+/).filter(Boolean).slice(0, 5) });
    return { title: plain(a.title), sub: "", slides: sl };
  }
  function pptx(a, meta) {
    meta = meta || {};
    return lib("lib/pptxgen.bundle.js", function () { return !!window.PptxGenJS; }).then(function () {
      var dk = a.deck && a.deck.slides && a.deck.slides.length ? a.deck : autoDeck(a);
      var pres = new window.PptxGenJS(); pres.layout = "LAYOUT_WIDE"; pres.author = meta.me || "제조1-B"; pres.title = plain(dk.title);
      pres.theme = { headFontFace: FONT, bodyFontFace: FONT };
      var W = 13.333, M = 0.6, stamp = now().ymd + (meta.at ? " " + meta.at : "") + " 기준";
      var T = function (s, text, o) { s.addText(text, Object.assign({ isTextBox: true, margin: 0, fontFace: FONT, color: INK, fontSize: 14, valign: "top" }, o)); };
      // 표지
      var c0 = pres.addSlide(); c0.background = { color: NAVY };
      c0.addShape(pres.shapes.OVAL, { x: 10.7, y: 0.8, w: 1.7, h: 1.7, fill: { color: BLUE, transparency: 72 }, line: { color: BLUE, transparency: 72 } });
      c0.addShape(pres.shapes.OVAL, { x: 11.6, y: 1.55, w: 1.15, h: 1.15, fill: { color: PURPLE, transparency: 55 }, line: { color: PURPLE, transparency: 55 } });
      T(c0, "제조1-B AI 비서", { x: M + 0.1, y: 2.0, w: 8, h: 0.4, fontSize: 14, bold: true, color: "A99BFF" });
      T(c0, plain(dk.title) || "AI 비서 자료", { x: M + 0.1, y: 2.5, w: 11.4, h: 1.6, fontSize: 38, bold: true, color: "FFFFFF", fit: "shrink" });
      if (dk.sub) T(c0, plain(dk.sub), { x: M + 0.1, y: 4.15, w: 11.4, h: 0.6, fontSize: 17, color: "B9C3DA" });
      T(c0, "질문  " + (meta.q || "-"), { x: M + 0.1, y: 5.9, w: 11.6, h: 0.4, fontSize: 12, color: "8C98B4" });
      T(c0, stamp + "  ·  근거 " + (a.src || "앱 자료") + (meta.me ? "  ·  " + meta.me : ""), { x: M + 0.1, y: 6.3, w: 11.6, h: 0.4, fontSize: 12, color: "8C98B4" });
      var pageNo = 1;
      var frame = function (head, lead) {
        var s = pres.addSlide(); s.background = { color: "FFFFFF" }; pageNo++;
        T(s, plain(head), { x: M, y: 0.45, w: W - 2 * M, h: 0.75, fontSize: 26, bold: true, fit: "shrink" });
        if (lead) T(s, plain(lead), { x: M, y: 1.2, w: W - 2 * M, h: 0.45, fontSize: 14, color: SUB });
        T(s, "제조1-B AI 비서  ·  " + stamp, { x: M, y: 7.0, w: 8, h: 0.3, fontSize: 10, color: MUTE });
        T(s, String(pageNo), { x: W - M - 0.6, y: 7.0, w: 0.6, h: 0.3, fontSize: 10, color: MUTE, align: "right" });
        return s;
      };
      var tableAt = function (s, t, x, y, w, maxRows) {
        var nc = t.head.length, isN = t.head.map(function (_, ci) { return t.rows.length && t.rows.every(function (r) { return !r[ci] || r[ci] === "-" || num(r[ci]); }); });
        var cw = t.head.map(function (h, ci) { var m = wlen(h); t.rows.forEach(function (r) { m = Math.max(m, Math.min(36, wlen(r[ci]))); }); return m + 2; }), tot = cw.reduce(function (p, v) { return p + v; }, 0);
        var rows = [t.head.map(function (h, ci) { return { text: plain(h), options: { bold: true, color: "FFFFFF", fill: { color: NAVY }, align: isN[ci] ? "right" : "left" } }; })];
        t.rows.slice(0, maxRows).forEach(function (r, ri) { rows.push(t.head.map(function (_, ci) { var v = plain(r[ci] == null ? "" : r[ci]); return { text: v, options: { fill: { color: ri % 2 ? SOFT : "FFFFFF" }, bold: ci === 0, align: isN[ci] ? "right" : "left", color: /^D-(DAY|[0-3])$/.test(v) ? "E5483D" : INK } }; })); });
        s.addTable(rows, { x: x, y: y, w: w, colW: cw.map(function (v) { return v / tot * w; }), fontFace: FONT, fontSize: t.rows.slice(0, maxRows).length > 9 ? 11.5 : 13, color: INK, border: { type: "solid", color: LINE, pt: 0.75 }, rowH: t.rows.slice(0, maxRows).length > 9 ? 0.36 : 0.46, valign: "middle", margin: [0.04, 0.1, 0.04, 0.1] });
      };
      var chartAt = function (s, ch, x, y, w, h) {
        var many = ch.labels.length > 8, ctype = ch.type === "line" ? pres.charts.LINE : pres.charts.BAR, data = ch.series.map(function (z) { return { name: z.name || "값", labels: ch.labels, values: z.values }; });
        if (ch.type !== "line" && many) data.forEach(function (d) { d.labels = d.labels.slice().reverse(); d.values = d.values.slice().reverse(); });   // 가로 막대는 위에서부터 1위
        s.addChart(ctype, data, { x: x, y: y, w: w, h: h, barDir: ch.type !== "line" && many ? "bar" : "col", barGapWidthPct: 55, chartColors: ch.series.length > 1 ? [BLUE, PURPLE, GREEN, ORANGE] : [BLUE], lineSize: 2.5, lineDataSymbolSize: 7,
          showValue: true, dataLabelPosition: ch.type === "line" ? "t" : "outEnd", dataLabelFontSize: 11, dataLabelFontFace: FONT, dataLabelColor: INK, dataLabelFormatCode: "#,##0.##",
          catAxisLabelFontFace: FONT, catAxisLabelFontSize: 11, catAxisLabelColor: SUB, catAxisLineShow: false, valAxisHidden: true, valGridLine: { style: "none" }, catGridLine: { style: "none" },
          showLegend: ch.series.length > 1, legendPos: "t", legendFontFace: FONT, legendFontSize: 11, showTitle: !!ch.unit, title: ch.unit ? "단위: " + ch.unit : "", titleFontFace: FONT, titleFontSize: 11, titleColor: MUTE, titleAlign: "left" });
      };
      dk.slides.forEach(function (sd) {
        var rows = sd.table ? sd.table.rows : [], chunks = [];
        for (var i = 0; i < Math.max(1, rows.length); i += 12) chunks.push(rows.slice(i, i + 12));
        chunks.forEach(function (part, pi) {
          var s = frame(pi ? sd.head + " (계속)" : sd.head, pi ? "" : sd.lead), y = sd.lead && !pi ? 1.9 : 1.65, x = M, w = W - 2 * M, bottom = 6.75;
          if (!pi && sd.kpis && sd.kpis.length) {
            var n = sd.kpis.length, kw = (w - (n - 1) * 0.3) / n;
            sd.kpis.forEach(function (k, ki) { var kx = x + ki * (kw + 0.3); s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: kx, y: y, w: kw, h: 1.15, rectRadius: 0.1, fill: { color: SOFT }, line: { color: SOFT } });
              T(s, plain(k.v), { x: kx + 0.3, y: y + 0.14, w: kw - 0.5, h: 0.6, fontSize: 28, bold: true, color: ki === 0 ? BLUE : ki === 1 ? PURPLE : NAVY, fit: "shrink" });
              T(s, plain(k.l), { x: kx + 0.3, y: y + 0.74, w: kw - 0.5, h: 0.32, fontSize: 12, color: SUB }); });
            y += 1.45;
          }
          var hasC = !pi && sd.chart && sd.chart.labels && sd.chart.labels.length, hasT = sd.table && part.length, hasB = !pi && sd.bullets && sd.bullets.length, h = bottom - y;
          var bullets = function (bx, by, bw, bh) { s.addText(sd.bullets.map(function (b, bi) { return { text: plain(b), options: { bullet: { indent: 16 }, breakLine: bi < sd.bullets.length - 1 } }; }), { isTextBox: true, x: bx, y: by, w: bw, h: bh, fontFace: FONT, fontSize: 14, color: INK, paraSpaceAfter: 10, valign: "top", margin: 0 }); };
          if (hasC && hasT) { chartAt(s, sd.chart, x, y, w * 0.55, h); tableAt(s, { head: sd.table.head, rows: part }, x + w * 0.58, y + 0.1, w * 0.42, 12); }
          else if (hasC) { if (hasB) { chartAt(s, sd.chart, x, y, w * 0.64, h); bullets(x + w * 0.68, y + 0.2, w * 0.32, h - 0.2); } else chartAt(s, sd.chart, x, y, w, h); }
          else if (hasT) { if (hasB && sd.table.head.length <= 4) { tableAt(s, { head: sd.table.head, rows: part }, x, y, w * 0.6, 12); bullets(x + w * 0.65, y + 0.1, w * 0.35, h); } else tableAt(s, { head: sd.table.head, rows: part }, x, y, w, 12); }
          else if (hasB) bullets(x, y + 0.1, w, h);
        });
      });
      var fn = fname(plain(dk.title).replace(/[.。]\s*$/, ""), "pptx");
      return pres.writeFile({ fileName: fn }).then(function () { return fn; });
    });
  }
  window.AIOUT = { xlsx: xlsx, pptx: pptx };
})();
