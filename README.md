# Page Agent

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="https://img.alicdn.com/imgextra/i4/O1CN01qKig1P1FnhpFKNdi6_!!6000000000532-2-tps-1280-256.png">
  <img alt="Page Agent Banner" src="https://img.alicdn.com/imgextra/i1/O1CN01NCMKXj1Gn4tkFTsxf_!!6000000000666-2-tps-1280-256.png">
</picture>

[![License: MIT](https://img.shields.io/badge/License-MIT-auto.svg)](https://opensource.org/licenses/MIT) [![TypeScript](https://img.shields.io/badge/%3C%2F%3E-TypeScript-%230074c1.svg)](http://www.typescriptlang.org/) [![Bundle Size](https://img.shields.io/bundlephobia/minzip/page-agent)](https://bundlephobia.com/package/page-agent) [![Downloads](https://img.shields.io/npm/dt/page-agent.svg)](https://www.npmjs.com/package/page-agent) [![GitHub stars](https://img.shields.io/github/stars/alibaba/page-agent.svg)](https://github.com/alibaba/page-agent)

The GUI Agent Living in Your Webpage. Control web interfaces with natural language.

🌐 **English** | [中文](./docs/README-zh.md)

<a href="https://alibaba.github.io/page-agent/" target="_blank"><b>🚀 Demo</b></a> | <a href="https://alibaba.github.io/page-agent/docs/introduction/overview" target="_blank"><b>📖 Docs</b></a> | <a href="https://news.ycombinator.com/item?id=47264138" target="_blank"><b>📢 HN Discussion</b></a> | <a href="https://x.com/simonluvramen" target="_blank"><b>𝕏 Follow on X</b></a>

<video id="demo-video" src="https://github.com/user-attachments/assets/a1f2eae2-13fb-4aae-98cf-a3fc1620a6c2" controls crossorigin muted></video>

---

## ✨ Features

- **🎯 Easy integration**
    - No need for `browser extension` / `python` / `headless browser`.
    - Just in-page javascript. Everything happens in your web page.
- **📖 Text-based DOM manipulation**
    - No screenshots. No multi-modal LLMs or special permissions needed.
- **🧠 Bring your own LLMs**
- **🐙 Optional [chrome extension](https://alibaba.github.io/page-agent/docs/features/chrome-extension) for multi-page tasks.**
    - And an [MCP Server (Beta)](https://alibaba.github.io/page-agent/docs/features/mcp-server) to control it from outside
- **🎬 Recorder - Record & Replay (NEW!)**
    - Record page-agent DOM operations and export as executable scripts
    - Replay recorded actions without LLM using Playwright
    - Supports JSON, JavaScript, and Python export formats
    - Perfect for automating repetitive web workflows
    - **Chrome Extension** supports manual recording control with start/stop buttons
    - View recorded actions list and export directly from the extension UI

## 💡 Use Cases

- **SaaS AI Copilot** — Ship an AI copilot in your product in lines of code. No backend rewrite.
- **Smart Form Filling** — Turn 20-click workflows into one sentence. Perfect for ERP, CRM, and admin systems.
- **Accessibility** — Make any web app accessible through natural language. Voice commands, screen readers, zero barrier.
- **Multi-page Agent** — Extend your own web agent's reach across browser tabs [chrome extension](https://alibaba.github.io/page-agent/docs/features/chrome-extension).
- **MCP** - Allow your agent clients to control your browser.
- **Record & Replay Automation** — Record complex web workflows once with LLM, export to script, replay infinitely without LLM. Perfect for regression testing, data entry automation, and repetitive tasks.

## 🎬 Recorder - Record & Replay (NEW!)

The **@page-agent/recorder** package enables recording page-agent DOM operations and exporting them as executable scripts that can replay automatically without LLM.

### How It Works

```
User (LLM) → page-agent executes → Recorder intercepts → Export Script → Replay without LLM
```

### Quick Example

```javascript
import { ActionRecorder, exportScript } from '@page-agent/recorder';

// 1. Start recording
const recorder = new ActionRecorder();
recorder.start('https://example.com', 'Example Page');

// 2. Execute page-agent operations (click, input, select, etc.)
// ... page-agent does its work, all actions are recorded automatically ...

// 3. Stop and export
const session = recorder.stop();
const script = exportScript(session, { format: 'javascript' });

// 4. Save and replay without LLM
fs.writeFileSync('my-script.js', script);
// Run: node my-script.js
```

### Exported Script Format

The exported JavaScript includes complete `executeAction()` and `replay()` functions ready to run with Playwright:

```bash
node replay-script.js  # No LLM needed!
```

### Chrome Extension - Manual Recording Control

The Chrome extension provides built-in recording controls:

| Control | Description |
|---------|-------------|
| 🔴 Circle button | Start recording |
| ⏹️ Square button | Stop recording (appears during recording) |
| 📋 Recording indicator | Shows "Recording (N)" with action count |

**Usage:**
1. Open the extension sidebar on any webpage
2. Click the 🔴 circle button to start recording
3. Execute your workflow (or use natural language tasks)
4. Click ⏹️ square button to stop
5. Click the history button to view recorded actions
6. Export as JSON, JavaScript, or Python

**Supported Actions:**
- 👆 Click - Element clicks
- ⌨️ Input - Text input
- 📜 Scroll - Page scrolling
- ⏱️ Wait - Waiting delays

### Chrome DevTools MCP Integration

Combine with Chrome DevTools MCP for intelligent recording:

```javascript
import { ChromeDevToolsMCPIntegration } from '@page-agent/recorder/integrations/chrome-devtools-mcp';

const integration = new ChromeDevToolsMCPIntegration({ autoRecord: true });
integration.startRecording('https://example.com');

// Execute tasks via Chrome DevTools MCP + page-agent
// All operations are recorded automatically

const script = integration.exportRecording('javascript');
```

### Key Benefits

| Feature | Description |
|---------|-------------|
| **Record** | Intercept all DOM actions (click, input, select, hover, scroll, wait, navigate) |
| **Export** | JSON, JavaScript (executable), Python formats |
| **Replay** | Execute recorded scripts with Playwright, no LLM required |
| **Retry** | Built-in retry logic and error handling |

---

## 🚀 Quick Start

### One-line integration

Fastest way to try PageAgent with our free Demo LLM:

```html
<script src="{URL}" crossorigin="true"></script>
```

> **⚠️ For technical evaluation only.** This demo CDN uses our free [testing LLM API](https://alibaba.github.io/page-agent/docs/features/models#free-testing-api). By using it, you agree to its [terms](https://github.com/alibaba/page-agent/blob/main/docs/terms-and-privacy.md).

| Mirrors | URL                                                                                |
| ------- | ---------------------------------------------------------------------------------- |
| Global  | https://cdn.jsdelivr.net/npm/page-agent@1.7.1/dist/iife/page-agent.demo.js         |
| China   | https://registry.npmmirror.com/page-agent/1.7.1/files/dist/iife/page-agent.demo.js |

### NPM Installation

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

For more programmatic usage, see [📖 Documentations](https://alibaba.github.io/page-agent/docs/introduction/overview).

## 🌟 Awesome Page Agent

Built something cool with PageAgent? Add it here! Open a PR to share your project.

> These are community projects — not maintained or endorsed by us. Use at your own discretion.

| Project  | Description                                                 |
| -------- | ----------------------------------------------------------- |
| _Yours?_ | [Open a PR](https://github.com/alibaba/page-agent/pulls) 🙌 |

## 🤝 Contributing

We welcome contributions from the community! See [CONTRIBUTING.md](CONTRIBUTING.md) for guidelines and [docs/developer-guide.md](docs/developer-guide.md) for local development workflows.

Please read the [maintainer's note](https://github.com/alibaba/page-agent/issues/349) on principles and current state.

Contributions generated entirely by **bots or AI** without substantial human involvement will **not be accepted**.

## ⚖️ License

[MIT License](LICENSE)

## 👏 Acknowledgments

This project builds upon the excellent work of **[`browser-use`](https://github.com/browser-use/browser-use)**.

`PageAgent` is designed for **client-side web enhancement**, not server-side automation.

```
DOM processing components and prompt are derived from browser-use:

Browser Use <https://github.com/browser-use/browser-use>
Copyright (c) 2024 Gregor Zunic
Licensed under the MIT License

We gratefully acknowledge the browser-use project and its contributors for their
excellent work on web automation and DOM interaction patterns that helped make
this project possible.
```

---

**⭐ Star this repo if you find PageAgent helpful!**
