//! Launcher domain models.
//!
//! LauncherSlot and LauncherConfig define the configuration for the
//! floating Launcher UI, linking SlashCommands with StartSessionSettings.
//!
//! # Architecture
//!
//! ```text
//! LauncherSlot = SlashCommand参照 + StartSessionSetting参照 + Launcher固有設定
//! LauncherConfig = Vec<LauncherSlot> + グローバル設定
//! ```

use serde::{Deserialize, Serialize};
use version_migrate::DeriveQueryable as Queryable;

/// How dropped files should be handled.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, Default)]
#[serde(rename_all = "snake_case")]
pub enum FileAttachTarget {
    /// Attach files to the message content
    #[default]
    Message,
    /// Add files to the workspace
    Workspace,
    /// Both message and workspace
    Both,
}

/// File handling configuration for drag & drop.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct FileHandling {
    /// Where to attach dropped files
    #[serde(default)]
    pub attach_to: FileAttachTarget,
    /// Automatically analyze file type (code/document detection)
    #[serde(default)]
    pub auto_analyze: bool,
}

impl Default for FileHandling {
    fn default() -> Self {
        Self {
            attach_to: FileAttachTarget::Message,
            auto_analyze: true,
        }
    }
}

/// How to display execution results.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, Default)]
#[serde(rename_all = "snake_case")]
pub enum ResultDisplay {
    /// Show result in popover within Launcher
    #[default]
    Popover,
    /// Show system notification
    Notification,
    /// Open result in main ORCS session
    OpenSession,
}

/// A slot in the Launcher IconBar.
///
/// Links a SlashCommand with optional StartSessionSetting overrides
/// and Launcher-specific behavior settings.
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct LauncherSlot {
    /// Slot identifier (e.g., "1", "2", "A", "B")
    pub slot_id: String,

    /// Reference to SlashCommand by name
    pub slash_command_name: String,

    /// Optional StartSessionSetting ID for custom session configuration
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub start_session_setting_id: Option<String>,

    // === UI Overrides (fallback to SlashCommand values) ===
    /// Custom icon (overrides SlashCommand.icon)
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub icon: Option<String>,

    /// Custom description/tooltip (overrides SlashCommand.description)
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub description: Option<String>,

    /// Custom color for the slot
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub color: Option<String>,

    // === Launcher-specific Settings ===
    /// How to handle dropped files
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub file_handling: Option<FileHandling>,

    /// How to display results
    #[serde(default)]
    pub result_display: ResultDisplay,

    /// Automatically copy result to clipboard
    #[serde(default)]
    pub auto_copy_result: bool,
}

impl LauncherSlot {
    /// Create a new slot with a SlashCommand reference.
    pub fn new(slot_id: impl Into<String>, command_name: impl Into<String>) -> Self {
        Self {
            slot_id: slot_id.into(),
            slash_command_name: command_name.into(),
            start_session_setting_id: None,
            icon: None,
            description: None,
            color: None,
            file_handling: None,
            result_display: ResultDisplay::Popover,
            auto_copy_result: false,
        }
    }

    /// Builder: set StartSessionSetting reference
    pub fn with_setting(mut self, setting_id: impl Into<String>) -> Self {
        self.start_session_setting_id = Some(setting_id.into());
        self
    }

    /// Builder: set custom icon
    pub fn with_icon(mut self, icon: impl Into<String>) -> Self {
        self.icon = Some(icon.into());
        self
    }

    /// Builder: set file handling
    pub fn with_file_handling(mut self, handling: FileHandling) -> Self {
        self.file_handling = Some(handling);
        self
    }

    /// Builder: set result display mode
    pub fn with_result_display(mut self, display: ResultDisplay) -> Self {
        self.result_display = display;
        self
    }

    /// Builder: enable auto-copy
    pub fn with_auto_copy(mut self) -> Self {
        self.auto_copy_result = true;
        self
    }
}

/// Display mode for the Launcher.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, Default)]
#[serde(rename_all = "snake_case")]
pub enum LauncherDisplayMode {
    /// Floating window mode
    #[default]
    Floating,
    /// Menu bar mode (macOS)
    MenuBar,
    /// Both floating and menu bar
    Both,
}

/// Global Launcher configuration.
///
/// Stored as a single JSON file in user preferences directory.
#[derive(Debug, Clone, Serialize, Deserialize, Queryable)]
#[serde(rename_all = "camelCase")]
#[queryable(entity = "launcher_config")]
pub struct LauncherConfig {
    /// Configured slots (up to 10)
    pub slots: Vec<LauncherSlot>,

    /// Maximum number of visible slots in the IconBar
    #[serde(default = "default_max_visible_slots")]
    pub max_visible_slots: usize,

    /// Display mode
    #[serde(default)]
    pub display_mode: LauncherDisplayMode,

