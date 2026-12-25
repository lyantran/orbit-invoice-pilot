import test from 'node:test';
import assert from 'node:assert';
import {
  sep7Pay, matchPayment, invoiceMemo, validAccount, validateInvoice,
  buildShareUrl, parseShareParams, upsertHistory, buildReceipt, historyToCsv,
} from '../app.js';

const dest = 'GBRPYHIL2CI3FNQ4BXLFMNDLFJUNPU2HY3ZMFSHONUCEOASW7QC7OX2H';
const demoDest = 'GDJT4FCTC7UNCS64FGCTQFEESBWNPTAMBDBAWXBJRXM6IOPDWAL3NZ56';

test('builds SEP-7 testnet URI', () => {
  const u = sep7Pay({ destination: dest, amount: '12.5', memo: 'INV-1' });
  assert.match(u, /web\+stellar:pay/);
  assert.match(u, /Test\+SDF/);
  assert.match(u, /memo=INV-1/);
});

test('validates Stellar account checksum', () => {
  assert.equal(validAccount(demoDest), true);
  assert.equal(validAccount(demoDest.slice(0, -1) + 'A'), false);
  assert.equal(validAccount('GABC'), false);
});

test('validation gives clear address amount and memo errors', () => {
  const bad = validateInvoice({ destination: 'bad', invoiceId: '---', amount: '1.12345678' });
  assert.equal(bad.ok, false);
  assert.ok(bad.errors.some((e) => e.includes('56 character')));
  assert.ok(bad.errors.some((e) => e.includes('Invoice ID')));
  assert.ok(bad.errors.some((e) => e.includes('7 decimal')));
  assert.equal(validateInvoice({ destination: demoDest, invoiceId: 'FREELANCE-001', amount: '12.50' }).ok, true);
});

test('memo is bounded', () => assert.ok(invoiceMemo('x'.repeat(80)).length <= 28));

test('matches only exact memo payment', () => {
  const rec = [{ type: 'payment', to: dest, amount: '12.5', asset_type: 'native', transaction: { memo: 'INV-1' } }];
  assert.ok(matchPayment(rec, { destination: dest, amount: '12.5', memo: 'INV-1' }));
  assert.equal(matchPayment(rec, { destination: dest, amount: '12.5', memo: 'INV-2' }), null);
});

test('share link round trips invoice fields', () => {
  const invoice = { destination: demoDest, invoiceId: 'FREELANCE-001', amount: '12.50', assetCode: 'XLM' };
  const url = buildShareUrl('https://lyantran.github.io/orbit-invoice-pilot/?old=1#x', invoice);
  const parsed=parseShareParams(new URL(url).search); assert.equal(parsed.destination,invoice.destination); assert.equal(parsed.invoiceId,invoice.invoiceId); assert.equal(parsed.amount,invoice.amount); assert.equal(parsed.assetCode,invoice.assetCode);
});

test('history upsert keeps one record and advances status', () => {
  const base = { destination: demoDest, invoiceId: 'A-1', amount: '3', assetCode: 'XLM', status: 'issued', updatedAt: '2026-01-01T00:00:00Z' };
  let history = upsertHistory([], base);
  history = upsertHistory(history, { ...base, status: 'waiting', updatedAt: '2026-01-01T00:01:00Z' });
  history = upsertHistory(history, { ...base, status: 'paid', transactionHash: 'abc', updatedAt: '2026-01-01T00:02:00Z' });
  assert.equal(history.length, 1);
  assert.equal(history[0].status, 'paid');
  assert.equal(history[0].createdAt, '2026-01-01T00:00:00Z');
});

test('receipt and CSV exports contain proof fields and escape commas', () => {
  const invoice = { destination: demoDest, invoiceId: 'A,1', amount: '3', assetCode: 'XLM', status: 'paid' };
  const receipt = buildReceipt(invoice, { transaction_hash: 'abc', from: dest, amount: '3', transaction: { ledger: 7 } }, 'proof123');
  assert.equal(receipt.status, 'paid');
  assert.equal(receipt.receiptProofSha256, 'proof123');
  assert.match(receipt.explorer, /\/abc$/);
  const csv = historyToCsv([{ ...invoice, memo: 'INV-A1', proof: 'proof123' }]);
  assert.match(csv, /"A,1"/);
  assert.match(csv, /proof123/);
});

import { USDC_TESTNET_ISSUER, canonicalReceipt, receiptHash, verifyReceiptProof, fetchPayments } from '../app.js';

test('USDC SEP-7 includes Circle testnet issuer and match rejects fake issuer', () => {
  const u = sep7Pay({ destination: dest, amount: '5', assetCode: 'USDC', memo: 'INV-2' });
  assert.match(u, /asset_code=USDC/);
  assert.match(u, new RegExp('asset_issuer=' + USDC_TESTNET_ISSUER));
  const fake = [{ type:'payment', to:dest, amount:'5', asset_code:'USDC', asset_issuer:dest, transaction:{memo:'INV-2'} }];
  const real = [{ ...fake[0], asset_issuer:USDC_TESTNET_ISSUER }];
  assert.equal(matchPayment(fake,{destination:dest,amount:'5',memo:'INV-2',assetCode:'USDC'}),null);
  assert.ok(matchPayment(real,{destination:dest,amount:'5',memo:'INV-2',assetCode:'USDC'}));
});

test('amount must match exactly in stroops', () => {
  const rec=[{type:'payment',to:dest,amount:'12.5000001',asset_type:'native',transaction:{memo:'INV-1'}}];
  assert.equal(matchPayment(rec,{destination:dest,amount:'12.5',memo:'INV-1'}),null);
});

test('receipt proof is reproducible after export', async () => {
  const invoice={destination:demoDest,invoiceId:'A-9',amount:'3',assetCode:'XLM',status:'paid',client:'Acme'};
  const payment={transaction_hash:'abc',from:dest,amount:'3',transaction:{ledger:7}};
  const proof=await receiptHash(JSON.stringify(canonicalReceipt(invoice,payment)));
  assert.equal(await verifyReceiptProof(buildReceipt(invoice,payment,proof)),true);
});

test('Horizon paging follows next links', async () => {
  const pages=[
    {_embedded:{records:[{id:1}]},_links:{next:{href:'https://example.test/page2'}}},
    {_embedded:{records:[{id:2}]},_links:{next:{href:'https://example.test/page3'}}},
    {_embedded:{records:[]},_links:{next:{href:'https://example.test/page4'}}}
  ];
  let i=0; const rows=await fetchPayments(dest,async()=>({ok:true,json:async()=>pages[i++]}));
  assert.deepEqual(rows.map(x=>x.id),[1,2]);
});
