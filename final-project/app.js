import { ROWS, COLS, createEcosystem, stepEcosystem, addOrganisms } from './ecosystem.js?v=63093c7';
import { createBuilding, stepBuilding, addPassenger, removePassenger, recallElevators, floorLabel, getBuildingSnapshot, setAutoArrivals } from './elevators.js?v=63093c7';
import { loadSimulationCore } from './wasm-core.js?v=63093c7';

const $ = (id) => document.getElementById(id);
const format = (n) => Number(n).toLocaleString('zh-TW');
const text = (id, value) => { const el = $(id); if (el && el.textContent !== String(value)) el.textContent = value; };
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const palette = { green:'#79e5b2', coral:'#ff8b79', amber:'#f7c76c', blue:'#8cb6ff', violet:'#b6a2f6', slate:'#647d96' };
const liftColors = [palette.blue, palette.green, palette.violet];
const presets = { balanced:[400,140], producers:[1200,40], consumers:[120,260] };

let ecosystem = null;
let building = null;
let buildingView = null;
let active = location.hash === '#project-b' ? 'b' : 'a';
const playing = {a:true,b:true};
const speed = {a:3,b:3};
const options = {grid:true,aSymbols:false,bSymbols:false};
const canvasSize = {};
let lastTickTime = performance.now();
let lastFrameTime = 0;
let lastATickTime = 0;
let hoverCell = null;
let toastTimer;
let wasPlayingBeforeRules = false;
let rulesProject = null;

function toast(message, isError = false) {
  clearTimeout(toastTimer);
  $('toast').textContent = message;
  $('toast').classList.toggle('error',isError);
  $('toast').hidden = false;
  toastTimer = setTimeout(() => { $('toast').hidden = true; }, 3000);
}

function setPlayback(project, value) {
  const ended = project === 'a' && ecosystem.ended;
  if(ended)value = false;
  playing[project] = value;
  const button = $(project + '-play');
  button.querySelector('[data-play-icon]').textContent = ended ? '■' : value ? 'Ⅱ' : '▶';
  button.querySelector('[data-play-text]').textContent = ended ? '模擬已終止' : value ? '暫停模擬' : '開始模擬';
  button.disabled = !!ended;
  $(project + '-step').disabled = !!ended;
  const status = $(project + '-live');
  status.classList.toggle('paused',!value);
  status.replaceChildren();
  status.append(document.createElement('i'),document.createTextNode(ended ? '已終止' : value ? '執行中' : '已暫停'));
  lastTickTime = performance.now();
}

function selectProject(project, updateHash = true) {
  active = project;
  for (const name of ['a','b']) {
    $('panel-' + name).hidden = name !== project;
    $('tab-' + name).classList.toggle('active', name === project);
    $('tab-' + name).setAttribute('aria-selected', String(name === project));
    $('tab-' + name).tabIndex = name === project ? 0 : -1;
  }
  if(updateHash) history.replaceState(null,'','#project-' + project);
  lastTickTime = performance.now();


  resizeCanvases();
  refreshMetrics(project);
  drawActive(performance.now());
}

function advance(project) {
  if (project === 'a') {
    if(ecosystem.ended){setPlayback('a',false);return;}
    stepEcosystem(ecosystem);
    lastATickTime = performance.now();
    if (ecosystem.ended) setPlayback('a',false);
  } else {

    stepBuilding(building);

  }
  refreshMetrics(project);
}

function resetA(keepPlaying = true) {
  const pRaw = $('initial-producers').value.trim();
  const cRaw = $('initial-consumers').value.trim();
  const p = Number(pRaw), c = Number(cRaw);
  const valid = pRaw !== '' && cRaw !== '' && Number.isInteger(p) && Number.isInteger(c) && p >= 0 && c >= 0 && p + c <= ROWS * COLS;
  if (!valid) {
    $('a-input-note').textContent = '請輸入非負整數，兩者總和不可超過 1,920。';
    $('a-input-note').classList.add('error');
    toast('請檢查初始數量：總數上限為 1,920 隻。',true);
    return false;
  }
  ecosystem = createEcosystem({producers:p, consumers:c, seed:2026});
  $('a-input-note').textContent = '總數上限 1,920 隻；位置隨機分配。';
  $('a-input-note').classList.remove('error');
  $('initial-producers').value = p;
  $('initial-consumers').value = c;
  lastATickTime = 0;
  hoverCell = null;
  $('a-tooltip').hidden = true;
  if (!keepPlaying || p + c === 0) setPlayback('a',false);
  lastTickTime = performance.now();
  refreshMetrics('a');
  drawEcosystem(performance.now());
  drawPopulationChart();
  return true;
}

