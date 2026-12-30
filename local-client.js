/* Local HTTPS transport. Only public endpoint configuration belongs in GitHub. */
(() => {
  'use strict';
  function createClient(config) {
    const endpoint = new URL(config.localUrl);
    if(endpoint.protocol!=='https:' || !endpoint.hostname.endsWith('.ts.net') || endpoint.username || endpoint.password || endpoint.search || endpoint.hash || endpoint.pathname!=='/')throw Error('Invalid local HTTPS endpoint.');
    const base=endpoint.origin,key='nexus-local-session:'+base,listeners=new Set();
    let session=null;
    try{const saved=JSON.parse(localStorage.getItem(key)||'null');if(saved?.user?.id==='local-owner'&&typeof saved.access_token==='string'&&saved.expires_at>Date.now()/1000)session=saved;}catch{}
    function save(next){session=next;try{if(next)localStorage.setItem(key,JSON.stringify(next));else localStorage.removeItem(key);}catch{}for(const fn of listeners)fn(next?'SIGNED_IN':'SIGNED_OUT',next);}
    async function request(path,body,authenticated=true,signal){
      const headers={'Content-Type':'application/json'};
      if(authenticated){if(!session)throw Error('Sign in required.');headers.Authorization='Bearer '+session.access_token;}
      const r=await fetch(base+path,{method:body===undefined?'GET':'POST',headers,body:body===undefined?undefined:JSON.stringify(body),cache:'no-store',credentials:'omit',signal:signal||AbortSignal.timeout(15000)});
      let data;try{data=await r.json();}catch{throw Error('Local service returned an invalid response.');}
      if(!r.ok){if(r.status===401&&authenticated)save(null);const error=Error(data.error||'Local service is unavailable.');error.retryAfter=Number(data.retry_after)||0;error.status=r.status;throw error;}
      return data;
    }
    const auth={
      onAuthStateChange(fn){listeners.add(fn);return {data:{subscription:{unsubscribe:()=>listeners.delete(fn)}}};},
      async getSession(){if(session&&session.expires_at<=Date.now()/1000)save(null);return {data:{session},error:null};},
      async setSession(tokens){if(!tokens?.access_token||!tokens?.user||!Number.isFinite(tokens.expires_at)||tokens.expires_at<=Date.now()/1000)return {data:{session:null},error:Error('Invalid local session.')};save(tokens);return {data:{session},error:null};},
      async signInWithPassword(){return {data:{session:null},error:Error('Create your local passcode on the laptop setup page.')};},
      async signOut(){try{if(session)await request('/auth',{action:'logout'});}finally{save(null);}return {error:null};}
    };
    function rpc(name,args){let signal;const run=()=>request('/rpc/'+encodeURIComponent(name),args,true,signal).then(data=>({data,error:null}),error=>({data:null,error}));return {then:(yes,no)=>run().then(yes,no),abortSignal(value){signal=value;return this;}};}
    return {auth,rpc,request,readSnapshot:()=>request('/snapshot'),
      async passcode(body,authenticated){const data=await request('/auth',body,authenticated);if(data.signed_out)save(null);return data;}};
  }
  window.NexusLocal={createClient};
})();
