/* Convert account money once at the presentation boundary; never convert prices or lots. */
(() => {
  'use strict';
  const numeric=v=>typeof v==='number'&&Number.isFinite(v);
  function present(data){
    const account=data.account||{},source=String(account.currency||'').toUpperCase();
    if(data.money_display?.target==='MYR'&&source==='MYR')return data;
    const supplement=(data.entry_audit||[]).find(e=>e.kind==='position_monitor');
    const meta=supplement?.fx?.source_currency===source?supplement.fx:(data.fx||{});
    let factor=source==='MYR'?1:null;
    if(['USC','USD'].includes(source)&&meta.source_currency===source&&numeric(meta.conversion_factor)){
      const usd=meta.conversion_factor*(source==='USC'?100:1);
      if(usd>=3&&usd<=6)factor=meta.conversion_factor;
    }
    const convert=v=>numeric(v)&&factor!==null?v*factor:null;
    const moneyAccount={...account,currency:'MYR'};
    for(const key of ['balance','equity','profit','free_margin','margin','credit']){
      if(key in account)moneyAccount[key]=convert(account[key]);
    }
    const convertPosition=p=>({...p,profit:convert(p.profit),...(Object.hasOwn(p,'swap')?{swap:convert(p.swap)}:{})});
    let note='RM conversion unavailable — waiting for a valid source exchange rate.';
    if(source==='MYR')note='Account amounts in RM. Chart prices remain USD/oz.';
    else if(factor!==null){
      const rate=factor*(source==='USC'?100:1);
      note=`RM estimate · 1 USD = RM${rate.toFixed(4)} · ${meta.fx_date||'Rate date unavailable'} · ${meta.fx_source||'Source reference rate'}${meta.fx_fallback?' · Fallback rate':''}${source==='USC'?' · 100 USC = 1 USD':''}. Chart prices remain USD/oz.`;
    }
    return {...data,account:moneyAccount,positions:(data.positions||[]).map(convertPosition),
      entry_audit:(data.entry_audit||[]).map(e=>e.kind==='position_monitor'?{...e,rows:(e.rows||[]).map(convertPosition)}:e),
      money_display:{target:'MYR',source,factor,available:factor!==null,note,fx_date:meta.fx_date||null}};
  }
  const format=value=>numeric(value)?'RM '+value.toLocaleString('en-MY',{minimumFractionDigits:2,maximumFractionDigits:2}):'RM —';
  window.NexusMoney={present,format};
})();