function resetB() {
  building = createBuilding({seed:1208,scenario:$('b-scenario').value});
  setAutoArrivals($('b-auto').checked);


  lastTickTime = performance.now();
  text('b-status-note', $('b-scenario').value === 'showcase' ? '課堂情境已先模擬 50 個時間單位' : '從空大樓開始，逐步觀察人流');
  refreshMetrics('b');
  drawBuilding(performance.now());
}

function eventMessageText(value) {
  if (typeof value === 'string') return value;
  if (typeof value === 'number' || typeof value === 'boolean') return String(value);
  if (Array.isArray(value)) return value.map(eventMessageText).filter(Boolean).join(' · ');
  if (value && typeof value === 'object') {
    for (const key of ['text', 'message', 'description', 'detail', 'title', 'label']) {
      if (value[key] !== undefined && value[key] !== value) {
        const message = eventMessageText(value[key]);
        if (message) return message;
      }
    }
    const fields = Object.entries(value)
      .filter(([key, field]) => !['tick', 'id', 'timestamp'].includes(key) && field !== undefined && field !== null)
      .map(([key, field]) => `${key}: ${eventMessageText(field)}`);
    return fields.join(' · ') || '模擬狀態已更新';
  }
  return '';
}

function renderEvents(project, events) {
  const container = $(project + '-events');
  const signature = events.map(e => e.tick + ':' + eventMessageText(e.text ?? e)).join('|');
  if(container.dataset.signature === signature) return;
  container.dataset.signature = signature;
  container.replaceChildren();
  if (!events.length) {
    const empty = document.createElement('p'); empty.className = 'event-empty'; empty.textContent = '開始模擬後，這裡會記錄每一次變化。'; container.append(empty); return;
  }
  for (const event of events.slice(0,8)) {
    const row = document.createElement('div'); row.className = 'event-row';
    const time = document.createElement('span'); time.className = 'event-time'; time.textContent = 't ' + event.tick;
    const message = document.createElement('span'); message.className = 'event-text'; message.textContent = eventMessageText(event.text ?? event) || '模擬狀態已更新';
    row.append(time,message);container.append(row);
  }
}

function refreshMetrics(project) {
  if(project === 'a') {
    const {producers,consumers} = ecosystem.counts;
    text('a-tick',format(ecosystem.tick));text('a-producers',format(producers));text('a-consumers',format(consumers));
    text('a-occupancy',((producers+consumers)/(ROWS*COLS)*100).toFixed(1));text('a-free',format(ROWS*COLS-producers-consumers));
    text('a-births',format(ecosystem.totals.births));text('a-eaten',format(ecosystem.totals.eaten));text('a-deaths',format(ecosystem.totals.deaths));
    if(ecosystem.ended || $('a-play').disabled)setPlayback('a',false);
    text('a-status-note',ecosystem.endReason === 'producers_full' ? '生產者已佔滿棲地，模擬終止' : ecosystem.endReason === 'empty' ? '所有生物已消失，模擬終止' : consumers === 0 ? '消費者已消失，觀察生產者的變化' : producers === 0 ? '生產者已消失，消費者將面臨飢餓' : '每一次更新，都是一輪新變化');
    $('a-empty').hidden = !ecosystem.ended;
    text('a-end-title',ecosystem.endReason === 'producers_full' ? '生產者已佔滿全部 1,920 格' : '棲地已沒有任何生物');
    text('a-end-detail','模擬已於 t = '+ecosystem.tick+' 終止，時間不再前進。可重新開始另一個情境。');
    renderEvents('a',ecosystem.recentEvents);
    drawPopulationChart();
  } else {
    buildingView = getBuildingSnapshot(building);
    const view = buildingView;
    text('b-tick',format(view.tick));text('b-active',view.people.length);text('b-staying',view.staying);
    text('b-waiting',view.waiting);text('b-riding',view.riding);text('b-average',view.avgWait.toFixed(1));
    text('b-person-average',view.totals.completed ? view.avgPersonWait.toFixed(1) : '—');
    text('b-completed',format(view.totals.completed));text('b-boardings',format(view.totals.boardings));text('b-total-wait',format(view.totals.waitTime));
    text('b-balance-staying',view.staying);text('b-balance-riding',view.riding);text('b-balance-waiting',view.waiting);text('b-balance-total',view.people.length);text('b-map-tick','t = '+view.tick);
    text('b-heading-staying',view.staying+' 人');text('b-heading-waiting',view.waiting+' 人');
    renderEvents('b',view.recentEvents);renderElevatorDetails(view);
    renderFloorLedger(view);
    drawBuilding(performance.now());
  }
}

