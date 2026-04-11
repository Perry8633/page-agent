/**
 * 导出录制结果工具
 * 将 RecordingSession 导出为 JSON/JS/Python 格式
 */

import { exportScript, RecordingSession } from '@page-agent/recorder';
import * as fs from 'fs';
import * as path from 'path';

const OUTPUT_DIR = path.join(__dirname, '../recordings');

/**
 * 确保输出目录存在
 */
function ensureOutputDir(): void {
  if (!fs.existsSync(OUTPUT_DIR)) {
    fs.mkdirSync(OUTPUT_DIR, { recursive: true });
  }
}

/**
 * 导出录制结果
 */
export function exportRecording(
  session: RecordingSession,
  name: string,
  format: 'json' | 'javascript' | 'python'
): string {
  ensureOutputDir();

  const code = exportScript(session, { format });
  const ext = format === 'javascript' ? 'js' : format;
  const filePath = path.join(OUTPUT_DIR, `${name}.${ext}`);

  fs.writeFileSync(filePath, code, 'utf-8');
  console.log(`Exported: ${filePath}`);

  return filePath;
}

/**
 * 导出录制结果为所有格式
 */
export function exportRecordingAllFormats(session: RecordingSession, name: string): void {
  exportRecording(session, name, 'json');
  exportRecording(session, name, 'javascript');
  exportRecording(session, name, 'python');
}

/**
 * 读取已导出的录制文件
 */
export function readRecording(name: string, format: 'json' | 'javascript' | 'python'): string | null {
  const ext = format === 'javascript' ? 'js' : format;
  const filePath = path.join(OUTPUT_DIR, `${name}.${ext}`);

  if (!fs.existsSync(filePath)) {
    return null;
  }

  return fs.readFileSync(filePath, 'utf-8');
}
