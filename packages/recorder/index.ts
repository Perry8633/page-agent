/**
 * Page Agent Recorder - 录制-导出-重放 功能
 * 
 * 提供录制 page-agent 的 DOM 操作并导出为可执行脚本的能力
 * 导出的脚本可在无 LLM 情况下自动重放
 * 
 * @example
 * import { ActionRecorder, exportScript } from '@page-agent/recorder';
 * 
 * // 开始录制
 * const recorder = new ActionRecorder();
 * recorder.start('https://example.com', 'Example Page');
 * 
 * // ... 执行一些 page-agent 操作 ...
 * 
 * // 停止录制并导出
 * const session = recorder.stop();
 * const script = exportScript(session, { format: 'javascript' });
 * console.log(script);
 */

export { ActionRecorder, getRecorder } from './recorder.js';
export type { RecordingSession, RecordedAction } from './types.js';

export { exportScript } from './exporter.js';
export type { ExportOptions, ReportedScript } from './exporter.js';

export { ActionReplayer, replayFromScript } from './replay.js';
export type { ReplayOptions, ReplayResult } from './replay.js';

export type {
  ActionType,
  RecordedAction,
  ClickAction,
  InputAction,
  SelectAction,
  HoverAction,
  ScrollAction,
  WaitAction,
  NavigateAction,
  ExecuteAction,
  ScreenshotAction,
  RecordingSession,
  ReplayConfig,
  ExportedScript,
} from './types.js';
