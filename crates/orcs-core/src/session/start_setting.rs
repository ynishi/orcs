//! Start session setting model.
//!
//! StartSessionSetting captures all configuration needed to start a session,
//! unifying settings that are currently scattered across ChatPanel/StatusBar.
//!
//! # Key Features
//!
//! - **Dialogue Settings**: ExecutionModel, ConversationMode, TalkStyle
//! - **Session Behavior**: AutoChatConfig, ContextMode
//! - **Execution Mode**: Standard (Session-based) or SupportAgent (direct execution)
//! - **Participants**: Initial persona configuration
//!
//! # Usage
//!
//! ```ignore
//! use orcs_core::session::StartSessionSetting;
//!
//! let setting = StartSessionSetting::new("quick-review", "Quick Review");
//! ```

use super::model::{AutoChatConfig, ContextMode};
use super::ConversationMode;
use llm_toolkit::agent::dialogue::{ExecutionModel, TalkStyle};
use serde::{Deserialize, Serialize};
use version_migrate::DeriveQueryable as Queryable;

/// Execution mode for StartSessionSetting.
///
/// Determines whether to start a full multi-agent session or
/// execute directly via SupportAgent for simple tasks.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, Default)]
#[serde(rename_all = "snake_case")]
pub enum SessionExecutionMode {
    /// Standard session-based execution with multi-agent support
    #[default]
    Session,
    /// Direct execution via SupportAgent (lightweight, no session overhead)
    SupportAgent,
}

/// Type of SupportAgent to use for direct execution.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum SupportAgentType {
    /// Generate summary of content
    Summary,
    /// Generate action plan from requirements
    ActionPlan,
    /// Extract reusable expertise patterns
    Expertise,
    /// Create comprehensive design documentation
    ConceptIssue,
    /// Custom prompt-based execution
    Custom,
}

/// AI backend for SupportAgent direct execution.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, Default)]
#[serde(rename_all = "snake_case")]
pub enum SupportAgentBackend {
    /// Google Gemini API
    #[default]
    GeminiApi,
    /// Anthropic Claude API
    ClaudeApi,
    /// OpenAI API
    OpenAiApi,
}

/// Configuration for SupportAgent direct execution mode.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SupportAgentConfig {
    /// AI backend to use
    #[serde(default)]
    pub backend: SupportAgentBackend,
    /// Model name (e.g., "gemini-2.0-flash", "claude-sonnet-4-20250514")
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub model_name: Option<String>,
    /// Gemini thinking level (LOW, MEDIUM, HIGH)
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub gemini_thinking_level: Option<String>,
    /// Enable Google search for Gemini
    #[serde(default)]
    pub gemini_google_search: bool,
}

impl Default for SupportAgentConfig {
    fn default() -> Self {
        Self {
            backend: SupportAgentBackend::GeminiApi,
            model_name: Some("gemini-2.0-flash".to_string()),
            gemini_thinking_level: Some("LOW".to_string()),
            gemini_google_search: false,
        }
    }
}

/// Source of a start session setting (system-provided or user-created).
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, Default)]
#[serde(rename_all = "snake_case")]
pub enum SettingSource {
    /// System-provided default settings
    System,
    /// User-created custom settings
    #[default]
    User,
}

/// Start session setting configuration.
///
/// This unified configuration captures all settings needed to start a session,
/// replacing the scattered settings in ChatPanel/StatusBar.
///
/// # JSON Serialization Format
///
/// Uses `#[serde(rename_all = "camelCase")]` for Tauri IPC communication.
#[derive(Debug, Clone, Serialize, Deserialize, Queryable)]
#[serde(rename_all = "camelCase")]
#[queryable(entity = "start_session_setting")]
pub struct StartSessionSetting {
    /// Unique identifier (UUID format)
    pub id: String,

    /// Display name (e.g., "Quick Review", "Deep Discussion")
    pub name: String,

    /// Visual icon/emoji
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub icon: Option<String>,

    /// Description of this setting's purpose
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub description: Option<String>,

    // === Execution Mode ===
    /// How to execute: Session (multi-agent) or SupportAgent (direct)
    #[serde(default)]
    pub execution_mode: SessionExecutionMode,

    // === Dialogue Settings (for Session mode) ===
    /// Execution strategy (Broadcast, Sequential, Mentioned)
    #[serde(default)]
    pub execution_strategy: Option<ExecutionModel>,

