/* Read-only daily booked trading results, converted once using the displayed FX. */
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
  return {...value,original_currency:currency,currency:'MYR',conversion_available:factor!==null,
   totals:Object.fromEntries(Object.entries(value.totals||{}).map(([k,v])=>[k,amount(v)])),
   rows:(value.rows||[]).slice(0,30).map(r=>Object.fromEntries(Object.entries(r).map(([k,v])=>[k,['gross','commission','swap','fee','net','gold_net','btc_net','other_net'].includes(k)?amount(v):v])))};
 }
 const card=(title,body,tag='')=>`<section class="card"><div class="card-title"><h3>${esc(title)}</h3><span>${esc(tag)}</span></div>${body}</section>`;
 function content(raw,data,short=false){
  if(!raw||raw.status!=='AVAILABLE')return card('Daily Profit (RM)','<p>Daily broker history is not available yet. No profit values are assumed.</p>');
  const value=convert(raw,data.money_display),age=Date.now()/1000-Number(value.updated),currentDay=new Date(Date.now()+8*3600000).toISOString().slice(0,10),sameDay=value.today===currentDay,fresh=age>=-5&&age<150&&sameDay;
  const entries=[[sameDay?'Today':'Snapshot day '+value.today,value.totals.today,'Booked trading P/L · MYT'],[sameDay?'Yesterday':'Previous snapshot day',value.totals.yesterday,'Completed MYT calendar day'],['Last 7 days',value.totals.last7,'Includes today'],['Last 30 days',value.totals.last30,'Requested broker-history window']];
  const stats=`<div class="stats">${entries.map(([label,v,note])=>`<div class="stat"><label>${esc(label)}</label><strong class="${colour(v)}">${esc(money(v))}</strong><p>${esc(note)}</p></div>`).join('')}</div>`;
  const rows=value.rows.slice(0,short?7:30),details=!value.compact;
  const table=rows.length?`<div class="table-wrap"><table><thead><tr><th>DATE · MYT</th><th>NET P/L · RM</th>${details?'<th>GOLD · RM</th><th>BTC · RM</th><th>OTHER / UNASSIGNED · RM</th><th>FEES & SWAP · RM</th>':''}<th>CLOSING DEALS</th></tr></thead><tbody>${rows.map(r=>`<tr><td>${esc(r.date)}</td><td class="${colour(r.net)}">${esc(money(r.net))}</td>${details?`<td>${esc(money(r.gold_net))}</td><td>${esc(money(r.btc_net))}</td><td>${esc(money(r.other_net))}</td><td>${esc(money(finite(r.commission)&&finite(r.swap)&&finite(r.fee)?r.commission+r.swap+r.fee:null))}</td>`:''}<td>${esc(Number.isInteger(r.closing_deals)?r.closing_deals:'—')}</td></tr>`).join('')}</tbody></table></div>`:'<p>No daily records available.</p>';
  const note=`<p class="worker-note">${fresh?'Updated':'Stale history · last updated'} ${esc(stamp(value.updated))}. Snapshot day: ${esc(value.today)}. Days use 00:00–23:59 Malaysia time; today is incomplete. All account symbols and manual trades are included. Net = booked trade profit + commission + swap + fees, including entry commissions; floating P/L and deposits/withdrawals are excluded. Closing deals include partial closes.${value.compact?' Detailed breakdown reduced to fit the private snapshot.':''}</p><p class="worker-note">${value.conversion_available?'Historical RM values are estimates using the displayed reference exchange rate, rather than each day’s settlement rate.':'RM conversion unavailable; waiting for a matching account exchange rate.'}</p>`;
  return stats+card(short?'Daily Profit (RM) · Recent days':'Daily Profit (RM) · 30 days',table+note+(short?'<a href="#dailyprofit">View all 30 days →</a>':''),fresh?'BROKER HISTORY · MYT':'STALE / LAST AVAILABLE');
 }
 function overview(data){const value=source(data);return `<div id="daily-profit-overview">${value?content(value,data,true):card('Daily Profit (RM)','<p>Loading private daily results…</p>')}</div>`;}
 function render(data){const value=source(data);return '<div class="page-head"><h1 id="title">Daily Profit</h1><span class="pill">BOOKED RESULTS · RM · MYT</span></div>'+`<div id="daily-profit-page">${value?content(value,data):card('Daily Profit (RM)','<p>Loading private daily results…</p>')}</div>`;}
 function bind(data,key){
  const root=document.getElementById(key==='overview'?'daily-profit-overview':'daily-profit-page');
  if(!root||root.dataset.bound||source(data))return;root.dataset.bound='1';
  void(async()=>{try{const report=await window.NexusControl.getSettings();if(!root.isConnected)return;root.innerHTML=content(report?.reported?.daily_profit,data,key==='overview');}catch(error){if(root.isConnected)root.innerHTML=card('Daily Profit (RM)','<p>Private daily results unavailable. Sign in and refresh to retry.</p>');}})();
 }
 window.NexusDailyProfit={render,overview,bind,convert,content};
})();
