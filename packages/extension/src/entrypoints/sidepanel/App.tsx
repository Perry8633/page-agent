import { Circle, Download, History, Send, Settings, Square, Trash2 } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'

import { ConfigPanel } from '@/components/ConfigPanel'
import { HistoryDetail } from '@/components/HistoryDetail'
import { HistoryList } from '@/components/HistoryList'
import { ActivityCard, EventCard } from '@/components/cards'
import { EmptyState, Logo, MotionOverlay, StatusDot } from '@/components/misc'
import { Button } from '@/components/ui/button'
import {
	InputGroup,
	InputGroupAddon,
	InputGroupButton,
	InputGroupTextarea,
} from '@/components/ui/input-group'
import { saveSession } from '@/lib/db'

import { useAgent, type RecordedAction } from '../../agent/useAgent'

type View =
	| { name: 'chat' }
	| { name: 'config' }
	| { name: 'history' }
	| { name: 'history-detail'; sessionId: string }
	| { name: 'recording' }

export default function App() {
	const [view, setView] = useState<View>({ name: 'chat' })
	const [inputValue, setInputValue] = useState('')
	const historyRef = useRef<HTMLDivElement>(null)
	const textareaRef = useRef<HTMLTextAreaElement>(null)

	const {
		status,
		history,
		activity,
		currentTask,
		config,
		execute,
		stop,
		configure,
		isRecording,
		recordedActions,
		startRecording,
		stopRecording,
		clearRecording,
	} = useAgent()

	// Persist session when task finishes
	const prevStatusRef = useRef(status)
	useEffect(() => {
		const prev = prevStatusRef.current
		prevStatusRef.current = status

		if (
			prev === 'running' &&
			(status === 'completed' || status === 'error') &&
			history.length > 0 &&
			currentTask
		) {
			saveSession({ task: currentTask, history, status }).catch((err) =>
				console.error('[SidePanel] Failed to save session:', err)
			)
		}
	}, [status, history, currentTask])

	// Auto-scroll to bottom on new events
	useEffect(() => {
		if (historyRef.current) {
			historyRef.current.scrollTop = historyRef.current.scrollHeight
		}
	}, [history, activity])

	const runTask = useCallback(
		(task: string) => {
			const normalizedTask = task.trim()
			if (!normalizedTask || status === 'running') return

			setInputValue('')
			setView({ name: 'chat' })

			execute(normalizedTask).catch((error) => {
				console.error('[SidePanel] Failed to execute task:', error)
			})
		},
		[execute, status]
	)

	const handleSubmit = useCallback(
		(e?: React.SyntheticEvent) => {
			e?.preventDefault()
			runTask(inputValue)
		},
		[inputValue, runTask]
	)

	const handleStop = useCallback(() => {
		console.log('[SidePanel] Stopping task...')
		stop()
	}, [stop])

	const handleKeyDown = (e: React.KeyboardEvent) => {
		if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
			e.preventDefault()
			handleSubmit()
		}
	}

	// --- View routing ---

	if (view.name === 'config') {
		return (
			<ConfigPanel
				config={config}
				onSave={async (newConfig) => {
					await configure(newConfig)
					setView({ name: 'chat' })
				}}
				onClose={() => setView({ name: 'chat' })}
			/>
		)
	}

	if (view.name === 'history') {
		return (
			<HistoryList
				onSelect={(id) => setView({ name: 'history-detail', sessionId: id })}
				onBack={() => setView({ name: 'chat' })}
				onRerun={runTask}
			/>
		)
	}

	if (view.name === 'history-detail') {
		return (
			<HistoryDetail
				sessionId={view.sessionId}
				onBack={() => setView({ name: 'history' })}
				onRerun={runTask}
			/>
		)
	}

	if (view.name === 'recording') {
		return (
			<RecordingPanel
				recordedActions={recordedActions}
				onBack={() => setView({ name: 'chat' })}
				onClear={() => {
					clearRecording()
					setView({ name: 'chat' })
				}}
			/>
		)
	}

	// --- Chat view ---

	const isRunning = status === 'running'
	const showEmptyState = !currentTask && history.length === 0 && !isRunning

	return (
		<div className="relative flex flex-col h-screen bg-background">
			<MotionOverlay active={isRunning} />
			{/* Header */}
			<header className="flex items-center justify-between border-b px-3 py-2">
				<div className="flex items-center gap-2">
					<Logo className="size-5" />
					<span className="text-sm font-medium">Page Agent Ext</span>
				</div>
				<div className="flex items-center gap-1">
					<StatusDot status={status} />
					{/* 录制状态指示器 */}
					{isRecording && (
						<div className="flex items-center gap-1 px-2 py-1 bg-red-500/10 border border-red-500/30 rounded text-xs text-red-600">
							<Circle className="size-2 fill-red-500 animate-pulse" />
							<span>录制中</span>
							<span className="text-red-500/60">({recordedActions.length})</span>
						</div>
					)}
					{/* 查看录制按钮 */}
					{recordedActions.length > 0 && !isRecording && (
						<Button
							variant="ghost"
							size="icon-sm"
							onClick={() => setView({ name: 'recording' })}
							className="cursor-pointer text-red-500 hover:text-red-600 hover:bg-red-500/10"
							title="查看录制"
						>
							<History className="size-3.5" />
						</Button>
					)}
					{/* 录制控制按钮 */}
					{isRecording ? (
						<Button
							variant="ghost"
							size="icon-sm"
							onClick={() => stopRecording()}
							className="cursor-pointer text-red-500 hover:text-red-600 hover:bg-red-500/10"
							title="停止录制"
						>
							<Square className="size-3.5 fill-red-500" />
						</Button>
					) : (
						<Button
							variant="ghost"
							size="icon-sm"
							onClick={() => startRecording()}
							className="cursor-pointer text-red-500 hover:text-red-600 hover:bg-red-500/10"
							title="开始录制"
						>
							<Circle className="size-3.5" />
						</Button>
					)}
					<Button
						variant="ghost"
						size="icon-sm"
						onClick={() => setView({ name: 'history' })}
						className="cursor-pointer"
					>
						<History className="size-3.5" />
					</Button>
					<Button
						variant="ghost"
						size="icon-sm"
						onClick={() => setView({ name: 'config' })}
						className="cursor-pointer"
					>
						<Settings className="size-3.5" />
					</Button>
				</div>
			</header>

			{/* Content */}
			<main className="flex-1 overflow-hidden flex flex-col">
				{/* Current task */}
				{currentTask && (
					<div className="border-b px-3 py-2 bg-muted/30">
						<div className="text-[10px] text-muted-foreground uppercase tracking-wide">Task</div>
						<div className="text-xs font-medium truncate" title={currentTask}>
							{currentTask}
						</div>
					</div>
				)}

				{/* History */}
				<div ref={historyRef} className="flex-1 overflow-y-auto p-3 space-y-2">
					{showEmptyState && <EmptyState />}

					{history.map((event, index) => (
						<EventCard key={index} event={event} />
					))}

					{/* Activity indicator at bottom */}
					{activity && <ActivityCard activity={activity} />}
				</div>
			</main>

			{/* Input */}
			<footer className="border-t p-3">
				<InputGroup className="relative rounded-lg">
					<InputGroupTextarea
						ref={textareaRef}
						placeholder="Describe your task... (Enter to send)"
						value={inputValue}
						onChange={(e) => setInputValue(e.target.value)}
						onKeyDown={handleKeyDown}
						disabled={isRunning}
						className="text-xs pr-12 min-h-10"
					/>
					<InputGroupAddon align="inline-end" className="absolute bottom-0 right-0">
						{isRunning ? (
							<InputGroupButton
								size="icon-sm"
								variant="destructive"
								onClick={handleStop}
								className="size-7"
							>
								<Square className="size-3" />
							</InputGroupButton>
						) : (
							<InputGroupButton
								size="icon-sm"
								variant="default"
								onClick={() => handleSubmit()}
								disabled={!inputValue.trim()}
								className="size-7 cursor-pointer"
							>
								<Send className="size-3" />
							</InputGroupButton>
						)}
					</InputGroupAddon>
				</InputGroup>
			</footer>
		</div>
	)
}

