//! Start session setting DTOs and migrations

use orcs_core::session::{
    AutoChatConfig, ContextMode, SessionExecutionMode, SettingSource, StartSessionSetting,
    StopCondition, SupportAgentBackend, SupportAgentConfig, SupportAgentType,
};
use orcs_core::session::ConversationMode;
use serde::{Deserialize, Serialize};
use version_migrate::{FromDomain, IntoDomain, Versioned};

/// SupportAgentConfig DTO V1.0.0
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SupportAgentConfigV1_0_0 {
    pub backend: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub model_name: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub gemini_thinking_level: Option<String>,
    #[serde(default)]
    pub gemini_google_search: bool,
}

impl From<SupportAgentConfig> for SupportAgentConfigV1_0_0 {
    fn from(config: SupportAgentConfig) -> Self {
        Self {
            backend: match config.backend {
                SupportAgentBackend::GeminiApi => "gemini_api".to_string(),
                SupportAgentBackend::ClaudeApi => "claude_api".to_string(),
                SupportAgentBackend::OpenAiApi => "open_ai_api".to_string(),
            },
            model_name: config.model_name,
            gemini_thinking_level: config.gemini_thinking_level,
            gemini_google_search: config.gemini_google_search,
        }
    }
}

impl From<SupportAgentConfigV1_0_0> for SupportAgentConfig {
    fn from(dto: SupportAgentConfigV1_0_0) -> Self {
        Self {
            backend: match dto.backend.as_str() {
                "claude_api" => SupportAgentBackend::ClaudeApi,
                "open_ai_api" => SupportAgentBackend::OpenAiApi,
                _ => SupportAgentBackend::GeminiApi,
            },
            model_name: dto.model_name,
            gemini_thinking_level: dto.gemini_thinking_level,
            gemini_google_search: dto.gemini_google_search,
        }
    }
}

/// AutoChatConfig DTO V1.0.0
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct AutoChatConfigV1_0_0 {
    pub max_iterations: i32,
    pub stop_condition: String,
    pub web_search_enabled: bool,
}

impl From<AutoChatConfig> for AutoChatConfigV1_0_0 {
    fn from(config: AutoChatConfig) -> Self {
        Self {
            max_iterations: config.max_iterations,
            stop_condition: match config.stop_condition {
                StopCondition::IterationCount => "iteration_count".to_string(),
                StopCondition::UserInterrupt => "user_interrupt".to_string(),
            },
            web_search_enabled: config.web_search_enabled,
        }
    }
}

impl From<AutoChatConfigV1_0_0> for AutoChatConfig {
    fn from(dto: AutoChatConfigV1_0_0) -> Self {
        Self {
            max_iterations: dto.max_iterations,
            stop_condition: match dto.stop_condition.as_str() {
                "user_interrupt" => StopCondition::UserInterrupt,
                _ => StopCondition::IterationCount,
            },
            web_search_enabled: dto.web_search_enabled,
        }
    }
}

/// Start session setting DTO V1.0.0
#[derive(Debug, Clone, Serialize, Deserialize, Versioned)]
#[versioned(version = "1.0.0")]
pub struct StartSessionSettingV1_0_0 {
    pub id: String,
    pub name: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub icon: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub description: Option<String>,

    // Execution mode
    #[serde(default)]
    pub execution_mode: String,

    // Dialogue settings (JSON-serialized for external types)
    #[serde(skip_serializing_if = "Option::is_none")]
    pub execution_strategy: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub conversation_mode: Option<ConversationMode>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub talk_style: Option<String>,

    // Session behavior
    #[serde(skip_serializing_if = "Option::is_none")]
    pub auto_chat_config: Option<AutoChatConfigV1_0_0>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub context_mode: Option<ContextMode>,
    #[serde(default)]
    pub initial_muted: bool,

    // SupportAgent settings
    #[serde(skip_serializing_if = "Option::is_none")]
    pub support_agent_type: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub support_agent_config: Option<SupportAgentConfigV1_0_0>,

    // Participant settings
    #[serde(default, skip_serializing_if = "Vec::is_empty")]
    pub initial_participant_ids: Vec<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub dialogue_preset_id: Option<String>,

