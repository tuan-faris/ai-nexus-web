/* Pure source-data adapters; no generated prices or orders. */
(() => {
  'use strict';
  const number=v=>typeof v!=='boolean'&&v!==null&&v!==''&&Number.isFinite(Number(v))?Number(v):null;
  const price=v=>number(v)>0?number(v):null;
  const esc=v=>String(v??'—').replace(/[&<>"']/g,c=>`&#${c.charCodeAt(0)};`);
  function candles(rows,tf='M5') {
    const unique=new Map();
    for(const r of Array.isArray(rows)?rows:[]) {
      if(!Array.isArray(r)||r.length<5)continue;
      const [t,o,h,l,c]=r.slice(0,5).map(number);
      if([t,o,h,l,c].some(v=>v===null)||t<=0||l<=0||l>Math.min(o,c)||h<Math.max(o,c))continue;
      unique.set(t,{t,o,h,l,c,v:0});
    }
    const sorted=[...unique.values()].sort((a,b)=>a.t-b.t);
    if(tf==='M5')return sorted.map((b,index)=>({...b,index}));
    const seconds=tf==='M15'?900:tf==='H1'?3600:0;
    if(!seconds)return [];
    const buckets=new Map();
    for(const b of sorted){const t=Math.floor(b.t/seconds)*seconds;const previous=buckets.get(t);if(previous){previous.h=Math.max(previous.h,b.h);previous.l=Math.min(previous.l,b.l);previous.c=b.c;previous.samples++;}else buckets.set(t,{...b,t,samples:1});}
    return [...buckets.values()].map((b,index)=>({...b,index}));
  }
  function normalise(payload={}) {
    const source=Array.isArray(payload.positions)?payload.positions:[];
    const quote=(Array.isArray(payload.quotes)?payload.quotes:[]).find(q=>String(q.symbol).startsWith('XAUUSD'))||{};
    const symbol=String(quote.symbol||source.find(p=>String(p.symbol).startsWith('XAUUSD'))?.symbol||'XAUUSD');
    const repeats=new Map();
    const positions=source.filter(p=>p.symbol===symbol&&['BUY','SELL'].includes(p.side)&&price(p.open_price)&&number(p.volume)>0).map((p,index)=>{
      const identity=[p.symbol,p.side,p.open_price,p.volume].join(':');const occurrence=repeats.get(identity)||0;repeats.set(identity,occurrence+1);
      return {key:identity+':'+occurrence,label:String(index+1).padStart(2,'0'),id:'POS-'+String(index+1).padStart(2,'0'),side:p.side,lots:number(p.volume),entry:price(p.open_price),tp:price(p.tp),sl:price(p.sl),current:price(p.current_price),opened:number(p.time)>0?number(p.time):null};
    });
    const bars=candles(payload.charts?.gold_week?.length?payload.charts.gold_week:payload.charts?.gold);
    const bid=price(quote.bid),current=bid??bars.at(-1)?.c??null;
    return {symbol,positions,bars,current,priceLabel:bid?'BID PRICE':'LAST M5 CLOSE',sourceCollected:number(payload.source_collected_at)};
  }
  function locate(position,bars,tf) {
    if(!position?.opened||!bars.length)return null;
    const seconds=tf==='H1'?3600:tf==='M15'?900:300;
    if(position.opened<bars[0].t||position.opened>=bars.at(-1).t+seconds)return null;
    return bars.findLastIndex(b=>b.t<=position.opened);
  }
  function ema(bars,period){
    if(!Number.isInteger(period)||period<1)return [];
    let value=null,total=0;const alpha=2/(period+1);
    return bars.map((b,i)=>{total+=b.c;if(i<period-1)return null;if(i===period-1)value=total/period;else value=alpha*b.c+(1-alpha)*value;return value;});
  }
  window.NexusTradeData={number,price,esc,candles,normalise,locate,ema};
})();