// 录制面板组件
interface RecordingPanelProps {
	recordedActions: RecordedAction[]
	onBack: () => void
	onClear: () => void
}

function RecordingPanel({ recordedActions, onBack, onClear }: RecordingPanelProps) {
	const handleExport = (format: 'json' | 'javascript' | 'python') => {
		if (recordedActions.length === 0) return

		const session = {
			id: `rec_${Date.now()}`,
			startTime: Date.now() - (recordedActions[recordedActions.length - 1]?.timestamp || 0),
			pageUrl: window.location.href,
			actions: recordedActions,
		}

		let content: string
		let filename: string
		let mimeType: string

		if (format === 'json') {
			content = JSON.stringify(session, null, 2)
			filename = `recording-${Date.now()}.json`
			mimeType = 'application/json'
		} else if (format === 'javascript') {
			content = generateJavaScriptReplay(session)
			filename = `recording-${Date.now()}.js`
			mimeType = 'text/javascript'
		} else {
			content = generatePythonReplay(session)
			filename = `recording-${Date.now()}.py`
			mimeType = 'text/x-python'
		}

		// 下载文件
		const blob = new Blob([content], { type: mimeType })
		const url = URL.createObjectURL(blob)
		const a = document.createElement('a')
		a.href = url
		a.download = filename
		a.click()
		URL.revokeObjectURL(url)
	}

	const getActionIcon = (type: string) => {
		switch (type) {
			case 'click':
				return '👆'
			case 'input':
				return '⌨️'
			case 'scroll':
				return '📜'
			case 'wait':
				return '⏱️'
			default:
				return '•'
		}
	}

	const getActionLabel = (action: RecordedAction) => {
		switch (action.type) {
			case 'click':
				return `点击: ${action.selector || action.description}`
			case 'input':
				return `输入: ${action.value}`
			case 'scroll':
				return `滚动: ${action.description}`
			case 'wait':
				return `等待: ${action.duration}ms`
			default:
				return `${action.type}: ${action.description || ''}`
		}
	}

	return (
		<div className="flex flex-col h-screen bg-background">
			{/* Header */}
			<header className="flex items-center justify-between border-b px-3 py-2">
				<div className="flex items-center gap-2">
					<Button variant="ghost" size="icon-sm" onClick={onBack} className="cursor-pointer">
						←
					</Button>
					<span className="text-sm font-medium">录制结果</span>
					<span className="text-xs text-muted-foreground">({recordedActions.length} 个动作)</span>
				</div>
				<Button
					variant="ghost"
					size="icon-sm"
					onClick={onClear}
					className="cursor-pointer text-red-500 hover:text-red-600 hover:bg-red-500/10"
					title="清除录制"
				>
					<Trash2 className="size-3.5" />
				</Button>
			</header>

			{/* Action List */}
			<div className="flex-1 overflow-y-auto p-3 space-y-2">
				{recordedActions.map((action, index) => (
					<div
						key={index}
						className="flex items-start gap-2 p-2 rounded-md border bg-muted/30 text-xs"
					>
						<span className="text-lg">{getActionIcon(action.type)}</span>
						<div className="flex-1 min-w-0">
							<div className="font-medium truncate">{getActionLabel(action)}</div>
							<div className="text-muted-foreground text-[10px] mt-0.5">
								{action.timestamp}ms
								{action.selector && ` • ${action.selector}`}
							</div>
						</div>
					</div>
				))}

				{recordedActions.length === 0 && (
					<div className="text-center text-muted-foreground py-8 text-sm">
						暂无录制内容
					</div>
				)}
			</div>

			{/* Export Buttons */}
			{recordedActions.length > 0 && (
				<div className="border-t p-3 space-y-2">
					<div className="text-xs text-muted-foreground mb-2">导出为:</div>
					<div className="flex gap-2">
						<Button
							variant="outline"
							size="sm"
							onClick={() => handleExport('json')}
							className="flex-1 text-xs cursor-pointer"
						>
							<Download className="size-3 mr-1" />
							JSON
						</Button>
						<Button
							variant="outline"
							size="sm"
							onClick={() => handleExport('javascript')}
							className="flex-1 text-xs cursor-pointer"
						>
							<Download className="size-3 mr-1" />
							JavaScript
						</Button>
						<Button
							variant="outline"
							size="sm"
							onClick={() => handleExport('python')}
							className="flex-1 text-xs cursor-pointer"
						>
							<Download className="size-3 mr-1" />
							Python
						</Button>
					</div>
				</div>
			)}
		</div>
	)
}