    // Workspace settings
    #[serde(skip_serializing_if = "Option::is_none")]
    pub workspace_id: Option<String>,

    // Metadata
    pub created_at: String,
    #[serde(default)]
    pub source: SettingSource,
}

fn support_agent_type_to_string(t: &SupportAgentType) -> String {
    match t {
        SupportAgentType::Summary => "summary".to_string(),
        SupportAgentType::ActionPlan => "action_plan".to_string(),
        SupportAgentType::Expertise => "expertise".to_string(),
        SupportAgentType::ConceptIssue => "concept_issue".to_string(),
        SupportAgentType::Custom => "custom".to_string(),
    }
}

fn string_to_support_agent_type(s: &str) -> SupportAgentType {
    match s {
        "summary" => SupportAgentType::Summary,
        "action_plan" => SupportAgentType::ActionPlan,
        "expertise" => SupportAgentType::Expertise,
        "concept_issue" => SupportAgentType::ConceptIssue,
        _ => SupportAgentType::Custom,
    }
}

/// Convert StartSessionSettingV1_0_0 DTO to domain model
impl IntoDomain<StartSessionSetting> for StartSessionSettingV1_0_0 {
    fn into_domain(self) -> StartSessionSetting {
        StartSessionSetting {
            id: self.id,
            name: self.name,
            icon: self.icon,
            description: self.description,
            execution_mode: match self.execution_mode.as_str() {
                "support_agent" => SessionExecutionMode::SupportAgent,
                _ => SessionExecutionMode::Session,
            },
            execution_strategy: self
                .execution_strategy
                .and_then(|s| serde_json::from_str(&s).ok()),
            conversation_mode: self.conversation_mode,
            talk_style: self.talk_style.and_then(|s| serde_json::from_str(&s).ok()),
            auto_chat_config: self.auto_chat_config.map(|c| c.into()),
            context_mode: self.context_mode,
            initial_muted: self.initial_muted,
            support_agent_type: self.support_agent_type.map(|s| string_to_support_agent_type(&s)),
            support_agent_config: self.support_agent_config.map(|c| c.into()),
            initial_participant_ids: self.initial_participant_ids,
            dialogue_preset_id: self.dialogue_preset_id,
            workspace_id: self.workspace_id,
            created_at: self.created_at,
            source: self.source,
        }
    }
}

/// Convert domain model to StartSessionSettingV1_0_0 DTO for persistence
impl FromDomain<StartSessionSetting> for StartSessionSettingV1_0_0 {
    fn from_domain(setting: StartSessionSetting) -> Self {
        StartSessionSettingV1_0_0 {
            id: setting.id,
            name: setting.name,
            icon: setting.icon,
            description: setting.description,
            execution_mode: match setting.execution_mode {
                SessionExecutionMode::Session => "session".to_string(),
                SessionExecutionMode::SupportAgent => "support_agent".to_string(),
            },
            execution_strategy: setting
                .execution_strategy
                .and_then(|s| serde_json::to_string(&s).ok()),
            conversation_mode: setting.conversation_mode,
            talk_style: setting
                .talk_style
                .and_then(|s| serde_json::to_string(&s).ok()),
            auto_chat_config: setting.auto_chat_config.map(|c| c.into()),
            context_mode: setting.context_mode,
            initial_muted: setting.initial_muted,
            support_agent_type: setting.support_agent_type.map(|t| support_agent_type_to_string(&t)),
            support_agent_config: setting.support_agent_config.map(|c| c.into()),
            initial_participant_ids: setting.initial_participant_ids,
            dialogue_preset_id: setting.dialogue_preset_id,
            workspace_id: setting.workspace_id,
            created_at: setting.created_at,
            source: setting.source,
        }
    }
}

// ============================================================================
// Migrator factory
// ============================================================================

/// Creates a Migrator for StartSessionSetting entities.
pub fn create_start_session_setting_migrator() -> version_migrate::Migrator {
    version_migrate::migrator!("start_session_setting" => [StartSessionSettingV1_0_0, StartSessionSetting], save = true)
        .expect("Failed to create start_session_setting migrator")
}
