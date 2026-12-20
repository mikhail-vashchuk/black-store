"""Превью посилань: окрема картинка 1200×630 для кожного телефону + головна."""
import asyncio, base64, json, os, subprocess
from playwright.async_api import async_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'og'); os.makedirs(OUT, exist_ok=True)
F = os.path.join(ROOT, 'node_modules', '@fontsource-variable', 'montserrat', 'files')
FF = ''.join('@font-face{font-family:M;font-weight:100 900;src:url(data:font/woff2;base64,%s)}' % base64.b64encode(open(os.path.join(F, f), 'rb').read()).decode()
             for f in ['montserrat-cyrillic-wght-normal.woff2', 'montserrat-latin-wght-normal.woff2'])
units = json.load(open(os.path.join(ROOT, 'data', 'units.json')))
rate = units['rate']['usd_uah']
info = json.loads(subprocess.check_output(['node', '-e', '''
const BS=require('./src/core.js');const U=require('./data/units.json');const I=require('./data/i18n.json');
const R=BS.make({lang:'uk',rate:U.rate.usd_uah,rateDefault:U.rate.usd_uah,rateLabels:{},today:U.today,fresh_days:U.fresh_days,i18n:I,units:U.units,sold:[],repair:{models:[],services:{}},mode:'site',base:'/',siteUrl:''});
console.log(JSON.stringify(U.units.filter(u=>u.post).map(u=>({post:u.post,slug:R.slug(u),tint:R.tint(u)}))))'''], cwd=ROOT))
meta = {i['post']: i for i in info}
# знак BLACK STORE: монограма BS (brand/mono.json) — срібло й мідь
MONO = json.load(open(os.path.join(ROOT, 'brand', 'mono.json')))
MARK = '''<svg class="mk" viewBox="0 0 1000 1000"><defs>
<linearGradient id="v" x1="0" y1="0" x2=".32" y2="1"><stop offset="0" stop-color="#FBFBFB"/><stop offset=".42" stop-color="#CFCFCF"/><stop offset=".72" stop-color="#8A8A8A"/><stop offset="1" stop-color="#D4D4D4"/></linearGradient>
<linearGradient id="c" x1="0" y1="0" x2=".28" y2="1"><stop offset="0" stop-color="#F4D0B5"/><stop offset=".5" stop-color="#C98A62"/><stop offset="1" stop-color="#9A5F3F"/></linearGradient>
<linearGradient id="r" x1="0" y1=".2" x2="1" y2=".6"><stop offset="0" stop-color="#EFEFEF"/><stop offset=".5" stop-color="#C9BDB4"/><stop offset="1" stop-color="#CB8C64"/></linearGradient>
<linearGradient id="f" x1="0" y1="0" x2="0" y2="1"><stop offset=".6" stop-color="#fff"/><stop offset=".94" stop-color="#fff" stop-opacity="0"/></linearGradient>
<mask id="m" maskUnits="userSpaceOnUse" x="0" y="0" width="1000" height="1000"><rect width="1000" height="1000" fill="url(#f)"/></mask>
<mask id="k" maskUnits="userSpaceOnUse" x="0" y="0" width="1000" height="1000"><rect width="1000" height="1000" fill="#fff"/><path d="%s" stroke="#000" stroke-width="26"/><rect x="440" y="420" width="220" height="140" fill="#fff"/></mask><clipPath id="z"><rect x="440" y="420" width="220" height="140" fill="#fff"/></clipPath><mask id="q" maskUnits="userSpaceOnUse" x="0" y="0" width="1000" height="1000"><rect width="1000" height="1000" fill="#fff"/><g clip-path="url(#z)"><path d="%s" stroke="#000" stroke-width="26"/></g></mask></defs>
<path d="%s" fill="none" stroke="url(#r)" stroke-width="16" stroke-linecap="round" mask="url(#m)"/><path d="%s" fill="url(#v)" mask="url(#k)"/><path d="%s" fill="url(#c)" mask="url(#q)"/></svg>''' % (MONO['S'], MONO['B'], MONO['ring'], MONO['B'], MONO['S'])

def money(n): return '{:,}'.format(n).replace(',', '&nbsp;') + '&nbsp;грн'
def uah(usd): return round(usd * rate / 10) * 10

def tag(u):
    bw = 13.6 * (u.get('battery') or 0) / 100
    old = '<s>%s</s>' % money(uah(u['old_usd'])) if u.get('old_usd') else ''
    return f'''<div class="tag"><div class="tt"><span>iPhone</span><i></i></div><div class="tm">{u['model'].replace('iPhone ', '')}</div>
<div class="tr"><span class="bat"><svg viewBox="0 0 20 10"><rect x=".6" y=".6" width="16.8" height="8.8" rx="2" fill="none" stroke="#0A0A0A" stroke-width="1.2"/><rect x="18" y="3.2" width="1.6" height="3.6" rx=".6" fill="#0A0A0A"/><rect x="2.2" y="2.2" height="5.6" rx=".8" width="{bw:.1f}" fill="#0A0A0A"/></svg><b>{u.get('battery') or ''}%</b></span><span>{u.get('memory') or ''} GB</span></div>
<div class="tp">{old}<strong>{money(uah(u['price_usd']))}</strong></div></div>'''