function renderElevatorDetails(view) {
  const phases = {idle:'待命中',moving:'移動中',doors:'開門上下客'};
  const phaseName = (e) => typeof e.phase === 'number' ? ['待命中','移動中','開門上下客'][e.phase] : phases[e.phase];
  for (const e of view.elevators) {
    const id=e.id;
    const positionLabel=phaseName(e)==='移動中'?floorLabel(e.fromFloor)+'F → '+floorLabel(e.toFloor)+'F':floorLabel(e.floor)+'F';
    text('lift-floor-'+id,positionLabel);
    text('lift-count-'+id,e.passengers.length+' / 10 人');
    const directionLabel=e.direction>0?'↑ 上行':e.direction<0?'↓ 下行':'待命';
    text('lift-phase-'+id,phaseName(e) === '開門上下客' ? directionLabel+' · 開門 '+e.doorRemaining : phaseName(e) === '移動中' ? directionLabel+'中' : e.passengers.length ? directionLabel+' · 停靠' : phaseName(e));
    text('lift-score-'+id,format(e.usage));
    text('lift-distance-'+id,format(e.distance)+' 層');
    text('lift-last-stop-'+id,e.lastStop ? floorLabel(e.lastStop.floor)+'F 上 '+e.lastStop.boarded+'／下 '+e.lastStop.exited : '尚未上下客');
    $('lift-bar-'+id).style.width=(e.passengers.length*10)+'%';
  }
}

function initializeElevatorDetails() {
  const container = $('elevator-details');
  (building?.elevators || []).forEach((e) => {
    const card = document.createElement('article');card.className='elevator-detail';
    card.innerHTML = `<div class="elevator-detail-top"><span class="elevator-name"><span class="elevator-chip" style="color:${liftColors[e.id]};background:#192d42">${e.id+1}</span>號電梯</span><span class="elevator-phase" id="lift-phase-${e.id}"></span></div><div class="elevator-main"><strong id="lift-floor-${e.id}"></strong><span id="lift-count-${e.id}"></span></div><div class="capacity-bar"><i id="lift-bar-${e.id}" style="background:${liftColors[e.id]}"></i></div><dl><div class="detail-usage-row"><dt>累計使用量</dt><dd id="lift-score-${e.id}"></dd></div><div><dt>移動距離</dt><dd id="lift-distance-${e.id}"></dd></div><div><dt>最近上下客</dt><dd id="lift-last-stop-${e.id}"></dd></div></dl>`;
    container.append(card);
  });
  const ledger = $('b-floor-ledger');
  for(let floor=12;floor>=1;floor--){
    const row=document.createElement('tr');
    row.innerHTML=`<th scope="row">${floorLabel(floor)}F</th><td id="floor-staying-${floor}">0</td><td id="floor-waiting-${floor}">0</td>`;
    ledger.append(row);
  }
}

function renderFloorLedger(view) {
  for(let floor=1;floor<=12;floor++){
    const record=view.floors[floor];
    text('floor-staying-'+floor,record.staying.length);
    text('floor-waiting-'+floor,record.waiting.length);
  }
  $('building-canvas').setAttribute('aria-label',`t ${view.tick}：左側停留 ${view.staying} 人，中間電梯共 ${view.riding} 人，右側候梯 ${view.waiting} 人；總人數 ${view.people.length} 人。每台電梯車廂顯示載客人數與累計使用量。`);
}

function resizeCanvas(id,height) {
  const canvas = $(id);
  const width = Math.round(canvas.getBoundingClientRect().width);
  if(width < 2) return;
  const h = Math.round(height(width));
  const dpr = Math.min(window.devicePixelRatio||1,2);
  canvas.style.height = h+'px';
  canvas.width = Math.round(width*dpr);canvas.height=Math.round(h*dpr);
  canvas.getContext('2d').setTransform(dpr,0,0,dpr,0,0);
  canvasSize[id]={width,height:h};
}

function resizeCanvases() {
  if(active==='a') {
    resizeCanvas('ecosystem-canvas',w=>Math.max(w<=600?140:0,w*ROWS/COLS));
    resizeCanvas('population-chart',()=>window.innerWidth<=640?110:135);
    drawPopulationChart();
  }else resizeCanvas('building-canvas',w=>window.innerWidth<=640?Math.max(330,w*.77):w*760/1200);
}

function roundRect(ctx,x,y,w,h,r=5) {
  const radius = Math.max(0,Math.min(r,w/2,h/2));
  ctx.beginPath();ctx.roundRect(x,y,w,h,radius);
}

