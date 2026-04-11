# Page Agent

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="https://img.alicdn.com/imgextra/i4/O1CN01qKig1P1FnhpFKNdi6_!!6000000000532-2-tps-1280-256.png">
  <img alt="Page Agent Banner" src="https://img.alicdn.com/imgextra/i1/O1CN01NCMKXj1Gn4tkFTsxf_!!6000000000666-2-tps-1280-256.png">
</picture>

[![License: MIT](https://img.shields.io/badge/License-MIT-auto.svg)](https://opensource.org/licenses/MIT) [![TypeScript](https://img.shields.io/badge/%3C%2F%3E-TypeScript-%230074c1.svg)](http://www.typescriptlang.org/) [![Bundle Size](https://img.shields.io/bundlephobia/minzip/page-agent)](https://bundlephobia.com/package/page-agent) [![Downloads](https://img.shields.io/npm/dt/page-agent.svg)](https://www.npmjs.com/package/page-agent) [![GitHub stars](https://img.shields.io/github/stars/alibaba/page-agent.svg)](https://github.com/alibaba/page-agent)

生活在你的网页中的 GUI Agent。用自然语言控制网页界面。

🌐 **English** | [中文](./readme_zh.md)

<a href="https://alibaba.github.io/page-agent/" target="_blank"><b>🚀 在线演示</b></a> | <a href="https://alibaba.github.io/page-agent/docs/introduction/overview" target="_blank"><b>📖 文档</b></a> | <a href="https://news.ycombinator.com/item?id=47264138" target="_blank"><b>📢 HN 讨论</b></a> | <a href="https://x.com/simonluvramen" target="_blank"><b>𝕏 关注 X</b></a>

<video id="demo-video" src="https://github.com/user-attachments/assets/a1f2eae2-13fb-4aae-98cf-a3fc1620a6c2" controls crossorigin muted></video>

---

## ✨ 功能特点

- **🎯 轻松集成**
    - 无需 `浏览器插件` / `Python` / `无头浏览器`
    - 纯页面内 JavaScript，所有操作都在你的网页中完成
- **📖 基于文本的 DOM 操作**
    - 无需截图，无需多模态模型或特殊权限
- **🧠 自备 LLM**
- **🐙 可选的 [Chrome 扩展](https://alibaba.github.io/page-agent/docs/features/chrome-extension)，支持跨页面任务**
    - 还提供 [MCP Server (Beta)](https://alibaba.github.io/page-agent/docs/features/mcp-server)，可从外部控制
- **🎬 录制功能 (NEW!)**
    - 录制 page-agent 的 DOM 操作并导出为可执行脚本
    - 无需 LLM，使用 Playwright 即可重放
    - 支持 JSON、JavaScript、Python 三种格式
    - 非常适合自动化重复性网页工作流程
    - **Chrome 扩展** 支持手动录制控制，开始/停止按钮
    - 可直接在扩展 UI 中查看录制动作列表和导出

## 💡 应用场景

- **SaaS AI Copilot** — 几行代码为你的产品加上 AI 副驾驶，无需重写后端
- **智能表单填写** — 把 20 次点击变成一句话。ERP、CRM、管理后台的最佳拍档
- **无障碍增强** — 用自然语言让任何网页无障碍。语音指令、屏幕阅读器，零门槛
- **跨页面 Agent** — 通过 [Chrome 扩展](https://alibaba.github.io/page-agent/docs/features/chrome-extension) 扩展你的 Web Agent，让其跨标签页工作
- **MCP** - 让你的 Agent 客户端控制你的浏览器
- **录制与重放自动化** — 用 LLM 执行一次复杂网页流程，导出为脚本后可无限重放，无需 LLM。非常适合回归测试、数据录入自动化和重复性任务

## 🎬 录制功能 (NEW!)

**@page-agent/recorder** 包支持录制 page-agent 的 DOM 操作，并导出为可自动重放的可执行脚本，全程无需 LLM。

### 工作原理

```
用户 (LLM) → page-agent 执行 → 录制器拦截 → 导出脚本 → 无 LLM 重放
```

### 快速示例

```javascript
import { ActionRecorder, exportScript } from '@page-agent/recorder';

// 1. 开始录制
const recorder = new ActionRecorder();
recorder.start('https://example.com', '示例页面');

// 2. 执行 page-agent 操作（点击、输入、选择等）
// ... page-agent 完成工作，所有操作自动被录制 ...

// 3. 停止并导出
const session = recorder.stop();
const script = exportScript(session, { format: 'javascript' });

// 4. 保存并无需 LLM 重放
fs.writeFileSync('my-script.js', script);
// 运行: node my-script.js
```

### 导出的脚本格式

导出的 JavaScript 包含完整的 `executeAction()` 和 `replay()` 函数，可直接用 Playwright 运行：

```bash
node replay-script.js  # 无需 LLM！
```

### Chrome 扩展 - 手动录制控制

Chrome 扩展提供内置的录制控制功能：

| 控制 | 说明 |
|------|------|
| 🔴 红圈按钮 | 开始录制 |
| ⏹️ 红方块按钮 | 停止录制（录制中显示） |
| 📋 录制指示器 | 显示 "录制中 (N)" 和动作数量 |

**使用流程：**
1. 在任意网页上打开扩展侧边栏
2. 点击 🔴 红圈按钮开始录制
3. 执行你的工作流程（或使用自然语言任务）
4. 点击 ⏹️ 红方块按钮停止
5. 点击历史按钮查看录制动作
6. 导出为 JSON、JavaScript 或 Python

**支持的录制动作：**
- 👆 Click - 点击元素
- ⌨️ Input - 文本输入
- 📜 Scroll - 页面滚动
- ⏱️ Wait - 等待延迟

### Chrome DevTools MCP 集成

结合 Chrome DevTools MCP 实现智能录制：

```javascript
import { ChromeDevToolsMCPIntegration } from '@page-agent/recorder/integrations/chrome-devtools-mcp';

const integration = new ChromeDevToolsMCPIntegration({ autoRecord: true });
integration.startRecording('https://example.com');

// 通过 Chrome DevTools MCP + page-agent 执行任务
// 所有操作自动被录制

const script = integration.exportRecording('javascript');
```

### 核心优势

| 功能 | 说明 |
|------|------|
| **录制** | 拦截所有 DOM 动作（点击、输入、选择、悬停、滚动、等待、导航） |
| **导出** | JSON、JavaScript（可执行）、Python 格式 |
| **重放** | 使用 Playwright 执行录制脚本，无需 LLM |
| **重试** | 内置重试逻辑和错误处理 |

---

## 🚀 快速开始

### 一行代码集成

使用我们免费的 Demo LLM 最快体验 PageAgent：

```html
<script src="{URL}" crossorigin="true"></script>
```

> **⚠️ 仅用于技术评估。** 此 Demo CDN 使用我们的免费[测试 LLM API](https://alibaba.github.io/page-agent/docs/features/models#free-testing-api)。使用即表示你同意其[条款](https://github.com/alibaba/page-agent/blob/main/docs/terms-and-privacy.md)。

| 镜像源 | URL                                                                                |
| ------- | ---------------------------------------------------------------------------------- |
| Global  | https://cdn.jsdelivr.net/npm/page-agent@1.7.1/dist/iife/page-agent.demo.js         |
| China   | https://registry.npmmirror.com/page-agent/1.7.1/files/dist/iife/page-agent.demo.js |

### NPM 安装

```bash
npm install page-agent
```

```javascript
import { PageAgent } from 'page-agent'

const agent = new PageAgent({
    model: 'qwen3.5-plus',
    baseURL: 'https://dashscope.aliyuncs.com/compatible-mode/v1',
    apiKey: 'YOUR_API_KEY',
    language: 'en-US',
})

await agent.execute('Click the login button')
```

更多编程用法，请参阅 [📖 文档](https://alibaba.github.io/page-agent/docs/introduction/overview)。

## 🌟 awesome-page-agent

用 PageAgent 做了什么有趣的东西？在这里展示！提交 PR 来分享你的项目。

> 这些是社区项目 — 非我们维护或认可。使用需自行判断。

| 项目  | 说明                                                 |
| -------- | ----------------------------------------------------------- |
| _你的项目?_ | [提交 PR](https://github.com/alibaba/page-agent/pulls) 🙌 |

## 🤝 贡献

我们欢迎社区贡献！请参阅 [CONTRIBUTING.md](CONTRIBUTING.md) 了解指南和 [docs/developer-guide.md](docs/developer-guide.md) 了解本地开发工作流程。

请先阅读[维护者声明](https://github.com/alibaba/page-agent/issues/349)了解原则和当前状态。

未经实质性人类参与、完全由 **Bot 或 AI** 自动生成的贡献**将不被接受**。

## ⚖️ 许可证

[MIT License](LICENSE)

## 👏 致谢

本项目基于 **[`browser-use`](https://github.com/browser-use/browser-use)** 的优秀工作构建。

`PageAgent` 专为**客户端网页增强**设计，不是服务端自动化工具。

```
DOM 处理组件和提示词来源于 browser-use：

Browser Use <https://github.com/browser-use/browser-use>
Copyright (c) 2024 Gregor Zunic
Licensed under the MIT License

我们衷心感谢 browser-use 项目及其贡献者们在网页自动化和 DOM 交互模式方面的杰出工作，使本项目成为可能。
```

---

**⭐ 如果觉得 PageAgent 有用，请给项目点个星！**
