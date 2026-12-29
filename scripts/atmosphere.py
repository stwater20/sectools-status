"""Weather layers for the river postcard, in the original 920 × 400 viewBox."""
from random import Random


def weather_sky():
    # A broken bank in front of the sun and a heavier shelf rolling in from above.
    return '''<g class="wx-sky">
      <defs>
        <linearGradient id="tw-sheets">
          <stop stop-color="var(--cloud-shade)" stop-opacity="0"/>
          <stop offset=".28" stop-color="var(--cloud-shade)" stop-opacity=".6"/>
          <stop offset=".33" stop-color="var(--cloud-shade)" stop-opacity=".4"/>
          <stop offset=".57" stop-color="var(--cloud-shade)" stop-opacity=".75"/>
          <stop offset="1" stop-color="var(--cloud-shade)" stop-opacity="0"/>
        </linearGradient>
      </defs>
      <g class="wx-sheets" transform="skewX(-18)" fill="url(#tw-sheets)">
        <path d="M70 30H465V226H70Z"/><path d="M568 23H863V189H568Z"/>
      </g>
      <g class="wx-cumulus">
        <path fill="url(#tw-cloud)" d="M171 117L244 111Q255 97 272 101Q282 73 311 79Q332 47 369 73Q397 68 403 94Q431 90 444 105L520 110L405 117L328 113Z"/>
        <path fill="var(--cloud-lit)" d="M279 91Q294 74 311 79Q332 47 369 73Q397 68 403 94L398 89Q388 77 368 79Q336 54 313 84Q298 79 279 91"/>
        <path fill="var(--cloud-shade)" d="M230 113L300 106Q311 92 331 101Q360 78 380 105L436 111L393 115ZM420 133L488 125Q501 114 512 119Q528 91 565 113Q589 107 599 124L661 129L579 133Z"/>
        <path fill="var(--cloud-lit)" d="M493 126Q499 118 512 119Q529 90 565 113Q586 105 599 124Q584 113 562 120Q533 103 515 124ZM452 92L555 85L574 88L501 92Z"/>
      </g>
      <g class="wx-front">
        <path fill="var(--cloud-shade)" d="M-90-10H1010V85Q960 102 928 74Q881 107 825 85Q804 100 766 95Q752 109 726 96Q690 109 649 83Q605 103 574 86Q556 92 530 78Q494 91 449 65Q436 77 404 74Q378 90 332 79Q289 104 247 85Q203 116 147 100Q125 112 96 101Q66 131 11 111L-90 128Z"/>
        <path fill="var(--wx-ceiling)" d="M-90-12H1010V38Q973 57 940 40Q890 88 822 63Q806 78 775 70Q750 83 718 67Q670 87 635 59Q605 70 570 52Q528 73 483 46Q449 52 439 40Q407 57 382 49Q345 73 302 64Q254 94 192 72Q155 91 126 85Q91 104 52 91Q14 111-38 75L-90 84Z"/>
        <path fill="var(--cloud-edge)" opacity=".54" d="M5 112Q61 123 95 98Q122 108 149 98Q205 110 245 85Q201 121 147 102Q119 113 97 104Q58 130 5 112M453 66Q486 80 528 76Q551 89 572 84Q601 95 630 87Q603 100 573 87Q543 92 528 79Q488 90 453 66M728 97Q753 105 765 93Q800 99 824 83Q868 102 910 85Q885 106 825 88Q804 100 767 97Q749 108 728 97"/>
        <path fill="var(--wx-ceiling)" opacity=".66" d="M179 122L287 112Q308 102 327 109L395 114L272 120ZM566 116L601 113Q623 103 642 108L702 111L657 117Z"/>
      </g>
    </g>'''


