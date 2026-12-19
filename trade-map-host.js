/* Only the authenticated parent sends monitoring data to this same-origin view. */
(() => {
  'use strict';
  let latest=null,normalHeight=980;
  const frame=()=>document.getElementById('trade-map-frame');
  function send(){const f=frame();if(f?.contentWindow&&latest)f.contentWindow.postMessage({type:'nexus-trade-map-data',...latest},location.origin);}
  function expand(expanded){const f=frame();if(!f)return;f.classList.toggle('map-fullscreen',expanded);document.body.classList.toggle('trade-map-fullscreen',expanded);if(!expanded)f.style.height=normalHeight+'px';}
  window.addEventListener('message',event=>{
    const f=frame();if(!f||event.origin!==location.origin||event.source!==f.contentWindow)return;
    if(event.data?.type==='nexus-trade-map-ready')send();
    if(event.data?.type==='nexus-trade-map-height'&&Number.isFinite(event.data.height)){normalHeight=Math.max(500,Math.min(2400,event.data.height));if(!f.classList.contains('map-fullscreen'))f.style.height=normalHeight+'px';}
    if(event.data?.type==='nexus-trade-map-expand'&&typeof event.data.expanded==='boolean')expand(event.data.expanded);
  });
  window.NexusTradeMap={sync(payload,state){latest={payload,state};send();},clear(){latest=null;expand(false);document.body.classList.remove('trade-map-fullscreen');}};
})();
