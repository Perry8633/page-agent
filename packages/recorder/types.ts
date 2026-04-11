/**
 * page-agent 录制器类型定义
 * 定义录制-导出-重放功能的数据结构
 */

/** 支持的 Action 类型 */
export type ActionType =
  | 'click'      // 点击元素
  | 'input'      // 输入文本
  | 'select'     // 选择下拉选项
  | 'hover'      // 悬停
  | 'scroll'     // 滚动
  | 'wait'       // 等待
  | 'navigate'   // 导航
  | 'screenshot' // 截图（标记用，非实际截图）
  | 'execute';   // 执行自定义 JS

/** Action 基类 */
export interface BaseAction {
  /** Action 类型 */
  type: ActionType;
  /** 相对时间戳（毫秒，从录制开始计时） */
  timestamp: number;
  /** 目标元素的 CSS 选择器或 XPath */
  selector?: string;
  /** 选择器类型 */
  selectorType?: 'css' | 'xpath' | 'text' | 'role';
  /** 备注 */
  description?: string;
}

/** 点击 Action */
export interface ClickAction extends BaseAction {
  type: 'click';
  /** 点击的鼠标按钮：left | right | middle */
  button?: 'left' | 'right' | 'middle';
  /** 点击次数 */
  clickCount?: number;
  /** 元素在视口中的位置 */
  position?: { x: number; y: number };
}

/** 输入 Action */
export interface InputAction extends BaseAction {
  type: 'input';
  /** 输入的文本值 */
  value: string;
  /** 是否追加（而非替换） */
  append?: boolean;
  /** 按下的键（模拟键盘） */
  pressKeys?: string[];
}

/** 选择 Action */
export interface SelectAction extends BaseAction {
  type: 'select';
  /** 选中的选项值 */
  value: string | string[];
  /** 按选项文本选择 */
  label?: string;
}

/** 悬停 Action */
export interface HoverAction extends BaseAction {
  type: 'hover';
}

/** 滚动 Action */
export interface ScrollAction extends BaseAction {
  type: 'scroll';
  /** 滚动方向 */
  direction?: 'up' | 'down' | 'left' | 'right';
  /** 滚动距离（像素） */
  amount?: number;
  /** 滚动到的元素 */
  elementSelector?: string;
}

/** 等待 Action */
export interface WaitAction extends BaseAction {
  type: 'wait';
  /** 等待时间（毫秒） */
  duration?: number;
  /** 等待某个元素出现 */
  waitForSelector?: string;
}

/** 导航 Action */
export interface NavigateAction extends BaseAction {
  type: 'navigate';
  /** 目标 URL */
  url: string;
}

/** 执行自定义 JS */
export interface ExecuteAction extends BaseAction {
  type: 'execute';
  /** JS 代码 */
  code: string;
}

/** 截图标记 */
export interface ScreenshotAction extends BaseAction {
  type: 'screenshot';
  /** 截图描述 */
  label?: string;
}

/** 并集类型 */
export typeRecordedAction =
  | ClickAction
  | InputAction
  | SelectAction
  | HoverAction
  | ScrollAction
  | WaitAction
  | NavigateAction
  | ExecuteAction
  | ScreenshotAction;

/**
 * 录制会话
 * 包含一次录制中的所有 action 和元数据
 */
export interface RecordingSession {
  /** 会话 ID */
  id: string;
  /** 录制开始时间 */
  startTime: number;
  /** 录制结束时间 */
  endTime?: number;
  /** 页面 URL（录制开始的页面） */
  pageUrl: string;
  /** 页面标题 */
  pageTitle?: string;
  /** 所有录制的 action */
  actions: RecordedAction[];
  /** 录制时使用的 LLM 模型（如果有） */
  model?: string;
}

/**
 * 导出的脚本配置
 */
export interface ReplayConfig {
  /** 是否等待每个 action 完成 */
  waitForSelector?: number; // 等待超时（毫秒）
  /** action 之间默认间隔 */
  defaultDelay?: number;
  /** 失败时重试次数 */
  retryCount?: number;
  /** 是否截图（每步之后） */
  screenshotOnStep?: boolean;
}

/**
 * 导出的脚本格式
 */
export interface ExportedScript {
  /** 脚本版本 */
  version: string;
  /** 录制时间 */
  recordedAt: number;
  /** page-agent 版本 */
  pageAgentVersion: string;
  /** 页面信息 */
  page: {
    url: string;
    title?: string;
  };
  /** 动作序列 */
  actions: RecordedAction[];
  /** 重放配置 */
  config?: ReplayConfig;
}
