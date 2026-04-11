/**
 * 测试录制工具封装
 * 封装 ActionRecorder，提供更简单的测试接口
 */

import { ActionRecorder, RecordingSession } from '@page-agent/recorder';

export interface TestRecorderConfig {
  pageUrl: string;
  testName: string;
  model?: string;
}

export class TestRecorder {
  private recorder: ActionRecorder;
  private config: TestRecorderConfig;

  constructor(config: TestRecorderConfig) {
    this.recorder = new ActionRecorder();
    this.config = config;
  }

  /**
   * 开始录制
   */
  start(): RecordingSession {
    return this.recorder.start(this.config.pageUrl, this.config.testName, this.config.model);
  }

  /**
   * 记录一个 action
   */
  record(action: Parameters<typeof this.recorder.record>[0]): void {
    this.recorder.record(action);
  }

  /**
   * 停止录制并返回 session
   */
  stop(): RecordingSession | null {
    return this.recorder.stop();
  }

  /**
   * 获取当前录制状态
   */
  isRecording(): boolean {
    return this.recorder.isRecording();
  }

  /**
   * 获取当前 session
   */
  getSession(): RecordingSession | null {
    return this.recorder.getSession();
  }

  /**
   * 获取录制的 action 数量
   */
  getActionCount(): number {
    return this.recorder.getActionCount();
  }

  /**
   * 记录点击
   */
  recordClick(params: {
    selector: string;
    selectorType?: 'css' | 'xpath' | 'text' | 'role';
    description?: string;
  }) {
    this.recorder.recordClick(params);
  }

  /**
   * 记录输入
   */
  recordInput(params: {
    selector: string;
    value: string;
    description?: string;
  }) {
    this.recorder.recordInput(params);
  }
}
