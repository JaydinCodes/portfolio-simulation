const assert = require('node:assert/strict');
const E = require('../web/engine.js');
const returns = Array.from({length:20},(_,i)=>-i/100);
const r = E.metrics(returns,.95);
assert.ok(Math.abs(r.varLoss-.1805)<1e-12);
assert.ok(Math.abs(r.cvar-.19)<1e-12);
assert.throws(()=>E.metrics([1,2],.95));
assert.throws(()=>E.metrics(returns,1));
const a=E.demo(), b=E.demo();
assert.deepEqual(a,b);
for(const v of Object.values(a.simulations)){const lo=E.metrics(v,.90),hi=E.metrics(v,.99);assert.ok(hi.varLoss>=lo.varLoss);assert.ok(hi.cvar>=hi.varLoss);}
assert.equal(a.backtest,null);
assert.throws(()=>E.validate(a));
assert.equal(E.validate({...a,source:'r-artifact'}).source,'r-artifact');
assert.throws(()=>E.validate({...a,source:'r-artifact',metadata:{...a.metadata,weights:[1,1,1,1]}}));
console.log('All browser risk-engine tests passed.');
