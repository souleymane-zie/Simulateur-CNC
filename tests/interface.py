"""Essais dans un vrai navigateur. Prérequis : pip install playwright && playwright install chromium
Lancer depuis la racine : node build.js && python3 tests/interface.py . Les captures vont dans tests/captures/."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright
R=Path(__file__).resolve().parent.parent; d=str(R/'tests'/'captures')+'/'; os.makedirs(d,exist_ok=True)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=os.environ.get('CHROME'),args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    pg=b.new_page(viewport={'width':390,'height':844}); err=[]
    pg.on('pageerror',lambda e:err.append(str(e))); pg.on('console',lambda m:m.type=='error' and err.append(m.text))
    pg.route('**/fonts.g*/**',lambda r:r.abort())
    pg.goto((R/'dist'/'index.html').as_uri()); pg.wait_for_timeout(800)
    def run(frac=None):
        pg.evaluate("document.querySelector('#vit [data-v=\"0\"]').click();document.getElementById('go').click()")
        pg.wait_for_function("!['marche'].includes(__sim.R.etat)" if not frac else f"__sim.R.etat!='marche'||__sim.R.i>__sim.R.ev.length*{frac}",timeout=60000)
        if frac: pg.evaluate("document.getElementById('hold').click()")
        pg.wait_for_timeout(300)
        return pg.evaluate("[__sim.R.etat,__sim.R.alarm]")
    print(run(.3)); pg.screenshot(path=d+'m1.png')
    pg.evaluate("document.querySelector('#vit [data-v=\"20\"]').click();document.getElementById('raz').click();document.getElementById('go').click()"); pg.wait_for_function('__sim.R.i>45');pg.screenshot(path=d+'m1.png');pg.evaluate("document.querySelector('#vit [data-v=\"0\"]').click()"); pg.wait_for_function("__sim.R.etat!='marche'",timeout=60000)
    print(pg.evaluate("__sim.R.etat"))
    pg.evaluate("document.querySelector('[data-p=cote]').click()"); pg.wait_for_timeout(200); pg.screenshot(path=d+'m2.png',full_page=True)
    print('largeur',pg.evaluate("document.documentElement.scrollWidth"))
    for q in ('ofs','brut','pos','msg','code'):
        pg.evaluate(f"document.querySelector('[data-p={q}]').click()"); print(q,pg.evaluate("[...document.querySelectorAll('#ecran *')].filter(e=>e.getBoundingClientRect().right>391).length"))
    pg.evaluate("document.querySelector('[data-p=ofs]').click()"); pg.screenshot(path=d+'m3.png',full_page=True)
    # MDI puis JOG puis alarme
    pg.evaluate("document.getElementById('raz').click();document.querySelector('[data-v=mdi]').click();document.getElementById('mdi').value='T0202 S500 M03 G00 X60. Z5.';document.getElementById('go').click()"); pg.wait_for_timeout(600)
    print('MDI',pg.evaluate("[__sim.R.etat,__sim.R.pos,__sim.R.st.sdir,__sim.R.tool.n]"))
    pg.evaluate("document.querySelector('[data-v=jog]').click();document.querySelector('[data-k=\"2\"][data-s=\"-1\"]').click()"); print('JOG',pg.evaluate("__sim.R.pos"))
    pg.evaluate("document.querySelector('[data-v=auto]').click()")
    pg.set_viewport_size({'width':1280,'height':800})
    for m,o in (('tour',1),('fraise',0),('fraise',1),('fraise',2),('coupe',0)):
        pg.evaluate(f"document.querySelector('[data-m={m}]').click();document.querySelector('[data-p=prog]').click();var l=document.getElementById('liste');l.value='e{o}';l.onchange({{target:l}})");
        if m=='fraise' and o==1: pg.evaluate("document.querySelector('[data-p=gsk]').click()")
        print(m,o,run()); pg.screenshot(path=f'{d}d-{m}{o}.png')
    print('erreurs',err); b.close()
