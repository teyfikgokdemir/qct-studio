import { test, expect } from '@playwright/test';

const locales = ['', 'sq/', 'mk/', 'sr/', 'ro/', 'bg/'];

for (const locale of locales) {
  for (const width of [320, 390, 768, 1440, 1920]) {
    test(`footer brand watermark: ${locale || 'en'} at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.emulateMedia({ reducedMotion: 'no-preference' });
      await page.goto(`http://127.0.0.1:4321/${locale}`, { waitUntil: 'domcontentloaded' });
      const footer = page.locator('#colophon');
      const layer = footer.locator('.site-footer__marquee');
      const track = layer.locator('.site-footer__marquee-track');
      const words = track.locator('span');
      await expect(layer).toHaveAttribute('aria-hidden', 'true');
      await expect(layer).toHaveCSS('position', 'absolute');
      await expect(layer).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
      await expect(layer).toHaveCSS('pointer-events', 'none');
      await expect(words).toHaveText(['QCT STUDIO', 'QCT STUDIO']);
      await expect(track).toHaveCSS('animation-duration', '22s');
      await expect(track).toHaveCSS('animation-iteration-count', 'infinite');
      await expect(track).toHaveCSS('animation-timing-function', 'linear');
      const geometry = await track.evaluate((element) => {
        const animation = element.getAnimations()[0];
        animation.pause();
        animation.currentTime = 0;
        const start = element.getBoundingClientRect().x;
        animation.currentTime = 11_000;
        const middle = element.getBoundingClientRect().x;
        animation.currentTime = 21_999;
        const end = element.getBoundingClientRect().x;
        const children = Array.from(element.children, (child) => child.getBoundingClientRect().width);
        return { children, start, middle, end };
      });
      expect(geometry.children[0]).toBeGreaterThanOrEqual(width);
      expect(Math.abs(geometry.children[0] - geometry.children[1])).toBeLessThan(1);
      expect(Math.abs(geometry.start - geometry.end - geometry.children[0])).toBeLessThan(1);
      expect(geometry.middle).toBeLessThan(geometry.start);
      expect(geometry.end).toBeLessThan(geometry.middle);
      expect(await footer.evaluate(e => e.getBoundingClientRect().width)).toBeLessThanOrEqual(width);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
      await expect(footer.locator('.desk-btn')).toBeVisible();
      await expect(footer.locator('.footer-bottom__links a')).toHaveCount(3);

      await page.emulateMedia({ reducedMotion: 'reduce' });
      await expect(track).toHaveCSS('animation-name', 'none');
      await expect(words.nth(1)).toHaveCSS('display', 'none');
      await expect(words.nth(0)).toBeVisible();
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    });
  }
}
