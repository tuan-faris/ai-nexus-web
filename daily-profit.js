/* Account-bound daily booked results. Full history is fetched in bounded pages. */
(() => {
 'use strict';
 const esc=v=>String(v??'').replace(/[&<>"']/g,c=>`&#${c.charCodeAt(0)};`);
 const finite=v=>typeof v==='number'&&Number.isFinite(v);
 const money=v=>window.NexusMoney.format(v);
 const colour=v=>finite(v)?v<0?'negative':'up':'';
 const stamp=v=>finite(v)?new Date(v*1000).toLocaleString('en-GB',{timeZone:'Asia/Kuala_Lumpur',day:'2-digit',month:'short',hour:'2-digit',minute:'2-digit'})+' MYT':'Unavailable';
 const source=data=>(data.entry_audit||[]).find(e=>e.kind==='daily_profit')?.data;
 function convert(value,display={}){
  const currency=String(value.currency||'').toUpperCase();
  const factor=currency==='MYR'?1:currency===display.source&&finite(display.factor)?display.factor:null;
  const amount=v=>finite(v)&&factor!==null?v*factor:null;
  return {...value,original_currency:currency,currency:'MYR',conversion_available:factor!==null,range_net:amount(value.range_net),
   totals:Object.fromEntries(Object.entries(value.totals||{}).map(([k,v])=>[k,amount(v)])),
   rows:(value.rows||[]).map(r=>Object.fromEntries(Object.entries(r).map(([k,v])=>[k,['gross','commission','swap','fee','net','gold_net','btc_net','other_net'].includes(k)?amount(v):v])))};
 }
 const card=(title,body,tag='')=>`<section class="card"><div class="card-title"><h3>${esc(title)}</h3><span>${esc(tag)}</span></div>${body}</section>`;
 function content(raw,data,short=false){
  if(!raw||raw.status!=='AVAILABLE')return card('Daily Profit (RM)','<p>Daily broker history is not available yet. No profit values are assumed.</p>');
  const value=convert(raw,data.money_display),age=Date.now()/1000-Number(value.updated),currentDay=new Date(Date.now()+8*3600000).toISOString().slice(0,10),sameDay=value.today===currentDay,fresh=age>=-5&&age<150&&sameDay;
  const all=value.all_history===true;
  const entries=[[sameDay?'Today':'Snapshot day '+value.today,value.totals.today,'Booked trading P/L · MYT'],[sameDay?'Yesterday':'Previous snapshot day',value.totals.yesterday,'Completed MYT calendar day'],['Last 7 days',value.totals.last7,'Includes today'],[all?'All-time net profit':'Last 30 days',all?value.totals.all_time:value.totals.last30,all?(value.first_trade_date?'Since '+value.first_trade_date:'No trading records returned'):'Broker-history window']];
  const stats=`<div class="stats">${entries.map(([label,v,note])=>`<div class="stat"><label>${esc(label)}</label><strong class="${colour(v)}">${esc(money(v))}</strong><p>${esc(note)}</p></div>`).join('')}</div>`;
  const rows=short?value.rows.slice(0,7):value.rows,details=!value.compact;
  const table=rows.length?`<div class="table-wrap"><table><thead><tr><th>DATE · MYT</th><th>NET P/L · RM</th>${details?'<th>GOLD · RM</th><th>BTC · RM</th><th>OTHER / UNASSIGNED · RM</th><th>FEES & SWAP · RM</th>':''}<th>CLOSING DEALS</th></tr></thead><tbody>${rows.map(r=>`<tr><td>${esc(r.date)}</td><td class="${colour(r.net)}">${esc(money(r.net))}</td>${details?`<td>${esc(money(r.gold_net))}</td><td>${esc(money(r.btc_net))}</td><td>${esc(money(r.other_net))}</td><td>${esc(money(finite(r.commission)&&finite(r.swap)&&finite(r.fee)?r.commission+r.swap+r.fee:null))}</td>`:''}<td>${esc(Number.isInteger(r.closing_deals)?r.closing_deals:'—')}</td></tr>`).join('')}</tbody></table></div>`:'<p>No daily records in this date range.</p>';
  const range=!short&&finite(value.total_rows)?`<p>${esc(value.total_rows)} calendar days in this range · Range net: <b class="${colour(value.range_net)}">${esc(money(value.range_net))}</b></p>`:'';
  const note=`<p class="worker-note">${fresh?'Updated':'Stale history · last updated'} ${esc(stamp(value.updated))}. Snapshot day: ${esc(value.today)}. Days use 00:00–23:59 Malaysia time; today is incomplete. All account symbols and manual trades are included. Net = booked trade profit + commission + swap + fees, including entry commissions; floating P/L and deposits/withdrawals are excluded. Closing deals include partial closes. ${all?'Coverage: all history returned by this broker, from the first available trading record. Older records withheld or removed by the broker cannot be reconstructed.':'This snapshot covers a limited history window.'}${value.compact?' Detailed breakdown reduced in the snapshot; full detail is available on Daily Profit.':''}</p><p class="worker-note">${value.conversion_available?'Historical RM values are estimates using the displayed reference exchange rate, rather than each day’s settlement rate.':'RM conversion unavailable; waiting for a matching account exchange rate.'}</p>`;
  return stats+card(short?'Daily Profit (RM) · Recent days':'Daily Profit (RM) · Trading history',range+table+note+(short?'<a href="#dailyprofit">View full daily history →</a>':''),fresh?'BROKER HISTORY · MYT':'STALE / LAST AVAILABLE');
 }
 function overview(data){const value=source(data);return `<div id="daily-profit-overview">${value?content(value,data,true):card('Daily Profit (RM)','<p>Loading private daily results…</p>')}</div>`;}
 function render(data){const value=source(data);return '<div class="page-head"><h1 id="title">Daily Profit</h1><span class="pill">ALL AVAILABLE HISTORY · RM · MYT</span></div>'+`<div id="daily-profit-page"><form id="daily-history-filter" class="card"><div class="settings-fields"><label>From<input type="date" id="daily-from"></label><label>To<input type="date" id="daily-to"></label></div><div class="pro-actions"><button class="primary" type="submit">Apply dates</button><button type="button" id="daily-all">All history</button></div></form><p id="daily-history-message" role="status"></p><div id="daily-history-results">${value?content(value,data):card('Daily Profit (RM)','<p>Loading private daily results…</p>')}</div><div class="pro-actions"><button id="daily-prev" type="button" disabled>Newer days</button><span id="daily-page-label"></span><button id="daily-next" type="button" disabled>Older days</button></div></div>`;}
 function bind(data,key){
  const root=document.getElementById(key==='overview'?'daily-profit-overview':'daily-profit-page');
  if(!root||root.dataset.bound)return;root.dataset.bound='1';
  if(key==='overview'){
   if(source(data))return;
   void(async()=>{try{const report=await window.NexusControl.getSettings();if(root.isConnected)root.innerHTML=content(report?.reported?.daily_profit,data,true);}catch{if(root.isConnected)root.innerHTML=card('Daily Profit (RM)','<p>Private daily results unavailable. Sign in and refresh to retry.</p>');}})();return;
  }
  let offset=0,query={},loading=false;const limit=60;
  const get=id=>root.querySelector('#'+id),active=()=>root.isConnected;
  async function load(){
   if(!active()||loading)return;loading=true;get('daily-history-message').textContent='Loading daily history…';
   try{
    const value=await window.NexusControl.getDailyProfit({...query,offset,limit});if(!active())return;
    if(!Array.isArray(value.rows)||!Number.isInteger(value.total_rows))throw Error('Daily history response is incomplete.');
    get('daily-history-results').innerHTML=content(value,data);
    get('daily-page-label').textContent=value.total_rows?`${offset+1}–${Math.min(offset+value.rows.length,value.total_rows)} of ${value.total_rows} days`:'No records';
    get('daily-prev').disabled=offset===0;get('daily-next').disabled=!value.has_more;
    get('daily-history-message').textContent='';
   }catch(error){if(active())get('daily-history-message').textContent=(error.message||'History unavailable.')+' Last displayed results retained.';}
   finally{loading=false;}
  }
  get('daily-history-filter').onsubmit=e=>{e.preventDefault();if(loading)return;const start=get('daily-from').value,end=get('daily-to').value;if(start&&end&&start>end){get('daily-history-message').textContent='From date must be before To date.';return;}query={...(start?{start}:{}),...(end?{end}:{})};offset=0;void load();};
  get('daily-all').onclick=()=>{if(loading)return;get('daily-from').value='';get('daily-to').value='';query={};offset=0;void load();};
  get('daily-prev').onclick=()=>{if(loading)return;offset=Math.max(0,offset-limit);void load();};
  get('daily-next').onclick=()=>{if(loading)return;offset+=limit;void load();};
  void load();const timer=setInterval(()=>{if(!active()){clearInterval(timer);return;}if(!document.hidden)void load();},60000);
 }
 window.NexusDailyProfit={render,overview,bind,convert,content};
})();