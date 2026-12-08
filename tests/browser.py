from pathlib import Path
from playwright.sync_api import sync_playwright, expect
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from threading import Thread
import os
os.chdir(Path(__file__).resolve().parents[1])
class Handler(SimpleHTTPRequestHandler):
    def log_message(self,*args): pass
server=ThreadingHTTPServer(('127.0.0.1',0),Handler)
Thread(target=server.serve_forever,daemon=True).start()
base=f'http://127.0.0.1:{server.server_port}/'
Path('screenshots').mkdir(exist_ok=True)
with sync_playwright() as p:
    browser=p.chromium.launch()
    for w,h in [(1920,1080),(1366,768),(1024,768),(390,844),(844,390)]:
        ctx=browser.new_context(viewport={'width':w,'height':h},permissions=['clipboard-read','clipboard-write'])
        page=ctx.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
        def load(query):
            page.goto(base+query)
            page.locator('#target math').wait_for()
        def check_width():
            assert not page.evaluate('document.documentElement.scrollWidth>innerWidth'),(w,h,'overflow')
            escaped=page.locator('.formula math').evaluate_all("""els=>els.filter(m=>m.getClientRects().length).map(m=>{const a=m.getBoundingClientRect(),b=m.parentElement.getBoundingClientRect();return {text:m.textContent,a:a.toJSON(),b:b.toJSON()}}).filter(({a,b})=>a.left<b.left-1||a.right>b.right+1)""")
            assert not escaped,(w,h,'formula outside its display',escaped)
        def check_studio():
            expect(page.locator('.studio-board #target math')).to_have_count(1)
            expect(page.locator('.studio-board #cards')).to_be_visible()
            expect(page.locator('.teacher-console #next')).to_be_visible()
            expect(page.locator('.studio-board #next')).to_have_count(0)
            check_width()
        def snapshot(label,full=False):
            check_width();page.screenshot(path=f'screenshots/{w}x{h}-{label}.png',full_page=full)
        def query(level,seed,ops):return f'?v=3&seed={seed}&level={level}&difficulty=standard&count=4&mode=classic&ops={ops}'
        def check_card_family(level, required=None):
            # MathML innerText may return mathematical italic Unicode (e.g. 𝑒)
            # rather than the source identifier e. Inspect the visible MathML tokens.
            tokens=page.locator('#cards mi').evaluate_all("(nodes)=>nodes.map(n=>({text:n.textContent,visible:n.getBoundingClientRect().width>0&&n.getBoundingClientRect().height>0}))")
            identifiers={t['text'] for t in tokens if t['visible']}
            allowed={'easy':{'x'},'medium':{'x','sin','cos'},'hard':{'x','sin','cos','e','ln'}}[level]
            assert identifiers<=allowed,(w,h,level,identifiers)
            assert all(t['visible'] for t in tokens),(w,h,level,tokens)
            if level=='medium':assert identifiers & {'sin','cos'},(w,h,level,identifiers,page.url)
            if level=='hard':assert identifiers & {'e','ln'},(w,h,level,identifiers,page.url)
            if required:assert required in identifiers,(w,h,level,required,identifiers)
            return identifiers
        def check_composition_layout(required=False):
            cards=page.locator('.step').filter(has=page.locator('.composition-definitions'))
            if required:assert cards.count()>0,(w,h,'missing composition')
            for card in cards.all():
                definitions=card.locator('.composition-definition math')
                result=card.locator('.composition-result math')
                expect(definitions).to_have_count(2)
                expect(result).to_have_count(1)
                boxes=card.locator('.composition-definition math, .composition-result math').evaluate_all('(els)=>els.map(el=>{const r=el.getBoundingClientRect();return {text:el.textContent,x:r.x,y:r.y,w:r.width,h:r.height}})')
                assert len(boxes)==3 and boxes[0]['text'].startswith('f(x)=') and boxes[1]['text'].startswith('g(x)=') and boxes[2]['text'].startswith('f(g(x))='),(w,h,boxes)
                assert boxes[1]['y']-boxes[0]['y']-boxes[0]['h']>=5 and boxes[2]['y']-boxes[1]['y']-boxes[1]['h']>=5,(w,h,'insufficient vertical separation',boxes)
                cb=card.bounding_box()
                assert all(b['w']>0 and b['h']>0 and b['x']>=cb['x'] and b['x']+b['w']<=cb['x']+cb['width']+1 for b in boxes),(w,h,'clipped formula',boxes)
            check_width()
        load(query('easy',17,'DIMR'));original=page.locator('#target').inner_html()
        expect(page.locator('[data-level=easy]')).to_have_attribute('aria-pressed','true');expect(page.locator('.tile')).to_have_count(4);expect(page.locator('.op')).to_have_count(4);check_card_family('easy')
        page.locator('#project').click();expect(page.locator('#timer-panel')).to_be_hidden();check_studio();snapshot('easy');snapshot('studio-easy-full',True)
        if w>=1000:
            short_target=page.locator('.target').bounding_box()
            board=page.locator('.studio-board').bounding_box()
            console=page.locator('.teacher-console').bounding_box()
            assert short_target['width']<0.7*board['width'],(w,h,'short target frame should be compact')
            assert console['y']+console['height']<=h,(w,h,'teacher controls outside projection')
        page.locator('#timer-toggle').click();expect(page.locator('#timer-panel')).to_be_visible()
        if w>=1000:
            box=page.locator('#timer-panel').bounding_box();assert box['y']+box['height']<=h,(w,h,'clock outside viewport')
        page.locator('#timer-toggle').click();expect(page.locator('#timer-panel')).to_be_hidden()
        page.locator('#hint').click();expect(page.locator('#solution h2')).to_have_text('Hint');page.locator('#step').click();expect(page.locator('.step')).to_have_count(1);page.locator('#full').click();expect(page.locator('#full')).to_be_disabled();page.locator('#hide').click();expect(page.locator('#solution')).to_be_hidden()
        page.locator('[data-level=medium]').click();expect(page.locator('[data-level=medium]')).to_have_attribute('aria-pressed','true');expect(page.locator('.op')).to_have_count(5);check_card_family('medium')
        page.locator('#prev').click();assert page.locator('#target').inner_html()==original
        previous_url=page.url
        page.locator('#next').click();expect(page.locator('[data-level=easy]')).to_have_attribute('aria-pressed','true');assert page.url!=previous_url
        check_card_family('easy')
        page.locator('[data-level=hard]').click();expect(page.locator('[data-level=hard]')).to_have_attribute('aria-pressed','true');check_card_family('hard')
        page.locator('#settings-toggle').click();expect(page.locator('#checks input[value=C]')).to_be_checked();page.locator('#checks input[value=C]').uncheck();page.locator('#apply').click();expect(page.locator('.op')).to_have_count(4)
        page.locator('[data-level=easy]').click();page.locator('#settings-toggle').click();expect(page.locator('#checks input[value=C]')).to_be_disabled();expect(page.locator('#checks input[value=C]')).not_to_be_checked();page.locator('#settings-toggle').click()
        # Both branches of each tier are mandatory, not left to random sampling.
        for level,seed,identifier,label in [('medium',5,'cos','medium-cosine'),('hard',5,'ln','hard-logarithm')]:
            load(query(level,seed,'DIMRC'));check_card_family(level,identifier);page.locator('#project').click();snapshot(label)
        for level,seed,identifier in [('medium',7,'sin'),('hard',15,'e')]:
            load(query(level,seed,'DIMRC'));check_card_family(level,identifier);page.locator('#project').click();snapshot(level);page.locator('#full').click();expect(page.locator('.step').first).to_contain_text('Compose',ignore_case=True);check_composition_layout(required=True);snapshot(level+'-solution',True);page.locator('#hide').click()
        page.locator('#timer-toggle').click();page.locator('#minutes').select_option('60');page.locator('#start').click();page.wait_for_timeout(1150);page.locator('#start').click();assert 0<int(page.locator('#clock').inner_text().split(':')[1])<60;page.locator('#reset').click();expect(page.locator('#clock')).to_have_text('01:00');page.locator('#timer-toggle').click()
        page.bring_to_front();page.locator('#share').click();page.wait_for_function("['Puzzle link copied.', 'Copy this URL from your address bar.'].includes(document.getElementById('status').textContent)")
        if page.locator('#status').inner_text()=='Puzzle link copied.':
            assert page.evaluate('navigator.clipboard.readText()')==page.url
        shared=page.url;target=page.locator('#target').inner_html();page.goto(shared);assert page.locator('#target').inner_html()==target
        page.locator('#settings-toggle').click();page.locator('#difficulty').select_option('challenge');page.locator('#count').select_option('6');page.locator('#mode').select_option('all');page.locator('#checks input[value=A]').check();page.locator('#checks input[value=S]').check();snapshot('settings',True);page.locator('#apply').click();expect(page.locator('.tile')).to_have_count(6);expect(page.locator('.op')).to_have_count(7);page.locator('#full').click();assert page.locator('.step').count()>=6;check_composition_layout();snapshot('advanced',True);page.locator('#hide').click()
        page.locator('#settings-toggle').click();page.locator('#checks input[value=D]').uncheck();page.locator('#checks input[value=I]').uncheck();page.locator('#apply').click();expect(page.locator('#status')).to_contain_text('Choose differentiation or integration');expect(page.locator('#settings')).to_be_visible();page.locator('#settings-toggle').click()
        page.locator('#fullscreen').click();page.wait_for_timeout(150)
        if page.evaluate('!!document.fullscreenElement'):
            page.locator('#fullscreen').click();page.wait_for_timeout(150);assert not page.evaluate('!!document.fullscreenElement')
        else:expect(page.locator('#status')).to_contain_text('unavailable')
        load('?v=2&seed=17&course=AS&family=mixed&difficulty=standard&count=4&mode=classic&ops=DIMR');expect(page.locator('#meta')).to_contain_text('Archived AS');assert 'v=2' in page.url;page.locator('#next').click();expect(page.locator('[data-level=easy]')).to_have_attribute('aria-pressed','true');assert 'v=3' in page.url
        # Exact user-reported example, from a real version-3 seeded puzzle.
        load(query('hard',23,'DIMRC'));page.locator('#project').click();page.locator('#full').click();check_composition_layout(required=True)
        card=page.locator('.step').filter(has=page.locator('.composition-definitions')).first
        tokens=card.locator('.composition-definition math, .composition-result math').evaluate_all('(els)=>els.map(el=>el.textContent)')
        assert tokens==['f(x)=2x','g(x)=ex','f(g(x))=2ex'],(w,h,tokens)
        card.screenshot(path=f'screenshots/{w}x{h}-compose-card.png')
        snapshot('compose-solution',True)
        # New puzzle is a fresh random draw even after going back. Use controlled
        # random seeds to prove duplicate rejection and exact back-navigation.
        load(query('easy',17,'DIMR'))
        def viewed():
            return page.evaluate("""()=>({url:location.search,target:document.querySelector('#target').textContent,cards:[...document.querySelectorAll('#cards math')].map(m=>m.textContent),ops:document.querySelector('#ops').textContent,meta:document.querySelector('#meta').textContent})""")
        a=viewed();expect(page.locator('#prev')).to_be_disabled()
        seeds=page.evaluate("""()=>{
            const engine=window.CountdownLevels,settings=current().settings;
            const signature=p=>JSON.stringify([engine.key(p.target),p.cards.map(c=>engine.key(c.expr)).sort()]);
            const used=new Set([signature(current())]),seeds=[];
            for(let i=18;i<100&&seeds.length<3;i++){const p=engine.generate(i,settings),key=signature(p);if(!used.has(key)){used.add(key);seeds.push(i)}}
            return seeds;
        }""")
        assert len(seeds)==3
        page.evaluate("""seeds=>{
            const original=crypto.getRandomValues;
            window.restoreRandom=()=>{crypto.getRandomValues=original};
            window.randomCalls=0;
            crypto.getRandomValues=arr=>{if(!seeds.length)throw Error('Unexpected random draw');arr[0]=seeds.shift();window.randomCalls++;return arr};
        }""",[seeds[0],seeds[0],seeds[1],seeds[2]])
        page.locator('#next').click();b=viewed();assert b!=a and f'seed={seeds[0]}&' in b['url']
        page.locator('#prev').click();assert viewed()==a;expect(page.locator('#prev')).to_be_disabled()
        page.locator('#next').click();c=viewed();assert c['url']!=b['url'] and f'seed={seeds[1]}&' in c['url'];assert page.evaluate('window.randomCalls')==3
        page.locator('#next').click();d=viewed();assert f'seed={seeds[2]}&' in d['url']
        page.locator('#prev').click();assert viewed()==c
        page.locator('#prev').click();assert viewed()==a;expect(page.locator('#prev')).to_be_disabled()
        page.evaluate('window.restoreRandom()')
        check_width()
        # The same physical board must handle a long target and six-card/seven-operation deal.
        load('?v=3&seed=17&level=hard&difficulty=challenge&count=6&mode=all&ops=DIMRASC')
        page.locator('#project').click();check_studio()
        expect(page.locator('.tile')).to_have_count(6);expect(page.locator('.op')).to_have_count(7)
        if w>=1000:
            assert page.locator('.target').bounding_box()['width']>short_target['width'],(w,h,'target frame did not expand')
        snapshot('studio-six-card',True);page.locator('#full').click();check_composition_layout();snapshot('studio-six-card-working',True)
        page.locator('#hide').click()
        # Exercise a deterministic corpus of long multi-term solutions; the
        # previous mobile failure came from a random Hard all-card deal.
        for seed in range(1,11):
            load(f'?v=3&seed={seed}&level=hard&difficulty=challenge&count=6&mode=all&ops=DIMRASC')
            expect(page.locator('.tile')).to_have_count(6);page.locator('#full').click()
            check_composition_layout()
            page.locator('#hide').click()
        # Optional countdown lifecycle and eight presets on every viewport.
        load(query('easy',17,'DIMR'))
        panel=page.locator('#timer-panel');toggle=page.locator('#timer-toggle');clock=page.locator('#clock');start=page.locator('#start');minutes=page.locator('#minutes');reset=page.locator('#reset');state=page.locator('#timer-state');progress=page.locator('#timer-progress')
        def ready(value):
            expect(panel).to_have_attribute('data-state','ready');expect(state).to_have_text('Ready');expect(start).to_have_text('Start');expect(clock).to_have_text(f'{value//60:02d}:{value%60:02d}');assert progress.evaluate('e=>e.max===e.value')
        expect(panel).to_be_hidden();expect(toggle).to_have_attribute('aria-expanded','false');page.locator('#project').click();toggle.click();expect(panel).to_be_visible();expect(toggle).to_have_attribute('aria-expanded','true');ready(120)
        if w>=1000:
            box=panel.bounding_box();assert box['y']+box['height']<=h,(w,h,'timer panel outside viewport',box)
        assert minutes.locator('option').evaluate_all('(els)=>els.map(e=>+e.value)')==[30,60,120,180,240,300,600,900]
        for seconds in [30,60,120,180,240,300,600,900]:
            minutes.select_option(str(seconds));ready(seconds)
        minutes.select_option('120');snapshot('timer-ready',True)
        page.clock.install();start.click();expect(state).to_have_text('Running');expect(start).to_have_text('Pause');page.clock.fast_forward(27000);snapshot('timer-running',True);start.click();expect(state).to_have_text('Paused');expect(start).to_have_text('Resume');paused=clock.inner_text();assert paused!='02:00';page.clock.fast_forward(5000);expect(clock).to_have_text(paused)
        start.click();expect(state).to_have_text('Running');page.clock.fast_forward(120000);expect(state).to_have_text('Time’s up!');expect(panel).to_have_attribute('data-state','expired');expect(clock).to_have_text('00:00');expect(start).to_have_text('Restart');assert progress.evaluate('e=>e.value')==0;expect(page.locator('#solution')).to_be_hidden();snapshot('timer-expired',True)
        start.click();expect(state).to_have_text('Running');minutes.select_option('30');ready(30);start.click();page.clock.fast_forward(22000);expect(panel).to_have_attribute('data-urgent','true');start.click();reset.click();ready(30)
        start.click();page.clock.fast_forward(3000);toggle.click();expect(panel).to_be_hidden();page.clock.fast_forward(90000);toggle.click();ready(30)
        start.click();page.clock.fast_forward(10000);page.locator('#next').click();ready(30);expect(panel).to_be_visible();page.locator('#prev').click();ready(30)
        page.locator('#full').click();expect(panel).to_be_visible();check_width();page.locator('#hide').click();expect(panel).to_be_visible();toggle.click();expect(panel).to_be_hidden();check_width()
        assert not errors,errors;print(f'PASS {w}x{h}: inherited journeys and optional countdown',flush=True);ctx.close()
    browser.close()
server.shutdown()
