import assert from 'node:assert/strict';
import { test } from 'node:test';
import { By, until } from 'selenium-webdriver';
import { visible, waitForText, WAIT, withBrowser } from './browser.js';

test('TC-07 — MacBook air за $700 добавляется в корзину со второй страницы ноутбуков', async () => {
  await withBrowser('TC-07', async driver => {
    await driver.get('https://www.demoblaze.com/');
    await (await visible(driver, By.linkText('Laptops'))).click();
    await driver.wait(async () => (await driver.findElements(By.linkText('Samsung galaxy s6'))).length === 0,
      WAIT, 'После выбора Laptops телефоны должны исчезнуть из каталога');
    await visible(driver, By.linkText('Sony vaio i5'));
    await (await visible(driver, By.id('next2'))).click();

    const product = await visible(driver, By.linkText('MacBook air'));
    const card = await product.findElement(By.xpath('ancestor::div[contains(@class,"card-block")]'));
    assert.equal(await card.findElement(By.css('h5')).getText(), '$700');
    await product.click();

    await waitForText(driver, By.css('h2.name'), 'MacBook air');
    const price = await visible(driver, By.css('h3.price-container'));
    assert.match(await price.getText(), /^\$700(?:\s|$)/);
    await (await visible(driver, By.linkText('Add to cart'))).click();
    const dialog = await driver.wait(until.alertIsPresent(), WAIT);
    assert.equal(await dialog.getText(), 'Product added');
    await dialog.accept();

    await (await visible(driver, By.id('cartur'))).click();
    const row = await visible(driver, By.xpath("//tr[td[normalize-space(.)='MacBook air']]"));
    assert.equal(await row.findElement(By.css('td:nth-child(3)')).getText(), '700');
  });
});
