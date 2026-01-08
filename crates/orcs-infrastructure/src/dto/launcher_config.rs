//! Launcher config DTOs and migrations

use orcs_core::launcher::{
    FileAttachTarget, FileHandling, LauncherConfig, LauncherDisplayMode, LauncherSlot,
    ResultDisplay,
};
use serde::{Deserialize, Serialize};
use version_migrate::{FromDomain, IntoDomain, Versioned};

/// FileHandling DTO V1.0.0
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct FileHandlingV1_0_0 {
    pub attach_to: String,
    #[serde(default)]
    pub auto_analyze: bool,
}

impl From<FileHandling> for FileHandlingV1_0_0 {
    fn from(handling: FileHandling) -> Self {
        Self {
            attach_to: match handling.attach_to {
                FileAttachTarget::Message => "message".to_string(),
                FileAttachTarget::Workspace => "workspace".to_string(),
                FileAttachTarget::Both => "both".to_string(),
            },
            auto_analyze: handling.auto_analyze,
        }
    }
}

impl From<FileHandlingV1_0_0> for FileHandling {
    fn from(dto: FileHandlingV1_0_0) -> Self {
        Self {
            attach_to: match dto.attach_to.as_str() {
                "workspace" => FileAttachTarget::Workspace,
                "both" => FileAttachTarget::Both,
                _ => FileAttachTarget::Message,
            },
            auto_analyze: dto.auto_analyze,
        }
    }
}

/// LauncherSlot DTO V1.0.0
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct LauncherSlotV1_0_0 {
    pub slot_id: String,
    pub slash_command_name: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub start_session_setting_id: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub icon: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub description: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub color: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub file_handling: Option<FileHandlingV1_0_0>,
    #[serde(default)]
    pub result_display: String,
    #[serde(default)]
    pub auto_copy_result: bool,
}

impl From<LauncherSlot> for LauncherSlotV1_0_0 {
    fn from(slot: LauncherSlot) -> Self {
        Self {
            slot_id: slot.slot_id,
            slash_command_name: slot.slash_command_name,
            start_session_setting_id: slot.start_session_setting_id,
            icon: slot.icon,
            description: slot.description,
            color: slot.color,
            file_handling: slot.file_handling.map(|h| h.into()),
            result_display: match slot.result_display {
                ResultDisplay::Popover => "popover".to_string(),
                ResultDisplay::Notification => "notification".to_string(),
                ResultDisplay::OpenSession => "open_session".to_string(),
            },
            auto_copy_result: slot.auto_copy_result,
        }
    }
}

impl From<LauncherSlotV1_0_0> for LauncherSlot {
    fn from(dto: LauncherSlotV1_0_0) -> Self {
        Self {
            slot_id: dto.slot_id,
            slash_command_name: dto.slash_command_name,
            start_session_setting_id: dto.start_session_setting_id,
            icon: dto.icon,
            description: dto.description,
            color: dto.color,
            file_handling: dto.file_handling.map(|h| h.into()),
            result_display: match dto.result_display.as_str() {
                "notification" => ResultDisplay::Notification,
                "open_session" => ResultDisplay::OpenSession,
                _ => ResultDisplay::Popover,
            },
            auto_copy_result: dto.auto_copy_result,
        }
    }
}

/// LauncherConfig DTO V1.0.0
#[derive(Debug, Clone, Serialize, Deserialize, Versioned)]
#[versioned(version = "1.0.0")]
pub struct LauncherConfigV1_0_0 {
    pub slots: Vec<LauncherSlotV1_0_0>,
    #[serde(default = "default_max_visible_slots")]
    pub max_visible_slots: usize,
    #[serde(default)]
    pub display_mode: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub global_shortcut: Option<String>,
    #[serde(default)]
    pub auto_hide_seconds: u32,
}

fn default_max_visible_slots() -> usize {
    5
}

/// Convert LauncherConfigV1_0_0 DTO to domain model
impl IntoDomain<LauncherConfig> for LauncherConfigV1_0_0 {
    fn into_domain(self) -> LauncherConfig {
        LauncherConfig {
            slots: self.slots.into_iter().map(|s| s.into()).collect(),
            max_visible_slots: self.max_visible_slots,
            display_mode: match self.display_mode.as_str() {
                "menu_bar" => LauncherDisplayMode::MenuBar,
                "both" => LauncherDisplayMode::Both,
                _ => LauncherDisplayMode::Floating,
            },
            global_shortcut: self.global_shortcut,
            auto_hide_seconds: self.auto_hide_seconds,
        }
    }
}

/// Convert domain model to LauncherConfigV1_0_0 DTO for persistence
impl FromDomain<LauncherConfig> for LauncherConfigV1_0_0 {
    fn from_domain(config: LauncherConfig) -> Self {
        LauncherConfigV1_0_0 {
            slots: config.slots.into_iter().map(|s| s.into()).collect(),
            max_visible_slots: config.max_visible_slots,
            display_mode: match config.display_mode {
                LauncherDisplayMode::Floating => "floating".to_string(),
                LauncherDisplayMode::MenuBar => "menu_bar".to_string(),
                LauncherDisplayMode::Both => "both".to_string(),
            },
            global_shortcut: config.global_shortcut,
            auto_hide_seconds: config.auto_hide_seconds,
        }
    }
}

// ============================================================================
// Migrator factory
// ============================================================================

/// Creates a Migrator for LauncherConfig entities.
pub fn create_launcher_config_migrator() -> version_migrate::Migrator {
    version_migrate::migrator!("launcher_config" => [LauncherConfigV1_0_0, LauncherConfig], save = true)
        .expect("Failed to create launcher_config migrator")
}
