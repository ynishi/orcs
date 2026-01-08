//! Slash command DTOs and migrations

use serde::{Deserialize, Serialize};
use version_migrate::{FromDomain, IntoDomain, MigratesTo, Versioned};

use orcs_core::session::SupportAgentType;
use orcs_core::slash_command::{CommandType, ExecutionMode, SlashCommand};

/// Slash command DTO V1.0.0
#[derive(Debug, Clone, Serialize, Deserialize, Versioned)]
#[versioned(version = "1.0.0")]
pub struct SlashCommandV1 {
    /// Command name (used as /name in chat)
    pub name: String,
    /// Icon to display in UI
    pub icon: String,
    /// Human-readable description
    pub description: String,
    /// Type of command (prompt or shell)
    #[serde(rename = "type")]
    pub command_type: CommandType,
    /// Command content (prompt template or shell command)
    pub content: String,
    /// Working directory for shell commands
    #[serde(skip_serializing_if = "Option::is_none")]
    pub working_dir: Option<String>,
}

/// Slash command DTO V1.1.0 (adds args_description)
#[derive(Debug, Clone, Serialize, Deserialize, Versioned)]
#[versioned(version = "1.1.0")]
pub struct SlashCommandV1_1 {
    pub name: String,
    pub icon: String,
    pub description: String,
    #[serde(rename = "type")]
    pub command_type: CommandType,
    pub content: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub working_dir: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub args_description: Option<String>,
}

/// Migration from SlashCommandV1 to SlashCommandV1_1.
/// Adds args_description field (defaults to None for existing commands).
impl MigratesTo<SlashCommandV1_1> for SlashCommandV1 {
    fn migrate(self) -> SlashCommandV1_1 {
        SlashCommandV1_1 {
            name: self.name,
            icon: self.icon,
            description: self.description,
            command_type: self.command_type,
            content: self.content,
            working_dir: self.working_dir,
            args_description: None, // Default: no args description for V1 commands
        }
    }
}

/// Slash command DTO V1.2.0 (adds task_blueprint)
#[derive(Debug, Clone, Serialize, Deserialize, Versioned)]
#[versioned(version = "1.2.0")]
pub struct SlashCommandV1_2 {
    pub name: String,
    pub icon: String,
    pub description: String,
    #[serde(rename = "type")]
    pub command_type: CommandType,
    pub content: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub working_dir: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub args_description: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub task_blueprint: Option<String>,
}

/// Migration from SlashCommandV1_1 to SlashCommandV1_2.
/// Adds task_blueprint field (defaults to None for existing commands).
impl MigratesTo<SlashCommandV1_2> for SlashCommandV1_1 {
    fn migrate(self) -> SlashCommandV1_2 {
        SlashCommandV1_2 {
            name: self.name,
            icon: self.icon,
            description: self.description,
            command_type: self.command_type,
            content: self.content,
            working_dir: self.working_dir,
            args_description: self.args_description,
            task_blueprint: None, // Default: no task blueprint for V1.1 commands
        }
    }
}

/// Slash command DTO V1.3.0 (adds execution_mode and support_agent_type)
#[derive(Debug, Clone, Serialize, Deserialize, Versioned)]
#[versioned(version = "1.3.0")]
pub struct SlashCommandV1_3 {
    pub name: String,
    pub icon: String,
    pub description: String,
    #[serde(rename = "type")]
    pub command_type: CommandType,
    pub content: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub working_dir: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub args_description: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub task_blueprint: Option<String>,
    /// Execution mode: Standard (through Session) or SupportAgent (direct execution)
    #[serde(default)]
    pub execution_mode: ExecutionMode,
    /// Type of SupportAgent to use when execution_mode is SupportAgent
    #[serde(skip_serializing_if = "Option::is_none")]
    pub support_agent_type: Option<SupportAgentType>,
}

/// Migration from SlashCommandV1_2 to SlashCommandV1_3.
/// Adds execution_mode (defaults to Standard) and support_agent_type (defaults to None).
impl MigratesTo<SlashCommandV1_3> for SlashCommandV1_2 {
    fn migrate(self) -> SlashCommandV1_3 {
        SlashCommandV1_3 {
            name: self.name,
            icon: self.icon,
            description: self.description,
            command_type: self.command_type,
            content: self.content,
            working_dir: self.working_dir,
            args_description: self.args_description,
            task_blueprint: self.task_blueprint,
            execution_mode: ExecutionMode::Standard, // Default: standard execution
            support_agent_type: None,                // Default: no support agent
        }
    }
}

/// Convert SlashCommandV1_3 DTO to domain model
impl IntoDomain<SlashCommand> for SlashCommandV1_3 {
    fn into_domain(self) -> SlashCommand {
        SlashCommand {
            name: self.name,
            icon: self.icon,
            description: self.description,
            command_type: self.command_type,
            content: self.content,
            working_dir: self.working_dir,
            args_description: self.args_description,
            task_blueprint: self.task_blueprint,
            execution_mode: self.execution_mode,
            support_agent_type: self.support_agent_type,
        }
    }
}

/// Convert domain model to SlashCommandV1_3 DTO for persistence
impl From<&SlashCommand> for SlashCommandV1_3 {
    fn from(cmd: &SlashCommand) -> Self {
        SlashCommandV1_3 {
            name: cmd.name.clone(),
            icon: cmd.icon.clone(),
            description: cmd.description.clone(),
            command_type: cmd.command_type.clone(),
            content: cmd.content.clone(),
            working_dir: cmd.working_dir.clone(),
            args_description: cmd.args_description.clone(),
            task_blueprint: cmd.task_blueprint.clone(),
            execution_mode: cmd.execution_mode,
            support_agent_type: cmd.support_agent_type.clone(),
        }
    }
}

/// Convert domain model to SlashCommandV1_3 DTO (for version-migrate save support)
impl FromDomain<SlashCommand> for SlashCommandV1_3 {
    fn from_domain(cmd: SlashCommand) -> Self {
        SlashCommandV1_3 {
            name: cmd.name,
            icon: cmd.icon,
            description: cmd.description,
            command_type: cmd.command_type,
            content: cmd.content,
            working_dir: cmd.working_dir,
            args_description: cmd.args_description,
            task_blueprint: cmd.task_blueprint,
            execution_mode: cmd.execution_mode,
            support_agent_type: cmd.support_agent_type,
        }
    }
}

// ============================================================================
// Migrator factory
// ============================================================================

/// Creates a Migrator for SlashCommand entities.
pub fn create_slash_command_migrator() -> version_migrate::Migrator {
    version_migrate::migrator!("slash_command" => [
        SlashCommandV1,
        SlashCommandV1_1,
        SlashCommandV1_2,
        SlashCommandV1_3,
        SlashCommand
    ], save = true)
    .expect("Failed to create slash_command migrator")
}
