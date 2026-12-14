(function (root, factory) {
  const engine = factory();
  if (typeof module === 'object' && module.exports) module.exports = engine;
  else root.RiskEngine = engine;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';
  const names = {mvn:'Gaussian Monte Carlo',bootstrap:'Historical bootstrap',stress_bootstrap:'Stress bootstrap',garch:'GARCH'};
  const order = Object.keys(names);
  const mean = a => a.reduce((s,x)=>s+x,0)/a.length;
  function quantile(sorted, alpha) {
    const i = (sorted.length-1)*alpha, j = Math.floor(i);
    return sorted[j]+(sorted[Math.min(j+1, sorted.length-1)]-sorted[j])*(i-j);
  }
  function metrics(returns, alpha) {
    if (!Array.isArray(returns) || returns.length <= 10 || !returns.every(Number.isFinite) || !(alpha > 0 && alpha < 1)) throw new Error('Invalid simulation inputs.');
    const losses = returns.map(x=>-x).sort((a,b)=>a-b);
    const varLoss = quantile(losses,alpha);
    return {varLoss, cvar:mean(losses.filter(x=>x>=varLoss)), losses};
  }
  function rng(seed) { let n=seed>>>0; return ()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return (n+0.5)/4294967296;}; }
  function demo() {
    const random=rng(42), normal=()=>Math.sqrt(-2*Math.log(random()))*Math.cos(2*Math.PI*random());
    const observed=Array.from({length:1250},()=>0.00045+normal()*(random()<0.07?0.045:0.012));
    const mu=mean(observed), sd=Math.sqrt(observed.reduce((s,x)=>s+(x-mu)**2,0)/(observed.length-1));
    const draw=()=>observed[Math.floor(random()*observed.length)];
    const n=10000;
    return {schema_version:1,source:'sample',metadata:{tickers:['AAPL','MSFT','GOOGL','AMZN'],weights:[.25,.25,.25,.25],alpha:.95,n_obs:observed.length,seed:42,stress_scale:1.25},simulations:{mvn:Array.from({length:n},()=>mu+sd*normal()),bootstrap:Array.from({length:n},draw),stress_bootstrap:Array.from({length:n},()=>mu+(draw()-mu)*1.25)},backtest:null};
  }
  function validate(data) {
    if (!data || data.schema_version!==1 || data.source!=='r-artifact' || !data.metadata || !data.simulations) throw new Error('Expected a version 1 export from export_web_data.R.');
    const m=data.metadata;
    if (!Array.isArray(m.tickers)||!Array.isArray(m.weights)||!m.tickers.length||m.tickers.length!==m.weights.length||!m.tickers.every(x=>typeof x==='string')||!m.weights.every(Number.isFinite)||Math.abs(m.weights.reduce((a,b)=>a+b,0)-1)>1e-6||!(m.alpha>0&&m.alpha<1)) throw new Error('Invalid portfolio metadata.');
    const keys=order.filter(k=>data.simulations[k]!=null);
    if (!keys.length||keys.some(k=>!Array.isArray(data.simulations[k])||data.simulations[k].length<=10||data.simulations[k].length>250000||!data.simulations[k].every(Number.isFinite))) throw new Error('Missing or invalid simulation vectors.');
    return data;
  }
  return {names,order,metrics,quantile,demo,validate};
});
