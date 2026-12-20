/* Device registration uses the existing owner session; no manual pairing code. */
(() => {
  'use strict';
  let client,config,device=null,busy=false,work=null,registered='',signedIn=false;
  const bridge=()=>window.NexusAndroid;
  const notify=state=>bridge()?.postMessage(JSON.stringify({type:'push-status',state}));
  async function sync(){
    if(busy)return work;
    if(!client||!device||!signedIn)return;
    const current={...device},signature=JSON.stringify(current);if(signature===registered)return;
    busy=true;
    try{
      work=(async()=>{
      const {data}=await client.auth.getSession();if(!data.session)return;
      const {error}=await client.rpc('nexus_register_push_device',{p_terminal_id:config.terminalId,p_device_id:current.deviceId,p_token:current.token,p_enabled:current.enabled}).abortSignal(AbortSignal.timeout(10000));
      if(error)throw error;
      if(signedIn){registered=signature;notify(current.enabled?'registered':'disabled');}
      })();await work;
    }catch{if(signedIn)notify('retrying');}finally{busy=false;work=null;if(signedIn&&device&&signature!==JSON.stringify(device))void sync();}
  }
  function refresh(){if(bridge())bridge().postMessage(JSON.stringify({type:'push-refresh'}));}
  function connect(sdk,settings){
    client=sdk;config=settings;if(!bridge())return;
    bridge().onmessage=event=>{
      let value;try{value=JSON.parse(event.data);}catch{return;}
      if(value.type!=='push-device'||!/^[0-9a-f-]{36}$/i.test(value.deviceId||'')||!/^[A-Za-z0-9_:.-]{40,4096}$/.test(value.token||'')||typeof value.enabled!=='boolean')return;
      device={deviceId:value.deviceId,token:value.token,enabled:value.enabled};void sync();
    };
    setInterval(()=>{if(signedIn){if(!device)refresh();void sync();}},30000);
  }
  function session(next){signedIn=!!next;if(!signedIn){registered='';return;}refresh();}
  async function unregister(){
    if(!client||!device)return;
    try{if(work)await work;}catch{}
    try{await client.rpc('nexus_unregister_push_device',{p_terminal_id:config.terminalId,p_device_id:device.deviceId});}catch{}
    registered='';
  }
  async function test(){if(!signedIn||!device)return;try{const {data,error}=await client.rpc('nexus_request_push_test',{p_terminal_id:config.terminalId,p_device_id:device.deviceId});notify(error?'retrying':data?'test-requested':'test-wait');}catch{notify('retrying');}}
  window.NexusMobilePush={connect,session,refresh,unregister,test};
})();
