/**
 * ActionReplayer - 重放器
 * 无需 LLM，自动执行录制的 action 序列
 */

import type { RecordedAction, ReplayConfig } from './types.js';

export interface ReplayOptions {
  /** 等待超时（毫秒） */
  timeout?: number;
  /** 每步之间默认延迟（毫秒） */
  stepDelay?: number;
  /** 失败时重试次数 */
  retryCount?: number;
  /** 遇到错误时继续还是停止 */
  continueOnError?: boolean;
  /** 每步之后截图 */
  screenshotOnStep?: boolean;
  /** 截图保存函数 */
  screenshotFn?: (label: string) => Promise<void>;
}

const DEFAULT_OPTIONS: Required<ReplayOptions> = {
  timeout: 30000,
  stepDelay: 500,
  retryCount: 0,
  continueOnError: true,
  screenshotOnStep: false,
  screenshotFn: async () => {},
};

/**
 * ActionReplayer - 执行录制的 action 序列
 */
export class ActionReplayer {
  private options: ReplayOptions;

  constructor(options: ReplayOptions = {}) {
    this.options = { ...DEFAULT_OPTIONS, ...options };
  }

  /**
   * 执行单个 action
   */
  async executeAction(page: any, action: RecordedAction): Promise<void> {
    const { type, selector, ...params } = action;

    switch (type) {
      case 'click':
        await this.executeClick(page, selector!, params);
        break;

      case 'input':
        await this.executeInput(page, selector!, params);
        break;

      case 'select':
        await this.executeSelect(page, selector!, params);
        break;

      case 'hover':
        await page.locator(selector!).hover();
        break;

      case 'scroll':
        await this.executeScroll(page, selector, params);
        break;

      case 'wait':
        await this.executeWait(page, params);
        break;

      case 'navigate':
        await page.goto(params.url);
        break;

      case 'execute':
        await page.evaluate(params.code);
        break;

      case 'screenshot':
        if (this.options.screenshotOnStep) {
          await this.options.screenshotFn();
        }
        break;

      default:
        console.warn(`[Replayer] Unknown action type: ${type}`);
    }
  }

  /**
   * 执行点击
   */
  private async executeClick(page: any, selector: string, params: any): Promise<void> {
    const options: any = {};
    if (params.button && params.button !== 'left') {
      options.button = params.button;
    }
    if (params.clickCount && params.clickCount > 1) {
      options.clickCount = params.clickCount;
    }

    await page.locator(selector).first().click(options);
  }

  /**
   * 执行输入
   */
  private async executeInput(page: any, selector: string, params: any): Promise<void> {
    if (params.append) {
      // 追加模式：先聚焦，不清空
      await page.locator(selector).click();
      await page.keyboard.type(params.value);
    } else {
      // 替换模式：使用 fill
      await page.locator(selector).fill(params.value);
    }

    // 模拟按键
    if (params.pressKeys && Array.isArray(params.pressKeys)) {
      for (const key of params.pressKeys) {
        await page.keyboard.press(key);
      }
    }
  }

  /**
   * 执行选择
   */
  private async executeSelect(page: any, selector: string, params: any): Promise<void> {
    if (params.value) {
      await page.locator(selector).selectOption(params.value);
    } else if (params.label) {
      await page.locator(selector).selectOption({ label: params.label });
    }
  }

  /**
   * 执行滚动
   */
  private async executeScroll(page: any, selector: string | undefined, params: any): Promise<void> {
    if (selector) {
      await page.locator(selector).scrollIntoViewIfNeeded();
    } else {
      const direction = params.direction || 'down';
      const amount = params.amount || 300;

      await page.evaluate(
        (dir: string, amt: number) => {
          const deltaY = dir === 'up' ? -amt : dir === 'down' ? amt : 0;
          window.scrollBy(0, deltaY);
        },
        direction,
        amount
      );
    }
  }

  /**
   * 执行等待
   */
  private async executeWait(page: any, params: any): Promise<void> {
    if (params.waitForSelector) {
      await page.locator(params.waitForSelector).waitFor({
        timeout: this.options.timeout,
      });
    } else {
      await page.waitForTimeout(params.duration || 1000);
    }
  }

  /**
   * 重放所有 action
   */
  async replay(page: any, actions: RecordedAction[]): Promise<ReplayResult> {
    const result: ReplayResult = {
      total: actions.length,
      succeeded: 0,
      failed: 0,
      errors: [],
    };

    for (let i = 0; i < actions.length; i++) {
      const action = actions[i];
      const label = `[${i + 1}/${actions.length}] ${action.type}${selector ? `: ${selector}` : ''}`;
      const selector = action.selector || '';

      try {
        await this.executeAction(page, action);

        // 步骤间延迟
        if (this.options.stepDelay > 0) {
          await page.waitForTimeout(this.options.stepDelay);
        }

        result.succeeded++;
      } catch (error: any) {
        result.failed++;

        const errorInfo = {
          index: i,
          action,
          error: error.message,
        };
        result.errors.push(errorInfo);

        console.error(`[Replayer] ${label} failed: ${error.message}`);

        if (!this.options.continueOnError) {
          throw error;
        }

        // 重试
        if (this.options.retryCount > 0) {
          for (let r = 1; r <= this.options.retryCount; r++) {
            try {
              console.log(`[Replayer] Retry ${r}/${this.options.retryCount}...`);
              await page.waitForTimeout(1000 * r); // 递增等待
              await this.executeAction(page, action);
              result.succeeded++;
              result.failed--; // 抵消上面的++
              result.errors.pop();
              break;
            } catch (retryError: any) {
              console.error(`[Replayer] Retry ${r} failed: ${retryError.message}`);
              if (r === this.options.retryCount) {
                result.errors[result.errors.length - 1].error = retryError.message;
              }
            }
          }
        }
      }
    }

    return result;
  }
}

/**
 * 重放结果
 */
export interface ReplayResult {
  total: number;
  succeeded: number;
  failed: number;
  errors: {
    index: number;
    action: RecordedAction;
    error: string;
  }[];
}

/**
 * 便捷函数：加载 JSON 脚本并重放
 */
export async function replayFromScript(
  page: any,
  scriptPath: string,
  options?: ReplayOptions
): Promise<ReplayResult> {
  const fs = await import('fs');
  const content = fs.readFileSync(scriptPath, 'utf-8');
  const script = JSON.parse(content);

  const replayer = new ActionReplayer(options);
  return replayer.replay(page, script.actions);
}
