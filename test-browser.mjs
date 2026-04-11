import { chromium } from '@playwright/test';

async function main() {
  console.log('Launching browser...');
  const browser = await chromium.launch({
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox'],
  });
  console.log('Browser launched!');
  const page = await browser.newPage();
  console.log('Page created!');
  await page.goto('http://example.com');
  console.log('Page loaded!');
  const title = await page.title();
  console.log('Title:', title);
  await browser.close();
  console.log('Done!');
}

main().catch(console.error);
