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
    const data = window.NexusMoney.present(snapshot?.payload || {});
    const fresh = age(snapshot?.received_at) <= 60;
    const sourceAge = data.source_collected_at ? Math.max(0, Date.now()/1000-data.source_collected_at) : Infinity;
    const live = Boolean(!fetchIssue && fresh && sourceAge < 60 && data.mt5_online);
    const received = snapshot?.received_at ? new Date(snapshot.received_at).toLocaleString('en-GB', {timeZone:'Asia/Kuala_Lumpur'}) + ' MYT' : 'No data received';
    $('connection').textContent = !snapshot ? 'Waiting for source data' : `${live?'Source online':'Offline or stale'} · ${stream}${fetchIssue?' · Refresh failed':''}`;
    $('connection').classList.toggle('warning', !live);
    $('stamp').textContent = 'Last received: ' + received;
    $('money-note').textContent = data.money_display?.note||'';
    $('crumb').textContent = page[2];
    const mapState={live,fresh,stream,received,hasData:!!snapshot};
    if(key==='trademap' && $('trade-map-frame')){window.NexusTradeMap.sync(data,mapState);return;}
    window.NexusTradeMap?.clear();
    if(key==='settings'&&$('nexus-settings'))return;
    if(key==='dailyprofit'&&$('daily-profit-page')?.dataset.bound)return;
    const signature = [key, snapshot?.received_at, data.entry_audit_at, live, stream, fetchIssue].join('|');
    if (!force && signature === lastSignature) return;
    lastSignature = signature;
    $('nav').innerHTML = pages.map(([id,icon,name],i)=>`<a href="#${id}" class="${id===key?'on':''}" ${id===key?'aria-current="page"':''}><em>${icon}</em>${name}<small>${String(i+1).padStart(2,'0')}</small></a>`).join('');
    const oldOrb = $('main').querySelector('.orb');
    $('main').innerHTML = window.NexusViews.render(key, data, {live,fresh,stream,received,hasData:!!snapshot});
    const newOrb = $('main').querySelector('.orb');
    if (oldOrb && newOrb) newOrb.replaceWith(oldOrb);
    window.NexusViews.bind(() => render(true));
    if(key==='settings')window.NexusSettings.bind();
    if(key==='learning')window.NexusLearning.bind(data,mapState);
    if(key==='overview'||key==='dailyprofit')window.NexusDailyProfit.bind(data,key);
    window.NexusPro?.bind(data,{live,fresh,stream,received,hasData:!!snapshot});
    if(key==='trademap')window.NexusTradeMap.sync(data,mapState);
    if ($('sync-now')) $('sync-now').onclick = () => {void load();};
  }
  window.NexusControl={async getDailyProfit(params={}){if(!session)throw Error('Sign in required.');if(config.backend!=='local')throw Error('Full history requires the local connection.');return client.request('/daily-profit?'+new URLSearchParams(params));},async getSettings(){if(!session)throw Error('Sign in required.');const {data,error}=await client.rpc('nexus_get_settings',{p_terminal_id:config.terminalId});if(error)throw error;return data;},async saveSettings(revision,desired){if(!session)throw Error('Sign in required.');const {data,error}=await client.rpc('nexus_save_settings',{p_terminal_id:config.terminalId,p_expected_revision:revision,p_desired:desired});if(error)throw error;return data;}};
  async function load() {
    if(!session)return;
    const epoch=generation;
    try {
      const {data,error}=config.backend==='local'?{data:await client.readSnapshot(),error:null}:await client.from('nexus_snapshots').select('terminal_id,payload,received_at').eq('terminal_id',config.terminalId).maybeSingle();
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
    window.NexusMobilePush?.session(next);
    window.NexusAndroid?.postMessage(JSON.stringify({type:"session",signedIn:!!session}));
    $('login').hidden=!!session;$('workspace').hidden=!session;
    if(!session){window.NexusTradeMap?.clear();generation++;snapshot=null;$('main').innerHTML='';lastSignature='';if(channel){client.removeChannel(channel);channel=null;}return;}
    if(changed){generation++;snapshot=null;lastSignature='';if(channel){client.removeChannel(channel);channel=null;}}
    if(config.backend==='local'){stream='Direct laptop · polling';}
    else if(!channel){channel=client.channel('nexus-private-monitor').on('postgres_changes',{
      event:'*',schema:'public',table:'nexus_snapshots',filter:`terminal_id=eq.${config.terminalId}`
    },()=>{void load();}).subscribe(status=>{stream=status==='SUBSCRIBED'?'Realtime connected':'Polling fallback';render();});}
    void load();
  }
  async function passcodeRequest(body, authenticated = false) {
    if(config.backend==='local')return client.passcode(body,authenticated);
    const headers={'Content-Type':'application/json','apikey':config.publishableKey};
    if(authenticated){const {data}=await client.auth.getSession();if(!data.session)throw new Error('Sign-in required');headers.Authorization='Bearer '+data.session.access_token;}
    const response=await fetch(config.url+'/functions/v1/nexus-passcode',{method:'POST',headers,body:JSON.stringify(body),cache:'no-store',signal:AbortSignal.timeout(25000)});
    let data={};try{data=await response.json();}catch{}
    if(!response.ok){const error=new Error(data.error||'Passcode service is unavailable.');error.retryAfter=Number(data.retry_after)||0;throw error;}
    return data;
  }
  async function init() {
    const local=config.backend==='local';
    if(!/^[0-9a-f-]{36}$/i.test(config.terminalId||'') || (local?!/^https:\/\/[^/]+\/?$/.test(config.localUrl||''):(!/^https:\/\/[^/]+\/?$/.test(config.url||'') || !(config.publishableKey||'').startsWith('sb_publishable_')))) {
      $('login-message').textContent='Workspace configuration is incomplete.';$('signin').disabled=true;return;
    }
    if(!(local?window.NexusLocal:window.supabase)){$('login-message').textContent='Could not load the connection library. Check your internet connection.';$('signin').disabled=true;return;}
    try{client=local?window.NexusLocal.createClient(config):window.supabase.createClient(config.url,config.publishableKey,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:false}});}catch{$('login-message').textContent='Workspace connection configuration is invalid.';return;}
    window.NexusMobilePush?.connect(client,config);
    client.auth.onAuthStateChange((_event,next)=>{setTimeout(()=>setSession(next),0);});
    const restored=await client.auth.getSession();if(restored.data.session)setSession(restored.data.session);
    try{const status=await passcodeRequest({action:'status'});$('setup-account').hidden=local||!!status.configured;if(local&&!status.configured)$('login-message').textContent='Create the local passcode on your laptop first: http://127.0.0.1:8772';}catch{$('login-message').textContent=local?'Laptop connection unavailable. Check that NEXUS and Tailscale are running.':'Passcode service is being configured.';}
    for(const id of ['passcode','new-passcode','confirm-passcode'])$(id).addEventListener('input',e=>{e.target.value=e.target.value.replace(/[^0-9]/g,'').slice(0,6);});
    $('setup-account').onclick=()=>{$('account-form').hidden=!$('account-form').hidden;};
    $('login-form').onsubmit=async event=>{
      event.preventDefault();$('signin').disabled=true;$('login-message').textContent='Unlocking…';
      let locked=false;
      try{const tokens=await passcodeRequest({action:'login',passcode:$('passcode').value});const {data,error}=await client.auth.setSession(tokens);if(error)throw error;setSession(data.session);$('login-message').textContent='';}
      catch(error){$('login-message').textContent=error.message||'Could not unlock the workspace.';if(error.retryAfter>0){locked=true;let remaining=error.retryAfter;const timer=setInterval(()=>{remaining--;$('login-message').textContent='Too many attempts. Try again in '+remaining+' seconds.';if(remaining<=0){clearInterval(timer);$('signin').disabled=false;$('login-message').textContent='You can try again.';}},1000);}}
      finally{$('passcode').value='';if(!locked)$('signin').disabled=false;}
    };
    $('account-form').onsubmit=async event=>{
      event.preventDefault();$('account-signin').disabled=true;$('login-message').textContent='Signing in…';
      try{const {data,error}=await client.auth.signInWithPassword({email:$('email').value.trim(),password:$('password').value});if(error)throw error;setSession(data.session);$('login-message').textContent='';$('passcode-dialog').showModal();}
      catch{$('login-message').textContent='Sign-in failed. Check your credentials and connection.';}
      finally{$('password').value='';$('account-signin').disabled=false;}
    };
    $('open-passcode').onclick=()=>{if(session){$('passcode-message').textContent='';$('passcode-dialog').showModal();}};
    $('close-passcode').onclick=()=>{$('passcode-dialog').close();$('new-passcode').value='';$('confirm-passcode').value='';};
    $('passcode-form').onsubmit=async event=>{
      event.preventDefault();if($('new-passcode').value!==$('confirm-passcode').value){$('passcode-message').textContent='Passcodes do not match.';return;}
      $('save-passcode').disabled=true;$('passcode-message').textContent='Saving…';
      try{await passcodeRequest({action:'set',passcode:$('new-passcode').value},true);$('passcode-message').textContent='Passcode saved. Use these six digits the next time you sign in.';$('setup-account').hidden=true;$('account-form').hidden=true;}
      catch(error){$('passcode-message').textContent=error.message||'Could not save the passcode.';}
      finally{$('new-passcode').value='';$('confirm-passcode').value='';$('save-passcode').disabled=false;}
    };
    $('signout').onclick=async()=>{$('passcode-dialog').close();setSession(null);await window.NexusMobilePush?.unregister();try{await client.auth.signOut({scope:'local'});}catch{$('login-message').textContent='Signed out locally.';}};
    $('refresh').onclick=()=>{void load();};
    window.addEventListener('hashchange',()=>{render(true);window.scrollTo(0,0);});
    $('motion').onclick=()=>{const paused=document.body.classList.toggle('paused');$('motion').textContent=paused?'Resume motion':'Pause motion';$('motion').setAttribute('aria-pressed',String(paused));};
    document.addEventListener('visibilitychange',()=>{if(!document.hidden)void load();});
    setInterval(()=>{if(!document.hidden)void load();},local?10000:30000);setInterval(render,5000);
  }
  void init();
})();
