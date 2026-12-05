import assert from 'node:assert/strict';
import { test } from 'node:test';
import { By, until } from 'selenium-webdriver';
import { newTab, visible, WAIT, withBrowser } from './browser.js';

const group = process.env.MOSPOLY_GROUP ?? '251-336';
const weekdays = ['Воскресенье', 'Понедельник', 'Вторник', 'Среда', 'Четверг', 'Пятница', 'Суббота'];

test('TC-06 — поиск группы и подсветка текущего дня в расписании', async () => {
  await withBrowser('TC-06', async driver => {
    await driver.get('https://mospolytech.ru/');
    await (await visible(driver, By.css('.user-nav__item-link[title="Расписание"]'))).click();
    await driver.wait(until.urlContains('/raspisaniya/'), WAIT);

    const section = await visible(driver, By.xpath("//div[normalize-space(.)='Расписание занятий']"));
    await driver.executeScript('arguments[0].scrollIntoView({block: "center"});', section);
    const classes = By.xpath("//li[contains(@class,'entry-step')][.//*[normalize-space(.)='Расписание занятий']]//a[normalize-space(.)='Смотрите на сайте']");
    const previous = await driver.getAllWindowHandles();
    await (await visible(driver, classes)).click();
    await newTab(driver, previous);
    await driver.wait(until.urlContains('rasp.dmami.ru'), WAIT);
    assert.equal(new URL(await driver.getCurrentUrl()).hostname, 'rasp.dmami.ru');

    const search = await visible(driver, By.css('input.groups:not(.input-dpo)'));
    await search.clear();
    await search.sendKeys(group);
    const results = By.css('.found-groups .group');
    const match = await visible(driver, results);
    const matches = await driver.findElements(results);
    assert.deepEqual(await Promise.all(matches.map(result => result.getText())), [group]);
    await match.click();

    await driver.wait(until.titleIs(`Расписание ${group}`), WAIT);
    await visible(driver, By.css('.schedule .schedule-day'));
    // Расписание определяет текущий день по часам браузера.
    const weekday = weekdays[await driver.executeScript('return new Date().getDay();')];
    const current = await visible(driver, By.css('.schedule-day_today'));
    assert.match(await current.findElement(By.css('.schedule-day__title')).getText(), new RegExp(weekday, 'i'));
    assert.match(await current.getCssValue('background-color'), /^rgba?\(226,\s*255,\s*217(?:,\s*1)?\)$/);
  });
});
