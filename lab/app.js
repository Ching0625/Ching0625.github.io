(() => {
  'use strict';

  const $ = (id) => document.getElementById(id);
  const tabs = [...document.querySelectorAll('.project-tab')];
  const panes = { eco: $('pane-eco'), lift: $('pane-lift') };
  let current = 'eco', core = null, lastFrame = performance.now(), lastCanvasAnimation = 0, ecoAccumulator = 0, liftAccumulator = 0, buildingNeedsPaint = false;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const liftVisual = [null, null, null];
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

  function drawEco(now = performance.now()) {
    const canvas = $('eco-canvas'); if (!canvas || !core) return;
    const motionTime = reducedMotion.matches ? 0 : now;
    const bounds = canvas.getBoundingClientRect(); if (!bounds.width || !bounds.height) return;
    const dpr = Math.min(devicePixelRatio || 1, 2), cellW = bounds.width / 80, cellH = bounds.height / 24;
    if (canvas.width !== Math.round(bounds.width * dpr) || canvas.height !== Math.round(bounds.height * dpr)) { canvas.width = Math.round(bounds.width * dpr); canvas.height = Math.round(bounds.height * dpr); }
    const ctx = canvas.getContext('2d'); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.fillStyle = '#fff7e8'; ctx.fillRect(0, 0, bounds.width, bounds.height);
    for (let i = 0; i < 1920; i++) {
      const type = eCall('get_cell', i); if (!type) continue;
      const x = (i % 80) * cellW, y = Math.floor(i / 80) * cellH, cx = x + cellW / 2, cy = y + cellH / 2;
      ctx.fillStyle = type === 1 ? 'rgba(36,169,154,.12)' : 'rgba(239,140,174,.16)';
      ctx.beginPath(); ctx.roundRect(x + .45, y + .35, Math.max(1, cellW - .9), Math.max(1, cellH - .7), Math.min(2.5, cellH * .2)); ctx.fill();
      const phase = i * 2.399963 + motionTime / 1000 * (type === 1 ? 2.2 : 1.35);
      ctx.save(); ctx.translate(Math.sin(phase) * Math.min(1.25, cellW * .16), Math.cos(phase * 1.15) * Math.min(.9, cellH * .15));
      if (type === 2) { ctx.translate(cx, cy); ctx.rotate(Math.sin(phase) * .055); ctx.translate(-cx, -cy); }
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      if (Math.min(cellW, cellH) >= 7) {
        const glyph = type === 1 ? (eCall('get_symbols') ? '🐟' : '🐠') : (eCall('get_symbols') ? '🐈' : '🐱');
        ctx.font = `${Math.max(7, Math.min(15, cellH * .92, cellW * 1.08))}px "Segoe UI Emoji", "Apple Color Emoji", sans-serif`;
        ctx.fillText(glyph, cx, cy + .25);
      } else {
        const scale = Math.max(3, Math.min(cellW, cellH) * .92), px = cx - scale / 2, py = cy - scale / 2;
        ctx.fillStyle = type === 1 ? '#159e91' : '#e879a0';
        ctx.beginPath();
        if (type === 1) { ctx.ellipse(cx, cy, scale * .32, scale * .23, 0, 0, Math.PI * 2); ctx.fill(); ctx.beginPath(); ctx.moveTo(px + scale * .25, cy); ctx.lineTo(px, py + scale * .2); ctx.lineTo(px, py + scale * .8); ctx.closePath(); ctx.fill(); }
        else { ctx.moveTo(px + scale * .12, py + scale * .35); ctx.lineTo(px + scale * .18, py); ctx.lineTo(px + scale * .42, py + scale * .22); ctx.lineTo(px + scale * .62, py + scale * .22); ctx.lineTo(px + scale * .84, py); ctx.lineTo(px + scale * .9, py + scale * .35); ctx.quadraticCurveTo(px + scale, py + scale * .8, cx, py + scale); ctx.quadraticCurveTo(px, py + scale * .82, px + scale * .12, py + scale * .35); ctx.fill(); }
      }
      ctx.restore();
    }
      if (eCall('get_grid')) { ctx.beginPath(); ctx.strokeStyle = 'rgba(89, 151, 113, .17)'; ctx.lineWidth = .55; for (let c = 1; c < 80; c++) { const x = c * cellW; ctx.moveTo(x, 0); ctx.lineTo(x, bounds.height); } for (let r = 1; r < 24; r++) { const y = r * cellH; ctx.moveTo(0, y); ctx.lineTo(bounds.width, y); } ctx.stroke(); }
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
  function buildingLayout(width) { const compact = width < 500, x = compact ? 53 : 73, gap = compact ? 6 : 12, remaining = Math.max(110, width - x - 10), stay = Math.max(55, Math.floor((remaining - gap * 2) * .29)), waiting = Math.max(55, Math.floor((remaining - gap * 2) * .36)), shaft = Math.max(58, remaining - stay - waiting - gap * 2), shaftX = x + stay + gap, waitX = shaftX + shaft + gap; return { compact, x, gap, stay, shaft, shaftX, waitX }; }
  function drawBuilding(now = performance.now()) {
    const canvas = $('lift-canvas'); if (!canvas || !core) return; const r = canvas.getBoundingClientRect(); if (!r.width || !r.height) return; const dpr = Math.min(devicePixelRatio || 1, 2), pixelWidth = Math.round(r.width * dpr), pixelHeight = Math.round(r.height * dpr); if (canvas.width !== pixelWidth) canvas.width = pixelWidth; if (canvas.height !== pixelHeight) canvas.height = pixelHeight;
    const motionTime = reducedMotion.matches ? 0 : now;
    const ctx = canvas.getContext('2d'); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, r.width, r.height); ctx.fillStyle = '#f4f8ff'; ctx.fillRect(0, 0, r.width, r.height);
    const { compact, x, gap, stay: stayW, shaft: shaftW, shaftX, waitX } = buildingLayout(r.width), top = 15, bottom = 13, h = (r.height - top - bottom) / 12, labelX = 25;
    const stayWFit = Math.min(stayW, r.width - x - 12), actualShaftW = Math.max(36, waitX - shaftX), actualWaitW = Math.max(52, r.width - waitX - 9);
    ctx.font = '10px ui-monospace, monospace'; ctx.textBaseline = 'middle';
    for (let f = 12; f >= 1; f--) { const y = top + (12 - f) * h, cy = y + h * .5; ctx.fillStyle = '#736b76'; ctx.textAlign = 'right'; ctx.fillText(safeFloor(f), labelX, cy); ctx.strokeStyle = 'rgba(112,133,173,.22)'; ctx.beginPath(); ctx.moveTo(x - 6, y + h); ctx.lineTo(r.width - 7, y + h); ctx.stroke();
      ctx.fillStyle = 'rgba(71,181,151,.16)'; ctx.fillRect(x, y + 3, stayWFit, Math.max(4, h - 6)); ctx.fillStyle = '#39927c'; ctx.textAlign = 'left'; const rest = lCall('get_floor_count', f, 1); ctx.fillText(compact ? `休息 ${rest}` : `休息區　${fmt(rest)}`, x + 3, cy);
      // 獨立的電梯井位在休息區和候梯區之間，車廂從不繪製到休息區。
      ctx.fillStyle = '#e7e9f4'; ctx.fillRect(shaftX, y + 1, actualShaftW, Math.max(6, h - 2));
      ctx.fillStyle = 'rgba(233,139,174,.19)'; ctx.fillRect(waitX, y + 3, actualWaitW, Math.max(4, h - 6)); ctx.fillStyle = '#bc6685'; ctx.fillText(compact ? `候 ${lCall('get_floor_count', f, 0)}` : `候梯區　${fmt(lCall('get_floor_count', f, 0))}`, waitX + 3, cy);
      ctx.save(); ctx.beginPath(); ctx.rect(shaftX + 1, top - 2, Math.max(1, actualShaftW - 2), h * 12 + 4); ctx.clip();
      const liftGroupW = Math.min(compact ? 90 : 150, actualShaftW - 5), carSlot = liftGroupW / 3, carW = Math.max(18, carSlot - 3), liftH = Math.max(compact ? 18 : 22, Math.min(29, h - 4));
      for (let li = 0; li < 3; li++) {
        const floor = lCall('get_position', li), stage = lCall('get_stage', li), dir = lCall('get_dir', li);
        let track = liftVisual[li];
        if (!track) liftVisual[li] = track = { from: floor, to: floor, started: now, duration: 0 };
        if (track.to !== floor) { track.from = track.to; track.to = floor; track.started = now; track.duration = stage === 1 && !reducedMotion.matches ? Math.min(560, 900 / lCall('get_speed')) : 0; }
        const t = track.duration ? Math.max(0, Math.min(1, (now - track.started) / track.duration)) : 1, eased = t * t * (3 - 2 * t);
        if (t >= 1) { track.from = track.to; track.duration = 0; }
        const visualFloor = track.from + (track.to - track.from) * eased, by = top + (12 - visualFloor + .5) * h - liftH / 2, bx = shaftX + (actualShaftW - liftGroupW) / 2 + li * carSlot + (carSlot - carW) / 2, cx = bx + carW / 2;
        // 轎廂外框和雙門直接畫在井道，不覆蓋休息區色塊。
        ctx.fillStyle = '#fff'; ctx.strokeStyle = COLORS.lifts[li]; ctx.lineWidth = 2; ctx.beginPath(); ctx.roundRect(bx, by, carW, liftH, 5); ctx.fill(); ctx.stroke();
        ctx.fillStyle = COLORS.lifts[li]; ctx.globalAlpha = .42; ctx.fillRect(bx + 2, by + 3, Math.max(2, (carW - 4) / 2), liftH - 6); ctx.fillRect(bx + carW / 2, by + 3, Math.max(2, (carW - 4) / 2), liftH - 6); ctx.globalAlpha = 1;
        const load = lCall('get_capacity', li), catSize = Math.max(13, Math.min(22, liftH - 2, carW - 3)), blink = reducedMotion.matches ? 0 : .5 + .5 * Math.sin(motionTime / 1000 * 4 + li * 1.8);
        drawMascot(ctx, cx, by + liftH * .53, catSize, li * 2 + Math.min(load, 5), blink);
        if (load > 1) { ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.roundRect(bx + carW - 13, by + 1, 12, 10, 5); ctx.fill(); ctx.fillStyle = '#564953'; ctx.font = 'bold 7px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(`+${load - 1}`, bx + carW - 7, by + 6); }
      }
      ctx.restore();
      const waiting = lCall('get_floor_count', f, 0), catCount = Math.min(waiting, compact ? 2 : 3), catSize = Math.min(compact ? 13 : 18, Math.max(9, h - 3));
      ctx.save(); ctx.beginPath(); ctx.rect(waitX, top - 2, actualWaitW, h * 12 + 4); ctx.clip();
      for (let j = 0; j < catCount; j++) drawFuzzyCat(ctx, waitX + actualWaitW - 8 - j * (catSize * .64), cy, catSize, f * 3 + j + waiting, reducedMotion.matches ? 0 : .5 + .5 * Math.sin(motionTime / 800 + f + j));
      if (waiting > catCount) { ctx.fillStyle = '#9f5976'; ctx.font = `${compact ? 7 : 9}px sans-serif`; ctx.textAlign = 'right'; ctx.fillText(`+${waiting - catCount}`, waitX + actualWaitW - 3 - catCount * (catSize * .64), cy); }
      ctx.restore();
    }
    ctx.save(); ctx.beginPath(); ctx.rect(shaftX, top, actualShaftW, h * 12); ctx.clip(); ctx.strokeStyle = 'rgba(104,112,153,.48)'; ctx.lineWidth = 2; ctx.setLineDash([4, 4]); ctx.beginPath(); ctx.moveTo(shaftX + 5, top); ctx.lineTo(shaftX + 5, top + h * 12); ctx.moveTo(shaftX + actualShaftW - 5, top); ctx.lineTo(shaftX + actualShaftW - 5, top + h * 12); ctx.stroke(); ctx.setLineDash([]); ctx.restore();
    ctx.fillStyle = '#67736c'; ctx.font = '8px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'top'; ctx.fillText('休息區', x + stayWFit / 2, r.height - 10); ctx.fillText('電梯井', shaftX + actualShaftW / 2, r.height - 10); ctx.fillText('候梯區', waitX + actualWaitW / 2, r.height - 10);
    buildingNeedsPaint = liftVisual.some((track, i) => track && (track.duration > 0 || track.to !== lCall('get_position', i)));
  }

  function drawMascot(ctx, x, y, size, coatIndex = 0, blink = 0) {
    drawFuzzyCat(ctx, x, y, size, coatIndex, blink);
  }

  function makeFloorList() {
    const host = $('lift-floors'); host.replaceChildren(); for (let f = 12; f >= 1; f--) { const row = document.createElement('div'); row.className = 'floor-row'; const label = document.createElement('b'); label.textContent = `${safeFloor(f)} 樓`; const stay = document.createElement('span'); stay.textContent = `停留 ${fmt(lCall('get_floor_count', f, 1))}`; const waiting = document.createElement('span'); waiting.textContent = `候梯 ${fmt(lCall('get_floor_count', f, 0))}`; row.append(label, stay, waiting); host.append(row); }
  }

  function makeCars() {
    const host = $('lift-cars'); host.replaceChildren(); const titles = ['01 號', '02 號', '03 號'];
    for (let i = 0; i < 3; i++) {
      const card = document.createElement('article'); card.className = 'card car-card';
      const head = document.createElement('div'); head.className = 'car-heading';
      const title = document.createElement('b'); title.innerHTML = `<i class="lift-dot" style="--dot:${COLORS.lifts[i]}"></i> 🐱 ${titles[i]}`;
      const floor = lCall('get_position', i), direction = lCall('get_dir', i), load = lCall('get_capacity', i);
      const location = document.createElement('span'); location.textContent = `${safeFloor(floor)} 樓${direction > 0 ? ' ↑' : direction < 0 ? ' ↓' : ''}`; head.append(title, location);
      const cats = document.createElement('div'); cats.className = 'cat-passengers'; cats.setAttribute('aria-label', `車廂內有 ${load} 位貓咪`);
      const portraits = document.createElement('span'); portraits.className = 'cat-portraits'; const faceCount = Math.max(1, Math.min(load, 5));
      for (let j = 0; j < faceCount; j++) { const face = document.createElement('canvas'); face.className = 'fuzzy-avatar'; face.width = 56; face.height = 52; face.setAttribute('aria-hidden', 'true'); drawFuzzyCat(face.getContext('2d'), 28, 27, 42, i * 2 + j + load); portraits.append(face); }
      const caption = document.createElement('span'); caption.textContent = load ? `${load} 隻貓咪搭乘中` : '等貓咪上車'; cats.append(portraits, caption);
      const stats = document.createElement('div'); stats.className = 'car-stats';
      const phrases = [`🐾 ${load} / 10 隻`, `累計使用 ${fmt(lCall('get_used', i))}`, `移動 ${fmt(lCall('get_distance', i))} 層`, lCall('get_stage', i) === 2 ? '停靠中' : lCall('get_stage', i) ? '行駛中' : '待命'];
      for (const phrase of phrases) { const s = document.createElement('span'); s.textContent = phrase; stats.append(s); }
      const stop = document.createElement('small'), sf = lCall('get_stop_floor', i);
      stop.textContent = sf ? `最近停靠：${safeFloor(sf)} 樓・上車 ${lCall('get_stop_in', i)} 位・下車 ${lCall('get_stop_out', i)} 位` : '尚無停靠紀錄';
      card.append(head, cats, stats, stop); host.append(card);
    }
  }

  function paintLiftStats() {
    const assign = [['lift-time', 'get_time'], ['lift-total', 'get_total'], ['lift-staying', 'get_staying'], ['lift-waiting', 'get_waiting'], ['lift-riding', 'get_riding'], ['lift-average', 'get_average_wait_x10'], ['lift-departed', 'get_departed'], ['lift-departed-average', 'get_departed_average'], ['lift-boards', 'get_boards'], ['lift-total-wait', 'get_total_wait']]; for (const [id, f] of assign) put(id, id === 'lift-average' ? (lCall(f) / 10).toFixed(1).replace(/\.0$/, '') : fmt(lCall(f)));
    setBadge('lift-status', Boolean(lCall('get_running'))); $('lift-play').textContent = lCall('get_running') ? 'Ⅱ　暫停' : '▶　開始'; $('lift-add').disabled = lCall('get_total') >= 150; $('lift-remove').disabled = lCall('get_waiting') === 0;
    makeFloorList(); makeCars();
    const displayFloor = (f) => `${safeFloor(f)} 樓`;
    const events = []; for (let i = 0; i < lCall('get_event_count'); i++) { const k = lCall('get_event', i, 0), a = lCall('get_event', i, 1), b = lCall('get_event', i, 2), c = lCall('get_event', i, 3); const car = `${a < 3 ? ['01', '02', '03'][Math.max(0, a)] + ' 號貓咪電梯' : '貓咪電梯'}`; let message = '貓咪大樓已更新。'; if (k === 1) message = `貓咪 ${c ? `#${c}` : ''} 在 ${displayFloor(a)} 呼叫，要前往 ${displayFloor(b)}。`; if (k === 2) message = `已派出 ${a + 1 < 10 ? '0' : ''}${a + 1} 號貓咪電梯服務 ${displayFloor(b)} 的${c > 0 ? '上行' : '下行'}呼叫。`; if (k === 3) message = `貓咪 #${b} 在 ${displayFloor(a)} 上車，電梯目前載有 ${c} 隻。`; if (k === 4) message = `${car}停靠 ${displayFloor(b)}，完成上下客。`; if (k === 5) message = `${car}抵達 ${displayFloor(b)}，車內有 ${c} 隻貓咪。`; if (k === 6) message = `一樓自動來了一隻貓咪，準備前往 ${displayFloor(a)}。`; if (k === 7) message = `貓咪 #${c} 抵達 ${displayFloor(a)}，要休息 ${b} 個時間單位。`; if (k === 8) message = `貓咪 #${b} 已從一樓回家。`; if (k === 9) message = `已從 ${displayFloor(a)} 候梯區請 ${b} 隻貓咪離開。`; if (k === 10) message = a ? `課堂示範預跑 ${a} 個時間單位，${fmt(b)} 隻貓咪已住進大樓。` : '貓咪大樓準備完成，模擬時間從 0 開始。'; if (k === 11) message = `${car}已返抵一樓，保留車內貓咪與累計使用量。`; if (k === 12) message = `三台貓咪電梯召回完成（第 ${a} 次），樓內共 ${fmt(b)} 隻貓咪。`; events.push([`T+${fmt(lCall('get_event', i, 4))}`, message, k >= 2 && k <= 5 ? 'lift' : '']); }
    showEvents('lift-events', events); $('lift-canvas').dataset.time = String(lCall('get_time'));
  }

  function paint() { if (!core) return; paintEcoStats(); paintLiftStats(); if (current === 'eco') { drawEco(); if ($('eco-chart').dataset.last !== `${eCall('get_hist_count')}-${eCall('get_time')}`) { drawChart(); $('eco-chart').dataset.last = `${eCall('get_hist_count')}-${eCall('get_time')}`; } } else { drawBuilding(); requestAnimationFrame((now) => { if (current === 'lift' && buildingNeedsPaint) drawBuilding(now); }); } }
  function frame(now) { const delta = Math.min(100, now - lastFrame); lastFrame = now; if (core) { let ecoChanged = false, liftChanged = false; if (eCall('get_running')) { ecoAccumulator += delta * eCall('get_speed') / 460; while (ecoAccumulator >= 1) { eCall('step'); ecoAccumulator -= 1; ecoChanged = true; } if (ecoChanged) paintEcoStats(); } if (lCall('get_running')) { liftAccumulator += delta * lCall('get_speed') / 460; while (liftAccumulator >= 1) { lCall('step'); liftAccumulator -= 1; liftChanged = true; } if (liftChanged) paintLiftStats(); } const animate = !reducedMotion.matches && now - lastCanvasAnimation >= 50; if (current === 'eco' && (ecoChanged || animate)) drawEco(now); if (current === 'lift' && (liftChanged || animate || buildingNeedsPaint)) drawBuilding(now); if (ecoChanged || liftChanged || animate) lastCanvasAnimation = now; } requestAnimationFrame(frame); }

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
      eCall('reset', 400, 140, 20261210); lCall('reset', 0); syncScenarioFields(); populateFloorChoices(); bindControls(); paint(); requestAnimationFrame(frame); observeCanvas();
    } catch (error) {
      $('runtime-label').textContent = error instanceof Error ? error.message : 'C++ 核心載入失敗'; $('runtime-label').parentElement.classList.add('runtime-error'); console.error('WebAssembly startup error:', error);
      $('eco-play').disabled = true; $('lift-play').disabled = true;
    }
  }

  function syncScenarioFields() { const p = $('eco-initial-p'), c = $('eco-initial-c'); for (const [id, countId] of [['eco-scenario', 0]]) { const scenario = $(id).value; const pair = scenario === 'plants' ? [1200, 40] : scenario === 'predators' ? [120, 260] : [400, 140]; p.value = pair[0]; c.value = pair[1]; } put('eco-capacity', `共 ${fmt(Number(p.value) + Number(c.value))} / 1,920 格`); }
  function populateFloorChoices() { const origin = $('lift-origin'); const to = $('lift-destination'); origin.replaceChildren(); to.replaceChildren(); const random = document.createElement('option'); random.value = 'random'; random.textContent = '隨機樓層'; to.append(random); for (let f = 1; f <= 12; f++) { const a = document.createElement('option'); a.value = String(f); a.textContent = `${safeFloor(f)} 樓`; origin.append(a); const b = a.cloneNode(true); to.append(b); } origin.value = '1'; to.value = 'random'; }

  function bindControls() {
    for (const tab of tabs) tab.addEventListener('click', () => { current = tab.dataset.project; for (const t of tabs) { const active = t === tab; t.classList.toggle('active', active); t.setAttribute('aria-selected', String(active)); } for (const key of ['eco', 'lift']) panes[key].classList.toggle('active', key === current); paint(); });
    $('rules-open').addEventListener('click', openRules);
    $('eco-scenario').addEventListener('change', syncScenarioFields); for (const field of [$('eco-initial-p'), $('eco-initial-c')]) field.addEventListener('input', () => { const sum = Math.max(0, Number($('eco-initial-p').value) || 0) + Math.max(0, Number($('eco-initial-c').value) || 0); put('eco-capacity', sum > 1920 ? `超出上限 ${fmt(sum - 1920)} 格` : `共 ${fmt(sum)} / 1,920 格`); $('eco-capacity').classList.toggle('form-error', sum > 1920); });
    $('eco-play').addEventListener('click', () => { eCall('toggle'); paintEcoStats(); }); $('eco-step').addEventListener('click', () => { if (!eCall('get_running')) { eCall('step'); paint(); } }); $('eco-reset').addEventListener('click', () => { const p = Math.max(0, Math.min(1920, Number($('eco-initial-p').value) || 0)), c = Math.max(0, Math.min(1920 - p, Number($('eco-initial-c').value) || 0)); $('eco-initial-p').value = p; $('eco-initial-c').value = c; eCall('reset', p, c, 0); paint(); });
    $('eco-speed').addEventListener('input', (event) => { eCall('set_speed', Number(event.target.value)); put('eco-speed-value', `×${event.target.value}`); }); $('eco-grid').addEventListener('change', (e) => { eCall('set_grid', Number(e.target.checked)); drawEco(); }); $('eco-symbols').addEventListener('change', (e) => { eCall('set_symbols', Number(e.target.checked)); drawEco(); }); $('eco-add-p').addEventListener('click', () => { const done = eCall('add', 1, 20); ecoManualEvent(done, '生產者'); paint(); }); $('eco-add-c').addEventListener('click', () => { const done = eCall('add', 2, 10); ecoManualEvent(done, '消費者'); paint(); });
    $('eco-canvas').addEventListener('pointermove', (event) => { const p = positionCanvas(event.currentTarget, event), col = Math.max(0, Math.min(79, Math.floor(p.x / (p.w / 80)))), row = Math.max(0, Math.min(23, Math.floor(p.y / (p.h / 24)))), i = row * 80 + col, type = eCall('get_cell', i), tooltip = $('canvas-tooltip') || createTooltip(); if (!type) { tooltip.hidden = true; return; } const age = eCall('get_age', i), detail = type === 1 ? `生產者・生命 ${age} 步・繁殖計時 ${eCall('get_breed', i)} / 4` : `消費者・生命 ${age} 步・飢餓計時 ${eCall('get_hunger', i)} / 4`; tooltip.textContent = `第 ${row + 1} 列・第 ${col + 1} 欄　${detail}`; tooltip.hidden = false; const wrap = event.currentTarget.parentElement, wr = wrap.getBoundingClientRect(); tooltip.style.left = `${Math.min(p.x + 8, wr.width - tooltip.offsetWidth - 4)}px`; tooltip.style.top = `${Math.max(4, p.y - 36)}px`; }); $('eco-canvas').addEventListener('pointerleave', () => { const tip = $('canvas-tooltip'); if (tip) tip.hidden = true; }); $('eco-canvas').addEventListener('click', (event) => { const p = positionCanvas(event.currentTarget, event), i = Math.floor(p.y / (p.h / 24)) * 80 + Math.floor(p.x / (p.w / 80)); if (eCall('click', i, Number($('eco-place-kind').value))) { paint(); } });
    $('lift-scenario').addEventListener('change', (event) => { lCall('reset', event.target.value === 'class' ? 1 : 0); paint(); }); $('lift-reset').addEventListener('click', () => { lCall('reset', $('lift-scenario').value === 'class' ? 1 : 0); paint(); }); $('lift-play').addEventListener('click', () => { lCall('toggle'); paintLiftStats(); }); $('lift-step').addEventListener('click', () => { if (!lCall('get_running')) { lCall('step'); paint(); } }); $('lift-speed').addEventListener('input', (event) => { lCall('set_speed', Number(event.target.value)); put('lift-speed-value', `×${event.target.value}`); }); $('lift-auto').addEventListener('change', (event) => { lCall('set_auto', Number(event.target.checked)); });
    $('lift-origin').addEventListener('change', () => updateDestChoices()); $('lift-add').addEventListener('click', addPassenger); $('lift-remove').addEventListener('click', () => { if (lCall('remove')) { safeLiftManualEvent('已移除一位候梯乘客。'); paint(); } }); $('lift-recall').addEventListener('click', () => { lCall('recall'); paint(); }); $('lift-canvas').addEventListener('click', (event) => { const p = positionCanvas(event.currentTarget, event), row = Math.max(0, Math.min(11, Math.floor((p.y - 15) / ((p.h - 28) / 12)))), floor = 12 - row, { waitX } = buildingLayout(p.w); if (p.x >= waitX) { $('lift-origin').value = String(floor); updateDestChoices(); $('lift-destination').value = 'random'; const id = lCall('add', floor, 0, 1); if (id) { safeLiftManualEvent(`點選候梯區：新增一位貓咪，從 ${safeFloor(floor)} 樓前往隨機樓層。`); paint(); } } });
    window.addEventListener('keydown', (event) => { if (event.altKey || event.ctrlKey || event.metaKey || event.target instanceof HTMLInputElement || event.target instanceof HTMLSelectElement || event.target instanceof HTMLTextAreaElement || $('rules-dialog').open) return; if (event.code === 'Space') { event.preventDefault(); const id = current === 'eco' ? 'eco-play' : 'lift-play'; if (!$(id).disabled) $(id).click(); } else if (event.key === 'ArrowRight') { event.preventDefault(); $(current === 'eco' ? 'eco-step' : 'lift-step').click(); } else if (current === 'lift' && /^[1-9ABC]$/.test(event.key.toUpperCase())) { const v = event.key.toUpperCase(), f = v === 'A' ? 10 : v === 'B' ? 11 : v === 'C' ? 12 : Number(v); $('lift-origin').value = String(f); updateDestChoices(); $('lift-destination').value = 'random'; addPassenger(); } else if (current === 'lift' && event.key.toLowerCase() === 'r') $('lift-recall').click(); else if (current === 'lift' && event.key === '-') $('lift-remove').click(); });
  }

  function createTooltip() { const tip = document.createElement('div'); tip.id = 'canvas-tooltip'; tip.className = 'canvas-tooltip'; tip.hidden = true; $('eco-canvas').parentElement.append(tip); return tip; }
  function ecoManualEvent(done, kind) { if (!done) return; safeEcoEvent(`手動加入 ${fmt(done)} 隻${kind}，模擬時間保持不變。`); }
  function safeEcoEvent(message) { const existing = eCall('get_events'); void existing; const host = $('eco-events'), li = document.createElement('li'), mark = document.createElement('span'), copy = document.createElement('span'), time = document.createElement('time'); li.className = 'manual-event'; mark.className = 'event-mark'; mark.textContent = '◆'; copy.textContent = message || '已更新棲地。'; time.textContent = `T+${fmt(eCall('get_time'))}`; li.append(mark, copy, time); if (host.firstElementChild?.classList.contains('event-empty')) host.replaceChildren(); host.prepend(li); while (host.children.length > 7) host.lastElementChild.remove(); }
  function updateDestChoices() { const origin = Number($('lift-origin').value); for (const option of $('lift-destination').options) { if (option.value !== 'random') option.disabled = Number(option.value) === origin; } if (Number($('lift-destination').value) === origin) $('lift-destination').value = 'random'; }
  function addPassenger() { const origin = Number($('lift-origin').value), selection = $('lift-destination').value, id = lCall('add', origin, selection === 'random' ? 0 : Number(selection), selection === 'random' ? 1 : 0); if (!id) return; safeLiftManualEvent(`新貓咪 #${id} 報到：從 ${safeFloor(origin)} 樓前往 ${selection === 'random' ? '隨機樓層' : `${safeFloor(Number(selection))} 樓`}。`); paint(); }
  function safeLiftManualEvent(message) { const host = $('lift-events'), li = document.createElement('li'), mark = document.createElement('span'), copy = document.createElement('span'), time = document.createElement('time'); mark.className = 'event-mark event-mark-lift'; mark.textContent = '↗'; copy.textContent = (message || '已新增貓咪乘客。').replaceAll('候梯乘客', '候梯貓咪').replaceAll('候梯隊列', '候梯區'); time.textContent = `T+${fmt(lCall('get_time'))}`; li.append(mark, copy, time); if (host.firstElementChild?.classList.contains('event-empty')) host.replaceChildren(); host.prepend(li); while (host.children.length > 8) host.lastElementChild.remove(); }
  function observeCanvas() { const ro = new ResizeObserver(() => { paint(); }); for (const canvas of document.querySelectorAll('canvas')) ro.observe(canvas); window.addEventListener('orientationchange', () => setTimeout(paint, 100)); }

  $('rules-dialog').addEventListener('click', (event) => { if (event.target === $('rules-dialog')) $('rules-dialog').close(); }); start();
})();