function drawEcosystem(now) {
  const canvas=$('ecosystem-canvas'),size=canvasSize['ecosystem-canvas'];if(!size)return;
  const ctx=canvas.getContext('2d'),w=size.width,h=size.height,cw=w/COLS,ch=h/ROWS;
  ctx.clearRect(0,0,w,h);ctx.fillStyle='#0c1727';ctx.fillRect(0,0,w,h);
  if(options.grid){ctx.strokeStyle='#1b2a3b';ctx.lineWidth=.45;ctx.beginPath();for(let c=1;c<COLS;c++){ctx.moveTo(c*cw,0);ctx.lineTo(c*cw,h);}for(let r=1;r<ROWS;r++){ctx.moveTo(0,r*ch);ctx.lineTo(w,r*ch);}ctx.stroke();}
  const radius=Math.min(cw,ch)*.29;
  ctx.textAlign='center';ctx.textBaseline='middle';
  for(let i=0;i<ecosystem.grid.length;i++) {
    const type=ecosystem.grid[i];if(!type)continue;
    const x=(i%COLS+.5)*cw,y=(Math.floor(i/COLS)+.5)*ch;
    if(options.aSymbols){ctx.font=`600 ${Math.max(6,Math.min(cw,ch)*.92)}px ui-monospace,monospace`;ctx.fillStyle=type===1?palette.green:ecosystem.hunger[i]>=3?'#ffc699':palette.coral;ctx.fillText(type===1?'*':'C',x,y+.3);continue;}
    if(type===1){ctx.fillStyle=ecosystem.breed[i]>=3?'#9bf3bf':palette.green;ctx.beginPath();ctx.moveTo(x,y-radius*1.3);ctx.lineTo(x+radius,y);ctx.lineTo(x,y+radius*1.3);ctx.lineTo(x-radius,y);ctx.closePath();ctx.fill();}
    else{ctx.fillStyle=palette.coral;ctx.beginPath();ctx.arc(x,y,radius*1.08,0,Math.PI*2);ctx.fill();if(ecosystem.hunger[i]>=3){ctx.strokeStyle='#ffcb96';ctx.lineWidth=.65;ctx.beginPath();ctx.arc(x,y,radius*1.55,0,Math.PI*2);ctx.stroke();}if(cw>10){ctx.fillStyle='#5c3032';ctx.beginPath();ctx.arc(x+radius*.38,y-radius*.25,.6,0,Math.PI*2);ctx.fill();}}
  }
  const flashProgress=lastATickTime?Math.min((now-lastATickTime)/Math.min(450,1000/speed.a),1):1;
  if(flashProgress<1&&!reduceMotion){ctx.lineWidth=.8;for(const flash of ecosystem.flashes){if(flash.kind==='add')continue;const x=(flash.index%COLS+.5)*cw,y=(Math.floor(flash.index/COLS)+.5)*ch;ctx.strokeStyle=flash.kind==='eat'?`rgba(255,183,116,${(1-flashProgress)*.55})`:flash.kind==='death'?`rgba(176,193,213,${(1-flashProgress)*.35})`:`rgba(130,242,189,${(1-flashProgress)*.5})`;ctx.beginPath();ctx.arc(x,y,radius*(1.3+flashProgress),0,Math.PI*2);ctx.stroke();}}
  if(hoverCell!==null){const x=hoverCell%COLS*cw,y=Math.floor(hoverCell/COLS)*ch;ctx.strokeStyle='#e7f9f2';ctx.lineWidth=1;ctx.strokeRect(x+.5,y+.5,cw-1,ch-1);}
}

function drawPopulationChart() {
  if(active!=='a')return;
  const size=canvasSize['population-chart'];if(!size)return;
  const ctx=$('population-chart').getContext('2d'),w=size.width,h=size.height;
  ctx.clearRect(0,0,w,h);
  const data=ecosystem.history,left=33,right=8,top=9,bottom=20,plotW=w-left-right,plotH=h-top-bottom;
  const highest=Math.max(20,...data.map(d=>Math.max(d.producers,d.consumers)));
  const maxY=Math.ceil(highest/200)*200;
  ctx.font='10px ui-sans-serif,system-ui';ctx.textAlign='right';ctx.textBaseline='middle';
  for(let i=0;i<3;i++){const val=maxY*i/2,y=top+plotH-val/maxY*plotH;ctx.strokeStyle='#edf1f5';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(left,y);ctx.lineTo(w-right,y);ctx.stroke();ctx.fillStyle='#9cabb6';ctx.fillText(val>=1000?(val/1000).toFixed(1)+'k':String(val),left-8,y);}
  const minX=data[0]?.tick||0,maxX=Math.max(minX+24,data[data.length-1]?.tick||0);
  for(const [key,color] of [['producers','#41ad85'],['consumers','#eb8a78']]) {
    const pts=data.map(d=>({x:left+(d.tick-minX)/(maxX-minX)*plotW,y:top+plotH-d[key]/maxY*plotH}));
    if(!pts.length)continue;
    const gradient=ctx.createLinearGradient(0,top,0,top+plotH);gradient.addColorStop(0,key==='producers'?'#41ad851c':'#eb8a7818');gradient.addColorStop(1,'#ffffff00');
    ctx.beginPath();ctx.moveTo(pts[0].x,top+plotH);for(const p of pts)ctx.lineTo(p.x,p.y);ctx.lineTo(pts[pts.length-1].x,top+plotH);ctx.closePath();ctx.fillStyle=gradient;ctx.fill();
    ctx.beginPath();pts.forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));ctx.strokeStyle=color;ctx.lineWidth=1.8;ctx.lineJoin='round';ctx.stroke();
    const last=pts[pts.length-1];ctx.beginPath();ctx.arc(last.x,last.y,2.5,0,Math.PI*2);ctx.fillStyle=color;ctx.fill();
  }
  ctx.fillStyle='#9aa8b4';ctx.font='10px ui-sans-serif,system-ui';ctx.textAlign='left';ctx.fillText('t '+minX,left,h-5);ctx.textAlign='right';ctx.fillText('t '+maxX,w-right,h-5);
  text('a-chart-range','t = '+ecosystem.tick);
}

