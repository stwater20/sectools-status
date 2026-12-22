import pathlib,base64,hashlib,shutil
from landscape import panorama
src=pathlib.Path('web')
dest=pathlib.Path('_site')
dest.mkdir(exist_ok=True)
for item in src.iterdir():
    if item.is_file() and not item.is_symlink() and item.name!='index.html':shutil.copyfile(item,dest/item.name)
html=(src/'index.html').read_text().replace('<!-- panorama -->', panorama())
assert 'class="skyline"' in html
hashes=[]
for name in ('catalog.js','logic.js','app.js','city.js','status.css','city.css'):
    digest=hashlib.sha256((dest/name).read_bytes())
    pin='sha256-'+base64.b64encode(digest.digest()).decode()
    if name.endswith('.js'):
        hashes.append("'"+pin+"'")
        html=html.replace('<script defer src="./'+name+'"','<script data-cfasync="false" defer integrity="'+pin+'" src="./'+name+'?v='+digest.hexdigest()[:12]+'"')
    else:html=html.replace(f'href="./{name}"',f'href="./{name}?v={digest.hexdigest()[:12]}"')
html=html.replace("script-src 'self'","script-src "+' '.join(hashes))
assert html.count('integrity=')==4
(dest/'index.html').write_text(html)
