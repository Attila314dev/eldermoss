"""Production build, no renderer handles, debug hooks or direct core calls."""
import json
import re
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


ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "docs" / "screens" / "genesis"
OUT.mkdir(exist_ok=True, parents=True)
server = ThreadingHTTPServer(("127.0.0.1", 0), partial(Quiet, directory=ROOT / "dist-genesis"))
threading.Thread(target=server.serve_forever, daemon=True).start()
url = os.environ.get("GENESIS_URL", f"http://127.0.0.1:{server.server_port}").rstrip("/")
errors = []


def watch(page):
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.on("console", lambda msg: errors.append(msg.text) if msg.type == "error" else None)
    page.set_default_timeout(12000)


def ready(page):
    page.wait_for_selector("body[data-ready=true] canvas")
    expect(page.locator("#save-status")).to_have_attribute("data-state", "saved")
    page.evaluate("document.fonts.ready")
    page.wait_for_timeout(250)


def enter_forest(page):
    expect(page.locator("#region-nav")).to_contain_text("Mohafalva")
    page.locator("#region-exit").click()
    expect(page.locator("#travel-region")).to_be_enabled(timeout=15000)
    with page.expect_navigation(wait_until="load"):
        page.locator("#travel-region").click()
    ready(page)
    expect(page.locator("#region-nav")).to_contain_text("Erdei tisztás")


def snap(page, name):
    assert page.evaluate("document.documentElement.scrollWidth <= window.innerWidth")
    page.screenshot(path=OUT / f"{name}.png", full_page=True)


