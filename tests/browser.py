from pathlib import Path
from playwright.sync_api import sync_playwright
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from threading import Thread
import os
os.chdir(Path(__file__).resolve().parents[1])
class Handler(SimpleHTTPRequestHandler):
    def log_message(self, *args): pass
server = ThreadingHTTPServer(('127.0.0.1', 0), Handler)
Thread(target=server.serve_forever, daemon=True).start()
url = f'http://127.0.0.1:{server.server_port}/?v=2&seed=17&course=AS&family=mixed&difficulty=standard&count=4&mode=classic&ops=DIMR'
Path('screenshots').mkdir(exist_ok=True)
with sync_playwright() as p:
    browser = p.chromium.launch()
    for w,h in [(1920,1080),(1366,768),(1024,768),(390,844),(844,390)]:
        ctx = browser.new_context(viewport={'width':w,'height':h},permissions=['clipboard-read','clipboard-write'])
        page = ctx.new_page()
        errors = []
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.goto(url)
        page.locator('#target math').wait_for()
        original = page.locator('#target').inner_html()
        assert page.locator('.tile').count() == 4
        assert page.locator('#solution').is_hidden()
        page.locator('#project').click()
        assert page.locator('#project').get_attribute('aria-pressed') == 'true'
        page.screenshot(path=f'screenshots/{w}x{h}-puzzle.png')
        assert not page.evaluate('document.documentElement.scrollWidth>innerWidth')
        if w >= 1000:
            box=page.locator('#clock').bounding_box()
            assert box['y']+box['height'] <= h
        page.locator('#hint').click()
        assert page.locator('#solution h2').inner_text() == 'Hint'
        page.locator('#step').click()
        assert page.locator('.step').count() == 1
        page.locator('#full').click()
        assert page.locator('.step').count() >= 2
        page.screenshot(path=f'screenshots/{w}x{h}-solution.png',full_page=True)
        page.locator('#hide').click()
        assert page.locator('#solution').is_hidden()
        page.locator('#minutes').select_option('60')
        page.locator('#start').click()
        page.wait_for_timeout(1150)
        page.locator('#start').click()
        assert 0 < int(page.locator('#clock').inner_text().split(':')[1]) < 60
        page.locator('#reset').click()
        assert page.locator('#clock').inner_text() == '01:00'
        page.bring_to_front()
        page.locator('#share').click()
        page.wait_for_function("['Puzzle link copied.', 'Copy this URL from your address bar.'].includes(document.getElementById('status').textContent)")
        if page.locator('#status').inner_text() == 'Puzzle link copied.':
            assert page.evaluate('navigator.clipboard.readText()') == page.url
        else:
            print(f'Clipboard unavailable in browser; address-bar fallback verified at {w}x{h}')
        shared = page.url
        page.locator('#next').click()
        page.locator('#prev').click()
        assert page.locator('#target').inner_html() == original
        page.locator('#next').click()
        assert page.locator('#meta').inner_text().startswith('Puzzle 2')
        page.goto(shared)
        assert page.locator('#target').inner_html() == original
        page.locator('#settings-toggle').click()
        assert page.locator('#family option[value=exponential]').evaluate('(o)=>o.disabled')
        page.locator('#course').select_option('AL')
        assert not page.locator('#family option[value=exponential]').evaluate('(o)=>o.disabled')
        page.locator('#family').select_option('trigonometric')
        page.locator('#difficulty').select_option('challenge')
        page.locator('#count').select_option('6')
        page.locator('#mode').select_option('all')
        for op in ['A','S','C']:
            page.locator(f'#checks input[value={op}]').check()
        page.screenshot(path=f'screenshots/{w}x{h}-settings.png',full_page=True)
        page.locator('#apply').click()
        assert page.locator('#settings').is_hidden(), page.locator('#status').inner_text()
        assert page.locator('.tile').count() == 6
        assert page.locator('.op').count() == 7
        page.locator('#full').click()
        assert page.locator('.step').count() >= 6
        assert not page.evaluate('document.documentElement.scrollWidth>innerWidth')
        page.screenshot(path=f'screenshots/{w}x{h}-advanced.png',full_page=True)
        page.locator('#hide').click()
        page.locator('#settings-toggle').click()
        page.locator('#checks input[value=D]').uncheck()
        page.locator('#checks input[value=I]').uncheck()
        page.locator('#apply').click()
        assert 'Choose differentiation or integration' in page.locator('#status').inner_text()
        assert page.locator('#settings').is_visible()
        page.locator('#settings-toggle').click()
        page.locator('#fullscreen').click()
        page.wait_for_timeout(200)
        if page.evaluate('!!document.fullscreenElement'):
            page.locator('#fullscreen').click()
            page.wait_for_timeout(200)
            assert not page.evaluate('!!document.fullscreenElement')
        else:
            assert 'unavailable' in page.locator('#status').inner_text()
        assert not errors, errors
        print(f'PASS {w}x{h}')
        ctx.close()
    browser.close()
server.shutdown()
