/**
 * ActionRecorder - 录制器核心实现
 * 拦截 page-agent 的所有 DOM 操作并保存到队列
 */

import type { RecordedAction, RecordingSession } from './types.js';

type ActionCallback = (action: RecordedAction) => void;

export class ActionRecorder {
  private session: RecordingSession | null = null;
  private startTime: number = 0;
  private callbacks: Set<ActionCallback> = new Set();

  /** 开始一个录制会话 */
  start(pageUrl: string, pageTitle?: string, model?: string): RecordingSession {
    this.session = {
      id: this.generateId(),
      startTime: Date.now(),
      pageUrl,
      pageTitle,
      model,
      actions: [],
    };
    this.startTime = Date.now();
    return this.session;
  }

  /** 停止录制并返回会话 */
  stop(): RecordingSession | null {
    if (!this.session) return null;
    this.session.endTime = Date.now();
    const result = this.session;
    this.session = null;
    return result;
  }

  /** 获取当前录制状态 */
  isRecording(): boolean {
    return this.session !== null;
  }

  /** 获取当前会话 */
  getSession(): RecordingSession | null {
    return this.session;
  }

  /**
   * 记录一个 Action
   * 通常由 page-agent 的 hook 或 middleware 调用
   */
  record(action: Omit<RecordedAction, 'timestamp'>): void {
    if (!this.session) {
      console.warn('[ActionRecorder] No active recording session');
      return;
    }

    const recordedAction = {
      ...action,
      timestamp: Date.now() - this.startTime,
    } as RecordedAction;

    this.session.actions.push(recordedAction);

    // 通知所有监听器
    this.callbacks.forEach((cb) => cb(recordedAction));
  }

  /** 快捷方法：录制点击 */
  recordClick(params: {
    selector: string;
    selectorType?: 'css' | 'xpath' | 'text' | 'role';
    button?: 'left' | 'right' | 'middle';
    clickCount?: number;
    description?: string;
  }) {
    this.record({
      type: 'click',
      ...params,
    });
  }

  /** 快捷方法：录制输入 */
  recordInput(params: {
    selector: string;
    selectorType?: 'css' | 'xpath' | 'text' | 'role';
    value: string;
    append?: boolean;
    pressKeys?: string[];
    description?: string;
  }) {
    this.record({
      type: 'input',
      ...params,
    });
  }

  /** 快捷方法：录制选择 */
  recordSelect(params: {
    selector: string;
    selectorType?: 'css' | 'xpath' | 'text' | 'role';
    value?: string | string[];
    label?: string;
    description?: string;
  }) {
    this.record({
      type: 'select',
      ...params,
    });
  }

  /** 快捷方法：录制悬停 */
  recordHover(params: {
    selector: string;
    selectorType?: 'css' | 'xpath' | 'text' | 'role';
    description?: string;
  }) {
    this.record({ type: 'hover', ...params });
  }

  /** 快捷方法：录制滚动 */
  recordScroll(params: {
    direction?: 'up' | 'down' | 'left' | 'right';
    amount?: number;
    elementSelector?: string;
    description?: string;
  }) {
    this.record({ type: 'scroll', ...params });
  }

  /** 快捷方法：录制等待 */
  recordWait(params: { duration?: number; waitForSelector?: string; description?: string }) {
    this.record({ type: 'wait', ...params });
  }

  /** 快捷方法：录制导航 */
  recordNavigate(params: { url: string; description?: string }) {
    this.record({ type: 'navigate', ...params });
  }

  /** 快捷方法：录制自定义执行 */
  recordExecute(params: { code: string; description?: string }) {
    this.record({ type: 'execute', ...params });
  }

  /** 添加监听器 */
  addListener(callback: ActionCallback): void {
    this.callbacks.add(callback);
  }

  /** 移除监听器 */
  removeListener(callback: ActionCallback): void {
    this.callbacks.delete(callback);
  }

  /** 获取已录制的 action 数量 */
  getActionCount(): number {
    return this.session?.actions.length ?? 0;
  }

  /** 获取所有 action */
  getActions(): RecordedAction[] {
    return this.session?.actions ?? [];
  }

  /** 清空当前录制（但不停止） */
  clear(): void {
    if (this.session) {
      this.session.actions = [];
    }
  }

  /** 生成唯一 ID */
  private generateId(): string {
    return `rec_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
  }
}

// 全局单例
let globalRecorder: ActionRecorder | null = null;

export function getRecorder(): ActionRecorder {
  if (!globalRecorder) {
    globalRecorder = new ActionRecorder();
  }
  return globalRecorder;
}
