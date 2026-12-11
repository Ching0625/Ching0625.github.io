(() => {
  'use strict';

  const $ = (id) => document.getElementById(id);
  const tabs = [...document.querySelectorAll('.project-tab')];
  const panes = { eco: $('pane-eco'), lift: $('pane-lift') };
  let current = 'eco', core = null, lastFrame = performance.now(), ecoAccumulator = 0, liftAccumulator = 0, buildingNeedsPaint = false;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const liftVisual = [null, null, null];
  let buildingArtKey = '', buildingArtPending = false;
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
    ctx.fillStyle = coat.fur; ctx.strokeStyle = '#fffaf1'; ctx.lineWidth = 5.2; ctx.fill(); ctx.stroke(); ctx.strokeStyle = '#413b39'; ctx.lineWidth = 2.2; ctx.stroke(); ctx.shadowColor = 'transparent';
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
    ctx.strokeStyle='#fffaf1';ctx.lineWidth=9;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(-13,11);ctx.bezierCurveTo(-27,6,-22,-6,-17,-4);ctx.stroke();ctx.strokeStyle=coat.fur;ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(-13,11);ctx.bezierCurveTo(-27,6,-22,-6,-17,-4);ctx.stroke();
    ctx.fillStyle=coat.fur;ctx.strokeStyle='#fffaf1';ctx.lineWidth=6;ctx.beginPath();ctx.ellipse(0,8,14,10,0,0,Math.PI*2);ctx.fill();ctx.stroke();ctx.strokeStyle='#624735';ctx.lineWidth=1.3;ctx.stroke();
    if(id%6===0||id%6===3){ctx.fillStyle=coat.patch;ctx.beginPath();ctx.ellipse(-5,5,5,6,-.3,0,Math.PI*2);ctx.ellipse(5,11,4,3,.2,0,Math.PI*2);ctx.fill();}
    else if(id%6===1||id%6===5||id%6===4){ctx.fillStyle=coat.patch;ctx.beginPath();ctx.ellipse(-5,8,5,8,-.45,0,Math.PI*2);ctx.ellipse(7,7,4,6,.5,0,Math.PI*2);ctx.fill();}
    for(const lx of [-8,8]){ctx.fillStyle=coat.fur;ctx.beginPath();ctx.ellipse(lx,16,3.3,4.2,0,0,Math.PI*2);ctx.fill();ctx.stroke();}
    ctx.save();ctx.translate(0,-6);ctx.beginPath();ctx.moveTo(-16,-3);ctx.lineTo(-15,-19);ctx.quadraticCurveTo(-14,-22,-10,-18);ctx.lineTo(-5,-14);ctx.quadraticCurveTo(0,-16,5,-14);ctx.lineTo(11,-19);ctx.quadraticCurveTo(15,-22,16,-18);ctx.lineTo(16,-4);ctx.quadraticCurveTo(18,8,0,9);ctx.quadraticCurveTo(-18,8,-16,-3);ctx.closePath();ctx.fillStyle=coat.fur;ctx.strokeStyle='#fffaf1';ctx.lineWidth=5.5;ctx.fill();ctx.stroke();ctx.strokeStyle='#624735';ctx.lineWidth=1.5;ctx.stroke();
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
  // One floor map is shared by all room decor, passengers, shafts and clickable queue zones.
  function buildingLayout(width,height){const roomX=width*.025,roomW=width*.67,shaftX=width*.705,shaftW=width*.275,top=height*.105,floorH=height*.865/12,restX=roomX+roomW*.045,restW=roomW*.405,waitX=roomX+roomW*.49,waitW=roomW*.47,railX=shaftX+width*.008,railW=shaftW-width*.016;return{roomX,roomW,shaftX,shaftW,restX,restW,waitX,waitW,railX,railW,top,floorH,sx:width/900,sy:height/600};}
  function floorCoordinates(b){return Array.from({length:12},(_,i)=>b.top+(11.5-i)*b.floorH);}
  function floorYAt(b,f){return b.top+(12.5-Math.max(1,Math.min(12,f)))*b.floorH;}
  function canvasContext(canvas){const r=canvas.getBoundingClientRect();if(!r.width||!r.height)return null;const d=Math.min(devicePixelRatio||1,2),w=Math.round(r.width*d),h=Math.round(r.height*d);if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}const ctx=canvas.getContext('2d');ctx.setTransform(d,0,0,d,0,0);return{ctx,width:r.width,height:r.height};}
  function drawBuildingArt(){
    const canvas=$('lift-art-canvas');if(!canvas)return;const surface=canvasContext(canvas);if(!surface)return;
    const{ctx,width:w,height:h}=surface,b=buildingLayout(w,h),ys=floorCoordinates(b),fh=b.floorH,ink='#704d38',metal=['#50575c','#4e5662','#59564c'],accent=['#e49a5b','#78a1d2','#d8b847'];
    ctx.clearRect(0,0,w,h);ctx.fillStyle='#f5eddf';ctx.fillRect(0,0,w,h);
    // Warm cutaway wall, brick piers and vine details give the shell some depth.
    const wall=ctx.createLinearGradient(0,0,w,0);wall.addColorStop(0,'#c88e6b');wall.addColorStop(.025,'#ead3b7');wall.addColorStop(.69,'#f4e8d5');wall.addColorStop(.705,'#9d6d50');wall.addColorStop(.72,'#e3c49e');wall.addColorStop(1,'#b77a52');ctx.fillStyle=wall;ctx.fillRect(0,h*.08,w,h*.91);
    ctx.fillStyle='#b66f55';for(let row=0;row<Math.ceil(h/10);row++){const yy=h*.1+row*10;ctx.fillRect(w*.008,yy,w*.014,5);ctx.fillRect(w*.687,yy,w*.014,5);ctx.fillRect(w*.985,yy,w*.01,5);}
    for(const side of [w*.045,w*.682,w*.974]){ctx.fillStyle='#9c6349';ctx.fillRect(side-w*.009,h*.085,w*.018,h*.9);ctx.fillStyle='#d9ae83';ctx.fillRect(side-w*.003,h*.085,w*.006,h*.9);}
    for(const side of [w*.075,w*.655,w*.95]){ctx.fillStyle='#8da47c';for(let k=0;k<4;k++){const yy=h*(.25+k*.19);ctx.beginPath();ctx.ellipse(side+(k%2?1:-1)*w*.009,yy,w*.009,h*.025,k%2?.5:-.5,0,Math.PI*2);ctx.fill();}ctx.fillStyle='#bd9672';ctx.beginPath();ctx.roundRect(side-w*.015,h*.89,w*.03,h*.045,3);ctx.fill();}
    // Cat-ear roof and wood plaque share the existing top gutter margin.
    ctx.fillStyle='#9d654d';ctx.beginPath();ctx.moveTo(w*.018,h*.105);ctx.lineTo(w*.07,h*.022);ctx.lineTo(w*.105,h*.066);ctx.lineTo(w*.145,h*.015);ctx.lineTo(w*.19,h*.105);ctx.closePath();ctx.fill();ctx.strokeStyle='#744b3a';ctx.lineWidth=Math.max(1,w*.003);ctx.stroke();
    ctx.fillStyle='#bd8a5c';ctx.beginPath();ctx.roundRect(w*.205,h*.018,w*.385,h*.07,Math.min(8,w*.014));ctx.fill();ctx.strokeStyle='#855d3c';ctx.lineWidth=1.2;ctx.stroke();ctx.fillStyle='#fff0d0';ctx.font='800 '+Math.max(8,Math.min(15,w*.019))+'px Georgia,serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('貓咪大樓  CAT BUILDING',w*.397,h*.053);
    ctx.fillStyle='#9d654d';ctx.beginPath();ctx.moveTo(w*.61,h*.105);ctx.lineTo(w*.655,h*.015);ctx.lineTo(w*.695,h*.066);ctx.lineTo(w*.732,h*.022);ctx.lineTo(w*.78,h*.105);ctx.closePath();ctx.fill();ctx.strokeStyle='#744b3a';ctx.stroke();
    ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='#85694d';ctx.font='700 '+Math.max(7,Math.min(10,w*.012))+'px sans-serif';ctx.fillText('休息小屋',b.restX+b.restW*.5,h*.112);ctx.fillText('候梯排隊',b.waitX+b.waitW*.5,h*.112);
    // Dark metal shaft interiors, cables, counterweights, floor sensors and framed double doors.
    const laneW=b.railW/3;
    for(let lane=0;lane<3;lane++){const x=b.railX+lane*laneW,cx=x+laneW*.5;const shaft=ctx.createLinearGradient(x,0,x+laneW,0);shaft.addColorStop(0,'#323a40');shaft.addColorStop(.18,metal[lane]);shaft.addColorStop(.5,'#30373d');shaft.addColorStop(.84,metal[lane]);shaft.addColorStop(1,'#283036');ctx.fillStyle=shaft;ctx.fillRect(x+1,b.top-fh*.5,laneW-2,fh*12);ctx.strokeStyle=accent[lane];ctx.lineWidth=Math.max(1.3,w*.002);ctx.strokeRect(x+1,b.top-fh*.5,laneW-2,fh*12);
      ctx.strokeStyle='#b8b8a9';ctx.lineWidth=Math.max(1,w*.0014);ctx.beginPath();ctx.moveTo(x+laneW*.18,b.top-fh*.45);ctx.lineTo(x+laneW*.18,b.top+fh*11.45);ctx.moveTo(x+laneW*.82,b.top-fh*.45);ctx.lineTo(x+laneW*.82,b.top+fh*11.45);ctx.stroke();
      ctx.strokeStyle='#d1bd91';ctx.lineWidth=Math.max(1,w*.001);ctx.beginPath();ctx.moveTo(x+laneW*.12,b.top-fh*.48);ctx.lineTo(x+laneW*.12,b.top+fh*11.45);ctx.stroke();ctx.fillStyle='#92958a';ctx.fillRect(x+laneW*.82,b.top+fh*.18,laneW*.07,fh*.36);
      ctx.fillStyle='#fff6e4';ctx.strokeStyle=accent[lane];ctx.beginPath();ctx.roundRect(cx-laneW*.34,h*.104,laneW*.68,h*.047,4);ctx.fill();ctx.stroke();ctx.fillStyle=ink;ctx.font='800 '+Math.max(7,Math.min(10,laneW*.19))+'px sans-serif';ctx.fillText('E'+(lane+1),cx,h*.127);
      for(const y of ys){const doorW=laneW*.56,doorH=fh*.68,dy=y-doorH*.5,activeFloor=lCall('get_position',lane)===12-ys.indexOf(y),opening=activeFloor&&lCall('get_stage',lane)===2;ctx.fillStyle=opening?'#f3dfab':'#c19a69';ctx.fillRect(x+laneW*.06,dy-doorH*.08,laneW*.88,doorH*1.16);ctx.fillStyle=opening?'#f8e9bd':'#e8d0a9';ctx.fillRect(x+laneW*.1,dy-doorH*.04,laneW*.8,doorH*1.08);if(opening){ctx.fillStyle='rgba(255,218,130,.42)';ctx.fillRect(cx-laneW*.2,dy,laneW*.4,doorH);}const leaf=ctx.createLinearGradient(x+laneW*.1,0,x+laneW*.9,0);leaf.addColorStop(0,'#b98d62');leaf.addColorStop(.48,'#e3c49a');leaf.addColorStop(.52,'#cfaa7c');leaf.addColorStop(1,'#a87956');ctx.fillStyle=leaf;if(opening){ctx.fillRect(x+laneW*.1,dy,laneW*.18,doorH);ctx.fillRect(x+laneW*.72,dy,laneW*.18,doorH);}else{ctx.fillRect(cx-doorW*.5,dy,doorW*.5-doorW*.025,doorH);ctx.fillRect(cx+doorW*.025,dy,doorW*.5-doorW*.025,doorH);}ctx.strokeStyle=opening?'#ffebae':'#88644b';ctx.lineWidth=Math.max(.7,w*.001);if(opening)ctx.strokeRect(x+laneW*.1,dy,laneW*.8,doorH);else{ctx.strokeRect(cx-doorW*.5,dy,doorW*.5-doorW*.025,doorH);ctx.strokeRect(cx+doorW*.025,dy,doorW*.5-doorW*.025,doorH);}ctx.fillStyle='#f6e6c6';if(!opening)ctx.fillRect(cx-laneW*.025,dy+doorH*.48,laneW*.05,doorH*.07);
        ctx.fillStyle='#5c5144';ctx.beginPath();ctx.roundRect(x+laneW*.82,y-fh*.24,laneW*.13,fh*.48,3);ctx.fill();ctx.fillStyle=opening?'#e9bd56':'#cf775c';ctx.beginPath();ctx.arc(x+laneW*.885,y-fh*.1,Math.max(1.2,fh*.045),0,Math.PI*2);ctx.fill();ctx.fillStyle=opening?'#ffe59a':'#8db088';ctx.beginPath();ctx.arc(x+laneW*.885,y+fh*.1,Math.max(1.2,fh*.045),0,Math.PI*2);ctx.fill();ctx.fillStyle='#d9c6a5';ctx.font='600 '+Math.max(4,fh*.11)+'px sans-serif';ctx.textAlign='center';ctx.fillText('▲',x+laneW*.885,y-fh*.15);ctx.fillText('▼',x+laneW*.885,y+fh*.16);
        ctx.fillStyle='#c8a97a';ctx.fillRect(x,y+fh*.46,laneW,Math.max(1,fh*.08));ctx.fillStyle='#ead3a7';ctx.fillRect(x+laneW*.08,y+fh*.45,laneW*.84,Math.max(1,fh*.025));}
    }
    // Individual room floors and furniture themes.
    for(let f=12;f>=1;f--){const cy=ys[f-1],y=cy-fh*.5,garden=f>=10,lobby=f===1,room=ctx.createLinearGradient(0,y,0,y+fh);room.addColorStop(0,garden?'#e5edce':lobby?'#e8d2b1':(f%2?'#f4e5cd':'#eedfc6'));room.addColorStop(.72,garden?'#d7e4c4':lobby?'#dfc59f':(f%2?'#ebd6b9':'#e5cfaf'));room.addColorStop(1,'#bf946d');ctx.fillStyle=room;ctx.fillRect(b.roomX,y,b.roomW,fh);
      // Wallpaper, trim and plank seams add texture without reducing foreground contrast.
      ctx.fillStyle=garden?'#d5e1c5':'#f2e3cc';ctx.fillRect(b.roomX+fh*.12,y+fh*.1,b.roomW-fh*.24,fh*.44);ctx.fillStyle='#c8a279';ctx.fillRect(b.roomX,y+fh*.88,b.roomW,fh*.065);ctx.fillStyle='#ead5b3';ctx.fillRect(b.roomX,y+fh*.88,b.roomW,fh*.018);ctx.strokeStyle='#d2b28b';ctx.lineWidth=.65;ctx.beginPath();ctx.moveTo(b.roomX,y+fh*.95);ctx.lineTo(b.roomX+b.roomW,y+fh*.95);ctx.stroke();
      if(lobby){
        ctx.fillStyle='#813e4c';ctx.beginPath();ctx.roundRect(b.roomX+b.roomW*.08,cy+fh*.52,b.roomW*.82,fh*.36,fh*.08);ctx.fill();ctx.fillStyle='#aa6871';ctx.fillRect(b.roomX+b.roomW*.12,cy+fh*.54,b.roomW*.74,fh*.05);
        const deskX=b.roomX+b.roomW*.41;ctx.fillStyle='#9a6343';ctx.fillRect(deskX,cy+fh*.25,b.roomW*.24,fh*.3);ctx.fillStyle='#c58a5e';ctx.fillRect(deskX-fh*.05,cy+fh*.22,b.roomW*.26,fh*.07);ctx.fillStyle='#f3d99f';ctx.fillRect(deskX+b.roomW*.035,cy+fh*.13,b.roomW*.16,fh*.07);ctx.fillStyle=ink;ctx.font='700 '+Math.max(5,fh*.2)+'px Georgia';ctx.textAlign='center';ctx.fillText('WELCOME',deskX+b.roomW*.13,cy+fh*.165);
        // Clock and a leafy floor planter.
        ctx.fillStyle='#ead7ae';ctx.strokeStyle='#876346';ctx.lineWidth=1;ctx.beginPath();ctx.arc(b.restX+b.restW*.16,cy-fh*.2,fh*.16,0,Math.PI*2);ctx.fill();ctx.stroke();ctx.beginPath();ctx.moveTo(b.restX+b.restW*.16,cy-fh*.2);ctx.lineTo(b.restX+b.restW*.16,cy-fh*.29);ctx.moveTo(b.restX+b.restW*.16,cy-fh*.2);ctx.lineTo(b.restX+b.restW*.22,cy-fh*.17);ctx.stroke();
        const px=b.waitX+b.waitW*.82;ctx.fillStyle='#c18b5f';ctx.beginPath();ctx.roundRect(px-fh*.12,cy+fh*.48,fh*.24,fh*.2,3);ctx.fill();ctx.fillStyle='#709071';for(let k=0;k<4;k++){ctx.beginPath();ctx.ellipse(px+(k-1.5)*fh*.07,cy+fh*(.38-(k%2)*.05),fh*.055,fh*.17,(k-1.5)*.2,0,Math.PI*2);ctx.fill();}
        ctx.strokeStyle='#a97a56';ctx.lineWidth=Math.max(1,fh*.07);ctx.beginPath();ctx.arc(b.roomX+b.roomW*.25,cy+fh*.22,fh*.24,Math.PI,0);ctx.lineTo(b.roomX+b.roomW*.49,cy+fh*.49);ctx.stroke();ctx.fillStyle='#faedda';ctx.font='700 '+Math.max(5,fh*.18)+'px sans-serif';ctx.fillText('入口',b.roomX+b.roomW*.37,cy+fh*.25);
      }else if(garden){
        // Rooftop conservatory: tall windows, planter troughs, flower rack and a little tent.
        ctx.fillStyle='#cde4dc';ctx.fillRect(b.restX+b.restW*.04,cy-fh*.39,b.restW*.36,fh*.48);ctx.strokeStyle='#9d805f';ctx.lineWidth=1;ctx.strokeRect(b.restX+b.restW*.04,cy-fh*.39,b.restW*.36,fh*.48);ctx.beginPath();ctx.moveTo(b.restX+b.restW*.22,cy-fh*.39);ctx.lineTo(b.restX+b.restW*.22,cy+fh*.09);ctx.stroke();
        const tentX=b.waitX+b.waitW*.52;ctx.fillStyle='#c89675';ctx.beginPath();ctx.moveTo(tentX,cy+fh*.4);ctx.lineTo(tentX+fh*.36,cy-fh*.02);ctx.lineTo(tentX+fh*.72,cy+fh*.4);ctx.closePath();ctx.fill();ctx.strokeStyle='#92694f';ctx.stroke();ctx.fillStyle='#f1e0c1';ctx.beginPath();ctx.moveTo(tentX+fh*.27,cy+fh*.4);ctx.lineTo(tentX+fh*.36,cy+fh*.14);ctx.lineTo(tentX+fh*.47,cy+fh*.4);ctx.fill();
        for(const px of[b.restX+b.restW*.08,b.restX+b.restW*.83,b.waitX+b.waitW*.85]){ctx.fillStyle='#b98461';ctx.beginPath();ctx.roundRect(px-fh*.12,cy+fh*.46,fh*.24,fh*.16,3);ctx.fill();ctx.fillStyle='#729477';for(let k=0;k<3;k++){ctx.beginPath();ctx.ellipse(px+(k-1)*fh*.09,cy+fh*.3,fh*.07,fh*.2,(k-1)*.22,0,Math.PI*2);ctx.fill();}}
      }else{
        const mode=f%4;
        // Every apartment gets a window with soft sky or sunset light.
        const wx=b.restX+b.restW*.04,wy=cy-fh*.38,ww=b.restW*.22,wh=fh*.37;const sky=ctx.createLinearGradient(0,wy,0,wy+wh);sky.addColorStop(0,f%2?'#a9d1dc':'#edc58b');sky.addColorStop(1,f%2?'#e3d4aa':'#dca17c');ctx.fillStyle=sky;ctx.fillRect(wx,wy,ww,wh);ctx.strokeStyle='#9c7759';ctx.lineWidth=Math.max(1,fh*.035);ctx.strokeRect(wx,wy,ww,wh);ctx.beginPath();ctx.moveTo(wx+ww*.5,wy);ctx.lineTo(wx+ww*.5,wy+wh);ctx.moveTo(wx,wy+wh*.55);ctx.lineTo(wx+ww,wy+wh*.55);ctx.stroke();
        if(mode===0){const sx=b.restX+b.restW*.42,sw=b.restW*.45,sy=cy+fh*.37;ctx.fillStyle='#778f7c';ctx.beginPath();ctx.roundRect(sx,sy,sw,fh*.27,fh*.08);ctx.fill();ctx.fillStyle='#b56f48';ctx.beginPath();ctx.roundRect(sx+sw*.08,sy-fh*.18,sw*.84,fh*.21,fh*.07);ctx.fill();ctx.fillStyle='#c69065';ctx.beginPath();ctx.roundRect(sx-fh*.07,sy+fh*.22,sw+fh*.14,fh*.08,3);ctx.fill();ctx.fillStyle='#b88960';ctx.beginPath();ctx.roundRect(sx+sw*.54,cy+fh*.32,sw*.32,fh*.09,3);ctx.fill();}
        else if(mode===1){const sx=b.restX+b.restW*.48,sy=cy-fh*.39;ctx.fillStyle='#986744';ctx.beginPath();ctx.roundRect(sx,sy,b.restW*.4,fh*.73,2);ctx.fill();ctx.fillStyle='#e2c39b';for(let shelf=0;shelf<3;shelf++){const yy=sy+fh*(.2+shelf*.2);ctx.fillRect(sx+fh*.03,yy,b.restW*.34,fh*.025);for(let book=0;book<5;book++){ctx.fillStyle=['#bd7c59','#849277','#d3a855','#8d7061','#738e9d'][(book+shelf)%5];ctx.fillRect(sx+fh*(.05+book*.065),yy-fh*.1,fh*.045,fh*.1);}}}
        else if(mode===2){const tx=b.restX+b.restW*.76,by=cy+fh*.61;ctx.strokeStyle='#ba9169';ctx.lineWidth=fh*.055;ctx.beginPath();ctx.moveTo(tx,by);ctx.lineTo(tx,cy-fh*.28);ctx.stroke();ctx.fillStyle='#d3ad83';ctx.beginPath();ctx.roundRect(tx-fh*.2,cy-fh*.31,fh*.4,fh*.07,2);ctx.fill();ctx.beginPath();ctx.roundRect(tx-fh*.14,cy+fh*.05,fh*.3,fh*.07,2);ctx.fill();ctx.fillStyle='#bb9773';ctx.beginPath();ctx.ellipse(tx-fh*.19,cy+fh*.5,fh*.17,fh*.07,-.2,0,Math.PI*2);ctx.fill();ctx.beginPath();ctx.ellipse(tx+fh*.17,cy+fh*.47,fh*.13,fh*.055,.15,0,Math.PI*2);ctx.fill();}
        else{const hx=b.restX+b.restW*.43,hy=cy+fh*.38;ctx.strokeStyle='#9d714d';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(hx,hy);ctx.lineTo(hx+fh*.14,hy-fh*.27);ctx.lineTo(hx+fh*.28,hy);ctx.stroke();ctx.fillStyle='#d2b185';ctx.fillRect(hx+fh*.08,hy-fh*.03,fh*.12,fh*.09);ctx.strokeStyle='#856c54';ctx.strokeRect(b.restX+b.restW*.13,cy-fh*.31,fh*.31,fh*.24);ctx.strokeRect(b.restX+b.restW*.25,cy-fh*.31,fh*.07,fh*.24);}
        // Low-profile wall art and a soft lamp fill out the remaining negative space.
        ctx.fillStyle=['#d9b888','#a9b49b','#dda182'][mode%3];ctx.fillRect(b.restX+b.restW*.73,cy-fh*.34,fh*.28,fh*.22);ctx.strokeStyle='#9d7958';ctx.lineWidth=1;ctx.strokeRect(b.restX+b.restW*.73,cy-fh*.34,fh*.28,fh*.22);ctx.fillStyle='#c99a68';ctx.beginPath();ctx.roundRect(b.waitX+b.waitW*.82,cy+fh*.29,fh*.24,fh*.09,3);ctx.fill();ctx.beginPath();ctx.arc(b.waitX+b.waitW*.94,cy+fh*.16,fh*.085,Math.PI,0);ctx.fill();
      }
      // Warm queues, brass call plates and aligned landing thresholds.
      ctx.setLineDash([Math.max(2,fh*.08),Math.max(2,fh*.09)]);ctx.strokeStyle='#cdb08a';ctx.lineWidth=.8;ctx.beginPath();ctx.moveTo(b.waitX-b.roomW*.045,y+fh*.16);ctx.lineTo(b.waitX-b.roomW*.045,y+fh*.77);ctx.stroke();ctx.setLineDash([]);ctx.strokeStyle='#b89268';ctx.lineWidth=Math.max(1,fh*.035);ctx.beginPath();ctx.moveTo(b.waitX+b.waitW*.06,cy+fh*.4);ctx.lineTo(b.waitX+b.waitW*.89,cy+fh*.4);ctx.stroke();ctx.fillStyle='#b98a5e';ctx.beginPath();ctx.roundRect(b.waitX+b.waitW*.91,cy-fh*.13,fh*.13,fh*.26,2);ctx.fill();ctx.fillStyle='#f3d98e';ctx.beginPath();ctx.arc(b.waitX+b.waitW*.975,cy,Math.max(1.3,fh*.04),0,Math.PI*2);ctx.fill();
      ctx.fillStyle='#d0ad82';ctx.fillRect(b.roomX,y+fh*.91,b.shaftX+b.shaftW-b.roomX,Math.max(1,fh*.06));ctx.fillStyle='#f1dfc3';ctx.fillRect(b.roomX,y+fh*.91,b.shaftX+b.shaftW-b.roomX,Math.max(1,fh*.018));ctx.fillStyle='#fff5df';ctx.strokeStyle='#c8a783';ctx.beginPath();ctx.roundRect(w*.012,cy-fh*.26,w*.034,fh*.52,5);ctx.fill();ctx.stroke();ctx.fillStyle='#76573d';ctx.font='800 '+Math.max(8,Math.min(12,fh*.38))+'px sans-serif';ctx.textAlign='center';ctx.fillText(safeFloor(f),w*.029,cy);
    }
    // Deep timber corner posts finish the exterior silhouette; floor geometry is unchanged.
    ctx.fillStyle='#8e5c44';ctx.fillRect(b.roomX-w*.012,b.top-fh*.5,w*.012,fh*12);ctx.fillRect(b.roomX+b.roomW,b.top-fh*.5,w*.012,fh*12);ctx.fillRect(b.railX+b.railW,b.top-fh*.5,w*.013,fh*12);
    ctx.strokeStyle='#845a3f';ctx.lineWidth=1;ctx.strokeRect(b.roomX,b.top-fh*.5,b.roomW,fh*12);ctx.strokeRect(b.railX,b.top-fh*.5,b.railW,fh*12);
  }
  function drawBubble(ctx, x, y, text, color, fontSize) { ctx.save();ctx.font = `700 ${fontSize}px sans-serif`; const width = ctx.measureText(text).width + fontSize * .9, height = fontSize * 1.65;ctx.shadowColor='rgba(73,48,29,.22)';ctx.shadowBlur=4;ctx.shadowOffsetY=1;ctx.fillStyle=color;ctx.strokeStyle='#fffdf7';ctx.lineWidth=Math.max(1.2,fontSize*.14);ctx.beginPath();ctx.roundRect(x-width/2,y-height/2,width,height,height*.36);ctx.fill();ctx.stroke();ctx.shadowColor='transparent';ctx.strokeStyle='#9d7555';ctx.lineWidth=.65;ctx.stroke();ctx.fillStyle='#583b29';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(text,x,y);ctx.restore();return {width,height}; }
  function drawCar(ctx, x, y, lane, floor, direction, target, now, laneW, floorH, visualFloor=floor) {
    const colors = ['#df873d', '#529cc8', '#d5ad34'], accent = colors[lane], cap = lCall('get_capacity', lane), carW = Math.min(laneW * .90, 180), carH = Math.min(floorH * .88, 72), left = x - carW / 2, top = y - carH / 2, tagFloor = f => f ? `${safeFloor(f)}F` : '待命', arrow = direction > 0 ? '▲' : direction < 0 ? '▼' : '●', targetLabel = target ? `${tagFloor(floor)} ${arrow} ${tagFloor(target)}` : `${tagFloor(floor)} ● 待命`, isTop = visualFloor >= 12, badgeY = isTop ? top + carH + 12 : top - 14;
    // Keep the top-floor status bubble beside the cabin, below the roof and sign.
    drawBubble(ctx, x, badgeY, targetLabel, '#fff4dc', Math.max(7, Math.min(9, laneW * .19)));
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
  function drawWaitingMood(ctx,x,y,size,age){if(age<8)return;ctx.save();ctx.strokeStyle=age>=12?'#9e594f':'#80614d';ctx.lineWidth=Math.max(.65,size*.035);ctx.lineCap='round';const browY=y-size*.12,tilt=age>=12?size*.055:size*.025;for(const side of[-1,1]){ctx.beginPath();ctx.moveTo(x+side*size*.19,browY-tilt);ctx.lineTo(x+side*size*.08,browY+tilt);ctx.stroke();}if(age>=12){ctx.fillStyle='#8aabc1';ctx.beginPath();ctx.ellipse(x+size*.31,y-size*.25,size*.045,size*.075,-.3,0,Math.PI*2);ctx.fill();}ctx.restore();}
  function drawBuilding(now=performance.now()){
    const canvas=$('lift-canvas');if(!canvas||!core)return;const surface=canvasContext(canvas);if(!surface)return;const{ctx,width:w,height:h}=surface,b=buildingLayout(w,h),ys=floorCoordinates(b),fh=b.floorH,laneW=b.railW/3;ctx.clearRect(0,0,w,h);
    for(let f=1;f<=12;f++){const y=ys[f-1],rest=lCall('get_floor_count',f,1),waiting=lCall('get_floor_count',f,0);ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='#87694e';ctx.font='700 '+Math.max(6,Math.min(9,fh*.22))+'px sans-serif';ctx.fillText('休 '+rest,b.restX+b.restW*.5,y-fh*.34);ctx.fillText('等 '+waiting,b.waitX+b.waitW*.49,y-fh*.34);
      const restShown=Math.min(rest,2),faceSize=Math.min(29,fh*.64);for(let j=0;j<restShown;j++){const x=b.restX+b.restW*(.48+j*.34),py=y+fh*.15;drawFuzzyCat(ctx,x,py,faceSize,lCall('get_floor_resident_id',f,j),1);drawBubble(ctx,x+faceSize*.47,py-faceSize*.48,'Zzz','#e6efd9',Math.max(5,Math.min(7,fh*.19)));}if(rest>restShown)drawBubble(ctx,b.restX+b.restW*.88,y+fh*.18,'+'+(rest-restShown),'#fff5df',Math.max(6,Math.min(8,fh*.22)));
      const shown=Math.min(waiting,4),catSize=Math.min(27,fh*.65),slot=b.waitW*.205,startX=b.waitX+b.waitW*.09;for(let j=0;j<shown;j++){const id=lCall('get_wait_id',f,j),dest=lCall('get_wait_dest',f,j),age=lCall('get_wait_age',f,j),x=startX+j*slot+catSize*.42,py=y+fh*.15,color=age<4?'#dcebd1':age<10?'#f5dfa1':'#edb7a8';drawFuzzyCat(ctx,x,py,catSize,id,age>=12?.94:0);drawWaitingMood(ctx,x,py,catSize,age);drawBubble(ctx,x,y-fh*.27,(dest>f?'↑':'↓')+safeFloor(dest)+'F',color,Math.max(6,Math.min(8,fh*.22)));}if(waiting>shown)drawBubble(ctx,b.waitX+b.waitW*.91,y+fh*.18,'+'+(waiting-shown),'#fff4df',Math.max(6,Math.min(8,fh*.22)));
    }
    for(let lane=0;lane<3;lane++){const floor=lCall('get_position',lane),direction=lCall('get_dir',lane),target=lCall('get_target',lane);let track=liftVisual[lane];if(!track)liftVisual[lane]=track={from:floor,to:floor,started:now,duration:0};if(track.to!==floor){track.from=track.to;track.to=floor;track.started=now;track.duration=lCall('get_stage',lane)===1&&!reducedMotion.matches?Math.min(360,360/lCall('get_speed')):0;}const t=track.duration?Math.max(0,Math.min(1,(now-track.started)/track.duration)):1,eased=t*t*(3-2*t);if(t>=1)track.duration=0;const visualFloor=track.from+(track.to-track.from)*eased,x=b.railX+(lane+.5)*laneW,cy=floorYAt(b,visualFloor);drawCar(ctx,x,cy,lane,floor,direction,target,now,laneW,fh,visualFloor);}
    buildingNeedsPaint=liftVisual.some((track,lane)=>track&&(track.duration>0||track.to!==lCall('get_position',lane)));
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
    $('lift-origin').addEventListener('change', () => updateDestChoices()); $('lift-add').addEventListener('click', addPassenger); $('lift-remove').addEventListener('click', () => { if (lCall('remove')) { safeLiftManualEvent('已移除一位候梯乘客。'); paint(); } }); $('lift-recall').addEventListener('click', () => { lCall('recall'); liftVisual.fill(null); paint(); }); $('lift-canvas').addEventListener('click', (event) => { const p = positionCanvas(event.currentTarget, event), layout = buildingLayout(p.w, p.h), inFloorArea = p.y >= layout.top && p.y < layout.top+layout.floorH*12, row = Math.max(0, Math.min(11, Math.floor((p.y-layout.top) / layout.floorH))), floor = 12 - row; if (inFloorArea && p.x >= layout.waitX && p.x <= layout.waitX + layout.waitW) { $('lift-origin').value = String(floor); updateDestChoices(); $('lift-destination').value = 'random'; const id = lCall('add', floor, 0, 1); if (id) { safeLiftManualEvent(`點選大貓房候梯區：新增一位貓咪，從 ${safeFloor(floor)} 樓前往隨機樓層。`); paint(); } } });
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