def check(browser, width, height, full=False, mobile=True):
    context = browser.new_context(viewport={"width": width, "height": height},
        has_touch=mobile, is_mobile=mobile, device_scale_factor=1, accept_downloads=True)
    page = context.new_page()
    watch(page)
    loc = page.locator

    def saved():
        expect(loc("#save-status")).to_have_attribute("data-state", "saved")

    def tap(key):
        if mobile:
            loc("#" + key).tap()
        else:
            loc("#" + key).click()

    def select(key, value):
        loc("#" + key).select_option(value)

    def approach(target):
        tap("objective")
        expect(loc("#name")).to_contain_text(target)
        expect(loc("#feedback")).to_have_text("Válassz hatást!")
        page.wait_for_timeout(340)

    def reaction(subject, effect, expected, strength=20):
        select("target", subject)
        select("effect", effect)
        loc("#strength").fill(str(strength))
        tap("apply")
        expect(loc("#value")).to_contain_text(expected)
        expect(loc("#events li").first).to_contain_text(subject)
        saved()

    try:
        start = time.monotonic()
        page.goto(url + "/")
        ready(page)
        print(width, "ready incl. settle (ms)", round((time.monotonic() - start) * 1000), flush=True)
        snap(page, f"village-{width}")
        enter_forest(page)
        expect(loc("#pos")).to_have_text("8 · 8")
        tap("quest-log")
        loc('[data-quest="trial"]').click()
        expect(loc("#quest-title")).to_have_text("A tisztás próbája")
        snap(page, f"field-{width}")
        if not mobile:
            page.keyboard.press("q")
            expect(loc("#pos")).to_have_text("7 · 8")
            page.wait_for_timeout(360)
            page.keyboard.press("q")
            expect(loc("#feedback")).to_contain_text("Arra nem")
            expect(loc("#pos")).to_have_text("7 · 8")
            page.keyboard.press("ArrowDown")
            expect(loc("#pos")).to_have_text("8 · 9")
            page.wait_for_timeout(300)
            page.keyboard.press("w")
            expect(loc("#pos")).to_have_text("7 · 8")
            page.wait_for_timeout(400)
            page.keyboard.press("Space")
            expect(loc("#name")).to_contain_text("Eira")
            page.keyboard.press("2")
            expect(loc("#value")).to_have_text("80 / 100 HP")
            saved()
            return

        # Actual canvas hit test. The next click lands on the hero only if the camera followed.
        zoom = min(width / 415, height / 740)
        page.touchscreen.tap(width/2 - 96*zoom, height/2 - 86*zoom)
        expect(loc("#name")).to_contain_text("Eira")
        expect(loc("#pos")).to_have_text("7 · 8")
        page.wait_for_timeout(650)
        tap("cast-healing")
        expect(loc("#value")).to_have_text("80 / 100 HP")
        saved()
        snap(page, f"target-{width}")
        page.touchscreen.tap(width/2, height/2 - 32*zoom)
        expect(loc("#name")).to_contain_text("Vándor")
        if not full:
            tap("switch")
            expect(loc("#value")).to_have_text("80 / 100 HP")
            snap(page, f"lab-{width}")
            return

        approach("Eira")
        tap("cast-healing")
        expect(loc("#progress")).to_have_text("1 / 3")
        approach("Élőholt")
        tap("cast-physical")
        tap("cast-physical")
        expect(loc("#progress")).to_have_text("2 / 3")
        approach("Tábortűz")
        for _ in range(4):
            tap("cast-water")
        expect(loc("#progress")).to_have_text("3 / 3")
        expect(loc("#value")).to_have_text("Hő 0")
        saved()
        snap(page, "trial-complete")
        pos = loc("#pos").inner_text()
        page.reload()
        ready(page)
        expect(loc("#pos")).to_have_text(pos)
        expect(loc("#progress")).to_have_text("3 / 3")
        page.evaluate("navigator.serviceWorker.ready.then(() => true)")
        context.set_offline(True)
        page.reload()
        ready(page)
        tap("switch")
        expect(loc("#value")).to_have_text("100 / 100 HP")
        context.set_offline(False)
        snap(page, f"lab-{width}")
        reaction("eira", "physical", "83 / 100", 17)
        reaction("eira", "healing", "94 / 100", 11)
        reaction("echo", "healing", "80 / 100")
        reaction("echo", "physical", "93 / 100", 13)
        reaction("oak", "fire", "Lángol")
        reaction("boulder", "water", "Kő")
        expect(loc("#result")).to_contain_text("Nincs reakció")
        select("template", "campfire")
        tap("spawn")
        expect(loc("#target")).to_have_value("e-1")
        reaction("e-1", "water", "Hő 61", 19)
        expect(loc("#props")).to_contain_text("61")
        tap("save")
        saved()
        with page.expect_download() as downloaded:
            tap("export")
        raw = downloaded.value.path().read_bytes()
        data = json.loads(raw)
        assert data["schema"] == 1 and data["seed"] == 314
        by_id = {e["id"]: e["components"] for e in data["entities"]}
        assert by_id["e-1"]["heat"] == 61 and by_id["oak"]["statuses"] == ["burning"]
        assert by_id["player"]["position"] == dict(zip(["x", "y"], map(int, pos.split(" · "))))
        loc("#seed").fill("0")
        page.once("dialog", lambda dialog: dialog.accept())
        tap("reset")
        expect(loc("#seed-now")).to_have_text("Seed 0")
        expect(loc("#value")).to_have_text("60 / 100 HP")
        saved()

        def upload(blob):
            loc("#file").set_input_files({"name":"world.json","mimeType":"application/json","buffer":blob})

        upload(b'{"schema":999}')
        expect(loc("#data-message")).to_contain_text("Hibás fájl")
        expect(loc("#seed-now")).to_have_text("Seed 0")
        page.once("dialog", lambda dialog: dialog.accept())
        upload(raw)
        expect(loc("#seed-now")).to_have_text("Seed 314")
        saved()
        tap("load")
        expect(loc("#value")).to_have_text("94 / 100 HP")
        select("target", "e-1")
        expect(loc("#value")).to_have_text("Hő 61")
        tap("locale")
        expect(loc("html")).to_have_attribute("lang", "en")
        expect(loc("#apply")).to_have_text("Apply effect")
        tap("locale")
        expect(loc("#apply")).to_have_text("Hatás alkalmazása")

        stale = context.new_page()
        watch(stale)
        stale.goto(url + "/lab/")
        expect(stale.locator("#value")).to_have_text("94 / 100 HP")
        reaction("eira", "physical", "89 / 100", 5)
        stale.locator("#apply").click()
        expect(stale.locator("#save-status")).to_have_attribute("data-state", "conflict")
        stale.close()
        page.reload()
        expect(loc("#value")).to_have_text("89 / 100 HP")
        tap("switch")
        ready(page)
        expect(loc("#pos")).to_have_text(pos)
        expect(loc("#progress")).to_have_text("1 / 3")
        # Corrupt only the ephemeral browser context, then verify the original bytes survived.
        page.evaluate("""async () => {
          const db = await new Promise(resolve => {
            const req = indexedDB.open('eldermoss-genesis')
            req.onsuccess = () => resolve(req.result)
          })
          const tx = db.transaction('worlds', 'readwrite')
          tx.objectStore('worlds').put('broken', 'current')
          await new Promise(resolve => { tx.oncomplete = resolve })
          db.close()
        }""")
        page.reload()
        expect(loc("#save-status")).to_have_attribute("data-state","corrupt")
        page.wait_for_selector("body[data-ready=true] canvas")
        page.keyboard.press("q")
        expect(loc("#pos")).to_have_text("27 · 8")
        page.reload()
        expect(loc("#save-status")).to_have_attribute("data-state","corrupt")
        tap("switch")
        page.once("dialog", lambda dialog: dialog.accept())
        upload(raw)
        expect(loc("#value")).to_have_text("94 / 100 HP")
        saved()
        print("Touch, trial, offline, Lab, saves, EN, conflict and recovery OK", flush=True)
    except Exception:
        snap(page, f"error-{width}")
        print(page.locator("body").inner_text()[:900], errors[:4])
        raise
    finally:
        context.close()



