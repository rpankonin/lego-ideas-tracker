const { chromium } = require('playwright');
const fs = require('fs');

(async () => {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36'
  });
  const page = await context.newPage();

  await page.goto('https://lego.com', {
    waitUntil: 'networkidle',
    timeout: 60000
  });

  // Wait extra time for AWS WAF challenge & odometer animation to finish
  await page.waitForTimeout(8000);

  const bodyText = await page.evaluate(() => document.body.innerText);
  const html = await page.content();

  // Extract supporter count from rendered page text or embedded JSON
  const match = html.match(/\\?"(?:supportersCount|supporterCount|supportCount)\\?"\s*:\s*(\d+)/i) ||
                bodyText.match(/([\d,]+)\s*Supporters/i);

  const count = match ? match[1].replace(/,/g, '') : 'Err';

  const payload = {
    frames: [
      {
        text: count,
        icon: "i2867"
      }
    ]
  };

  fs.writeFileSync('count.json', JSON.stringify(payload, null, 2));
  console.log('Saved count:', count);

  await browser.close();
})();