def _rain_pattern(name, width, height, count, length, thickness):
    # Shape the highlights as tapered streaks. Skew the enclosing coordinate
    # system, so the layer advances exactly one repeat per loop without a jump.
    rng = Random(name)
    strokes, positions = [], []
    for i in range(count):
        # Keep neighbouring streaks from merging, including across the seam.
        for _ in range(48):
            x = rng.randint(2, width - 2)
            y = rng.randint(0, height - 1)
            if all(min(abs(x-a), width-abs(x-a)) > 11 or
                   min(abs(y-b), height-abs(y-b)) > length + 6 for a, b in positions):
                break
        positions.append((x, y))
        h = rng.randint(length // 2, length)
        w = thickness if i % 3 else thickness * .65
        for top in ([y, y - height] if y + h > height else [y]):
            strokes.append(f'M{x} {top}l{w:.1f} {h - 2}q0 3 -{w:.1f} 2Z')
    d = ''.join(strokes)
    return f'''<pattern id="tw-rain-{name}" patternUnits="userSpaceOnUse" width="{width}" height="{height}">
      <path fill="#edfaff" d="{d}"/></pattern>'''


def weather_foreground():
    patterns = (_rain_pattern('far', 213, 137, 24, 15, 1.45)
                + _rain_pattern('near', 267, 193, 19, 26, 2.05)
                + _rain_pattern('squall', 312, 161, 26, 38, 2.35))
    # Leave the ferry route and the bridge supports clear of the surface rings.
    rings = []
    for i, (x, y, scale) in enumerate([
            (405, 375, .86), (462, 390, 1.25), (505, 336, .57), (539, 379, 1),
            (579, 369, .8), (620, 336, .55), (343, 339, .52), (493, 368, .82),
            (520, 395, 1.17), (595, 391, 1.12), (389, 333, .6), (669, 346, .7)]):
        rings.append(f'<g transform="translate({x} {y}) scale({scale})">'
                     f'<use href="#tw-drop-ring" class="wx-ring wx-phase-{i % 4}"/></g>')
    return f'''<defs>
      {patterns}
      <clipPath id="tw-wx-clip"><path clip-rule="evenodd" d="M0 0H920V400H0ZM590 39a8 8 0 1 0-16 0a8 8 0 1 0 16 0"/></clipPath>
      <linearGradient id="tw-mist" x2="0" y2="1">
        <stop stop-color="var(--wx-mist)" stop-opacity="0"/>
        <stop offset=".55" stop-color="var(--wx-mist)" stop-opacity=".68"/>
        <stop offset="1" stop-color="var(--wx-mist)" stop-opacity="0"/>
      </linearGradient>
      <radialGradient id="tw-fog">
        <stop stop-color="var(--wx-mist)" stop-opacity=".65"/>
        <stop offset="1" stop-color="var(--wx-mist)" stop-opacity="0"/>
      </radialGradient>
      <path id="tw-drop-ring" fill="none" stroke="#e0fbff" stroke-width="1.2" stroke-linecap="round" d="M-11 0C-11-3 8-3 11-.4M10 1Q4 3-6 2M-6 .3Q-2 1.6 4 .3"/>
    </defs>
    <g class="wx-veil">
      <path fill="url(#tw-mist)" d="M0 62H920V327H0Z"/>
      <g class="wx-fog" fill="url(#tw-fog)">
        <ellipse cx="204" cy="187" rx="351" ry="62"/>
        <ellipse cx="489" cy="219" rx="219" ry="34"/>
        <ellipse cx="826" cy="175" rx="265" ry="57"/>
        <ellipse cx="114" cy="246" rx="339" ry="34"/>
        <ellipse cx="721" cy="265" rx="502" ry="40"/>
      </g>
    </g>
    <g class="wx-precip" clip-path="url(#tw-wx-clip)">
      <g transform="skewX(-10)"><rect class="wx-far" y="-137" width="1010" height="537" fill="url(#tw-rain-far)"/></g>
      <g transform="skewX(-13)"><rect class="wx-near" y="-193" width="1030" height="593" fill="url(#tw-rain-near)"/></g>
      <g transform="skewX(-17)"><rect class="wx-squall" y="-161" width="1050" height="561" fill="url(#tw-rain-squall)"/></g>
      <g class="wx-rings">{''.join(rings)}</g>
    </g>'''