// 生成 JavaScript 重放脚本
function generateJavaScriptReplay(session: any): string {
	const actionsJson = JSON.stringify(session.actions, null, 2)
	return `// Page Agent Replay Script
// Generated: ${new Date().toISOString()}
// Actions: ${session.actions.length}

const actions = ${actionsJson};

async function executeAction(page, action) {
  const { type, selector, ...params } = action;

  switch (type) {
    case 'click':
      await page.click(selector, { button: params.button, clickCount: params.clickCount });
      break;
    case 'input':
      if (params.append) {
        await page.fill(selector, '');
        await page.type(selector, params.value);
      } else {
        await page.fill(selector, params.value);
      }
      break;
    case 'wait':
      await page.waitForTimeout(params.duration || 1000);
      break;
    case 'scroll':
      if (params.direction) {
        const amount = params.amount || 300;
        await page.evaluate((d, a) => window.scrollBy(0, d === 'up' ? -a : a), params.direction, amount);
      }
      break;
  }
}

async function replay(page) {
  for (const action of actions) {
    console.log(\`[\${action.type}] \${action.description || action.selector || ''}\`);
    await executeAction(page, action);
    await page.waitForTimeout(1000); // 1秒延迟
  }
  console.log('Replay completed!');
}

// Usage with Playwright:
// const { chromium } = require('playwright');
// (async () => {
//   const browser = await chromium.launch({ headless: false });
//   const page = await browser.newPage();
//   await page.goto('${session.pageUrl}');
//   await replay(page);
//   await browser.close();
// })();
`
}

