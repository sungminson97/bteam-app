# ext/src/hub_core.js 하나로 → ext/hub.js(GitHub에서 받아 쓰는 최신본) · nb-auto/hub_local.js(GitHub이 안 될 때 확장 안 예비본) 만듦
import pathlib
d = pathlib.Path(__file__).parent
core = (d / "src/hub_core.js").read_text(encoding="utf-8")
(d / "hub.js").write_text(core, encoding="utf-8")
(d / "nb-auto/hub_local.js").write_text("// 예비본: GitHub의 최신 hub.js를 못 받을 때만 실행됨\nwindow.__nbLocalHub = function () {\n" + core + "\n};\n", encoding="utf-8")
print("built")
