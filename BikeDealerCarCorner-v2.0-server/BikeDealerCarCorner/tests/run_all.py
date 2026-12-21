"""Runs the automated browser tests.

    python tests/run_all.py            -> the single-file version (standalone/index-offline.html), no server
    python tests/run_all.py --server   -> the hosted version: a fresh temporary server is started for each test file
    python tests/run_all.py --server t_reports.py   -> just one test file

Needs: Python 3 with `pip install playwright openpyxl` and `python -m playwright install chromium`,
Node.js 22.13+ for --server, and the campaign workbook (set BDCC_WORKBOOK or copy it to tests/workbook.xlsx).
Screenshots and exported files go to tests/output*/ — they contain workbook data, so don't share that folder.
"""
import os, subprocess, sys, pathlib, socket, time, urllib.request, tempfile, shutil
HERE = pathlib.Path(__file__).resolve().parent
ROOT = HERE.parent
server_mode = "--server" in sys.argv
picked = [a for a in sys.argv[1:] if a.endswith(".py")]
OUT = HERE / ("output-server" if server_mode else "output"); OUT.mkdir(exist_ok=True)
tests = ["t_clean_start.py", "t_lead_management.py", "t_lead_search.py", "t_daily_verification.py", "t_settings.py",
         "t_remind_rm.py", "t_clear_notifications.py", "t_reports.py", "t_availability.py", "t_wording.py"]
if server_mode: tests = [t for t in tests if t != "t_clean_start.py"] + ["t_server_security.py", "t_multiuser.py"]
if picked: tests = picked

def free_port():
    s = socket.socket(); s.bind(("127.0.0.1", 0)); p = s.getsockname()[1]; s.close(); return p

summary = []
for t in tests:
    print(f"\n=== {t}", flush=True)
    env = dict(os.environ); proc = None; tmp = None
    if server_mode:
        port = free_port(); tmp = tempfile.mkdtemp(prefix="bdcc-test-")
        proc = subprocess.Popen(["node", str(HERE / "test-server.js"), str(port), tmp], stdout=subprocess.PIPE, stderr=subprocess.STDOUT)
        url = f"http://127.0.0.1:{port}/"
        for _ in range(100):
            try: urllib.request.urlopen(url + "api/health", timeout=1); break
            except Exception: time.sleep(0.1)
        env["BDCC_SERVER_URL"] = url
    else:
        url = (ROOT / "standalone" / "index-offline.html").as_uri()
    r = subprocess.run([sys.executable, str(HERE / t), url], cwd=OUT, capture_output=True, text=True, env=env)
    if proc:
        proc.terminate(); proc.wait(timeout=10); shutil.rmtree(tmp, ignore_errors=True)
    lines = [l for l in (r.stdout + r.stderr).splitlines() if l.startswith(("PASS", "FAIL", "ERRORS", "Traceback")) or "passed" in l or "Error" in l]
    print("\n".join(lines), flush=True)
    summary.append((t, r.returncode == 0 and not any(l.startswith("FAIL") for l in lines) and any("passed" in l or l.startswith("ERRORS none") for l in lines)))
print("\n=== Summary"); [print(("OK    " if ok else "CHECK ") + t) for t, ok in summary]
