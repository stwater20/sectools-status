"""A hidden edition of the same panorama, unlocked by the four landmarks."""


def northern_lights():
    # Taper the two ribbons with horizontal gradients, then layer faint copies
    # above the bright rim. Keep all filters in the downloaded SVG as well.
    return '''<g class="polar">
      <defs>
        <linearGradient id="tw-aurora-a">
          <stop stop-color="#67a3ff" stop-opacity=".1"/>
          <stop offset=".2" stop-color="#58ffbe"/>
          <stop offset=".4" stop-color="#2fffd5"/>
          <stop offset=".58" stop-color="#3cfbca" stop-opacity=".33"/>
          <stop offset=".7" stop-color="#54ffc8"/>
          <stop offset=".8" stop-color="#18f5ee"/>
          <stop offset=".93" stop-color="#c288ff"/>
          <stop offset="1" stop-color="#cc76fc" stop-opacity=".12"/>
        </linearGradient>
        <linearGradient id="tw-aurora-b">
          <stop stop-color="#614aff" stop-opacity=".15"/>
          <stop offset=".2" stop-color="#dd94ff"/>
          <stop offset=".45" stop-color="#67dcff"/>
          <stop offset=".6" stop-color="#7a84ff" stop-opacity=".24"/>
          <stop offset=".69" stop-color="#b080fc"/>
          <stop offset=".84" stop-color="#59ffdb"/>
          <stop offset="1" stop-color="#62fdf3" stop-opacity=".2"/>
        </linearGradient>
        <filter id="tw-polarglow" x="-20%" y="-180%" width="140%" height="450%" color-interpolation-filters="sRGB">
          <feGaussianBlur stdDeviation="7 18"/>
        </filter>
        <filter id="tw-polarsoft" x="-15%" y="-30%" width="130%" height="180%" color-interpolation-filters="sRGB">
          <feGaussianBlur stdDeviation="1.2 3.4"/>
        </filter>
        <path id="tw-band" d="M-130 24C70-53 140 174 238 118S257 37 315 45S378 165 596 102S675 34 765 55S870 125 1060 46" fill="none"/>
        <path id="tw-ribbon" d="M-90 100C150-44 83 47 192 69S362 10 436 27S523 135 741 88S858 8 1020 16" fill="none"/>
        <g id="tw-fall" stroke="url(#tw-aurora-a)">
          <use href="#tw-band" stroke-width="59" transform="translate(9 -33)" opacity=".68" filter="url(#tw-polarglow)"/>
          <use href="#tw-band" stroke-width="38" transform="translate(20 -62)" opacity=".34" filter="url(#tw-polarglow)"/>
          <use href="#tw-band" stroke-width="12" transform="translate(1 -7)" opacity=".55" filter="url(#tw-polarsoft)"/>
          <use href="#tw-band" stroke-width="3" opacity=".32" filter="url(#tw-polarsoft)"/>
        </g>
      </defs>
      <g class="curtain curtain-1" stroke="url(#tw-aurora-b)">
        <use href="#tw-ribbon" stroke-width="54" transform="translate(-11 -31)" opacity=".7" filter="url(#tw-polarglow)"/>
        <use href="#tw-ribbon" stroke-width="14" transform="translate(-3 -9)" opacity=".53" filter="url(#tw-polarsoft)"/>
      </g>
      <g class="curtain"><use href="#tw-fall"/></g>
    </g>'''
