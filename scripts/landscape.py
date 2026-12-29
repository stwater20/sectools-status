"""Draw a layered Taipei panorama at build time. All coordinates are in the 920x400 artboard."""
from math import cos, sin, tau
from random import Random
from transit import metro, ferry
from atmosphere import weather_sky, weather_foreground
from magic import magic
from aurora import northern_lights


def panorama():
    rng = Random(101)
    pick, rand = rng.choice, rng.randint
    svg = []
    add = svg.append

    def path(d, color, extra=''):
        add(f'<path fill="{color}" d="{d}" {extra}/>')

    def rect(x, y, w, h, color, extra=''):
        path(f'M{x} {y}h{w}v{h}h-{w}z', color, extra)

    def line(d, color, width=1, extra=''):
        add(f'<path d="{d}" fill="none" stroke="{color}" stroke-width="{width}" {extra}/>')

    def dot(x, y, r, color, extra=''):
        add(f'<circle cx="{x}" cy="{y}" r="{r}" fill="{color}" {extra}/>')

    def gradient(name, stops, vector='x2="0" y2="1"'):
        add(f'<linearGradient id="tw-{name}" {vector}>')
        for pos, color in stops:
            add(f'<stop offset="{pos}%" stop-color="var(--{color})"/>')
        add('</linearGradient>')

    add('''<svg class="skyline" aria-hidden="true" xmlns="http://www.w3.org/2000/svg"
       viewBox="0 0 920 400" preserveAspectRatio="xMidYMid slice" focusable="false">
    <defs>
      <radialGradient id="tw-halo"><stop stop-color="var(--halo)"/><stop offset="1" stop-color="var(--halo)" stop-opacity="0"/></radialGradient>
      <linearGradient id="tw-tail" x2="1" y2="0"><stop stop-color="#fff"/><stop offset="1" stop-color="#9ae6ff" stop-opacity="0"/></linearGradient>
      <path id="tw-spark" d="M0-5Q.5-.7 4 0 .5.5 0 5-.5.6-4 0-.5-.6 0-5" fill="#fffde7"/>
      <path id="tw-jewel" d="M0-10Q1-2 8 0Q1 2 0 10Q-1 2-8 0Q-1-2 0-10Z"/>
      <path id="tw-leaf" d="M0 0Q-9-6-5-14Q4-10 0 0" />
      <clipPath id="tw-river-clip"><path d="M0 282H920V400H0z"/></clipPath>
    </defs>''')
    gradient('air', [(0,'zenith'),(27,'sky'),(49,'haze'),(68,'horizon')])
    gradient('water', [(0,'river-top'),(51,'river'),(100,'deep')])
    gradient('cloud', [(0,'cloud-lit'),(78,'cloud'),(100,'cloud-edge')])
    gradient('walls', [(0,'far'),(100,'far-base')])
    gradient('glass', [(0,'glass-top'),(100,'glass')])
    gradient('tower', [(0,'tower-lit'),(100,'tower')])
    gradient('sun', [(0,'disc'),(100,'disc-low')])
    rect(0, 0, 920, 400, 'url(#tw-air)')
    dot(417, 146, 196, 'url(#tw-halo)', 'opacity=".74"')
    add(northern_lights())
    add('<g class="stars">')
    for i in range(3):
        add(f'<g class="twinkle t{i}">')
        for j in range(37):
            x, y = rand(12,916), rand(5,169)
            if (x-417)**2 + (y-117)**2 < 57**2:
                continue
            if j % 10 == 0:
                add(f'<use href="#tw-spark" transform="translate({x} {y}) scale(.68)"/>')
            else:
                dot(x,y,pick([.55,.8,1,1.15]),'#fffade')
        add('</g>')
    add('<g class="shower" opacity="0"><path d="M817 23l85-31-84 33Z" fill="url(#tw-tail)"/><use href="#tw-spark" transform="translate(817 24) scale(.7)"/></g></g>')
    dot(417,142,63,'url(#tw-sun)','class="sun-disc"')
    add('<g class="moon-disc">')
    dot(417,117,91,'url(#tw-halo)','opacity=".42"')
    dot(417,117,35,'#ffefd1')
    path('M398 88a35 35 0 0 0 45 53A33 33 0 0 1 398 88','#fffce8')
    for x,y,r in [(426,95,6),(434,104,3),(407,124,4),(416,133,2),(432,128,8),(422,137,2)]:
        dot(x,y,r,'#eabb91','opacity=".24"')
    add('</g>')

    # Two banks of hand-drawn cumulus, each with a thin sunlit rim and a cooler base.
    add('''<g class="vapor slow">
      <path fill="url(#tw-cloud)" d="M-75 156V48Q-39 20 5 48Q22 39 38 57Q69 53 74 81Q81 76 89 85Q91 60 119 63Q119 33 152 30Q192 25 202 65Q230 60 234 94Q242 91 248 97Q247 75 270 74Q289 72 297 92Q323 87 328 113Q344 102 359 120Q366 120 382 127H191Q153 145 104 143L61 156Z"/>
      <path fill="var(--cloud-lit)" d="M83 89Q91 58 119 63Q119 33 152 30Q192 25 202 65Q230 60 234 94Q218 63 199 74Q192 35 156 34Q125 37 125 71Q99 62 83 89M241 109Q257 75 279 83Q301 87 297 108Q280 89 254 109Z"/>
      <path fill="var(--cloud-shade)" d="M-60 80Q-10 57 32 102Q76 80 91 116Q108 92 130 102Q124 76 154 72Q170 70 184 100Q204 92 208 116Q240 112 255 127H316L204 142H-60Z"/>
    </g>
    <g class="vapor fast">
      <path fill="url(#tw-cloud)" d="M967 9Q934-3 909 38Q877 31 870 56Q848 49 832 77Q808 69 795 94Q762 81 757 110Q733 94 712 114Q685 111 673 132L610 141L960 154Z"/>
      <path fill="var(--cloud-lit)" d="M969 9Q935-6 906 39Q882 30 869 59Q851 47 831 78Q804 72 795 96Q778 90 768 97Q776 82 796 92Q806 69 829 73Q843 45 866 52Q881 27 904 32Q925-7 969 4Z"/>
      <path fill="var(--cloud-shade)" d="M957 51Q925 34 910 73Q887 65 883 89Q867 87 862 100Q824 81 805 113Q790 105 778 118Q740 116 735 132L640 141L959 148Z"/>
      <path fill="var(--cloud-lit)" opacity=".78" d="M648 92q20-4 40-6q10-11 20-5q16-23 34-9q11-1 15 9l38 3-46 3zM532 73l102-11 24 2-52 6zM297 50l29-6 34 2zM739 41l59-7 29 2z"/>
    </g>
    <g class="wisp">
      <path fill="var(--cloud-lit)" opacity=".84" d="M243 137l149-8 37 4-115 6zM348 151l103-4 42 4-65 1zM434 116l40-5q20-19 35-7q7-8 21-4 10-14 22-5l56 3-79 10zM615 155l88-9 116 1-92 4zM314 63l71-6-12 3z"/>
      <path fill="var(--cloud-edge)" opacity=".6" d="M92 154l282-11-46 5zM395 160l162-9-16 5zM568 127l155-7-55 6z"/>
    </g>''')
    add(weather_sky())
    # A striped envelope and suspended wicker basket pass the east ridgeline.
    add('''<g transform="translate(690 54)"><g class="aerostat">
      <path d="M-6 16l3 11h6l3-11m-6 0v12" fill="none" stroke="#714857" stroke-width=".85"/>
      <path fill="#b54139" d="M0-21C-13-21-20-12-17 0Q-15 9-6 18H6Q15 9 17 0C20-12 13-21 0-21"/>
      <path fill="#ff9561" d="M0-21C-11-19-15-9-13 0Q-12 10-5 18H3Q10 1 6-11Q4-19 0-21"/>
      <path fill="#fff0bc" d="M-1-21Q-17-17-13-1Q-11 10-5 18H-3Q-9 0-7-10Q-6-17-1-21M2-21C11-18 17-11 15-1Q14 7 6 18H4Q12-5 2-21"/>
      <path fill="#ec4d36" d="M0-21Q-5-15-5-6Q-4 9-1 18H2Q6 2 5-9Q4-17 0-21"/>
      <path d="M-16 0Q0 6 16 0" stroke="#fff6c8" fill="none" stroke-width="1.5"/>
      <path fill="#743446" d="M-6 17h12v2h-12zM-4 26h8l-1 5h-6z"/><path fill="#ffca72" d="M-4 26h5v4h-4z"/>
    </g></g>
    <g class="stars" fill="#ffdd89">
      <g class="fireflies"><circle cx="701" cy="82" r="1"/><circle cx="697" cy="74" r="1.6"/><circle cx="687" cy="84" r="1.2"/>
      <path d="M701 64l2 6 6 1-6 1-2 6-1-6-6-1 6-1Z"/></g>
    </g>''')
    # Narrow asymmetrical wings and a separate return stroke for each swift.
    add('<g class="flock" fill="var(--wing)">')
    for i,(x,y,z) in enumerate([(322,84,1.05),(346,72,.8),(354,95,.62),(300,101,.52),(310,78,.45)]):
        add(f'<g transform="translate({x} {y}) scale({z}) rotate({-8+i*4})"><g class="wings t{i%3}"><path d="M-12-5Q-5-5 0-.6Q5-6 11-6Q6-4 2 1L1 3H-1L-2 1Q-5-3-12-5"/></g></g>')
    add('</g>')

    def ridge(points, color, j=1.6, base=288):
        steps=[]
        for (x,y),(a,b) in zip(points,points[1:]):
            for k in range(x,a,4):
                h = y+(b-y)*(k-x)/(a-x)+rng.uniform(-j,j)
                steps.append(f'{k} {h:.1f}')
        path('M'+' '.join(steps)+f' L925 {base}H-5Z',color)

    ridge([(0,138),(66,165),(110,154),(193,179),(228,159),(276,183),(344,168),(402,200),(472,176),(497,181),(549,145),(581,153),(641,126),(700,161),(755,148),(781,155),(858,110),(925,133)],'var(--mountain)')
    path('M458 204L548 145L526 165L534 162Z M543 177L641 126L621 147L627 143L610 163Z M745 176L858 110L839 130L846 128L800 170Z','var(--peak)','opacity=".65"')
    ridge([(0,208),(66,154),(108,171),(130,162),(188,204),(216,197),(259,213),(313,185),(374,222),(425,204),(448,214),(501,189),(547,201),(615,163),(674,192),(713,172),(750,180),(839,150),(883,166),(925,138)],'var(--range)',2.1)
    ridge([(0,185),(88,202),(170,185),(233,221),(276,217),(368,238),(463,221),(507,205),(588,196),(651,219),(729,198),(816,211),(849,187),(886,172),(925,154)],'var(--foothill)',1)
    # Towers in the mist. Combine rows of windows to keep the DOM small.
    def block(x,y,w,face='url(#tw-glass)',side='var(--shade)',style=0,base=282):
        rect(x,y,w,base-y,face)
        edge=int(w*.33)
        rect(x+w-edge,y,edge,base-y,side)
        rect(x,y,1.4,base-y,'var(--trim)','opacity=".72"')
        if style==1:
            rect(x+3,y-4,w-6,4,face)
            rect(x+5,y-9,1,7,side)
        if style==2:
            for k in range(4,w,4):
                rect(x+k,y+2,1,base-y-2,'var(--pane)','opacity=".55"')
        if style==3:
            path(f'M{x} {y}l{w} -9v9z',side)
        if style!=2:
            windows=['','']
            for k in range(y+4,base-2,5):
                for i in range(x+3,x+w-2,5):
                    if rand(1,5)>1:
                        windows[rand(1,4)==1]+=f'M{i} {k}h{3 if style else 4}v1.6h-{3 if style else 4}z'
            if windows[0]: path(windows[0],'var(--pane)','opacity=".6"')
            if windows[1]: path(windows[1],'var(--lit)','class="window"')
    x=-8
    while x<921:
        w=rand(6,22)
        y=rand(197 if (100<x<259 or 439<x<701) else 219,252)
        rect(x,y,w,282-y,'url(#tw-walls)')
        if rand(0,2):rect(x+2,y-4,w-4,4,'var(--far)')
        if rand(0,3)==0:rect(x+3,y-14,1,11,'var(--far)')
        x+=w+rand(0,3)
    for x,y,w,s in [(93,176,24,2),(129,157,30,1),(244,209,16,2),(388,213,22,1),
                    (450,187,22,2),(482,166,27,3),(512,201,28,1),(626,168,28,2),
                    (658,186,31,1),(711,214,20,2),(850,199,25,1),(882,153,27,3)]:
        block(x,y,w,style=s)
    # Taipei 101. Distinct sloping glass sections, a pagoda crown and gilded edges.
    add('<g transform="translate(582 0)">')
    path('M-25 279L-14 191H14L25 279Z','url(#tw-tower)')
    path('M-3 192H14L25 279H-7Z','var(--tower-dark)')
    line('M0 42V83','var(--tower-dark)',2.4)
    line('M0 39V62','var(--trim)',1)
    for y,w,h in [(60,7,9),(66,12,12),(75,21,10)]:
        rect(-w/2,y,w,h,'var(--tower-lit)')
        rect(-2,y,w/2+2,h,'var(--tower-dark)')
        rect(-w/2,y,w,1,'var(--trim)')
    for j in range(8):
        add(f'<g transform="translate(0 {82+j*15})">')
        path('M-19 1L-4 -2L19 1L15 16L-5 14L-15 16Z','url(#tw-tower)')
        path('M-4-2L19 1L15 16L-4 14Z','var(--tower-dark)')
        line('M-18 4L-4 1.4L18 4M-17 7L-4 4.5L17 7M-16 10L-4 7.5L16 10M-15 13L-4 10.5L15 13','var(--tower-line)',.87)
        line('M-19 1L-4-2L19 1M-18 2L-15 15M-4 0V12','var(--trim)',1.2)
        line('M-4 0L18 3','var(--lit)',1.2,'class="deck"')
        add('</g>')
    dot(-5,209,4,'var(--trim)')
    dot(-5,209,2,'var(--tower-dark)')
    add('<g transform="translate(0 39)" class="beacon"><circle r="4" class="echo"/><circle r="2.7" stroke="#fff" stroke-width="1.1"/></g></g>')
    # Miramar wheel with suspended cabins, between the two building layers.
    add('<g transform="translate(780 219)">')
    line('M-22 65L0 0L22 65M-18 52H18','var(--iron)',4)
    add('<g class="wheel">')
    for radius,stroke,width in [(46,'var(--iron)',2.4),(43,'var(--trim)',1.4),(32,'var(--iron)',1)]:
        dot(0,0,radius,'none',f'stroke="{stroke}" stroke-width="{width}"')
    for i in range(18):
        x,y=cos(tau*i/18)*46,sin(tau*i/18)*46
        line(f'M0 0L{x:.1f} {y:.1f}','var(--iron)',.8)
        dot(f'{x:.1f}',f'{y:.1f}',3.5,'var(--wheel-light)' if i%2 else 'var(--accent)','stroke="var(--iron)" stroke-width="1.1"')
    dot(0,0,6,'var(--iron)')
    dot(0,0,3,'var(--lit)')
    add('</g></g>')
    x=-4
    while x<923:
        w=rand(14,31)
        y=rand(226 if not 740<x<822 else 248,263)
        block(x,y,w,'var(--near)','var(--navy)',rand(0,3))
        x+=w+rand(1,4)
    # Long quay, occasional lamps and dark trees.
    ridge([(0,258),(110,272),(245,261),(343,276),(489,263),(552,270),(687,251),(730,264),(790,257),(860,264),(925,241)],'var(--bank)',2.4,282)
    rect(0,277,920,5,'var(--iron)')
    for i in range(32):
        x=12+i*30
        line(f'M{x} 277v-7h4','var(--iron)',1.4)
        rect(x+2,270,3,1.5,'var(--lit)')
    rect(0,282,920,118,'url(#tw-water)')
    path('M0 282H920V300L718 315L657 300L521 308L419 284L367 299L112 308L0 298Z','var(--range)','opacity=".38"')
    # Quay lights and broken silhouettes of the bridge piers.
    d = ''
    for x in range(14,920,30):
        w = rand(2,6)
        d += f'M{x} 283l{w} 0 -1 {rand(3,9)} -3 -1Z'
    path(d,'var(--lit)','opacity=".61"')
    # Perspective reflections, broken into strips in the current.
    for i in range(3):
        add(f'<g class="current t{i}">')
        for x,extent,color in [(414,104,'var(--glint)'),(578,86,'var(--reflection)'),(783,55,'var(--accent)'),(175,67,'var(--glint)'),(490,50,'var(--lit)'),(685,44,'var(--lit)')]:
            d=''
            for k in range(17):
                y=rand(283,282+extent)
                n=(y-282)//6
                w=rand(6,20)+n
                d+=f'M{x+rand(-13-n,13+n)-w//2} {y}h{w}l-5 {pick([1,1.5,2])}h-{w}Z'
            path(d,color,'opacity=".46"')
        for color in ['var(--ripple)','var(--river-top)']:
            d=''
            for _ in range(46):
                w,y=rand(6,55),rand(286,399)
                d+=f'M{rand(0,920)} {y}l{w} -1 -7 2z'
            path(d,color,'opacity=".55"')
        add('</g>')
    # Viaduct. The train is deliberately sandwiched between the two fans of cables.
    for x in range(25,922,102):
        path(f'M{x-10} 302h20v5l-6 4v14h-8v-14l-6-4Z','var(--iron)')
        path(f'M{x-4} 324h8l9 10h-6l-7-3h-9z','var(--reflection)','opacity=".55"')
    def cables(x,y,stroke):
        d=''
        for i in range(1,12):
            h=y+i*3
            d+=f'M{x} {h}L{x-12*i} 301M{x} {h}L{x+12*i} 301'
        line(d,stroke,1.05)
    cables(298,205,'var(--cable)')
    line('M298 203L308 311','var(--iron)',5)
    dot(298,202,2.5,'var(--lit)')
    add('<g transform="translate(0 300)"><g class="metro">'+metro()+'</g></g>')
    rect(0,300,920,7,'var(--iron)')
    rect(0,300,920,1.6,'var(--trim)')
    rect(0,305,920,2,'var(--navy)')
    line('M0 303H920','var(--lit)',1.35,'stroke-dasharray="3 12" opacity=".76"')
    line('M11 312H898','var(--reflection)',2.2,'stroke-dasharray="10 3 17 8" opacity=".32"')
    cables(315,199,'var(--iron)')
    path('M300 325L313 194H317L324 325H317L315 235L308 325Z','var(--navy)')
    path('M300 325L313 194H315L306 325Z','var(--bridge)')
    dot(315,195,2.3,'var(--lit)')
    add('<g clip-path="url(#tw-river-clip)"><g class="boat"><g class="bob">')
    path('M-95 1Q-11 0 4-2L54-1L66-2L47 3L-24 7L-5 3Z','var(--ripple)','opacity=".84"')
    path('M-11 6L26 2L51 2L49 5L17 7ZM2 10L22 7L39 8L29 10Z','var(--reflection)','opacity=".66"')
    line('M-24 2L-72 6M-47 9L-63 10M-9 3L-35 5M36 4l21-3','var(--ripple)',1.3)
    add(ferry()+'<rect data-spot="ferry" x="-10" y="-35" width="80" height="53" fill="transparent"/></g></g></g>')
    # Closer tree canopies & an overlook, framing the light on the water.
    for pts,color in [
        ([(0,246),(114,296),(193,312),(220,336),(304,362),(382,390),(415,429),(574,424),(690,375),(765,344),(814,335),(859,309),(925,298)],'var(--bank)'),
        ([(0,303),(147,334),(220,368),(317,396),(361,416),(582,423),(772,366),(807,351),(854,342),(925,306)],'var(--navy)')]:
        ridge(pts,color,2.5,411)
        cap=[]
        for (x,y),(a,b) in zip(pts,pts[1:]):
            for k in range(x,a,10):
                h=round(y+(b-y)*(k-x)/(a-x))
                radius=rand(4,14)
                cap.append(f'M{k-radius} {h}a{radius} {radius} 0 0 1 {radius*2} 0v6h-{radius*2}z')
        path(''.join(cap),color)
    # Overhanging foliage, carefully tapered twigs in silhouette.
    def spray(x,y,angle,scale):
        add(f'<g transform="translate({x} {y}) rotate({angle}) scale({scale})">')
        path('M-2 0Q4-39 31-71Q6-34 2 0Z','currentColor')
        for i in range(4):
            for sign in (-1,1):
                add(f'<use href="#tw-leaf" transform="translate({i*i*1.55+2} {-10-i*14}) rotate({20+sign*45}) scale({sign*(1.55-i*.15)} {1.8-i*.18})"/>')
        add('</g>')
    add('<g color="var(--bough)" fill="currentColor">')
    for x,y,a,s in [(921,331,-67,1.8),(927,323,-36,1.45),(879,351,-88,1.2),(848,368,-57,.8),(773,398,-77,1),(7,334,47,1.7),(104,354,67,.94),(142,392,45,1)]:
        spray(x,y,a,s)
    add('</g>')
    add(magic())
    add(weather_foreground())
    # These move with the SVG viewport, including when the banner crops it.
    add('''<g class="explore" fill="transparent">
      <rect data-spot="tower" x="543" y="20" width="78" height="238" rx="32"/>
      <circle data-spot="wheel" cx="780" cy="219" r="63"/>
      <path data-spot="bridge" d="M163 274L277 210 295 178H330L452 278V320H163Z"/>
      <path data-spot="ferry" d="M327 328H731L645 400H410Z"/>
      <g class="clues" fill="#fff7bd" stroke="#103f64" stroke-width="1.5">
        <g transform="translate(612 92)"><use class="hint-tower" href="#tw-jewel"/></g>
        <g transform="translate(817 174)"><use class="hint-wheel" href="#tw-jewel"/></g>
        <g transform="translate(337 211)"><use class="hint-bridge" href="#tw-jewel"/></g>
        <g transform="translate(523 355)"><use class="hint-ferry" href="#tw-jewel"/></g>
      </g>
    </g></svg>''')
    return ''.join(svg)
