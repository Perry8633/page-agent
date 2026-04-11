/**
 * ActionExporter - 导出器
 * 将录制的 action 序列导出为可执行脚本
 */

import type { RecordingSession, RecordedAction, ExportedScript, ReplayConfig } from './types.js';

const PAGE_AGENT_VERSION = '1.7.1';

export interface ExportOptions {
  /** 导出格式 */
  format: 'json' | 'javascript' | 'python';
  /** 是否包含 PageAgent 初始化代码 */
  includeInit?: boolean;
  /** 是否美化输出（格式化 JSON） */
  pretty?: boolean;
  /** 重放配置 */
  config?: ReplayConfig;
}

/**
 * 将 action 序列导出为可执行脚本
 */
export function exportScript(
  session: RecordingSession,
  options: ExportOptions
): string {
  const script: ExportedScript = {
    version: '1.0.0',
    recordedAt: session.startTime,
    pageAgentVersion: PAGE_AGENT_VERSION,
    page: {
      url: session.pageUrl,
      title: session.pageTitle,
    },
    actions: session.actions,
    config: options.config,
  };

  switch (options.format) {
    case 'json':
      return exportAsJson(script, options.pretty ?? false);
    case 'javascript':
      return exportAsJavaScript(script, options);
    case 'python':
      return exportAsPython(script);
    default:
      throw new Error(`Unsupported format: ${options.format}`);
  }
}

/**
 * 导出为 JSON 格式
 */
function exportAsJson(script: ExportedScript, pretty: boolean): string {
  return pretty ? JSON.stringify(script, null, 2) : JSON.stringify(script);
}

/**
 * 导出为 JavaScript 格式
 */
