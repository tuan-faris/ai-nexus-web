/* Translate the research worker's established status/report templates for display. */
(() => {
  'use strict';
  const exact={
    'MENGUJI':'TESTING',
    'SELESAI':'COMPLETED',
    'Adakah menunggu satu candle memperbaiki entry trend?':'Does waiting one candle improve trend entries?',
    'Bandingkan harga buka berikutnya dengan entry satu bar kemudian dan waktu keluar yang sama.':'Compare the next opening price with an entry one bar later, using the same exit time.',
    'Adakah melawan arah breakout lebih baik?':'Does trading against the breakout perform better?',
    'Uji kemungkinan breakout palsu dengan kos yang sama.':'Test potential false breakouts using the same costs.',
    'Adakah entry lewat masih memberi ruang selepas breakout?':'Do delayed entries retain room after a breakout?',
    'Adakah breakout lebih lemah pada Jumaat?':'Are breakouts weaker on Fridays?',
    'Bandingkan Jumaat dengan hari lain mengikut masa broker.':'Compare Friday with other weekdays using broker time.',
    'Adakah kerugian breakout cenderung berulang?':'Do breakout losses tend to repeat?',
    'Tiada bar lama':'No older candles',
    'Arkib asal':'Original archive',
    'Tiada persediaan':'No setup',
    'Menunggu':'Waiting'
  };
  const terms=[['Sapuan kecairan','Liquidity sweep'],['Pulangan ke purata','Mean reversion'],['Lonjakan volum tick','Tick-volume spike'],['Penolakan wick','Wick rejection'],['Jurang nilai','Fair value gap'],['BERCANGGAH','CONFLICTING']];
  window.NexusEnglish=value=>{
    if(typeof value!=='string')return value??'—';
    if(exact[value])return exact[value];
    let text=value
      .replace(/^Adakah keputusan masih lemah dalam keadaan (.+)\?$/,'Do results remain weak in the $1 regime?')
      .replace(/^Adakah spread tinggi melemahkan strategi (.+)\?$/,'Does high spread weaken the $1 strategy?')
      .replace(/^(\d+) keputusan tanpa entry diikuti pergerakan melebihi spread\. Arah tidak diketahui ketika itu\.$/,'$1 no-entry decisions were followed by moves exceeding the spread. Direction was unknown at that time.')
      .replace(/^(\d+) isyarat arkib\. Purata pergerakan bersih ([-\d.]+)\.$/,'$1 archived signals. Average net price movement: $2.')
      .replace(/^(\d+) daripada (\d+) deal keluar direkodkan negatif\. Semak pola pada simulasi arkib\.$/,'$1 of $2 recorded exits were negative. Review the pattern in archived simulations.');
    for(const [from,to] of terms)text=text.replace(new RegExp(from,'gi'),to);
    return text;
  };
})();