function liftPosition(e) {return (typeof e.phase==='number'?e.phase===1:e.phase==='moving')?e.fromFloor+(e.toFloor-e.fromFloor)*e.moveProgress:e.floor;}

function buildingGeometry(w,h) {
  const compact=w<620;
  const top=compact?24:29,bottom=10;
  return {compact,top,bottom,row:(h-top-bottom)/12,labelW:w*.075,stayX:w*.08,stayW:w*.245,shaftsX:w*.34,laneW:w*.105,waitX:w*.675,waitW:w*.315};
}

function drawFloorPeople(ctx,people,x,width,y,rowHeight,staying,floor,compact) {
  const color=staying?'#93bdd9':palette.amber;
  const badgeWidth=compact?29:37;
  const badgeX=x+width-badgeWidth-2;
  ctx.fillStyle=people.length ? (staying?'#29445b':'#4b402b'):'#1a2b3d';
  roundRect(ctx,badgeX,y-9,badgeWidth,18,4);ctx.fill();
  ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle=people.length?color:'#557086';
  ctx.font=`500 ${compact?10:11}px ui-sans-serif,system-ui`;
  ctx.fillText(people.length+'人',badgeX+badgeWidth/2,y);
  if(!people.length)return;
  const slot=compact?13:17;
  const cols=Math.max(1,Math.floor((width-badgeWidth-10)/slot));
  const rows=rowHeight>=37?2:1;
  const capacity=cols*rows;
  const overflow=people.length>capacity;
  const count=overflow?Math.max(0,capacity-Math.min(cols,3)):people.length;
  const actualRows=count>cols?2:1;
  for(let j=0;j<count;j++){
    const person=people[j],px=x+5+(j%cols)*slot;
    const py=y+(actualRows===1?0:(Math.floor(j/cols)===0?-rowHeight*.225:rowHeight*.225));
    if(options.bSymbols){ctx.font=`500 ${compact?11:13}px ui-monospace,monospace`;ctx.fillStyle=color;ctx.textAlign='center';ctx.fillText(floorLabel(staying?floor:person.destination),px+3,py);}
    else{ctx.fillStyle=color;ctx.beginPath();ctx.arc(px+3,py-5.5,2.2,0,Math.PI*2);ctx.fill();roundRect(ctx,px-.8,py-1.7,7.6,9,2);ctx.fill();if(!staying){ctx.fillStyle='#18283b';ctx.font='650 8px ui-monospace,monospace';ctx.textAlign='center';ctx.fillText(floorLabel(person.destination),px+3,py+2.7);}}
  }
  if(overflow){
    const index=count,px=x+4+(index%cols)*slot;
    const py=y+(rows===1?0:(Math.floor(index/cols)===0?-rowHeight*.225:rowHeight*.225));
    ctx.fillStyle=color;ctx.font=`500 ${compact?9:11}px ui-sans-serif,system-ui`;ctx.textAlign='left';ctx.fillText('+'+(people.length-count),px,py);
  }
}

