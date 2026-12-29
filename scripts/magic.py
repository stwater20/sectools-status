"""Small, self-contained light shows for the 920 × 400 Taipei postcard."""

from math import cos, sin, tau


def sparks(points):
    """A glint remains visible against both the dark river and pale clouds."""
    return ''.join(f'<use href="#gift-star" transform="translate({x} {y}) scale({size})"/>'
                   for x, y, size in points)


def reflection(x, y, width, height, color):
    """Broken slivers in perspective, with wider gaps in the foreground."""
    strips = []
    for i in range(12):
        t = i / 12
        length = width * (.28 + .31 * cos(i * 4.7) ** 2) * (1 + t)
        start = x + width * .16 * sin(i * 3.6) - length / 2
        strips.append(f'M{start:.1f} {y+height*t**1.35:.1f}h{length:.1f}l-4 {1+t:.1f}h-{length:.1f}Z')
    return f'<path opacity=".6" fill="{color}" d="{"".join(strips)}"/>'


def tower():
    # The eight setbacks follow the tower's 15-unit spacing. Leave the status
    # beacon at (582,39) clear at every phase, even as the heart expands.
    tiers = []
    for i, color in enumerate(('#74fff4', '#60e7ff', '#8ebaff', '#c297ff',
                               '#ff8ec2', '#ff8092', '#ff9e68', '#ffde78')):
        tiers.append(f'''<g transform="translate(0 {187-i*15})">
        <path fill="{color}" opacity=".6" d="M-19 1L-4-2 19 1 15 16-4 13-15 16Z"/>
        <path fill="none" stroke="{color}" stroke-width="2" d="M-18 4L-4 1 18 4M-16 11L-4 8 16 11"/>
        <path fill="none" stroke="#fff9c5" stroke-width="1.65" d="M-19 1L-4-2 19 1"/>
        </g>''')
    # Heart of individual illuminated windows.
    pixels = ''.join(f'M{(x-3)*3.65-1.5:.2f} {y*4-11}h3v3h-3Z'
                     for y,row in enumerate(('0110110','1111111','1111111','0111110','0011100','0001000'))
                     for x,lit in enumerate(row) if lit == '1')
    return f'''<g class="gift gift-tower" transform="translate(582)">
      <g class="gift-decks">{''.join(tiers)}</g>
      <g transform="translate(0 130)">
        <g class="gift-beat">
          <ellipse rx="109" ry="96" fill="url(#gift-rose)" opacity=".58"/>
          <use href="#gift-heart" stroke="#b52f63" stroke-width="11" opacity=".3"/>
          <use href="#gift-heart" stroke="#ff557b" stroke-width="6"/>
          <use href="#gift-heart" stroke="#fff6ba" stroke-width="2.4"/>
          <use href="#gift-heart" transform="scale(1.12)" stroke="#fff8cd" stroke-width="2" stroke-linecap="round" stroke-dasharray=".1 8"/>
        </g>
        <g class="gift-led">
          <path d="{pixels}" stroke="#c52865" stroke-width="1.7" fill="#fffcc8" paint-order="stroke"/>
        </g>
        <g class="gift-sparks">{sparks([(-62,-40,1.1),(26,-58,.85),(68,-20,1.45),(-37,32,.95),(34,34,1.1),(-43,-62,.55)])}</g>
      </g>
      {reflection(-1,314,41,77,'#ffada4')}
    </g>'''


def wheel():
    # A second wheel of glass petals, independent of the slowly turning cars.
    colors = ['#7effdc', '#63d7ff', '#b89bff', '#ff82bb', '#ffb374', '#ffea92']
    petals = ''.join(f'<use href="#gift-petal" transform="rotate({i*20})" fill="{colors[i%6]}"/>'
                     for i in range(18))
    jewels = ''.join(f'<circle cx="{41*cos(tau*i/18):.2f}" cy="{41*sin(tau*i/18):.2f}" r="2.2" fill="{colors[i%6]}"/>'
                     for i in range(18))
    return f'''<g class="gift gift-wheel">
      <g clip-path="url(#gift-wheel-cut)">
        <g transform="translate(780 219)">
          <circle r="79" fill="url(#gift-blue)"/>
          <g class="gift-bloom">
            <circle r="44" fill="#2a255e" opacity=".7"/>
            <circle r="43" fill="none" stroke="#ffefb1" stroke-width="1.8"/>
            <g class="gift-spin">{petals}</g>
            <g class="gift-orbit">{jewels}
              <circle r="49" fill="none" stroke="#fff7ab" stroke-width="1.9" stroke-linecap="round" stroke-dasharray="10 6 1 6 1 6"/>
              <use href="#gift-star" transform="translate(0 -49) scale(1.3)"/>
              <use href="#gift-star" transform="translate(0 49) scale(1.3)"/>
            </g>
            <circle r="8" fill="#ffaf5c" stroke="#fffdbb" stroke-width="1.5"/>
            <use href="#tw-spark" transform="scale(1.5)"/>
          </g>
          <g class="gift-sparks">{sparks([(-46,-42,1.2),(-29,-61,.7),(22,-55,1.25),(63,-12,.9),(-62,-6,.9)])}</g>
        </g>
      </g>
      {reflection(778,283,54,15,'#fff4bd')}{reflection(775,313,49,17,'#6af6ff')}
    </g>'''


