/**
 * PageAgent 执行器封装
 * 用于在 Playwright 浏览器环境中执行 page-agent 任务
 */

import type { Page } from '@playwright/test';

export interface ExecutorConfig {
  model: string;
  baseURL: string;
  apiKey?: string;
  language?: string;
}

export interface ExecutionResult {
  success: boolean;
  data: string;
  history: any[];
}

export class AgentExecutor {
  private page: Page;
  private config: ExecutorConfig;

  constructor(page: Page, config: ExecutorConfig) {
    this.page = page;
    this.config = config;
  }

  /**
   * 在页面中执行 page-agent 任务
   */
  async executeTask(task: string): Promise<ExecutionResult> {
    const script = `
      (async () => {
        const config = {
          model: ${JSON.stringify(this.config.model)},
          baseURL: ${JSON.stringify(this.config.baseURL)},
          apiKey: ${JSON.stringify(this.config.apiKey || '')},
          language: ${JSON.stringify(this.config.language || 'zh-CN')},
        };

        // 如果已经有 pageAgent 实例，先清理
        if (window.__pageAgent && !window.__pageAgent.disposed) {
          window.__pageAgent.dispose();
        }

        // 创建新的 pageAgent 实例
        const { PageAgent } = await import('page-agent');
        window.__pageAgent = new PageAgent({
          ...config,
          interactiveBlacklist: [document.getElementById('root')].filter(Boolean),
        });

        // 执行任务
        const result = await window.__pageAgent.execute(${JSON.stringify(task)});
        return result;
      })()
    `;

    try {
      const result = await this.page.evaluate(script);
      return result as ExecutionResult;
    } catch (error: any) {
      return {
        success: false,
        data: error.message || 'Unknown error',
        history: [],
      };
    }
  }

  /**
   * 获取 pageAgent 的历史记录
   */
  async getHistory(): Promise<any[]> {
    return this.page.evaluate(() => {
      if (window.__pageAgent) {
        return window.__pageAgent.history || [];
      }
      return [];
    });
  }

  /**
   * 停止当前任务
   */
  async stop(): Promise<void> {
    return this.page.evaluate(() => {
      if (window.__pageAgent && !window.__pageAgent.disposed) {
        window.__pageAgent.stop();
      }
    });
  }
}

// 全局变量类型声明
declare global {
  interface Window {
    __pageAgent?: any;
  }
}
