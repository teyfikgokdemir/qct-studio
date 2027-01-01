import { test, expect } from '@playwright/test';
import { gotoPageReady } from './helpers/page-ready';

const locales = ['en','sq','mk','sr','ro','bg'] as const;
const localPath = (lang: typeof locales[number], path = '/') => `${lang === 'en' ? '' : '/' + lang}${path}`;
const pageH1 = (page: import('@playwright/test').Page) => page.locator('#primary h1');

for (const lang of locales) {
  test(`${lang}: homepage desktop/mobile responsive QA`, async ({ browser }) => {
    for (const viewport of [{ width: 1440, height: 900 }, { width: 390, height: 844 }]) {
      const context = await browser.newContext({ viewport });
      const page = await context.newPage();
      const errors: string[] = [];
      page.on('console', (m) => {
        if (m.type() !== 'error') return;
        const source = m.location().url || '';
        const text = m.text();
        if (/teyfikgokdemir\.com|cansu-umami\.onrender\.com|google-analytics\.com|googletagmanager\.com|clarity\.ms|cloudflareinsights\.com/i.test(source)) return;
        if (/teyfikgokdemir\.com\/api\/umami-config\?site=qct-studio/i.test(text)) return;
        if (/Failed to load resource: net::ERR_FAILED/i.test(text)) return;
        errors.push(text);
      });
      page.on('pageerror', (e) => errors.push(e.message));

      const response = await gotoPageReady(page, `http://127.0.0.1:4321${localPath(lang)}`);
      expect(response?.status()).toBe(200);

      const h1 = pageH1(page);
      await expect(h1).toHaveCount(1);
      await expect(h1).toBeVisible();

      const overflow = await page.evaluate(() => ({
        viewport: document.documentElement.clientWidth,
        content: document.documentElement.scrollWidth,
      }));
      expect(overflow.content).toBeLessThanOrEqual(overflow.viewport + 1);

      const clipped = await h1.evaluate((el) => ({
        sw: el.scrollWidth, cw: el.clientWidth,
      }));
      expect(clipped.sw).toBeLessThanOrEqual(clipped.cw + 2);

      const heroPrimary = page.locator('[data-cta-location="hero"]').first();
      await expect(heroPrimary).toBeVisible();

      if (viewport.width <= 390) {
        const menu = page.locator('[data-menu-toggle]');
        await expect(menu).toBeVisible();
        await menu.click();
        await expect(menu).toHaveAttribute('aria-expanded', 'true');
        await expect(page.locator('#site-navigation')).toHaveClass(/is-open/);
        await page.keyboard.press('Escape');
        await expect(menu).toHaveAttribute('aria-expanded', 'false');
      }

      await page.evaluate(() => window.scrollTo({ top: innerHeight + 36, behavior: 'instant' }));
      const capsule = page.locator('#masthead .qct-dock-capsule');
      await expect(page.locator('#masthead')).toHaveClass(/is-scrolled/);
      await expect.poll(async () => Math.round((await capsule.boundingBox())!.y)).toBe(6);
      await expect(capsule).toBeInViewport({ ratio: 0.95 });
      expect(errors).toEqual([]);
      await context.close();
    }
  });

  for (const route of ['/about/','/services/','/work/','/pricing/','/insights/','/regional-growth-diagnostic/']) {
    test(`${lang} ${route}: critical responsive route QA`, async ({ page }) => {
      await page.setViewportSize({ width: 390, height: 844 });
      const response = await gotoPageReady(page, `http://127.0.0.1:4321${localPath(lang, route)}`);
      expect(response?.status()).toBe(200);
      if (route === '/about/') {
        const links = page.locator('.ecosystem-roles li a');
        await expect(links).toHaveCount(5);
        await expect(links.nth(1)).toHaveAttribute('href', 'https://qctcommerce.com/');
        await expect(links.nth(2)).toHaveAttribute('href', 'https://ctseg.com.tr/');
        for (const link of await links.all()) expect((await link.boundingBox())!.height).toBeGreaterThanOrEqual(44);
      }

      const h1 = pageH1(page);
      await expect(h1).toHaveCount(1);
      await expect(h1).toBeVisible();

      const overflow = await page.evaluate(() => ({
        viewport: document.documentElement.clientWidth,
        content: document.documentElement.scrollWidth,
      }));
      expect(overflow.content).toBeLessThanOrEqual(overflow.viewport + 1);
      if (route === '/pricing/') {
        await page.evaluate(() => window.scrollTo({ top: innerHeight + 36, behavior: 'instant' }));
        const capsule = page.locator('#masthead .qct-dock-capsule');
        await expect.poll(async () => Math.round((await capsule.boundingBox())!.y)).toBe(6);
        await expect(capsule).toBeInViewport({ ratio: 0.95 });
      }
    });
  }
}

for (const lang of locales) {
  test(`${lang}: approved 3D layout, aligned pricing and intact calculator`, async ({ page }) => {
    await page.setViewportSize({width:390,height:844});
    await gotoPageReady(page, `http://127.0.0.1:4321${localPath(lang)}`);
    await expect(page.locator('#journey')).toHaveCount(1);
    await expect(page.locator('#stage-hint')).toHaveCount(0);
    await expect(page.locator('.hud-step-num')).toHaveCount(0);
    await expect(page.locator('[data-rack-target]')).toHaveCount(5);
    await expect(page.locator('[data-model]')).toHaveCount(1);
    const service = page.locator('[data-estimator-service]');
    await service.selectOption('3');
    await page.locator('[data-estimator-scope]').selectOption('2');
    await expect(page.locator('[data-campaign-price]')).toContainText('640');
    await expect(page.locator('[data-model]')).toHaveAttribute('data-scale','2');
    await expect(page.locator('[data-model]')).toHaveAttribute('data-theme','3');
    const positions = await page.locator('.benchmark-card').evaluateAll(cards=>cards.map(c=>Array.from(c.querySelectorAll('.metric-row__val'),v=>Math.round(v.getBoundingClientRect().left))));
    for (const xs of positions) expect(new Set(xs).size).toBe(1);
    await page.goto(`http://127.0.0.1:4321${localPath(lang,'/pricing/')}`);
    await expect(page.locator('.extra-row')).toHaveCount(8);
    const xs = await page.locator('.extra-row strong').evaluateAll(rows=>rows.map(r=>Math.round(r.getBoundingClientRect().left)));
    expect(new Set(xs).size).toBe(1);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(await page.evaluate(()=>document.documentElement.clientWidth)+1);
  });
}

