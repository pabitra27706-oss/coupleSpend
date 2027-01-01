// Pure-logic tests (no browser/Firebase). Run: node tests/logic.test.js
const assert = require('assert');
const { SplitsCalc, BalancesCalc } = require('../js/features/splits.js');
const { ReceiptParser, VoiceParser, CsvMapper } = require('../js/features/quickadd.js');

// --- SplitsCalc.equal rounding -> exact sum, remainder to payer
let s = SplitsCalc.computeShares(100, 'equal', [
  {uid:'a',checked:true},{uid:'b',checked:true},{uid:'c',checked:true}], 'a');
assert.deepStrictEqual(s, {a:33.34,b:33.33,c:33.33}, JSON.stringify(s));

// --- percent must sum 100
s = SplitsCalc.computeShares(1000, 'percent', [
  {uid:'a',checked:true,weight:60},{uid:'b',checked:true,weight:40}], 'a');
assert.deepStrictEqual(s, {a:600,b:400});
assert.throws(() => SplitsCalc.computeShares(100,'percent',[
  {uid:'a',checked:true,weight:50},{uid:'b',checked:true,weight:40}],'a'), /add up to 100/);

// --- exact must sum amount
s = SplitsCalc.computeShares(250,'exact',[
  {uid:'a',checked:true,weight:100},{uid:'b',checked:true,weight:150}],'b');
assert.deepStrictEqual(s,{a:100,b:150});
assert.throws(() => SplitsCalc.computeShares(250,'exact',[
  {uid:'a',checked:true,weight:10}],'a'), /add up to/);

// --- shares 2:1:1 on 400
s = SplitsCalc.computeShares(400,'shares',[
  {uid:'a',checked:true,weight:2},{uid:'b',checked:true,weight:1},{uid:'c',checked:true,weight:1}],'a');
assert.deepStrictEqual(s,{a:200,b:100,c:100});

// --- personal
assert.deepStrictEqual(SplitsCalc.computeShares(50,'personal',[],'a'),{a:50});

// --- Balances: A paid 4000 split equal A/B; B paid 1000 split A/B => A net +1500, B -1500
const txns = [
  {type:'expense', amount:4000, paidBy:'a', userId:'a', splits:{a:2000,b:2000}},
  {type:'expense', amount:1000, paidBy:'b', userId:'b', splits:{a:500,b:500}},
  // legacy (no splits) must NOT create debt:
  {type:'expense', amount:9999, paidBy:'a', userId:'a'},
  // private excluded:
  {type:'expense', amount:500, paidBy:'a', userId:'a', isPrivate:true, splits:{a:250,b:250}},
  // income excluded:
  {type:'income', amount:7000, paidBy:'a', userId:'a', splits:{a:3500,b:3500}}
];
let nets = BalancesCalc.computeNets(txns, [], ['a','b']);
assert.deepStrictEqual(nets,{a:1500,b:-1500}, JSON.stringify(nets));
let debts = BalancesCalc.simplifyDebts(nets);
assert.deepStrictEqual(debts,[{fromId:'b',toId:'a',amount:1500}]);

// --- settlement reduces debt
nets = BalancesCalc.computeNets(txns,[{fromId:'b',toId:'a',amount:1500}],['a','b']);
assert.deepStrictEqual(nets,{a:0,b:0});
assert.deepStrictEqual(BalancesCalc.simplifyDebts(nets),[]);

// --- 3-person simplification: a owes b 20, b owes c 20 (via nets) => a pays c 20 directly
debts = BalancesCalc.simplifyDebts({a:-20,b:0,c:20});
assert.deepStrictEqual(debts,[{fromId:'a',toId:'c',amount:20}]);

// --- perMember
const pm = BalancesCalc.perMember(txns,[],['a','b']);
assert.strictEqual(pm.a.paid,4000); assert.strictEqual(pm.a.share,2500); assert.strictEqual(pm.a.net,1500); assert.strictEqual(pm.b.paid,1000); assert.strictEqual(pm.b.net,-1500);

// --- Receipt parser
let r = ReceiptParser.parse('SWIGGY\nBangalore\n12/06/2026\nItems 400.00\nGST 20.00\nTOTAL Rs 420.00\nCash');
assert.strictEqual(r.amount,420, JSON.stringify(r));
assert.strictEqual(r.date,'2026-06-12', JSON.stringify(r));
assert.ok(/SWIGGY/i.test(r.merchant), r.merchant);
r = ReceiptParser.parse('CAFE\n2026-06-01\nLatte 250\nGrand Total 250.00');
assert.strictEqual(r.amount,250); assert.strictEqual(r.date,'2026-06-01');

// --- Voice parser
let v = VoiceParser.parse('lunch at swiggy 450 rupees yesterday', new Date(2026,5,15));
assert.strictEqual(v.amount,450); assert.strictEqual(v.category,'food'); assert.strictEqual(v.date,'2026-06-14');
v = VoiceParser.parse('salary received 50000', new Date(2026,5,15));
assert.strictEqual(v.type,'income'); assert.strictEqual(v.amount,50000);
v = VoiceParser.parse('uber 1.5k', new Date(2026,5,15));
assert.strictEqual(v.amount,1500); assert.strictEqual(v.category,'transport');

// --- CSV mapper
const rows = [
  {'Date':'14/06/2026','Narration':'UPI/SWIGGY/123','Debit':'1,240.00','Credit':'','Balance':'38,210'},
  {'Date':'13/06/2026','Description':'Salary NEFT','Credit':'50,000','Debit':''},
  {'Date':'junk','Description':'bad row','Debit':'10'}
];
const mapped = CsvMapper.mapRows(rows);
assert.strictEqual(mapped.length,2, JSON.stringify(mapped));
assert.strictEqual(mapped[0].amount,1240); assert.strictEqual(mapped[0].type,'expense');
assert.strictEqual(mapped[0].date,'2026-06-14');
assert.strictEqual(mapped[1].type,'income'); assert.strictEqual(mapped[1].amount,50000);

console.log('ALL LOGIC TESTS PASSED');
