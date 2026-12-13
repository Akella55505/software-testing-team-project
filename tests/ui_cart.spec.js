const { test, expect } = require('@playwright/test');

test.describe('AcademyBugs UI: Картка товару та Кошик', () => {
  test('TC-01: Перехід у картку товару DNK Yellow Shoes', async ({ page }) => {
    await page.goto('https://academybugs.com/find-bugs/');

    // Перехід із каталогу на сторінку деталей товару DNK Yellow Shoes
    await page.getByRole('link', { name: 'DNK Yellow Shoes' }).first().click();

    // Перевірка заголовка та видимого блоку ціни на сторінці товару
    await expect(page.getByRole('heading', { name: 'DNK Yellow Shoes' })).toBeVisible();
    await expect(page.locator('.ec_details_price:visible').first()).toBeVisible();
  });

  test('TC-03: Додавання товару Blue Tshirt у кошик', async ({ page }) => {
    await page.goto('https://academybugs.com/find-bugs/');

    // Пошук картки Blue Tshirt і натискання видимого посилання додавання до кошика
    const blueTshirtCard = page.locator('.ec_product_li', { hasText: 'Blue Tshirt' });
    await blueTshirtCard.locator('a:has-text("ADD TO CART"):visible').click();

    // Перехід на сторінку кошика та перевірка наявності доданого товару
    await page.locator('a:has-text("VIEW CART"):visible').first().click();
    await expect(page.locator('.ec_cartitem_title', { hasText: 'Blue Tshirt' })).toBeVisible();
  });
});