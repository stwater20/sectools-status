"""Generate an original, scalable Taiwan cityscape with beacon masts."""
from pathlib import Path
import random
r=random.Random(29)
svg=['''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 820 300" preserveAspectRatio="xMidYMax slice">
<defs>
<linearGradient id="sky" x2="0" y2="1"><stop stop-color="#c0e5f2"/><stop offset=".63" stop-color="#f7f3dd"/><stop offset="1" stop-color="#d2f0eb"/></linearGradient>
<linearGradient id="sun" x2="0" y2="1"><stop stop-color="#f9bf75"/><stop offset="1" stop-color="#fff2c2"/></linearGradient>
<radialGradient id="glow"><stop stop-color="#ffe7b3" stop-opacity=".72"/><stop offset="1" stop-color="#ffe7b3" stop-opacity="0"/></radialGradient>
<linearGradient id="lake" x2="0" y2="1"><stop stop-color="#bfe5dd"/><stop offset="1" stop-color="#7dc8cb"/></linearGradient>
<linearGradient id="ridge" x2="0" y2="1"><stop stop-color="#397f93"/><stop offset="1" stop-color="#9ed3c9"/></linearGradient>
<path id="cloud" d="M0 0h114c-6-3-11-3-21-4-3-4-10-5-17-6-7-12-26-9-33-3-6-1-14 2-17 6C19-7 4-4 0 0Z"/>
<path id="bird" fill="none" stroke="#37697d" stroke-width="1.4" stroke-linecap="round" d="M0 0q4-1 6 3 3-5 9-5"/>
</defs><path fill="url(#sky)" d="M0 0h820v300H0z"/>
<circle cx="495" cy="123" r="164" fill="url(#glow)"/>
<circle cx="495" cy="123" r="56" fill="url(#sun)"/>
<g fill="none" stroke="#fff" opacity=".55"><circle cx="495" cy="123" r="66"/><circle cx="495" cy="123" r="86" stroke-dasharray="2 5"/></g>
<g fill="#fff" opacity=".63"><use href="#cloud" transform="translate(225 78) scale(1.18 .87)"/><use href="#cloud" transform="translate(348 121) scale(1.1 .7)"/><use href="#cloud" transform="translate(640 66) scale(1.25 .8)"/><use href="#cloud" transform="translate(493 100) scale(.75 .34)"/><path d="M275 86h95v1H275zm85 40h146v1H360zm205-24h86v1h-86z"/></g>
<use href="#bird" x="405" y="73"/><use href="#bird" transform="translate(425 62) scale(.72)"/><use href="#bird" transform="translate(431 82) scale(.57)"/>''']
def path(s): svg.append(s)
def hill(pts,color,jitter=3):
    d=[]
    for ((x,y),(a,b)) in zip(pts,pts[1:]):
        for i in range(x,a,5):
            d.append('%d,%.1f'%(i,y+(b-y)*(i-x)/(a-x)+r.uniform(-jitter,jitter)))
    path('<path fill="%s" d="M%sL825 308H-5Z"/>'%(color,' '.join(d)))
hill([(0,190),(170,150),(215,169),(268,131),(313,154),(392,105),(450,142),(468,136),(510,158),(624,105),(660,128),(751,83),(783,101),(825,86)],'#b2d8d6',2)
hill([(0,208),(255,183),(334,148),(410,173),(474,150),(526,172),(609,136),(680,155),(773,113),(825,127)],'#84bfc4')
hill([(0,236),(274,166),(346,184),(375,169),(446,192),(562,158),(645,181),(726,152),(825,133)],'url(#ridge)',1.5)
def rect(x,y,w,h,c,opacity=1):
    path(f'<rect x="{x}" y="{y}" width="{w}" height="{h}" fill="{c}" opacity="{opacity}"/>')
def block(x,y,w,c,side,light):
    rect(x,y,w,236-y,c);rect(x,y,w//3,236-y,side)
    if w>11:rect(x+2,y-3,w-6,3,c)
    if r.random()<.42:rect(x+w//2,y-9,1,9,c)
    if light:
        for k in range(y+5,222,6):
            if r.random()>.3:rect(x+3,k,w-6,1,'#ffeaba' if r.random()>.6 else '#ccefe8',.42)
for layer in range(2):
    x=198
    while x<825:
        w=r.randint(7,21) if layer==0 else r.randint(11,26)
        y=225-r.randrange(14,60 if layer==0 else 41)
        if 412<x<675 and layer==0:y-=r.randint(0,35)
        block(x,y,w,'#67a6b1' if not layer else '#407e91','#98c7c6' if not layer else '#66acae',layer)
        x+=w+r.randint(1,5)
block(520,151,23,'#347890','#659caa',True);block(702,166,27,'#367489','#5998a0',True)
path('<path fill="#215e78" d="M586 234h32l-5-66h-22Z"/><path fill="#4c94a3" d="M586 234h10l2-66h-7Z"/>')
for j in range(8):
    y=171-j*12
    path(f'<g transform="translate(602 {y})"><path fill="#286981" d="M-13-12H13L10 0h-20Z"/><path fill="#5399a6" d="M-13-12h9V0h-6Z"/><path stroke="#9bccc3" opacity=".7" d="M-13-11H13m-23 9h19"/></g>')
rect(595,62,14,13,'#2b6e80');rect(598,54,8,10,'#398092');rect(601,32,2,22,'#276a7e')
path('<circle cx="602" cy="32" r="3" fill="#fff"/><circle cx="602" cy="32" r="7" fill="none" stroke="#fff" opacity=".8"/><circle cx="602" cy="32" r="14" fill="none" stroke="#fff" opacity=".65"/>')
hill([(0,245),(255,200),(390,232),(430,216),(496,228),(533,211),(589,226),(682,203),(751,167),(825,155)],'#275e75',2)
path('<path fill="url(#lake)" d="M0 224H826V300H0z"/>')
for i in range(94):
    rect(r.randint(240,811),r.randint(225,300),r.randint(4,48),r.choice([.6,1,1.6]),r.choice(['#327889','#fff','#fff7df']),.32)
path('''<g stroke="#315d72" fill="none"><path d="M240 250Q470 232 780 244" stroke-width="4"/><path d="M318 244Q414 234 457 190Q516 243 571 238" stroke-width="1.4"/><path d="M453 254l5-67 5 66M390 259v-18m131 10v-12m70 16v-15m70 12v-12" stroke-width="4"/></g>''')
for j in range(-8,9):
    if j:path(f'<path stroke="#336a7e" stroke-width=".8" d="M458 193L{458+11*j} {239 if j>0 else 241}"/>')
hill([(0,190),(273,224),(340,259),(440,277),(535,281),(635,252),(704,242),(825,209)],'#276377',1.3)
hill([(0,253),(350,296),(452,315),(573,285),(683,269),(742,248),(825,246)],'#19485e',1.2)
path('</svg>')
Path('web/coast.svg').write_text(''.join(svg))