function drawBuilding(now) {
  const size=canvasSize['building-canvas'];if(!size)return;
  const view=buildingView;
  const ctx=$('building-canvas').getContext('2d'),w=size.width,h=size.height;
  const g=buildingGeometry(w,h),floorY=f=>g.top+(12-f+.5)*g.row;
  ctx.clearRect(0,0,w,h);ctx.fillStyle='#111e31';ctx.fillRect(0,0,w,h);
  ctx.textBaseline='middle';
  for(let f=12;f>=1;f--){
    const y=floorY(f),floor=view.floors[f];
    if(f===1){ctx.fillStyle='#1a2c40';roundRect(ctx,0,y-g.row/2,w,g.row,4);ctx.fill();}
    ctx.strokeStyle='#233449';ctx.lineWidth=.7;ctx.beginPath();ctx.moveTo(0,y+g.row/2);ctx.lineTo(w,y+g.row/2);ctx.stroke();
    ctx.fillStyle=f===1?'#a2c5e8':'#8fa9c2';ctx.font=`500 ${g.compact?11:13}px ui-monospace,monospace`;ctx.textAlign='left';ctx.fillText(floorLabel(f)+'F',6,y);
    drawFloorPeople(ctx,floor.staying,g.stayX,g.stayW,y,g.row,true,f,g.compact);
    drawFloorPeople(ctx,floor.waiting,g.waitX,g.waitW,y,g.row,false,f,g.compact);
  }
  for(const e of view.elevators){
    const color=liftColors[e.id],laneX=g.shaftsX+e.id*g.laneW,laneW=g.laneW*.87;
    ctx.fillStyle='#0c1727';roundRect(ctx,laneX,g.top,laneW,h-g.top-g.bottom,5);ctx.fill();
    ctx.strokeStyle='#273b53';ctx.lineWidth=.7;ctx.beginPath();ctx.moveTo(laneX+laneW*.15,g.top);ctx.lineTo(laneX+laneW*.15,h-g.bottom);ctx.moveTo(laneX+laneW*.85,g.top);ctx.lineTo(laneX+laneW*.85,h-g.bottom);ctx.stroke();
    ctx.fillStyle=color;ctx.font=`500 ${g.compact?10:12}px ui-sans-serif,system-ui`;ctx.textAlign='center';ctx.fillText((e.id+1)+' 號',laneX+laneW/2,g.top/2);
    // Position and all population counts are from the same completed tick.
    const position=liftPosition(e),y=floorY(position),cabinH=Math.min(g.row*.84,42),cabinX=laneX+2,cabinW=laneW-4;
    ctx.strokeStyle=color+'50';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(laneX+laneW/2,g.top);ctx.lineTo(laneX+laneW/2,y-cabinH/2);ctx.stroke();
    ctx.fillStyle=e.phase==='doors'?color+'25':'#233a50';roundRect(ctx,cabinX,y-cabinH/2,cabinW,cabinH,4);ctx.fill();ctx.strokeStyle=color;ctx.lineWidth=1.2;ctx.stroke();
    if(e.phase==='doors'){const gap=cabinW*.7;ctx.fillStyle='#122638';ctx.fillRect(laneX+laneW/2-gap/2,y-cabinH/2+2,gap,cabinH-4);ctx.fillStyle=color;ctx.fillRect(cabinX,y-cabinH/2+3,2,cabinH-6);ctx.fillRect(cabinX+cabinW-2,y-cabinH/2+3,2,cabinH-6);}
    const countLabel=options.bSymbols?(e.passengers.length===10?'A':String(e.passengers.length)):e.passengers.length+'人';
    ctx.fillStyle=color;ctx.font=`600 ${g.compact?13:17}px ui-sans-serif,system-ui`;ctx.textAlign='center';ctx.fillText(countLabel,laneX+laneW/2,y-(cabinH>=30?5:3));
    const usageLabel=(g.compact?'量 ':'使用量 ')+format(e.usage);
    ctx.fillStyle='#c0d1e1';ctx.font=`${g.compact?8:10}px ui-sans-serif,system-ui`;ctx.fillText(usageLabel,laneX+laneW/2,y+cabinH*.27,Math.max(20,cabinW-5));
    if(!g.compact){ctx.font='8px ui-sans-serif,system-ui';ctx.fillStyle=color+'aa';ctx.textAlign='right';ctx.fillText(e.direction>0?'▲':e.direction<0?'▼':'·',cabinX+cabinW-4,y-cabinH*.29);}
    if(e.target&&e.target!==e.floor){const targetY=floorY(e.target);ctx.strokeStyle=color+'55';ctx.lineWidth=.8;ctx.setLineDash([2,3]);ctx.beginPath();ctx.moveTo(laneX+laneW+3,y);ctx.lineTo(laneX+laneW+3,targetY);ctx.stroke();ctx.setLineDash([]);ctx.fillStyle=color+'99';ctx.beginPath();ctx.arc(laneX+laneW+3,targetY,2,0,Math.PI*2);ctx.fill();}
  }
  ctx.textAlign='left';
}

function drawActive(now){if(active==='a')drawEcosystem(now);else drawBuilding(now);}
function frame(now){
  if(!document.hidden&&now-lastFrameTime>=1000/30){
    lastFrameTime=now;
    if(playing[active]&&!$('rules-dialog').open&&now-lastTickTime>=1000/speed[active]){advance(active);lastTickTime=now;}
    drawActive(now);
  }
  requestAnimationFrame(frame);
}

function addA(type,count,row=null,col=null){
  const added=addOrganisms(ecosystem,type,count,row,col);
  refreshMetrics('a');drawEcosystem(performance.now());
  if(!added)toast('目前沒有空格可以加入生物。',true);
  else if(count>1)toast('已加入 '+added+' 隻'+(type===1?'生產者':'消費者')+'。');
}

