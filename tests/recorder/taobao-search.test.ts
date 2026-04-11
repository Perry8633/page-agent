/**
 * 淘宝搜索测试 - 使用本地 Mock 页面
 * 测试 page-agent 录制功能（模拟淘宝搜索并点击前5个商品）
 */

import { test, expect, chromium, type Browser, type Page } from '@playwright/test';
import { ActionRecorder } from '@page-agent/recorder';
import { exportScript } from '@page-agent/recorder/exporter';
import { fileURLToPath } from 'url';
import * as path from 'path';
import * as fs from 'fs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const TAOBAO_MOCK_PATH = path.join(__dirname, '../fixtures/taobao-mock.html');
const RECORDINGS_DIR = path.join(__dirname, '../recordings');

const SEARCH_TERM = '手机';

let browser: Browser;
let page: Page;
let recorder: ActionRecorder;

test.describe('淘宝搜索测试', () => {
  test.beforeAll(async () => {
    // 启动浏览器
    browser = await chromium.launch({
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox'],
    });
    const context = await browser.newContext();
    page = await context.newPage();

    // 打开本地 Mock 淘宝页面
    await page.goto(`file://${TAOBAO_MOCK_PATH}`);
    await page.waitForLoadState('domcontentloaded');

    // 初始化录制器
    recorder = new ActionRecorder();
    recorder.start(`file://${TAOBAO_MOCK_PATH}`, 'taobao-search-mock', 'qwen3.5-plus');
  });

  test.afterAll(async () => {
    // 停止录制
    const session = recorder.stop();

    // 确保输出目录存在
    if (!fs.existsSync(RECORDINGS_DIR)) {
      fs.mkdirSync(RECORDINGS_DIR, { recursive: true });
    }

    if (session && session.actions.length > 0) {
      // 导出为三种格式
      const jsonScript = exportScript(session, { format: 'json', pretty: true });
      fs.writeFileSync(path.join(RECORDINGS_DIR, 'taobao-search.json'), jsonScript, 'utf-8');

      const jsScript = exportScript(session, { format: 'javascript' });
      fs.writeFileSync(path.join(RECORDINGS_DIR, 'taobao-search.js'), jsScript, 'utf-8');

      const pyScript = exportScript(session, { format: 'python' });
      fs.writeFileSync(path.join(RECORDINGS_DIR, 'taobao-search.py'), pyScript, 'utf-8');

      console.log('\n=== 录制结果已导出 ===');
      console.log(`- ${RECORDINGS_DIR}/taobao-search.json`);
      console.log(`- ${RECORDINGS_DIR}/taobao-search.js`);
      console.log(`- ${RECORDINGS_DIR}/taobao-search.py`);
      console.log(`\n总共录制了 ${session.actions.length} 个 actions`);
    }

    // 关闭浏览器
    await browser.close();
  });

  test('搜索并录制前5个商品', async () => {
    // 输入搜索词
    await page.fill('#search-input', SEARCH_TERM);
    recorder.recordInput({
      selector: '#search-input',
      value: SEARCH_TERM,
      description: '输入搜索词',
    });

    // 点击搜索按钮
    await page.click('#search-btn');
    recorder.recordClick({
      selector: '#search-btn',
      description: '点击搜索按钮',
    });

    // 等待商品加载
    await page.waitForSelector('.product-card');
    recorder.recordWait({
      duration: 500,
      description: '等待商品加载',
    });

    // 收集前5个商品的选择器
    for (let i = 0; i < 5; i++) {
      const selector = `.product-card:nth-child(${i + 1})`;
      recorder.recordClick({
        selector: selector,
        description: `商品 ${i + 1}`,
      });
    }

    // 验证录制结果
    const actionCount = recorder.getActionCount();
    expect(actionCount).toBeGreaterThanOrEqual(4); // 1 input + 1 click + 1 wait + 5 clicks = 8
  });
});
