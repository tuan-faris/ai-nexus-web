/* Supabase session and data transport for the selected NEXUS design. */
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const config = window.NEXUS_CLOUD || {};
  let client, channel, session, snapshot, stream = 'Connecting', fetchIssue = false, generation = 0;
  let lastSignature = '';
  const age = value => value ? Math.max(0, (Date.now() - new Date(value).getTime()) / 1000) : Infinity;
  function render(force = false) {
    if (!session) return;
    const pages = window.NexusViews.pages;
    const key = pages.some(([id]) => id === location.hash.slice(1)) ? location.hash.slice(1) : 'overview';
    const page = pages.find(([id]) => id === key);
    const data = snapshot?.payload || {};
    const fresh = age(snapshot?.received_at) <= 60;
    const sourceAge = data.source_collected_at ? Math.max(0, Date.now()/1000-data.source_collected_at) : Infinity;
    const live = Boolean(!fetchIssue && fresh && sourceAge < 60 && data.mt5_online);
    const received = snapshot?.received_at ? new Date(snapshot.received_at).toLocaleString('en-GB', {timeZone:'Asia/Kuala_Lumpur'}) + ' MYT' : 'No data received';
    $('connection').textContent = !snapshot ? 'Waiting for source data' : `${live?'Source online':'Offline or stale'} · ${stream}${fetchIssue?' · Refresh failed':''}`;
    $('connection').classList.toggle('warning', !live);
    $('stamp').textContent = 'Last received: ' + received;
    $('crumb').textContent = page[2];
    const mapState={live,fresh,stream,received,hasData:!!snapshot};
    if(key==='trademap' && $('trade-map-frame')){window.NexusTradeMap.sync(data,mapState);return;}
    window.NexusTradeMap?.clear();
    const signature = [key, snapshot?.received_at, live, stream, fetchIssue].join('|');
    if (!force && signature === lastSignature) return;
    lastSignature = signature;
    $('nav').innerHTML = pages.map(([id,icon,name],i)=>`<a href="#${id}" class="${id===key?'on':''}" ${id===key?'aria-current="page"':''}><em>${icon}</em>${name}<small>0${i+1}</small></a>`).join('');
    const oldOrb = $('main').querySelector('.orb');
    $('main').innerHTML = window.NexusViews.render(key, data, {live,fresh,stream,received,hasData:!!snapshot});
    const newOrb = $('main').querySelector('.orb');
    if (oldOrb && newOrb) newOrb.replaceWith(oldOrb);
    window.NexusViews.bind(() => render(true));
    if(key==='trademap')window.NexusTradeMap.sync(data,mapState);
    if ($('sync-now')) $('sync-now').onclick = () => {void load();};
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
    if(!session){window.NexusTradeMap?.clear();generation++;snapshot=null;$('main').innerHTML='';lastSignature='';if(channel){client.removeChannel(channel);channel=null;}return;}
    if(changed){generation++;snapshot=null;lastSignature='';if(channel){client.removeChannel(channel);channel=null;}}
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
    window.addEventListener('hashchange',()=>{render(true);window.scrollTo(0,0);});
    $('motion').onclick=()=>{const paused=document.body.classList.toggle('paused');$('motion').textContent=paused?'Resume motion':'Pause motion';$('motion').setAttribute('aria-pressed',String(paused));};
    document.addEventListener('visibilitychange',()=>{if(!document.hidden)void load();});
    setInterval(()=>{void load();},30000);setInterval(render,5000);
  }
  void init();
})();
