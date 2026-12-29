const { chromium } = require('playwright');
const fs = require('fs');

(async () => {
  const browser = await chromium.launch({
    headless: true,
    args: ['--disable-blink-features=AutomationControlled']
  });

  const context = await browser.newContext({
    userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
    viewport: { width: 1280, height: 800 }
  });

  const page = await context.newPage();

  // Hide webdriver flag from AWS WAF bot detection
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'webdriver', { get: () => false });
  });

  const targetUrl = 'https://ideas.lego.com/product-ideas/cd613f12-a3cf-4fc1-90f1-9a2159fd908b';

  await page.goto(targetUrl, {
    waitUntil: 'domcontentloaded',
    timeout: 60000
  });

  // Wait 10 seconds for any security challenge & supporter counter to render
  await page.waitForTimeout(10000);

  const bodyText = await page.evaluate(() => document.body.innerText);
  const html = await page.content();

  const match = html.match(/\\?"(?:supportersCount|supporterCount|supportCount)\\?"\s*:\s*(\d+)/i) ||
                bodyText.match(/([\d,]+)\s*Supporters/i);

  const count = match ? match[1].replace(/,/g, '') : 'Err';
  console.log('Page title:', await page.title());
  console.log('Extracted count:', count);

  const payload = {
    frames: [
      {
        text: count,
        icon: "i2867"
      }
    ]
  };

  fs.writeFileSync('count.json', JSON.stringify(payload, null, 2));
  await browser.close();
})();
