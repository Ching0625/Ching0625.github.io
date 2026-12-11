(() => {
  'use strict';

  const $ = (id) => document.getElementById(id);
  const tabs = [...document.querySelectorAll('.project-tab')];
  const panes = { eco: $('pane-eco'), lift: $('pane-lift') };
  let current = 'eco', core = null, lastFrame = performance.now(), ecoAccumulator = 0, liftAccumulator = 0, buildingNeedsPaint = false;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const liftVisual = [null, null, null];
  const buildingImage = new Image(); let buildingImageReady = false, buildingArtKey = '', buildingArtPending = false;
  buildingImage.onload = () => { buildingImageReady = true; buildingArtKey = ''; if (current === 'lift') { drawBuildingArt(); drawBuilding(); } };
  buildingImage.onerror = () => { buildingImageReady = false; buildingArtKey = ''; };
  buildingImage.src = new URL('./assets/cat-building-reference.jpeg', document.baseURI).href;
  function catCoatById(id){const palette=[{fur:'#efaa57',patch:'#b86732',iris:'#85a54a'},{fur:'#f6eee1',patch:'#d18b56',iris:'#a6a945'},{fur:'#373437',patch:'#141418',iris:'#c8ad58'},{fur:'#fffaf0',patch:'#d6d0c4',iris:'#a6a945'},{fur:'#eee9df',patch:'#222126',iris:'#a2a94c'},{fur:'#c9a078',patch:'#75513a',iris:'#a4a849'}];return palette[Math.abs(Number(id)||0)%palette.length];}
  const COLORS = { plant: '#24a99a', consumer: '#ef8cae', lifts: ['#56b89e', '#819de7', '#f1a45e'] };
  const CATS = ['🐱', '🐈', '🐈‍⬛', '😺', '😸', '😻', '😽', '🙀', '🐈‍⬛', '😹'];
  const CAT_COATS = [
    { fur: '#f0b77a', patch: '#493a36', iris: '#8aab46', blaze: false },
    { fur: '#f4f0e5', patch: '#514943', iris: '#a5ac51', blaze: true },
    { fur: '#c9c7c0', patch: '#4a4745', iris: '#c7aa57', blaze: false },
    { fur: '#f7e7c9', patch: '#cb762e', iris: '#91a548', blaze: true },
    { fur: '#e3ab74', patch: '#342d2c', iris: '#b5a84e', blaze: false },
    { fur: '#eee7dc', patch: '#867365', iris: '#829946', blaze: true },
    { fur: '#d4d2ca', patch: '#77736d', iris: '#b3a64d', blaze: false },
    { fur: '#f5d29e', patch: '#f5f1e8', iris: '#788d43', blaze: true }
  ];
  const safeFloor = (f) => f === 10 ? 'A' : f === 11 ? 'B' : f === 12 ? 'C' : String(f);
  const put = (id, value) => { $(id).textContent = String(value); };
  const fmt = (value) => new Intl.NumberFormat('zh-Hant').format(Number.isFinite(value) ? value : 0);
  const eCall = (name, ...args) => { if (!core || typeof core[`eco_${name}`] !== 'function') return 0; return core[`eco_${name}`](...args); };
  const lCall = (name, ...args) => { if (!core || typeof core[`lift_${name}`] !== 'function') return 0; return core[`lift_${name}`](...args); };

  function setBadge(id, running, detail = '') {
    const badge = $(id); badge.classList.toggle('running', running); badge.classList.toggle('ended', !running && Boolean(detail));
    const message = detail || (running ? '正在運行' : '已暫停'); badge.lastChild.textContent = message;
  }

  function showEvents(id, items) {
    const host = $(id); host.replaceChildren();
    if (!items.length) {
      const li = document.createElement('li'); li.className = 'event-empty'; li.textContent = id === 'eco-events' ? '世界安靜下來了，等待下一個時間步。' : '目前沒有新的派車事件。'; host.append(li); return;
    }
    for (const [stamp, message, extra] of items) {
      if (id === 'lift-events' && host.classList.contains('visually-hidden')) continue;
      const li = document.createElement('li'); const mark = document.createElement('span'); mark.className = 'event-mark' + (extra ? ' event-mark-' + extra : ''); mark.textContent = extra === 'consumer' ? '●' : extra === 'lift' ? '↗' : '◆';
      const copy = document.createElement('span'); copy.textContent = message || '模擬狀態已更新。';
      const time = document.createElement('time'); time.textContent = stamp;
      li.append(mark, copy, time); host.append(li);
    }
  }

  function drawFuzzyCat(ctx, x, y, size, variant = 0, blink = 0) {
    const coat = CAT_COATS[Math.abs(variant) % CAT_COATS.length], s = size / 48;
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    ctx.shadowColor = 'rgba(83, 55, 39, .16)'; ctx.shadowBlur = 3; ctx.shadowOffsetY = 1;
    // 頭和耳朵的圓潤剪影，外圈鬆鬆的短毛由一圈小筆觸形成。
    ctx.beginPath(); ctx.moveTo(-21,-5); ctx.lineTo(-23,-20); ctx.quadraticCurveTo(-24,-25,-19,-22); ctx.lineTo(-9,-16); ctx.quadraticCurveTo(0,-20,9,-16); ctx.lineTo(19,-23); ctx.quadraticCurveTo(24,-25,23,-19); ctx.lineTo(21,-5); ctx.quadraticCurveTo(26,4,20,13); ctx.quadraticCurveTo(14,23,0,22); ctx.quadraticCurveTo(-15,23,-21,12); ctx.quadraticCurveTo(-27,4,-21,-5); ctx.closePath();
    ctx.fillStyle = coat.fur; ctx.strokeStyle = '#413b39'; ctx.lineWidth = 2.2; ctx.fill(); ctx.stroke(); ctx.shadowColor = 'transparent';
    // 斑紋像貼布般柔和地落在額頭與臉頰。
    ctx.fillStyle = coat.patch; ctx.globalAlpha = .82;
    if (variant % 3 === 0) { ctx.beginPath(); ctx.ellipse(0,-13,4,7,0,0,Math.PI*2); ctx.ellipse(-13,1,3,6,-.5,0,Math.PI*2); ctx.ellipse(13,2,3,6,.5,0,Math.PI*2); ctx.fill(); }
    else if (variant % 3 === 1) { ctx.beginPath(); ctx.ellipse(-10,-5,7,9,-.35,0,Math.PI*2); ctx.ellipse(13,5,6,9,.4,0,Math.PI*2); ctx.fill(); }
    else { ctx.beginPath(); ctx.moveTo(-5,-19); ctx.lineTo(2,-18); ctx.lineTo(-2,-6); ctx.lineTo(-8,-6); ctx.closePath(); ctx.moveTo(7,-19); ctx.lineTo(12,-17); ctx.lineTo(5,-7); ctx.lineTo(1,-8); ctx.closePath(); ctx.fill(); }
    ctx.globalAlpha = 1;
    // 耳內側和奶油色口鼻區。
    ctx.fillStyle = '#e998a7'; ctx.beginPath(); ctx.moveTo(-20,-19); ctx.lineTo(-11,-14); ctx.lineTo(-17,-8); ctx.closePath(); ctx.moveTo(20,-19); ctx.lineTo(11,-14); ctx.lineTo(17,-8); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#fff5e7'; ctx.beginPath(); ctx.ellipse(0,9,9,6,0,0,Math.PI*2); ctx.ellipse(-8,7,7,5,-.2,0,Math.PI*2); ctx.ellipse(8,7,7,5,.2,0,Math.PI*2); ctx.fill();
    const eyeY = 1, eyeH = blink > .87 ? 1.5 : 7;
    for (const ex of [-10,10]) { ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.ellipse(ex,eyeY,5.6,eyeH,0,0,Math.PI*2); ctx.fill(); if (eyeH > 2) { ctx.fillStyle = coat.iris; ctx.beginPath(); ctx.ellipse(ex,eyeY+.5,3.5,5.2,0,0,Math.PI*2); ctx.fill(); ctx.fillStyle = '#292729'; ctx.beginPath(); ctx.ellipse(ex,eyeY+.5,1.5,3.5,0,0,Math.PI*2); ctx.fill(); ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(ex-1,eyeY-2,1.2,0,Math.PI*2);ctx.fill(); } else { ctx.strokeStyle='#463e3b';ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(ex-4,eyeY);ctx.quadraticCurveTo(ex,eyeY-1,ex+4,eyeY);ctx.stroke(); } }
    ctx.fillStyle='#cf7886'; ctx.beginPath();ctx.moveTo(-2,7);ctx.quadraticCurveTo(0,5,2,7);ctx.quadraticCurveTo(0,10,-2,7);ctx.fill();
    ctx.strokeStyle='#554844';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(0,9);ctx.quadraticCurveTo(-3,13,-6,11);ctx.moveTo(0,9);ctx.quadraticCurveTo(3,13,6,11);ctx.stroke();
    ctx.strokeStyle='#86796e';ctx.lineWidth=.7; for (const side of [-1,1]) { ctx.beginPath();ctx.moveTo(side*7,9);ctx.lineTo(side*19,6);ctx.moveTo(side*8,12);ctx.lineTo(side*19,14);ctx.stroke(); }
    // 柔軟毛尖沿臉頰邊緣稀疏排列，保留可愛布偶質感。
    ctx.strokeStyle='rgba(255,255,255,.7)';ctx.lineWidth=.8;for(let k=0;k<9;k++){const a=Math.PI*.12+k*Math.PI*.76/8;ctx.beginPath();ctx.moveTo(Math.cos(a)*21,Math.sin(a)*16+1);ctx.lineTo(Math.cos(a)*24,Math.sin(a)*18+1);ctx.stroke();}
    ctx.restore();
  }

  // A compact full-body resident sprite with a coat pattern fixed by passenger ID.
  function drawResidentCat(ctx,x,y,size,id,pose=0){
    const coat=catCoatById(id),s=size/48;ctx.save();ctx.translate(x,y);ctx.scale(s,s);
    ctx.fillStyle='rgba(71,48,31,.18)';ctx.beginPath();ctx.ellipse(0,17,20,5,0,0,Math.PI*2);ctx.fill();
    ctx.strokeStyle=coat.fur;ctx.lineWidth=5;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(-13,11);ctx.bezierCurveTo(-27,6,-22,-6,-17,-4);ctx.stroke();
    ctx.fillStyle=coat.fur;ctx.strokeStyle='#624735';ctx.lineWidth=1.3;ctx.beginPath();ctx.ellipse(0,8,14,10,0,0,Math.PI*2);ctx.fill();ctx.stroke();
    if(id%6===0||id%6===3){ctx.fillStyle=coat.patch;ctx.beginPath();ctx.ellipse(-5,5,5,6,-.3,0,Math.PI*2);ctx.ellipse(5,11,4,3,.2,0,Math.PI*2);ctx.fill();}
    else if(id%6===1||id%6===5||id%6===4){ctx.fillStyle=coat.patch;ctx.beginPath();ctx.ellipse(-5,8,5,8,-.45,0,Math.PI*2);ctx.ellipse(7,7,4,6,.5,0,Math.PI*2);ctx.fill();}
    for(const lx of [-8,8]){ctx.fillStyle=coat.fur;ctx.beginPath();ctx.ellipse(lx,16,3.3,4.2,0,0,Math.PI*2);ctx.fill();ctx.stroke();}
    ctx.save();ctx.translate(0,-6);ctx.beginPath();ctx.moveTo(-16,-3);ctx.lineTo(-15,-19);ctx.quadraticCurveTo(-14,-22,-10,-18);ctx.lineTo(-5,-14);ctx.quadraticCurveTo(0,-16,5,-14);ctx.lineTo(11,-19);ctx.quadraticCurveTo(15,-22,16,-18);ctx.lineTo(16,-4);ctx.quadraticCurveTo(18,8,0,9);ctx.quadraticCurveTo(-18,8,-16,-3);ctx.closePath();ctx.fillStyle=coat.fur;ctx.strokeStyle='#624735';ctx.lineWidth=1.5;ctx.fill();ctx.stroke();
    ctx.fillStyle=coat.patch;ctx.globalAlpha=.84;if(id%6===0||id%6===3){ctx.beginPath();ctx.ellipse(-9,-5,5,6,-.4,0,Math.PI*2);ctx.ellipse(9,0,4,6,.5,0,Math.PI*2);ctx.fill();}else if(id%6===5||id%6===4){ctx.beginPath();ctx.moveTo(-4,-17);ctx.lineTo(0,-16);ctx.lineTo(-2,-7);ctx.lineTo(-7,-8);ctx.closePath();ctx.moveTo(5,-17);ctx.lineTo(10,-16);ctx.lineTo(6,-7);ctx.lineTo(2,-8);ctx.closePath();ctx.fill();}ctx.globalAlpha=1;
    ctx.fillStyle='#e99aa6';ctx.beginPath();ctx.moveTo(-14,-17);ctx.lineTo(-10,-14);ctx.lineTo(-13,-11);ctx.closePath();ctx.moveTo(14,-17);ctx.lineTo(10,-14);ctx.lineTo(13,-11);ctx.closePath();ctx.fill();
    ctx.fillStyle='#fff6e9';for(const ex of [-6,6]){ctx.beginPath();ctx.ellipse(ex,-4,2,2.6,0,0,Math.PI*2);ctx.fill();ctx.fillStyle='#31402f';ctx.beginPath();ctx.arc(ex,-4,1.1,0,Math.PI*2);ctx.fill();ctx.fillStyle='#fff6e9';}
    ctx.fillStyle='#ca7780';ctx.beginPath();ctx.arc(0,2,1.4,0,Math.PI*2);ctx.fill();ctx.strokeStyle='#705047';ctx.lineWidth=.7;for(const side of [-1,1]){ctx.beginPath();ctx.moveTo(side*5,2);ctx.lineTo(side*12,0);ctx.moveTo(side*5,4);ctx.lineTo(side*12,6);ctx.stroke();}ctx.restore();ctx.restore();
  }

  function drawEco(now = performance.now()) {
    const canvas = $('eco-canvas'); if (!canvas || !core) return;
    const bounds = canvas.getBoundingClientRect(); if (!bounds.width || !bounds.height) return;
    const dpr = Math.min(devicePixelRatio || 1, 2), cellW = bounds.width / 80, cellH = bounds.height / 24;
    if (canvas.width !== Math.round(bounds.width * dpr) || canvas.height !== Math.round(bounds.height * dpr)) { canvas.width = Math.round(bounds.width * dpr); canvas.height = Math.round(bounds.height * dpr); }
    const ctx = canvas.getContext('2d'); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.fillStyle = '#fff7e8'; ctx.fillRect(0, 0, bounds.width, bounds.height);
    for (let i = 0; i < 1920; i++) {
      const type = eCall('get_cell', i); if (!type) continue;
      const x = (i % 80) * cellW, y = Math.floor(i / 80) * cellH, cx = x + cellW / 2, cy = y + cellH / 2;
      ctx.fillStyle = type === 1 ? 'rgba(63,143,123,.035)' : 'rgba(200,116,141,.045)';
      ctx.beginPath(); ctx.roundRect(x + .2, y + .2, Math.max(1, cellW - .4), Math.max(1, cellH - .4), Math.min(3, cellH * .3)); ctx.fill();
      ctx.save();
      const size = Math.max(3, Math.min(cellW, cellH) * .80);
      if (eCall('get_symbols')) {
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = `900 ${Math.max(6, size * 1.35)}px sans-serif`;
        ctx.lineWidth = Math.max(.75, size * .12); ctx.strokeStyle = '#fff9ed'; ctx.lineJoin = 'round'; ctx.strokeText(type === 1 ? '魚' : '貓', cx, cy + .3); ctx.fillStyle = type === 1 ? '#087d72' : '#bd496f'; ctx.fillText(type === 1 ? '魚' : '貓', cx, cy + .3);
      } else drawEcoCritter(ctx, cx, cy, size, type);
      ctx.restore();
    }
      if (eCall('get_grid')) { ctx.beginPath(); ctx.strokeStyle = 'rgba(80, 126, 99, .10)'; ctx.lineWidth = .45; for (let c = 1; c < 80; c++) { const x = c * cellW; ctx.moveTo(x, 0); ctx.lineTo(x, bounds.height); } for (let r = 1; r < 24; r++) { const y = r * cellH; ctx.moveTo(0, y); ctx.lineTo(bounds.width, y); } ctx.stroke(); }
  }

  function drawEcoCritter(ctx, x, y, size, type) {
    ctx.save(); ctx.translate(x, y); ctx.scale(size / 20, size / 20);
    ctx.lineWidth = 1.15; ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.strokeStyle = type === 1 ? '#52877a' : '#966675';
    if (type === 1) {
      ctx.fillStyle = '#76b4a2'; ctx.beginPath(); ctx.ellipse(-1, 0, 8, 6, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#76b4a2'; ctx.beginPath(); ctx.moveTo(6, 0); ctx.lineTo(12, -5); ctx.lineTo(12, 5); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#34534d'; ctx.beginPath(); ctx.arc(-5, -2, 1, 0, Math.PI * 2); ctx.fill();
    } else {
      ctx.fillStyle = '#e3a6b8'; ctx.beginPath(); ctx.moveTo(-8, -3); ctx.lineTo(-7, -10); ctx.lineTo(-1, -6); ctx.lineTo(2, -6); ctx.lineTo(8, -10); ctx.lineTo(9, -2); ctx.quadraticCurveTo(11, 6, 0, 9); ctx.quadraticCurveTo(-11, 7, -8, -3); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#ffe0e8'; ctx.beginPath(); ctx.moveTo(-6, -7); ctx.lineTo(-6, -4); ctx.lineTo(-3, -5); ctx.closePath(); ctx.moveTo(6, -7); ctx.lineTo(3, -5); ctx.lineTo(7, -4); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#fff7ef'; for (const ex of [-4, 4]) { ctx.beginPath(); ctx.ellipse(ex, 0, 1.4, 2, 0, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#3c2830'; ctx.beginPath(); ctx.ellipse(ex, .4, .75, 1.5, 0, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#fff7ef'; }
      ctx.fillStyle = '#8e4054'; ctx.beginPath(); ctx.moveTo(-1.3, 3); ctx.quadraticCurveTo(0, 1.8, 1.3, 3); ctx.quadraticCurveTo(0, 5, -1.3, 3); ctx.fill();
    }
    ctx.restore();
  }

  function drawChart() {
    const canvas = $('eco-chart'); if (!canvas || !core) return; const r = canvas.getBoundingClientRect(); if (!r.width || !r.height) return;
    const dpr = Math.min(devicePixelRatio || 1, 2); canvas.width = Math.round(r.width * dpr); canvas.height = Math.round(r.height * dpr);
    const ctx = canvas.getContext('2d'); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, r.width, r.height);
    const left = 39, right = 10, top = 10, bottom = 20, w = Math.max(1, r.width - left - right), h = Math.max(1, r.height - top - bottom), n = eCall('get_hist_count');
    const maxVal = Math.max(100, ...Array.from({ length: n }, (_, i) => Math.max(eCall('get_hist', i, 0), eCall('get_hist', i, 1))));
    ctx.font = '10px ui-monospace, monospace'; ctx.fillStyle = '#71807a'; ctx.textAlign = 'right';
    for (let k = 0; k <= 2; k++) { const y = top + h * (1 - k / 2); ctx.strokeStyle = 'rgba(200,218,207,.10)'; ctx.beginPath(); ctx.moveTo(left, y); ctx.lineTo(r.width - right, y); ctx.stroke(); ctx.fillText(fmt(Math.round(maxVal * k / 2)), left - 7, y + 3); }
    if (!n) return;
    for (const [kind, color] of [[0, COLORS.plant], [1, COLORS.consumer]]) { ctx.strokeStyle = color; ctx.lineWidth = 1.8; ctx.beginPath(); for (let i = 0; i < n; i++) { const x = left + (n < 2 ? 0 : i * w / (n - 1)), y = top + h * (1 - eCall('get_hist', i, kind) / maxVal); if (!i) ctx.moveTo(x, y); else ctx.lineTo(x, y); } ctx.stroke(); }
    ctx.textAlign = 'left'; ctx.fillStyle = '#71807a'; ctx.fillText('較早', left, r.height - 3); ctx.textAlign = 'right'; ctx.fillText('目前', r.width - right, r.height - 3);
  }

  function paintEcoStats() {
    const p = eCall('get_plants'), c = eCall('get_consumers'), use = p + c, capacity = eCall('get_capacity');
    put('eco-time', fmt(eCall('get_time'))); put('eco-producers', fmt(p)); put('eco-consumers', fmt(c)); put('eco-usage', `${(use / capacity * 100).toFixed(1)}%`); put('eco-empty', `剩餘 ${fmt(capacity - use)} 格`); put('eco-births', fmt(eCall('get_births'))); put('eco-eaten', fmt(eCall('get_eaten'))); put('eco-starved', fmt(eCall('get_starved')));
    const terminal = eCall('get_terminal'), ended = terminal === 1 ? '族群已全部消失' : terminal === 2 ? '生產者佔滿所有棲地' : '';
    setBadge('eco-status', Boolean(eCall('get_running')), ended);
    const end = $('eco-ending'); end.hidden = !terminal; end.textContent = terminal ? `模擬已終止｜${ended}，時間停在第 ${fmt(eCall('get_time'))} 單位。重新開始可建立新的生態世界。` : '';
    $('eco-play').textContent = eCall('get_running') ? 'Ⅱ　暫停' : '▶　開始'; $('eco-play').disabled = Boolean(terminal); $('eco-step').disabled = Boolean(terminal); $('eco-add-p').disabled = p + c + 20 > capacity; $('eco-add-c').disabled = p + c + 10 > capacity;
    const hist = eCall('get_hist_count'); if ($('eco-chart').dataset.last !== `${hist}-${eCall('get_time')}`) { drawChart(); $('eco-chart').dataset.last = `${hist}-${eCall('get_time')}`; }
    const events = []; for (let i = 0; i < eCall('get_events'); i++) { const k = eCall('get_event', i, 0), row = eCall('get_event', i, 1), col = eCall('get_event', i, 2); const where = `（第 ${row + 1} 列、第 ${col + 1} 欄）`; const dict = { 1: ['新生產者在棲地中萌芽' + where, 'producer'], 2: ['消費者成功捕食一隻生產者' + where, 'consumer'], 3: ['消費者進食後繁殖，新個體加入棲地' + where, 'consumer'], 4: ['一隻消費者因連續四個時間單位未進食而死亡' + where, 'consumer'], 5: ['所有生物已消失，模擬停止。', ''], 6: ['所有格子都被生產者佔滿，模擬停止。', ''], 10: [`棲地初始化完成：${fmt(eCall('get_event', i, 1))} 隻生產者、${fmt(eCall('get_event', i, 2))} 隻消費者。`, 'producer'], 11: [eCall('get_event', i, 1) === 1 ? `手動加入 ${fmt(eCall('get_event', i, 2))} 隻生產者。` : `手動加入 ${fmt(eCall('get_event', i, 2))} 隻消費者。`, eCall('get_event', i, 1) === 1 ? 'producer' : 'consumer'] }; const item = dict[k] || ['生態系狀態有所變化。', '']; events.push([`T+${fmt(eCall('get_event', i, 4))}`, item[0], item[1]]); }
      showEvents('eco-events', events.map(([stamp, message, kind]) => [stamp, message.replaceAll('生產者', '小魚').replaceAll('消費者', '貓咪'), kind]));
  }

  function positionCanvas(canvas, event) { const r = canvas.getBoundingClientRect(); return { x: (event.clientX - r.left) * (canvas.clientWidth / r.width), y: (event.clientY - r.top) * (canvas.clientHeight / r.height), w: canvas.clientWidth, h: canvas.clientHeight }; }
  // Coordinates map directly to the reference illustration's 2304 × 1728 plane.
  function buildingLayout(width, height) { const sx = width / 2304, sy = height / 1728, x = 112 * sx, stay = 650 * sx, shaftX = 764 * sx, shaft = 774 * sx, waitX = 1538 * sx, wait = 690 * sx, top = 203 * sy, floorH = 124 * sy; return { x, stay, shaftX, shaft, waitX, wait, top, floorH, sx, sy }; }
  function floorCoordinates(layout) { return Array.from({ length: 12 }, (_, index) => layout.top + (11.5 - index) * layout.floorH); }
  function floorYAt(layout, floor) { return layout.top + (12.5 - Math.max(1, Math.min(12, floor))) * layout.floorH; }
  function canvasContext(canvas) { const r = canvas.getBoundingClientRect(); if (!r.width || !r.height) return null; const dpr = Math.min(devicePixelRatio || 1, 2), w = Math.round(r.width * dpr), h = Math.round(r.height * dpr); if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; } const ctx = canvas.getContext('2d'); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); return { ctx, width: r.width, height: r.height }; }
  function drawBuildingArt() {
    const canvas = $('lift-art-canvas'); if (!canvas) return; const surface = canvasContext(canvas); if (!surface) return; const { ctx, width: w, height: h } = surface, b = buildingLayout(w, h), floorY = floorCoordinates(b), floorH = b.floorH;
    ctx.clearRect(0, 0, w, h);
    if (buildingImageReady) {
      ctx.fillStyle = '#fff7e5'; ctx.fillRect(0, 0, w, h);
      ctx.drawImage(buildingImage, 0, 0, w, h);
      // Soft-edged retouching hides only the static occupants and car interiors;
      // the original furniture, rails, cables, pulleys, walls and floorboards stay visible.
      const patch = (x, y, width, height, tint, radius) => { ctx.save(); ctx.shadowColor = tint; ctx.shadowBlur = radius; ctx.fillStyle = tint; ctx.beginPath(); ctx.roundRect(x, y, width, height, radius * .55); ctx.fill(); ctx.restore(); };
      const sx=b.sx, sy=b.sy;
      for(let row=0;row<12;row++){
        const yy=(203+row*124)*sy;
        // Preserve the richly illustrated rooms as the lounge / waiting-zone backdrop.
      }
      // Repaint elevator wells while keeping the illustrated rails and floor crossbars.
      // Clear entire shaft interiors to provide clean travel space, preserve outside trim/cables/pulleys.
      const wellLeft=[770,1028,1286], wellTop=258, wellBottom=1700, wellColors=['#f5e4d3','#dfe2ee','#f5e6d1'];
      const eraseWell=(lane,y,h)=>{const x=wellLeft[lane],color=wellColors[lane];ctx.save();ctx.beginPath();ctx.rect(x*sx,y*sy,224*sx,h*sy);ctx.clip();ctx.fillStyle=color;ctx.fillRect(x*sx,y*sy,224*sx,h*sy);ctx.restore();};
      for(let lane=0;lane<3;lane++)eraseWell(lane,wellTop,wellBottom-wellTop);
      // restore the original horizontal shaft floor bars and rails above the clean fill
      for(let lane=0;lane<3;lane++){const x=wellLeft[lane]*sx;for(let row=0;row<12;row++){const y=(203+row*124)*sy;ctx.fillStyle=wellColors[lane];ctx.fillRect(x+2*sx,y,220*sx,13*sy);ctx.strokeStyle='#bd8b68';ctx.lineWidth=Math.max(.8,2*sx);ctx.beginPath();ctx.moveTo(x+2*sx,y+13*sy);ctx.quadraticCurveTo(x+110*sx,y+18*sy,x+222*sx,y+13*sy);ctx.stroke();}}
      for(let lane=0;lane<3;lane++){const lx=(776+lane*258)*sx;ctx.strokeStyle=['#b77a56','#7f7ba8','#c3a052'][lane];ctx.lineWidth=Math.max(1,2*sx);ctx.beginPath();ctx.moveTo(lx+20*sx,246*sy);ctx.lineTo(lx+20*sx,1690*sy);ctx.moveTo(lx+220*sx,246*sy);ctx.lineTo(lx+220*sx,1690*sy);ctx.stroke();}
      // Leave prominent lift headings and shaft pulleys crisp above the movement area.
      ctx.textAlign='center';ctx.textBaseline='middle';ctx.font=`800 ${Math.max(7,10*sx)}px sans-serif`;
      const colors=['#e88a49','#7188c7','#cba83f'];for(let lane=0;lane<3;lane++){const cx=(902+lane*258)*sx;ctx.fillStyle='#fff0dd';ctx.strokeStyle=colors[lane];ctx.lineWidth=Math.max(1,2*sx);ctx.beginPath();ctx.roundRect(cx-46*sx,184*sy,92*sx,30*sy,7*sx);ctx.fill();ctx.stroke();ctx.fillStyle='#65452d';ctx.fillText(`0${lane+1} 號電梯`,cx,199*sy);}
      return;
    }
    ctx.fillStyle = '#fff7e5'; ctx.fillRect(0, 0, w, h);
    const stroke = '#8a5335', ink = '#65412d', trim = '#b57850'; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    ctx.strokeStyle = stroke; ctx.lineWidth = Math.max(2, w * .003); ctx.beginPath(); ctx.roundRect(w * .018, h * .012, w * .964, h * .976, 14); ctx.stroke();
    ctx.fillStyle = '#df956e'; ctx.beginPath(); ctx.roundRect(w * .018, h * .012, w * .964, h * .126, 13); ctx.fill();
    ctx.fillStyle = '#fff4dc'; ctx.strokeStyle = stroke; ctx.lineWidth = Math.max(1.5, w * .002); ctx.beginPath(); ctx.roundRect(w * .265, h * .02, w * .47, h * .105, 12); ctx.fill(); ctx.stroke();
    ctx.fillStyle = ink; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = `800 ${Math.max(13, Math.min(24, w * .026))}px sans-serif`; ctx.fillText('貓咪大樓', w * .5, h * .054); ctx.font = `700 ${Math.max(8, Math.min(12, w * .013))}px sans-serif`; ctx.fillText('01 橘　・　02 藍　・　03 黃', w * .5, h * .103);
    const regions = [[b.x, b.stay, '#f4e3c4'], [b.shaftX, b.shaft, '#fff0d7'], [b.waitX, b.wait, '#fae9dc']];
    for (const [x, width, fill] of regions) { ctx.fillStyle = fill; ctx.fillRect(x, b.top, width, floorH * 12); ctx.strokeStyle = stroke; ctx.lineWidth = Math.max(1, w * .0016); ctx.strokeRect(x, b.top, width, floorH * 12); }
    ctx.fillStyle = ink; ctx.font = `700 ${Math.max(8, Math.min(13, w * .014))}px sans-serif`; ctx.fillText('休息區', b.x + b.stay / 2, b.top - floorH * .43); ctx.fillText('三座電梯井', b.shaftX + b.shaft / 2, b.top - floorH * .43); ctx.fillText('候梯區', b.waitX + b.wait / 2, b.top - floorH * .43);
    for (let lane = 0; lane < 3; lane++) { const lx = b.shaftX + (lane + .5) * b.shaft / 3, color = COLORS.lifts[lane]; ctx.fillStyle = lane === 1 ? '#e4edf0' : '#f7eadc'; ctx.fillRect(b.shaftX + lane * b.shaft / 3 + 3, b.top, b.shaft / 3 - 6, floorH * 12); ctx.strokeStyle = color; ctx.lineWidth = Math.max(2, w * .003); ctx.beginPath(); ctx.moveTo(lx - b.shaft / 10, b.top); ctx.lineTo(lx - b.shaft / 10, b.top + floorH * 12); ctx.moveTo(lx + b.shaft / 10, b.top); ctx.lineTo(lx + b.shaft / 10, b.top + floorH * 12); ctx.stroke(); ctx.strokeStyle = trim; ctx.lineWidth = Math.max(1, w * .0015); ctx.beginPath(); ctx.moveTo(lx, b.top + 3); ctx.lineTo(lx, b.top + floorH * 12 - 3); ctx.stroke();
      for (let p = 0; p < 2; p++) { const py = b.top + 8 + p * 14; ctx.fillStyle = '#f3ddb7'; ctx.strokeStyle = stroke; ctx.lineWidth = 1; ctx.beginPath(); ctx.roundRect(lx - 4, py, 8, 5, 2); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.arc(lx, py - 2, 3, Math.PI, 0); ctx.stroke(); }
    }
    for (let f = 12; f >= 1; f--) { const cy = floorY[f - 1], y = cy - floorH / 2, label = safeFloor(f); ctx.strokeStyle = '#bd8b62'; ctx.lineWidth = Math.max(1, w * .0012); ctx.beginPath(); ctx.moveTo(b.x, y + floorH); ctx.lineTo(b.x + b.stay, y + floorH); ctx.moveTo(b.shaftX, y + floorH); ctx.lineTo(b.shaftX + b.shaft, y + floorH); ctx.moveTo(b.waitX, y + floorH); ctx.lineTo(b.waitX + b.wait, y + floorH); ctx.stroke();
      ctx.fillStyle = '#fff2d6'; ctx.strokeStyle = stroke; ctx.beginPath(); ctx.roundRect(w * .003, cy - floorH * .27, w * .029, floorH * .54, 6); ctx.fill(); ctx.stroke(); ctx.fillStyle = ink; ctx.font = `800 ${Math.max(8, Math.min(14, floorH * .43))}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(label, w * .0175, cy);
      const shelfY = cy + floorH * .19; ctx.strokeStyle = trim; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(b.x + b.stay * .12, shelfY); ctx.lineTo(b.x + b.stay * .85, shelfY); ctx.moveTo(b.x + b.stay * .2, shelfY); ctx.lineTo(b.x + b.stay * .2, shelfY + floorH * .12); ctx.moveTo(b.x + b.stay * .77, shelfY); ctx.lineTo(b.x + b.stay * .77, shelfY + floorH * .12); ctx.stroke();
      ctx.fillStyle = '#fff4e2'; ctx.beginPath(); ctx.roundRect(b.waitX + b.wait * .08, cy - floorH * .28, b.wait * .56, floorH * .52, floorH * .12); ctx.fill(); ctx.strokeStyle = '#b78363'; ctx.stroke();
      if (f % 3 === 0) { ctx.fillStyle = '#7fa48a'; ctx.beginPath(); ctx.arc(b.x + b.stay * .91, cy - floorH * .14, 3, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = '#8b6547'; ctx.beginPath(); ctx.moveTo(b.x + b.stay * .91, cy - floorH * .11); ctx.lineTo(b.x + b.stay * .91, cy + floorH * .18); ctx.stroke(); }
    }
    ctx.fillStyle = '#835236'; ctx.font = `700 ${Math.max(7, w * .009)}px sans-serif`; for (let lane = 0; lane < 3; lane++) { const cx = b.shaftX + (lane + .5) * b.shaft / 3; ctx.fillText(`0${lane + 1}`, cx, h * .143); }
  }
  function drawBubble(ctx, x, y, text, color, fontSize) { ctx.save();ctx.font = `700 ${fontSize}px sans-serif`; const width = ctx.measureText(text).width + fontSize * .9, height = fontSize * 1.65;ctx.shadowColor='rgba(73,48,29,.22)';ctx.shadowBlur=4;ctx.shadowOffsetY=1;ctx.fillStyle=color;ctx.strokeStyle='#fffdf7';ctx.lineWidth=Math.max(1.2,fontSize*.14);ctx.beginPath();ctx.roundRect(x-width/2,y-height/2,width,height,height*.36);ctx.fill();ctx.stroke();ctx.shadowColor='transparent';ctx.strokeStyle='#9d7555';ctx.lineWidth=.65;ctx.stroke();ctx.fillStyle='#583b29';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(text,x,y);ctx.restore();return {width,height}; }
  function drawCar(ctx, x, y, lane, floor, direction, target, now, laneW, floorH, visualFloor=floor) {
    const colors = ['#df873d', '#529cc8', '#d5ad34'], accent = colors[lane], cap = lCall('get_capacity', lane), carW = Math.min(laneW * .90, 180), carH = Math.min(floorH * 1.25, 90), left = x - carW / 2, top = y - carH / 2, tagFloor = f => f ? `${safeFloor(f)}F` : '待命', arrow = direction > 0 ? '▲' : direction < 0 ? '▼' : '●', targetLabel = target ? `${tagFloor(floor)} ${arrow} ${tagFloor(target)}` : `${tagFloor(floor)} ● 待命`, isTop = visualFloor >= 12, badgeY = isTop ? top + carH + 14 : top - 14;
    // The reference starts below the title header at about floor 11; shift one floor lower to keep the status capsule inside the shaft.
    drawBubble(ctx, x, badgeY, targetLabel, '#fff4dc', Math.max(8, Math.min(11, laneW * .125)));
    ctx.save();ctx.shadowColor='rgba(70,47,28,.28)';ctx.shadowBlur=7;ctx.shadowOffsetY=3;ctx.fillStyle='rgba(73,53,38,.28)';ctx.beginPath();ctx.ellipse(x,top+carH+3,carW*.44,4,0,0,Math.PI*2);ctx.fill();ctx.restore();
    ctx.save(); ctx.shadowColor = '#55371c24'; ctx.shadowBlur = 5; ctx.shadowOffsetY = 2; ctx.fillStyle = accent; ctx.strokeStyle = '#69442e'; ctx.lineWidth = 1.7; ctx.beginPath(); ctx.moveTo(left + 12, top + 22); ctx.lineTo(left + 8, top + 5); ctx.quadraticCurveTo(left + 7, top - 1, left + 14, top + 4); ctx.lineTo(left + carW * .31, top + 14); ctx.quadraticCurveTo(x, top + 7, left + carW * .69, top + 14); ctx.lineTo(left + carW - 14, top + 4); ctx.quadraticCurveTo(left + carW - 7, top - 1, left + carW - 8, top + 5); ctx.lineTo(left + carW - 12, top + 22); ctx.quadraticCurveTo(left + carW, top + carH * .25, left + carW, top + carH - 11); ctx.quadraticCurveTo(left + carW, top + carH, left + carW - 11, top + carH); ctx.lineTo(left + 11, top + carH); ctx.quadraticCurveTo(left, top + carH, left, top + carH - 11); ctx.lineTo(left, top + carH * .25); ctx.quadraticCurveTo(left, top + 15, left + 12, top + 22); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
    ctx.fillStyle = 'rgba(226,247,250,.94)'; ctx.strokeStyle = '#fff6de'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.roundRect(left + 7, top + 17, carW - 14, carH - 26, 11); ctx.fill(); ctx.stroke();
    ctx.strokeStyle='rgba(255,255,255,.84)';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(left+14,top+24);ctx.lineTo(left+14,top+carH-15);ctx.moveTo(left+carW-14,top+24);ctx.lineTo(left+carW-14,top+carH-15);ctx.stroke();
    ctx.strokeStyle = 'rgba(120,91,62,.38)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x, top + 8); ctx.lineTo(x, top + carH - 7); ctx.stroke();
    ctx.fillStyle = '#fffaf0'; ctx.font = `700 ${Math.max(7, Math.min(10, laneW * .105))}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(`0${lane + 1}`, x, top + 10);
    const shown = Math.min(cap,4),face = Math.min(29,(carW-15)/Math.max(1,shown)*.84,(carH-22)*.72);
    for (let j = 0; j < shown; j++) { const px=x+(j-(shown-1)/2)*Math.min(34,face*1.12),py=top+carH*.56;drawResidentCat(ctx,px,py,face,lCall('get_car_id',lane,j));drawBubble(ctx,px,py+face*.34,safeFloor(lCall('get_car_dest',lane,j)),'#fffdf5',Math.max(6,Math.min(8,face*.34))); }
    if(cap>shown)drawBubble(ctx,left+carW-13,top+carH*.3,`+${cap-shown}`,'#fffdf5',Math.max(7,Math.min(9,laneW*.12)));
    const footer = cap ? `載客 ${cap}/10　用量 ${fmt(lCall('get_used', lane))}` : `空車　用量 ${fmt(lCall('get_used', lane))}`; ctx.fillStyle = '#5b3e2c'; ctx.font = `700 ${Math.max(7, Math.min(9, laneW * .075))}px sans-serif`; ctx.fillText(footer, x, top + carH - 7, carW - 4);
  }
  function drawBuilding(now = performance.now()) {
    const canvas = $('lift-canvas'); if (!canvas || !core) return; const surface = canvasContext(canvas); if (!surface) return; const { ctx, width: w, height: h } = surface, b = buildingLayout(w, h), floorY = floorCoordinates(b), floorH = b.floorH, laneW = b.shaft / 3; ctx.clearRect(0, 0, w, h);
    ctx.font = '9px sans-serif'; ctx.textBaseline = 'middle';
    for (let f = 1; f <= 12; f++) { const y = floorY[f - 1], rest = lCall('get_floor_count', f, 1), count = lCall('get_floor_count', f, 0); ctx.fillStyle = '#68472f'; ctx.textAlign = 'left';ctx.textBaseline='middle';ctx.font=`700 ${Math.max(7,Math.min(10,9*b.sx))}px sans-serif`;ctx.fillText(`休 ${rest}`,b.x+b.stay*.04,y-floorH*.20);ctx.fillText(`等 ${count}`,b.waitX+b.wait*.72,y-floorH*.20);
      const stayCats = Math.min(rest, 3), staySize = Math.min(38, floorH * .48); for (let j = 0; j < stayCats; j++) drawResidentCat(ctx, b.x + b.stay * (.36 + j * .19), y + floorH * .16, staySize, lCall('get_floor_resident_id',f,j)); if (rest > stayCats) drawBubble(ctx, b.x + b.stay * .83, y + floorH * .14, `+${rest - stayCats}`, '#fff4dc', 8);
      const shown = Math.min(count, 5), catSize = Math.min(34, floorH * .46), slot = b.wait * .112, startX = b.waitX + b.wait * .075;
      for (let j = 0; j < shown; j++) { const id = lCall('get_wait_id', f, j), dest = lCall('get_wait_dest', f, j), age = lCall('get_wait_age', f, j), col = age < 3 ? '#dcefd8' : age < 8 ? '#ffedba' : '#f5c0ae', px = startX + j * slot, dir = dest > f ? '↑' : '↓'; drawResidentCat(ctx, px + catSize * .43, y + floorH * .15, catSize, id); drawBubble(ctx, px + catSize * .43, y - floorH * .24, `${dir}${safeFloor(dest)}F`, col, Math.max(6, Math.min(9, floorH * .19))); }
      if (count > shown) drawBubble(ctx, b.waitX + b.wait * .88, y + floorH * .15, `🐾+${count - shown}`, '#f6dfb4', 8);
    }
    for (let lane = 0; lane < 3; lane++) { const floor = lCall('get_position', lane), direction = lCall('get_dir', lane), target = lCall('get_target', lane); let track = liftVisual[lane]; if (!track) liftVisual[lane] = track = { from: floor, to: floor, started: now, duration: 0 }; if (track.to !== floor) { track.from = track.to; track.to = floor; track.started = now; track.duration = lCall('get_stage', lane) === 1 && !reducedMotion.matches ? Math.min(360, 360 / lCall('get_speed')) : 0; } const t = track.duration ? Math.max(0, Math.min(1, (now - track.started) / track.duration)) : 1, eased = t * t * (3 - 2 * t); if (t >= 1) track.duration = 0; const vf = track.from + (track.to - track.from) * eased, cx = b.shaftX + (lane + .5) * laneW, cy = floorYAt(b, vf); drawCar(ctx, cx, cy, lane, floor, direction, target, now, laneW, floorH,vf); }
    buildingNeedsPaint = liftVisual.some((track, lane) => track && (track.duration > 0 || track.to !== lCall('get_position', lane)));
  }

  function drawMascot(ctx, x, y, size, coatIndex = 0, blink = 0) {
    drawFuzzyCat(ctx, x, y, size, coatIndex, blink);
  }

  function makeCars() {
    const host = $('lift-cars'), titles = ['01 橘', '02 藍', '03 黃'], stages = ['待命', '行駛中', '停靠中', '召回中'];
    if (host.children.length !== 3) {
      host.replaceChildren();
      for (let i = 0; i < 3; i++) {
        const card = document.createElement('article'); card.className = 'fleet-card';
        const head = document.createElement('div'); head.className = 'fleet-head'; const title = document.createElement('strong'); title.textContent = `🛗 ${titles[i]} 號電梯`; const floor = document.createElement('span'); floor.className = 'fleet-floor'; head.append(title, floor);
        const progress = document.createElement('div'); progress.className = 'fleet-progress'; const fill = document.createElement('i'); fill.style.setProperty('--lift-color', COLORS.lifts[i]); progress.append(fill);
        const meta = document.createElement('div'); meta.className = 'fleet-meta'; const load = document.createElement('span'); const used = document.createElement('span'); meta.append(load, used);
        const detail = document.createElement('div'); detail.className = 'fleet-dest'; card.append(head, progress, meta, detail); host.append(card);
      }
    }
    for (let i = 0; i < 3; i++) {
      const card = host.children[i], floor = lCall('get_position', i), direction = lCall('get_dir', i), load = lCall('get_capacity', i), stage = lCall('get_stage', i), target = lCall('get_target', i);
      card.querySelector('.fleet-floor').textContent = `${safeFloor(floor)}F ${direction > 0 ? '▲' : direction < 0 ? '▼' : ''}`;
      card.querySelector('.fleet-progress i').style.width = `${Math.min(100, load * 10)}%`;
      card.querySelector('.fleet-meta span:first-child').textContent = `載客 ${load}/10・${stages[Math.max(0, Math.min(stages.length - 1, stage))]}`;
      card.querySelector('.fleet-meta span:last-child').textContent = `用量 ${fmt(lCall('get_used', i))}`;
      card.querySelector('.fleet-dest').textContent = target ? `目標 ${safeFloor(target)}F　・　移動 ${fmt(lCall('get_distance', i))} 層` : `移動 ${fmt(lCall('get_distance', i))} 層　・　${lCall('get_stop_floor', i) ? `最近停靠 ${safeFloor(lCall('get_stop_floor', i))}F（上車 ${lCall('get_stop_in', i)} / 下車 ${lCall('get_stop_out', i)}）` : '尚無停靠'}`;
    }
  }
  function paintLiftStats() {
    const assign = [['lift-time', 'get_time'], ['lift-total', 'get_total'], ['lift-staying', 'get_staying'], ['lift-waiting', 'get_waiting'], ['lift-riding', 'get_riding'], ['lift-average', 'get_average_wait_x10'], ['lift-departed', 'get_departed'], ['lift-departed-average', 'get_departed_average'], ['lift-boards', 'get_boards'], ['lift-total-wait', 'get_total_wait']];
    for (const [id, fn] of assign) put(id, id === 'lift-average' ? (lCall(fn) / 10).toFixed(1).replace(/\.0$/, '') : fmt(lCall(fn)));
    setBadge('lift-status', Boolean(lCall('get_running'))); $('lift-step').disabled = Boolean(lCall('get_running'));
    $('lift-play').textContent = lCall('get_running') ? 'Ⅱ　暫停' : '▶ 開始';
    $('lift-add').disabled = lCall('get_total') >= 150;
    $('lift-remove').disabled = lCall('get_waiting') === 0;
    makeCars();
    const displayFloor = (floor) => `${safeFloor(floor)} 樓`;
    const events = [];
    for (let i = 0; i < lCall('get_event_count'); i++) {
      const kind = lCall('get_event', i, 0), a = lCall('get_event', i, 1), b = lCall('get_event', i, 2), c = lCall('get_event', i, 3);
      let message = '貓咪大樓已更新。';
      if (kind === 1) message = `貓咪 #${c || '新居民'} 在 ${displayFloor(a)} 呼叫，想前往 ${displayFloor(b)}。`;
      if (kind === 2) message = `已派出 ${['01', '02', '03'][b] || '貓咪'} 號電梯服務 ${displayFloor(a)} 的${c > 0 ? '上行' : '下行'}呼叫。`;
      if (kind === 3) message = `貓咪 #${b} 在 ${displayFloor(a)} 上車，電梯目前載有 ${c} 隻。`;
      if (kind === 4) message = `${['01', '02', '03'][a] || '貓咪'} 號電梯停靠 ${displayFloor(b)}，上車 ${Math.floor(c / 100)} 隻、下車 ${c % 100} 隻。`;
      if (kind === 5) message = `${['01', '02', '03'][a] || '貓咪'} 號電梯抵達 ${displayFloor(b)}，車內有 ${c} 隻貓咪。`;
      if (kind === 6) message = `一樓自動來了一隻貓咪 #${b}，準備前往 ${displayFloor(a)}。`;
      if (kind === 7) message = `貓咪 #${b} 抵達 ${displayFloor(a)}，將休息 ${c} 個時間單位。`;
      if (kind === 8) message = `貓咪 #${b} 已從 ${displayFloor(a)} 回家。`;
      if (kind === 9) message = `已從 ${displayFloor(a)} 候梯區請 ${b} 隻貓咪離開。`;
      if (kind === 10) message = a ? `課堂示範預跑 ${a} 個時間單位，${fmt(b)} 隻貓咪已住進大樓。` : '貓咪大樓準備完成，模擬時間從 0 開始。';
      if (kind === 11) message = '貓咪電梯已依召回要求返回一樓，保留乘客和累計用量。';
      if (kind === 12) message = `三台貓咪電梯召回完成（第 ${a} 次），樓內共 ${fmt(b)} 隻貓咪。`;
      const time = Math.max(0, lCall('get_event', i, 4));
      events.push([`T+${fmt(time)}`, message || '貓咪大樓狀態已更新。', kind >= 2 && kind <= 5 ? 'lift' : '']);
    }
    showEvents('lift-events', events);
    const latest = events[0]?.[1] || '貓咪大樓已準備好。';
    $('lift-latest').textContent = latest;
    $('lift-latest-visible').textContent = latest;
    $('lift-canvas').dataset.time = String(lCall('get_time'));
  }
  function paint() { if (!core) return; paintEcoStats(); paintLiftStats(); if (current === 'eco') { drawEco(); if ($('eco-chart').dataset.last !== `${eCall('get_hist_count')}-${eCall('get_time')}`) { drawChart(); $('eco-chart').dataset.last = `${eCall('get_hist_count')}-${eCall('get_time')}`; } } else { const stack=$('lift-canvas').parentElement, key=`${stack.clientWidth}x${stack.clientHeight}`; if(buildingArtKey!==key&&!buildingArtPending){buildingArtKey=key;buildingArtPending=true;requestAnimationFrame(()=>{buildingArtPending=false;if(current==='lift'&&buildingArtKey===key)drawBuildingArt();});}drawBuilding(); } }
  function frame(now) { const delta = Math.min(100, now - lastFrame); lastFrame = now; if (core) { let ecoChanged = false, liftChanged = false; if (eCall('get_running')) { ecoAccumulator += delta * eCall('get_speed') / 460; while (ecoAccumulator >= 1) { eCall('step'); ecoAccumulator -= 1; ecoChanged = true; } if (ecoChanged) paintEcoStats(); } if (lCall('get_running')) { liftAccumulator += delta * lCall('get_speed') / 460; while (liftAccumulator >= 1) { lCall('step'); liftAccumulator -= 1; liftChanged = true; } if (liftChanged) paintLiftStats(); } if (current === 'eco' && ecoChanged) drawEco(now); if (current === 'lift' && (liftChanged || buildingNeedsPaint)) drawBuilding(now); } requestAnimationFrame(frame); }

  function openRules() { const lift = current === 'lift', dialog = $('rules-dialog'); $('rules-eyebrow').textContent = `FIELD STUDY / 0${lift ? 2 : 1}`; $('rules-title').textContent = lift ? '電梯調度規則' : '生態模擬規則'; $('rules-content').replaceChildren(); const blocks = lift ? [
    ['樓層與乘客', '大樓共 12 層，10、11、12 樓標示為 A、B、C。三台電梯各可搭載 10 人，全樓最多 150 人。課堂示範情境會照目前規則預跑 50 個時間單位。'],
    ['上下客與停靠', '電梯到站先讓已到達目的樓層的貓咪下車，再接同方向的候梯貓咪。上行只接目的樓層較高的貓咪，下行只接目的樓層較低的貓咪；方向不合者繼續等候。上下客後停留 max(2, ceil((上車＋下車數) × 0.7)) 個時間單位。'],
    ['移動與派車', '每兩個時間單位移動一層。載客電梯依照車內乘客目的地方向行駛，只接順路且方向相同的乘客；空電梯可以依派車結果改變方向。一樓呼叫優先派給累計使用量較低且可服務的電梯，其他樓層選最近的電梯；條件相同時選編號較小的。每移動一層，使用量增加車內人數＋3。召回不清除使用量或車內乘客。'],
    ['旅程與人流', '抵達目的樓層後停留 20–100 個時間單位。停留結束後，80% 機率回一樓離開，20% 機率前往其他樓層。自動人流開啟時，每個模擬時間單位從一樓隨機新增 0–2 隻貓咪。平均等候按每次上車計；離場平均按完成旅程的離場貓咪計。']
  ] : [
    ['棲地和輪次', '世界為 24 列、80 欄，四周邊界不連通；每格只能有一隻生物。每一輪先固定記錄當時的生產者與消費者，再先處理生產者、後處理消費者。本輪新個體從下一輪開始活動。'],
    ['生產者', '每輪隨機移動到周圍八格中的一個空格，無空格時留在原位。每經過四個時間單位嘗試在相鄰空格繁殖；每次嘗試都會重設繁殖計時，沒有空格就不繁殖。'],
    ['消費者', '每輪隨機移到一個相鄰空格。可以移入生產者所在格並捕食，然後在新位置的相鄰空格嘗試繁殖；若無空格，就只捕食。連續四個時間單位未進食會死亡，捕食後飢餓計時歸零。其他消費者佔據的格子不能進入。'],
    ['何時停止', '所有生物消失，或生產者佔滿 1,920 格時模擬停止，時間不再增加。起始數量和手動新增個體都使用同一個 WebAssembly 隨機數與更新核心。']
  ];
    for (const [title, copy] of blocks) { const section = document.createElement('section'); const h = document.createElement('h3'); h.textContent = title; const p = document.createElement('p'); p.textContent = copy; section.append(h, p); $('rules-content').append(section); } dialog.showModal(); }

  async function start() {
    try {
      const bytes = await fetch(new URL('./core.wasm', document.baseURI)); if (!bytes.ok) throw new Error(`WebAssembly 無法載入（${bytes.status}）`); const wasmBytes = await bytes.arrayBuffer(); let wasmMemory = null; const memoryRange = (pointer, length) => { const start = pointer >>> 0, size = length >>> 0; if (!wasmMemory || start + size > wasmMemory.buffer.byteLength) throw new Error('WebAssembly 記憶體操作超出範圍'); return { start, size }; }; const env = { memset(pointer, value, length) { const r = memoryRange(pointer, length); new Uint8Array(wasmMemory.buffer, r.start, r.size).fill(value & 255); return r.start; }, memcpy(destination, source, length) { const to = memoryRange(destination, length), from = memoryRange(source, length); new Uint8Array(wasmMemory.buffer, to.start, to.size).set(new Uint8Array(wasmMemory.buffer, from.start, from.size)); return to.start; } }; const result = await WebAssembly.instantiate(wasmBytes, { env }); core = result.instance.exports; wasmMemory = core.memory;
      if (typeof core.eco_reset !== 'function' || typeof core.lift_reset !== 'function' || typeof core.memory === 'undefined') throw new Error('C++ 核心沒有匯出必要的介面');
      window.__labCore = core;
      $('runtime-label').textContent = 'C++ 核心運作中'; $('runtime-label').previousElementSibling.classList.add('healthy'); $('runtime-label').parentElement.classList.add('runtime-ok');
      eCall('reset', 400, 140, 20261210); lCall('reset', $('lift-scenario').value === 'class' ? 1 : 0); syncScenarioFields(); populateFloorChoices(); bindControls(); $('lift-auto').checked = Boolean(lCall('get_auto')); paint(); requestAnimationFrame(frame); observeCanvas();
    } catch (error) {
      $('runtime-label').textContent = error instanceof Error ? error.message : 'C++ 核心載入失敗'; $('runtime-label').parentElement.classList.add('runtime-error'); console.error('WebAssembly startup error:', error);
      $('eco-play').disabled = true; $('lift-play').disabled = true;
    }
  }

  function syncScenarioFields() { const p = $('eco-initial-p'), c = $('eco-initial-c'); for (const [id, countId] of [['eco-scenario', 0]]) { const scenario = $(id).value; const pair = scenario === 'plants' ? [1200, 40] : scenario === 'predators' ? [120, 260] : [400, 140]; p.value = pair[0]; c.value = pair[1]; } put('eco-capacity', `共 ${fmt(Number(p.value) + Number(c.value))} / 1,920 格`); }
  function populateFloorChoices() { const origin = $('lift-origin'); const to = $('lift-destination'); origin.replaceChildren(); to.replaceChildren(); const random = document.createElement('option'); random.value = 'random'; random.textContent = '隨機樓層'; to.append(random); for (let f = 1; f <= 12; f++) { const a = document.createElement('option'); a.value = String(f); a.textContent = `${safeFloor(f)} 樓`; origin.append(a); const b = a.cloneNode(true); to.append(b); } origin.value = '1'; to.value = 'random'; }

  function bindControls() {
    for (const tab of tabs) tab.addEventListener('click', () => { current = tab.dataset.project; document.body.classList.toggle('lift-view', current === 'lift'); for (const t of tabs) { const active = t === tab; t.classList.toggle('active', active); t.setAttribute('aria-selected', String(active)); } for (const key of ['eco', 'lift']) panes[key].classList.toggle('active', key === current); paint(); });
    $('rules-open').addEventListener('click', openRules); $('rules-open-lift').addEventListener('click', openRules);
    $('eco-scenario').addEventListener('change', syncScenarioFields); for (const field of [$('eco-initial-p'), $('eco-initial-c')]) field.addEventListener('input', () => { const sum = Math.max(0, Number($('eco-initial-p').value) || 0) + Math.max(0, Number($('eco-initial-c').value) || 0); put('eco-capacity', sum > 1920 ? `超出上限 ${fmt(sum - 1920)} 格` : `共 ${fmt(sum)} / 1,920 格`); $('eco-capacity').classList.toggle('form-error', sum > 1920); });
    $('eco-play').addEventListener('click', () => { eCall('toggle'); paintEcoStats(); }); $('eco-step').addEventListener('click', () => { if (!eCall('get_running')) { eCall('step'); paint(); } }); $('eco-reset').addEventListener('click', () => { const p = Math.max(0, Math.min(1920, Number($('eco-initial-p').value) || 0)), c = Math.max(0, Math.min(1920 - p, Number($('eco-initial-c').value) || 0)); $('eco-initial-p').value = p; $('eco-initial-c').value = c; eCall('reset', p, c, 0); paint(); });
    $('eco-speed').addEventListener('input', (event) => { eCall('set_speed', Number(event.target.value)); put('eco-speed-value', `×${event.target.value}`); }); $('eco-grid').addEventListener('change', (e) => { eCall('set_grid', Number(e.target.checked)); drawEco(); }); $('eco-symbols').addEventListener('change', (e) => { eCall('set_symbols', Number(e.target.checked)); drawEco(); }); $('eco-add-p').addEventListener('click', () => { const done = eCall('add', 1, 20); ecoManualEvent(done, '生產者'); paint(); }); $('eco-add-c').addEventListener('click', () => { const done = eCall('add', 2, 10); ecoManualEvent(done, '消費者'); paint(); });
    $('eco-canvas').addEventListener('pointermove', (event) => { const p = positionCanvas(event.currentTarget, event), col = Math.max(0, Math.min(79, Math.floor(p.x / (p.w / 80)))), row = Math.max(0, Math.min(23, Math.floor(p.y / (p.h / 24)))), i = row * 80 + col, type = eCall('get_cell', i), tooltip = $('canvas-tooltip') || createTooltip(); if (!type) { tooltip.hidden = true; return; } const age = eCall('get_age', i), detail = type === 1 ? `生產者・生命 ${age} 步・繁殖計時 ${eCall('get_breed', i)} / 4` : `消費者・生命 ${age} 步・飢餓計時 ${eCall('get_hunger', i)} / 4`; tooltip.textContent = `第 ${row + 1} 列・第 ${col + 1} 欄　${detail}`; tooltip.hidden = false; const wrap = event.currentTarget.parentElement, wr = wrap.getBoundingClientRect(); tooltip.style.left = `${Math.min(p.x + 8, wr.width - tooltip.offsetWidth - 4)}px`; tooltip.style.top = `${Math.max(4, p.y - 36)}px`; }); $('eco-canvas').addEventListener('pointerleave', () => { const tip = $('canvas-tooltip'); if (tip) tip.hidden = true; }); $('eco-canvas').addEventListener('click', (event) => { const p = positionCanvas(event.currentTarget, event), i = Math.floor(p.y / (p.h / 24)) * 80 + Math.floor(p.x / (p.w / 80)); if (eCall('click', i, Number($('eco-place-kind').value))) { paint(); } });
    $('lift-scenario').addEventListener('change', (event) => { lCall('reset', event.target.value === 'class' ? 1 : 0); liftVisual.fill(null); $('lift-auto').checked = Boolean(lCall('get_auto')); paint(); }); $('lift-reset').addEventListener('click', () => { lCall('reset', $('lift-scenario').value === 'class' ? 1 : 0); liftVisual.fill(null); $('lift-auto').checked = Boolean(lCall('get_auto')); paint(); }); $('lift-play').addEventListener('click', () => { lCall('toggle'); paintLiftStats(); }); $('lift-step').addEventListener('click', () => { if (!lCall('get_running')) { lCall('step'); paint(); } }); $('lift-speed').addEventListener('input', (event) => { lCall('set_speed', Number(event.target.value)); put('lift-speed-value', `×${event.target.value}`); }); $('lift-auto').addEventListener('change', (event) => { lCall('set_auto', Number(event.target.checked)); });
    $('lift-origin').addEventListener('change', () => updateDestChoices()); $('lift-add').addEventListener('click', addPassenger); $('lift-remove').addEventListener('click', () => { if (lCall('remove')) { safeLiftManualEvent('已移除一位候梯乘客。'); paint(); } }); $('lift-recall').addEventListener('click', () => { lCall('recall'); liftVisual.fill(null); paint(); }); $('lift-canvas').addEventListener('click', (event) => { const p = positionCanvas(event.currentTarget, event), layout = buildingLayout(p.w, p.h), inFloorArea = p.y >= layout.top-layout.floorH/2 && p.y <= layout.top+layout.floorH*11.5, row = Math.max(0, Math.min(11, Math.floor((p.y - (layout.top-layout.floorH/2)) / layout.floorH))), floor = 12 - row; if (inFloorArea && p.x >= layout.waitX && p.x <= layout.waitX + layout.wait) { $('lift-origin').value = String(floor); updateDestChoices(); $('lift-destination').value = 'random'; const id = lCall('add', floor, 0, 1); if (id) { safeLiftManualEvent(`點選候梯區：新增一位貓咪，從 ${safeFloor(floor)} 樓前往隨機樓層。`); paint(); } } });
    window.addEventListener('keydown', (event) => { if (event.altKey || event.ctrlKey || event.metaKey || event.target instanceof HTMLInputElement || event.target instanceof HTMLSelectElement || event.target instanceof HTMLTextAreaElement || (event.target instanceof HTMLElement && event.target.closest('button, a, [role="button"]')) || $('rules-dialog').open) return; if (event.code === 'Space') { event.preventDefault(); const id = current === 'eco' ? 'eco-play' : 'lift-play'; if (!$(id).disabled) $(id).click(); } else if (event.key === 'ArrowRight') { event.preventDefault(); $(current === 'eco' ? 'eco-step' : 'lift-step').click(); } else if (current === 'lift' && /^[1-9ABC]$/.test(event.key.toUpperCase())) { const v = event.key.toUpperCase(), f = v === 'A' ? 10 : v === 'B' ? 11 : v === 'C' ? 12 : Number(v); $('lift-origin').value = String(f); updateDestChoices(); $('lift-destination').value = 'random'; addPassenger(); } else if (current === 'lift' && event.key.toLowerCase() === 'r') $('lift-recall').click(); else if (current === 'lift' && event.key === '-') $('lift-remove').click(); });
  }

  function createTooltip() { const tip = document.createElement('div'); tip.id = 'canvas-tooltip'; tip.className = 'canvas-tooltip'; tip.hidden = true; $('eco-canvas').parentElement.append(tip); return tip; }
  function ecoManualEvent(done, kind) { if (!done) return; safeEcoEvent(`手動加入 ${fmt(done)} 隻${kind}，模擬時間保持不變。`); }
  function safeEcoEvent(message) { const existing = eCall('get_events'); void existing; const host = $('eco-events'), li = document.createElement('li'), mark = document.createElement('span'), copy = document.createElement('span'), time = document.createElement('time'); li.className = 'manual-event'; mark.className = 'event-mark'; mark.textContent = '◆'; copy.textContent = message || '已更新棲地。'; time.textContent = `T+${fmt(eCall('get_time'))}`; li.append(mark, copy, time); if (host.firstElementChild?.classList.contains('event-empty')) host.replaceChildren(); host.prepend(li); while (host.children.length > 7) host.lastElementChild.remove(); }
  function updateDestChoices() { const origin = Number($('lift-origin').value); for (const option of $('lift-destination').options) { if (option.value !== 'random') option.disabled = Number(option.value) === origin; } if (Number($('lift-destination').value) === origin) $('lift-destination').value = 'random'; }
  function addPassenger() { const origin = Number($('lift-origin').value), selection = $('lift-destination').value, id = lCall('add', origin, selection === 'random' ? 0 : Number(selection), selection === 'random' ? 1 : 0); if (!id) return; safeLiftManualEvent(`新貓咪 #${id} 報到：從 ${safeFloor(origin)} 樓前往 ${selection === 'random' ? '隨機樓層' : `${safeFloor(Number(selection))} 樓`}。`); paint(); }
  function safeLiftManualEvent(message) { $('lift-latest').textContent = message || '已更新貓咪大樓。'; $('lift-latest-visible').textContent = $('lift-latest').textContent; const host = $('lift-events'), li = document.createElement('li'), mark = document.createElement('span'), copy = document.createElement('span'), time = document.createElement('time'); mark.className = 'event-mark event-mark-lift'; mark.textContent = '↗'; copy.textContent = (message || '已新增貓咪乘客。').replaceAll('候梯乘客', '候梯貓咪').replaceAll('候梯隊列', '候梯區'); time.textContent = `T+${fmt(lCall('get_time'))}`; li.append(mark, copy, time); if (host.firstElementChild?.classList.contains('event-empty')) host.replaceChildren(); host.prepend(li); while (host.children.length > 8) host.lastElementChild.remove(); }
  function observeCanvas() { const ro = new ResizeObserver(() => { if (current === 'lift') {buildingArtKey='';} paint(); }); for (const canvas of document.querySelectorAll('canvas')) ro.observe(canvas); window.addEventListener('orientationchange', () => setTimeout(paint, 100)); }

  $('rules-dialog').addEventListener('click', (event) => { if (event.target === $('rules-dialog')) $('rules-dialog').close(); }); start();
})();