CSS = FF + '''*{box-sizing:border-box}body{margin:0;width:1200px;height:630px;background:#000;color:#F4F4F1;font-family:M;position:relative;overflow:hidden}
.glow{position:absolute;inset:0;background:radial-gradient(60% 80% at 25% 40%,var(--t),transparent 70%);opacity:.35}
.ph{position:absolute;left:70px;top:50px;width:424px;height:530px;border-radius:22px;overflow:hidden;box-shadow:0 40px 60px -30px rgba(0,0,0,.8)}
.ph img{width:100%;height:100%;object-fit:cover}
.fr{position:absolute;left:58px;top:38px;width:448px;height:554px;border:1.5px solid rgba(255,255,255,.5)}
.tag{position:absolute;left:330px;top:370px;width:330px;background:#fff;color:#0A0A0A;border-radius:10px;padding:16px 20px 17px;box-shadow:0 20px 40px rgba(0,0,0,.55);line-height:1.15;transform:rotate(-2deg)}
.tt{display:flex;justify-content:space-between;font-size:15px;color:#555;font-weight:560}.tt i{width:22px;height:14px;background:linear-gradient(#0057B7 50%,#FFD700 50%);border-radius:2px}
.tm{font-size:28px;font-weight:740;margin-top:3px}.tr{display:flex;gap:16px;align-items:center;font-size:19px;font-weight:620;margin-top:7px}.bat{display:flex;align-items:center;gap:6px}.bat svg{width:34px;height:17px}
.tp{display:flex;flex-direction:column;align-items:flex-end}.tp s{font-size:16px;color:#777}.tp strong{font-size:34px;font-weight:780}
.r{position:absolute;left:720px;top:72px;right:60px}
.logo{display:flex;align-items:center;gap:16px}.mk{width:76px;height:76px}
.wm{display:flex;gap:.34em;font-size:20px;font-weight:300;letter-spacing:.34em;line-height:1}.wm span{-webkit-background-clip:text;background-clip:text;color:transparent}
.wm .b{background-image:linear-gradient(172deg,#FAFAFA 15%,#B4B4B4 62%,#E4E4E4)}.wm .s{background-image:linear-gradient(172deg,#F4D0B5 12%,#C98A62 58%,#E3AE8A)}
.sub{margin-top:9px;font-size:9px;letter-spacing:.5em;color:#97968F;display:flex;align-items:center;gap:10px}.sub:before,.sub:after{content:"";width:26px;height:1px;background:currentColor;opacity:.7}
h1{margin:70px 0 0;font-size:52px;line-height:1.04;letter-spacing:-.03em;font-weight:740}
.m{margin-top:14px;font-size:22px;color:#B8B7B0;font-weight:520}
.city{position:absolute;left:720px;bottom:64px;font-size:19px;color:#97968F;font-weight:560}
'''

def page(u, img):
    color = (', ' + u['color']) if u.get('color') else ''
    mem = ('%s&nbsp;GB' % u['memory']) if u.get('memory') else ''
    return f'''<html><head><style>{CSS}</style></head><body style="--t:{meta[u['post']]['tint']}"><div class="glow"></div>
<div class="fr"></div><div class="ph"><img src="{img}"></div>{tag(u)}
<div class="r"><div class="logo">{MARK}<div><div class="wm"><span class="b">BLACK</span><span class="s">STORE</span></div><div class="sub">SERVICE</div></div></div>
<h1>{u['model']}</h1><div class="m">{mem}{color}</div></div>
<div class="city">Маріупольська, 47, Миколаїв</div></body></html>'''

async def main():
    async with async_playwright() as p:
        kw = {'executable_path': os.environ['CHROME_PATH']} if os.environ.get('CHROME_PATH') else {}
        b = await p.chromium.launch(args=['--no-sandbox'], **kw)
        pg = await b.new_page(viewport={'width': 1200, 'height': 630})
        todo = [u for u in units['units'] if not u.get('noimg') and os.path.exists(os.path.join(ROOT, 'img', 'u-%d.webp' % u['post'])) and not os.path.exists(os.path.join(OUT, meta[u['post']]['slug'] + '.jpg'))]
        print('нових превʼю:', len(todo))
        for u in todo:
            imgp = os.path.join(ROOT, 'img', 'u-%d.webp' % u['post'])
            img = 'data:image/webp;base64,' + base64.b64encode(open(imgp, 'rb').read()).decode()
            await pg.set_content(page(u, img)); await pg.wait_for_timeout(120)
            await pg.screenshot(path=os.path.join(OUT, meta[u['post']]['slug'] + '.jpg'), type='jpeg', quality=82)
        await b.close()

asyncio.run(main())
