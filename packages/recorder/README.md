# @page-agent/recorder

> 录制 page-agent 的 DOM 操作，导出为可执行脚本，在无 LLM 情况下自动重放

## 功能

- 🎬 **录制** - 拦截并记录 page-agent 执行的所有 DOM 操作
- 📤 **导出** - 支持 JSON、JavaScript、Python 三种格式
- ▶️ **重放** - 无需 LLM，自动执行录制的操作序列
- 🔧 **可扩展** - 支持自定义 selector 策略和重放逻辑

## 安装

```bash
npm install @page-agent/recorder
```

## 快速开始

### 1. 录制操作

```javascript
import { ActionRecorder } from '@page-agent/recorder';

const recorder = new ActionRecorder();

// 开始录制
recorder.start('https://example.com', 'Example Page');

// ... 执行 page-agent 操作 ...

// 停止录制
const session = recorder.stop();
```

### 2. 导出脚本

```javascript
import { exportScript } from '@page-agent/recorder';

const script = exportScript(session, {
  format: 'javascript',
  includeInit: true,
  config: {
    defaultDelay: 500,
    retryCount: 2,
  },
});

// 保存到文件
fs.writeFileSync('replay-script.js', script);
```

### 3. 无 LLM 重放

```javascript
import { ActionReplayer } from '@page-agent/recorder';
import { chromium } from 'playwright';

const browser = await chromium.launch({ headless: true });
const page = await browser.newPage();
await page.goto('https://example.com');

const replayer = new ActionReplayer({
  stepDelay: 500,
  retryCount: 2,
  continueOnError: true,
});

const result = await replayer.replay(page, session.actions);

console.log(`Replay: ${result.succeeded}/${result.total} succeeded`);
if (result.failed > 0) {
  console.log('Errors:', result.errors);
}

await browser.close();
```

## 与 Chrome DevTools MCP 集成

将录制功能与 Chrome DevTools MCP 结合，实现智能录制：

```javascript
import { ActionRecorder } from '@page-agent/recorder';
import { ChromeDMCPClient } from './integrations/chrome-devtools-mcp.js';

// 创建录制器
const recorder = new ActionRecorder();

// 连接 Chrome DevTools MCP
const client = new ChromeDMCPClient();

// 监听 MCP 命令
client.on('execute_task', async (task) => {
  // 开始录制（如果还没有开始）
  if (!recorder.isRecording()) {
    const pageInfo = await client.getPageInfo();
    recorder.start(pageInfo.url, pageInfo.title);
  }

  // 执行原始任务
  const result = await client.executeTask(task);

  // 录制已自动完成（通过 page-agent 的 hook）

  return result;
});

// 导出脚本
client.on('export_script', async (format) => {
  const session = recorder.stop();
  return exportScript(session, { format });
});
```

## API

### ActionRecorder

| 方法 | 说明 |
|------|------|
| `start(url, title?)` | 开始录制会话 |
| `stop()` | 停止录制并返回会话 |
| `isRecording()` | 是否正在录制 |
| `record(action)` | 记录单个 action |
| `recordClick/Input/Select/Hover/Scroll/Wait/Navigate/Execute()` | 快捷录制方法 |
| `getActionCount()` | 获取已录制 action 数量 |
| `getActions()` | 获取所有 action |

### exportScript

```typescript
exportScript(session, options): string

// options
{
  format: 'json' | 'javascript' | 'python',
  includeInit?: boolean,      // 默认 true
  pretty?: boolean,           // 默认 false
  config?: ReplayConfig,
}
```

### ActionReplayer

```typescript
const replayer = new ActionReplayer({
  timeout: 30000,         // 等待超时
  stepDelay: 500,          // 步骤间延迟
  retryCount: 0,          // 失败重试次数
  continueOnError: true,   // 遇错继续
});

const result = await replayer.replay(page, actions);
```

## 导出的脚本格式

### JSON 格式

```json
{
  "version": "1.0.0",
  "recordedAt": 1699999999999,
  "pageAgentVersion": "1.7.1",
  "page": {
    "url": "https://example.com",
    "title": "Example"
  },
  "actions": [
    {
      "type": "click",
      "selector": "#login-btn",
      "timestamp": 1000
    },
    {
      "type": "input", 
      "selector": "#username",
      "value": "admin",
      "timestamp": 2000
    }
  ],
  "config": {
    "defaultDelay": 500,
    "retryCount": 2
  }
}
```

### JavaScript 格式

导出的 JavaScript 包含完整的 `executeAction()` 和 `replay()` 函数，可直接用 Node.js + Playwright 执行：

```bash
node replay-script.js
```

## 与 Chrome DevTools MCP 的关系

Chrome DevTools MCP 是 Google 官方提供的 MCP Server，用于让 AI Agent 控制浏览器。

本模块扩展了 page-agent，使其能够：

1. **录制阶段** - 当 Chrome DevTools MCP 通过 page-agent 执行操作时，自动录制所有 DOM 操作
2. **导出阶段** - 将录制的操作序列导出为可执行脚本
3. **重放阶段** - 使用 Playwright 直接执行脚本，无需 LLM

这样可以用 LLM 执行一次复杂流程，然后导出为可重放的自动化脚本。

## Chrome 扩展中的录制功能

Chrome 扩展内置了手动录制控制功能，无需编写代码即可录制和导出操作。

### 功能说明

| 功能 | 说明 |
|------|------|
| 🔴 开始录制 | 点击红圈按钮开始录制 |
| ⏹️ 停止录制 | 点击红方块按钮停止录制 |
| 📋 录制指示器 | 显示 "录制中 (数量)" |
| 📜 查看录制 | 点击历史按钮查看录制列表 |
| 🗑️ 清除录制 | 录制面板中的清除按钮 |

### 使用流程

1. 打开目标网页
2. 点击扩展图标打开侧边栏
3. 点击 🔴 红圈按钮开始录制
4. 执行操作或输入自然语言任务
5. 点击 ⏹️ 红方块按钮停止录制
6. 点击历史按钮查看录制列表
7. 选择导出格式（JSON/JavaScript/Python）
8. 下载文件

### 支持录制的动作类型

| 类型 | 图标 | 说明 |
|------|------|------|
| click | 👆 | 点击元素 |
| input | ⌨️ | 输入文本 |
| scroll | 📜 | 滚动页面 |
| wait | ⏱️ | 等待延迟 |
