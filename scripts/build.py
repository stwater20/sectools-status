"""Build independent, linkable pages with one set of versioned local assets."""
import base64
import hashlib
import json
from pathlib import Path
import re
import shutil
from landscape import panorama
from pages import PAGES, faq, guide, metadata

src = Path('web')
dest = Path('_site')
dest.mkdir(exist_ok=True)
for item in src.iterdir():
    if item.is_file() and not item.is_symlink() and item.name != 'index.html':
        shutil.copyfile(item, dest/item.name)

template = (src/'index.html').read_text().replace('<!-- panorama -->', panorama())
catalog = json.loads((src/'catalog.js').read_text().split(' = ',1)[1].strip().removesuffix(';'))
assert 'class="skyline"' in template
pins = []
for name in re.findall(r'(?:href|src)="(\./[\w.-]+\.(?:css|js))"',template):
    digest = hashlib.sha256((dest/name).read_bytes())
    attr = 'href'
    if name.endswith('.js'):
        pin = 'sha256-'+base64.b64encode(digest.digest()).decode()
        pins.append("'"+pin+"'")
        attr = f'data-cfasync="false" integrity="{pin}" src'
    old = ('src' if name.endswith('.js') else 'href')+'="'+name+'"'
    template = template.replace(old,f'{attr}="{name}?v={digest.hexdigest()[:12]}"')
assert len(pins) == template.count('<script defer')
template = template.replace("script-src 'self'",'script-src '+' '.join(pins))

for key,(path,label,title,description) in PAGES.items():
    target = dest / path.strip('/')
    target.mkdir(exist_ok=True)
    html = template.replace('<!-- metadata -->',metadata(key)).replace('<!-- view -->',key)
    html = html.replace(f'href="{path}" data-nav',f'href="{path}" aria-current="page" data-nav')
    html = html.replace('<!-- heading -->',('SecTools 服務狀態' if key=='overview' else {
        'feeds':'資安情資更新狀態','incidents':'網站異常與恢復紀錄','guide':'監測指南'}[key]))
    html = html.replace('<!-- description -->',description)
    html = html.replace('<!-- content -->',guide(catalog) if key=='guide' else faq(key))
    if path != '/':
        html = html.replace('="./','="../')
    (target/'index.html').write_text(html)
