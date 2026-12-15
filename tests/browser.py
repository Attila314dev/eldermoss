"""Exercise the shipped client via touch, with no development cheats or game API."""
import os
import threading
import time
from functools import partial
from pathlib import Path
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from playwright.sync_api import sync_playwright, expect

class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *_):
        pass

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "docs" / "screens"
OUT.mkdir(exist_ok=True, parents=True)
server = ThreadingHTTPServer(("127.0.0.1", 0), partial(Quiet, directory=ROOT/"dist"))
threading.Thread(target=server.serve_forever, daemon=True).start()
errors=[]
url = f"http://127.0.0.1:{server.server_port}"

def check(browser, width, height, full=False, standalone=False):
    context=browser.new_context(viewport={"width":width,"height":height}, has_touch=True, is_mobile=True, device_scale_factor=1,accept_downloads=True)
    page=context.new_page()
    page.on("pageerror",lambda e: errors.append(str(e)))
    page.set_default_timeout(10000)
    def action(key):
        return page.locator(f'button[data-a="{key}"]:visible').first
    def tap(key):
        action(key).tap()
    def snap(key):
        page.wait_for_timeout(160)
        page.screenshot(path=OUT/f"{key}-{width}.png")
        assert page.evaluate('document.documentElement.scrollWidth <= window.innerWidth')
        assert not page.locator("#warning").is_visible()
    def quest(q):
        expect(action("track")).to_contain_text(q,timeout=14000)
    def combat():
        expect(action("flee")).to_be_visible(timeout=12000)
        deadline=time.monotonic()+34
        page.wait_for_timeout(200)
        while action("flee").is_visible() and time.monotonic()<deadline:
            if page.locator(".alert").is_visible() and action("dash").is_enabled():
                try: action("dash").tap(timeout=400)
                except Exception: pass
            page.wait_for_timeout(170)
        assert not action("flee").is_visible()
        assert not page.locator("#warning").is_visible()
    try:
        if standalone:
            context.set_offline(True)
            page.goto((ROOT/"standalone"/"Eldermoss.html").as_uri())
        else:
            page.goto(url)
        expect(action("play")).to_be_enabled()
        snap("title")
        if standalone: tap("lang")
        tap("play")
        tap("intro")
        snap("forest")
        tap("track")
        tap("answer-1")
        tap("track")
        page.wait_for_timeout(1150)
        tap("track")
        tap("feed-0")
        snap("pet")
        tap("close")
        quest("Malomszeg" if not standalone else "Mill pins")
        tap("craft")
        snap("craft")
        tap("close")
        tap("settings")
        tap("assist")
        with page.expect_download() as info:
            tap("export")
        exported=info.value.path()
        assert exported.stat().st_size>500
        page.locator("#import").set_input_files(exported)
        tap("replace")
        quest("Malomszeg" if not standalone else "Mill pins")
        if standalone:
            print("Offline HTML in English passed")
            return
        page.evaluate("navigator.serviceWorker.ready.then(() => true)")
        context.set_offline(True)
        page.reload()
        tap("play")
        quest("Malomszeg")
        context.set_offline(False)
        if not full:
            print(f"{width} touch, import, persistence and offline reload passed")
            return
        tap("map")
        tap("run")
        tap("startRun")
        tap("fork-0")
        snap("branch")
        tap("close")
        page.wait_for_timeout(300)
        page.reload()
        tap("play")
        tap("map")
        tap("run")
        expect(page.locator("#sheet h2").first).to_contain_text("1/7")
        tap("bank")
        for key in ["wood","wood","ore"]:
            tap("bag")
            tap("seek-"+key)
            page.wait_for_timeout(2700)
        tap("craft")
        tap("make-pin")
        tap("close")
        quest("kaput")
        tap("track")
        quest("kristályt")
        snap("mill")
        tap("track")
        expect(page.locator("#sheet")).to_be_visible()
        tap("close")
        quest("0/2")
        tap("track")
        combat()
        quest("1/2")
        tap("track")
        combat()
        quest("0/3")
        tap("track")
        expect(action("tap-0")).to_be_visible()
        snap("sluice")
        for taps in [[0,2],[1],[0,1,2]]:
            for lever in taps:
                tap("tap-"+str(lever))
        quest("Gyökérőr")
        tap("track")
        expect(action("flee")).to_be_visible()
        snap("boss")
        combat()
        quest("visszaáramlást")
        tap("track")
        expect(action("next")).to_be_visible()
        snap("reward")
        tap("next")
        quest("Corvin")
        page.wait_for_timeout(350)
        page.reload()
        tap("play")
        quest("Corvin")
        snap("chapter2")
        tap("settings")
        tap("title")
        tap("slots")
        tap("slot-1")
        expect(action("intro")).to_be_visible()
        print("Mill restored, chapter 2 persisted, clean second slot")
    except Exception:
        page.screenshot(path=OUT/f"error-{width}.png")
        print(page.locator("body").inner_text()[:1000])
        raise
    finally:
        context.close()

try:
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=os.environ.get("CHROMIUM_BIN") or None,headless=True)
        check(browser,390,844,True)
        check(browser,360,700)
        check(browser,430,932)
        check(browser,392,852,standalone=True)
        browser.close()
        assert not errors,errors[:5]
finally:
    server.shutdown()

