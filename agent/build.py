# agent/nb_agent.py · console.html 을 고친 뒤 실행 → version.json (버전 + 지문) 갱신. 런처(exe)는 이 파일을 보고 새 코드를 받음
import hashlib, json, pathlib, re
d = pathlib.Path(__file__).parent
ver = re.search(r'^VER = "([^"]+)"', (d / "nb_agent.py").read_text("utf-8"), re.M).group(1)
files = {f: hashlib.sha256((d / f).read_bytes()).hexdigest() for f in ("nb_agent.py", "console.html", "launcher.pyw", "erp_agent.ico")}
(d / "version.json").write_text(json.dumps({"ver": ver, "files": files}, ensure_ascii=False, indent=1), "utf-8")
print(ver)