def bridge():
    # Light the actual fan of cables from the pylon outward.
    cables = []
    for i, color in enumerate(('#f987b8','#fe8394','#ff8961','#ffb95a','#ffe885','#c4ff82',
                               '#60ffba','#61ffff','#65cfff','#ac9aff','#ed93ff'), 1):
        span = i * 12
        cables.append(f'''<g><path d="M{-span} 301L0 {199+i*3} {span} 301" fill="none" stroke="{color}" stroke-width="2.3"/>
        <path d="M{-span} 301L0 {199+i*3} {span} 301" fill="none" stroke="#ffffcd" stroke-width=".55"/>
        <circle cx="{-span}" cy="303" r="2" fill="{color}"/><circle cx="{span}" cy="303" r="2" fill="{color}"/></g>''')
    return f'''<g class="gift gift-bridge">
      <g transform="translate(315)">
        <g class="gift-cables">{''.join(cables)}</g>
        <path fill="#ffdd75" d="M-15 325L-2 194H2L9 325H5L0 218-10 325Z"/>
        <circle cy="195" r="30" fill="url(#gift-rose)"/>
        <use href="#gift-star" transform="translate(0 195) scale(1.5)"/>
        <g class="gift-sparks">{sparks([(-67,261,.7),(44,239,1.2),(-11,216,.8),(90,287,.85)])}</g>
      </g>
      <path fill="url(#gift-spectrum)" d="M50 301H898V306H50Z"/>
      <g class="gift-express" transform="translate(455)">
        <path fill="url(#gift-track)" d="M-245 301L0 299V307L-245 305Z"/>
        <circle cy="303" r="21" fill="url(#gift-blue)"/>
        <use href="#gift-star" transform="translate(0 303) scale(1.3)"/>
      </g>
      {reflection(360,313,104,49,'#ffbe62')}{reflection(475,310,90,64,'#ffed8c')}
      {reflection(567,313,102,54,'#6fffee')}{reflection(681,310,94,49,'#89d5ff')}
    </g>'''