test('glass navigation: desktop hover expands services, swaps artwork and compacts without layout shift', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await gotoPageReady(page, 'http://127.0.0.1:4321/');
  const header = page.locator('#masthead');
  const panel = page.locator('#glass-services-panel');
  const primaryY = await page.locator('#primary').evaluate(el => el.getBoundingClientRect().top + scrollY);
  const trigger = page.locator('[data-glass-services-toggle]');
  await expect(trigger).toBeVisible({ timeout: 2500 });
  await trigger.hover();
  await expect(trigger).toHaveAttribute('aria-expanded', 'true');
  await expect(panel).toBeVisible();
  const links = panel.locator('[data-service-art]');
  await expect(links).toHaveCount(6);
  await links.nth(1).hover();
  await expect(panel.locator('.glass-art-image.is-active')).toHaveAttribute('src', /ecommerce-store-elite\.webp/);
  await page.keyboard.press('Escape');
  await expect(trigger).toHaveAttribute('aria-expanded', 'false');
  await page.mouse.move(1250, 750);
  await page.mouse.wheel(0, 760);
  await expect(header).toHaveClass(/is-compact/);
  await expect.poll(async () => Math.round((await header.locator('.qct-dock-capsule').boundingBox())!.y)).toBe(6);
  expect(await page.locator('#primary').evaluate(el => el.getBoundingClientRect().top + scrollY)).toBeCloseTo(primaryY, 0);
  await page.mouse.wheel(0, -240);
  await expect(header).not.toHaveClass(/is-compact/);
  await expect.poll(async () => Math.round((await header.locator('.qct-dock-capsule').boundingBox())!.y)).toBe(6);
  expect(await page.evaluate(() => scrollY)).toBeGreaterThan(35);
});

test('glass navigation: mobile accordion, language switch, real links and escape on an inner page', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await gotoPageReady(page, 'http://127.0.0.1:4321/ro/pricing/');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(391);
  const menu = page.locator('[data-menu-toggle]');
  await menu.click();
  await expect(page.locator('#site-navigation')).toHaveClass(/is-open/);
  const accordion = page.locator('[data-glass-mobile-services]');
  await accordion.click();
  await expect(accordion).toHaveAttribute('aria-expanded', 'true');
  const link = page.locator('#glass-mobile-service-list a').nth(1);
  await expect(link).toHaveAttribute('href', '/ro/e-commerce/');
  await expect(link.locator('img')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(391);
  await expect(page.locator('.mobile-lang-grid a[href="/sq/pricing/"]')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(menu).toHaveAttribute('aria-expanded', 'false');
  await expect(menu).toBeFocused();
});

for (const lang of locales) {
  test(`${lang}: mobile HUD spacing and stable scroll-linked card geometry`, async ({ page }) => {
    await page.setViewportSize({width:390,height:844});
    await gotoPageReady(page, `http://127.0.0.1:4321${localPath(lang)}`);
    const footer = page.locator('.hud-box__footer');
    await expect(footer).toHaveCSS('flex-direction', 'column');
    await footer.scrollIntoViewIfNeeded();
    const spacing = await footer.evaluate(el => {
      const a = el.querySelector('.hud-footer-stack')!.getBoundingClientRect();
      const b = el.querySelector('.hud-footer-hash')!.getBoundingClientRect();
      return {gap: b.top - a.bottom, alignment: Math.abs(a.left - b.left)};
    });
    expect(spacing.gap).toBeGreaterThanOrEqual(6);
    expect(spacing.alignment).toBeLessThan(2);
    const entries = await page.evaluate(async () => {
      const tick = () => new Promise<void>(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));
      const results = [];
      for (const selector of ['.elite-prob-card', '.elite-service-card', '.qct-insights-elite article']) {
        const card = document.querySelector<HTMLElement>(selector)!;
        window.scrollTo({top: card.getBoundingClientRect().top+scrollY-innerHeight+Math.min(card.offsetHeight,innerHeight)*.4,behavior:'instant'});
        await tick(); await tick();
        await new Promise(resolve => setTimeout(resolve, 900));
        const sample = () => ({top:card.getBoundingClientRect().top, entry:Number(card.style.getPropertyValue('--entry')), scroll:scrollY});
        const before = sample();
        const samples = [];
        for(let i=0;i<8;i++){window.dispatchEvent(new Event('scroll'));await tick();samples.push(sample());}
        results.push({selector,before,samples});
      }
      return results;
    });
    for(const result of entries) {
      expect(result.before.entry).toBeGreaterThan(0);
      expect(result.before.entry).toBeLessThan(1);
      for(const sample of result.samples){
        expect(sample.scroll).toBe(result.before.scroll);
        expect(Math.abs(sample.entry-result.before.entry)).toBeLessThan(0.001);
        expect(Math.abs(sample.top-result.before.top)).toBeLessThan(1);
      }
    }
  });
}
