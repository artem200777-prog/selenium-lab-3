import assert from 'node:assert/strict';
import { test } from 'node:test';
import { By, until } from 'selenium-webdriver';
import { newTab, visible, waitForText, WAIT, withBrowser } from './browser.js';

const base = 'https://the-internet.herokuapp.com';
const loginCases = [
  { id: 'TC-02A', username: 'tomsmith', password: 'SuperSecretPassword!', secured: true,
    message: 'You logged into a secure area!' },
  { id: 'TC-02B', username: 'tomsmith', password: 'incorrect-demo-password', secured: false,
    message: 'Your password is invalid!' },
];

for (const { id, username, password, secured, message } of loginCases) {
  test(`${id} — ${secured ? 'успешный вход' : 'отказ при неверном пароле'}`, async () => {
    await withBrowser(id, async driver => {
      await driver.get(`${base}/login`);
      await (await visible(driver, By.id('username'))).sendKeys(username);
      await (await visible(driver, By.id('password'))).sendKeys(password);
      await (await visible(driver, By.css('#login button[type="submit"]'))).click();

      const flash = await visible(driver, By.id('flash'));
      const text = (await flash.getText()).replace(/\s*×\s*$/, '').trim();
      assert.equal(text, message);
      assert.equal(new URL(await driver.getCurrentUrl()).pathname, secured ? '/secure' : '/login');
    });
  });
}

test('TC-03 — новая вкладка и возврат к исходной', async () => {
  await withBrowser('TC-03', async driver => {
    await driver.get(`${base}/windows`);
    const original = await driver.getWindowHandle();
    const previousHandles = await driver.getAllWindowHandles();
    await (await visible(driver, By.linkText('Click Here'))).click();
    const opened = await newTab(driver, previousHandles);
    await waitForText(driver, By.css('h3'), 'New Window');

    await driver.close();
    await driver.switchTo().window(original);
    await waitForText(driver, By.css('h3'), 'Opening a new window');
    assert.equal(new URL(await driver.getCurrentUrl()).pathname, '/windows');
    assert.ok(!(await driver.getAllWindowHandles()).includes(opened));
  });
});

test('TC-04 — Alert, Confirm и Prompt', async () => {
  await withBrowser('TC-04', async driver => {
    await driver.get(`${base}/javascript_alerts`);
    const result = By.id('result');
    const dialogCases = [
      { button: 'Click for JS Alert', text: 'I am a JS Alert', expected: 'You successfully clicked an alert' },
      { button: 'Click for JS Confirm', text: 'I am a JS Confirm', expected: 'You clicked: Ok' },
      { button: 'Click for JS Prompt', text: 'I am a JS prompt', input: 'Selenium WebDriver',
        expected: 'You entered: Selenium WebDriver' },
    ];

    for (const { button, text, input, expected } of dialogCases) {
      await (await visible(driver, By.xpath(`//button[normalize-space(.)='${button}']`))).click();
      const dialog = await driver.wait(until.alertIsPresent(), WAIT);
      assert.equal(await dialog.getText(), text);
      if (input !== undefined) await dialog.sendKeys(input);
      await dialog.accept();
      await waitForText(driver, result, expected);
    }
  });
});

test('TC-05 — явное ожидание динамического текста Hello World!', async () => {
  await withBrowser('TC-05', async driver => {
    await driver.get(`${base}/dynamic_loading`);
    await (await visible(driver, By.partialLinkText('Example 2'))).click();
    const result = By.css('#finish h4');
    for (const element of await driver.findElements(result)) {
      assert.equal(await element.isDisplayed(), false, 'Результат скрыт до нажатия Start');
    }
    await (await visible(driver, By.css('#start button'))).click();

    // driver.wait — явное ожидание Selenium WebDriver в JavaScript.
    const heading = await driver.wait(until.elementLocated(result), WAIT);
    await driver.wait(until.elementIsVisible(heading), WAIT);
    await driver.wait(until.elementTextIs(heading, 'Hello World!'), WAIT);
    assert.equal(await heading.getText(), 'Hello World!');
  });
});
