import assert from 'node:assert/strict';
import { test } from 'node:test';
import { By } from 'selenium-webdriver';
import { visible, waitForText, withBrowser } from './browser.js';

const status = By.css('header p span');
const fixture = new URL('../fixtures/sample-to-do-app.html', import.meta.url);

async function verifyCompleted(driver) {
  const message = await waitForText(driver, status, 'All tasks completed! Great work!');
  const color = await message.getCssValue('color');
  const channels = color.match(/^rgba?\(\s*(\d+),\s*(\d+),\s*(\d+)/);
  assert.ok(channels, `Ожидался цвет RGB, получен ${color}`);
  const [, red, green, blue] = channels.map(Number);
  assert.ok(green > red && green > blue, `Сообщение должно быть зелёным, получен ${color}`);
}

async function verifyTask(driver, index, completed) {
  const checkbox = await visible(driver, By.css(`.todo-item:nth-child(${index}) input[type="checkbox"]`));
  const label = await checkbox.findElement(By.xpath('following-sibling::span'));
  const decoration = await label.getCssValue('text-decoration-line');
  assert.equal(decoration.includes('line-through'), completed, `Зачёркивание задачи № ${index}`);
  assert.equal(await checkbox.isSelected(), completed, `Состояние галочки задачи № ${index}`);
  return { checkbox, label };
}

test('TC-01 — отметка пяти задач, добавление и завершение шестой', async () => {
  await withBrowser('TC-01', async driver => {
    await driver.get(fixture.href);
    await waitForText(driver, By.css('h1'), 'Sample To-Do App');
    await waitForText(driver, status, 'You have 5 of 5 tasks remaining.');
    assert.equal((await driver.findElements(By.css('.todo-item'))).length, 5);

    for (let index = 1; index <= 5; index += 1) {
      const { checkbox } = await verifyTask(driver, index, false);
      await checkbox.click();
      await verifyTask(driver, index, true);
      if (index < 5) {
        await waitForText(driver, status, `You have ${5 - index} of 5 tasks remaining.`);
      }
    }
    await verifyCompleted(driver);

    const task = 'Check the Selenium test report';
    await (await visible(driver, By.id('sampletodotext'))).sendKeys(task);
    await (await visible(driver, By.id('addbutton'))).click();
    await waitForText(driver, status, 'You have 1 of 6 tasks remaining.');
    assert.equal((await driver.findElements(By.css('.todo-item'))).length, 6);

    const { checkbox, label } = await verifyTask(driver, 6, false);
    assert.equal(await label.getText(), task);
    await checkbox.click();
    await verifyTask(driver, 6, true);
    await verifyCompleted(driver);
  });
});