function exportAsJavaScript(script: ExportedScript, options: ExportOptions): string {
  const lines: string[] = [];

  lines.push(`// Page Agent Replay Script`);
  lines.push(`// Recorded: ${new Date(script.recordedAt).toISOString()}`);
  lines.push(`// Page: ${script.page.url}`);
  lines.push(`// Actions: ${script.actions.length}`);
  lines.push(``);
  lines.push(`// Usage:`);
  lines.push(`//   node replay-script.js`);
  lines.push(`//   or: npx ts-node replay-script.ts (with tsx)`);
  lines.push(``);

  if (options.includeInit !== false) {
    lines.push(`import { PageAgent } from 'page-agent';`);
    lines.push(``);
  }

  lines.push(`// Action definitions`);
  lines.push(`const actions = ${JSON.stringify(script.actions, null, 2)};`);
  lines.push(``);

  // 添加 replay 函数
  lines.push(`/**`);
  lines.push(` * 执行单个 action`);
  lines.push(` */`);
  lines.push(`async function executeAction(page, action) {`);
  lines.push(`  const { type, selector, ...params } = action;`);
  lines.push(`  `);
  lines.push(`  switch (type) {`);
  lines.push(`    case 'click':`);
  lines.push(`      await page.click(selector, { button: params.button, clickCount: params.clickCount });`);
  lines.push(`      break;`);
  lines.push(`    case 'input':`);
  lines.push(`      if (params.append) {`);
  lines.push(`        await page.fill(selector, '');`);
  lines.push(`        await page.type(selector, params.value);`);
  lines.push(`      } else {`);
  lines.push(`        await page.fill(selector, params.value);`);
  lines.push(`      }`);
  lines.push(`      break;`);
  lines.push(`    case 'select':`);
  lines.push(`      await page.selectOption(selector, params.value);`);
  lines.push(`      break;`);
  lines.push(`    case 'hover':`);
  lines.push(`      await page.hover(selector);`);
  lines.push(`      break;`);
  lines.push(`    case 'scroll':`);
  lines.push(`      if (params.elementSelector) {`);
  lines.push(`        await page.locator(params.elementSelector).scrollIntoViewIfNeeded();`);
  lines.push(`      } else {`);
  lines.push(`        const dir = params.direction || 'down';`);
  lines.push(`        const amount = params.amount || 300;`);
  lines.push(`        await page.evaluate((d, a) => window.scrollBy(0, d === 'up' ? -a : d === 'down' ? a : 0), dir, amount);`);
  lines.push(`      }`);
  lines.push(`      break;`);
  lines.push(`    case 'wait':`);
  lines.push(`      if (params.waitForSelector) {`);
  lines.push(`        await page.waitForSelector(params.waitForSelector, { timeout: ${script.config?.waitForSelector ?? 30000} });`);
  lines.push(`      } else {`);
  lines.push(`        await page.waitForTimeout(params.duration || 1000);`);
  lines.push(`      }`);
  lines.push(`      break;`);
  lines.push(`    case 'navigate':`);
  lines.push(`      await page.goto(params.url);`);
  lines.push(`      break;`);
  lines.push(`    case 'execute':`);
  lines.push(`      await page.evaluate(params.code);`);
  lines.push(`      break;`);
  lines.push(`    default:`);
  lines.push(`      console.warn('Unknown action type:', type);`);
  lines.push(`  }`);
  lines.push(`}`);
  lines.push(``);

  // 添加 replay 主函数
  lines.push(`/**`);
  lines.push(` * 重放所有 action`);
  lines.push(` */`);
  lines.push(`async function replay(page, actionsToReplay) {`);
  lines.push(`  actionsToReplay = actionsToReplay || actions;`);
  lines.push(`  `);
  if (script.config?.defaultDelay) {
    lines.push(`  const defaultDelay = ${script.config.defaultDelay};`);
  }
  lines.push(`  `);
  lines.push(`  for (let i = 0; i < actionsToReplay.length; i++) {`);
  lines.push(`    const action = actionsToReplay[i];`);
  lines.push(`    console.log(\`[\${i + 1}/\${actionsToReplay.length}] \${action.type}: \${action.selector || action.description || ''}\`);`);
  lines.push(`    `);
  lines.push(`    try {`);
  lines.push(`      await executeAction(page, action);`);
  lines.push(`      ${script.config?.defaultDelay ? `await page.waitForTimeout(defaultDelay);` : '// No default delay'}`);
  lines.push(`    } catch (error) {`);
  lines.push(`      console.error('Action failed:', error.message);`);
  if (script.config?.retryCount) {
    lines.push(`      // Retry ${script.config.retryCount} times`);
    lines.push(`      for (let r = 0; r < ${script.config.retryCount}; r++) {`);
    lines.push(`        try {`);
    lines.push(`          await page.waitForTimeout(1000);`);
    lines.push(`          await executeAction(page, action);`);
    lines.push(`          break;`);
    lines.push(`        } catch (retryError) {`);
    lines.push(`          console.error(\`Retry \${r + 1} failed:\`, retryError.message);`);
    lines.push(`        }`);
    lines.push(`      }`);
  } else {
    lines.push(`      // Continue on error (no retry)`);
    lines.push(`      // throw error; // Uncomment to stop on first error`);
  }
  lines.push(`    }`);
  lines.push(`  }`);
  lines.push(`  `);
  lines.push(`  console.log('Replay completed!');`);
  lines.push(`}`);
  lines.push(``);

  // 添加 Playwright 启动代码（可选）
  if (options.includeInit !== false) {
    lines.push(`// Playwright browser setup`);
    lines.push(`import { chromium } from 'playwright';`);
    lines.push(``);
    lines.push(`async function main() {`);
    lines.push(`  const browser = await chromium.launch({ headless: true });`);
    lines.push(`  const page = await browser.newPage();`);
    lines.push(`  `);
    lines.push(`  // Navigate to starting page`);
    lines.push(`  await page.goto('${script.page.url}');`);
    lines.push(`  `);
    lines.push(`  // Run replay`);
    lines.push(`  await replay(page);`);
    lines.push(`  `);
    lines.push(`  // Cleanup`);
    lines.push(`  await browser.close();`);
    lines.push(`}`);
    lines.push(``);
    lines.push(`main().catch(console.error);`);
  }

  return lines.join('\n');
}

