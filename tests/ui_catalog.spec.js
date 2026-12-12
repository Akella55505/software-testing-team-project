import { test, expect } from '@playwright/test';

test('Сортування товарів у каталозі (Sort By)', async ({ page }) => {
    await page.goto('https://academybugs.com/find-bugs/');

    await page.locator('#sortfield').selectOption('1');

    await expect(page).toHaveURL(/filternum=1/);
    await expect(page.locator('#sortfield')).toHaveValue('1');
    await expect(page.locator('#ec_product_image_effect_4481370')).toBeVisible();
});

test('Пошук існуючого товару через бічну панель (Search)', async ({ page }) => {
    await page.goto('https://academybugs.com/find-bugs/');

    // Перехід на сторінку товару, щоб відкрилась бічна панель із пошуком
    await page
        .locator('#ec_product_image_effect_4481370')
        .getByRole('link')
        .filter({ hasText: /^$/ })
        .click();

    await page.locator('input[name="ec_search"]').fill('Dark Grey Jeans');
    await page.getByRole('button', { name: 'Search' }).click();

    await expect(page).toHaveURL(/ec_search=/);
    await expect(page.locator('text=Dark Grey Jeans >> visible=true').first()).toBeVisible();
});