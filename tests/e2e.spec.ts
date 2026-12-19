import { test, expect } from '@playwright/test';

const VOCAB = ['grandpa','grandma','uncle','aunt','cousin','father','mother','brother','sister'];

test('landing + demo: all nine squares visible before play, claim, undo, projector hygiene', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });

  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Gridlock', exact: true })).toBeVisible();

  await page.getByRole('button', { name: /Try a demo game/ }).click();

  // Content-first gate: every cell shows its real text BEFORE anything is selected.
  for (const w of VOCAB) {
    await expect(page.getByRole('gridcell', { name: new RegExp(w) })).toBeVisible();
  }
  await expect(page.getByRole('gridcell')).toHaveCount(9);

  // Select + teacher marks Correct -> claimed, text stays readable, turn advances.
  await page.getByRole('gridcell', { name: /grandpa/ }).click();
  await expect(page.getByText(/Selected:/)).toBeVisible();
  await page.getByRole('button', { name: /Correct/ }).click();
  await expect(page.getByText('✕ Team A: 1', { exact: false })).toBeVisible();
  await expect(page.getByTestId('live-status')).toContainText('Next turn: Team B');

  // Undo restores the square and the turn, content unchanged.
  await page.getByRole('button', { name: /Undo/ }).click();
  await expect(page.getByText('✕ Team A: 0', { exact: false })).toBeVisible();
  await expect(page.getByRole('gridcell', { name: /grandpa/ })).toBeVisible();

  // Incorrect leaves the square available with the same text.
  await page.getByRole('gridcell', { name: /grandpa/ }).click();
  await page.getByRole('button', { name: /Incorrect/ }).click();
  await expect(page.getByRole('alert').getByText('Left available — content unchanged.', { exact: true })).toBeVisible();
  await expect(page.getByRole('gridcell', { name: /grandpa/ })).toBeEnabled();

  // Projector view: teacher answer guidance must not be in the DOM at all.
  await page.getByRole('button', { name: /Projector view/ }).click();
  const html = await page.content();
  expect(html).not.toContain('Reference answer');
  expect(html).not.toContain('Reveal reference answer');
  await page.keyboard.press('Escape');

  expect(errors.filter(e => /CSP|Refused/i.test(e))).toEqual([]);
});

test('sentences and tasks demos show exact classroom content', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: /Family sentences demo/ }).click();
  await expect(page.getByRole('gridcell', { name: /Is he your grandpa/ })).toBeVisible();
  await expect(page.getByRole('gridcell', { name: /happy together/ })).toBeVisible();
  await expect(page.getByRole('gridcell')).toHaveCount(9);

  await page.goto('/');
  await page.getByRole('button', { name: /Family tasks demo/ }).click();
  await expect(page.getByRole('gridcell', { name: /Say 6 family words/ })).toBeVisible();
  await expect(page.getByRole('gridcell', { name: /Spell: uncle/ })).toBeVisible();
  await expect(page.getByRole('gridcell')).toHaveCount(9);
});

test('create flow: paste vocabulary generates a visible editable board without answers', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: /^Create game$/ }).click();
  await expect(page.getByText(/Lesson bank|lesson bank/i)).toBeVisible();
  await page.getByRole('button', { name: /Generate board/ }).click();
  // Preview shows real content, editable, before play starts.
  await expect(page.getByLabel(/Edit cell 1/)).toBeVisible();
  await expect(page.getByLabel(/Edit cell 1/)).not.toHaveValue('');
});

test('keyboard: arrows move focus, Enter selects, U undoes', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: /Try a demo game/ }).click();
  const first = page.getByRole('gridcell', { name: /grandpa/ });
  await first.focus();
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('Enter');
  await expect(page.getByText(/Selected:/)).toBeVisible();
  await page.getByRole('button', { name: /Correct/ }).click();
  await expect(page.getByText('✕ Team A: 1', { exact: false })).toBeVisible();
  await page.keyboard.press('u');
  await expect(page.getByText('✕ Team A: 0', { exact: false })).toBeVisible();
});

test('language toggle switches UI to Simplified Chinese and persists after reload', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('combobox', { name: 'Language', exact: true }).selectOption('zh-Hans');
  await page.getByRole('button', { name: /试玩演示游戏/ }).first().click();
  await expect(page.getByRole('gridcell', { name: /grandpa/ })).toBeVisible();
  await page.reload();
  await expect(page.getByRole('button', { name: /下载 Gridlock/ })).toBeVisible();
});

test('narrow viewport: no horizontal overflow, demo still playable', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await page.getByRole('button', { name: /Try a demo game/ }).click();
  await expect(page.getByRole('gridcell', { name: /grandpa/ })).toBeVisible();
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(1);
});

test('download panel lists exact artifacts and pre-release status', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: /Download Gridlock/ }).click();
  for (const f of ['Gridlock-Windows-x64-Setup.exe','Gridlock-macOS-arm64.dmg','Gridlock-macOS-x64.dmg','Gridlock-Linux-x64.AppImage','Gridlock-Linux-x64.deb']) {
    await expect(page.getByText(f)).toBeVisible();
  }
  await expect(page.getByText(/Pre-release/)).toBeVisible();
});
