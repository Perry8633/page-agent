/**
 * Chrome DevTools MCP 集成模块
 * 
 * 将 page-agent 录制功能与 Chrome DevTools MCP 结合
 * 实现：当 MCP 执行任务时自动录制，导出后可无 LLM 重放
 */

import type { RecordingSession, RecordedAction } from '../types.js';
import { ActionRecorder } from '../recorder.js';
import { exportScript } from '../exporter.js';

export interface ChromeDevToolsMCPConfig {
  /** MCP Server 地址 */
  serverUrl?: string;
  /** WebSocket 调试端口 */
  debuggerPort?: number;
  /** 是否自动开始录制 */
  autoRecord?: boolean;
  /** 录制选项 */
  recorderOptions?: {
    defaultDelay?: number;
    retryCount?: number;
  };
}

/**
 * ChromeDevToolsMCP 集成类
 * 
 * 封装与 Chrome DevTools MCP 的交互，自动录制执行的操作
 */
export class ChromeDevToolsMCPIntegration {
  private recorder: ActionRecorder;
  private config: Required<ChromeDevToolsMCPConfig>;
  private isConnected: boolean = false;
  private recordedActions: Map<string, RecordedAction[]> = new Map();

  constructor(config: ChromeDevToolsMCPConfig = {}) {
    this.recorder = new ActionRecorder();
    this.config = {
      serverUrl: config.serverUrl ?? 'http://localhost:9222',
      debuggerPort: config.debuggerPort ?? 9222,
      autoRecord: config.autoRecord ?? true,
      recorderOptions: config.recorderOptions ?? { defaultDelay: 500, retryCount: 2 },
    };
  }

  /**
   * 开始录制会话
   */
  startRecording(pageUrl: string, pageTitle?: string): RecordingSession {
    const session = this.recorder.start(pageUrl, pageTitle);
    console.log('[ChromeDevTools MCP] Recording started:', session.id);
    return session;
  }

  /**
   * 停止录制并获取会话
   */
  stopRecording(): RecordingSession | null {
    const session = this.recorder.stop();
    if (session) {
      console.log('[ChromeDevTools MCP] Recording stopped:', session.id, 'actions:', session.actions.length);
    }
    return session;
  }

  /**
   * 获取当前录制状态
   */
  isRecording(): boolean {
    return this.recorder.isRecording();
  }

  /**
   * 录制一个 action（由 page-agent 的 hook 调用）
   */
  recordAction(action: Omit<RecordedAction, 'timestamp'>): void {
    this.recorder.record(action);
  }

  /**
   * 导出录制内容
   */
  exportRecording(format: 'json' | 'javascript' | 'python' = 'javascript'): string {
    const session = this.recorder.getSession();
    if (!session) {
      throw new Error('No active recording session');
    }
    return exportScript(session, {
      format,
      config: {
        defaultDelay: this.config.recorderOptions.defaultDelay,
        retryCount: this.config.recorderOptions.retryCount,
      },
    });
  }

  /**
   * 保存录制脚本到文件
   */
  async saveRecording(filePath: string, format: 'json' | 'javascript' | 'python' = 'javascript'): Promise<void> {
    const fs = await import('fs');
    const session = this.recorder.getSession();
    if (!session) {
      throw new Error('No active recording session');
    }
    const script = exportScript(session, { format });
    fs.writeFileSync(filePath, script);
    console.log('[ChromeDevTools MCP] Script saved to:', filePath);
  }

  /**
   * 从 CDP (Chrome DevTools Protocol) 事件中提取 action
   * 
   * 当 CDP 报告 DOM 修改时，转换为 RecordedAction
   */
  async handleCDPEvent(event: CDPEvent): Promise<void> {
    if (!this.isRecording()) return;

    switch (event.type) {
      case 'DOM.flattenedStructureUpdated':
        // DOM 结构更新，可以记录
        break;

      case 'Input.dispatchMouseEvent':
        this.recordAction({
          type: 'click',
          selector: this.findSelectorFromNodeId(event.nodeId),
          description: `Click at (${event.x}, ${event.y})`,
        });
        break;

      case 'Input.dispatchKeyEvent':
        if (event.type === 'keyDown' && event.text) {
          this.recordAction({
            type: 'input',
            selector: this.findActiveElementSelector(),
            value: event.text,
            description: `Type: ${event.text}`,
          });
        }
        break;

      case 'Page.navigate':
        this.recordAction({
          type: 'navigate',
          url: event.url,
          description: `Navigate to ${event.url}`,
        });
        break;
    }
  }

  /**
   * 查找给定 NodeId 的 CSS 选择器
   */
  private findSelectorFromNodeId(nodeId: number): string {
    // 实际实现需要 CDP 的 resolveNode 方法
    // 这里返回占位符
    return `[data-node-id="${nodeId}"]`;
  }

  /**
   * 获取当前活动元素的 CSS 选择器
   */
  private findActiveElementSelector(): string {
    // 实际实现需要 CDP 的 DOM.getDocument 和_activeElement
    return '*:focus';
  }
}

/**
 * CDP 事件类型（简化定义）
 */
export interface CDPEvent {
  type: string;
  nodeId?: number;
  x?: number;
  y?: number;
  text?: string;
  url?: string;
}

/**
 * 便捷函数：创建默认集成实例
 */
export function createChromeDevToolsMCPIntegration(config?: ChromeDevToolsMCPConfig): ChromeDevToolsMCPIntegration {
  return new ChromeDevToolsMCPIntegration(config);
}

/**
 * 完整的使用示例
 */
export const usageExample = `
/**
 * 完整使用流程：
 * 
 * 1. 初始化 Chrome DevTools MCP 集成
 *    const integration = createChromeDevToolsMCPIntegration({
 *      autoRecord: true,
 *      recorderOptions: { defaultDelay: 500, retryCount: 2 },
 *    });
 * 
 * 2. 开始录制
 *    integration.startRecording('https://example.com', 'Example');
 * 
 * 3. 执行任务（通过 MCP）
 *    // ... 任务执行中，自动录制所有操作 ...
 * 
 * 4. 停止录制并导出
 *    integration.stopRecording();
 *    const script = integration.exportRecording('javascript');
 * 
 * 5. 保存脚本
 *    await integration.saveRecording('./my-script.js', 'javascript');
 * 
 * 6. 无 LLM 重放
 *    // 使用 Playwright 执行
 *    node my-script.js
 */
`;