function addB(floor,destination=null) {
  if(destination===floor){text('b-input-note','出發樓層與目的樓層必須不同。');$('b-input-note').classList.add('error');toast('出發與目的樓層不可相同。',true);return;}
  const success=addPassenger(building,floor,destination);
  if(!success){toast('大樓已達 150 人上限，請稍候或移除乘客。',true);return;}
  $('b-input-note').classList.remove('error');text('b-input-note','也可以按 1–9、A、B、C，加入對應樓層。');
  refreshMetrics('b');drawBuilding(performance.now());
  const person=getBuildingSnapshot(building).people.at(-1);toast(floorLabel(floor)+'F 已新增乘客，前往 '+floorLabel(person.destination)+'F。');
}

function showRules(project){
  rulesProject=active;wasPlayingBeforeRules=playing[active];setPlayback(active,false);
  $('rules-dialog').showModal();
  const sections=$('rules-dialog').querySelectorAll('.dialog-body>section');
  if(project==='b')sections[1].scrollIntoView({block:'start'});else $('rules-dialog').scrollTop=0;
}

function handleKeyboard(event){
  if($('rules-dialog').open||/INPUT|SELECT|TEXTAREA/.test(document.activeElement?.tagName||'')||event.ctrlKey||event.metaKey||event.altKey)return;
  if(event.code==='Space'&&document.activeElement?.tagName==='BUTTON')return;
  if(event.code==='Space'){event.preventDefault();setPlayback(active,!playing[active]);return;}
  if(event.key==='ArrowRight'){event.preventDefault();setPlayback(active,false);advance(active);return;}
  if(active==='b'){
    const key=event.key.toUpperCase();
    if(/^[1-9ABC]$/.test(key)){event.preventDefault();addB(/[ABC]/.test(key)?key.charCodeAt(0)-55:Number(key));}
    else if(key==='R'){recallElevators(building);refreshMetrics('b');toast('三台電梯已回到 1F，車內乘客保留。');}
    else if(key==='-'||key==='_'){const removed=removePassenger(building);refreshMetrics('b');toast(removed?'已移除 1 位乘客。':'大樓內目前沒有乘客。');}
  }
}

