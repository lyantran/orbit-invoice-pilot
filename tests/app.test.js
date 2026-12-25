import test from 'node:test';import assert from 'node:assert';
import {sep7Pay,matchPayment,invoiceMemo} from '../app.js';
const dest='GBRPYHIL2CI3FNQ4BXLFMNDLFJUNPU2HY3ZMFSHONUCEOASW7QC7OX2H';
test('builds SEP-7 testnet URI',()=>{const u=sep7Pay({destination:dest,amount:'12.5',memo:'INV-1'});assert.match(u,/web\+stellar:pay/);assert.match(u,/Test\+SDF/);assert.match(u,/memo=INV-1/)});
test('memo is bounded',()=>assert.ok(invoiceMemo('x'.repeat(80)).length<=28));
test('matches only exact memo payment',()=>{const rec=[{type:'payment',to:dest,amount:'12.5',asset_type:'native',transaction:{memo:'INV-1'}}];
assert.ok(matchPayment(rec,{destination:dest,amount:'12.5',memo:'INV-1'}));
assert.equal(matchPayment(rec,{destination:dest,amount:'12.5',memo:'INV-2'}),null)});