def check_resident_atlas(page):
    page.evaluate("""async () => {
        const img = new Image()
        img.src = '/art/characters.webp'
        await img.decode()
        if (img.naturalWidth !== 960 || img.naturalHeight !== 1120) throw Error('Resident atlas size')
        const ctx = new OffscreenCanvas(960, 1120).getContext('2d')
        ctx.drawImage(img, 0, 0)
        const { data } = ctx.getImageData(0, 0, 960, 1120)
        for (let frame = 0; frame < 25; frame++) {
            const start = (frame % 5) * 192 + Math.floor(frame / 5) * 224 * 960
            const alpha = (x, y) => data[(start + y * 960 + x) * 4 + 3]
            if (alpha(96, 110) !== 255) throw Error('Resident torso missing: ' + frame)
            let solid = 0
            for (let y = 0; y < 224; y++) for (let x = 0; x < 192; x++) {
                const a = alpha(x, y)
                if (!a) continue
                if (x < 2 || x >= 190 || y < 2 || y >= 222) throw Error('Resident padding: ' + frame)
                if (a === 255) { solid++; continue }
                // Antialiasing is confined to the two pixels next to clear background.
                let edge = false
                for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++)
                    if (!alpha(x + i, y + j)) edge = true
                if (!edge) throw Error('Translucent resident ' + frame + ' at ' + x + ',' + y)
            }
            if (solid < 15000) throw Error('Incomplete resident: ' + frame)
        }
    }""")


