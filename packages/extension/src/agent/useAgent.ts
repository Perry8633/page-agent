/**
 * React hook for using AgentController
 */
import type {
	AgentActivity,
	AgentStatus,
	ExecutionResult,
	HistoricalEvent,
	SupportedLanguage,
} from '@page-agent/core'
import type { LLMConfig } from '@page-agent/llms'
import { useCallback, useEffect, useRef, useState } from 'react'

import { MultiPageAgent } from './MultiPageAgent'
import { DEMO_CONFIG, migrateLegacyEndpoint } from './constants'

/** Language preference: undefined means follow system */
export type LanguagePreference = SupportedLanguage | undefined

export interface AdvancedConfig {
	maxSteps?: number
	systemInstruction?: string
	experimentalLlmsTxt?: boolean
	experimentalIncludeAllTabs?: boolean
	disableNamedToolChoice?: boolean
}

export interface ExtConfig extends LLMConfig, AdvancedConfig {
	language?: LanguagePreference
}

/** 录制的动作类型 */
export interface RecordedAction {
	type: 'click' | 'input' | 'select' | 'hover' | 'scroll' | 'wait' | 'navigate' | 'execute' | 'screenshot'
	timestamp: number
	selector?: string
	selectorType?: 'css' | 'xpath' | 'text' | 'role'
	description?: string
	button?: 'left' | 'right' | 'middle'
	clickCount?: number
	value?: string
	duration?: number
}

export interface UseAgentResult {
	status: AgentStatus
	history: HistoricalEvent[]
	activity: AgentActivity | null
	currentTask: string
	config: ExtConfig | null
	execute: (task: string) => Promise<ExecutionResult>
	stop: () => void
	configure: (config: ExtConfig) => Promise<void>
	// 录制相关
	isRecording: boolean
	recordedActions: RecordedAction[]
	startRecording: () => void
	stopRecording: () => RecordedAction[]
	clearRecording: () => void
}

