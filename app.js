/* Actual cloud data only: the design mockup remains in ../mockup/. */
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const config = window.NEXUS_CLOUD || {};
  const esc = v => String(v ?? '—').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
  const num = v => v == null || !Number.isFinite(Number(v)) ? '—' : Number(v).toLocaleString('en-MY', {maximumFractionDigits: 2});
  const row = (a,b) => `<div class="row"><span>${esc(a)}</span><b>${esc(b)}</b></div>`;
  const card = (title,body) => `<section class="card"><div class="card-title"><h3>${esc(title)}</h3></div>${body}</section>`;
  const pages = [['overview','Overview'],['auto','Autonomy'],['intel','Intelligence'],['research','Gold Research'],['eurusd','EURUSD Research'],['ledger','Activity'],['remote','Connection']];
  let client, channel, session, snapshot, stream = 'Connecting', fetchIssue = false, generation = 0;
  const age = value => value ? Math.max(0, (Date.now() - new Date(value).getTime()) / 1000) : Infinity;
  function render() {
    if (!session) return;
    const view = pages.some(([k])=>k===location.hash.slice(1)) ? location.hash.slice(1) : 'overview';
    $('cloud-nav').innerHTML = pages.map(([k,t])=>`<button data-view="${k}" class="${view===k?'on':''}">${t}</button>`).join('');
    $('cloud-nav').querySelectorAll('button').forEach(b=>b.onclick=()=>{location.hash=b.dataset.view;});
    $('title').textContent = pages.find(([k])=>k===view)[1];
    const data = snapshot?.payload;
    const stale = age(snapshot?.received_at) > 60;
    const sourceAge = data?.source_collected_at ? Math.max(0, Date.now()/1000-data.source_collected_at) : Infinity;
    const live = !fetchIssue && !stale && sourceAge < 60 && data?.mt5_online;
    $('connection').textContent = !data ? 'No snapshot available. Check terminal assignment and publisher.' :
      `${live?'Source online':'Offline or stale — showing last available data'} · ${stream}${fetchIssue?' · Refresh failed':''}`;
    $('connection').classList.toggle('warning', !live);
    $('stamp').textContent = snapshot?.received_at ? 'Last received: '+new Date(snapshot.received_at).toLocaleString('en-MY') : 'No data received';
    if (!data) { $('content').innerHTML=card('Waiting for your terminal','<p>Start the local dashboard and the Supabase publisher after completing setup.</p>'); return; }
    const workers=data.workers||{};
    const workerCard = key => card(key.replaceAll('_',' '),Object.entries(workers[key]||{}).map(([k,v])=>row(k.replaceAll('_',' '),v)).join('') || '<p>No source fields received.</p>');
    if(view==='overview') {
      const account = data.account||{};
      $('content').innerHTML=`<div class="stats">${[['Equity',account.equity],['Balance',account.balance],['Floating P/L',account.profit],['Free margin',account.free_margin]].map(([k,v])=>`<div class="stat"><label>${esc(k)} / ${esc(account.currency||'source currency')}</label><strong>${num(v)}</strong><p>${live?'Latest source snapshot':'Last known value'}</p></div>`).join('')}</div>`+
        card('Gold positions',data.positions?.length?`<div class="table-wrap"><table><thead><tr>${['Symbol','Side','Lots','Entry','Current','SL','TP','P/L'].map(x=>`<th>${x}</th>`).join('')}</tr></thead><tbody>${data.positions.map(p=>`<tr>${[esc(p.symbol),esc(p.side),num(p.volume),num(p.open_price),num(p.current_price),num(p.sl),num(p.tp),num(p.profit)].map(x=>`<td>${x}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`:'<p>No Gold positions in the last snapshot.</p>')+
        `<div class="layout">${card('Connections',row('MT5',data.mt5_online?'Online at capture':'Offline at capture')+row('Bridge',data.bridge?.online?'Online at capture':'Offline at capture')+row('Pending Gold orders',data.pending?.length??0))}${workerCard('archive')}</div>`;
    } else if (view==='remote') {
      $('content').innerHTML=card('Private cloud connection',row('Access','Authenticated / RLS protected')+row('Realtime',stream)+row('Publisher freshness',stale?'Stale':'Recent')+row('MT5 source',sourceAge<60&&data.mt5_online?'Online':'Offline / stale')+row('Mode','Read-only monitoring')+'<p style="margin-top:20px">No trading commands are available in this website.</p>');
    } else if (view==='ledger') {
      $('content').innerHTML=card('Latest snapshot receipt',row('Received',new Date(snapshot.received_at).toLocaleString('en-MY'))+row('Source collected',data.source_collected_at?new Date(data.source_collected_at*1000).toLocaleString('en-MY'):'Unavailable')+'<p style="margin-top:20px">This first cloud version retains the latest snapshot. A historical event ledger has not been enabled.</p>');
    } else {
      const keys={auto:['autonomy'],intel:['intelligence'],research:['research','gold_historical_research','gold_advanced_research'],eurusd:['eurusd_research','eurusd_advanced_research']}[view];
      $('content').innerHTML=`<div class="three">${keys.map(workerCard).join('')}</div>`;
    }
  }
  async function load() {
    if(!session)return;
    const epoch=generation;
    try {
      const {data,error}=await client.from('nexus_snapshots').select('terminal_id,payload,received_at').eq('terminal_id',config.terminalId).maybeSingle();
      if(epoch!==generation||!session)return;
      if(error)throw error;
      snapshot=data;fetchIssue=false;render();
    } catch {
      if(epoch!==generation||!session)return;
      fetchIssue=true;render();
    }
  }
  function setSession(next) {
    const changed=session?.user.id!==next?.user.id;
    session=next;
    $('login').hidden=!!session;$('workspace').hidden=!session;
    if(!session){generation++;snapshot=null;$('content').innerHTML='';if(channel){client.removeChannel(channel);channel=null;}return;}
    if(changed){generation++;snapshot=null;}
    if(!channel){channel=client.channel('nexus-private-monitor').on('postgres_changes',{
      event:'*',schema:'public',table:'nexus_snapshots',filter:`terminal_id=eq.${config.terminalId}`
    },()=>{void load();}).subscribe(status=>{stream=status==='SUBSCRIBED'?'Realtime connected':'Polling fallback';render();});}
    void load();
  }
  async function init() {
    if(!/^https:\/\/[^/]+\/?$/.test(config.url||'') || !(config.publishableKey||'').startsWith('sb_publishable_') || !/^[0-9a-f-]{36}$/i.test(config.terminalId||'')) {
      $('login-message').textContent='Setup pending: fill cloud/config.js after creating the Supabase project.';$('signin').disabled=true;return;
    }
    if(!window.supabase){$('login-message').textContent='Could not load the connection library. Check your internet connection.';$('signin').disabled=true;return;}
    client=window.supabase.createClient(config.url,config.publishableKey,{auth:{persistSession:false,autoRefreshToken:true,detectSessionInUrl:false}});
    client.auth.onAuthStateChange((_event,next)=>{setTimeout(()=>setSession(next),0);});
    $('login-form').onsubmit=async event=>{
      event.preventDefault();$('signin').disabled=true;$('login-message').textContent='Signing in…';
      try {const {data,error}=await client.auth.signInWithPassword({email:$('email').value.trim(),password:$('password').value});if(error)throw error;setSession(data.session);$('login-message').textContent='';}
      catch{$('login-message').textContent='Sign-in failed. Check your credentials and connection.';}
      finally{$('password').value='';$('signin').disabled=false;}
    };
    $('signout').onclick=async()=>{setSession(null);try{await client.auth.signOut({scope:'local'});}catch{$('login-message').textContent='Signed out locally.';}};
    $('refresh').onclick=()=>{void load();};
    window.addEventListener('hashchange',render);
    document.addEventListener('visibilitychange',()=>{if(!document.hidden)void load();});
    setInterval(()=>{void load();},30000);setInterval(render,5000);
  }
  void init();
})();
