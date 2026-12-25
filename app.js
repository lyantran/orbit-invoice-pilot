export const HORIZON_TESTNET='https://horizon-testnet.stellar.org';
export const HISTORY_KEY='orbit-invoice-history-v1';
export const TESTNET_PASSPHRASE='Test SDF Network ; September 2015';
export const USDC_TESTNET_ISSUER='GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5';
export function assetIssuerFor(code,issuer){return code==='XLM'?null:(issuer||(code==='USDC'?USDC_TESTNET_ISSUER:null))}
const BASE32='ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
function decodeBase32(v){let bits=0,buffer=0;const bytes=[];for(const c of v){const i=BASE32.indexOf(c);if(i<0)return null;buffer=(buffer<<5)|i;bits+=5;if(bits>=8){bits-=8;bytes.push((buffer>>bits)&255)}}return Uint8Array.from(bytes)}
function crc16(bytes){let crc=0;for(const b of bytes){crc^=b<<8;for(let i=0;i<8;i++)crc=((crc&32768)?((crc<<1)^4129):(crc<<1))&65535}return crc}
export function validAccount(a){const v=(a||'').trim();if(!/^G[A-Z2-7]{55}$/.test(v))return false;const d=decodeBase32(v);return !!d&&d.length===35&&d[0]===48&&crc16(d.slice(0,33))===(d[33]|(d[34]<<8))}
export function invoiceMemo(id){return ('INV-'+String(id||'').replace(/[^A-Za-z0-9]/g,'').slice(0,24)).slice(0,28)}
export function validateInvoice({destination,invoiceId,amount,assetCode='XLM',assetIssuer,memo}={}){
 const errors=[],dest=(destination||'').trim(),id=String(invoiceId||'').trim(),amt=String(amount??'').trim();
 if(!dest)errors.push('Destination account is required.');
 else if(!/^G[A-Z2-7]{55}$/.test(dest))errors.push('Destination must be a 56 character Stellar account starting with G.');
 else if(!validAccount(dest))errors.push('Destination account checksum is invalid. Check for a copied character error.');
 if(!id)errors.push('Invoice ID is required.');
 else if(!/[A-Za-z0-9]/.test(id))errors.push('Invoice ID must contain at least one letter or number.');
 else if(id.replace(/[^A-Za-z0-9]/g,'').length>24)errors.push('Invoice ID is too long. Use at most 24 letters or numbers so the memo stays unique.');
 if(!amt)errors.push('Amount is required.');
 else if(!/^\d+(\.\d{1,7})?$/.test(amt))errors.push('Amount must be a positive number with at most 7 decimal places.');
 else if(!(Number(amt)>0))errors.push('Amount must be greater than zero.');
 if(!/^[A-Z0-9]{1,12}$/.test(assetCode||''))errors.push('Asset code must be 1 to 12 uppercase letters or numbers.');
 const issuer=assetIssuerFor(assetCode,assetIssuer);
 if(assetCode!=='XLM'&&!issuer)errors.push('Issued assets require an issuer account.');
 else if(issuer&&!validAccount(issuer))errors.push('Asset issuer checksum is invalid.');
 const finalMemo=memo||invoiceMemo(id);
 if(!finalMemo||finalMemo==='INV-')errors.push('Memo could not be created from this Invoice ID.');
 else if(new TextEncoder().encode(finalMemo).length>28)errors.push('Memo must be at most 28 bytes for Stellar MEMO_TEXT.');
 return {ok:errors.length===0,errors,memo:finalMemo,assetIssuer:issuer};
}
export function sep7Pay({destination,amount,assetCode='XLM',assetIssuer,memo,msg='Orbit Invoice'}){
 const check=validateInvoice({destination,invoiceId:memo?.replace(/^INV-/,'')||'invoice',amount,assetCode,assetIssuer,memo});
 if(!check.ok)throw new Error(check.errors.join(' '));
 const q=new URLSearchParams({destination:destination.trim(),amount:String(amount),memo,memo_type:'MEMO_TEXT',msg,network_passphrase:TESTNET_PASSPHRASE});
 if(assetCode!=='XLM'){q.set('asset_code',assetCode);q.set('asset_issuer',check.assetIssuer)}
 return 'web+stellar:pay?'+q.toString();
}
export function amountToStroops(v){const [w,f='']=String(v).split('.');return BigInt(w)*10000000n+BigInt((f+'0000000').slice(0,7))}
export function matchPayment(records,{destination,amount,memo,assetCode='XLM',assetIssuer}){
 const issuer=assetIssuerFor(assetCode,assetIssuer),want=amountToStroops(amount);
 return records.find(r=>r.type==='payment'&&r.to===destination&&amountToStroops(r.amount)===want&&((assetCode==='XLM'&&r.asset_type==='native')||(r.asset_code===assetCode&&r.asset_issuer===issuer))&&(r.transaction?.memo===memo||r.memo===memo))||null;
}
export async function fetchPayments(account,fetchFn=fetch,{maxPages=10}={}){
 let url=`${HORIZON_TESTNET}/accounts/${account}/payments?order=desc&limit=200&join=transactions`,all=[];
 for(let page=0;page<maxPages&&url;page++){
  const res=await fetchFn(url);if(!res.ok)throw new Error('Horizon '+res.status);
  const data=await res.json(),records=data._embedded?.records||[];all.push(...records);
  url=records.length?data._links?.next?.href:null;
 }
 return all;
}
export async function receiptHash(text){
 const buf=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(text));
 return [...new Uint8Array(buf)].map(b=>b.toString(16).padStart(2,'0')).join('');
}
export function buildShareUrl(baseUrl,invoice){
 const url=new URL(baseUrl);url.search='';url.hash='';
 url.searchParams.set('dest',invoice.destination);url.searchParams.set('invoice',invoice.invoiceId);
 url.searchParams.set('amount',String(invoice.amount));url.searchParams.set('asset',invoice.assetCode||'XLM');
 const issuer=assetIssuerFor(invoice.assetCode||'XLM',invoice.assetIssuer);if(issuer)url.searchParams.set('issuer',issuer);
 for(const [k,v] of [['client',invoice.client],['desc',invoice.description],['due',invoice.dueDate]])if(v)url.searchParams.set(k,v);
 return url.toString();
}
export function parseShareParams(search){
 const q=new URLSearchParams(search||'');
 const inv={destination:q.get('dest')||'',invoiceId:q.get('invoice')||'',amount:q.get('amount')||'',assetCode:q.get('asset')||'XLM',assetIssuer:q.get('issuer')||undefined,client:q.get('client')||'',description:q.get('desc')||'',dueDate:q.get('due')||''};
 return (inv.destination||inv.invoiceId||inv.amount)?inv:null;
}
export function invoiceKey(inv){return [inv.destination,inv.memo||invoiceMemo(inv.invoiceId),inv.assetCode||'XLM',assetIssuerFor(inv.assetCode||'XLM',inv.assetIssuer)||'native'].join('|')}
export function upsertHistory(history,invoice){
 const key=invoiceKey(invoice),now=invoice.updatedAt||new Date().toISOString();
 const old=history.find(x=>invoiceKey(x)===key);
 const record={...old,...invoice,memo:invoice.memo||invoiceMemo(invoice.invoiceId),status:invoice.status||old?.status||'issued',createdAt:old?.createdAt||invoice.createdAt||now,updatedAt:now};
 return [record,...history.filter(x=>invoiceKey(x)!==key)].slice(0,100);
}
export function canonicalReceipt(invoice,payment){
 const tx=payment?.transaction_hash||invoice.transactionHash||null;
 return {product:'Orbit Invoice Pilot',network:'Stellar testnet',status:payment?'paid':(invoice.status||'issued'),invoiceId:invoice.invoiceId,client:invoice.client||null,description:invoice.description||null,dueDate:invoice.dueDate||null,destination:invoice.destination,amount:String(invoice.amount),asset:invoice.assetCode||'XLM',assetIssuer:assetIssuerFor(invoice.assetCode||'XLM',invoice.assetIssuer),memo:invoice.memo||invoiceMemo(invoice.invoiceId),transactionHash:tx,payer:payment?.from||invoice.payer||null,paidAmount:payment?.amount||invoice.paidAmount||null,ledger:payment?.transaction?.ledger||invoice.ledger||null,explorer:tx?`https://stellar.expert/explorer/testnet/tx/${tx}`:null};
}
export function buildReceipt(invoice,payment,proof){
 return {...canonicalReceipt(invoice,payment),receiptProofSha256:proof||invoice.proof||null,exportedAt:new Date().toISOString()};
}
export async function verifyReceiptProof(receipt){
 if(!receipt?.receiptProofSha256)return false;
 const {receiptProofSha256,exportedAt,...canonical}=receipt;
 return await receiptHash(JSON.stringify(canonical))===receiptProofSha256;
}
const csvCell=v=>{const s=String(v??'');return /[",\n]/.test(s)?'"'+s.replaceAll('"','""')+'"':s};
export function historyToCsv(history){
 const cols=['invoiceId','status','client','description','dueDate','destination','amount','assetCode','assetIssuer','memo','transactionHash','payer','paidAmount','proof','createdAt','updatedAt'];
 return [cols.join(','),...history.map(x=>cols.map(c=>csvCell(x[c])).join(','))].join('\n')+'\n';
}
if(typeof document!=='undefined'){
 const $=id=>document.getElementById(id);
 let timer,currentInvoice=null,currentPayment=null,currentProof='';
 const loadHistory=()=>{try{return JSON.parse(localStorage.getItem(HISTORY_KEY)||'[]')}catch{return[]}};
 const saveHistory=h=>localStorage.setItem(HISTORY_KEY,JSON.stringify(h));
 const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 function renderHistory(){
  const h=loadHistory(),box=$('history');
  box.innerHTML=h.length?h.map((x,i)=>`<button class="history-item" type="button" data-index="${i}"><strong>${esc(x.invoiceId)}</strong><span class="pill ${esc(x.status)}">${esc(x.status)}</span><span>${esc(x.amount)} ${esc(x.assetCode||'XLM')} · ${esc(x.memo)}</span><small>${esc(x.destination.slice(0,8))}…${esc(x.destination.slice(-6))}</small></button>`).join(''):'<p class="muted">No invoices saved in this browser yet.</p>';
  box.querySelectorAll('.history-item').forEach(b=>b.onclick=()=>{const x=loadHistory()[Number(b.dataset.index)];if(x){fillForm(x);build()}});
 }
 function fillForm(x){$('dest').value=x.destination||'';$('invoice').value=x.invoiceId||'';$('amount').value=x.amount||'';$('asset').value=x.assetCode||'XLM';if($('client'))$('client').value=x.client||'';if($('description'))$('description').value=x.description||'';if($('due'))$('due').value=x.dueDate||''}
 function persist(x){saveHistory(upsertHistory(loadHistory(),x));renderHistory()}
 function download(name,content,type){const u=URL.createObjectURL(new Blob([content],{type}));const a=document.createElement('a');a.href=u;a.download=name;a.click();URL.revokeObjectURL(u)}
 async function copyText(text,msg){if(!text){$('status').textContent='Nothing to copy yet. Create an invoice first.';return}await navigator.clipboard.writeText(text);$('status').textContent=msg}
 async function build(){
  const inv={destination:$('dest').value.trim(),invoiceId:$('invoice').value.trim(),amount:$('amount').value.trim(),assetCode:$('asset').value,client:$('client')?.value.trim()||'',description:$('description')?.value.trim()||'',dueDate:$('due')?.value||'',status:'issued'};inv.assetIssuer=assetIssuerFor(inv.assetCode);
  inv.memo=invoiceMemo(inv.invoiceId);
  const check=validateInvoice(inv);
  $('errors').innerHTML=check.errors.map(e=>`<li>${esc(e)}</li>`).join('');
  if(!check.ok){$('status').textContent='Please fix the invoice details listed above.';return}
  currentInvoice=inv;currentPayment=null;currentProof='';
  $('proof').textContent='Generated after verified payment.';
  const uri=sep7Pay(inv);$('uri').value=uri;$('open').href=uri;
  if(window.QRCode?.toCanvas)window.QRCode.toCanvas($('qr'),uri,{width:220,margin:1});else $('status').textContent='QR library unavailable. Copy the SEP-7 URI below.';
  $('share').value=buildShareUrl(location.href,inv);
  history.replaceState(null,'',$('share').value);
  persist(inv);
  inv.status='waiting';currentInvoice=inv;persist(inv);
  $('status').textContent='Invoice issued and waiting for payment with memo '+inv.memo+'.';
  clearInterval(timer);
  const checkPayment=async()=>{try{
   const hit=matchPayment(await fetchPayments(inv.destination),inv);
   if(hit){clearInterval(timer);currentPayment=hit;inv.status='paid';inv.transactionHash=hit.transaction_hash;inv.payer=hit.from;inv.paidAmount=hit.amount;inv.ledger=hit.transaction?.ledger||null;
    currentProof=await receiptHash(JSON.stringify(canonicalReceipt(inv,hit)));inv.proof=currentProof;currentInvoice=inv;persist(inv);$('proof').textContent=currentProof;
    $('status').innerHTML='Paid and verified on testnet. Tx <a target="_blank" rel="noreferrer" href="https://stellar.expert/explorer/testnet/tx/'+hit.transaction_hash+'">'+hit.transaction_hash.slice(0,16)+'…</a>';
   }else $('status').textContent='Waiting for payment with memo '+inv.memo+' · checked '+new Date().toLocaleTimeString();
  }catch(e){$('status').textContent='Horizon check: '+e.message}};
  checkPayment();timer=setInterval(checkPayment,8000);
 }
 $('build').onclick=build;
 $('copy').onclick=()=>copyText($('uri').value,'Payment URI copied.');
 $('copy-share').onclick=()=>copyText($('share').value,'Share link copied.');
 $('copy-proof').onclick=()=>copyText(currentProof,'Receipt proof copied. Create and verify an invoice first if this is empty.');
 if($('verify-proof'))$('verify-proof').onclick=async()=>{if(!currentInvoice||!currentProof){$('status').textContent='Verify a paid invoice first.';return}const ok=await verifyReceiptProof(buildReceipt(currentInvoice,currentPayment,currentProof));$('status').textContent=ok?'Receipt proof verified. Canonical receipt hash matches.':'Receipt proof verification failed.'};
 $('export-json').onclick=()=>{if(!currentInvoice){$('status').textContent='Create an invoice before exporting a receipt.';return}download(`orbit-receipt-${currentInvoice.invoiceId}.json`,JSON.stringify(buildReceipt(currentInvoice,currentPayment,currentProof),null,2),'application/json');$('status').textContent='Receipt JSON exported.'};
 $('export-csv').onclick=()=>{const h=loadHistory();if(!h.length){$('status').textContent='No invoice history to export yet.';return}download('orbit-invoice-history.csv',historyToCsv(h),'text/csv');$('status').textContent='Invoice history CSV exported.'};
 $('clear-history').onclick=()=>{localStorage.removeItem(HISTORY_KEY);renderHistory();$('status').textContent='Local invoice history cleared.'};
 $('demo').onclick=()=>{fillForm({destination:'GDJT4FCTC7UNCS64FGCTQFEESBWNPTAMBDBAWXBJRXM6IOPDWAL3NZ56',invoiceId:'FREELANCE-001',amount:'12.50',assetCode:'XLM'});build()};
 renderHistory();
 const shared=parseShareParams(location.search);
 if(shared){fillForm(shared);if(shared.destination&&shared.invoiceId&&shared.amount)build();else $('status').textContent='Share link loaded. Complete the invoice details to start watching.'}
}
