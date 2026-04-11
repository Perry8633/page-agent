/**
 * 本地搜索测试 - 验证测试框架是否正常工作
 * 使用本地 HTML 文件模拟搜索功能
 */

import { test, expect, chromium, type Browser, type Page } from '@playwright/test';
import { ActionRecorder } from '@page-agent/recorder';
import { fileURLToPath } from 'url';
import * as path from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const LOCAL_HTML_PATH = path.join(__dirname, '../fixtures/search-test.html');

let browser: Browser;
let page: Page;
let recorder: ActionRecorder;

test.describe('本地搜索测试', () => {
  test.beforeAll(async () => {
    // 启动浏览器
    browser = await chromium.launch({
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox'],
    });
    const context = await browser.newContext();
    page = await context.newPage();

    // 打开本地 HTML 文件
    await page.goto(`file://${LOCAL_HTML_PATH}`);
    await page.waitForLoadState('domcontentloaded');

    // 初始化录制器
    recorder = new ActionRecorder();
    recorder.start(`file://${LOCAL_HTML_PATH}`, 'local-search', 'test-model');
  });

  test.afterAll(async () => {
    // 停止录制
    const session = recorder.stop();

    if (session && session.actions.length > 0) {
      console.log('\n=== 录制结果 ===');
      console.log('页面:', session.pageUrl);
      console.log('Action 数量:', session.actions.length);
      console.log('Actions:', JSON.stringify(session.actions.map(a => ({ type: a.type, selector: a.selector })), null, 2));
    }

    // 关闭浏览器
    await browser.close();
  });

  test('输入搜索词并点击搜索按钮', async () => {
    // 输入搜索词
    await page.fill('#search-input', '测试搜索');

    // 点击搜索按钮
    await page.click('#search-btn');

    // 等待结果出现
    await page.waitForSelector('.result-item');

    // 验证结果数量
    const results = await page.locator('.result-item').count();
    expect(results).toBe(10);

    // 记录点击搜索按钮的动作
    recorder.recordClick({
      selector: '#search-btn',
      description: '点击搜索按钮',
    });

    expect(recorder.getActionCount()).toBe(1);
  });

  test('点击前5个搜索结果', async () => {
    // 先执行搜索
    await page.fill('#search-input', '测试');
    await page.click('#search-btn');
    await page.waitForSelector('.result-item');

    // 点击前5个结果
    for (let i = 0; i < 5; i++) {
      await page.locator('.result-item').nth(i).click();
      recorder.recordClick({
        selector: `.result-item:nth-child(${i + 1})`,
        description: `点击搜索结果 ${i + 1}`,
      });
    }

    // 验证有5次点击
    const session = recorder.getSession();
    const clickActions = session?.actions.filter(a => a.type === 'click') || [];
    expect(clickActions.length).toBeGreaterThanOrEqual(5);
  });
});