    /// Conversation mode (Detailed, Normal, Concise, Brief, Discussion)
    #[serde(default)]
    pub conversation_mode: Option<ConversationMode>,

    /// Talk style (Brainstorm, Casual, Review, etc.)
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub talk_style: Option<TalkStyle>,

    // === Session Behavior ===
    /// AutoChat configuration
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub auto_chat_config: Option<AutoChatConfig>,

    /// Context mode (Rich = full context, Clean = expertise only)
    #[serde(default)]
    pub context_mode: Option<ContextMode>,

    /// Initial muted state
    #[serde(default)]
    pub initial_muted: bool,

    // === SupportAgent Settings (for SupportAgent mode) ===
    /// Type of SupportAgent operation
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub support_agent_type: Option<SupportAgentType>,

    /// SupportAgent configuration
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub support_agent_config: Option<SupportAgentConfig>,

    // === Participant Settings ===
    /// Initial participant persona IDs
    #[serde(default, skip_serializing_if = "Vec::is_empty")]
    pub initial_participant_ids: Vec<String>,

    /// Reference to DialoguePreset ID (optional, overrides individual settings)
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub dialogue_preset_id: Option<String>,

    // === Workspace Settings ===
    /// Target workspace ID (None = current workspace)
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub workspace_id: Option<String>,

    // === Metadata ===
    /// Timestamp when created (ISO 8601 format)
    pub created_at: String,

    /// Source of the setting (System or User)
    #[serde(default)]
    pub source: SettingSource,
}

impl StartSessionSetting {
    /// Create a new user-defined start session setting.
    pub fn new(id: impl Into<String>, name: impl Into<String>) -> Self {
        Self {
            id: id.into(),
            name: name.into(),
            icon: None,
            description: None,
            execution_mode: SessionExecutionMode::Session,
            execution_strategy: None,
            conversation_mode: None,
            talk_style: None,
            auto_chat_config: None,
            context_mode: None,
            initial_muted: false,
            support_agent_type: None,
            support_agent_config: None,
            initial_participant_ids: Vec::new(),
            dialogue_preset_id: None,
            workspace_id: None,
            created_at: chrono::Utc::now().to_rfc3339(),
            source: SettingSource::User,
        }
    }

    /// Create a setting for SupportAgent direct execution.
    pub fn new_support_agent(
        id: impl Into<String>,
        name: impl Into<String>,
        agent_type: SupportAgentType,
    ) -> Self {
        Self {
            id: id.into(),
            name: name.into(),
            icon: None,
            description: None,
            execution_mode: SessionExecutionMode::SupportAgent,
            execution_strategy: None,
            conversation_mode: None,
            talk_style: None,
            auto_chat_config: None,
            context_mode: None,
            initial_muted: false,
            support_agent_type: Some(agent_type),
            support_agent_config: Some(SupportAgentConfig::default()),
            initial_participant_ids: Vec::new(),
            dialogue_preset_id: None,
            workspace_id: None,
            created_at: chrono::Utc::now().to_rfc3339(),
            source: SettingSource::User,
        }
    }

    /// Builder: set icon
    pub fn with_icon(mut self, icon: impl Into<String>) -> Self {
        self.icon = Some(icon.into());
        self
    }

    /// Builder: set description
    pub fn with_description(mut self, description: impl Into<String>) -> Self {
        self.description = Some(description.into());
        self
    }

    /// Builder: set dialogue preset reference
    pub fn with_dialogue_preset(mut self, preset_id: impl Into<String>) -> Self {
        self.dialogue_preset_id = Some(preset_id.into());
        self
    }

    /// Builder: set execution strategy
    pub fn with_execution_strategy(mut self, strategy: ExecutionModel) -> Self {
        self.execution_strategy = Some(strategy);
        self
    }

    /// Builder: set conversation mode
    pub fn with_conversation_mode(mut self, mode: ConversationMode) -> Self {
        self.conversation_mode = Some(mode);
        self
    }

    /// Builder: set talk style
    pub fn with_talk_style(mut self, style: TalkStyle) -> Self {
        self.talk_style = Some(style);
        self
    }

    /// Builder: set context mode
    pub fn with_context_mode(mut self, mode: ContextMode) -> Self {
        self.context_mode = Some(mode);
        self
    }