for(const project of ['a','b']) {
  $('tab-'+project).addEventListener('click',()=>selectProject(project));
  $('tab-'+project).addEventListener('keydown',e=>{if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();const other=project==='a'?'b':'a';selectProject(other);$('tab-'+other).focus();}});
  $(project+'-play').addEventListener('click',()=>setPlayback(project,!playing[project]));
  $(project+'-step').addEventListener('click',()=>{setPlayback(project,false);advance(project);drawActive(performance.now());});
  $(project+'-speed').addEventListener('input',e=>{speed[project]=Number(e.target.value);text(project+'-speed-label',speed[project]+' 單位／秒');lastTickTime=performance.now();});
}
$('a-reset').addEventListener('click',()=>{if(resetA())toast('已依目前設定重建生態系。');});
$('a-apply').addEventListener('click',()=>{if(resetA())toast('已套用初始族群。');});
$('b-reset').addEventListener('click',()=>{resetB();toast('已重新建立大樓情境。');});
$('b-scenario').addEventListener('change',resetB);
$('b-auto').addEventListener('change',e=>{building.autoArrivals=e.target.checked;setAutoArrivals(e.target.checked);toast(e.target.checked?'已恢復一樓自動人流。':'已停止新增人流，現有乘客繼續活動。');});
document.querySelectorAll('[data-preset]').forEach(button=>button.addEventListener('click',()=>{
  const counts=presets[button.dataset.preset];$('initial-producers').value=counts[0];$('initial-consumers').value=counts[1];
  document.querySelectorAll('[data-preset]').forEach(b=>b.classList.toggle('active',b===button));
  resetA();setPlayback('a',true);toast('已切換為「'+button.textContent+'」。');
}));
for(const id of ['initial-producers','initial-consumers'])$(id).addEventListener('input',()=>document.querySelectorAll('[data-preset]').forEach(b=>b.classList.remove('active')));
$('a-add-producer').addEventListener('click',()=>addA(1,20));$('a-add-consumer').addEventListener('click',()=>addA(2,10));
for(const [id,key] of [['a-grid','grid'],['a-symbols','aSymbols'],['b-symbols','bSymbols']])$(id).addEventListener('click',()=>{options[key]=!options[key];$(id).setAttribute('aria-pressed',String(options[key]));drawActive(performance.now());});
$('ecosystem-canvas').addEventListener('click',event=>{const rect=event.currentTarget.getBoundingClientRect();const col=Math.min(COLS-1,Math.max(0,Math.floor((event.clientX-rect.left)/rect.width*COLS)));const row=Math.min(ROWS-1,Math.max(0,Math.floor((event.clientY-rect.top)/rect.height*ROWS)));addA(Number($('a-paint-type').value),1,row,col);});
$('ecosystem-canvas').addEventListener('pointermove',event=>{
  if(event.pointerType==='touch')return;
  const rect=event.currentTarget.getBoundingClientRect();const x=event.clientX-rect.left,y=event.clientY-rect.top;
  const col=Math.min(COLS-1,Math.max(0,Math.floor(x/rect.width*COLS))),row=Math.min(ROWS-1,Math.max(0,Math.floor(y/rect.height*ROWS)));hoverCell=row*COLS+col;
  const type=ecosystem.grid[hoverCell],tip=$('a-tooltip');tip.textContent=type===1?'生產者 · 年齡 '+ecosystem.age[hoverCell]+' · 繁殖計時 '+ecosystem.breed[hoverCell]+'/4':type===2?'消費者 · 年齡 '+ecosystem.age[hoverCell]+' · 飢餓 '+ecosystem.hunger[hoverCell]+'/4':'空格 ('+(row+1)+', '+(col+1)+')';tip.style.left=Math.min(Math.max(6,x+12),Math.max(6,rect.width-220))+'px';tip.style.top=Math.max(6,y-35)+'px';tip.hidden=false;
});
$('ecosystem-canvas').addEventListener('pointerleave',()=>{hoverCell=null;$('a-tooltip').hidden=true;});
$('building-canvas').addEventListener('click',event=>{const rect=event.currentTarget.getBoundingClientRect(),g=buildingGeometry(rect.width,rect.height);const y=event.clientY-rect.top,x=event.clientX-rect.left;if(x<g.waitX||y<g.top||y>rect.height-g.bottom)return;const floor=12-Math.floor((y-g.top)/g.row);if(floor>=1&&floor<=12)addB(floor);});
for(let f=1;f<=12;f++){for(const id of ['b-origin','b-destination']){const option=document.createElement('option');option.value=f;option.textContent=floorLabel(f)+'F';$(id).append(option);}}
$('b-add').addEventListener('click',()=>addB(Number($('b-origin').value),$('b-destination').value==='random'?null:Number($('b-destination').value)));
$('b-remove').addEventListener('click',()=>{const removed=removePassenger(building);refreshMetrics('b');drawBuilding(performance.now());toast(removed?'已移除 1 位乘客。':'大樓內目前沒有乘客。');});
$('b-recall').addEventListener('click',()=>{recallElevators(building);refreshMetrics('b');drawBuilding(performance.now());toast('三台電梯已回到 1F，車內乘客保留。');});
document.querySelectorAll('[data-open-rules]').forEach(b=>b.addEventListener('click',()=>showRules(b.dataset.openRules)));
$('rules-footer').addEventListener('click',()=>showRules(active));$('rules-close').addEventListener('click',()=>$('rules-dialog').close());
$('rules-dialog').addEventListener('click',e=>{if(e.target===$('rules-dialog')){const r=e.target.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)e.target.close();}});
$('rules-dialog').addEventListener('close',()=>{if(wasPlayingBeforeRules&&rulesProject)setPlayback(rulesProject,true);rulesProject=null;});
$('fullscreen').addEventListener('click',async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen();}catch{toast('目前瀏覽器未提供全螢幕，您仍可放大視窗展示。');}});
document.addEventListener('keydown',handleKeyboard);
document.addEventListener('visibilitychange',()=>{lastTickTime=performance.now();});
window.addEventListener('hashchange',()=>selectProject(location.hash==='#project-b'?'b':'a',false));
let resizeTimer;window.addEventListener('resize',()=>{clearTimeout(resizeTimer);resizeTimer=setTimeout(()=>{resizeCanvases();drawActive(performance.now());},80);});

$('initial-producers').value=400;$('initial-consumers').value=140;

document.querySelectorAll('button,input,select').forEach(element=>element.disabled=true);
document.querySelector('.intro-text').textContent='正在載入 C++ 模擬核心，請稍候。';
loadSimulationCore().then(()=>{
  ecosystem=createEcosystem({producers:400,consumers:140,seed:2026});
  building=createBuilding({seed:1208,scenario:'showcase'});
  initializeElevatorDetails();
  building.autoArrivals=$('b-auto').checked;setAutoArrivals(building.autoArrivals);
  document.querySelectorAll('button,input,select').forEach(element=>element.disabled=false);
  document.querySelector('.intro-text').textContent='按下開始，觀察生命與人流。也可以慢下來，看清楚每一步。';
  setPlayback('a',true);setPlayback('b',true);selectProject(active,false);requestAnimationFrame(frame);
}).catch(error=>{
  console.error(error);
  const banner=document.createElement('div');banner.className='toast error';banner.textContent='無法載入 C++ 模擬核心，請重新整理頁面。';document.body.append(banner);
});
