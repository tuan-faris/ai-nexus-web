/* Read-only evidence of actual training and paired future paper observations. */
(() => {
 'use strict';
 const esc=v=>String(v??'—').replace(/[&<>"']/g,c=>`&#${c.charCodeAt(0)};`);
 const num=(v,d=0)=>v!==null&&v!==undefined&&Number.isFinite(Number(v))?Number(v).toLocaleString('en-GB',{maximumFractionDigits:d}):'—';
 const date=v=>Number(v)>0?new Date(Number(v)*1000).toLocaleString('en-GB',{timeZone:'Asia/Kuala_Lumpur',day:'2-digit',month:'short',hour:'2-digit',minute:'2-digit'})+' MYT':'Not trained yet';
 const row=(name,value)=>`<div class="row"><span>${esc(name)}</span><b>${esc(value)}</b></div>`;
 const card=(name,body,tag='')=>`<section class="card"><div class="card-title"><h3>${esc(name)}</h3><span>${esc(tag)}</span></div>${body}</section>`;
 function render(data,state){
  const heading='<div class="page-head"><h1 id="title">Learning Lab</h1><span class="pill">GOLD + BTC · RESEARCH ONLY</span></div>';
  const value=(data.entry_audit||[]).find(e=>e.kind==='continuous_learning')?.data;
  if(!value)return heading+'<div id="learning-fallback">'+card('Waiting for learning telemetry','<p>Checking the private learning summary…</p>')+'</div>';
  const age=Date.now()/1000-Number(value.updated),fresh=state.live&&age>=0&&age<150;
  const streams=value.streams||[],paired=streams.reduce((n,s)=>n+Number(s.comparison?.paired||0),0);
  const stats=[['Worker',fresh?'Running':'Stale / offline','Updated '+date(value.updated)],['Training rounds',num(streams.reduce((n,s)=>n+Number(s.generation||0),0)),'Actual completed candidate versions'],['Paired future outcomes',num(paired),'Not retrospective backtest cases'],['Live promotion','Locked','Manual review required; no automatic live replacement']];
  const body=streams.map(s=>{
   const c=s.comparison||{},model=s.latest||{},holdout=model.holdout||{},p=s.prediction||{};
   const stage=!fresh?'Stale telemetry':s.phase==='WAITING_FOR_FRESH_QUOTE'?'Waiting for fresh quote':s.phase==='PAPER_COMPARISON'?'Comparing in paper':s.phase==='TRAINING_DEFERRED'?'Training deferred':s.phase?.replaceAll('_',' ')||'Waiting';
   const gate=c.gate==='READY_FOR_MANUAL_REVIEW'?'Ready for manual review':c.gate==='REJECTED'?'Candidate rejected':'Collecting future evidence';
   return card((s.asset==='GOLD'?'Gold':'BTC')+' · '+s.mode, row('Stage',stage)+row('Latest trained version','Generation '+num(s.generation)+' · '+(model.id?.slice(0,8)||'—'))+row('Last training',date(s.trained_at))+row('Next eligible training',date(s.next_training_at))+row('New closed candles',num(s.new_bars))+row('Frozen paper challenger',s.active?.id?.slice(0,8)||'—')+row('Research reference',s.reference?.id?.slice(0,8)||'—')+row('Research forecast',fresh?p.side||'Waiting for quote':'Unconfirmed')+row('Market regime',p.regime||'Waiting')+row('Paired outcomes / trades',num(c.paired)+' / '+num(c.trades))+row('Future observation days',num(c.days,1))+row('Review gate',gate)+`<p class="worker-note">${esc(c.reason||s.reason||'Waiting for enough data.')}</p><details><summary>Evaluation details</summary>${row('Training examples',num(model.training_samples))}${row('Chronological holdout accuracy',holdout.direction_accuracy!==null&&holdout.direction_accuracy!==undefined?num(100*holdout.direction_accuracy,1)+'%':'Not reported')}${row('Holdout majority reference',holdout.majority_reference!==null&&holdout.majority_reference!==undefined?num(100*holdout.majority_reference,1)+'%':'Not reported')}${row('Candidate / reference MAE',num(c.mae_atr,3)+' / '+num(c.reference_mae_atr,3)+' ATR')}${row('Paper net / reference',num(c.net_atr,3)+' / '+num(c.reference_net_atr,3)+' ATR')}${row('Paper drawdown',num(c.drawdown_atr,3)+' ATR')}${row('Missing-quote outcomes excluded',num(s.expired_outcomes))}<p>ATR values are volatility-normalised research price results, not RM account profit. Spread and two-tick slippage are included; commission and financing are unverified. Holdout direction accuracy is not a trading win rate.</p></details>`,s.frame+' · '+num(s.horizon_minutes)+' MIN');
  }).join('');
  return heading+`<div class="stats">${stats.map(([label,v,note])=>`<div class="stat"><label>${esc(label)}</label><strong>${esc(v)}</strong><p>${esc(note)}</p></div>`).join('')}</div>`+
   card('How to see real learning','<p>Look for a newer training date, a higher generation and a new model ID. Daily training requires at least 24 new completed candles. The paper challenger stays frozen long enough to collect future results while newer versions are trained separately.</p><p>At least 100 paired outcomes, 14 days and multiple market regimes are required before manual review. A failed candidate is retained in history; live models and risk settings stay unchanged.</p>','NO SIMULATED PROGRESS')+
   `<div class="settings-grid">${body}</div><div class="layout">`+
   card('Training journal',(value.events||[]).length?(value.events||[]).map(e=>`<article class="event"><small>${esc(date(e.at))} · ${esc(e.stream)}</small><p>${esc(e.kind)} · ${esc(e.message)}</p></article>`).join(''):'<p>No training events published yet.</p>','ACTUAL EVENTS')+
   card('Mentor evidence',row('Critique requests',JSON.stringify(value.mentor?.counts||{}))+row('Reported tokens',num(value.mentor?.tokens))+(value.lessons||[]).length?(value.lessons||[]).map(l=>`<article class="event"><small>${esc(l.asset)} · ${esc(l.source)} · ${esc(l.status)}</small><p>${esc(l.text)}</p></article>`).join(''):'<p>No account-scoped mentor evidence has been imported yet.</p>','UNVERIFIED · NOT EXECUTABLE')+'</div>'+
   `<p class="worker-note">${esc(value.mentor_note||'Existing mentor evidence is imported without extra paid calls.')} ${esc(value.limitations||'')}${value.compact?' Some details were reduced to fit the private snapshot.':''}</p>`;
 }
 function bind(data,state){
  const root=document.getElementById('learning-fallback');if(!root||root.dataset.bound)return;root.dataset.bound='1';
  const active=()=>root.isConnected&&document.getElementById('learning-fallback')===root;
  void (async()=>{try{const report=await window.NexusControl.getSettings();if(!active())return;const value=report?.reported?.learning_summary;if(value)root.innerHTML=render({entry_audit:[{kind:'continuous_learning',data:value}]},state).replace(/^<div class="page-head">.*?<\/div>/,'');else root.textContent='Learning telemetry is not available yet. Existing live models are unchanged.';}catch(error){if(active())root.textContent='Private learning summary unavailable. Sign in and refresh to retry.';}})();
 }
 window.NexusLearning={render,bind};
})();
