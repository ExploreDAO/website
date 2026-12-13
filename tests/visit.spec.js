import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test('complete the route, reload, and clear only the demo passport', async ({page}) => {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  const click = name => page.getByRole('button', {name}).click();
  await page.goto('/');
  await expect(page.locator('.card')).toHaveCount(3);
  await expect.poll(() => page.evaluate(() => [...document.images].every(img => img.naturalWidth > 0))).toBe(true);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  if (process.env.PREVIEW && page.viewportSize().width > 1000) {
    await page.screenshot({path: 'preview.png', clip: {x:0, y:0, width:1440, height:800}});
  }
  for (const [stop, method] of [['Harbor Roast','NFC'], ['Clay Room','BLE'], ['Night Garden','BLE']]) {
    await click(new RegExp(stop));
    await click(new RegExp('Simulate ' + method));
    await click('Continue');
    await click('Confirm & issue preview');
    await click('View my passport');
    await click('Close');
  }
  await page.reload();
  await click('My passport');
  await expect(page.getByText('3 of 3 collected')).toBeVisible();
  await click('Reset demo');
  await click('Clear previews');
  await page.reload();
  await expect(page.locator('#count')).toHaveText('0');
  expect(errors).toEqual([]);
});

test('closing the host prompt leaves the passport empty', async ({page}) => {
  await page.goto('/');
  await page.locator('.card').first().click();
  await page.getByText('Simulate NFC tap').click();
  await page.getByText('Continue').click();
  await page.keyboard.press('Escape');
  await expect(page.locator('dialog')).toBeHidden();
  await expect(page.locator('#count')).toHaveText('0');
});

test('deep links, visitor consent and silent operation', async ({page}) => {
  const external = [];
  page.on('request', request => {
    if (request.resourceType() === 'media' || new URL(request.url()).hostname !== '127.0.0.1') {
      external.push(request.url());
    }
  });
  await page.goto('/#night-garden');
  await page.getByText('Simulate BLE scan').click();
  await expect(page.getByRole('heading', {name: /Allow Night Garden/})).toBeVisible();
  await page.getByText('Decline').click();
  await expect(page.locator('#count')).toHaveText('0');
  await expect(page.locator('audio,video,iframe')).toHaveCount(0);
  expect(external).toEqual([]);
});

test('check WCAG A and AA rules on the route and visit dialog', async ({page}) => {
  await page.goto('/');
  await expect(page.locator('.card')).toHaveCount(3);
  for (const state of ['route','dialog']) {
    if (state === 'dialog') await page.locator('.card').first().click();
    const results = await new AxeBuilder({page})
      .withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa']).analyze();
    expect(results.violations.map(v => [v.id, v.nodes.map(node => node.target)])).toEqual([]);
  }
});
