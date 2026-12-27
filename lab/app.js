(() => {
  'use strict';

  const $ = (id) => document.getElementById(id);
  const tabs = [...document.querySelectorAll('.project-tab')];
  const panes = { eco: $('pane-eco'), lift: $('pane-lift') };
  let current = 'eco', core = null, lastFrame = performance.now(), ecoAccumulator = 0, liftAccumulator = 0, buildingNeedsPaint = false;
  let ecoAlertKey='',liftAlertKey='',ecoNoticeSeq=0;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const liftVisual = [null, null, null];
  let buildingArtKey = '', buildingArtPending = false;
  const buildingReference = new Image();
  buildingReference.src = './assets/cat-building-bg.png';
  buildingReference.addEventListener('load', () => { buildingArtKey = ''; if (current === 'lift' && core) drawBuildingArt(); });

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
  const liftCabins=['#ed9254','#66addb','#ebc84f'].map((color,index)=>{const inner=['#ffd7b5','#d8f0f8','#fff1ac'][index],dark=['#a86643','#477fa4','#a78831'][index],id='E'+(index+1),svg='<svg xmlns="http://www.w3.org/2000/svg" width="160" height="78" viewBox="0 0 160 78"><ellipse cx="80" cy="74" rx="54" ry="3.5" fill="#58422f" opacity=".25"/><path d="M39 17 42 4 59 14 101 14 118 4 121 17" fill="'+color+'" stroke="#866648" stroke-width="1.8" stroke-linejoin="round"/><path d="m43 13 3-5 8 7m63-7 3 5-11 2" fill="'+inner+'"/><path d="M27 21 39 15 121 15 133 21 136 64 125 72 35 72 24 64Z" fill="'+color+'" stroke="#94714f" stroke-width="3" stroke-linejoin="round"/><path d="m34 25 12-5 67 0 12 5-2 36-8 5H44l-9-5Z" fill="'+inner+'" stroke="#fff1cf" stroke-width="2" stroke-linejoin="round"/><path d="m36 27 29-5-18 20-13 17Z" fill="#fff" opacity=".38"/><path d="m65 22 48 0 10 4-31 24-41-8Z" fill="#fff" opacity=".2"/><path d="m35 59 42-13 42 13-8 7H44Z" fill="'+color+'" opacity=".55"/><path d="m38 63 39-12 45 12-8 5H45Z" fill="'+dark+'" opacity=".55"/><path d="M29 22 35 20 34 64 26 62Zm99-2 6 3-2 39-7 2Z" fill="'+dark+'" opacity=".72"/><path d="m28 65 10 4h84l10-5-5 9H35Z" fill="#91694a"/><path d="m50 16 8-3h44l8 3" fill="none" stroke="#ffe2a8" stroke-width="2"/><path d="M80 23v40" stroke="#fff7df" stroke-opacity=".7" stroke-width="1.5"/><text x="80" y="13" text-anchor="middle" font-family="sans-serif" font-size="7" font-weight="800" fill="#fff8e8">'+id+'</text></svg>';const image=new Image();image.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);image.addEventListener('load',()=>{if(current==='lift'&&core)drawBuilding();});return image;});
  function drawMochiCat(ctx,x,y,size,id=0,sleeping=false){
    const type=(id>=0&&core&&typeof core.lift_get_type==='function')?lCall('get_type',id):0;
    const coats=type===2?{base:'#e88a42',light:'#ffc274',mid:'#cf6d32',dark:'#9a482c',cream:'#fff0d4',accent:'#f2a84d',patch:0}:type===1?{base:'#dfa04a',light:'#ffd772',mid:'#bf7731',dark:'#815123',cream:'#fff4cd',accent:'#f0c04b',patch:0}:[
      {base:'#d98a43',light:'#f4bd6d',mid:'#bd6d34',dark:'#854b2e',cream:'#fff0d4',accent:'#e5a34d',patch:0},
      {base:'#f3eee4',light:'#fff9ed',mid:'#e98b62',dark:'#76aeca',cream:'#fffdf6',accent:'#e7c34e',patch:1},
      {base:'#53545b',light:'#93949b',mid:'#414249',dark:'#292a30',cream:'#f5f0e6',accent:'#c8d0d1',patch:2},
      {base:'#eee4d2',light:'#fff9eb',mid:'#d7c9b4',dark:'#b5a995',cream:'#fffdf6',accent:'#d6b56d',patch:3},
      {base:'#c9cbd0',light:'#f0f1f1',mid:'#91949a',dark:'#3c3d43',cream:'#fffaf0',accent:'#a9c4d3',patch:4},
      {base:'#c48651',light:'#edbd81',mid:'#a9673b',dark:'#75462e',cream:'#fdf0d6',accent:'#deb26b',patch:5}
    ][((Math.abs(Number(id)||0)%6)+6)%6];
    ctx.save();ctx.translate(x,y);ctx.scale(type===2?size*1.13/64:size/64,size/64);
    const poly=(pts,fill)=>{ctx.beginPath();ctx.moveTo(pts[0][0],pts[0][1]);for(let i=1;i<pts.length;i++)ctx.lineTo(pts[i][0],pts[i][1]);ctx.closePath();ctx.fillStyle=fill;ctx.fill();};
    const line=(pts,color,width=1)=>{ctx.beginPath();ctx.moveTo(pts[0][0],pts[0][1]);for(let i=1;i<pts.length;i++)ctx.lineTo(pts[i][0],pts[i][1]);ctx.strokeStyle=color;ctx.lineWidth=width;ctx.lineCap='round';ctx.stroke();};
    const outline=(pts,color='#fffdf8',width=5.5)=>{ctx.save();ctx.beginPath();ctx.moveTo(pts[0][0],pts[0][1]);for(let i=1;i<pts.length;i++)ctx.lineTo(pts[i][0],pts[i][1]);ctx.closePath();ctx.strokeStyle=color;ctx.lineWidth=width;ctx.lineJoin='round';ctx.shadowColor='rgba(91,65,48,.3)';ctx.shadowBlur=2;ctx.shadowOffsetY=1;ctx.stroke();ctx.restore();};
    // A three-plane paper shadow anchors the little figure on the shelf.
    poly([[-28,22],[-19,17],[15,17],[28,21],[18,25],[-20,25]],'rgba(91,65,48,.13)');
    if(sleeping){
      // Resting curled pose: tail, folded body, then a faceted head.
      const tail=[[14,12],[22,8],[28,10],[27,16],[21,18],[18,23],[10,22],[13,18],[18,15]];if(type===1)outline(tail,'#f1bd40',8);outline(tail);poly(tail,coats.dark);
      poly([[15,12],[22,9],[26,11],[24,14],[19,15]],coats.accent);
      const body=[[-25,12],[-21,4],[-12,0],[0,-2],[14,2],[24,9],[23,18],[16,23],[-14,24],[-24,20]];if(type===1)outline(body,'#f1bd40',9);outline(body);poly(body,coats.base);
      ctx.save();ctx.beginPath();ctx.moveTo(body[0][0],body[0][1]);for(let i=1;i<body.length;i++)ctx.lineTo(body[i][0],body[i][1]);ctx.closePath();ctx.clip();
      poly([[-25,12],[-18,4],[-5,0],[-5,22],[-16,24],[-24,20]],coats.light);
      poly([[-5,0],[7,1],[11,9],[4,23],[-5,22]],coats.mid);
      poly([[7,1],[15,3],[24,9],[23,18],[14,22],[4,23],[11,9]],coats.base);
      poly([[-17,16],[-8,14],[0,17],[-3,23],[-14,23]],coats.cream);
      if(coats.patch===1){poly([[-23,8],[-17,3],[-9,2],[-10,9],[-18,13]],coats.mid);poly([[7,4],[15,4],[21,9],[15,12],[8,10]],coats.accent);}
      if(coats.patch===2||coats.patch===4)poly([[8,4],[17,5],[22,11],[16,14],[8,10]],coats.dark);
      if(coats.patch===0||coats.patch===5){poly([[-7,3],[0,1],[5,5],[1,8],[-6,8]],coats.dark);poly([[7,7],[14,8],[17,11],[10,12]],coats.dark);}
      ctx.restore();
      const hx=-16,hy=-3;
      // Pointed ears and a compact 8-plane face.
      const head=[[hx-13,hy-3],[hx-12,hy-19],[hx-2,hy-12],[hx+3,hy-15],[hx+13,hy-20],[hx+15,hy-2],[hx+10,hy+7],[hx-9,hy+7]];if(type===1)outline(head,'#f1bd40',9);outline(head);poly(head,coats.base);
      poly([[hx-13,hy-3],[hx-12,hy-19],[hx-5,hy-13],[hx-6,hy+2]],coats.light);
      poly([[hx+3,hy-15],[hx+13,hy-20],[hx+15,hy-2],[hx+7,hy+2]],coats.mid);
      poly([[hx-6,hy+2],[hx+7,hy+2],[hx+1,hy+7],[hx-9,hy+7]],coats.cream);
      poly([[hx-10,hy-15],[hx-11,hy-11],[hx-7,hy-13]],'#f5c4bd');poly([[hx+8,hy-15],[hx+12,hy-12],[hx+9,hy-10]],'#f5c4bd');
      if(coats.patch===2||coats.patch===4)poly([[hx+2,hy-15],[hx+13,hy-19],[hx+14,hy-4],[hx+7,hy-1]],coats.dark);
      if(coats.patch===0||coats.patch===5)poly([[hx-2,hy-15],[hx+3,hy-16],[hx+4,hy-7],[hx,hy-5]],coats.dark);
      if(coats.patch===1){poly([[hx-12,hy-10],[hx-5,hy-13],[hx-4,hy-5],[hx-10,hy-4]],coats.mid);poly([[hx+5,hy-13],[hx+12,hy-15],[hx+13,hy-6],[hx+7,hy-4]],coats.accent);}
      // Closed eyes and tiny angular nose.
      line([[hx-8,hy-3],[hx-6,hy-2],[hx-4,hy-3]],'#453a36',1.2);line([[hx+4,hy-3],[hx+6,hy-2],[hx+8,hy-3]],'#453a36',1.2);
      poly([[hx-1,hy],[hx+2,hy],[hx+.5,hy+2]],'#d78383');
      line([[hx-5,hy+2],[hx-13,hy+1]],'rgba(87,68,56,.58)',.7);line([[hx-5,hy+4],[hx-12,hy+5]],'rgba(87,68,56,.45)',.6);line([[hx+5,hy+2],[hx+13,hy+1]],'rgba(87,68,56,.58)',.7);line([[hx+5,hy+4],[hx+12,hy+5]],'rgba(87,68,56,.45)',.6);
    }else{
      // Upright pose with a raised tail, chest plane and two folded paws.
      const tail=[[15,15],[19,9],[25,6],[29,9],[28,14],[22,14],[20,20],[15,22],[11,19]];if(type===1)outline(tail,'#f1bd40',8);outline(tail);poly(tail,coats.dark);
      poly([[20,12],[24,8],[27,10],[25,12],[21,14]],coats.accent);
      const body=[[-17,21],[-16,10],[-11,3],[-5,0],[6,0],[13,5],[17,13],[17,22],[12,24],[-12,24]];if(type===1)outline(body,'#f1bd40',9);outline(body);poly(body,coats.base);
      ctx.save();ctx.beginPath();ctx.moveTo(body[0][0],body[0][1]);for(let i=1;i<body.length;i++)ctx.lineTo(body[i][0],body[i][1]);ctx.closePath();ctx.clip();
      poly([[-17,13],[-12,4],[-3,1],[-2,22],[-12,24],[-17,21]],coats.light);
      poly([[-3,1],[6,0],[11,5],[7,12],[2,17],[-2,22]],coats.cream);
      poly([[6,0],[13,5],[17,13],[17,21],[11,24],[3,20],[7,12]],coats.mid);
      poly([[-14,17],[-5,18],[0,21],[-2,24],[-12,24]],coats.cream);
      if(coats.patch===1){poly([[-14,5],[-8,1],[-3,3],[-6,9],[-13,12]],coats.mid);poly([[5,2],[12,5],[15,11],[8,12],[3,8]],coats.accent);}
      if(coats.patch===2||coats.patch===4)poly([[5,2],[13,6],[16,13],[10,16],[4,10]],coats.dark);
      if(coats.patch===0||coats.patch===5){poly([[-5,2],[0,0],[4,4],[1,8],[-5,7]],coats.dark);poly([[7,6],[12,8],[14,11],[8,11]],coats.dark);}
      ctx.restore();
      // Angular head with separate light and shadow planes for pointed ears.
      const head=[[-16,-9],[-17,-20],[-14,-29],[-5,-22],[4,-22],[14,-29],[17,-19],[16,-8],[11,0],[4,4],[-8,3],[-15,-2]];if(type===1)outline(head,'#f1bd40',9);outline(head);poly(head,coats.base);
      poly([[-16,-9],[-17,-20],[-14,-29],[-7,-23],[-8,-12],[-11,-2]],coats.light);
      poly([[-7,-23],[4,-22],[4,-2],[-8,3],[-11,-2],[-8,-12]],coats.cream);
      poly([[4,-22],[14,-29],[17,-19],[16,-8],[11,0],[4,3]],coats.mid);
      poly([[-14,-26],[-14,-20],[-9,-22]],'#e8a0a0');poly([[11,-22],[15,-26],[14,-19]],'#e8a0a0');
      if(coats.patch===1){poly([[-14,-13],[-8,-18],[-5,-11],[-9,-6],[-14,-7]],coats.mid);poly([[5,-19],[14,-24],[15,-11],[8,-7]],coats.accent);}
      if(coats.patch===2||coats.patch===4)poly([[4,-21],[14,-28],[16,-18],[15,-8],[9,-5],[4,-10]],coats.dark);
      if(coats.patch===0||coats.patch===5){poly([[-4,-21],[1,-22],[3,-9],[-1,-6],[-4,-10]],coats.dark);poly([[7,-15],[12,-14],[14,-10],[8,-9]],coats.dark);}
      // Bright eyes are tiny diamonds, rather than smooth circular marks.
      poly([[-9,-10],[-7,-12],[-5,-10],[-7,-7]],'#353238');poly([[5,-10],[7,-12],[9,-10],[7,-7]],'#353238');
      poly([[-6.5,-10.2],[-6,-11],[-5.5,-10.2]],'#fff');poly([[5.5,-10.2],[6,-11],[6.5,-10.2]],'#fff');
      poly([[-1,-5],[2,-5],[.5,-3]],'#d78383');line([[.5,-3],[-1,-1]],'#765b4a',.65);line([[.5,-3],[2,-1]],'#765b4a',.65);
      line([[-5,-3],[-13,-4]],'rgba(91,71,57,.55)',.65);line([[-5,-1],[-12,1]],'rgba(91,71,57,.42)',.55);line([[5,-3],[13,-4]],'rgba(91,71,57,.55)',.65);line([[5,-1],[12,1]],'rgba(91,71,57,.42)',.55);
    }
    if(type===1){poly([[-8,-27],[-6,-35],[-2,-31],[0,-37],[3,-31],[7,-35],[8,-27],[5,-25],[-5,-25]],'#f2c74e');poly([[-8,-27],[-6,-35],[-2,-31],[-2,-25],[-5,-25]],'#ffe895');poly([[-2,-31],[0,-37],[3,-31],[5,-25],[-2,-25]],'#d89621');}if(type===2){ctx.fillStyle='rgba(238,156,77,.28)';ctx.beginPath();ctx.ellipse(0,10,23,15,0,0,Math.PI*2);ctx.fill();ctx.strokeStyle='#fffdf8';ctx.lineWidth=1.6;ctx.beginPath();ctx.ellipse(0,10,23,15,0,0,Math.PI*2);ctx.stroke();}
    ctx.restore();
  }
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

  function clearToast(id){const host=$(id);if(!host)return;clearTimeout(host._hideTimer);host.dataset.alertKey='';const title=host.querySelector('.announcement-title'),copy=host.querySelector('.announcement-message');if(title)title.textContent='';if(copy)copy.textContent='';host.hidden=true;host.classList.remove('toast-visible');}
  function clearLiftSpecialNotice(){clearToast('global-announcement');liftAlertKey='';const hint=$('lift-special-hint');if(hint)hint.textContent='自動人流也可能帶來 VIP 貓皇或胖橘貓。';const box=$('lift-latest-box');box?.classList.remove('special-vip','special-chonky');}
  function showTimedNotice(message,key,titleText=''){const host=$('global-announcement');if(!host||!message)return;clearTimeout(host._hideTimer);host.dataset.alertKey=key;const title=host.querySelector('.announcement-title'),copy=host.querySelector('.announcement-message');if(title){title.textContent=titleText;title.hidden=!titleText;}if(copy)copy.textContent=message;else host.textContent=message;host.hidden=false;host.classList.remove('toast-visible');void host.offsetWidth;host.classList.add('toast-visible');host._hideTimer=setTimeout(()=>{if(host.dataset.alertKey===key){host.hidden=true;host.classList.remove('toast-visible');}},4200);}

  function drawFuzzyCat(ctx,x,y,size,variant=0,blink=0){drawMochiCat(ctx,x,y,size,variant,blink>.5);}
  function drawResidentCat(ctx,x,y,size,id,pose=0){drawMochiCat(ctx,x,y,size,id,pose>.5);}
  function drawEco(now = performance.now()) {
    const canvas = $('eco-canvas'); if (!canvas || !core) return;
    const bounds = canvas.getBoundingClientRect(); if (!bounds.width || !bounds.height) return;
    const dpr = Math.min(devicePixelRatio || 1, 2), cellW = bounds.width / 80, cellH = bounds.height / 24;
    if (canvas.width !== Math.round(bounds.width * dpr) || canvas.height !== Math.round(bounds.height * dpr)) { canvas.width = Math.round(bounds.width * dpr); canvas.height = Math.round(bounds.height * dpr); }
    const warm=eCall('get_warmup'),cold=eCall('get_cold');const ctx = canvas.getContext('2d'); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.fillStyle = warm?'#fff0eb':cold?'#eaf4ff':'#fff7e8'; ctx.fillRect(0, 0, bounds.width, bounds.height);
    for (let i = 0; i < 1920; i++) {
      const type = eCall('get_cell', i); if (!type) continue;
      const x = (i % 80) * cellW, y = Math.floor(i / 80) * cellH, cx = x + cellW / 2, cy = y + cellH / 2;
      const variant=eCall('get_variant',i);ctx.fillStyle = variant===1?'rgba(232,180,43,.22)':variant===2?'rgba(159,102,217,.20)':type === 1 ? 'rgba(63,143,123,.035)' : 'rgba(200,116,141,.045)';
      ctx.beginPath(); ctx.roundRect(x + .2, y + .2, Math.max(1, cellW - .4), Math.max(1, cellH - .4), Math.min(3, cellH * .3)); ctx.fill();
      ctx.save();
      const size = Math.max(3, Math.min(cellW, cellH) * .80);
      if (eCall('get_symbols')) {
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = `900 ${Math.max(6, size * 1.35)}px sans-serif`;
        ctx.lineWidth = Math.max(.75, size * .12); ctx.strokeStyle = '#fff9ed'; ctx.lineJoin = 'round'; ctx.strokeText(type === 1 ? '魚' : '貓', cx, cy + .3); ctx.fillStyle = variant===1?'#b67900':variant===2?'#9b54d0':type === 1 ? '#087d72' : '#bd496f'; ctx.fillText(type === 1 ? '魚' : '貓', cx, cy + .3);
      } else {drawEcoCritter(ctx, cx, cy, size, type,variant);if(variant){ctx.fillStyle=variant===1?'#eabf42':'#a967df';ctx.beginPath();ctx.arc(cx+size*.35,cy-size*.34,Math.max(2,size*.17),0,Math.PI*2);ctx.fill();ctx.fillStyle='#fff6cc';ctx.textAlign='center';ctx.textBaseline='middle';ctx.font=`bold ${Math.max(4,size*.22)}px sans-serif`;ctx.fillText('✦',cx+size*.35,cy-size*.34);}}
      ctx.restore();
    }
      if (eCall('get_grid')) { ctx.beginPath(); ctx.strokeStyle = 'rgba(80, 126, 99, .10)'; ctx.lineWidth = .45; for (let c = 1; c < 80; c++) { const x = c * cellW; ctx.moveTo(x, 0); ctx.lineTo(x, bounds.height); } for (let r = 1; r < 24; r++) { const y = r * cellH; ctx.moveTo(0, y); ctx.lineTo(bounds.width, y); } ctx.stroke(); }
  }

  function drawEcoCritter(ctx, x, y, size, type,variant=0) {
    ctx.save(); ctx.translate(x, y); ctx.scale(size / 20, size / 20);
    ctx.lineWidth = 1.15; ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.strokeStyle = variant===1?'#a77a18':variant===2?'#7842a8':type === 1 ? '#52877a' : '#966675';
    if (type === 1) {
      ctx.fillStyle = variant===1?'#f2c54b':'#76b4a2'; ctx.beginPath(); ctx.ellipse(-1, 0, 8, 6, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = variant===1?'#e0a825':'#76b4a2'; ctx.beginPath(); ctx.moveTo(6, 0); ctx.lineTo(12, -5); ctx.lineTo(12, 5); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#34534d'; ctx.beginPath(); ctx.arc(-5, -2, 1, 0, Math.PI * 2); ctx.fill();
    } else {
      ctx.fillStyle = variant===2?'#bf8be7':'#e3a6b8'; ctx.beginPath(); ctx.moveTo(-8, -3); ctx.lineTo(-7, -10); ctx.lineTo(-1, -6); ctx.lineTo(2, -6); ctx.lineTo(8, -10); ctx.lineTo(9, -2); ctx.quadraticCurveTo(11, 6, 0, 9); ctx.quadraticCurveTo(-11, 7, -8, -3); ctx.closePath(); ctx.fill(); ctx.stroke();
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
    const warm=eCall('get_warmup'),cold=eCall('get_cold'),terminalNow=Boolean(eCall('get_terminal'));document.body.classList.toggle('eco-weather-warm',warm>0);document.body.classList.toggle('eco-weather-cold',cold>0);const status=$('eco-weather-status');status.classList.toggle('is-warm',warm>0);status.classList.toggle('is-cold',cold>0);status.textContent=warm?`☀ 暖流效果：生產者繁殖冷卻縮短為 2 回合，還有 ${warm} 回合。`:cold?`🌊 寒流效果：隨機清除 8×12 格區域中的生物；消費者連續 2 回合未進食即死亡，還有 ${cold} 回合。`:'目前沒有特殊事件';$('eco-warm').disabled=terminalNow;$('eco-cold').disabled=terminalNow;$('eco-add-gold').disabled=use>=capacity;$('eco-add-purple').disabled=use>=capacity;$('eco-variant-mode').checked=Boolean(eCall('get_variants_enabled'));
    const terminal = eCall('get_terminal'), ended = terminal === 1 ? '族群已全部消失' : terminal === 2 ? '生產者佔滿所有棲地' : '';
    setBadge('eco-status', Boolean(eCall('get_running')), ended);
    const end = $('eco-ending'); end.hidden = !terminal; end.textContent = terminal ? `模擬已終止｜${ended}，時間停在第 ${fmt(eCall('get_time'))} 單位。重新開始可建立新的生態世界。` : '';
    $('eco-play').textContent = eCall('get_running') ? 'Ⅱ　暫停' : '▶　開始'; $('eco-play').disabled = Boolean(terminal); $('eco-step').disabled = Boolean(terminal); $('eco-add-p').disabled = p + c + 20 > capacity; $('eco-add-c').disabled = p + c + 10 > capacity;
    $('eco-variant-mode').checked=Boolean(eCall('get_variants_enabled'));const hist = eCall('get_hist_count'); if ($('eco-chart').dataset.last !== `${hist}-${eCall('get_time')}`) { drawChart(); $('eco-chart').dataset.last = `${hist}-${eCall('get_time')}`; }
    const events = []; let newestSpecial=null; for (let i = 0; i < eCall('get_events'); i++) { const k = eCall('get_event', i, 0), row = eCall('get_event', i, 1), col = eCall('get_event', i, 2), variant=eCall('get_event',i,3),eventTime=eCall('get_event',i,4); const where = `（第 ${row + 1} 列、第 ${col + 1} 欄）`; const dict = { 1: [variant===1?`✨誕生了黃金生產者！${where}`:'新生產者在棲地中萌芽' + where, 'producer'], 2: ['消費者成功捕食一隻生產者' + where, 'consumer'], 3: ['消費者進食後繁殖，新個體加入棲地' + where, 'consumer'], 4: [`一隻消費者因連續 ${variant||4} 個時間單位未進食而死亡` + where, 'consumer'], 5: ['所有生物已消失，模擬停止。', ''], 6: ['所有格子都被生產者佔滿，模擬停止。', ''], 10: [`棲地初始化完成：${fmt(eCall('get_event', i, 1))} 隻生產者、${fmt(eCall('get_event', i, 2))} 隻消費者。`, 'producer'], 11: [eCall('get_event', i, 1) === 1 ? `手動加入 ${fmt(eCall('get_event', i, 2))} 隻生產者。` : `手動加入 ${fmt(eCall('get_event', i, 2))} 隻消費者。`, eCall('get_event', i, 1) === 1 ? 'producer' : 'consumer'],12:[`✨誕生了黃金生產者！${where}`,'producer'],13:[`🐱 貓咪吃到黃金小魚，飽飽地能撐 8 回合！${where}`,'consumer'],14:[`💜誕生了紫色敏捷掠食者！${where}`,'consumer'],15:[`☀ 暖流來襲，生產者進入豐收季，繁殖冷卻縮短為 2 回合，共 ${row} 回合。`,'producer'],16:[`🌊 寒流來襲／赤潮災害，${row} 回合內貓咪連續 2 回合未進食即死亡；有 ${variant} 隻生物消失。`,'consumer'],17:['暖流豐收季結束。','producer'],18:['寒流／赤潮結束。','consumer'],19:[`✨ 黃金生產者出現！一條金色小魚已加入地圖。${where}`,'producer'],20:[`💜 紫色敏捷掠食者出現！一隻紫色貓咪已加入地圖。${where}`,'consumer'] }; const item = dict[k] || ['生態系狀態有所變化。', ''];if((k===12||k===14||k===19||k===20)&&!newestSpecial)newestSpecial={k,time:eventTime,message:item[0]};events.push([`T+${fmt(eventTime)}`, item[0], item[1]]); }
    if(newestSpecial&&current==='eco'&&(newestSpecial.k===12||newestSpecial.k===14||newestSpecial.k===19||newestSpecial.k===20)){const key=`${newestSpecial.k}:${newestSpecial.time}:${newestSpecial.message}`;if(ecoAlertKey!==key){ecoAlertKey=key;showTimedNotice(newestSpecial.message,key);}}
      showEvents('eco-events', events.map(([stamp, message, kind]) => [stamp, message.replaceAll('生產者', '小魚').replaceAll('消費者', '貓咪'), kind]));
  }

  function positionCanvas(canvas, event) { const r = canvas.getBoundingClientRect(); return { x: (event.clientX - r.left) * (canvas.clientWidth / r.width), y: (event.clientY - r.top) * (canvas.clientHeight / r.height), w: canvas.clientWidth, h: canvas.clientHeight }; }
  // One floor map is shared by all room decor, passengers, shafts and clickable queue zones.
  function buildingLayout(width,height){const roomX=width*.025,roomW=width*.67,shaftX=width*.705,shaftW=width*.275,top=height*.105,floorH=height*.865/12,restX=roomX+roomW*.045,restW=roomW*.405,waitX=roomX+roomW*.49,waitW=roomW*.47,railX=width*.69,railW=width*.286;return{roomX,roomW,shaftX,shaftW,restX,restW,waitX,waitW,railX,railW,top,floorH,sx:width/900,sy:height/600};}
  function floorCoordinates(b){return Array.from({length:12},(_,i)=>b.top+(11.5-i)*b.floorH);}
  function floorYAt(b,f){return b.top+(12.5-Math.max(1,Math.min(12,f)))*b.floorH;}
  function floorPalette(floor){if(floor>=10)return ['#e9d5ff','#fce7f3'];if(floor>=6)return floor%2?['#dbeafe','#d1fae5']:['#d1fae5','#dbeafe'];if(floor>=2)return floor%2?['#ffedd5','#fef3c7']:['#fef3c7','#ffedd5'];return ['#ffe4e6','#f6cfda'];}
  function repairRoomPatch(ctx,w,xRatio,y,floor,patchW,patchH,alpha=1){const x=xRatio*w;ctx.save();ctx.globalAlpha=alpha;ctx.fillStyle=floorPalette(floor)[0];ctx.beginPath();ctx.roundRect(x-patchW/2,y-patchH/2,patchW,patchH,Math.min(3,patchH*.14));ctx.fill();ctx.restore();}
  function canvasContext(canvas){const r=canvas.getBoundingClientRect();if(!r.width||!r.height)return null;const d=Math.min(devicePixelRatio||1,2),w=Math.round(r.width*d),h=Math.round(r.height*d);if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}const ctx=canvas.getContext('2d');ctx.setTransform(d,0,0,d,0,0);return{ctx,width:r.width,height:r.height};}
  // The supplied illustration contains baked-in cats, passenger totals and parked lifts.
  // Repaint only its room interiors so that live occupancy has exactly one source: the C++ state.
  function drawCatlessRoomBackground(ctx,w,h,b){
    const left=w*.052,right=b.railX,roomW=right-left,fh=b.floorH;
    const palettes=Array.from({length:12},(_,i)=>floorPalette(i+1));
    const rounded=(x,y,ww,hh,r,fill,stroke)=>{ctx.beginPath();ctx.roundRect(x,y,ww,hh,r);ctx.fillStyle=fill;ctx.fill();if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=Math.max(.6,w*.00065);ctx.stroke();}};
    const polygon=(points,fill)=>{ctx.beginPath();ctx.moveTo(points[0][0],points[0][1]);for(let i=1;i<points.length;i++)ctx.lineTo(points[i][0],points[i][1]);ctx.closePath();ctx.fillStyle=fill;ctx.fill();};
    for(let floor=12;floor>=1;floor--){
      const y=floorYAt(b,floor),top=y-fh*.50,bottom=y+fh*.49,pal=palettes[floor-1];
      const wall=ctx.createLinearGradient(left,top,right,bottom);wall.addColorStop(0,pal[0]);wall.addColorStop(.54,pal[1]);wall.addColorStop(1,pal[0]);
      ctx.fillStyle=wall;ctx.fillRect(left,top,roomW,bottom-top);
      // Layered wall panels and thin wallpaper stripes add depth without drawing static occupants.
      polygon([[left+roomW*.04,top+fh*.08],[left+roomW*.34,top+fh*.08],[left+roomW*.29,top+fh*.32],[left+roomW*.05,top+fh*.35]],'rgba(255,255,255,.16)');
      polygon([[left+roomW*.68,top+fh*.08],[right-roomW*.035,top+fh*.08],[right-roomW*.04,top+fh*.34],[left+roomW*.72,top+fh*.30]],'rgba(255,255,255,.10)');
      ctx.save();ctx.strokeStyle='rgba(132,100,75,.12)';ctx.lineWidth=Math.max(.5,w*.00045);
      for(let seam=0;seam<5;seam++){const sx=left+roomW*(.255+seam*.075);ctx.beginPath();ctx.moveTo(sx,top+fh*.08);ctx.lineTo(sx,top+fh*.40);ctx.stroke();}
      ctx.restore();
      // A window and cushioned cat bed make each empty room feel furnished but stay behind live cats.
      const wx=left+roomW*.075,wy=top+fh*.095,ww=roomW*.17,wh=fh*.305;
      rounded(wx,wy,ww,wh,Math.max(2,fh*.035),'#906744','#fff1d4');
      const sky=ctx.createLinearGradient(wx,wy,wx+ww,wy+wh);sky.addColorStop(0,floor>=10?'#d9c7ed':floor>=6?'#b8dce1':'#d9e8df');sky.addColorStop(1,'#f6e7c7');
      rounded(wx+Math.max(1,w*.002),wy+Math.max(1,h*.0015),ww-Math.max(2,w*.004),wh-Math.max(2,h*.003),Math.max(1,fh*.02),sky,null);
      ctx.fillStyle='rgba(255,255,255,.40)';polygon([[wx+ww*.12,wy+wh*.08],[wx+ww*.32,wy+wh*.08],[wx+ww*.10,wy+wh*.75]],'rgba(255,255,255,.36)');
      ctx.fillStyle='#9a7049';ctx.fillRect(wx+ww*.49,wy,Math.max(1,w*.0015),wh);ctx.fillRect(wx,wy+wh*.57,ww,Math.max(1,h*.0014));
      // Tiny cloud lights and window-box flowers enrich the skyline without adding people.
      if(floor>=10){ctx.fillStyle='rgba(255,255,255,.82)';for(let cloud=0;cloud<2;cloud++){const cx=wx+ww*(.22+cloud*.53),cy=wy+wh*(.30+cloud*.26);ctx.beginPath();ctx.arc(cx,cy,fh*.035,0,Math.PI*2);ctx.arc(cx+fh*.035,cy-fh*.014,fh*.045,0,Math.PI*2);ctx.arc(cx+fh*.073,cy,fh*.032,0,Math.PI*2);ctx.fill();}for(let star=0;star<4;star++){const sx=wx+ww*(.13+(star*37%71)/100),sy=wy+wh*(.14+(star*29%68)/100);ctx.fillStyle=star%2?'#fff3ca':'#eed99f';ctx.beginPath();ctx.arc(sx,sy,Math.max(.7,fh*.014),0,Math.PI*2);ctx.fill();}}
      else{const sillY=wy+wh+fh*.035;rounded(wx-w*.002,sillY,ww+w*.004,fh*.052,fh*.022,'#b98760','#926646');for(let flower=0;flower<5;flower++){const fx=wx+ww*(.11+flower*.18),fy=sillY-fh*.015;ctx.strokeStyle='#718d61';ctx.lineWidth=Math.max(.7,w*.0007);ctx.beginPath();ctx.moveTo(fx,fy);ctx.lineTo(fx,fy-fh*(.04+(flower%2)*.025));ctx.stroke();ctx.fillStyle=['#da9696','#e4c779','#b995c6','#e7ad77','#90aa8d'][flower];ctx.beginPath();ctx.arc(fx,fy-fh*(.045+(flower%2)*.025),Math.max(1,fh*.02),0,Math.PI*2);ctx.fill();}}
      // Framed botanical / geometric wall art changes subtly with the floor theme.
      const frameX=left+roomW*.315,frameY=top+fh*.12,frameW=roomW*.075,frameH=fh*.22;
      rounded(frameX,frameY,frameW,frameH,fh*.018,'#9c704a','#fff0d1');rounded(frameX+frameW*.09,frameY+frameH*.11,frameW*.82,frameH*.76,fh*.01,floor>=10?'#e5d7ef':floor>=6?'#d5e8df':'#f6e5ca',null);
      polygon([[frameX+frameW*.18,frameY+frameH*.72],[frameX+frameW*.43,frameY+frameH*.35],[frameX+frameW*.61,frameY+frameH*.60],[frameX+frameW*.8,frameY+frameH*.25],[frameX+frameW*.8,frameY+frameH*.78],[frameX+frameW*.18,frameY+frameH*.78]],floor>=10?'#a794b5':floor>=6?'#91b0a0':'#d29771');
      ctx.fillStyle='#f9e8b8';ctx.beginPath();ctx.arc(frameX+frameW*.68,frameY+frameH*.29,Math.max(1,fh*.025),0,Math.PI*2);ctx.fill();
      const bedX=left+roomW*.15,bedY=y+fh*.115,bedW=roomW*.34,bedH=fh*.24,bedTone=floor===1?'#bd726d':floor>=10?'#987fb1':floor>=6?'#709b91':floor%2?'#c78354':'#739783';
      // A woven rug, soft sofa arms and separate cushions provide clearer illustrated silhouettes.
      rounded(bedX-roomW*.025,bedY+fh*.085,bedW+roomW*.05,fh*.245,fh*.055,floor===1?'#e6c4bb':floor>=10?'#d8cae5':floor>=6?'#c1ddd2':'#ead8bc','rgba(131,93,61,.28)');
      ctx.strokeStyle='rgba(133,94,61,.24)';ctx.lineWidth=Math.max(.6,w*.0006);for(let stitch=1;stitch<=4;stitch++){ctx.beginPath();ctx.moveTo(bedX-roomW*.018,bedY+fh*(.115+stitch*.041));ctx.lineTo(bedX+bedW+roomW*.018,bedY+fh*(.115+stitch*.041));ctx.stroke();}
      rounded(bedX-w*.003,bedY+bedH*.27,bedW+w*.006,bedH*.78,fh*.05,'rgba(85,58,41,.16)',null);
      rounded(bedX-w*.003,bedY+bedH*.20,bedW+w*.006,bedH*.82,fh*.05,bedTone,'#855f41');
      rounded(bedX+bedW*.035,bedY,bedW*.93,bedH*.60,fh*.075,bedTone,'#855f41');
      rounded(bedX+bedW*.10,bedY+bedH*.49,bedW*.80,bedH*.47,fh*.05,floor===1?'#f2d4ce':floor>=10?'#eee1f4':floor>=6?'#dcebe4':'#f1dfbc',null);
      rounded(bedX+bedW*.16,bedY+bedH*.42,bedW*.27,bedH*.30,fh*.05,floor>=10?'#d7c6e3':floor>=6?'#bad6ca':floor%2?'#ebc49f':'#d8cbae',null);
      rounded(bedX+bedW*.57,bedY+bedH*.42,bedW*.27,bedH*.30,fh*.05,floor>=10?'#d7c6e3':floor>=6?'#bad6ca':floor%2?'#ebc49f':'#d8cbae',null);
      // Sofa feet, piping and two contrasting throw pillows give the lounge real furniture cues.
      ctx.fillStyle='#74553c';for(const footX of [bedX+bedW*.12,bedX+bedW*.79])rounded(footX,bedY+bedH*1.03,bedW*.08,fh*.035,fh*.01,'#74553c',null);
      ctx.strokeStyle='rgba(255,249,225,.7)';ctx.lineWidth=Math.max(.65,w*.00065);ctx.beginPath();ctx.moveTo(bedX+bedW*.08,bedY+bedH*.08);ctx.lineTo(bedX+bedW*.92,bedY+bedH*.08);ctx.stroke();
      for(let pillow=0;pillow<2;pillow++){const px=bedX+bedW*(.25+pillow*.48),py=bedY+bedH*.51,ps=fh*.036;ctx.fillStyle=pillow?(floor>=10?'#c8b5da':'#e5c67d'):(floor>=6?'#a6c6ba':'#e7a889');ctx.beginPath();ctx.moveTo(px,py-ps);ctx.lineTo(px+ps*.85,py);ctx.lineTo(px,py+ps);ctx.lineTo(px-ps*.85,py);ctx.closePath();ctx.fill();}
      // Alternate a hanging sling with a round side table for distinct rooms floor to floor.
      if(floor%4===0){const hx=bedX+bedW*.57,hy=top+fh*.36,hw=roomW*.14;ctx.strokeStyle='#9b754f';ctx.lineWidth=Math.max(1,w*.001);ctx.beginPath();ctx.moveTo(hx,hy-fh*.12);ctx.lineTo(hx+hw*.08,hy+fh*.08);ctx.moveTo(hx+hw,hy-fh*.12);ctx.lineTo(hx+hw*.92,hy+fh*.08);ctx.stroke();ctx.beginPath();ctx.moveTo(hx+hw*.08,hy+fh*.06);ctx.quadraticCurveTo(hx+hw*.5,hy+fh*.23,hx+hw*.92,hy+fh*.06);ctx.lineTo(hx+hw*.88,hy+fh*.15);ctx.quadraticCurveTo(hx+hw*.5,hy+fh*.27,hx+hw*.12,hy+fh*.15);ctx.closePath();ctx.fillStyle=floor>=10?'#bba8cb':'#dfaa79';ctx.fill();}
      else{const tx=bedX+bedW+roomW*.045,ty=bedY+fh*.12,tr=fh*.065;ctx.fillStyle='rgba(91,63,43,.17)';ctx.beginPath();ctx.ellipse(tx,ty+fh*.12,tr*1.2,tr*.43,0,0,Math.PI*2);ctx.fill();ctx.fillStyle='#ae7d50';ctx.beginPath();ctx.ellipse(tx,ty,tr*1.2,tr*.55,0,0,Math.PI*2);ctx.fill();ctx.fillStyle='#e9d3a8';ctx.beginPath();ctx.ellipse(tx,ty-fh*.012,tr*.72,tr*.29,0,0,Math.PI*2);ctx.fill();}
      // A small bookcase, plant or scratch post adds detail without implying occupancy.
      const decoX=left+roomW*(floor%3===0?.60:.55),decoY=top+fh*.16;
      if(floor%3===0){
        rounded(decoX,decoY,roomW*.095,fh*.35,fh*.025,'#986c49','#805a3e');
        for(let row=0;row<3;row++){ctx.fillStyle='rgba(255,236,200,.62)';ctx.fillRect(decoX+roomW*.012,decoY+fh*(.105+row*.095),roomW*.071,Math.max(1,h*.001));
          for(let book=0;book<4;book++){const bw=roomW*.011,bx=decoX+roomW*(.015+book*.0175),by=decoY+fh*(.045+row*.095);rounded(bx,by,bw,fh*.05,fh*.004,['#d58c74','#d5b66d','#85a99a','#829ab1'][(book+row)%4],null);}}
      }else{
        const potY=y+fh*.20,potX=decoX+roomW*.025,potW=roomW*.085;
        polygon([[potX,potY],[potX+potW,potY],[potX+potW*.86,potY+fh*.16],[potX+potW*.14,potY+fh*.16]],floor>=10?'#a67c8e':'#b58066');
        polygon([[potX+potW*.12,potY+fh*.035],[potX+potW*.88,potY+fh*.035],[potX+potW*.84,potY+fh*.085],[potX+potW*.16,potY+fh*.085]],'#dbad81');
        for(let leaf=0;leaf<7;leaf++){const lx=potX+potW*(.48+Math.sin(leaf*2.4)*.28),ly=potY-fh*(.045+(leaf%3)*.055),dx=Math.cos(leaf*2.4)*potW*.24;ctx.strokeStyle='#61805c';ctx.lineWidth=Math.max(.7,w*.00065);ctx.beginPath();ctx.moveTo(potX+potW*.5,potY+fh*.02);ctx.quadraticCurveTo(lx-dx*.3,ly+fh*.04,lx,ly);ctx.stroke();ctx.fillStyle=['#75966b','#86a97b','#98b185'][leaf%3];ctx.beginPath();ctx.ellipse(lx+dx*.28,ly, potW*.095,fh*.06,dx>=0?-.5:.5,0,Math.PI*2);ctx.fill();}
      }
      // A warm sconce and ceiling trim break up the tall pastel wall at every landing.
      ctx.fillStyle='rgba(125,91,62,.2)';ctx.fillRect(left,top+fh*.035,roomW,Math.max(1,h*.0015));
      const lampX=left+roomW*(floor%2?.49:.58),lampY=top+fh*.09;
      ctx.strokeStyle='rgba(130,94,58,.52)';ctx.lineWidth=Math.max(.6,w*.0007);ctx.beginPath();ctx.moveTo(lampX,lampY-fh*.07);ctx.lineTo(lampX,lampY);ctx.stroke();
      ctx.fillStyle='rgba(255,220,147,.28)';ctx.beginPath();ctx.arc(lampX,lampY+fh*.03,fh*.13,0,Math.PI*2);ctx.fill();
      ctx.fillStyle=floor>=10?'#d7b782':'#d7a661';ctx.beginPath();ctx.moveTo(lampX-fh*.055,lampY);ctx.lineTo(lampX+fh*.055,lampY);ctx.lineTo(lampX+fh*.035,lampY+fh*.09);ctx.lineTo(lampX-fh*.035,lampY+fh*.09);ctx.closePath();ctx.fill();
      ctx.fillStyle='#fff2c4';ctx.beginPath();ctx.arc(lampX,lampY+fh*.045,Math.max(1,fh*.018),0,Math.PI*2);ctx.fill();
      // A quiet queue mat and call-button panel occupy the right room bay, never showing a count.
      const matX=left+roomW*.65,matY=y+fh*.30,matW=roomW*.275,matH=fh*.075;
      rounded(matX,matY,matW,matH,fh*.035,'rgba(160,126,89,.17)','rgba(128,92,58,.25)');
      ctx.strokeStyle='rgba(126,91,58,.23)';ctx.lineWidth=Math.max(.6,w*.00055);
      for(let stripe=1;stripe<=3;stripe++){ctx.beginPath();ctx.moveTo(matX+matW*stripe/4,matY+matH*.22);ctx.lineTo(matX+matW*stripe/4,matY+matH*.78);ctx.stroke();}
      ctx.strokeStyle='rgba(133,96,61,.25)';ctx.lineWidth=Math.max(.55,w*.00055);ctx.beginPath();ctx.moveTo(matX+matW*.04,matY+matH*.5);ctx.lineTo(matX+matW*.96,matY+matH*.5);ctx.stroke();
      rounded(right-roomW*.052,y-fh*.25,roomW*.032,fh*.22,fh*.025,'#ead7b4','#a77b4f');
      ctx.fillStyle='#92aa79';ctx.beginPath();ctx.arc(right-roomW*.036,y-fh*.145,Math.max(1.5,fh*.045),0,Math.PI*2);ctx.fill();
      // Thick continuous shelves define the floor boundaries and keep the twelve levels aligned.
      const shelfY=y+fh*.435;
      ctx.fillStyle='rgba(96,64,41,.26)';ctx.fillRect(left,shelfY+fh*.038,roomW,fh*.035);
      const shelf=ctx.createLinearGradient(left,shelfY,right,shelfY+fh*.085);shelf.addColorStop(0,'#b47d4e');shelf.addColorStop(.5,'#d6a46d');shelf.addColorStop(1,'#936443');ctx.fillStyle=shelf;ctx.fillRect(left,shelfY,roomW,fh*.075);
      ctx.fillStyle='rgba(255,231,187,.58)';ctx.fillRect(left,shelfY,roomW,Math.max(1,h*.0018));
      // Give each landing its own small accent: rooftop trellis, apartment bunting, or lobby runner.
      if(floor>=10){const gx=left+roomW*.69,gy=top+fh*.39;ctx.strokeStyle='rgba(104,132,93,.56)';ctx.lineWidth=Math.max(.7,w*.0007);ctx.beginPath();ctx.moveTo(gx,gy+fh*.04);ctx.lineTo(gx,gy-fh*.15);ctx.lineTo(gx+roomW*.19,gy-fh*.15);ctx.lineTo(gx+roomW*.19,gy+fh*.04);ctx.stroke();for(let vine=0;vine<5;vine++){const vx=gx+roomW*(.025+vine*.035),vy=gy-fh*(.11+(vine%2)*.045);ctx.fillStyle=vine%2?'#85a47b':'#a0b287';ctx.beginPath();ctx.ellipse(vx,vy,roomW*.015,fh*.033,vine%2?-.5:.5,0,Math.PI*2);ctx.fill();}}
      else if(floor===1){const rx=left+roomW*.68,ry=y+fh*.33,rw=roomW*.245;rounded(rx,ry,rw,fh*.07,fh*.035,'#a55359','#773f45');ctx.strokeStyle='rgba(248,217,179,.66)';ctx.lineWidth=Math.max(.65,w*.00065);for(let stitch=1;stitch<=4;stitch++){ctx.beginPath();ctx.moveTo(rx+rw*stitch/5,ry+fh*.012);ctx.lineTo(rx+rw*stitch/5,ry+fh*.058);ctx.stroke();}}
      else if(floor%3===1){const bx=left+roomW*.69,by=top+fh*.32;rounded(bx,by,roomW*.18,fh*.055,fh*.025,'rgba(255,249,227,.55)','rgba(135,101,70,.24)');for(let pennant=0;pennant<6;pennant++){const px=bx+roomW*(.015+pennant*.029);polygon([[px,by+fh*.055],[px+roomW*.026,by+fh*.055],[px+roomW*.013,by+fh*.12]],['#d99087','#e3c074','#8fab9a','#9ab7cc'][pennant%4]);}}
    }
    // Recreate the lobby entry as plain decor; no printed passenger data remains in the scene.
    const lobbyY=floorYAt(b,1)+fh*.18;rounded(left+roomW*.43,lobbyY,roomW*.18,fh*.20,fh*.055,'#af635c','#885448');
    rounded(left+roomW*.445,lobbyY+fh*.035,roomW*.15,fh*.12,fh*.035,'#edcabb',null);
    ctx.fillStyle='#fff0db';ctx.font='700 '+Math.max(6,Math.min(9,w*.009))+'px Georgia,serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('WELCOME',left+roomW*.52,lobbyY+fh*.095);
    // Cover source-art silhouettes and labels on the frame edge, outside the live floor rows.
    const plinth=ctx.createLinearGradient(0,h*.974,0,h);plinth.addColorStop(0,'#98714e');plinth.addColorStop(.24,'#d5b184');plinth.addColorStop(1,'#805a3e');ctx.fillStyle=plinth;ctx.fillRect(0,h*.974,w,h*.026);ctx.fillStyle='rgba(255,238,208,.72)';ctx.fillRect(0,h*.974,w,Math.max(1,h*.002));
  }
  function drawReferenceBuildingArt(ctx,w,h,b){
    ctx.clearRect(0,0,w,h);ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';ctx.drawImage(buildingReference,0,0,w,h);
    drawCatlessRoomBackground(ctx,w,h,b);
    const laneW=b.railW/3,shaftTop=h*.115,shaftBottom=h*.975,shaftHeight=shaftBottom-shaftTop;
    const metals=[['#a95e3f','#dc9166','#784632'],['#467fa0','#75b8d5','#315b75'],['#a98d37','#e0c453','#756126']];
    // Replace the illustration's parked cars and stale cabin signs with three clear, empty shafts.
    ctx.save();ctx.fillStyle='#594d3c';ctx.fillRect(b.railX,shaftTop,b.railW,shaftHeight);
    for(let lane=0;lane<3;lane++){
      const x=b.railX+lane*laneW+2,sw=laneW-4,p=metals[lane],gradient=ctx.createLinearGradient(x,shaftTop,x+sw,shaftTop+shaftHeight);
      gradient.addColorStop(0,p[0]);gradient.addColorStop(.22,p[1]);gradient.addColorStop(.5,p[0]);gradient.addColorStop(.78,p[1]);gradient.addColorStop(1,p[2]);
      ctx.fillStyle=gradient;ctx.fillRect(x,shaftTop,sw,shaftHeight);
      ctx.fillStyle='rgba(255,255,255,.13)';ctx.beginPath();ctx.moveTo(x+sw*.12,shaftTop);ctx.lineTo(x+sw*.28,shaftTop);ctx.lineTo(x+sw*.28,shaftBottom);ctx.lineTo(x+sw*.12,shaftBottom);ctx.fill();
      ctx.fillStyle='rgba(47,44,37,.24)';ctx.fillRect(x+sw*.73,shaftTop,sw*.18,shaftHeight);
      for(const q of [.12,.22,.76,.86]){ctx.fillStyle=q<.3?'rgba(74,57,42,.76)':'rgba(255,239,199,.68)';ctx.fillRect(x+sw*q,shaftTop,Math.max(1,w*.0011),shaftHeight);}
      for(let floor=1;floor<=12;floor++){
        const y=floorYAt(b,floor);ctx.fillStyle='rgba(73,57,43,.38)';ctx.fillRect(x,y-b.floorH*.035,sw,b.floorH*.07);
        ctx.fillStyle='rgba(255,234,188,.8)';ctx.fillRect(x+sw*.035,y-b.floorH*.012,sw*.045,Math.max(1.5,b.floorH*.024));
      }
      for(let mark=0;mark<4;mark++){
        const px=x+sw*(.43+(mark%2)*.18),py=shaftTop+shaftHeight*(.17+mark*.19),r=Math.max(1.2,w*.0022);
        ctx.fillStyle='rgba(255,245,220,.22)';ctx.beginPath();ctx.arc(px,py,r*2.8,0,Math.PI*2);ctx.fill();ctx.fillStyle='rgba(255,238,195,.5)';ctx.beginPath();ctx.arc(px,py,r,0,Math.PI*2);ctx.fill();
      }
    }
    ctx.restore();
    // Replace the artwork's inconsistent floor badge lettering with the simulation's exact 1–9, A, B, C labels.
    for(let floor=1;floor<=12;floor++){const y=floorYAt(b,floor),x=w*.029,rx=w*.018,ry=b.floorH*.28;ctx.save();ctx.fillStyle='rgba(112,79,53,.2)';ctx.beginPath();ctx.ellipse(x,y+ry*.06,rx*1.08,ry*1.08,0,0,Math.PI*2);ctx.fill();ctx.fillStyle=['#ed9c91','#e6ad62','#9cafbd','#e1b7c5','#d9a16d','#97b1bd','#d5b477','#e9946d','#b9a28d','#dc896e','#91a87f','#df9868'][floor-1];ctx.beginPath();ctx.moveTo(x-rx*.8,y-ry*.55);ctx.lineTo(x,y-ry);ctx.lineTo(x+rx*.8,y-ry*.55);ctx.lineTo(x+rx,y);ctx.lineTo(x+rx*.8,y+ry*.55);ctx.lineTo(x,y+ry);ctx.lineTo(x-rx*.8,y+ry*.55);ctx.lineTo(x-rx,y);ctx.closePath();ctx.fill();ctx.strokeStyle='rgba(96,68,45,.52)';ctx.lineWidth=Math.max(.7,w*.0007);ctx.stroke();ctx.fillStyle='#fff8eb';ctx.font='800 '+Math.max(8,Math.min(12,b.floorH*.34))+'px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(safeFloor(floor),x,y);ctx.restore();}
  }
  function drawBuildingArt(){
    const canvas=$('lift-art-canvas');if(!canvas)return;const surface=canvasContext(canvas);if(!surface)return;
    const{ctx,width:w,height:h}=surface,b=buildingLayout(w,h),fh=b.floorH,colors=['#ed9254','#66addb','#ebc84f'];
    if(buildingReference.complete&&buildingReference.naturalWidth){drawReferenceBuildingArt(ctx,w,h,b);return;}
    ctx.clearRect(0,0,w,h);ctx.fillStyle='#f7f0e5';ctx.fillRect(0,0,w,h);
    const path=(points,fill,stroke='#76543a',lw=Math.max(.7,w*.001))=>{ctx.beginPath();ctx.moveTo(points[0][0],points[0][1]);for(let i=1;i<points.length;i++)ctx.lineTo(points[i][0],points[i][1]);ctx.closePath();ctx.fillStyle=fill;ctx.fill();if(stroke){ctx.strokeStyle='rgba(113,82,54,.28)';ctx.lineWidth=Math.min(lw,Math.max(.45,w*.00072));ctx.stroke();}};
    const box=(x,y,ww,hh,fill,stroke='#805d3e',lw=Math.max(.7,w*.001))=>path([[x,y],[x+ww,y],[x+ww,y+hh],[x,y+hh]],fill,stroke,lw);
    const lowPoly=(x,y,ww,hh,palette,seed=0,edge='rgba(112,81,54,.55)')=>{const x1=x+ww,y1=y+hh,cx=x+ww*(.42+((seed%3)*.07)),cy=y+hh*(.42+(((seed+1)%3)*.07)),tones=palette;path([[x,y],[x1,y],[cx,cy]],tones[seed%tones.length],null);path([[x1,y],[x1,y1],[cx,cy]],tones[(seed+1)%tones.length],null);path([[x1,y1],[x,y1],[cx,cy]],tones[(seed+2)%tones.length],null);path([[x,y1],[x,y],[cx,cy]],tones[(seed+3)%tones.length],edge,Math.max(.55,w*.0007));};
    const beam=(x,y,ww,hh,base='#a96f45')=>{path([[x,y],[x+ww*.035,y-hh*.22],[x+ww,y-hh*.22],[x+ww,y+hh*.62],[x+ww*.97,y+hh],[x,y+hh]],'#8d5d3f','#6c4934',Math.max(1,w*.0012));path([[x,y],[x+ww*.035,y-hh*.22],[x+ww,y-hh*.22],[x+ww,y]],'#e1ad72','#825a39',Math.max(.7,w*.0008));path([[x,y],[x+ww*.48,y],[x+ww*.43,y+hh*.62],[x,y+hh]],base,null);path([[x+ww*.48,y],[x+ww,y],[x+ww,y+hh*.62],[x+ww*.43,y+hh*.62]],'#c18754',null);path([[x,y+hh],[x+ww*.43,y+hh*.62],[x+ww,y+hh*.62],[x+ww*.97,y+hh]],'#734c36',null);};
    const roomL=w*.028,roomR=w*.69,roomTop=h*.11,roomBottom=h*.969,roomW=roomR-roomL;
    // Recessed building shell, faceted side pillars and a pitched cat-ear roof.
    lowPoly(roomL,roomTop,roomW,roomBottom-roomTop,['#f4e6cf','#e9d7bb','#fff3dd','#e2ceb0'],2,'#79583c');
    path([[roomL,roomTop+h*.018],[roomL+w*.018,h*.037],[roomL+w*.09,h*.037],[roomL+w*.125,h*.008],[roomL+w*.16,h*.037],[roomL+w*.29,h*.037],[roomL+w*.325,h*.006],[roomL+w*.36,h*.037],[roomR-w*.02,h*.037],[roomR,roomTop+h*.018],[roomR,roomTop+h*.065],[roomL,roomTop+h*.065]],'#9b6845','#70472f',Math.max(1.2,w*.0018));
    path([[roomL+w*.01,h*.05],[roomL+w*.12,h*.05],[roomL+w*.155,h*.022],[roomL+w*.19,h*.05],[roomL+w*.30,h*.05],[roomL+w*.325,h*.02],[roomL+w*.35,h*.05],[roomR-w*.01,h*.05],[roomR-w*.015,h*.087],[roomL+w*.01,h*.087]],'#c9955f','#f0c98e',Math.max(.8,w*.001));
    // Raised title plaque.
    path([[w*.285,h*.018],[w*.305,h*.008],[w*.695,h*.008],[w*.715,h*.018],[w*.715,h*.081],[w*.70,h*.094],[w*.30,h*.094],[w*.285,h*.081]],'#70492f','#573b2a',Math.max(1.3,w*.0018));
    path([[w*.298,h*.023],[w*.312,h*.016],[w*.688,h*.016],[w*.702,h*.023],[w*.702,h*.075],[w*.69,h*.084],[w*.31,h*.084],[w*.298,h*.075]],'#d4a36a','#f1ce98',Math.max(.8,w*.001));
    ctx.fillStyle='#fff1d7';ctx.font='800 '+Math.max(12,Math.min(25,w*.024))+'px Georgia,serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('貓咪大樓  CAT BUILDING',w*.5,h*.051);
    // Festive roof details echo the reference illustration without adding static cats or lift cars.
    const roofBase=h*.102;
    path([[roomL+w*.014,roofBase],[roomL+w*.035,roofBase-h*.013],[roomL+w*.26,roofBase-h*.013],[roomL+w*.27,roofBase],[roomL+w*.26,roofBase+h*.009],[roomL+w*.02,roofBase+h*.009]],'#c58b58','#805638',Math.max(.7,w*.0008));
    for(let i=0;i<5;i++){
      const px=roomL+w*(.035+i*.045),py=roofBase-h*(.012+(i%2)*.003);
      path([[px,py],[px+w*.012,py+h*.011],[px+w*.024,py]],['#d88872','#e4bb62','#7eaa91','#83a9bd','#c291a8'][i],null);
      if(i<4){ctx.strokeStyle='rgba(112,76,48,.46)';ctx.lineWidth=Math.max(.55,w*.00055);ctx.beginPath();ctx.moveTo(px+w*.024,py);ctx.quadraticCurveTo(px+w*.034,py+h*.006,px+w*.046,py+h*.001);ctx.stroke();const lx=px+w*.035,ly=py+h*.009;ctx.fillStyle=i%2?'#ffe49a':'#fff0bb';ctx.shadowColor='#ffdda0';ctx.shadowBlur=Math.max(1,w*.003);ctx.beginPath();ctx.arc(lx,ly,Math.max(1.1,w*.002),0,Math.PI*2);ctx.fill();ctx.shadowBlur=0;}
    }
    // Small faceted roof planters and leafy silhouettes make the top floor feel lived in.
    for(let i=0;i<3;i++){const px=roomL+w*(.025+i*.077),py=roofBase-h*.002,pw=w*.027;path([[px,py],[px+pw,py],[px+pw*.88,py+h*.018],[px+pw*.12,py+h*.018]],i%2?'#b97554':'#8d7657','#73513a',.55);path([[px+pw*.05,py],[px+pw*.5,py-h*.014],[px+pw*.94,py]],i%2?'#769b70':'#88a777',null);path([[px+pw*.34,py],[px+pw*.29,py-h*.026],[px+pw*.43,py-h*.006]],'#9bb87f',null);path([[px+pw*.65,py],[px+pw*.74,py-h*.023],[px+pw*.55,py-h*.005]],'#71956d',null);}
    // Deep, shared back wall with a subtle low-poly plane mosaic.
    const wallBase=['#f8e9d3','#f1dfc4','#ffefd9','#e8d5bb'];
    for(let floor=1;floor<=12;floor++){
      const y=floorYAt(b,floor),ceil=y-fh*.48,low=y+fh*.34,pal=floorPalette(floor),tones=[pal[0],pal[1],floor>=10?'#eee5f8':floor>=6?'#dce9dc':floor>=2?'#f2dfca':'#f2d5d3'];
      lowPoly(roomL+w*.022,ceil,roomW-w*.044,low-ceil,tones,floor%4,'rgba(133,102,68,.25)');
      // Fine wall moulding, tiny picture ledges and faceted wallpaper accents add depth while keeping clear space for passengers.
      path([[roomL+w*.026,ceil+fh*.035],[roomR-w*.026,ceil+fh*.035],[roomR-w*.03,ceil+fh*.055],[roomL+w*.026,ceil+fh*.055]],floor>=10?'#c5add8':floor>=6?'#9bb8ab':floor>=2?'#d8ad82':'#d99a91',null);
      if(floor%2===0){const ax=w*.345,ay=ceil+fh*.145,aw=w*.038,ah=fh*.16;path([[ax,ay+ah*.12],[ax+aw*.12,ay],[ax+aw,ay],[ax+aw,ay+ah],[ax,ay+ah]],'#846247','#705039',.55);path([[ax+aw*.1,ay+ah*.12],[ax+aw*.9,ay+ah*.12],[ax+aw*.9,ay+ah*.84],[ax+aw*.1,ay+ah*.84]],floor%4===0?'#bfd8d9':'#f2ddaf',null);path([[ax+aw*.1,ay+ah*.57],[ax+aw*.9,ay+ah*.57],[ax+aw*.9,ay+ah*.64],[ax+aw*.1,ay+ah*.64]],'#a4764f',null);path([[ax+aw*.16,ay+ah*.56],[ax+aw*.43,ay+ah*.24],[ax+aw*.74,ay+ah*.56]],floor>=10?'#9baec1':'#809c75',null);}
      // Angular metallic floor ledge with a wood top, faceted front and shadow.
      path([[roomL+w*.016,y+fh*.34],[roomR-w*.01,y+fh*.34],[roomR,y+fh*.405],[roomL+w*.016,y+fh*.405]],'#d09a61','#815738',Math.max(.8,w*.0009));
      path([[roomL+w*.016,y+fh*.405],[roomR,y+fh*.405],[roomR-w*.018,y+fh*.455],[roomL+w*.016,y+fh*.455]],floor===1?'#9b5b57':'#a86c43','#6c4934',Math.max(.8,w*.0009));
      path([[roomL+w*.016,y+fh*.405],[roomL+w*.33,y+fh*.405],[roomL+w*.31,y+fh*.455],[roomL+w*.016,y+fh*.455]],'#bd8050',null);
      path([[roomL+w*.33,y+fh*.405],[roomR,y+fh*.405],[roomR-w*.018,y+fh*.455],[roomL+w*.31,y+fh*.455]],'#895739',null);
      // Low-poly picture window: dark angular frame, two glass facets and crossbar.
      const wx=floor%2?w*.085:w*.105,wy=y-fh*.32,ww=w*.105,wh=fh*.42;
      path([[wx,wy+wh*.12],[wx+ww*.12,wy],[wx+ww,wy+wh*.07],[wx+ww,wy+wh*.86],[wx+ww*.88,wy+wh],[wx,wy+wh]],'#875d3e','#684830',Math.max(.8,w*.001));
      path([[wx+w*.007,wy+wh*.12],[wx+ww*.15,wy+wh*.08],[wx+ww*.52,wy+wh*.48],[wx+w*.007,wy+wh*.48]],floor%3===0?'#f5cd86':'#b5dce2',null);
      path([[wx+ww*.15,wy+wh*.08],[wx+ww*.94,wy+wh*.11],[wx+ww*.94,wy+wh*.88],[wx+ww*.52,wy+wh*.48]],floor%3===0?'#f8e2b3':'#d9eef0',null);
      path([[wx+w*.007,wy+wh*.48],[wx+ww*.52,wy+wh*.48],[wx+ww*.94,wy+wh*.88],[wx+ww*.94,wy+wh*.94],[wx+w*.007,wy+wh*.94]],'#a9c6c3',null);
      path([[wx+ww*.52,wy+wh*.48],[wx+ww*.57,wy+wh*.43],[wx+ww*.57,wy+wh*.94],[wx+ww*.52,wy+wh*.94]],'#89603f',null);
      path([[wx,wy+wh*.56],[wx+ww,wy+wh*.56],[wx+ww,wy+wh*.62],[wx,wy+wh*.62]],'#89603f',null);
      // Two translucent triangular sunbeams make the window light geometric.
      ctx.save();ctx.globalAlpha=.17;path([[wx+ww*.92,wy+wh*.24],[wx+ww*.92,wy+wh*.72],[w*.60,y+fh*.29]],floor%3===0?'#ffe5a9':'#fff8d8',null);ctx.globalAlpha=.11;path([[wx+ww*.84,wy+wh*.18],[wx+ww*.84,wy+wh*.28],[w*.53,y+fh*.13]],'#fff',null);ctx.restore();
      // Rotate lounge furniture by floor so the repeated storeys read like individual rooms.
      const sx=w*.19,sy=y+fh*.2,sw=w*.108,sh=fh*.16,roomStyle=floor%4;
      if(roomStyle===2){
        path([[sx-w*.004,sy+sh*.3],[sx+sw*.08,sy+sh*.12],[sx+sw*.91,sy+sh*.12],[sx+sw*1.02,sy+sh*.32],[sx+sw*.91,sy+sh*.95],[sx+sw*.07,sy+sh*.95]],'#956b53','#79553a',Math.max(.7,w*.0008));
        path([[sx+sw*.08,sy+sh*.31],[sx+sw*.19,sy+sh*.22],[sx+sw*.83,sy+sh*.22],[sx+sw*.94,sy+sh*.36],[sx+sw*.87,sy+sh*.78],[sx+sw*.13,sy+sh*.78]],floor%2?'#e9c4a7':'#b3c49c',null);
        path([[sx+sw*.1,sy+sh*.31],[sx+sw*.48,sy+sh*.24],[sx+sw*.43,sy+sh*.49],[sx+sw*.12,sy+sh*.54]],'#fff0d7',null);path([[sx+sw*.48,sy+sh*.24],[sx+sw*.91,sy+sh*.33],[sx+sw*.86,sy+sh*.54],[sx+sw*.43,sy+sh*.49]],'#e3a67d',null);
      }else if(roomStyle===3){
        path([[sx+sw*.12,sy+sh*.36],[sx+sw*.2,sy+sh*.05],[sx+sw*.78,sy+sh*.05],[sx+sw*.9,sy+sh*.36],[sx+sw*.84,sy+sh*.92],[sx+sw*.15,sy+sh*.92]],'#9a6e4f','#79553a',Math.max(.7,w*.0008));
        path([[sx+sw*.18,sy+sh*.26],[sx+sw*.3,sy+sh*.12],[sx+sw*.7,sy+sh*.12],[sx+sw*.82,sy+sh*.27],[sx+sw*.76,sy+sh*.69],[sx+sw*.23,sy+sh*.69]],'#d6aa79',null);path([[sx+sw*.24,sy+sh*.34],[sx+sw*.75,sy+sh*.34],[sx+sw*.72,sy+sh*.66],[sx+sw*.27,sy+sh*.66]],'#a8bc96',null);
      }else{
        path([[sx,sy+sh*.36],[sx+sw*.12,sy+sh*.18],[sx+sw*.9,sy+sh*.18],[sx+sw,sy+sh*.4],[sx+sw*.92,sy+sh],[sx+sw*.08,sy+sh]],floor%2?'#789374':'#bd795b','#79553a',Math.max(.7,w*.0008));
        path([[sx+sw*.07,sy+sh*.38],[sx+sw*.22,sy],[sx+sw*.79,sy],[sx+sw*.94,sy+sh*.4]],floor%2?'#aec09c':'#e5a17e','#835b3a',Math.max(.7,w*.0007));
        path([[sx+sw*.22,sy+sh*.13],[sx+sw*.49,sy+sh*.04],[sx+sw*.5,sy+sh*.4],[sx+sw*.22,sy+sh*.38]],floor%2?'#c5d0ad':'#f0bd9d',null);
        path([[sx+sw*.5,sy+sh*.04],[sx+sw*.79,sy+sh*.13],[sx+sw*.78,sy+sh*.38],[sx+sw*.5,sy+sh*.4]],floor%2?'#9fb38e':'#d88d70',null);
      }
      // Woven angular queue rug and discreet lift-call panel.
      const rx=w*.405,ry=y+fh*.225,rw=w*.19,rh=fh*.115;
      path([[rx,ry+rh*.2],[rx+rw*.08,ry],[rx+rw*.92,ry],[rx+rw,ry+rh*.2],[rx+rw*.92,ry+rh],[rx+rw*.08,ry+rh]],'#c9a175','#94704e',Math.max(.6,w*.0007));
      path([[rx+rw*.06,ry+rh*.25],[rx+rw*.18,ry+rh*.12],[rx+rw*.82,ry+rh*.12],[rx+rw*.94,ry+rh*.25],[rx+rw*.82,ry+rh*.82],[rx+rw*.18,ry+rh*.82]],'#dec29b','#f2dfbf',Math.max(.5,w*.0005));
      path([[rx+rw*.18,ry+rh*.5],[rx+rw*.5,ry+rh*.24],[rx+rw*.82,ry+rh*.5],[rx+rw*.5,ry+rh*.77]],'#c59b6e',null);
      path([[w*.628,y-fh*.23],[w*.65,y-fh*.26],[w*.65,y-fh*.07],[w*.628,y-fh*.04]],'#916340','#684831',Math.max(.7,w*.0007));
      path([[w*.633,y-fh*.22],[w*.646,y-fh*.235],[w*.646,y-fh*.12],[w*.633,y-fh*.105]],'#f6e7c9',null);
      ctx.fillStyle='#d58a62';ctx.beginPath();ctx.arc(w*.639,y-fh*.17,Math.max(1.2,w*.002),0,Math.PI*2);ctx.fill();
      // One distinct geometric accent per storey, always behind live passengers.
      if(floor%3===0){const bx=w*.31,by=y+fh*.12;path([[bx,by+fh*.19],[bx+w*.054,by+fh*.19],[bx+w*.047,by+fh*.22],[bx-w*.004,by+fh*.22]],'#8b5c3b','#68472f',.6);for(let k=0;k<4;k++){const qx=bx+w*(.003+k*.012),bh=fh*(.11+(k%2)*.035);path([[qx,by+fh*.19],[qx,by+fh*.19-bh],[qx+w*.01,by+fh*.19-bh*.96],[qx+w*.011,by+fh*.19]],['#d28957','#81977a','#d4b25e','#87a9b5'][k],'#79573c',.45);}}
      if(floor%3===1){const px=w*.652,py=y+fh*.2;path([[px-w*.013,py+fh*.12],[px+w*.014,py+fh*.12],[px+w*.009,py+fh*.19],[px-w*.008,py+fh*.19]],'#ac7047','#91694a',.6);path([[px,py+fh*.13],[px-w*.018,py],[px-w*.01,py-fh*.12],[px,py-fh*.04]],'#6f956e','#547352',.5);path([[px,py+fh*.1],[px+w*.02,py-fh*.015],[px+w*.012,py-fh*.15],[px,py-fh*.04]],'#9fba7f','#66835d',.5);path([[px,py+fh*.09],[px-w*.026,py+fh*.015],[px-w*.015,py-fh*.095],[px,py-fh*.04]],'#7c9d72','#587652',.5);}
      // A compact scratching tower in the gap between the lounge and queue, plus rotating wall accents.
      if(floor%3===2){const tx=w*.361,ty=y+fh*.29,tw=w*.029,th=fh*.42;path([[tx-w*.004,ty+th],[tx+tw+w*.004,ty+th],[tx+tw,ty+th*.91],[tx-w*.002,ty+th*.91]],'#765038','#62452f',.55);for(let k=0;k<3;k++){const ly=ty+th*(.2+k*.31),lx=tx+tw*(k%2?.12:0),ww=tw*(k%2?.8:1.05);path([[lx,ly],[lx+ww*.1,ly-fh*.055],[lx+ww,ly-fh*.055],[lx+ww*.92,ly]],['#cf9b68','#a7b895','#d9ab79'][k],'#76533b',.5);path([[lx+ww*.43,ly-fh*.055],[lx+ww*.5,ly-fh*.29],[lx+ww*.61,ly-fh*.055]],'#b68a60',null);path([[lx+ww*.43,ly-fh*.29],[lx+ww*.51,ly-fh*.37],[lx+ww*.61,ly-fh*.29],[lx+ww*.51,ly-fh*.21]],'#dba39d','#a96c63',.45);}}
      if(floor%4===0){const lx=w*.334,ly=ceil+fh*.17;path([[lx,ly],[lx+w*.05,ly],[lx+w*.047,ly+fh*.022],[lx+w*.003,ly+fh*.022]],'#b78251','#805638',.5);for(let k=0;k<3;k++){path([[lx+w*(.005+k*.014),ly],[lx+w*(.014+k*.014),ly],[lx+w*(.015+k*.014),ly-fh*.075],[lx+w*(.005+k*.014),ly-fh*.075]],['#d9b978','#85a4a1','#df9c88'][k],null);}}
      if(floor===1){const dx=w*.565,dy=y+fh*.08;path([[dx,dy],[dx+w*.034,dy],[dx+w*.03,dy+fh*.23],[dx+w*.004,dy+fh*.23]],'#ad7650','#79553a',.6);path([[dx+w*.006,dy+fh*.04],[dx+w*.03,dy+fh*.04],[dx+w*.03,dy+fh*.11],[dx+w*.006,dy+fh*.11]],'#f4dfac',null);ctx.strokeStyle='#866044';ctx.lineWidth=Math.max(.6,w*.0007);ctx.beginPath();ctx.moveTo(dx+w*.018,dy+fh*.075);ctx.lineTo(dx+w*.018,dy+fh*.049);ctx.moveTo(dx+w*.018,dy+fh*.075);ctx.lineTo(dx+w*.026,dy+fh*.084);ctx.stroke();}
      // Select floors get a soft pennant garland for the playful apartment-house feel.
      if([3,6,9,11].includes(floor)){const gy=ceil+fh*.09,gx=w*.24,gw=w*.34;ctx.strokeStyle='rgba(116,82,56,.5)';ctx.lineWidth=Math.max(.55,w*.00055);ctx.beginPath();ctx.moveTo(gx,gy);ctx.quadraticCurveTo(gx+gw*.5,gy+fh*.13,gx+gw,gy);ctx.stroke();for(let k=0;k<6;k++){const fx=gx+gw*(.08+k*.16),fy=gy+fh*(.018+Math.sin(k/5*Math.PI)*.052);path([[fx,fy],[fx+gw*.055,fy+fh*.013],[fx+gw*.026,fy+fh*.095]],['#d77b72','#e2bd63','#82a68b','#85a9c1','#d19ab0'][k%5],null);}}
      if(floor>=10){ctx.fillStyle='rgba(255,255,255,.76)';for(let k=0;k<4;k++){const sx=w*(.34+k*.045),sy=ceil+fh*(.2+(k%2)*.18);path([[sx,sy-fh*.035],[sx+w*.004,sy],[sx,sy+fh*.035],[sx-w*.004,sy]],'#fff',null);}}
      ctx.fillStyle='rgba(112,79,51,.35)';ctx.fillRect(roomL+w*.02,y+fh*.462,roomW-w*.04,Math.max(.7,h*.0008));
    }
    // Lobby carpet is a single low-poly inlay, with crisp correctly spelled text.
    path([[w*.31,h*.929],[w*.325,h*.916],[w*.47,h*.916],[w*.485,h*.929],[w*.48,h*.958],[w*.315,h*.958]],'#994f50','#673e3c',Math.max(.8,w*.001));path([[w*.325,h*.929],[w*.34,h*.923],[w*.46,h*.923],[w*.47,h*.929],[w*.465,h*.95],[w*.33,h*.95]],'#b86b61',null);ctx.fillStyle='#fff0d5';ctx.font='700 '+Math.max(6,Math.min(10,w*.009))+'px Georgia,serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('WELCOME',w*.397,h*.938);
    // Three deep shafts with faceted colored rails, cables and landing markers.
    const shaftL=w*.69,shaftR=w*.976,shaftT=h*.025,shaftB=h*.977,laneW=(shaftR-shaftL)/3;
    path([[shaftL,shaftT+h*.018],[shaftL+w*.012,shaftT],[shaftR-w*.012,shaftT],[shaftR,shaftT+h*.018],[shaftR,shaftB-h*.015],[shaftR-w*.012,shaftB],[shaftL+w*.012,shaftB],[shaftL,shaftB-h*.015]],'#584936','#463a2e',Math.max(1.2,w*.0018));
    for(let lane=0;lane<3;lane++){
      const x=shaftL+lane*laneW,col=colors[lane],light=['#f5c9a2','#b7deef','#f7e38e'][lane],mid=['#d9935e','#6faed3','#d9b743'][lane],dark=['#a86643','#477fa4','#a78831'][lane];
      path([[x+laneW*.04,shaftT+h*.01],[x+laneW*.12,shaftT],[x+laneW*.88,shaftT],[x+laneW*.96,shaftT+h*.01],[x+laneW*.96,shaftB-h*.01],[x+laneW*.88,shaftB],[x+laneW*.12,shaftB],[x+laneW*.04,shaftB-h*.01]],mid,'#443c31',Math.max(.9,w*.0012));
      path([[x+laneW*.04,shaftT+h*.01],[x+laneW*.12,shaftT],[x+laneW*.32,shaftT],[x+laneW*.27,shaftB],[x+laneW*.12,shaftB],[x+laneW*.04,shaftB-h*.01]],light,null);
      path([[x+laneW*.72,shaftT],[x+laneW*.88,shaftT],[x+laneW*.96,shaftT+h*.01],[x+laneW*.96,shaftB-h*.01],[x+laneW*.88,shaftB],[x+laneW*.76,shaftB]],dark,null);
      for(const q of [.15,.25,.76,.86])path([[x+laneW*q,shaftT],[x+laneW*(q+.018),shaftT],[x+laneW*(q+.018),shaftB],[x+laneW*q,shaftB]],q<.3?'#584b3c':'rgba(255,244,218,.58)',null);
      for(let floor=1;floor<=12;floor++){const y=floorYAt(b,floor);path([[x+laneW*.91,y-fh*.055],[x+laneW*.96,y],[x+laneW*.91,y+fh*.055],[x+laneW*.86,y]],col,'rgba(78,61,41,.55)',Math.max(.5,w*.0005));}
      path([[x+laneW*.12,h*.035],[x+laneW*.22,h*.022],[x+laneW*.78,h*.022],[x+laneW*.88,h*.035],[x+laneW*.85,h*.075],[x+laneW*.15,h*.075]],'#f3dfbd','#634a34',Math.max(.8,w*.001));path([[x+laneW*.17,h*.04],[x+laneW*.27,h*.03],[x+laneW*.73,h*.03],[x+laneW*.82,h*.04],[x+laneW*.8,h*.066],[x+laneW*.2,h*.066]],light,'#9c744c',Math.max(.6,w*.0007));ctx.fillStyle='#543f2e';ctx.font='800 '+Math.max(7,Math.min(11,w*.012))+'px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('E'+(lane+1),x+laneW*.5,h*.049);
    }
    // Faceted outer frame and proper floor plates 1–9, A–C.
    path([[roomL,roomTop],[roomL+w*.01,roomTop-h*.012],[shaftR,roomTop-h*.012],[shaftR,roomTop],[shaftR,shaftB],[roomL,shaftB]],'rgba(0,0,0,0)','#755238',Math.max(1.4,w*.002));
    for(let floor=1;floor<=12;floor++){const y=floorYAt(b,floor),x=w*.029,rx=w*.018,ry=fh*.28;path([[x-rx*.8,y-ry*.55],[x,y-ry],[x+rx*.8,y-ry*.55],[x+rx,y],[x+rx*.8,y+ry*.55],[x,y+ry],[x-rx*.8,y+ry*.55],[x-rx,y]],['#ed9c91','#e6ad62','#9cafbd','#e1b7c5','#d9a16d','#97b1bd','#d5b477','#e9946d','#b9a28d','#dc896e','#91a87f','#df9868'][floor-1],'#75563d',Math.max(.8,w*.001));ctx.fillStyle='#fff8eb';ctx.font='800 '+Math.max(8,Math.min(12,fh*.34))+'px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(safeFloor(floor),x,y);}
  }
  function drawCar(ctx,x,y,lane,floor,direction,target,now,laneW,floorH,visualFloor=floor){
    const accent=['#e99558','#77a9d2','#e2bc54'][lane],capacity=lCall('get_capacity',lane),width=Math.min(laneW*.985,132),height=Math.min(floorH*.88,64),top=y-height*.5,left=x-width*.5,sprite=liftCabins[lane];
    ctx.save();ctx.shadowColor='rgba(67,48,32,.16)';ctx.shadowBlur=5;ctx.shadowOffsetY=2;
    if(sprite.complete&&sprite.naturalWidth)ctx.drawImage(sprite,left,top,width,height);
    else{ctx.fillStyle=accent;ctx.strokeStyle='#68452f';ctx.lineWidth=2.4;ctx.beginPath();ctx.roundRect(left,top,width,height,Math.min(12,height*.24));ctx.fill();ctx.stroke();ctx.fillStyle='#f8f1d9';ctx.beginPath();ctx.roundRect(left+width*.08,top+height*.16,width*.84,height*.66,Math.min(8,height*.2));ctx.fill();}
    ctx.restore();
    const riderCount=lCall('get_rider_count',lane),colGap=(width-20)/5,rowGap=height*.22,catSize=Math.max(6,Math.min(10,colGap*.68,height*.24));let seatCursor=0;
    for(let rider=0;rider<riderCount;rider++){
      const type=lCall('get_car_type',lane,rider),weight=type===2?2:1,id=lCall('get_car_id',lane,rider),dest=safeFloor(lCall('get_car_dest',lane,rider));
      const firstSeat=seatCursor;for(let part=0;part<weight;part++){const seat=seatCursor++,row=Math.floor(seat/5),col=seat%5,px=left+10+colGap*(col+.5),py=top+height*(.43+row*.22);ctx.fillStyle='rgba(255,251,236,.34)';ctx.beginPath();ctx.roundRect(px-colGap*.43,py-rowGap*.45,colGap*.86,rowGap*.9,2);ctx.fill();if(part===0){ctx.fillStyle='#fffaf0';ctx.beginPath();ctx.roundRect(px-3,py+catSize*.34,6,4.5,2);ctx.fill();ctx.fillStyle='#574633';ctx.font='700 3.7px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(dest,px,py+catSize*.56);}}
      const row=Math.floor(firstSeat/5),col=firstSeat%5,px=left+10+colGap*(col+.5),py=top+height*(.43+row*.22);drawMochiCat(ctx,px+(weight===2?colGap*.48:0),py-catSize*.08,catSize,id,false);if(type===1||type===2){ctx.save();ctx.font=`900 ${Math.max(5,catSize*.65)}px sans-serif`;ctx.textAlign='center';ctx.textBaseline='middle';const badge=type===1?'VIP':'×2',bw=Math.max(catSize*.72,ctx.measureText(badge).width+5),bh=Math.max(5,catSize*.48),bx=px+(weight===2?colGap*.48:0),by=py-catSize*.83;ctx.fillStyle=type===1?'#f0c342':'#e78243';ctx.strokeStyle='#fffdf8';ctx.lineWidth=1.7;ctx.beginPath();ctx.roundRect(bx-bw/2,by-bh/2,bw,bh,bh/2);ctx.fill();ctx.stroke();ctx.fillStyle='#553b2e';ctx.fillText(badge,bx,by+.2);ctx.restore();}
    }
    for(let seat=seatCursor;seat<10;seat++){const row=Math.floor(seat/5),col=seat%5,px=left+10+colGap*(col+.5),py=top+height*(.43+row*.22);ctx.fillStyle='rgba(255,251,236,.34)';ctx.beginPath();ctx.roundRect(px-colGap*.43,py-rowGap*.45,colGap*.86,rowGap*.9,2);ctx.fill();}
    const stage=lCall('get_stage',lane),status=stage===0?'待命':stage===1?'行駛中':stage===2?'停靠中':'召回中',labelY=y+height*.5+Math.max(3,floorH*.08),text=safeFloor(floor)+'F '+(direction>0?'▲':direction<0?'▼':'·')+' '+status;
    ctx.save();ctx.font='700 '+Math.max(5.2,Math.min(7,laneW*.15))+'px sans-serif';const tagW=Math.min(laneW*.99,ctx.measureText(text).width+8),tagH=Math.max(8,floorH*.22);ctx.shadowColor='rgba(66,44,29,.25)';ctx.shadowBlur=3;ctx.shadowOffsetY=1;ctx.fillStyle='#68452f';ctx.strokeStyle='#d0a267';ctx.lineWidth=.8;ctx.beginPath();ctx.roundRect(x-tagW/2,labelY-tagH/2,tagW,tagH,3);ctx.fill();ctx.stroke();ctx.shadowColor='transparent';ctx.fillStyle='#fff1d2';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(text,x,labelY,tagW-4);ctx.restore();
  }
  function drawQueuePill(ctx,x,y,label,color,kind='wait',warning=false,now=0){ctx.save();const isWait=kind==='wait',isSpecial=kind==='special',fontSize=isWait?Math.max(12,Math.min(17,ctx.canvas.clientWidth*.014)):isSpecial?Math.max(8,Math.min(10,ctx.canvas.clientWidth*.008)):6;ctx.font=`${isWait||isSpecial?'800':'600'} ${fontSize}px sans-serif`;const padX=isWait?Math.max(9,fontSize*.72):isSpecial?5:3,padY=isWait?Math.max(5,fontSize*.48):isSpecial?3:1,width=Math.max(isWait?48:isSpecial?27:18,ctx.measureText(label).width+padX*2),height=Math.max(isWait?27:isSpecial?15:9,fontSize+padY*2);ctx.shadowColor='rgba(72,49,33,.25)';ctx.shadowBlur=isWait||isSpecial?3:0;ctx.shadowOffsetY=isWait||isSpecial?1:0;ctx.fillStyle=color;ctx.beginPath();ctx.roundRect(x-width/2,y-height/2,width,height,height/2);ctx.fill();ctx.shadowColor='transparent';if(isWait||isSpecial){ctx.strokeStyle=warning&&Math.floor(now/350)%2?'#d84043':'rgba(255,255,255,.96)';ctx.lineWidth=warning?3:isSpecial?1.3:2;ctx.stroke();}const isRed=color==='#e97972',isGreen=color==='#76ad79';ctx.fillStyle=(isWait||isSpecial)&&(isGreen||isRed)?'#fffdf4':isSpecial&&color==='#ea9a54'?'#fffdf4':isWait||isSpecial?'#533b24':'#554536';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(label,x,y+.3);ctx.restore();}
  function drawBuilding(now=performance.now()){
    const canvas=$('lift-canvas');if(!canvas||!core)return;const surface=canvasContext(canvas);if(!surface)return;const{ctx,width:w,height:h}=surface,b=buildingLayout(w,h),ys=floorCoordinates(b),fh=b.floorH,laneW=b.railW/3;ctx.clearRect(0,0,w,h);
    for(let lane=0;lane<3;lane++)for(let floor=1;floor<=12;floor++){if(lCall('get_position',lane)!==floor||lCall('get_stage',lane)!==2)continue;const x=b.railX+lane*laneW,y=floorYAt(b,floor),glow=ctx.createRadialGradient(x+laneW*.5,y,1,x+laneW*.5,y,laneW*.65);glow.addColorStop(0,'rgba(255,219,128,.55)');glow.addColorStop(1,'rgba(255,219,128,0)');ctx.fillStyle=glow;ctx.fillRect(x,y-fh*.48,laneW,fh*.96);ctx.save();ctx.shadowColor='#ffe09a';ctx.shadowBlur=9;ctx.strokeStyle='rgba(255,225,155,.86)';ctx.lineWidth=Math.max(1,w*.002);ctx.strokeRect(x+laneW*.035,y-fh*.44,laneW*.93,fh*.88);ctx.restore();}
    let vipAttention=false;
    for(let f=1;f<=12;f++){
      const y=ys[f-1],rest=lCall('get_floor_count',f,1),waiting=lCall('get_floor_count',f,0);
      const restShown=Math.min(rest,2),catSize=Math.min(34,fh*.54),restX=b.restX+b.restW*.57;
      for(let j=0;j<restShown;j++){const x=restX+j*catSize*.92,py=y+fh*.17;drawMochiCat(ctx,x,py,catSize,lCall('get_floor_resident_id',f,j),true);}
      const shown=Math.min(waiting,3),queueCatSize=Math.min(33,fh*.49),slot=b.waitW*.23,startX=b.waitX+b.waitW*.12;
      for(let j=0;j<shown;j++){const id=lCall('get_wait_id',f,j),dest=lCall('get_wait_dest',f,j),age=lCall('get_wait_age',f,j),x=startX+j*slot+queueCatSize*.45,py=y+fh*.18,tone=age<4?'#76ad79':age<10?'#e9bd55':'#e97972',catType=lCall('get_wait_type',f,j);drawMochiCat(ctx,x,py,queueCatSize,id,false);if(catType===1)drawQueuePill(ctx,x+queueCatSize*.48,py-queueCatSize*.25,'👑 VIP','#f1cb54','special');if(catType===2)drawQueuePill(ctx,x+queueCatSize*.48,py-queueCatSize*.25,'🍊 胖橘','#ea9a54','special');drawQueuePill(ctx,x,y-fh*.31,(dest>f?'↑':'↓')+safeFloor(dest)+'F',tone,'wait',catType===1&&age>40,now);if(catType===1&&age>40)vipAttention=true;}
    }
    for(let lane=0;lane<3;lane++){const floor=lCall('get_position',lane),direction=lCall('get_dir',lane),target=lCall('get_target',lane);let track=liftVisual[lane];if(!track)liftVisual[lane]=track={from:floor,to:floor,started:now,duration:0};if(track.to!==floor){track.from=track.to;track.to=floor;track.started=now;track.duration=lCall('get_stage',lane)===1&&!reducedMotion.matches?Math.min(360,360/lCall('get_speed')):0;}const t=track.duration?Math.max(0,Math.min(1,(now-track.started)/track.duration)):1,eased=t*t*(3-2*t);if(t>=1)track.duration=0;const visualFloor=track.from+(track.to-track.from)*eased,x=b.railX+(lane+.5)*laneW,cy=floorYAt(b,visualFloor);drawCar(ctx,x,cy,lane,floor,direction,target,now,laneW,fh,visualFloor);}
    buildingNeedsPaint=vipAttention||liftVisual.some((track,lane)=>track&&(track.duration>0||track.to!==lCall('get_position',lane)));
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
    const catKind=Number($('lift-cat-type').value),inviteText=catKind===1?'邀請 VIP 貓皇':catKind===2?'邀請胖橘貓（佔 2 席）':'邀請一般貓咪';$('lift-add').querySelector('span').textContent=`＋ ${inviteText}`;$('lift-add').classList.toggle('invite-vip',catKind===1);$('lift-add').classList.toggle('invite-chonky',catKind===2);
    $('lift-remove').disabled = lCall('get_waiting') === 0;
    makeCars();
    const displayFloor = (floor) => `${safeFloor(floor)} 樓`;
    const events = [];let newestLiftSpecial=null;
    for (let i = 0; i < lCall('get_event_count'); i++) {
      const kind = lCall('get_event', i, 0), a = lCall('get_event', i, 1), b = lCall('get_event', i, 2), c = lCall('get_event', i, 3);
      let message = '貓咪大樓已更新。';
      if (kind === 1) message = `貓咪 #${c || '新居民'} 在 ${displayFloor(a)} 呼叫，想前往 ${displayFloor(b)}。`;
      if (kind === 14) message = `👑 VIP 貓皇 #${c || '新乘客'} 在 ${displayFloor(a)} 報到，優先前往 ${displayFloor(b)}。`;
      if (kind === 15) message = `🍊 胖橘貓 #${c || '新乘客'} 在 ${displayFloor(a)} 報到，佔用 2 個座位、前往 ${displayFloor(b)}。`;
      if (kind === 2) message = `已派出 ${['01', '02', '03'][b] || '貓咪'} 號電梯服務 ${displayFloor(a)} 的${c > 0 ? '上行' : '下行'}呼叫。`;
      if (kind === 3) {const riderType=lCall('get_type',b);message = `${riderType===1?'👑 VIP 貓皇':riderType===2?'🍊 胖橘貓':'貓咪'} #${b} 在 ${displayFloor(a)} 上車，電梯目前載有 ${c} 隻。`;}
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
      if((kind===14||kind===15)&&!newestLiftSpecial)newestLiftSpecial={kind,id:c,time:lCall('get_event',i,4),message};
      const time = Math.max(0, lCall('get_event', i, 4));
      events.push([`T+${fmt(time)}`, message || '貓咪大樓狀態已更新。', kind >= 2 && kind <= 5 ? 'lift' : '']);
    }
    if(newestLiftSpecial&&current==='lift'){const key=`${newestLiftSpecial.kind}:${newestLiftSpecial.time}:${newestLiftSpecial.id}`;if(liftAlertKey!==key){liftAlertKey=key;showTimedNotice(newestLiftSpecial.message,key);const latestBox=$('lift-latest-box');latestBox.classList.toggle('special-vip',newestLiftSpecial.kind===14);latestBox.classList.toggle('special-chonky',newestLiftSpecial.kind===15);}}
    showEvents('lift-events', events);
    const latest = events[0]?.[1] || '貓咪大樓已準備好。';
    $('lift-latest').textContent = latest;
    $('lift-latest-visible').textContent = latest;
    $('lift-canvas').dataset.time = String(lCall('get_time'));
  }
  function paint() { if (!core) return; paintEcoStats(); paintLiftStats(); if (current === 'eco') { drawEco(); if ($('eco-chart').dataset.last !== `${eCall('get_hist_count')}-${eCall('get_time')}`) { drawChart(); $('eco-chart').dataset.last = `${eCall('get_hist_count')}-${eCall('get_time')}`; } } else { const stack=$('lift-canvas').parentElement, key=`${stack.clientWidth}x${stack.clientHeight}`; if(buildingArtKey!==key&&!buildingArtPending){buildingArtKey=key;buildingArtPending=true;requestAnimationFrame(()=>{buildingArtPending=false;if(current==='lift'&&buildingArtKey===key)drawBuildingArt();});}drawBuilding(); } }
  function frame(now) { const delta = Math.min(100, now - lastFrame); lastFrame = now; if (core) { let ecoChanged = false, liftChanged = false; if (eCall('get_running')) { ecoAccumulator += delta * eCall('get_speed') / 460; while (ecoAccumulator >= 1) { eCall('step'); ecoAccumulator -= 1; ecoChanged = true; } if (ecoChanged) paintEcoStats(); } if (lCall('get_running')) { liftAccumulator += delta * lCall('get_speed') / 460; while (liftAccumulator >= 1) { lCall('step'); liftAccumulator -= 1; liftChanged = true; } if (liftChanged) paintLiftStats(); } if (current === 'eco' && ecoChanged) drawEco(now); if (current === 'lift' && (liftChanged || buildingNeedsPaint)) drawBuilding(now); } requestAnimationFrame(frame); }

  function openRules() { const lift = current === 'lift', dialog = $('rules-dialog'); $('rules-eyebrow').textContent = `FIELD STUDY / 0${lift ? 2 : 1}`; $('rules-title').textContent = lift ? '電梯調度規則' : '生態模擬規則'; $('rules-content').replaceChildren(); const blocks = lift ? [
    ['樓層與乘客', '大樓共 12 層，10、11、12 樓標示為 A、B、C。三台電梯各可搭載 10 個座位，全樓最多 150 隻貓咪。課堂示範情境會照目前規則預跑 50 個時間單位。'],
    ['上下客與停靠', '電梯到站先讓已到達目的樓層的貓咪下車，再接同方向的候梯貓咪。上行只接目的樓層較高的貓咪，下行只接目的樓層較低的貓咪；方向不合者繼續等候。上下客後停留 max(2, ceil((上車＋下車數) × 0.7)) 個時間單位。'],
    ['移動與派車', '每兩個時間單位移動一層。載客電梯依照車內乘客目的地方向行駛，只接順路且方向相同的乘客；空電梯可以依派車結果改變方向。VIP 貓皇具有較高派車優先度。一樓呼叫優先派給累計使用量較低且可服務的電梯，其他樓層選最近的電梯；條件相同時選編號較小的。每移動一層，使用量增加乘客座位權重＋3。胖橘貓佔 2 個座位，容量以座位數計算。召回不清除使用量或車內乘客。'],
    ['特殊乘客', '自動人流有 8% 機率出現 VIP 貓皇、10% 機率出現胖橘貓。VIP 佔 1 席、派車時優先，等候超過 40 單位會以紅框閃爍提醒；胖橘佔 2 席，座位不足時不能上車，移動用量也依其 2 席權重計算。一般貓咪佔 1 席。'],
    ['旅程與人流', '抵達目的樓層後停留 20–100 個時間單位。停留結束後，80% 機率回一樓離開，20% 機率前往其他樓層。模擬運行期間，一樓每個時間單位隨機新增 0–2 隻貓咪。平均等候按每次上車計；離場平均按完成旅程的離場貓咪計。']
  ] : [
    ['棲地和輪次', '世界為 24 列、80 欄，四周邊界不連通；每格只能有一隻生物。每一輪先固定記錄當時的生產者與消費者，再先處理生產者、後處理消費者。本輪新個體從下一輪開始活動。'],
      ['天氣與變異種', '暖流豐收季持續 20 回合，生產者繁殖冷卻縮短為 2 回合；寒流／赤潮持續 15 回合並清除一小片區域的生物，消費者連續 2 回合未進食便會死亡。開啟隨機變異種模式後，每次繁殖有 1% 機率誕生變異種：黃金生產者被吃掉後令貓咪飽食 8 回合；紫色敏捷掠食者每回合最多移動兩格。手動新增變異種不受此開關影響。'],
    ['生產者', '每輪隨機移動到周圍八格中的一個空格，無空格時留在原位。每經過四個時間單位嘗試在相鄰空格繁殖；每次嘗試都會重設繁殖計時，沒有空格就不繁殖。'],
    ['消費者', '每輪隨機移到一個相鄰空格。可以移入生產者所在格並捕食，然後在新位置的相鄰空格嘗試繁殖；若無空格，就只捕食。一般情況下連續四個時間單位未進食會死亡；寒流期間門檻改為兩回合。黃金魚會讓捕食牠的貓飽食八回合。其他消費者佔據的格子不能進入。'],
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
    $('eco-play').addEventListener('click', () => { eCall('toggle'); paintEcoStats(); }); $('eco-step').addEventListener('click', () => { if (!eCall('get_running')) { eCall('step'); paint(); } }); $('eco-reset').addEventListener('click', () => { const p = Math.max(0, Math.min(1920, Number($('eco-initial-p').value) || 0)), c = Math.max(0, Math.min(1920 - p, Number($('eco-initial-c').value) || 0)); $('eco-initial-p').value = p; $('eco-initial-c').value = c; eCall('reset', p, c, 0); clearToast('global-announcement');ecoAlertKey='';paint(); }); $('eco-warm').addEventListener('click',()=>{eCall('weather',0);showTimedNotice('生產者繁殖冷卻由 4 回合縮短為 2 回合，效果持續 20 回合。',`weather:warm:${eCall('get_time')}:${++ecoNoticeSeq}`,'☀️ 暖流來襲');$('eco-chart').dataset.last='';paint();});$('eco-cold').addEventListener('click',()=>{eCall('weather',1);showTimedNotice('隨機清除地圖上的 8×12 格區域生物；消費者連續 2 回合未進食即死亡，效果持續 15 回合。',`weather:cold:${eCall('get_time')}:${++ecoNoticeSeq}`,'🌊 寒流來襲');$('eco-chart').dataset.last='';paint();});$('eco-add-gold').addEventListener('click',()=>{if(eCall('add_variant',1))paint();});$('eco-add-purple').addEventListener('click',()=>{if(eCall('add_variant',2))paint();});$('eco-variant-mode').addEventListener('change',(event)=>{eCall('set_variants_enabled',Number(event.target.checked));const mode=event.target.checked?'已開啟':'已關閉';showTimedNotice(`${mode}隨機變異種；${event.target.checked?'每次繁殖有 1% 機率出現特殊個體。':'仍可使用按鈕或地圖手動新增特殊個體。'}`,`variants:${Number(event.target.checked)}:${++ecoNoticeSeq}`,'🧬 變異種模式');});
    $('eco-speed').addEventListener('input', (event) => { eCall('set_speed', Number(event.target.value)); put('eco-speed-value', `×${event.target.value}`); }); $('eco-grid').addEventListener('change', (e) => { eCall('set_grid', Number(e.target.checked)); drawEco(); }); $('eco-symbols').addEventListener('change', (e) => { eCall('set_symbols', Number(e.target.checked)); drawEco(); }); $('eco-add-p').addEventListener('click', () => { const done = eCall('add', 1, 20); ecoManualEvent(done, '生產者'); paint(); }); $('eco-add-c').addEventListener('click', () => { const done = eCall('add', 2, 10); ecoManualEvent(done, '消費者'); paint(); });
    $('eco-canvas').addEventListener('pointermove', (event) => { const p = positionCanvas(event.currentTarget, event), col = Math.max(0, Math.min(79, Math.floor(p.x / (p.w / 80)))), row = Math.max(0, Math.min(23, Math.floor(p.y / (p.h / 24)))), i = row * 80 + col, type = eCall('get_cell', i), tooltip = $('canvas-tooltip') || createTooltip(); if (!type) { tooltip.hidden = true; return; } const age = eCall('get_age', i),variant=eCall('get_variant',i),full=eCall('get_full',i),hungerLimit=eCall('get_cold')?2:4,detail = type === 1 ? `生產者${variant===1?'・✨黃金變異種':''}・生命 ${age} 步・繁殖計時 ${eCall('get_breed', i)} / ${eCall('get_warmup')?2:4}` : `消費者${variant===2?'・💜紫色敏捷變異種':''}・生命 ${age} 步・飢餓計時 ${eCall('get_hunger', i)} / ${hungerLimit}${full?`・黃金飽食 ${full} 回合`:''}`; tooltip.textContent = `第 ${row + 1} 列・第 ${col + 1} 欄　${detail}`; tooltip.hidden = false; const wrap = event.currentTarget.parentElement, wr = wrap.getBoundingClientRect(); tooltip.style.left = `${Math.min(p.x + 8, wr.width - tooltip.offsetWidth - 4)}px`; tooltip.style.top = `${Math.max(4, p.y - 36)}px`; }); $('eco-canvas').addEventListener('pointerleave', () => { const tip = $('canvas-tooltip'); if (tip) tip.hidden = true; }); $('eco-canvas').addEventListener('click', (event) => { const p = positionCanvas(event.currentTarget, event), i = Math.floor(p.y / (p.h / 24)) * 80 + Math.floor(p.x / (p.w / 80)),kind=Number($('eco-place-kind').value); if (eCall('click', i, kind)) paint(); });
    $('lift-scenario').addEventListener('change', (event) => { lCall('reset', event.target.value === 'class' ? 1 : 0); clearLiftSpecialNotice(); liftVisual.fill(null); paint(); }); $('lift-reset').addEventListener('click', () => { lCall('reset', $('lift-scenario').value === 'class' ? 1 : 0); clearLiftSpecialNotice(); liftVisual.fill(null); paint(); }); $('lift-play').addEventListener('click', () => { lCall('toggle'); paintLiftStats(); }); $('lift-step').addEventListener('click', () => { if (!lCall('get_running')) { lCall('step'); paint(); } }); $('lift-speed').addEventListener('input', (event) => { lCall('set_speed', Number(event.target.value)); put('lift-speed-value', `×${event.target.value}`); });
    $('lift-origin').addEventListener('change', () => updateDestChoices());$('lift-cat-type').addEventListener('change',paintLiftStats); $('lift-add').addEventListener('click', addPassenger); $('lift-remove').addEventListener('click', () => { if (lCall('remove')) { safeLiftManualEvent('已移除一位候梯乘客。'); paint(); } }); $('lift-recall').addEventListener('click', () => { lCall('recall'); liftVisual.fill(null); paint(); }); $('lift-canvas').addEventListener('click', (event) => { const p = positionCanvas(event.currentTarget, event), layout = buildingLayout(p.w, p.h), inFloorArea = p.y >= layout.top && p.y < layout.top+layout.floorH*12, row = Math.max(0, Math.min(11, Math.floor((p.y-layout.top) / layout.floorH))), floor = 12 - row; if (inFloorArea && p.x >= layout.waitX && p.x <= layout.waitX + layout.waitW) { $('lift-origin').value = String(floor); updateDestChoices(); $('lift-destination').value = 'random'; const type=Number($('lift-cat-type').value),id = lCall('add', floor, 0, 1,type); if (id) { safeLiftManualEvent(`點選候梯區：新增${type===1?'VIP 貓皇':type===2?'胖橘貓（佔 2 席）':'一般貓咪'}，從 ${safeFloor(floor)} 樓前往隨機樓層。`); paint(); } } });
    window.addEventListener('keydown', (event) => { if (event.altKey || event.ctrlKey || event.metaKey || event.target instanceof HTMLInputElement || event.target instanceof HTMLSelectElement || event.target instanceof HTMLTextAreaElement || (event.target instanceof HTMLElement && event.target.closest('button, a, [role="button"]')) || $('rules-dialog').open) return; if (event.code === 'Space') { event.preventDefault(); const id = current === 'eco' ? 'eco-play' : 'lift-play'; if (!$(id).disabled) $(id).click(); } else if (event.key === 'ArrowRight') { event.preventDefault(); $(current === 'eco' ? 'eco-step' : 'lift-step').click(); } else if (current === 'lift' && /^[1-9ABC]$/.test(event.key.toUpperCase())) { const v = event.key.toUpperCase(), f = v === 'A' ? 10 : v === 'B' ? 11 : v === 'C' ? 12 : Number(v); $('lift-origin').value = String(f); updateDestChoices(); $('lift-destination').value = 'random'; addPassenger(); } else if (current === 'lift' && event.key.toLowerCase() === 'r') $('lift-recall').click(); else if (current === 'lift' && event.key === '-') $('lift-remove').click(); });
  }

  function createTooltip() { const tip = document.createElement('div'); tip.id = 'canvas-tooltip'; tip.className = 'canvas-tooltip'; tip.hidden = true; $('eco-canvas').parentElement.append(tip); return tip; }
  function ecoManualEvent(done, kind) { if (!done) return; safeEcoEvent(`手動加入 ${fmt(done)} 隻${kind}，模擬時間保持不變。`); }
  function safeEcoEvent(message) { const existing = eCall('get_events'); void existing; const host = $('eco-events'), li = document.createElement('li'), mark = document.createElement('span'), copy = document.createElement('span'), time = document.createElement('time'); li.className = 'manual-event'; mark.className = 'event-mark'; mark.textContent = '◆'; copy.textContent = message || '已更新棲地。'; time.textContent = `T+${fmt(eCall('get_time'))}`; li.append(mark, copy, time); if (host.firstElementChild?.classList.contains('event-empty')) host.replaceChildren(); host.prepend(li); while (host.children.length > 7) host.lastElementChild.remove(); }
  function updateDestChoices() { const origin = Number($('lift-origin').value); for (const option of $('lift-destination').options) { if (option.value !== 'random') option.disabled = Number(option.value) === origin; } if (Number($('lift-destination').value) === origin) $('lift-destination').value = 'random'; }
  function addPassenger() { const origin=Number($('lift-origin').value),selection=$('lift-destination').value,type=Number($('lift-cat-type').value),id=lCall('add',origin,selection==='random'?0:Number(selection),selection==='random'?1:0,type);if(!id)return;const kind=type===1?'VIP 貓皇':type===2?'胖橘貓':'一般貓咪',dest=selection==='random'?'隨機樓層':`${safeFloor(Number(selection))} 樓`;safeLiftManualEvent(`${kind} #${id} 報到：從 ${safeFloor(origin)} 樓前往 ${dest}${type===2?'，佔用 2 個座位':''}。`);paint(); }
  function safeLiftManualEvent(message) { $('lift-latest').textContent = message || '已更新貓咪大樓。'; $('lift-latest-visible').textContent = $('lift-latest').textContent; const host = $('lift-events'), li = document.createElement('li'), mark = document.createElement('span'), copy = document.createElement('span'), time = document.createElement('time'); mark.className = 'event-mark event-mark-lift'; mark.textContent = '↗'; copy.textContent = (message || '已新增貓咪乘客。').replaceAll('候梯乘客', '候梯貓咪').replaceAll('候梯隊列', '候梯區'); time.textContent = `T+${fmt(lCall('get_time'))}`; li.append(mark, copy, time); if (host.firstElementChild?.classList.contains('event-empty')) host.replaceChildren(); host.prepend(li); while (host.children.length > 8) host.lastElementChild.remove(); }
  function observeCanvas() { const ro = new ResizeObserver(() => { if (current === 'lift') {buildingArtKey='';} paint(); }); for (const canvas of document.querySelectorAll('canvas')) ro.observe(canvas); window.addEventListener('orientationchange', () => setTimeout(paint, 100)); }

  $('rules-dialog').addEventListener('click', (event) => { if (event.target === $('rules-dialog')) $('rules-dialog').close(); }); start();
})();