/**
 * 导出为 Python 格式（使用 Playwright Python）
 */
function exportAsPython(script: ExportedScript): string {
  const lines: string[] = [];

  lines.push(`# Page Agent Replay Script (Python)`);
  lines.push(`# Recorded: ${new Date(script.recordedAt).toISOString()}`);
  lines.push(`# Page: ${script.page.url}`);
  lines.push(`# Actions: ${script.actions.length}`);
  lines.push(``);
  lines.push(`from playwright.sync_api import sync_playwright`);
  lines.push(``);

  // Actions as Python list
  lines.push(`actions = [`);
  for (const action of script.actions) {
    const cleaned = { ...action };
    delete (cleaned as any).timestamp;
    lines.push(`    ${JSON.stringify(cleaned)},`);
  }
  lines.push(`]`);
  lines.push(``);

  lines.push("def execute_action(page, action_type, selector, **params):");
  lines.push('    """Execute a single action"""');
  lines.push('    if action_type == "click":');
  lines.push("        page.click(selector)");
  lines.push('    elif action_type == "input":');
  lines.push('        page.fill(selector, params.get("value", ""))');
  lines.push('    elif action_type == "select":');
  lines.push("        page.select_option(selector, params.get('value'))");
  lines.push('    elif action_type == "hover":');
  lines.push("        page.hover(selector)");
  lines.push('    elif action_type == "scroll":');
  lines.push('        direction = params.get("direction", "down")');
  lines.push("        amount = params.get('amount', 300)");
  lines.push('        if direction == "up":');
  lines.push('            page.evaluate(f"window.scrollBy(0, -{amount})")');
  lines.push("        else:");
  lines.push('            page.evaluate(f"window.scrollBy(0, {amount})")');
  lines.push('    elif action_type == "wait":');
  lines.push("        duration = params.get('duration', 1000)");
  lines.push("        page.wait_for_timeout(duration)");
  lines.push('    elif action_type == "navigate":');
  lines.push("        page.goto(params.get('url'))");
  lines.push('    elif action_type == "execute":');
  lines.push("        page.evaluate(params.get('code'))");
  lines.push("");

  lines.push("def replay(page, actions_to_replay=None):");
  lines.push('    """Replay all recorded actions"""');
  lines.push("    actions_to_replay = actions_to_replay or actions");
  lines.push("    for i, action in enumerate(actions_to_replay):");
  lines.push('        action_type = action.get("type")');
  lines.push('        selector = action.get("selector", "")');
  lines.push('        params = {k: v for k, v in action.items() if k not in ["type", "selector", "timestamp"]}');
  lines.push('        print(f"[{i+1}/{len(actions_to_replay)}] {action_type}: {selector}")');
  lines.push("        try:");
  lines.push("            execute_action(page, action_type, selector, **params)");
  lines.push("        except Exception as e:");
  lines.push('            print(f"Action failed: {e}")');
  lines.push("            # Continue on error");
  lines.push('    print("Replay completed!")');
  lines.push(``);

  lines.push(`def main():`);
  lines.push(`    with sync_playwright() as p:`);
  lines.push(`        browser = p.chromium.launch(headless=True)`);
  lines.push(`        page = browser.new_page()`);
  lines.push(`        page.goto("${script.page.url}")`);
  lines.push(`        replay(page)`);
  lines.push(`        browser.close()`);
  lines.push(``);
  lines.push(`if __name__ == "__main__":`);
  lines.push(`    main()`);

  return lines.join('\n');
}

/**
 * 保存脚本到文件
 */
export async function saveScript(
  session: RecordingSession,
  options: ExportOptions,
  filePath: string
): Promise<void> {
  const content = exportScript(session, options);
  // 注意：实际的文件写入需要通过 Node.js fs 或其他方式
  // 这里只是返回内容，由调用者决定如何保存
  return content as any;
}