export function useAgent(): UseAgentResult {
	const agentRef = useRef<MultiPageAgent | null>(null)
	const [status, setStatus] = useState<AgentStatus>('idle')
	const [history, setHistory] = useState<HistoricalEvent[]>([])
	const [activity, setActivity] = useState<AgentActivity | null>(null)
	const [currentTask, setCurrentTask] = useState('')
	const [config, setConfig] = useState<ExtConfig | null>(null)
	// 录制相关状态
	const [isRecording, setIsRecording] = useState(false)
	const [recordedActions, setRecordedActions] = useState<RecordedAction[]>([])
	const recordingStartTimeRef = useRef<number>(0)
	// 使用 ref 追踪录制状态，确保 handleHistoryChange 能获取最新值
	const isRecordingRef = useRef(false)
	const recordedActionsRef = useRef<RecordedAction[]>([])

	useEffect(() => {
		chrome.storage.local.get(['llmConfig', 'language', 'advancedConfig']).then((result) => {
			let llmConfig = (result.llmConfig as LLMConfig) ?? DEMO_CONFIG
			const language = (result.language as SupportedLanguage) || undefined
			const advancedConfig = (result.advancedConfig as AdvancedConfig) ?? {}

			// Auto-migrate legacy testing endpoints
			const migrated = migrateLegacyEndpoint(llmConfig)
			if (migrated !== llmConfig) {
				llmConfig = migrated
				chrome.storage.local.set({ llmConfig: migrated })
			} else if (!result.llmConfig) {
				chrome.storage.local.set({ llmConfig: DEMO_CONFIG })
			}

			setConfig({ ...llmConfig, ...advancedConfig, language })
		})
	}, [])

	useEffect(() => {
		if (!config) return

		const { systemInstruction, ...agentConfig } = config
		const agent = new MultiPageAgent({
			...agentConfig,
			instructions: systemInstruction ? { system: systemInstruction } : undefined,
		})
		agentRef.current = agent

		const handleStatusChange = (e: Event) => {
			const newStatus = agent.status as AgentStatus
			setStatus(newStatus)
			if (newStatus === 'idle' || newStatus === 'completed' || newStatus === 'error') {
				setActivity(null)
			}
		}

		const handleHistoryChange = (e: Event) => {
			setHistory([...agent.history])

			// 如果正在录制，自动记录动作（使用 ref 确保获取最新状态）
			if (isRecordingRef.current) {
				const newEvents = agent.history
				const lastEvent = newEvents[newEvents.length - 1]
				if (lastEvent?.step?.action) {
					const action = lastEvent.step.action
					const now = Date.now()
					const timestamp = now - recordingStartTimeRef.current

					let recordedAction: RecordedAction | null = null

					if (action.name === 'click_element_by_index') {
						recordedAction = {
							type: 'click',
							timestamp,
							selector: `index:${action.input?.index || 0}`,
							description: `点击元素 ${action.input?.index}`,
						}
					} else if (action.name === 'input_text') {
						recordedAction = {
							type: 'input',
							timestamp,
							selector: `index:${action.input?.index || 0}`,
							value: action.input?.text || '',
							description: `输入文本`,
						}
					} else if (action.name === 'scroll') {
						recordedAction = {
							type: 'scroll',
							timestamp,
							description: '滚动页面',
						}
					} else if (action.name === 'wait') {
						recordedAction = {
							type: 'wait',
							timestamp,
							duration: (action.input?.seconds || 1) * 1000,
							description: `等待 ${action.input?.seconds || 1} 秒`,
						}
					}

					if (recordedAction) {
						recordedActionsRef.current.push(recordedAction)
						setRecordedActions([...recordedActionsRef.current])
					}
				}
			}
		}

		const handleActivity = (e: Event) => {
			const newActivity = (e as CustomEvent).detail as AgentActivity
			setActivity(newActivity)
		}

		agent.addEventListener('statuschange', handleStatusChange)
		agent.addEventListener('historychange', handleHistoryChange)
		agent.addEventListener('activity', handleActivity)

		return () => {
			agent.removeEventListener('statuschange', handleStatusChange)
			agent.removeEventListener('historychange', handleHistoryChange)
			agent.removeEventListener('activity', handleActivity)
			agent.dispose()
		}
	}, [config])

	const execute = useCallback(async (task: string) => {
		const agent = agentRef.current
		console.log('🚀 [useAgent] start executing task:', task)
		if (!agent) throw new Error('Agent not initialized')

		setCurrentTask(task)
		setHistory([])
		return agent.execute(task)
	}, [])

	const stop = useCallback(() => {
		agentRef.current?.stop()
	}, [])

	const startRecording = useCallback(() => {
		isRecordingRef.current = true
		recordedActionsRef.current = []
		setIsRecording(true)
		setRecordedActions([])
		recordingStartTimeRef.current = Date.now()
		console.log('[useAgent] Recording started')
	}, [])

	const stopRecording = useCallback(() => {
		isRecordingRef.current = false
		setIsRecording(false)
		const actions = recordedActionsRef.current
		console.log('[useAgent] Recording stopped, actions:', actions.length)
		return actions
	}, [])

	const clearRecording = useCallback(() => {
		recordedActionsRef.current = []
		setRecordedActions([])
		recordingStartTimeRef.current = 0
		console.log('[useAgent] Recording cleared')
	}, [])

	const configure = useCallback(
		async ({
			language,
			maxSteps,
			systemInstruction,
			experimentalLlmsTxt,
			experimentalIncludeAllTabs,
			disableNamedToolChoice,
			...llmConfig
		}: ExtConfig) => {
			await chrome.storage.local.set({ llmConfig })
			if (language) {
				await chrome.storage.local.set({ language })
			} else {
				await chrome.storage.local.remove('language')
			}
			const advancedConfig: AdvancedConfig = {
				maxSteps,
				systemInstruction,
				experimentalLlmsTxt,
				experimentalIncludeAllTabs,
				disableNamedToolChoice,
			}
			await chrome.storage.local.set({ advancedConfig })
			setConfig({ ...llmConfig, ...advancedConfig, language })
		},
		[]
	)

	return {
		status,
		history,
		activity,
		currentTask,
		config,
		execute,
		stop,
		configure,
		// 录制相关
		isRecording,
		recordedActions,
		startRecording,
		stopRecording,
		clearRecording,
	}
}
