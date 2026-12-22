"""Side elevations for the Taipei illustration. Rail and water are at y=0."""


def metro():
    """Four-car light metro facing right, 118 × 12 scene units."""
    cars = ['<g fill="#123c51"><path d="M26-8h66v5H26z"/>']
    for i, x in enumerate((0, 29.75, 59.5, 89.25)):
        cab = i == 0 or i == 3
        position = 'translate(28.75) scale(-1 1)' if i == 0 else f'translate({x})'
        nose = 'H24.5Q27-10.9 28.75-5v1.2Q28.75-1.6 26-1.6' if cab else 'H28q.75 0 .75.8v7.7q0 .8-.75.8'
        cars.append(f'''<g transform="{position}">
          <path d="M1-2.7h26v1.5h-1.5V0h-5v-1.2h-13V0h-5v-1.2H1z"/>
          <path fill="#7a9ba1" d="M4-10.7l.9-1.3h5.5l1 1.3m3 0 .9-1.3h5.5l1 1.3"/>
          <path fill="#fff7e3" d="M0-10.1q0-.8.8-.8{nose}H.8Q0-1.6 0-2.4Z"/>
          <path fill="#bad3d4" d="M3-9.7h5.9V-2H3zm15.4 0h5.9V-2h-5.9z"/>
          <path d="M.6-9.4h23.7v4.1H.6z"/>
          <path fill="var(--cabin,#ffebc7)" d="M1-9h1.7v3H1zm8.5 0h3.9v3H9.5zm4.5 0h3.8v3H14z"/>
          <path fill="#80c2c3" d="M3.6-9h2.1v3H3.6zm2.7 0h2v3h-2zm12.7 0h2v3h-2zm2.7 0h2v3h-2z"/>
          <path fill="#138d9c" d="M0-3.2h26.6l-.8 1.6H.8Q0-1.6 0-2.4Z"/>
          <path fill="#f5ab31" d="M0-5.1h24.3V-4H0z"/>
          <path stroke="#21485c" stroke-width=".33" d="M6-9.5v7.8m15.3-7.8v7.8"/>''')
        # Seated passengers and slanting reflections vary along the platform.
        passenger = (11, 16.5, 10.6, 15.2)[i]
        cars.append(f'''<path transform="translate({passenger} -6)" d="M-1 0q0-.65.65-.78a.64.64 0 1 1 .7 0Q1-.65 1 0z"/>
          <path fill="#fff" opacity=".45" d="M5-9h.7l-1.4 3h-.7zm11 0h1.4L16-6h-1.4z"/>''')
        if cab:
            lamp = '#ff6746' if i == 0 else '#fff9b2'
            cars.append(f'''<path fill="#10344b" d="M24.5-9.8h2.1Q28-8 28.75-5l-4.25.6z"/>
              <path fill="#5f9fae" d="M25-9h1.4l1.5 3.3-2.9.4z"/>
              <path d="M24.4-4.3l4.35-.7q0 3-2.35 3.3h-2z"/>
              <path fill="{lamp}" d="M26-3.8l2.65-.55-.3 1.25-2.35.3z"/>''')
        else:
            cars.append('''<path d="M24.3-9.4h3.8v4.1h-3.8z"/>
              <path fill="var(--cabin,#ffebc7)" d="M25-9h2.6v3H25z"/>
              <path fill="#f5ab31" d="M24.3-5.1h4.45V-4H24.3z"/>''')
        cars.append('</g>')
    return ''.join(cars).replace('\n          ', '') + '</g>'


def ferry():
    """A twin-deck river boat facing right, 55 × 21 scene units."""
    return '''<g fill="#103c55">
      <path fill="none" stroke="#204c61" stroke-width=".55" d="M2-5v-4h7m-4 0v4m25-10v-5.6m-3 2.3h6M42-7h10v2m-4-2v2"/>
      <path fill="#ed5641" d="M30-20.3q-2.4-1-4.4-.1t-4.2-.1l1.5 1.6-1.9 1q2.8 1 4.7.1t4.3 0z"/>
      <path fill="#fff0ce" d="M30-18.8v1q-2.4-.9-4.3 0v-1q2-.9 4.3 0"/>
      <circle cx="30" cy="-20.5" r=".5" fill="#fff9b1"/>
      <path fill="#fff5dc" d="M7-5v-5h7v-4.7h24L41-10h1.6l3.2 5z"/>
      <path fill="#356277" d="M13-16h25l1.8 1.8H12zM6-10.6h37l1.1 1H5z"/>
      <path fill="#ee6647" d="M12-16.6h25l1.8 1.6H11z"/>
      <path fill="#ffc871" d="M12-16.6h25l.6.5H12z"/>
      <path d="M14-14h16v3.4H14zm17.7 0h6.1l2.5 3.4h-8.6zM7.5-9.4h34.7l2.2 3.6H7.5z"/>
      <path fill="var(--cabin,#ffebc7)" d="M15-13.6h4v2.5h-4zm4.9 0h4v2.5h-4zm4.9 0h4v2.5h-4zm7.5 0h2.8v2.5h-2.8zm3.6 0h1.6l1.8 2.5h-3.4zM9-9h4v2.7H9zm5 0h4v2.7h-4zm5 0h4v2.7h-4zm5 0h4v2.7h-4zm5 0h4v2.7h-4zm5 0h3v2.7h-3zm4 0h4l1.6 2.7H38z"/>
      <path fill="#227a86" d="M15-11.1v-2.5h1.7l-1 2.5zm5 0v-2.5h1.8l-1 2.5zm18 4.8V-9h2l-1.2 2.7z"/>
      <path stroke="#fff1cf" stroke-width=".6" d="M6-6l7-5m-6 3.4h3m-1.1-1.3h3"/>
      <path fill="#fff6da" d="M0-5.9h39q8 0 16-2.1l-5 6-5 2H6Q1-1 0-5.9z"/>
      <path fill="#126d7a" d="M.4-4.7h39Q46-4.7 54-7l-4 5-5 2H6Q2-1 .4-4.7Z"/>
      <path d="M1.4-3h34q11 0 17-2.5L50-2l-5 2H6Q3-1 1.4-3z"/>
      <path fill="#eb6345" d="M2.8-1.8h33Q47-1.8 50-2l-5 2H6Q4.4-.4 2.8-1.8z"/>
      <path fill="#fff0cc" d="M30-4h1.7v.8H30zm3 0h1.7v.8H33zm3 0h1.7v.8H36z"/>
      <circle cx="10" cy="-5.7" r="1.7" fill="none" stroke="#f05c39" stroke-width="1.1"/>
      <path stroke="#fff6dc" stroke-width=".8" d="M10-7.9v1m0 2.4v1M7.8-5.7h1m2.4 0h1"/>
      <circle cx="38.6" cy="-15" r=".75" fill="#ffe895"/>
      <circle cx="44" cy="-9.8" r=".8" fill="#71f3c3"/>
    </g>'''.replace('\n      ', '').replace('\n    ', '')
