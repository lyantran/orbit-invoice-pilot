export const HORIZON_TESTNET='https://horizon-testnet.stellar.org';
export function validAccount(a){return /^G[A-Z2-7]{55}$/.test((a||'').trim())}
export function invoiceMemo(id){return ('INV-'+id.replace(/[^A-Za-z0-9]/g,'').slice(0,24)).slice(0,28)}
export function sep7Pay({destination,amount,assetCode='XLM',memo,msg='Orbit Invoice'}){
 if(!validAccount(destination)) throw new Error('Invalid Stellar account');
 if(!(Number(amount)>0)) throw new Error('Amount must be positive');
 const q=new URLSearchParams({destination,amount:String(amount),memo,memo_type:'MEMO_TEXT',msg,network_passphrase:'Test SDF Network ; September 2015'});
 if(assetCode!=='XLM') q.set('asset_code',assetCode);
 return 'web+stellar:pay?'+q.toString();
}
export function matchPayment(records,{destination,amount,memo,assetCode='XLM'}){
 return records.find(r=>r.type==='payment'&&r.to===destination&&Number(r.amount)>=Number(amount)&&
  ((assetCode==='XLM'&&r.asset_type==='native')||r.asset_code===assetCode)&&
  (r.transaction?.memo===memo||r.memo===memo))||null;
}
export async function fetchPayments(account,fetchFn=fetch){
 const url=`${HORIZON_TESTNET}/accounts/${account}/payments?order=desc&limit=50&join=transactions`;
 const res=await fetchFn(url); if(!res.ok) throw new Error('Horizon '+res.status);
 const data=await res.json(); return data._embedded.records;
}
export async function receiptHash(text){
 const buf=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(text));
 return [...new Uint8Array(buf)].map(b=>b.toString(16).padStart(2,'0')).join('');
}
if(typeof document!=='undefined'){
 const $=id=>document.getElementById(id);
 let timer;
 async function build(){
  try{
   const inv={destination:$('dest').value.trim(),amount:$('amount').value,memo:invoiceMemo($('invoice').value),assetCode:$('asset').value};
   const uri=sep7Pay(inv); $('uri').value=uri; $('open').href=uri;
   $('qr').src='https://api.qrserver.com/v1/create-qr-code/?size=220x220&data='+encodeURIComponent(uri);
   $('status').textContent='Invoice ready. Watching Stellar testnet for memo '+inv.memo;
   clearInterval(timer);
   const check=async()=>{try{const rec=await fetchPayments(inv.destination);const hit=matchPayment(rec,inv);
     if(hit){clearInterval(timer);$('status').innerHTML='Paid and verified on testnet. Tx <a target="_blank" href="https://stellar.expert/explorer/testnet/tx/'+hit.transaction_hash+'">'+hit.transaction_hash.slice(0,16)+'…</a>';
      $('proof').textContent=await receiptHash(JSON.stringify({inv,tx:hit.transaction_hash,amount:hit.amount}));}
     else $('status').textContent='Waiting for payment with memo '+inv.memo+' · checked '+new Date().toLocaleTimeString();
    }catch(e){$('status').textContent='Horizon check: '+e.message}};
   check(); timer=setInterval(check,8000);
  }catch(e){$('status').textContent=e.message}
 }
 $('build').onclick=build;
 $('copy').onclick=async()=>{await navigator.clipboard.writeText($('uri').value);$('status').textContent='Payment URI copied.'};
 $('demo').onclick=()=>{$('dest').value='GDJT4FCTC7UNCS64FGCTQFEESBWNPTAMBDBAWXBJRXM6IOPDWAL3NZ56';$('amount').value='12.50';$('invoice').value='FREELANCE-001';build()};
}
