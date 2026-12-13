const { test, expect } = require('@playwright/test');
const BASE = 'https://petstore.swagger.io/v2';
const petId = 345436386; // унікальний id

test('Повний цикл CRUD: POST → GET → PUT → DELETE → GET 404', async ({ request }) => {
    // POST — створення
    const create = await request.post(`${BASE}/pet`, {
        data: { id: petId, name: 'John Pork', photoUrls: ['Jonh.jpg'], status: 'available' }
    });
    expect(create.status()).toBe(200);
    expect((await create.json()).name).toBe('John Pork');

    // GET — читання
    const get = await request.get(`${BASE}/pet/${petId}`);
    expect(get.status()).toBe(200);
    expect((await get.json()).id).toBe(petId);

    // PUT — оновлення
    const put = await request.put(`${BASE}/pet`, {
        data: { id: petId, name: 'Gary', photoUrls: ['Gary.jpg'], status: 'sold' }
    });
    expect(put.status()).toBe(200);
    expect((await put.json()).status).toBe('sold');

    // DELETE — видалення
    const del = await request.delete(`${BASE}/pet/${petId}`);
    expect(del.status()).toBe(200);

    // GET — підтвердження видалення (404)
    const after = await request.get(`${BASE}/pet/${petId}`);
    expect(after.status()).toBe(404);
});

test('Пошук за статусом + негативна перевірка 404', async ({ request }) => {
    const res = await request.get(`${BASE}/pet/findByStatus?status=available`);
    expect(res.status()).toBe(200);
    expect(Array.isArray(await res.json())).toBeTruthy();

    // Негативна: неіснуючий улюбленець → 404
    const notFound = await request.get(`${BASE}/pet/999999999999`);
    expect(notFound.status()).toBe(404);
});