    /// Global shortcut (e.g., "Cmd+Shift+O")
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub global_shortcut: Option<String>,

    /// Auto-hide after N seconds of inactivity (0 = disabled)
    #[serde(default)]
    pub auto_hide_seconds: u32,
}

fn default_max_visible_slots() -> usize {
    5
}

impl Default for LauncherConfig {
    fn default() -> Self {
        Self {
            slots: create_default_slots(),
            max_visible_slots: 5,
            display_mode: LauncherDisplayMode::Floating,
            global_shortcut: Some("Cmd+Shift+O".to_string()),
            auto_hide_seconds: 0,
        }
    }
}

impl LauncherConfig {
    /// Create a new empty config.
    pub fn new() -> Self {
        Self {
            slots: Vec::new(),
            max_visible_slots: 5,
            display_mode: LauncherDisplayMode::Floating,
            global_shortcut: None,
            auto_hide_seconds: 0,
        }
    }

    /// Get a slot by ID.
    pub fn get_slot(&self, slot_id: &str) -> Option<&LauncherSlot> {
        self.slots.iter().find(|s| s.slot_id == slot_id)
    }

    /// Get a mutable slot by ID.
    pub fn get_slot_mut(&mut self, slot_id: &str) -> Option<&mut LauncherSlot> {
        self.slots.iter_mut().find(|s| s.slot_id == slot_id)
    }

    /// Add or update a slot.
    pub fn set_slot(&mut self, slot: LauncherSlot) {
        if let Some(existing) = self.get_slot_mut(&slot.slot_id) {
            *existing = slot;
        } else {
            self.slots.push(slot);
        }
    }

    /// Remove a slot by ID.
    pub fn remove_slot(&mut self, slot_id: &str) -> Option<LauncherSlot> {
        if let Some(pos) = self.slots.iter().position(|s| s.slot_id == slot_id) {
            Some(self.slots.remove(pos))
        } else {
            None
        }
    }

    /// Get visible slots (respecting max_visible_slots).
    pub fn visible_slots(&self) -> &[LauncherSlot] {
        let len = self.slots.len().min(self.max_visible_slots);
        &self.slots[..len]
    }
}

/// Create default slots for a fresh installation.
/// Returns empty vec - users configure slots via settings UI.
fn create_default_slots() -> Vec<LauncherSlot> {
    Vec::new()
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_launcher_slot_new() {
        let slot = LauncherSlot::new("1", "review");
        assert_eq!(slot.slot_id, "1");
        assert_eq!(slot.slash_command_name, "review");
        assert_eq!(slot.result_display, ResultDisplay::Popover);
        assert!(!slot.auto_copy_result);
    }

    #[test]
    fn test_launcher_slot_builder() {
        let slot = LauncherSlot::new("A", "translate")
            .with_icon("🌐")
            .with_setting("setting-translate")
            .with_auto_copy()
            .with_result_display(ResultDisplay::Notification);

        assert_eq!(slot.icon, Some("🌐".to_string()));
        assert_eq!(
            slot.start_session_setting_id,
            Some("setting-translate".to_string())
        );
        assert!(slot.auto_copy_result);
        assert_eq!(slot.result_display, ResultDisplay::Notification);
    }

    #[test]
    fn test_launcher_config_default() {
        let config = LauncherConfig::default();
        assert_eq!(config.max_visible_slots, 5);
        assert_eq!(config.slots.len(), 0); // Empty by default - users configure via settings UI
        assert_eq!(config.display_mode, LauncherDisplayMode::Floating);
    }

    #[test]
    fn test_launcher_config_slot_operations() {
        let mut config = LauncherConfig::new();

        // Add slot
        config.set_slot(LauncherSlot::new("1", "review"));
        assert_eq!(config.slots.len(), 1);

        // Get slot
        let slot = config.get_slot("1");
        assert!(slot.is_some());
        assert_eq!(slot.unwrap().slash_command_name, "review");

        // Update slot
        config.set_slot(LauncherSlot::new("1", "summarize"));
        assert_eq!(config.slots.len(), 1);
        assert_eq!(config.get_slot("1").unwrap().slash_command_name, "summarize");

        // Remove slot
        let removed = config.remove_slot("1");
        assert!(removed.is_some());
        assert_eq!(config.slots.len(), 0);
    }

    #[test]
    fn test_visible_slots() {
        let mut config = LauncherConfig::new();
        // Add some test slots
        config.set_slot(LauncherSlot::new("1", "cmd1"));
        config.set_slot(LauncherSlot::new("2", "cmd2"));
        config.set_slot(LauncherSlot::new("3", "cmd3"));
        config.set_slot(LauncherSlot::new("4", "cmd4"));
        config.set_slot(LauncherSlot::new("5", "cmd5"));
        config.max_visible_slots = 3;

        let visible = config.visible_slots();
        assert_eq!(visible.len(), 3);
    }
}
