(() => {
  'use strict';

  const $ = (id) => document.getElementById(id);
  const tabs = [...document.querySelectorAll('.project-tab')];
  const panes = { eco: $('pane-eco'), lift: $('pane-lift') };
  let current = 'eco', core = null, lastFrame = performance.now(), ecoAccumulator = 0, liftAccumulator = 0, buildingNeedsPaint = false;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const liftVisual = [null, null, null];
  let buildingArtKey = '', buildingArtPending = false;
  const buildingBackground = new Image();
  buildingBackground.src = './assets/cat-building-bg.png';
  buildingBackground.addEventListener('load', () => {
    buildingArtKey = '';
    if (current === 'lift' && core) { drawBuildingArt(); drawBuilding(); }
  });
  function catCoatById(id){const palette=[{fur:'#efaa57',patch:'#b86732',iris:'#85a54a'},{fur:'#f6eee1',patch:'#d18b56',iris:'#a6a945'},{fur:'#373437',patch:'#141418',iris:'#c8ad58'},{fur:'#fffaf0',patch:'#d6d0c4',iris:'#a6a945'},{fur:'#eee9df',patch:'#222126',iris:'#a2a94c'},{fur:'#c9a078',patch:'#75513a',iris:'#a4a849'}];return palette[Math.abs(Number(id)||0)%palette.length];}
  const COLORS = { plant: '#24a99a', consumer: '#ef8cae', lifts: ['#ef8547', '#45a8e2', '#f3c51f'] };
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
  const mochiCats = Array.from({length:6},(_,coat)=>[false,true].map(sleeping=>{
    const palettes=[['#ffe1b8','#eea166','#d77d87'],['#fff5e7','#d5c9b8','#e8919a'],['#f7d7ca','#b9877d','#df8290'],['#e4e1ef','#aaa5c2','#dc8997'],['#45434b','#8a8792','#ee9ba5'],['#f3eadc','#ba8860','#df8992']],[fur,patch,blush]=palettes[coat];
    const mark=coat===0?'<path d="M20 12q4-4 8 0l-2 6h-5z" fill="'+patch+'"/>':coat===1?'<path d="M12 22q2-6 7-4l1 6h-8z" fill="'+patch+'"/>':coat===2?'<path d="M12 20q4-6 8-3l-2 6h-7zm17 12q3-4 7-2l-2 5h-6z" fill="'+patch+'"/>':coat===3?'<path d="M12 22q2-5 7-3l1 6h-8z" fill="'+patch+'"/>':coat===4?'<path d="M12 21q3-6 8-3l-2 6h-7z" fill="'+patch+'"/>':'<path d="M12 22q3-5 8-3l-2 6h-7zm16-6q3-4 7-1l-2 5h-6z" fill="'+patch+'"/>';
    const eyes=sleeping?'<path d="M18 20q2 2 4 0m4 0q2 2 4 0" fill="none" stroke="#51433e" stroke-width="1.25" stroke-linecap="round"/>':'<circle cx="20" cy="20" r="1.2" fill="#393238"/><circle cx="28" cy="20" r="1.2" fill="#393238"/><circle cx="20.35" cy="19.65" r=".38" fill="#fff"/><circle cx="28.35" cy="19.65" r=".38" fill="#fff"/>';
    const body=sleeping?'<ellipse cx="28" cy="37" rx="14" ry="6.5" fill="'+fur+'"/><path d="M39 37q7-3 7 2-1 4-5 3" fill="none" stroke="'+fur+'" stroke-width="3" stroke-linecap="round"/><ellipse cx="25" cy="40" rx="8" ry="2.5" fill="'+patch+'" opacity=".6"/>':'<path d="M13 38C6 41 6 34 12 31" fill="none" stroke="'+fur+'" stroke-width="3.2" stroke-linecap="round"/><ellipse cx="25" cy="36" rx="11" ry="8" fill="'+fur+'"/><ellipse cx="19" cy="42" rx="3.5" ry="2" fill="'+fur+'"/><ellipse cx="31" cy="42" rx="3.5" ry="2" fill="'+fur+'"/>';
    const headShift=sleeping?'-8 2':'0 0';
    const svg='<svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 48 48"><ellipse cx="24" cy="45" rx="13" ry="1.8" fill="#624a38" opacity=".14"/>'+body+'<g transform="translate('+headShift+')"><path d="M14 20 15 12q.4-2 2.4-.8l4.5 3.6q2.8-1 5.6 0L32 11q2-1.2 2.4.8l1 8a11 11 0 1 1-21.4.2Z" fill="'+fur+'"/>'+mark+eyes+'<path d="M23 24q1-1.2 2 0-1 1.6-2 0Z" fill="#d9828f"/><circle cx="17" cy="24" r="1.45" fill="'+blush+'" opacity=".7"/><circle cx="31" cy="24" r="1.45" fill="'+blush+'" opacity=".7"/></g></svg>';
    const image=new Image();image.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);image.addEventListener('load',()=>{if(current==='lift'&&core)drawBuilding();});return image;
  }));
  const liftCabins=['#ef8547','#45a8e2','#f3c51f'].map((color,index)=>{const inner=['#ffbd83','#8dd3f4','#ffea76'][index],id='E'+(index+1),svg='<svg xmlns="http://www.w3.org/2000/svg" width="160" height="78" viewBox="0 0 160 78"><defs><linearGradient id="wood" x2="0" y2="1"><stop stop-color="'+color+'"/><stop offset="1" stop-color="'+color+'"/></linearGradient><linearGradient id="glass" x2="1" y2="1"><stop stop-color="#fff" stop-opacity=".62"/><stop offset=".35" stop-color="'+inner+'" stop-opacity=".7"/><stop offset="1" stop-color="'+color+'" stop-opacity=".46"/></linearGradient><radialGradient id="lamp"><stop stop-color="#fff8d8" stop-opacity=".8"/><stop offset="1" stop-color="#fff8d8" stop-opacity="0"/></radialGradient></defs><ellipse cx="80" cy="74" rx="52" ry="3" fill="#58422f" opacity=".22"/><path d="M55 9C47 3 46 1 43 2L45 16M105 9c8-6 9-8 12-7l-2 15" fill="url(#wood)" stroke="#79583b" stroke-width="2.5"/><path d="M49 9q31-8 62 0" fill="none" stroke="#f3d798" stroke-width="2"/><circle cx="53" cy="13" r="4" fill="#d4b16d" stroke="#80613e" stroke-width="1.5"/><circle cx="107" cy="13" r="4" fill="#d4b16d" stroke="#80613e" stroke-width="1.5"/><rect x="27" y="15" width="106" height="56" rx="12" fill="url(#wood)" stroke="#715037" stroke-width="3"/><rect x="33" y="21" width="94" height="44" rx="8" fill="url(#glass)" stroke="#fff0c9" stroke-width="2"/><ellipse cx="80" cy="39" rx="39" ry="23" fill="url(#lamp)"/><path d="M39 27v30m82-30v30" stroke="#fff" stroke-opacity=".84" stroke-width="2.5" stroke-linecap="round"/><path d="m47 24 15-2-18 31" fill="#fff" opacity=".24"/><path d="M80 23v40" stroke="#fff1bd" stroke-opacity=".86" stroke-width="1.6"/><path d="M36 62h88" stroke="#805b3c" stroke-width="2"/><rect x="66" y="68" width="28" height="4" rx="2" fill="#d4ad5b" stroke="#79583b" stroke-width="1"/><text x="80" y="13" text-anchor="middle" font-family="sans-serif" font-size="7" font-weight="700" fill="#fff8e8">'+id+'</text></svg>';const image=new Image();image.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);image.addEventListener('load',()=>{if(current==='lift'&&core)drawBuilding();});return image;});
  function drawMochiCat(ctx,x,y,size,id=0,sleeping=false){const sprite=mochiCats[((Math.abs(Number(id)||0)%6)+6)%6][sleeping?1:0];if(!sprite.complete||!sprite.naturalWidth)return;ctx.save();ctx.shadowColor='rgba(85,58,39,.18)';ctx.shadowBlur=Math.max(1,size*.07);ctx.shadowOffsetY=Math.max(.5,size*.025);ctx.drawImage(sprite,x-size/2,y-size/2,size,size);ctx.restore();}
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

  function drawFuzzyCat(ctx,x,y,size,variant=0,blink=0){drawMochiCat(ctx,x,y,size,variant,blink>.5);}
  function drawResidentCat(ctx,x,y,size,id,pose=0){drawMochiCat(ctx,x,y,size,id,pose>.5);}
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
  function buildingLayout(width,height){const roomX=width*.025,roomW=width*.67,shaftX=width*.705,shaftW=width*.275,top=height*.105,floorH=height*.865/12,restX=roomX+roomW*.045,restW=roomW*.405,waitX=roomX+roomW*.49,waitW=roomW*.47,railX=width*.69,railW=width*.286;return{roomX,roomW,shaftX,shaftW,restX,restW,waitX,waitW,railX,railW,top,floorH,sx:width/900,sy:height/600};}
  function floorCoordinates(b){return Array.from({length:12},(_,i)=>b.top+(11.5-i)*b.floorH);}
  function floorYAt(b,f){return b.top+(12.5-Math.max(1,Math.min(12,f)))*b.floorH;}
  function floorPalette(floor){if(floor>=10)return ['#e9d5ff','#fce7f3'];if(floor>=6)return floor%2?['#dbeafe','#d1fae5']:['#d1fae5','#dbeafe'];if(floor>=2)return floor%2?['#ffedd5','#fef3c7']:['#fef3c7','#ffedd5'];return ['#ffe4e6','#f6cfda'];}
  function repairRoomPatch(ctx,w,xRatio,y,floor,patchW,patchH,alpha=1){const x=xRatio*w;ctx.save();ctx.globalAlpha=alpha;ctx.fillStyle=floorPalette(floor)[0];ctx.beginPath();ctx.roundRect(x-patchW/2,y-patchH/2,patchW,patchH,Math.min(3,patchH*.14));ctx.fill();ctx.restore();}
  function drawStaticCatPatch(ctx,x,y,width,height,color,pillow=false){ctx.save();if(pillow){ctx.shadowColor='rgba(105,73,49,.12)';ctx.shadowBlur=Math.max(1,height*.1);ctx.shadowOffsetY=Math.max(.5,height*.05);ctx.fillStyle=color;ctx.strokeStyle='rgba(133,98,70,.42)';ctx.lineWidth=Math.max(.7,height*.04);ctx.beginPath();ctx.roundRect(x-width/2,y-height/2,width,height,height*.34);ctx.fill();ctx.stroke();ctx.shadowColor='transparent';ctx.strokeStyle='rgba(255,250,235,.7)';ctx.lineWidth=Math.max(.5,height*.025);ctx.beginPath();ctx.roundRect(x-width*.4,y-height*.31,width*.8,height*.62,height*.26);ctx.stroke();ctx.restore();return;}const scale=ctx.canvas.width/Math.max(1,ctx.canvas.clientWidth),cx=Math.round(x*scale),cy=Math.round(y*scale),iw=Math.max(1,Math.round(width*scale)),ih=Math.max(1,Math.round(height*scale));let fill=color;try{const sample=(sx,sy)=>Array.from(ctx.getImageData(Math.max(0,Math.min(ctx.canvas.width-1,sx)),Math.max(0,Math.min(ctx.canvas.height-1,sy)),1,1).data);const L=sample(cx-Math.round(iw*.7),cy),R=sample(cx+Math.round(iw*.7),cy);fill='rgb('+[0,1,2].map(i=>Math.round((L[i]+R[i])/2)).join(',')+')';}catch{}ctx.fillStyle=fill;ctx.globalAlpha=.97;ctx.beginPath();ctx.roundRect(x-width/2,y-height/2,width,height,Math.min(2.5,height*.08));ctx.fill();ctx.restore();}
  function canvasContext(canvas){const r=canvas.getBoundingClientRect();if(!r.width||!r.height)return null;const d=Math.min(devicePixelRatio||1,2),w=Math.round(r.width*d),h=Math.round(r.height*d);if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}const ctx=canvas.getContext('2d');ctx.setTransform(d,0,0,d,0,0);return{ctx,width:r.width,height:r.height};}
  function drawBuildingArt(){
    const canvas=$('lift-art-canvas');if(!canvas)return;const surface=canvasContext(canvas);if(!surface)return;
    const{ctx,width:w,height:h}=surface,b=buildingLayout(w,h),fh=b.floorH,colors=['#e79555','#76a9d3','#e0bc53'];
    ctx.clearRect(0,0,w,h);ctx.fillStyle='#fbf2e0';ctx.fillRect(0,0,w,h);
    if(buildingBackground.complete&&buildingBackground.naturalWidth){ctx.save();ctx.imageSmoothingEnabled=true;ctx.drawImage(buildingBackground,0,0,w,h);ctx.restore();}
    else{ctx.fillStyle='#ead8b9';ctx.fillRect(w*.01,h*.12,w*.97,h*.84);}
    // Dreamy macaron washes tint each level while keeping the original furniture
    // and shelves visible through the translucent color layers.
    for(let floor=1;floor<=12;floor++){
      const y=floorYAt(b,floor),topEdge=y-fh*.49,height=fh*.98,pair=floorPalette(floor),opacity=.39;
      const wash=ctx.createLinearGradient(w*.03,topEdge,w*.68,topEdge+height);wash.addColorStop(0,pair[0]);wash.addColorStop(1,pair[1]);ctx.save();ctx.globalAlpha=opacity;ctx.fillStyle=wash;ctx.fillRect(w*.03,topEdge,w*.65,height);ctx.restore();
      if(floor>=10){ctx.save();ctx.globalAlpha=.38;ctx.fillStyle='#fffdf8';for(let star=0;star<4;star++){const sx=w*(.11+star*.17+(floor%2)*.035),sy=topEdge+height*(.27+(star%2)*.42);ctx.beginPath();ctx.arc(sx,sy,Math.max(1,w*.0018),0,Math.PI*2);ctx.fill();}ctx.restore();}
    }
    // Cover every illustrated static cat in the room. Bed cats get matching
    // cushion patches; cats printed on open shelves get small wall/floor insets.
    // Positions are measured in the 1265 × 920 source image, keeping the fixes
    // aligned when the responsive canvas changes size.
    const sx=w/1265,sy=h/920;
    const staticCats=[
      // Bed illustrations: replace the painted cats with small matching cushions.
      [130,132,36,19,'#edc7c2'],[130,204,36,19,'#ead5ce'],[130,276,36,19,'#d3dfc8'],
      [130,347,36,19,'#d9e2dc'],[130,419,36,19,'#d9e3dc'],[130,491,36,19,'#edc9d1'],
      [130,562,36,19,'#c8e1e8'],[130,634,36,19,'#d5e6e7'],[130,706,36,19,'#edd1c4'],
      [130,778,36,19,'#ddc9ea'],[130,850,36,19,'#d9c8ea'],
      // Printed cats on shelves and in the waiting area.
      [241,204,66,44,'#f0dfc8'],[495,337,74,34,'#f0dfc8'],[582,337,69,34,'#f0dfc8'],[706,337,72,34,'#f0dfc8'],
      [542,409,124,42,'#f0dfc8'],[724,409,78,36,'#f0dfc8'],
      [239,480,70,44,'#f0dfc8'],[343,480,76,40,'#f0dfc8'],
      [582,552,70,37,'#f0dfc8'],[684,552,73,36,'#f0dfc8'],
      [239,625,70,44,'#f0dfc8'],[503,625,72,36,'#f0dfc8'],[694,625,76,34,'#f0dfc8'],
      [239,697,70,44,'#f0dfc8'],[590,697,71,36,'#f0dfc8'],[719,697,74,35,'#f0dfc8'],
      [239,768,70,44,'#f0dfc8'],[351,768,72,36,'#f0dfc8'],[725,768,82,34,'#f0dfc8'],
      [733,813,83,35,'#f0dfc8'],[350,871,50,27,'#f0dfc8'],[252,869,58,29,'#f0dfc8'],[350,871,52,27,'#f0dfc8']
    ];
    for(let i=0;i<staticCats.length;i++){const [px,py,pw,ph,color]=staticCats[i];drawStaticCatPatch(ctx,px*sx,py*sy,pw*sx,ph*sy,color,i<11);}
    // Erase the printed rest/wait numerals so these labels only appear when live.
    for(const py of [109,178,244,312,382,453,525,595,666,737,774,843])for(const px of [244,638])drawStaticCatPatch(ctx,px*sx,py*sy,34*sx,15*sy,'#f0dfc8');
    // Preserve the supplied room illustration; replace only its printed elevator cars.
    const shaftLeft=w*.69,shaftRight=w*.976,top=h*.025,bottom=h*.977,laneW=(shaftRight-shaftLeft)/3;
    const shaft=ctx.createLinearGradient(shaftLeft,0,shaftRight,0);shaft.addColorStop(0,'#8c6548');shaft.addColorStop(.055,'#f3e4c9');shaft.addColorStop(.95,'#efe0c2');shaft.addColorStop(1,'#8b6243');ctx.fillStyle=shaft;ctx.fillRect(shaftLeft,top,shaftRight-shaftLeft,bottom-top);
    for(let lane=0;lane<3;lane++){const x=shaftLeft+lane*laneW;const railFill=['#efad78','#8bc7e8','#f3d965'][lane];ctx.fillStyle=railFill;ctx.globalAlpha=.82;ctx.fillRect(x+laneW*.055,top,laneW*.89,bottom-top);ctx.globalAlpha=1;ctx.fillStyle='rgba(255,255,255,.26)';ctx.fillRect(x+laneW*.09,top,laneW*.82,bottom-top);ctx.strokeStyle='#76543a';ctx.lineWidth=Math.max(1.2,w*.0015);ctx.beginPath();ctx.moveTo(x+laneW*.16,top);ctx.lineTo(x+laneW*.16,bottom);ctx.moveTo(x+laneW*.84,top);ctx.lineTo(x+laneW*.84,bottom);ctx.stroke();ctx.strokeStyle=colors[lane];ctx.globalAlpha=.85;ctx.lineWidth=Math.max(1.5,w*.002);ctx.strokeRect(x+laneW*.055,top,laneW*.89,bottom-top);ctx.globalAlpha=1;
      for(let floor=1;floor<=12;floor++){const y=floorYAt(b,floor);ctx.fillStyle=colors[lane];ctx.globalAlpha=.62;ctx.beginPath();ctx.arc(x+laneW*.9,y,Math.max(1.5,fh*.055),0,Math.PI*2);ctx.fill();ctx.globalAlpha=1;}}
    // Fine ceiling bounce and a warm landing halo, painted behind the moving cabins.
    for(let floor=1;floor<=12;floor++){const y=floorYAt(b,floor),edge=y+fh*.43;const light=ctx.createLinearGradient(0,edge-3,0,edge+4);light.addColorStop(0,'rgba(255,255,245,.28)');light.addColorStop(1,'rgba(111,75,45,0)');ctx.fillStyle=light;ctx.fillRect(w*.025,edge-3,w*.66,6);}
    ctx.strokeStyle='#87684b';ctx.lineWidth=Math.max(1.2,w*.002);ctx.strokeRect(shaftLeft,top,shaftRight-shaftLeft,bottom-top);
    for(let lane=0;lane<3;lane++){const cx=shaftLeft+(lane+.5)*laneW;ctx.fillStyle='#fff6e5';ctx.strokeStyle=colors[lane];ctx.lineWidth=Math.max(1,w*.0016);ctx.beginPath();ctx.roundRect(cx-laneW*.32,h*.035,laneW*.64,h*.038,h*.012);ctx.fill();ctx.stroke();ctx.fillStyle='#654b37';ctx.font='800 '+Math.max(7,Math.min(10,w*.012))+'px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('E'+(lane+1),cx,h*.054);}
    // Replace the illustration's misspelled lobby-carpet lettering with a clean sign.
    const carpetX=w*.381,carpetY=h*.954,carpetW=w*.154,carpetH=h*.029;ctx.fillStyle='#d8886d';ctx.strokeStyle='#a85e50';ctx.lineWidth=Math.max(.8,w*.001);ctx.beginPath();ctx.moveTo(carpetX-carpetW*.5,carpetY+carpetH*.3);ctx.lineTo(carpetX-carpetW*.46,carpetY-carpetH*.5);ctx.lineTo(carpetX+carpetW*.46,carpetY-carpetH*.5);ctx.lineTo(carpetX+carpetW*.5,carpetY+carpetH*.3);ctx.lineTo(carpetX+carpetW*.46,carpetY+carpetH*.5);ctx.lineTo(carpetX-carpetW*.46,carpetY+carpetH*.5);ctx.closePath();ctx.fill();ctx.stroke();ctx.fillStyle='#fff1d6';ctx.font='700 '+Math.max(5,Math.min(8,w*.009))+'px Georgia,serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('WELCOME',carpetX,carpetY);
    // Repaint the illustration's floor badges so every displayed floor is accurate.
    ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='800 '+Math.max(8,Math.min(12,fh*.34))+'px sans-serif';
    for(let floor=1;floor<=12;floor++){const y=floorYAt(b,floor),x=w*.029,rx=w*.018,ry=fh*.28;ctx.fillStyle=['#ed9c91','#e6ad62','#9cafbd','#e1b7c5','#d9a16d','#97b1bd','#d5b477','#e9946d','#b9a28d','#dc896e','#91a87f','#df9868'][floor-1];ctx.strokeStyle='rgba(106,75,54,.72)';ctx.lineWidth=1.1;ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);ctx.fill();ctx.stroke();ctx.fillStyle='#fff7e7';ctx.fillText(safeFloor(floor),x,y+.4);}
  }
  function drawCar(ctx,x,y,lane,floor,direction,target,now,laneW,floorH,visualFloor=floor){
    const accent=['#e99558','#77a9d2','#e2bc54'][lane],capacity=lCall('get_capacity',lane),width=Math.min(laneW*.985,132),height=Math.min(floorH*.88,64),top=y-height*.5,left=x-width*.5,sprite=liftCabins[lane];
    ctx.save();ctx.shadowColor='rgba(67,48,32,.16)';ctx.shadowBlur=5;ctx.shadowOffsetY=2;
    if(sprite.complete&&sprite.naturalWidth)ctx.drawImage(sprite,left,top,width,height);
    else{ctx.fillStyle=accent;ctx.strokeStyle='#68452f';ctx.lineWidth=2.4;ctx.beginPath();ctx.roundRect(left,top,width,height,Math.min(12,height*.24));ctx.fill();ctx.stroke();ctx.fillStyle='#f8f1d9';ctx.beginPath();ctx.roundRect(left+width*.08,top+height*.16,width*.84,height*.66,Math.min(8,height*.2));ctx.fill();}
    ctx.restore();
    const colGap=(width-20)/5,rowGap=height*.22,catSize=Math.max(6,Math.min(10,colGap*.68,height*.24));
    for(let seat=0;seat<10;seat++){const row=Math.floor(seat/5),col=seat%5,px=left+10+colGap*(col+.5),py=top+height*(.43+row*.22);ctx.fillStyle='rgba(255,251,236,.34)';ctx.beginPath();ctx.roundRect(px-colGap*.43,py-rowGap*.45,colGap*.86,rowGap*.9,2);ctx.fill();if(seat<capacity){drawMochiCat(ctx,px,py-catSize*.08,catSize,lCall('get_car_id',lane,seat),false);ctx.fillStyle='#fffaf0';ctx.beginPath();ctx.roundRect(px-3,py+catSize*.34,6,4.5,2);ctx.fill();ctx.fillStyle='#574633';ctx.font='700 3.7px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(safeFloor(lCall('get_car_dest',lane,seat)),px,py+catSize*.56);}}
    const stage=lCall('get_stage',lane),status=stage===0?'待命':stage===1?'行駛中':stage===2?'停靠中':'召回中',labelY=y+height*.5+Math.max(3,floorH*.08),text=safeFloor(floor)+'F '+(direction>0?'▲':direction<0?'▼':'·')+' '+status;
    ctx.save();ctx.font='700 '+Math.max(5.2,Math.min(7,laneW*.15))+'px sans-serif';const tagW=Math.min(laneW*.99,ctx.measureText(text).width+8),tagH=Math.max(8,floorH*.22);ctx.shadowColor='rgba(66,44,29,.25)';ctx.shadowBlur=3;ctx.shadowOffsetY=1;ctx.fillStyle='#68452f';ctx.strokeStyle='#d0a267';ctx.lineWidth=.8;ctx.beginPath();ctx.roundRect(x-tagW/2,labelY-tagH/2,tagW,tagH,3);ctx.fill();ctx.stroke();ctx.shadowColor='transparent';ctx.fillStyle='#fff1d2';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(text,x,labelY,tagW-4);ctx.restore();
  }
  function drawQueuePill(ctx,x,y,label,color,kind='wait'){ctx.save();const isWait=kind==='wait',fontSize=isWait?Math.max(12,Math.min(17,ctx.canvas.clientWidth*.014)):6;ctx.font=`${isWait?'800':'600'} ${fontSize}px sans-serif`;const padX=isWait?Math.max(9,fontSize*.72):3,padY=isWait?Math.max(5,fontSize*.48):1,width=Math.max(isWait?48:18,ctx.measureText(label).width+padX*2),height=Math.max(isWait?27:9,fontSize+padY*2);ctx.shadowColor='rgba(72,49,33,.25)';ctx.shadowBlur=isWait?3:0;ctx.shadowOffsetY=isWait?1:0;ctx.fillStyle=color;ctx.beginPath();ctx.roundRect(x-width/2,y-height/2,width,height,height/2);ctx.fill();ctx.shadowColor='transparent';if(isWait){ctx.strokeStyle='rgba(255,255,255,.96)';ctx.lineWidth=2;ctx.stroke();}const isRed=color==='#e97972',isGreen=color==='#76ad79';ctx.fillStyle=isWait?(isGreen||isRed?'#fffdf4':'#533b24'):'#554536';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(label,x,y+.3);ctx.restore();}
  function drawFloorCount(ctx,x,y,label,count,tone){if(!count)return;ctx.save();ctx.font='600 6px sans-serif';const text=label+count,width=ctx.measureText(text).width+6;ctx.fillStyle=tone;ctx.globalAlpha=.9;ctx.beginPath();ctx.roundRect(x-width/2,y-4.5,width,9,4.5);ctx.fill();ctx.fillStyle='#74573e';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(text,x,y);ctx.restore();}
  function drawBuilding(now=performance.now()){
    const canvas=$('lift-canvas');if(!canvas||!core)return;const surface=canvasContext(canvas);if(!surface)return;const{ctx,width:w,height:h}=surface,b=buildingLayout(w,h),ys=floorCoordinates(b),fh=b.floorH,laneW=b.railW/3;ctx.clearRect(0,0,w,h);
    for(let lane=0;lane<3;lane++)for(let floor=1;floor<=12;floor++){if(lCall('get_position',lane)!==floor||lCall('get_stage',lane)!==2)continue;const x=b.railX+lane*laneW,y=floorYAt(b,floor),glow=ctx.createRadialGradient(x+laneW*.5,y,1,x+laneW*.5,y,laneW*.65);glow.addColorStop(0,'rgba(255,219,128,.55)');glow.addColorStop(1,'rgba(255,219,128,0)');ctx.fillStyle=glow;ctx.fillRect(x,y-fh*.48,laneW,fh*.96);ctx.save();ctx.shadowColor='#ffe09a';ctx.shadowBlur=9;ctx.strokeStyle='rgba(255,225,155,.86)';ctx.lineWidth=Math.max(1,w*.002);ctx.strokeRect(x+laneW*.035,y-fh*.44,laneW*.93,fh*.88);ctx.restore();}
    for(let f=1;f<=12;f++){
      const y=ys[f-1],rest=lCall('get_floor_count',f,1),waiting=lCall('get_floor_count',f,0);
      drawFloorCount(ctx,b.restX+b.restW*.86,y-fh*.28,'休',rest,'#f0dfc1');drawFloorCount(ctx,b.waitX+b.waitW*.82,y-fh*.28,'等',waiting,'#e9e2cb');
      const restShown=Math.min(rest,2),catSize=Math.min(23,fh*.5),restX=b.restX+b.restW*.57;
      for(let j=0;j<restShown;j++){const x=restX+j*catSize*.92,py=y+fh*.17;drawMochiCat(ctx,x,py,catSize,lCall('get_floor_resident_id',f,j),true);}
      if(rest>restShown)drawQueuePill(ctx,b.restX+b.restW*.88,y+fh*.19,'+'+(rest-restShown),'#efe0c7');
      const shown=Math.min(waiting,3),queueCatSize=Math.min(22,fh*.48),slot=b.waitW*.23,startX=b.waitX+b.waitW*.12;
      for(let j=0;j<shown;j++){const id=lCall('get_wait_id',f,j),dest=lCall('get_wait_dest',f,j),age=lCall('get_wait_age',f,j),x=startX+j*slot+queueCatSize*.45,py=y+fh*.18,tone=age<4?'#76ad79':age<10?'#e9bd55':'#e97972';drawMochiCat(ctx,x,py,queueCatSize,id,false);drawQueuePill(ctx,x,y-fh*.31,(dest>f?'↑':'↓')+safeFloor(dest)+'F',tone,'wait');}
      if(waiting>shown)drawQueuePill(ctx,b.waitX+b.waitW*.88,y+fh*.18,'+'+(waiting-shown),'#eadbbf');
    }
    for(let lane=0;lane<3;lane++){const floor=lCall('get_position',lane),direction=lCall('get_dir',lane),target=lCall('get_target',lane);let track=liftVisual[lane];if(!track)liftVisual[lane]=track={from:floor,to:floor,started:now,duration:0};if(track.to!==floor){track.from=track.to;track.to=floor;track.started=now;track.duration=lCall('get_stage',lane)===1&&!reducedMotion.matches?Math.min(360,360/lCall('get_speed')):0;}const t=track.duration?Math.max(0,Math.min(1,(now-track.started)/track.duration)):1,eased=t*t*(3-2*t);if(t>=1)track.duration=0;const visualFloor=track.from+(track.to-track.from)*eased,x=b.railX+(lane+.5)*laneW,cy=floorYAt(b,visualFloor);drawCar(ctx,x,cy,lane,floor,direction,target,now,laneW,fh,visualFloor);}
    buildingNeedsPaint=liftVisual.some((track,lane)=>track&&(track.duration>0||track.to!==lCall('get_position',lane)));
  }
  function drawMascot(ctx, x, y, size, coatIndex = 0, blink = 0) {
    drawFuzzyCat(ctx, x, y, size, coatIndex, blink);
  }

  function rescueCar(index) {
    if (!lCall('rescue', index)) return;
    liftVisual[index] = null;
    safeLiftManualEvent(`⚡ ${['E1 橘號', 'E2 藍號', 'E3 黃號'][index]}電梯已解除停靠等待並重新派車。`);
    paint();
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
         const detail = document.createElement('div'); detail.className = 'fleet-dest'; const rescue = document.createElement('button'); rescue.className = 'button fleet-rescue'; rescue.type = 'button'; rescue.textContent = '⚡ 解除卡住'; rescue.setAttribute('aria-label', `E${i + 1} 解除卡住並重新派車`); rescue.addEventListener('click', () => rescueCar(i)); card.append(head, progress, meta, detail, rescue); host.append(card);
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
      if (kind === 6) message = `一樓新來一隻貓咪 #${b}，準備前往 ${displayFloor(a)}。`;
      if (kind === 7) message = `貓咪 #${b} 抵達 ${displayFloor(a)}，將休息 ${c} 個時間單位。`;
      if (kind === 8) message = `貓咪 #${b} 已從 ${displayFloor(a)} 回家。`;
      if (kind === 9) message = `已從 ${displayFloor(a)} 候梯區請 ${b} 隻貓咪離開。`;
      if (kind === 10) message = a ? `課堂示範預跑 ${a} 個時間單位，${fmt(b)} 隻貓咪已住進大樓。` : '貓咪大樓準備完成，模擬時間從 0 開始。';
      if (kind === 11) message = '貓咪電梯已依召回要求返回一樓，保留乘客和累計用量。';
      if (kind === 12) message = `三台貓咪電梯召回完成（第 ${a} 次），樓內共 ${fmt(b)} 隻貓咪。`;
      if (kind === 13) message = `⚡ ${['01 橘號', '02 藍號', '03 黃號'][a] || '指定'}電梯已解除停靠等待並重新派車。`;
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
    ['旅程與人流', '抵達目的樓層後停留 20–100 個時間單位。停留結束後，80% 機率回一樓離開，20% 機率前往其他樓層。模擬運行期間，一樓每個時間單位隨機新增 0–2 隻貓咪。平均等候按每次上車計；離場平均按完成旅程的離場貓咪計。']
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
      eCall('reset', 400, 140, 20261210); lCall('reset', $('lift-scenario').value === 'class' ? 1 : 0); syncScenarioFields(); populateFloorChoices(); bindControls(); paint(); requestAnimationFrame(frame); observeCanvas();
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
    $('lift-scenario').addEventListener('change', (event) => { lCall('reset', event.target.value === 'class' ? 1 : 0); liftVisual.fill(null); paint(); }); $('lift-reset').addEventListener('click', () => { lCall('reset', $('lift-scenario').value === 'class' ? 1 : 0); liftVisual.fill(null); paint(); }); $('lift-play').addEventListener('click', () => { lCall('toggle'); paintLiftStats(); }); $('lift-step').addEventListener('click', () => { if (!lCall('get_running')) { lCall('step'); paint(); } }); $('lift-speed').addEventListener('input', (event) => { lCall('set_speed', Number(event.target.value)); put('lift-speed-value', `×${event.target.value}`); });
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
