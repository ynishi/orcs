/**
 * Start Session Setting types.
 *
 * Unified configuration for starting sessions, replacing scattered
 * settings in ChatPanel/StatusBar.
 */

import type { ConversationModeType, TalkStyleType, ExecutionStrategyType } from './conversation';

/**
 * Execution mode for StartSessionSetting.
 */
export type SessionExecutionMode = 'session' | 'support_agent';

/**
 * Type of SupportAgent for direct execution.
 */
export type SupportAgentType =
  | 'summary'
  | 'action_plan'
  | 'expertise'
  | 'concept_issue'
  | 'custom';

/**
 * AI backend for SupportAgent.
 */
export type SupportAgentBackend = 'gemini_api' | 'claude_api' | 'open_ai_api';

/**
 * Configuration for SupportAgent direct execution.
 */
export interface SupportAgentConfig {
  /** AI backend to use */
  backend: SupportAgentBackend;
  /** Model name (e.g., "gemini-2.0-flash") */
  modelName?: string;
  /** Gemini thinking level */
  geminiThinkingLevel?: 'LOW' | 'MEDIUM' | 'HIGH';
  /** Enable Google search for Gemini */
  geminiGoogleSearch: boolean;
}

/**
 * AutoChat configuration.
 */
export interface AutoChatConfig {
  maxIterations: number;
  stopCondition: 'iteration_count' | 'user_interrupt';
  webSearchEnabled: boolean;
}

/**
 * Context mode for AI interactions.
 */
export type ContextMode = 'rich' | 'clean';

/**
 * Source of a setting.
 */
export type SettingSource = 'system' | 'user';

/**
 * Start session setting configuration.
 */
export interface StartSessionSetting {
  /** Unique identifier */
  id: string;
  /** Display name */
  name: string;
  /** Icon/emoji */
  icon?: string;
  /** Description */
  description?: string;

  // === Execution Mode ===
  /** How to execute: session or support_agent */
  executionMode: SessionExecutionMode;

  // === Dialogue Settings (for session mode) ===
  /** Execution strategy */
  executionStrategy?: ExecutionStrategyType;
  /** Conversation mode */
  conversationMode?: ConversationModeType;
  /** Talk style */
  talkStyle?: TalkStyleType;

  // === Session Behavior ===
  /** AutoChat configuration */
  autoChatConfig?: AutoChatConfig;
  /** Context mode */
  contextMode?: ContextMode;
  /** Initial muted state */
  initialMuted: boolean;

  // === SupportAgent Settings (for support_agent mode) ===
  /** Type of SupportAgent operation */
  supportAgentType?: SupportAgentType;
  /** SupportAgent configuration */
  supportAgentConfig?: SupportAgentConfig;

  // === Participant Settings ===
  /** Initial participant persona IDs */
  initialParticipantIds: string[];
  /** Reference to DialoguePreset ID */
  dialoguePresetId?: string;

  // === Workspace Settings ===
  /** Target workspace ID */
  workspaceId?: string;

  // === Metadata ===
  /** Timestamp when created */
  createdAt: string;
  /** Source */
  source: SettingSource;
}

/**
 * Create a default SupportAgentConfig.
 */
export function createDefaultSupportAgentConfig(): SupportAgentConfig {
  return {
    backend: 'gemini_api',
    modelName: 'gemini-2.0-flash',
    geminiThinkingLevel: 'LOW',
    geminiGoogleSearch: false,
  };
}

/**
 * Create a default AutoChatConfig.
 */
export function createDefaultAutoChatConfig(): AutoChatConfig {
  return {
    maxIterations: 5,
    stopCondition: 'iteration_count',
    webSearchEnabled: true,
  };
}
