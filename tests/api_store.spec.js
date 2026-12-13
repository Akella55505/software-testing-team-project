const { test, expect } = require('../performance/petstore.cjs');
const { randomInt } = require('node:crypto');

test('STORE-01 | Створення, читання та видалення замовлення', async ({ request, baseURL }) => {
  const orders = baseURL.replace(/\/$/, '') + '/store/order';
  const first = randomInt(1, 11);
  let id;
  for (let offset = 0; offset < 10; offset++) {
    const candidate = (first - 1 + offset) % 10 + 1;
    const probe = await request.get(orders + '/' + candidate);
    if (probe.status() === 404) {
      id = candidate;
      break;
    }
    expect(probe.status()).toBe(200);
  }
  expect(id, 'Потрібен вільний тестовий ID від 1 до 10').toBeDefined();

  const order = { id, petId: randomInt(10000, 1000000000),
    quantity: 2, status: 'placed', complete: false };
  const url = orders + '/' + id;
  const created = await request.post(orders, { data: order });
  expect(created.status()).toBe(200);
  let deleted = false;
  try {
    expect(await created.json()).toMatchObject(order);
    const saved = await request.get(url);
    expect(saved.status()).toBe(200);
    expect(await saved.json()).toMatchObject(order);
    expect((await request.delete(url)).status()).toBe(200);
    deleted = true;
    expect((await request.get(url)).status()).toBe(404);
  } finally {
    if (!deleted) {
      const current = await request.get(url);
      if (current.status() === 200 && (await current.json()).petId === order.petId) {
        await request.delete(url);
      }
    }
  }
});

test('STORE-02 | Залишки інвентарю за статусами', async ({ request, baseURL }) => {
  const url = baseURL.replace(/\/$/, '') + '/store/inventory';
  const response = await request.get(url, { headers: { api_key: 'special-key' } });
  expect(response.status()).toBe(200);
  expect(response.headers()['content-type']).toContain('application/json');
  const inventory = await response.json();
  expect(inventory).not.toBeNull();
  expect(typeof inventory).toBe('object');
  expect(Array.isArray(inventory)).toBe(false);
  for (const [status, count] of Object.entries(inventory)) {
    expect(status.trim().length).toBeGreaterThan(0);
    expect(Number.isInteger(count)).toBe(true);
    expect(count).toBeGreaterThanOrEqual(0);
  }
});
