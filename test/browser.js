import { mkdir, writeFile } from 'node:fs/promises';
import { Builder, Browser, until } from 'selenium-webdriver';
import chrome from 'selenium-webdriver/chrome.js';

export const WAIT = 12_000;

export async function withBrowser(testId, run) {
  const options = new chrome.Options()
    .windowSize({ width: 1440, height: 1000 })
    .setPageLoadStrategy('eager');
  if (process.env.HEADLESS !== '0') options.addArguments('--headless');
  const driver = await new Builder().forBrowser(Browser.CHROME).setChromeOptions(options).build();

  try {
    await driver.manage().setTimeouts({ pageLoad: 35_000 });
    await run(driver);
  } catch (error) {
    try {
      const screenshot = await driver.takeScreenshot();
      await mkdir('test-results', { recursive: true });
      await writeFile(`test-results/${testId}.png`, screenshot, 'base64');
    } catch {
      // Сохраняем исходную ошибку, даже если снимок получить не удалось.
    }
    throw error;
  } finally {
    await driver.quit();
  }
}

export async function visible(driver, locator, timeout = WAIT) {
  return driver.wait(async () => {
    for (const element of await driver.findElements(locator)) {
      if (await element.isDisplayed()) return element;
    }
    return false;
  }, timeout, `Элемент должен быть видим: ${locator}`);
}

export async function newTab(driver, previousHandles) {
  const handle = await driver.wait(async () => {
    const handles = await driver.getAllWindowHandles();
    return handles.find(candidate => !previousHandles.includes(candidate));
  }, WAIT, 'Должна открыться новая вкладка');
  await driver.switchTo().window(handle);
  return handle;
}

export async function waitForText(driver, locator, expected) {
  const element = await visible(driver, locator);
  await driver.wait(until.elementTextIs(element, expected), WAIT);
  return element;
}