def whale():
    # The water line hides the calf during entry and return. Local coordinates
    # put the blowhole at (0,-21), with a separate pivot for the tail.
    return f'''<g class="gift gift-ferry" transform="translate(520 369)">
      <ellipse rx="65" ry="7" fill="#176297" opacity=".46"/>
      <g class="gift-rings" fill="none" stroke="#cefffc">
        <ellipse rx="71" ry="8.5" stroke-width="1.8" stroke-dasharray="65 5 14 6"/>
        <ellipse rx="86" ry="12" stroke-width="1.2" stroke-dasharray="18 6 31 3"/>
      </g>
      <g clip-path="url(#gift-waterline)">
        <g class="gift-breach">
          <g transform="translate(0 -40)">
            <g transform="translate(-33 6)">
              <g class="gift-flukes">
                <path fill="#2473a4" stroke="#163c63" stroke-width="2" d="M9 6Q-9 9-14-7Q-32-10-33-29Q-19-31-12-18Q-10-31 4-34Q9-14-8-7Q-5 0 10-4Z"/>
                <path fill="#67d6e2" d="M-32-28Q-21-31-12-17Q-24-26-32-28M-11-14Q-10-29 3-33Q0-26-11-14"/>
              </g>
            </g>
            <path fill="url(#gift-calf)" stroke="#163c63" stroke-width="2.4" d="M-38 4Q-30 4-23-7Q-10-31 19-22Q47-14 39 10Q32 27 4 26Q-24 25-38 11Z"/>
            <path fill="#9deafa" d="M-23-5Q-8-33 20-20Q-4-26-23-5"/>
            <path fill="#fff2d0" d="M-30 12Q-14 20 7 13Q27 8 39 5Q35 27 2 25Q-18 24-30 12"/>
            <path fill="none" stroke="#e0ba90" stroke-width="1.35" d="M5 14Q9 20 8 25M12 13Q17 18 16 24M20 11Q24 15 24 21M28 9Q31 13 31 18"/>
            <path fill="#187bad" stroke="#17436c" stroke-width="1.6" d="M-5 8Q-23 7-28 23Q-9 28 1 12"/>
            <path fill="#67dcdf" d="M-25 23Q-10 23-1 13Q-8 26-25 23"/>
            <path fill="none" stroke="#163c63" stroke-width="2" stroke-linecap="round" d="M26 6Q30 10 38 5"/>
            <circle cx="16" cy="-2" r="4" fill="#132f53"/><circle cx="17" cy="-3" r="1.5" fill="#fff"/>
            <ellipse cx="11" cy="5" rx="4.8" ry="2.5" fill="#ff998d"/>
            <path fill="#c9ffff" d="M-10-12a2 2 0 1 0 0 .1M-3-16a1.5 1.5 0 1 0 0 .1M-15-7a1.5 1.5 0 1 0 0 .1"/>
            <g transform="translate(0 -21)"><g class="gift-spout">
              <path stroke="#f3fff5" stroke-width="1.2" fill="#6be9ff" d="M-1 0Q-7-33-26-26C-41-20-38-42-22-37Q-9-34-4-21Q-20-58-4-55Q5-53 0-28Q15-56 29-39Q36-26 21-31Q10-35 1 0Z"/>
              <path fill="#fffef5" d="M-2-6Q-7-36-33-34Q-11-39-2-6M2-16Q16-52 30-36Q17-45 2-16"/>
              <g class="gift-spray" fill="#6be9ff" stroke="#edffff" stroke-width="1.5">
                <path d="M-43-33q-13 8-6 11t6-11M39-30q-4 14 4 10t-4-10M13-59q-9 9-3 10t3-10"/>
                <g stroke="none">{sparks([(-25,-49,.9),(32,-45,.53),(37,-11,.8),(-33,-9,.6)])}</g>
              </g>
            </g></g>
          </g>
        </g>
      </g>
      <g class="gift-foam" fill="#bafff5" stroke="#fffdeb" stroke-width="1.5">
        <path d="M-54 2Q-69-20-52-11Q-63-40-39-27Q-52-22-20 0M47 1Q50-13 58-12Q54-32 72-24Q62-21 66-12Q84-18 64 0"/>
        <path d="M-73-33Q-84-29-73-24Q-66-23-73-33M80-26Q69-20 76-17Q83-15 80-26"/>
      </g>
    </g>'''


def magic():
    return '''<defs>
      <radialGradient id="gift-rose"><stop stop-color="#ffcd74"/><stop offset=".55" stop-color="#ff5779" stop-opacity=".55"/><stop offset="1" stop-color="#ff346c" stop-opacity="0"/></radialGradient>
      <radialGradient id="gift-blue"><stop stop-color="#f0ffff"/><stop offset=".45" stop-color="#72ffff" stop-opacity=".78"/><stop offset="1" stop-color="#60baff" stop-opacity="0"/></radialGradient>
      <linearGradient id="gift-spectrum">
        <stop stop-color="#f8639e" stop-opacity="0"/><stop offset=".24" stop-color="#ff7c76"/>
        <stop offset=".44" stop-color="#ffed7d"/><stop offset=".6" stop-color="#50ffdf"/>
        <stop offset=".78" stop-color="#b69aff"/><stop offset="1" stop-color="#ff95d9" stop-opacity="0"/>
      </linearGradient>
      <linearGradient id="gift-track"><stop stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#ffffd8"/></linearGradient>
      <linearGradient id="gift-calf" x2="0" y2="1"><stop stop-color="#58d7ee"/><stop offset=".8" stop-color="#2186bd"/></linearGradient>
      <clipPath id="gift-wheel-cut"><path d="M694 129H863V239H850V243H834V249H802V253H782V248H778V244H759V248H756V242H751V238H734V242H727V235H694Z"/></clipPath>
      <clipPath id="gift-waterline"><path d="M-167-240H160V0H-167Z"/></clipPath>
      <path id="gift-heart" fill="none" d="M0 61C-102-7-63-85 0-40C63-85 102-7 0 61Z"/>
      <g id="gift-star">
        <circle r="11" fill="url(#gift-blue)"/>
        <path fill="#fffce2" d="M0-10Q1-1 8 0Q1 1 0 10Q-1 1-8 0Q-1-1 0-10"/>
      </g>
      <g id="gift-petal"><path d="M0-6Q-11-22 0-38Q11-22 0-6"/><path fill="#fffbc4" d="M0-7Q-4-12 0-27Q4-12 0-7"/></g>
    </defs>''' + tower() + wheel() + bridge() + whale()
