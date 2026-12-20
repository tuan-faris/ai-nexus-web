(() => {
  'use strict';
  const $=id=>document.getElementById(id),svg=$('market-chart'),stage=$('chart-stage');
  const adapter=window.NexusTradeData,esc=adapter.esc;
  let current=null,positions=[],bars=[],sourceRows=[],selected=-1,tf='H1',showLevels=true,count=80,end=0,geo=null,drag=null,priceLabel='BID PRICE',selectedKey=null;
  let lastHeight=0;
  let rangeDays=7,showEMA=false,hasWeek=false;
  const updateHint=()=>{$('chart-hint').textContent=(hasWeek?'Last '+rangeDays+' day'+(rangeDays===1?'':'s'):'Limited source history')+' · '+tf+' · Scroll to zoom · Drag to pan';};
  function fitRange(){const last=bars.at(-1);count=last?Math.max(1,bars.filter(b=>b.t>last.t-rangeDays*86400).length):0;end=bars.length;}
  const price=n=>Number.isFinite(n)?n.toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2}):'—';
  const color={entry:'#8ab7ff',tp:'#6be6cb',sl:'#de8994',current:'#d6e4ed'};
  const post=data=>{if(window.parent!==window)window.parent.postMessage(data,location.origin);};
  function notifyHeight(){if($('terminal').classList.contains('expanded'))return;const height=Math.ceil(document.body.getBoundingClientRect().height)+2;if(height!==lastHeight){lastHeight=height;post({type:'nexus-trade-map-height',height});}}
  function time(index){return bars[index]?new Date(bars[index].t*1000).toLocaleTimeString('en-GB',{timeZone:'Asia/Kuala_Lumpur',day:'2-digit',month:'short',hour:'2-digit',minute:'2-digit'}):'—';}
  function sourceTime(value){return value?new Date(value*1000).toLocaleString('en-GB',{timeZone:'Asia/Kuala_Lumpur',day:'2-digit',month:'short',day:'2-digit',month:'short',hour:'2-digit',minute:'2-digit'})+' MYT':'Not supplied';}
  function mapEntryTimes(){positions.forEach(p=>p.bar=adapter.locate(p,bars,tf));}
  function focusPosition(index){if(!positions[index])return;selected=index;selectedKey=positions[index].key;renderDetails();draw();}
  function renderDetails(){
    const p=positions[selected];
    document.querySelectorAll('.position-count').forEach(n=>n.textContent=String(positions.length));
    if(!positions.length){$('positions').innerHTML='<tr><td colspan="8" class="positions-empty">No Gold positions to display.</td></tr>';notifyHeight();return;}
    $('positions').innerHTML=positions.map((pos,i)=>{const cp=pos.current??current,delta=cp===null?null:(cp-pos.entry)*(pos.side==='BUY'?1:-1);return `<tr data-position="${i}" class="${i===selected?'selected':''}" tabindex="0" aria-selected="${i===selected}"><td>${pos.id}</td><td><span class="side-${pos.side.toLowerCase()}">${pos.side}</span><span class="lot">${pos.lots.toFixed(2)}</span></td><td>${price(pos.entry)}</td><td>${price(cp)}</td><td class="td-sl">${price(pos.sl)}</td><td class="td-tp">${price(pos.tp)}</td><td style="color:${delta===null?'inherit':delta>=0?'var(--mint)':'var(--red)'}">${delta===null?'—':(delta>=0?'+':'')+price(delta)}</td><td><button data-pick="${i}" class="row-target">${i===selected?'◎ HIGHLIGHTED':'ON CHART'}</button></td></tr>`;}).join('');
    document.querySelectorAll('[data-pick]').forEach(b=>b.onclick=e=>{e.stopPropagation();focusPosition(Number(b.dataset.pick));});
    document.querySelectorAll('[data-position]').forEach(r=>{r.onclick=()=>focusPosition(Number(r.dataset.position));r.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();focusPosition(Number(r.dataset.position));}};});
    
    notifyHeight();
  }
  function draw(){
    if(!bars.length){geo=null;svg.setAttribute('viewBox','0 0 700 440');svg.innerHTML='<text class="map-empty" x="350" y="210" text-anchor="middle">Waiting for source candle history</text>';return;}
    const w=Math.max(260,stage.clientWidth),h=stage.clientHeight,axis=w<550?64:82,left=w<550?9:19,right=w-axis,top=23,bottom=h-43,plotH=bottom-top;
    const view=bars.slice(Math.max(0,Math.round(end-count)),Math.round(end)),step=(right-left)/(count+22),firstIndex=Math.max(0,Math.round(end-count));
    const active=positions;
    const levels=active.flatMap(p=>[p.entry,...(showLevels?[p.tp,p.sl]:[])]).filter(v=>Number.isFinite(v)&&v>0);
    const allValues=[...view.flatMap(b=>[b.h,b.l]),current,...levels];
    const low=Math.min(...allValues),high=Math.max(...allValues),pad=Math.max(1.8,(high-low)*.11),min=low-pad,max=high+pad;
    const y=v=>top+(max-v)/(max-min)*plotH,x=index=>left+(index-firstIndex+.5)*step;
    const p=positions[selected],entryX=p&&p.bar!==null?Math.max(left+12,Math.min(right-85,x(p.bar))):left+12,futureX=right-18;
    geo={w,h,left,right,top,bottom,y,x,step,firstIndex,min,max,view};
    svg.setAttribute('viewBox',`0 0 ${w} ${h}`);
    let out=`<defs><linearGradient id="reward" x2="0" y2="1"><stop stop-color="#6be6cb" stop-opacity=".07"/><stop offset="1" stop-color="#6be6cb" stop-opacity=".018"/></linearGradient><linearGradient id="risk" x2="0" y2="1"><stop stop-color="#de8994" stop-opacity=".018"/><stop offset="1" stop-color="#de8994" stop-opacity=".07"/></linearGradient><clipPath id="plot-clip"><rect x="${left}" y="${top}" width="${right-left}" height="${plotH}"/></clipPath></defs>`;
    out+=`<path d="M${right} 0v${h}" stroke="#ffffff0b"/><path d="M0 ${bottom+10}h${w}" stroke="#ffffff0b"/>`;
    for(let i=0;i<=7;i++){const cy=top+i*plotH/7,value=max-i*(max-min)/7;out+=`<path d="M${left} ${cy}H${right}" stroke="#ffffff05"/><text x="${right+11}" y="${cy+3}" fill="#52697c" font-size="${w<550?8:9}">${price(value)}</text>`;}
    for(let i=0;i<7;i++){const index=firstIndex+Math.round((view.length-1)*i/6),cx=x(index);out+=`<path d="M${cx} ${top}V${bottom+10}" stroke="#ffffff04"/><text x="${cx-12}" y="${h-12}" fill="#52697c" font-size="8">${time(index)}</text>`;}
    out+='<g clip-path="url(#plot-clip)">';
    const volumeMax=Math.max(1,...view.map(b=>b.v)),volumeH=31;
    view.forEach(b=>{const cx=x(b.index),bull=b.c>=b.o,c=bull?'#6ecab2':'#b77986',bw=Math.max(1.2,Math.min(7,step*.6));out+=`<rect x="${cx-bw/2}" y="${bottom-b.v/volumeMax*volumeH}" width="${bw}" height="${b.v/volumeMax*volumeH}" fill="${c}" opacity=".08"/><path d="M${cx} ${y(b.h)}V${y(b.l)}" stroke="${c}" stroke-width=".85"/><rect x="${cx-bw/2}" y="${Math.min(y(b.o),y(b.c))}" width="${bw}" height="${Math.max(1.1,Math.abs(y(b.o)-y(b.c)))}" rx=".5" fill="${c}"/>`;});
    if(showEMA)for(const [period,c] of [[20,'#e8bd78'],[50,'#b79bea']]){const values=adapter.ema(bars,period);let started=false;const path=view.map(b=>{const v=values[b.index];if(v===null)return '';const part=`${started?'L':'M'}${x(b.index).toFixed(2)} ${y(v).toFixed(2)}`;started=true;return part;}).join(' ');out+=`<path data-indicator="ema${period}" d="${path}" fill="none" stroke="${c}" stroke-width="1.4" opacity=".9"><title>EMA ${period} · historical close prices</title></path>`;}
    out+='</g>';
    const badges=[];
    active.forEach(pos=>{
      const index=positions.indexOf(pos),isSelected=index===selected,cx=Math.max(left+10,Math.min(right-22,x(pos.bar))),opacity=isSelected?1:.52;
      const kinds=['entry',...(showLevels?['tp','sl']:[])].filter(k=>Number.isFinite(pos[k])&&pos[k]>0);
      kinds.forEach(kind=>{const value=pos[kind],cy=y(value),c=color[kind];const isEntry=kind==='entry';
        out+=`<g opacity="${opacity}" data-select="${index}" data-level="${kind}"><title>${pos.id} · ${pos.side} ${pos.lots.toFixed(2)} · ${kind.toUpperCase()} ${price(value)}</title><path d="M${left} ${cy}H${right}" stroke="${c}" stroke-width="${isSelected?1:.7}" stroke-dasharray="${isEntry?'6 4':'3 6'}" opacity="${isEntry?.8:.6}"/>`;
        if(isSelected){const short=w<650,label=isEntry?`${pos.side} ${pos.lots.toFixed(2)} · ENTRY ${pos.label}`:kind==='tp'?`TAKE PROFIT · ${pos.label}`:`STOP LOSS · ${pos.label}`,tagW=short?145:168,tagX=Math.min(left+14,right-tagW-8);out+=`<rect x="${tagX}" y="${cy-10}" width="${tagW}" height="20" rx="4" fill="#0d1b26" stroke="${c}" stroke-opacity=".35"/><circle cx="${tagX+10}" cy="${cy}" r="2.3" fill="${c}"/><text x="${tagX+19}" y="${cy+3}" font-size="${short?7:8}" fill="${c}" letter-spacing=".35">${label}</text>`;}
        out+='</g>';if(isSelected)badges.push({value,y:cy,color:c,kind,index,selected:isSelected});
      });
      if(pos.bar!==null&&pos.bar>=firstIndex&&pos.bar<end){
      const cy=y(pos.entry),buy=pos.side==='BUY';
      out+=`<g data-select="${index}"><path d="M${cx} ${cy}v${buy?24:-24}" stroke="${color.entry}" stroke-dasharray="2 3" opacity=".6"/><path d="${buy?`M${cx} ${cy+4}l-4 7h8z`:`M${cx} ${cy-4}l-4-7h8z`}" fill="${color.entry}"/><rect x="${cx-14}" y="${buy?cy+23:cy-39}" width="28" height="16" rx="4" fill="#182b3c" stroke="#8ab7ff60"/><text x="${cx}" y="${buy?cy+34:cy-28}" text-anchor="middle" fill="#a7c9ff" font-size="8">${pos.label}</text></g>`;
      }
    });
    if(selected<0){
      for(const kind of ['entry',...(showLevels?['tp','sl']:[])]){
        const items=positions.filter(pos=>Number.isFinite(pos[kind])&&pos[kind]>0).map(pos=>({value:pos[kind],y:y(pos[kind]),pos})).sort((a,b)=>a.y-b.y);
        const groups=[];for(const item of items){const group=groups.at(-1);if(group&&item.y-group.lastY<Math.max(18,plotH/Math.max(2,Math.floor(plotH/22/(showLevels?3:1))))){group.items.push(item);group.lastY=item.y;}else groups.push({items:[item],lastY:item.y});}
        for(const group of groups){const item=group.items[0];badges.push({value:item.value,y:item.y,color:color[kind],kind,selected:false,label:group.items.length>1?`${kind==='entry'?'ENTRY':kind.toUpperCase()} ×${group.items.length}`:null});}
      }
    }
    const currentY=y(current),last=bars.at(-1),lastX=x(last.index);
    out+=`<path d="M${left} ${currentY}H${right}" stroke="#d6e4ed" stroke-dasharray="2 4" stroke-opacity=".55"/><text x="${right-(w<550?73:105)}" y="${currentY-7}" fill="#a1b6c5" font-size="7" letter-spacing=".7">${priceLabel}</text>`;
    if(lastX<right&&lastX>left)out+=`<circle class="pulse-point" cx="${lastX}" cy="${currentY}" r="3" fill="#b4f4df"/>`;
    badges.push({value:current,y:currentY,color:color.current,kind:'current',selected:true});
    badges.sort((a,b)=>a.y-b.y);let lastLabelY=-100;badges.forEach(b=>{b.labelY=Math.max(top+6,b.y,lastLabelY+20);lastLabelY=b.labelY;});
    if(badges.length&&badges.at(-1).labelY>bottom){const overflow=badges.at(-1).labelY-bottom;badges.forEach(b=>b.labelY-=overflow);}
    badges.forEach(b=>{const c=b.color,alpha=b.selected?1:.55;out+=`<g opacity="${alpha}"><path d="M${right-5} ${b.y}L${right+3} ${b.labelY}" stroke="${c}" stroke-opacity=".6"/><rect x="${right+3}" y="${b.labelY-10}" width="${axis-7}" height="20" rx="3" fill="${b.kind==='current'?'#b9cbd7':b.kind==='tp'?'#13382f':b.kind==='sl'?'#39232e':'#1c3046'}" stroke="${c}" stroke-opacity=".35"/><text x="${right+axis/2}" y="${b.labelY+3}" text-anchor="middle" font-size="${w<550?8:9}" fill="${b.kind==='current'?'#122331':c}">${b.label||price(b.value)}</text></g>`;});
    out+=`<g id="crosshair" visibility="hidden" pointer-events="none"><path id="cross-x" stroke="#a0bbce" stroke-opacity=".24" stroke-dasharray="3 5"/><path id="cross-y" stroke="#a0bbce" stroke-opacity=".24" stroke-dasharray="3 5"/><circle id="cross-point" r="3" stroke="#b1cbdf" fill="#0a1119"/></g>`;
    svg.innerHTML=out;
    svg.querySelectorAll('[data-select]').forEach(el=>el.onclick=e=>{if(drag?.moved)return;e.stopPropagation();focusPosition(Number(el.dataset.select));});
    updateOHLC(last);
  }
  function updateOHLC(b){if(!b)return;for(const key of ['o','h','l','c'])$('ohlc-'+key).textContent=price(b[key]);}
  stage.addEventListener('pointermove',e=>{
    if(!geo)return;
    const box=stage.getBoundingClientRect(),mx=e.clientX-box.left,my=e.clientY-box.top;
    if(drag&&e.buttons){const delta=(e.clientX-drag.x)/geo.step;if(Math.abs(delta)>1)drag.moved=true;end=Math.max(count,Math.min(bars.length,drag.end-delta));draw();return;}
    if(mx<geo.left||mx>geo.right||my<geo.top||my>geo.bottom){$('crosshair')?.setAttribute('visibility','hidden');$('crosshair-readout').hidden=true;return;}
    const index=Math.max(0,Math.min(bars.length-1,Math.round((mx-geo.left)/geo.step+geo.firstIndex-.5))),b=bars[index],cx=geo.x(index),value=geo.max-(my-geo.top)/(geo.bottom-geo.top)*(geo.max-geo.min);
    $('crosshair').setAttribute('visibility','visible');$('cross-x').setAttribute('d',`M${cx} ${geo.top}V${geo.bottom+9}`);$('cross-y').setAttribute('d',`M${geo.left} ${my}H${geo.right}`);$('cross-point').setAttribute('cx',cx);$('cross-point').setAttribute('cy',geo.y(b.c));
    $('crosshair-readout').textContent=`${time(index)} · ${price(value)} USD/oz`;$('crosshair-readout').hidden=false;updateOHLC(b);
  });
  stage.addEventListener('pointerleave',()=>{$('crosshair')?.setAttribute('visibility','hidden');$('crosshair-readout').hidden=true;updateOHLC(bars.at(-1));});
  stage.addEventListener('pointerdown',e=>{if(e.target.closest('[data-select]')||e.target.closest('button'))return;drag={x:e.clientX,end,moved:false};stage.setPointerCapture(e.pointerId);});
  stage.addEventListener('pointerup',()=>{drag=null;});stage.addEventListener('pointercancel',()=>{drag=null;});
  function zoom(direction){count=Math.max(Math.min(12,bars.length),Math.min(bars.length,count+direction*10));end=Math.max(count,Math.min(bars.length,end));draw();}
  stage.addEventListener('wheel',e=>{e.preventDefault();zoom(e.deltaY>0?1:-1);},{passive:false});
  const reset=()=>{fitRange();draw();};
  $('zoom-in').onclick=()=>zoom(-1);$('zoom-out').onclick=()=>zoom(1);$('reset-chart').onclick=reset;$('fit').onclick=reset;
  $('history-range').onchange=e=>{rangeDays=Number(e.target.value);fitRange();updateHint();draw();};
  $('ema-toggle').onclick=()=>{showEMA=!showEMA;$('ema-toggle').classList.toggle('active',showEMA);$('ema-toggle').setAttribute('aria-pressed',String(showEMA));draw();};
  $('levels').onclick=()=>{showLevels=!showLevels;$('levels').classList.toggle('active',showLevels);$('levels').setAttribute('aria-pressed',String(showLevels));draw();};
  function expandChart(force){const expanded=typeof force==='boolean'?force:!$('terminal').classList.contains('expanded');$('terminal').classList.toggle('expanded',expanded);document.body.classList.toggle('chart-expanded',expanded);post({type:'nexus-trade-map-expand',expanded});$('fullscreen').setAttribute('aria-pressed',String(expanded));$('fullscreen').innerHTML=expanded?'⛶ <span>Exit full screen</span>':'⛶ <span>Full screen</span>';requestAnimationFrame(()=>{draw();notifyHeight();});}
  $('fullscreen').onclick=()=>expandChart();
  document.addEventListener('keydown',e=>{if(e.key==='Escape')expandChart(false);});
  document.querySelectorAll('[data-tf]').forEach(b=>b.onclick=()=>{if(b.disabled)return;tf=b.dataset.tf;document.querySelectorAll('[data-tf]').forEach(t=>t.classList.toggle('active',t===b));$('chart-symbol').textContent=$('symbol-name').textContent+' · '+tf;$('timeframe-label').textContent=tf;bars=adapter.candles(sourceRows,tf);fitRange();mapEntryTimes();updateHint();renderDetails();draw();});
  function receive(payload,state={}){
    const model=adapter.normalise(payload),oldLength=bars.length,atRight=end>=oldLength-1;
    sourceRows=payload.charts?.gold_week?.length?payload.charts.gold_week:(payload.charts?.gold||[]);bars=adapter.candles(sourceRows,tf);positions=model.positions;
    const match=positions.findIndex(p=>p.key===selectedKey);selected=match>=0?match:-1;selectedKey=positions[selected]?.key||null;
    current=model.current;priceLabel=model.priceLabel;
    if(!oldLength){fitRange();}else{count=Math.min(Math.max(1,count),bars.length);end=atRight?bars.length:Math.max(count,Math.min(bars.length,end));}
    mapEntryTimes();
    hasWeek=!!payload.charts?.gold_week?.length;updateHint();
    $('symbol-name').textContent=model.symbol;$('chart-symbol').textContent=model.symbol+' · '+tf;
    $('quote-price').textContent=price(current);$('quote-change').textContent=priceLabel==='BID PRICE'?'Bid / USD per oz':'Last source candle close';
    $('feed-state').textContent=state.live?'SOURCE CONNECTED':'OFFLINE / LAST SNAPSHOT';$('feed-state').classList.toggle('capture-offline',!state.live);
    $('capture-state').textContent=state.live?'LIVE SOURCE':'OFFLINE / LAST DATA';
    renderDetails();draw();notifyHeight();
  }
  window.addEventListener('message',event=>{if(window.parent===window||event.source!==window.parent||event.origin!==location.origin||event.data?.type!=='nexus-trade-map-data')return;receive(event.data.payload||{},event.data.state||{});});
  if(window.parent===window)$('standalone-note').hidden=false;
  new ResizeObserver(()=>{draw();notifyHeight();}).observe(stage);
  new ResizeObserver(notifyHeight).observe(document.body);
  renderDetails();draw();post({type:'nexus-trade-map-ready'});notifyHeight();
})();

