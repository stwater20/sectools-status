'use strict';
(() => {
  const $ = id => document.getElementById(id);
  const city = $('city'), scene = $('taipei'), frame = $('panorama');
  if (!scene.querySelector('svg') || !city.showModal) return;
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const controls = document.querySelectorAll('.motion');
  const choices = city.querySelectorAll('[data-sky]');
  let inView = true, light = 'auto', paused = motion.matches;
  try {
    const preference = localStorage.getItem('status-sky');
    if ([...choices].some(button => button.dataset.sky === preference)) {
      light = preference;
    }
    paused ||= localStorage.getItem('status-still') === 'yes';
  } catch { /* The controls also work without storage. */ }

  const canvas = scene.querySelector('canvas');
  const ctx = canvas.getContext('2d');
  const bursts = [];
  let raf = 0;
  function clearSky() {
    cancelAnimationFrame(raf);
    raf = 0;
    bursts.length = 0;
    canvas.hidden = true;
  }

  function setSky() {
    const taipei = new Date(Date.now() + 8 * 3600000);
    const hour = taipei.getUTCHours();
    const auto = hour < 6 || hour >= 19 ? 'night' : hour < 16 ? 'dawn' : 'sunset';
    const sky = light === 'auto' ? auto : light;
    $('clock').textContent = '台北 ' + taipei.toISOString().slice(11,16);
    $('skyName').textContent = (light === 'auto' ? '自動 · ' : '') +
      ({dawn:'晨光',sunset:'夕照',night:'星夜'})[sky];
    if (scene.dataset.light !== sky) {
      scene.dataset.light = sky;
      clearSky();
    }
    choices.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.sky === light)));
  }
  choices.forEach(button => button.addEventListener('click', () => {
    light = button.dataset.sky;
    try { localStorage.setItem('status-sky', light); } catch {}
    setSky();
  }));
  // Read the local clock, with no location or weather requests.
  function tick() {
    if (!document.hidden) setSky();
    setTimeout(tick, 60050 - Date.now() % 60000);
  }
  document.addEventListener('visibilitychange', () => { if (!document.hidden) setSky(); });

  function playback() {
    const stop = paused || document.hidden || (!city.open && (!inView || $('panel').open));
    scene.classList.toggle('still', stop);
    if (stop) clearSky();
  }
  function setControls() {
    for (const button of controls) {
      button.title = paused ? '播放動畫' : '暫停動畫';
      button.setAttribute('aria-label', button.title);
      const d = paused ? 'M7 4L20 12 7 20Z' : 'M5.5 4H10V20H5.5ZM14 4H18.5V20H14Z';
      button.innerHTML = '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+d+'"/></svg>';
    }
    scene.title = paused || !ctx ? '' : '點一下天空放煙火';
    $('celebrate').disabled = paused || !ctx;
    $('celebrate').title = paused ? '播放動畫後可放煙火' : '也可以直接點選天空';
    playback();
  }
  controls.forEach(button => button.addEventListener('click', () => {
    paused = !paused;
    try { localStorage.setItem('status-still', paused ? 'yes' : 'no'); } catch {}
    setControls();
  }));
  motion.addEventListener('change', e => {
    paused = e.matches;
    try { paused ||= localStorage.getItem('status-still') === 'yes'; } catch {}
    setControls();
  });
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      playback();
    }).observe($('hero'));
  }
  document.addEventListener('visibilitychange', playback);
  new MutationObserver(playback).observe($('panel'), {attributes:true, attributeFilter:['open']});

  function fitFrame() {
    const scrollable = frame.scrollWidth > frame.clientWidth;
    frame.tabIndex = scrollable ? 0 : -1;
    frame.scrollLeft = (frame.scrollWidth - frame.clientWidth) * .63;
    $('cityHint').lang = scrollable ? 'zh-Hant' : 'en';
    $('cityHint').textContent = scrollable ? '左右滑動看全景' : 'TAIPEI · 25°02′ N';
  }
  function moveScene(parent) {
    clearSky();
    // Reparenting an SVG can restart its CSS animations. Keep each layer's phase,
    // including layers that only began animating after a lighting change.
    const layers = scene.getAnimations?.({subtree:true}) || [];
    const phases = new Map(layers.map(a => [a.effect.target, a.currentTime]));
    parent.append(scene);
    for (const a of scene.getAnimations?.({subtree:true}) || []) {
      const time = phases.get(a.effect.target);
      if (time != null) a.currentTime = time;
    }
  }
  $('openCity').addEventListener('click', () => {
    city.showModal();
    moveScene(frame);
    fitFrame();
    playback();
  });
  function closeCity() {
    moveScene($('vista'));
    city.close();
    playback();
  }
  $('cityClose').addEventListener('click', closeCity);
  city.addEventListener('cancel', e => { e.preventDefault(); closeCity(); });
  city.addEventListener('click', e => {
    if (e.target !== city) return;
    const r = city.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) closeCity();
  });
  window.addEventListener('hashchange', () => { if (city.open) closeCity(); });

  // Short, user-triggered comet trails. Nothing repaints on the canvas while idle.
  const palettes = {
    night: ['#ffad59','#ff80aa','#5efcf9','#bca2ff'],
    sunset: ['#ee475c','#007491','#ff842e','#9551b6'],
    dawn: ['#ff7258','#2768b5','#cd548b','#219591']
  };
  function launch(x, y, offset = 0) {
    if (!ctx || scene.classList.contains('still') || bursts.length >= 6) return;
    const width = scene.clientWidth, height = scene.clientHeight;
    if (!raf) {
      const res = Math.min(2, devicePixelRatio || 1);
      canvas.width = Math.round(width * res);
      canvas.height = Math.round(height * res);
      canvas.hidden = false;
      ctx.setTransform(res,0,0,res,0,0);
      raf = requestAnimationFrame(draw);
    }
    const sky = scene.dataset.light;
    const palette = palettes[sky];
    bursts.push({
      x, y: Math.min(.54 * height, Math.max(y, .13 * height)),
      start: performance.now() + offset,
      scale: (.13 + Math.random() * .085) * height,
      color: palette[Math.floor(Math.random() * palette.length)],
      phase: Math.random() * Math.PI,
      night: sky === 'night'
    });
  }
  function draw(now) {
    const w = scene.clientWidth, h = scene.clientHeight;
    ctx.clearRect(0,0,w,h);
    ctx.lineCap = 'round';
    ctx.save();
    for (let i = bursts.length-1; i >= 0; i--) {
      const b = bursts[i], age = (now - b.start) / 1000;
      if (age >= 2.2) { bursts.splice(i,1); continue; }
      if (age < 0) continue;
      ctx.globalCompositeOperation = b.night ? 'lighter' : 'source-over';
      if (age < .52) {
        const t = age/.52, y = b.y + (.72*h-b.y)*(1-t)**1.55;
        const x = b.x + (1-t)*.065*h;
        const comet = ctx.createLinearGradient(x, y, x, y+.105*h);
        comet.addColorStop(0,'#fffbd7');
        comet.addColorStop(.2,b.color);
        comet.addColorStop(1,b.color+'00');
        ctx.globalAlpha = .96;
        ctx.strokeStyle = comet;
        ctx.lineWidth = Math.max(1.6,h*.006);
        ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+.009*h,y+.105*h);ctx.stroke();
        continue;
      }
      const time = (age-.52)/1.68;
      const radius = p => (1-(1-Math.max(0,p))**3.1) * b.scale;
      // A soft glow builds up and fades behind the individual falling sparks.
      const glow = ctx.createRadialGradient(b.x,b.y,0,b.x,b.y,b.scale*1.18);
      glow.addColorStop(0,b.color+'83');
      glow.addColorStop(1,b.color+'00');
      ctx.globalAlpha = (1-time)**2 * (b.night ? .95 : .49);
      ctx.fillStyle = glow;
      ctx.fillRect(b.x-b.scale*1.2,b.y-b.scale*1.2,b.scale*2.4,b.scale*2.4);
      for (let k=0; k<78; k++) {
        const a = b.phase + k*2.39996;
        const speed = (.9+.11*Math.cos(a*19)) * (k%3 ? 1 : .55);
        const dx = Math.cos(a)*speed, dy = Math.sin(a)*speed;
        const endX = b.x + dx*radius(time), endY = b.y + dy*radius(time)+.105*h*time*time;
        const light = (1-time**1.5) * (.76+.22*Math.sin(k+time*20));
        // Break each arc into a head and three progressively fainter segments.
        ctx.strokeStyle = k%5 === 0 ? '#fff5ba' : b.color;
        let x = endX, y = endY;
        for (let j=0; j<4; j++) {
          const t = Math.max(0,time-(j+1)*(.038+.013*Math.sin(k)));
          ctx.globalAlpha = light * (1-j*.24);
          ctx.lineWidth = Math.max(.92, h*.0037)*(1-time*.4)*(1-j*.12);
          ctx.beginPath();
          ctx.moveTo(x,y);
          x = b.x+dx*radius(t);
          y = b.y+dy*radius(t)+.105*h*t*t;
          ctx.lineTo(x,y);
          ctx.stroke();
          if (!t) break;
        }
        ctx.globalAlpha = light;
        ctx.fillStyle = '#ffffeb';
        const head = h*.0042;
        ctx.fillRect(endX-head/2,endY-head/2,head,head);
      }
      // Broken reflection directly below the explosion on the river.
      ctx.fillStyle = b.color;
      for (let k=0; k<14; k++) {
        ctx.globalAlpha = .29*(1-time)*(1-k/16);
        const size = h*(.018+.075*Math.abs(Math.cos(k*17+time*6)));
        ctx.fillRect(b.x-size/2+Math.sin(k*7+time*6)*.018*h,h*(.784+k*.012),size,h*.004);
      }
    }
    ctx.restore();
    if (bursts.length) raf = requestAnimationFrame(draw);
    else clearSky();
  }
  scene.addEventListener('click', e => {
    const rect = scene.getBoundingClientRect();
    launch(e.clientX-rect.left,e.clientY-rect.top);
  });
  $('celebrate').addEventListener('click', () => {
    const tower = scene.querySelector('.beacon circle:last-child').getBoundingClientRect();
    const bounds = scene.getBoundingClientRect();
    const middle = Math.min(frame.scrollLeft+frame.clientWidth*.65,
      Math.max(frame.scrollLeft+frame.clientWidth*.35, tower.left-bounds.left+tower.width/2));
    const spread = Math.min(bounds.height*.29,frame.clientWidth*.24);
    launch(middle-spread,bounds.height*.215);
    launch(middle+spread,bounds.height*.32,330);
    launch(middle,bounds.height*.18,810);
  });
  // Freeze the live vector layers, not the page around them. The detached SVG
  // has no stylesheet or network dependencies. Draw it directly at poster size.
  function stillFrame() {
    const source = scene.querySelector('.skyline');
    const copy = source.cloneNode(true);
    copy.setAttribute('width','2300');
    copy.setAttribute('height','1000');
    const nodes = source.querySelectorAll('*');
    const ink = ['color','fill','stroke','stop-color'];
    copy.querySelectorAll('*').forEach((node,i) => {
      const original = nodes[i];
      const css = getComputedStyle(original);
      if (node.classList.contains('echo')) {
        node.setAttribute('fill','none');
        node.setAttribute('stroke',css.stroke);
        node.setAttribute('stroke-width','.7');
        node.setAttribute('vector-effect','non-scaling-stroke');
      }
      if (css.display === 'none') node.setAttribute('display','none');
      if (css.opacity !== '1') node.setAttribute('opacity',css.opacity);
      if (css.animationName !== 'none' && css.transform !== 'none') node.setAttribute('transform',css.transform);
      for (const prop of ink) {
        const value = node.getAttribute(prop);
        if (value?.includes('var(') || value === 'currentColor' ||
            (prop==='fill' && node.classList.contains('beacon')) ||
            (prop==='stroke' && node.classList.contains('deck'))) {
          node.setAttribute(prop,css.getPropertyValue(prop));
        }
      }
    });
    return new XMLSerializer().serializeToString(copy);
  }
  let noteTimer;
  $('postcardSave').addEventListener('click',async e=>{
    const button=e.currentTarget;
    button.disabled=true;
    const note=$('saveNote');
    clearTimeout(noteTimer);
    note.hidden=true;
    try {
      const sky=scene.dataset.light;
      const art=new Image();
      const poster=document.createElement('canvas');
      poster.width=2300;
      poster.height=1000;
      const paint=poster.getContext('2d');
      if (!canvas.hidden) paint.drawImage(canvas,0,0,poster.width,poster.height);
      art.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(stillFrame());
      await art.decode();
      paint.globalCompositeOperation='destination-over';
      paint.drawImage(art,0,0,poster.width,poster.height);
      const blob=await new Promise(resolve=>poster.toBlob(resolve,'image/png'));
      const link=document.createElement('a');
      link.href=URL.createObjectURL(blob);
      link.download='SecTools-Taipei-'+sky+'.png';
      link.click();
      setTimeout(()=>URL.revokeObjectURL(link.href),60000);
    } catch {
      note.textContent='未能產生圖片，請稍後再試。';
      note.hidden=false;
      noteTimer=setTimeout(()=>note.hidden=true,5000);
    } finally {
      button.disabled=false;
    }
  });
  window.addEventListener('resize', () => { clearSky(); if (city.open) fitFrame(); });
  tick();
  setControls();
  document.querySelector('.cityTools').hidden = false;
})();