    /// Builder: set auto chat config
    pub fn with_auto_chat(mut self, config: AutoChatConfig) -> Self {
        self.auto_chat_config = Some(config);
        self
    }

    /// Builder: set support agent config
    pub fn with_support_agent_config(mut self, config: SupportAgentConfig) -> Self {
        self.support_agent_config = Some(config);
        self
    }

    /// Builder: add initial participants
    pub fn with_participants(mut self, participant_ids: Vec<String>) -> Self {
        self.initial_participant_ids = participant_ids;
        self
    }

    /// Builder: set as system preset
    pub fn as_system(mut self) -> Self {
        self.source = SettingSource::System;
        self
    }
}

/// Returns system-defined default start session settings.
pub fn get_default_settings() -> Vec<StartSessionSetting> {
    vec![
        // Quick Summary - SupportAgent direct execution
        StartSessionSetting::new_support_agent(
            "setting-quick-summary",
            "Quick Summary",
            SupportAgentType::Summary,
        )
        .with_icon("📝")
        .with_description("Quickly summarize content using SupportAgent")
        .as_system(),
        // Action Plan - SupportAgent direct execution
        StartSessionSetting::new_support_agent(
            "setting-action-plan",
            "Action Plan",
            SupportAgentType::ActionPlan,
        )
        .with_icon("📋")
        .with_description("Generate actionable implementation plan")
        .as_system(),
        // Code Review - Session mode with preset
        StartSessionSetting::new("setting-code-review", "Code Review")
            .with_icon("🔍")
            .with_description("Sequential code review with brief responses")
            .with_dialogue_preset("preset-code-review")
            .as_system(),
        // Brainstorm - Session mode with preset
        StartSessionSetting::new("setting-brainstorm", "Brainstorm")
            .with_icon("💡")
            .with_description("Broadcast brainstorming with concise ideas")
            .with_dialogue_preset("preset-brainstorm")
            .as_system(),
    ]
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_new_setting() {
        let setting = StartSessionSetting::new("test-id", "Test Setting");
        assert_eq!(setting.id, "test-id");
        assert_eq!(setting.name, "Test Setting");
        assert_eq!(setting.execution_mode, SessionExecutionMode::Session);
        assert_eq!(setting.source, SettingSource::User);
    }

    #[test]
    fn test_new_support_agent_setting() {
        let setting = StartSessionSetting::new_support_agent(
            "test-sa",
            "Test SA",
            SupportAgentType::Summary,
        );
        assert_eq!(setting.execution_mode, SessionExecutionMode::SupportAgent);
        assert_eq!(setting.support_agent_type, Some(SupportAgentType::Summary));
        assert!(setting.support_agent_config.is_some());
    }

    #[test]
    fn test_builder_pattern() {
        let setting = StartSessionSetting::new("test", "Test")
            .with_icon("🎯")
            .with_description("Test description")
            .with_execution_strategy(ExecutionModel::Sequential)
            .with_conversation_mode(ConversationMode::Brief)
            .as_system();

        assert_eq!(setting.icon, Some("🎯".to_string()));
        assert_eq!(setting.description, Some("Test description".to_string()));
        assert_eq!(setting.execution_strategy, Some(ExecutionModel::Sequential));
        assert_eq!(setting.conversation_mode, Some(ConversationMode::Brief));
        assert_eq!(setting.source, SettingSource::System);
    }

    #[test]
    fn test_default_settings() {
        let settings = get_default_settings();
        assert!(!settings.is_empty());

        // All default settings should be system source
        for setting in &settings {
            assert_eq!(setting.source, SettingSource::System);
        }

        // Check quick summary is SupportAgent mode
        let quick_summary = settings
            .iter()
            .find(|s| s.id == "setting-quick-summary")
            .expect("Quick Summary should exist");
        assert_eq!(
            quick_summary.execution_mode,
            SessionExecutionMode::SupportAgent
        );

        // Check code review is Session mode with preset
        let code_review = settings
            .iter()
            .find(|s| s.id == "setting-code-review")
            .expect("Code Review should exist");
        assert_eq!(code_review.execution_mode, SessionExecutionMode::Session);
        assert_eq!(
            code_review.dialogue_preset_id,
            Some("preset-code-review".to_string())
        );
    }
}