def quest_flow(browser):
    context = browser.new_context(viewport={"width": 390, "height": 844},
        has_touch=True, is_mobile=True, device_scale_factor=1)
    page = context.new_page()
    watch(page)
    loc = page.locator

    def go():
        loc("#objective").tap()
        if loc("#travel-region").count():
            expect(loc("#travel-region")).to_be_enabled(timeout=15000)
            with page.expect_navigation(wait_until="load"):
                loc("#travel-region").tap()
            ready(page)
            loc("#objective").tap()
        expect(loc("#feedback")).to_have_text(re.compile("Válassz hatást!|Beszélgess vele!"))
        page.wait_for_timeout(350)

    def act(action):
        button = loc('[data-action="' + action + '"]')
        expect(button).to_be_enabled()
        button.tap()

    try:
        page.goto(url + "/")
        ready(page)
        loc("#residents-open").tap()
        expect(loc("[data-resident]")).to_have_count(25)
        expect(loc("[data-resident]:disabled")).to_have_count(0)
        expect(loc(".resident-portrait")).to_have_count(25)
        check_resident_atlas(page)
        snap(page, "residents")
        loc('[data-resident="visitor-kael"]').tap()
        expect(loc("#name")).to_contain_text("Kael")
        expect(loc("#village-talk")).to_be_enabled(timeout=15000)
        loc("#village-talk").tap()
        expect(loc("#roots-story")).to_contain_text("A tisztáson csendben járj")
        enter_forest(page)
        expect(loc("#quest-title")).to_have_text("A gyökerek titka")
        expect(loc("#progress")).to_have_text("0 / 7")
        go()
        loc("#cast-healing").tap()
        loc("#cast-healing").tap()
        go()
        act("speak")
        for _ in range(3):
            go()
            act("gather")
        go()
        expect(loc("#name")).to_contain_text("Bram")
        loc("#station-open").tap()
        expect(loc('[data-recipe="stone-knife"]')).to_be_disabled()
        loc('[data-recipe="lantern"]').tap()
        expect(loc("#economy-result")).to_have_text("Elkészült!")
        loc("#economy-dialog form button").tap()
        expect(loc("#progress")).to_have_text("5 / 7")
        go()
        loc("#cast-physical").tap()
        loc("#cast-physical").tap()
        go()
        act("seal")
        expect(loc("#progress")).to_have_text("7 / 7")
        expect(loc("#save-status")).to_have_attribute("data-state", "saved")
        loc("#quest-log").tap()
        expect(loc("#quest-list")).to_contain_text("A gyökerek titka · 7/7")
        roots = loc('details[data-quest-id="roots"]')
        expect(roots).not_to_have_attribute("open", "")
        expect(roots.locator("ul")).not_to_be_visible()
        roots.locator("summary").tap()
        expect(roots.locator("ul")).to_be_visible()
        roots.locator("summary").tap()
        expect(roots.locator("ul")).not_to_be_visible()
        expect(loc('details[data-quest-id="garden"] ul')).to_be_visible()
        loc('[data-quest="garden"]').click()
        expect(loc("#quest-title")).to_have_text("Anna kertje")
        go()
        act("forage")
        go()
        expect(loc("#name")).to_contain_text("Anna")
        loc("#station-open").tap()
        expect(loc(".farm-grid section")).to_have_count(4)
        loc('[data-plot="0"] [data-crop="herb"]').tap()
        expect(loc('[data-harvest="0"]')).to_be_disabled()
        # Use actual time: a frozen Date can interfere with Phaser timing after navigation.
        expect(loc('[data-harvest="0"]')).to_be_enabled(timeout=52000)
        loc('[data-harvest="0"]').tap()
        expect(loc("#economy-result")).to_have_text("Leszüretelve!")
        loc("#economy-dialog form button").tap()
        loc("#inventory-open").tap()
        expect(loc('[data-stack="herb"] strong')).to_have_text("×3")
        loc("#economy-dialog form button").tap()
        expect(loc("#progress")).to_have_text("3 / 3")
        expect(loc("#save-status")).to_have_attribute("data-state", "saved")
        page.reload()
        ready(page)
        expect(loc("#quest-title")).to_have_text("Anna kertje")
        expect(loc("#progress")).to_have_text("3 / 3")
        loc("#profession-open").tap()
        expect(loc('[data-profession="woodcutting"]')).to_contain_text("20 / 50 XP")
        expect(loc('[data-profession="crafting"]')).to_contain_text("Szint 2")
        expect(loc('[data-profession="farming"]')).to_contain_text("Szint 2")
        expect(loc('[data-material="herb"] span')).to_have_text("3")
        loc("#profession-dialog form button").tap()
        loc("#quest-log").tap()
        expect(loc("#quest-list")).to_contain_text("A gyökerek titka · 7/7")
        expect(loc('details[data-quest-id="roots"] ul')).not_to_be_visible()
        expect(loc('details[data-quest-id="garden"] ul')).not_to_be_visible()
        snap(page, "quest-journal")
        loc("#quest-journal form button").tap()
        enter_forest(page)
        loc("#region-exit").tap()
        expect(loc("#travel-region")).to_be_enabled(timeout=15000)
        with page.expect_navigation(wait_until="load"):
            loc("#travel-region").tap()
        ready(page)
        expect(loc("#region-nav")).to_contain_text("Mohafalva")
        expect(loc("#progress")).to_have_text("3 / 3")
        snap(page, "village-return")
        print("Quest journal, guidance, crafting, completion and reload OK", flush=True)
    finally:
        context.close()

try:
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.environ.get("CHROMIUM_BIN") or None, headless=True)
        print("Chromium", browser.version)
        quest_flow(browser)
        check(browser, 390, 844, True)
        check(browser, 360, 700)
        check(browser, 430, 932)
        check(browser, 1280, 800, mobile=False)
        browser.close()
        assert not errors, errors[:5]
        print("All viewports passed. Console and page errors: 0")
finally:
    server.shutdown()
