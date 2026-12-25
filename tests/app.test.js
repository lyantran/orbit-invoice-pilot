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
  assert.deepEqual(parseShareParams(new URL(url).search), invoice);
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
