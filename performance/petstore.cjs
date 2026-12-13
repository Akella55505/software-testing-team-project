const { execFileSync } = require('node:child_process');
const { setTimeout: wait } = require('node:timers/promises');
const { test: base, expect } = require('@playwright/test');

function docker(...args) {
  return execFileSync('docker', args, {
    encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit']
  }).trim();
}

async function waitForStore(url) {
  for (let attempt = 0; attempt < 60; attempt++) {
    try {
      const response = await fetch(url + '/store/inventory', {
        headers: { api_key: 'special-key' }, signal: AbortSignal.timeout(2000)
      });
      if (response.ok && await response.json()) return;
    } catch {
      // The Java server needs a few seconds to start.
    }
    await wait(1000);
  }
  throw new Error('Petstore startup timed out at ' + url);
}

async function withPetstore(run) {
  const container = docker('run', '--rm', '-d', '-p', '127.0.0.1::8080',
    '-e', 'SWAGGER_BASE_PATH=/v2', 'swaggerapi/petstore:latest');
  try {
    const address = docker('port', container, '8080/tcp');
    if (!/^127\.0\.0\.1:\d+$/.test(address)) throw Error('Unexpected Docker port: ' + address);
    const url = 'http://' + address + '/v2';
    await waitForStore(url);

    // Only this disposable container owns the seeded order at ID 10.
    const reserve = await fetch(url + '/store/order/10', {
      method: 'DELETE', signal: AbortSignal.timeout(5000)
    });
    if (![200, 404].includes(reserve.status)) {
      throw Error('Cannot prepare order ID 10: HTTP ' + reserve.status);
    }
    await run(url, container);
  } finally {
    docker('stop', '--time', '3', container);
  }
}

// The load runner can reuse its own container. Normal Playwright runs get a fresh one.
const test = base.extend({
  storeURL: [async ({}, use) => {
    if (process.env.QA_STORE_URL) {
      if (!/^http:\/\/127\.0\.0\.1:\d+\/v2$/.test(process.env.QA_STORE_URL)) {
        throw Error('QA_STORE_URL must point to a local Petstore v2 instance.');
      }
      await use(process.env.QA_STORE_URL);
    } else {
      await withPetstore(url => use(url));
    }
  }, { scope: 'worker', timeout: 180000 }],
  baseURL: async ({ storeURL }, use) => use(storeURL)
});

module.exports = { test, expect, withPetstore };
