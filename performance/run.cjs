const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { withPetstore } = require('./petstore.cjs');

const root = path.resolve(__dirname, '..');
const output = path.join(root, 'test-results', 'store', new Date().toISOString().replace(/[:.]/g, '-'));
const config = path.join(root, 'load-test.yml');

async function run(url, container) {
  fs.mkdirSync(output, { recursive: true });
  console.log('Results: ' + output);
  for (const phase of ['warmup', 'stress']) {
    execFileSync('docker', [
      'run', '--rm', '--network', 'container:' + container,
      '--mount', 'type=bind,source=' + config + ',target=/work/load-test.yml,readonly',
      '--mount', 'type=bind,source=' + output + ',target=/work/results',
      '-w', '/work', 'artilleryio/artillery:latest', 'run', '-e', phase,
      '--target', 'http://127.0.0.1:8080', '--output', 'results/' + phase + '.artillery.json',
      'load-test.yml'
    ], { stdio: 'inherit' });
  }
  const env = {
    ...process.env, QA_STORE_URL: url,
    PLAYWRIGHT_JSON_OUTPUT_FILE: path.join(output, 'store-tests.json')
  };
  try {
    execFileSync(process.execPath, [
      require.resolve('@playwright/test/cli'), 'test', 'tests/api_store.spec.js',
      '--workers=1', '--reporter=list,json', '--output', path.join(output, 'playwright')
    ], { cwd: root, stdio: 'inherit', env });
  } finally {
    execFileSync(process.execPath, [path.join(__dirname, 'artillery-summary.cjs'), output, '--docker'],
      { cwd: root, stdio: 'inherit' });
  }
  console.log('Dashboard: ' + path.join(output, 'qa-dashboard.html'));
}

withPetstore(run).catch(error => {
  console.error(error.message);
  process.exitCode = 1;
});