// 生成 Python 重放脚本
function generatePythonReplay(session: any): string {
	const actionsList = session.actions.map((a: any) => {
		const cleaned = { ...a }
		delete cleaned.timestamp
		return JSON.stringify(cleaned)
	}).join(',\n    ')

	return `# Page Agent Replay Script (Python)
# Generated: ${new Date().toISOString()}
# Actions: ${session.actions.length}

from playwright.sync_api import sync_playwright
import time

actions = [
    ${actionsList}
]

def execute_action(page, action_type, selector, **params):
    if action_type == "click":
        page.click(selector)
    elif action_type == "input":
        page.fill(selector, params.get("value", ""))
    elif action_type == "wait":
        page.wait_for_timeout(params.get("duration", 1000))
    elif action_type == "scroll":
        direction = params.get("direction", "down")
        amount = params.get("amount", 300)
        if direction == "up":
            page.evaluate(f"window.scrollBy(0, -{amount})")
        else:
            page.evaluate(f"window.scrollBy(0, {amount})")

def replay(page):
    for action in actions:
        action_type = action.get("type")
        selector = action.get("selector", "")
        params = {k: v for k, v in action.items() if k not in ["type", "selector", "timestamp"]}
        print(f"[{action_type}] {action.get('description', selector)}")
        execute_action(page, action_type, selector, **params)
        time.sleep(1)  # 1秒延迟

# Usage:
# with sync_playwright() as p:
#     browser = p.chromium.launch(headless=False)
#     page = browser.new_page()
#     page.goto("${session.pageUrl}")
#     replay(page)
#     browser.close()
`
}
