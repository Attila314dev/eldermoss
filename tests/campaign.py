"""Fast, full campaign regression via visible DOM controls. Only the clock is virtual."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import os
from pathlib import Path
from threading import Thread
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
SCRIPT = (ROOT / "tests" / "drive-campaign.js").read_text(encoding="utf-8").strip().rstrip(";")


class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *_):
        pass


def run(browser, url):
    errors = []
    page = browser.new_page(viewport={"width": 390, "height": 844}, has_touch=True, is_mobile=True)
    page.on("console", lambda message: print(message.text, flush=True))
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.add_init_script("""
        let time=Date.now(), tickTime=1, calls=[];
        Date.now=()=>time;
        window.requestAnimationFrame=cb=>calls.push(cb)
        window.advanceTime=(n=1)=>{
            for(let i=0;i<n;i++){
                time+=75; tickTime+=75;
                const queue=calls; calls=[];
                for(const f of queue) f(tickTime)
            }
        }
    """)
    page.goto(url)
    page.wait_for_function('document.querySelector("[data-a=play]:enabled")!==null', polling=80)
    result = page.evaluate(SCRIPT)
    assert "Gondozd a kertet" in result, result
    page.wait_for_timeout(1200)
    assert not page.locator("#warning").is_visible()
    assert not errors, errors[:2]
    screenshot = ROOT / "docs" / "screens" / "epilogue.png"
    screenshot.parent.mkdir(parents=True, exist_ok=True)
    page.screenshot(path=screenshot)
    print("All six gates restored. Free play reached and party returned to the village.")


with ThreadingHTTPServer(("127.0.0.1", 0), partial(Quiet, directory=str(ROOT / "dist"))) as server:
    Thread(target=server.serve_forever, daemon=True).start()
    try:
        with sync_playwright() as pw:
            browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM_BIN") or None)
            run(browser, f"http://127.0.0.1:{server.server_port}")
            browser.close()
    finally:
        server.shutdown()
