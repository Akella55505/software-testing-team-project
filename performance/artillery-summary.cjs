const fs = require('node:fs');
const path = require('node:path');
const dir = path.resolve(process.argv[2] || 'results');
const base = path.resolve(__dirname, '..');
const dockerStand = process.argv[3] === '--docker';
const label = dockerStand ? 'Swagger Petstore v2 у Docker' : 'Навчальний стенд /store';
function summarize(phase, rate, seconds) {
  const data = JSON.parse(fs.readFileSync(path.join(dir, phase + '.artillery.json'), 'utf8'));
  const a = data.aggregate;
  const c = a.counters;
  const h = a.summaries?.['http.response_time'] || a.histograms?.['http.response_time'];
  const sent = c['http.requests'];
  const ok = c['http.codes.200'] || 0;
  const timeouts = c['errors.ETIMEDOUT'] || 0;
  const reportedRps = a.rates?.['http.request_rate'];
  const elapsedMs = a.lastMetricAt - a.firstMetricAt;
  if (!Number.isInteger(sent) || sent < 1 || !Number.isFinite(reportedRps) ||
      !Number.isFinite(elapsedMs) || elapsedMs <= 0 || ok + timeouts > sent) {
    throw Error('Incomplete Artillery report: ' + phase);
  }
  return { name: phase, rate, seconds, sent, ok, timeouts, other: sent-ok-timeouts,
    rps:1000*sent/elapsedMs, reportedRps, elapsedMs,
    min:h?.min ?? null, median:h?.median ?? h?.p50 ?? null, mean:h?.mean ?? null,
    p95:h?.p95 ?? null, max:h?.max ?? null, runner:'Artillery', target:label,
    timestamp:a.firstCounterAt ? new Date(a.firstCounterAt).toISOString() : null };
}
const warmup = summarize('warmup',5,10);
const stress = summarize('stress',50,20);
const data = { warmup, stress, source: label + ' · Artillery' };
const testFile = path.join(dir,'store-tests.json');
if (fs.existsSync(testFile)) {
  const stats = JSON.parse(fs.readFileSync(testFile,'utf8')).stats;
  data.storeTests = { passed:stats.expected, failed:stats.unexpected, skipped:stats.skipped };
}
const html = fs.readFileSync(path.join(base,'qa-dashboard.html'),'utf8');
const replaceData = /(<script id="measurements" type="application\/json">)[\s\S]*?(<\/script>)/;
if (!replaceData.test(html)) throw Error('Missing dashboard data block');
fs.writeFileSync(path.join(dir,'qa-dashboard.html'),html.replace(replaceData,(_,open,close)=>open+JSON.stringify(data)+close));
fs.writeFileSync(path.join(dir,'summary.json'),JSON.stringify(data,null,2));
console.table([warmup,stress],['name','sent','ok','timeouts','min','median','mean','p95','max','rps']);
