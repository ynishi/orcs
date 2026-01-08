//! AsyncDirStorage-based StartSessionSettingRepository implementation
//!
//! This provides a version-migrate AsyncDirStorage-based implementation for start session settings.
//! Benefits:
//! - No manual Migrator management
//! - Built-in ACID guarantees
//! - Fully async I/O (no spawn_blocking)
//! - 1 setting = 1 file (scalable)
//!
//! Directory structure:
//! ```text
//! base_dir/
//! └── start_session_settings/
//!     ├── <setting-id-1>.toml
//!     ├── <setting-id-2>.toml
//!     └── <setting-id-3>.toml
//! ```
//!
//! # System vs User Settings
//!
//! System settings are provided by `get_default_settings()` and are merged
//! with user-created settings from storage. System settings cannot be modified
//! or deleted.

use crate::dto::create_start_session_setting_migrator;
use crate::paths::ServiceType;
use crate::storage_repository::StorageRepository;
use crate::OrcsPaths;
use orcs_core::error::Result;
use orcs_core::session::{
    get_default_settings, SettingSource, StartSessionSetting, StartSessionSettingRepository,
};
use std::path::Path;
use version_migrate::AsyncDirStorage;

/// AsyncDirStorage-based start session setting repository.
pub struct AsyncDirStartSessionSettingRepository {
    storage: AsyncDirStorage,
}

impl StorageRepository for AsyncDirStartSessionSettingRepository {
    const SERVICE_TYPE: ServiceType = ServiceType::StartSessionSetting;
    const ENTITY_NAME: &'static str = "start_session_setting";

    fn storage(&self) -> &AsyncDirStorage {
        &self.storage
    }
}

impl AsyncDirStartSessionSettingRepository {
    /// Creates an AsyncDirStartSessionSettingRepository instance at the default location.
    pub async fn default() -> Result<Self> {
        Self::new(None).await
    }

    /// Creates a new AsyncDirStartSessionSettingRepository with custom base directory (for testing).
    ///
    /// # Arguments
    ///
    /// * `base_dir` - Base directory for start session settings
    pub async fn new(base_dir: Option<&Path>) -> Result<Self> {
        let migrator = create_start_session_setting_migrator();
        let orcs_paths = OrcsPaths::new(base_dir);
        let storage = orcs_paths
            .create_async_dir_storage(Self::SERVICE_TYPE, migrator)
            .await?;
        Ok(Self { storage })
    }

    /// Helper to check if a setting is a system setting (cannot be modified/deleted).
    fn is_system_setting(setting_id: &str) -> bool {
        setting_id.starts_with("setting-")
    }
}

#[async_trait::async_trait]
impl StartSessionSettingRepository for AsyncDirStartSessionSettingRepository {
    async fn find_by_id(&self, setting_id: &str) -> Result<Option<StartSessionSetting>> {
        // Check system settings first
        if let Some(system_setting) = get_default_settings()
            .into_iter()
            .find(|s| s.id == setting_id)
        {
            return Ok(Some(system_setting));
        }

        // Then check user settings from storage
        match self
            .storage
            .load::<StartSessionSetting>(Self::ENTITY_NAME, setting_id)
            .await
        {
            Ok(setting) => Ok(Some(setting)),
            Err(e) => {
                let orcs_err: orcs_core::OrcsError = e.into();
                // Check if it's a NotFound error or an IO error with "File not found" message
                if orcs_err.is_not_found()
                    || (orcs_err.is_io() && orcs_err.to_string().contains("File not found"))
                {
                    Ok(None)
                } else {
                    Err(orcs_err)
                }
            }
        }
    }

    async fn save(&self, setting: &StartSessionSetting) -> Result<()> {
        // Prevent saving/modifying system settings
        if setting.source == SettingSource::System || Self::is_system_setting(&setting.id) {
            return Err(orcs_core::OrcsError::config(
                "Cannot save system settings. System settings are read-only.",
            ));
        }

        self.storage
            .save(Self::ENTITY_NAME, &setting.id, setting)
            .await?;
        Ok(())
    }

    async fn delete(&self, setting_id: &str) -> Result<()> {
        // Prevent deleting system settings
        if Self::is_system_setting(setting_id) {
            return Err(orcs_core::OrcsError::config(
                "Cannot delete system settings. System settings are read-only.",
            ));
        }

        self.storage.delete(setting_id).await?;
        Ok(())
    }

    async fn get_all(&self) -> Result<Vec<StartSessionSetting>> {
        // Get system settings
        let mut all_settings = get_default_settings();

        // Get user settings from storage
        let user_settings_with_ids = self
            .storage
            .load_all::<StartSessionSetting>(Self::ENTITY_NAME)
            .await?;

        // Extract user settings and append to result
        let user_settings: Vec<StartSessionSetting> =
            user_settings_with_ids.into_iter().map(|(_, s)| s).collect();

        all_settings.extend(user_settings);

        Ok(all_settings)
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use orcs_core::session::{SessionExecutionMode, SupportAgentType};
    use tempfile::TempDir;

    #[tokio::test]
    async fn test_get_all_includes_system_settings() {
        let temp_dir = TempDir::new().unwrap();
        let repo = AsyncDirStartSessionSettingRepository::new(Some(temp_dir.path()))
            .await
            .unwrap();

        let all_settings = repo.get_all().await.unwrap();

        // Should have at least the system settings
        assert!(
            all_settings.len() >= 4,
            "Should have at least 4 system settings"
        );

        // Verify system settings are included
        let has_quick_summary = all_settings
            .iter()
            .any(|s| s.id == "setting-quick-summary");
        assert!(
            has_quick_summary,
            "Should include quick-summary system setting"
        );
    }

    #[tokio::test]
    async fn test_find_system_setting() {
        let temp_dir = TempDir::new().unwrap();
        let repo = AsyncDirStartSessionSettingRepository::new(Some(temp_dir.path()))
            .await
            .unwrap();

        let setting = repo.find_by_id("setting-quick-summary").await.unwrap();
        assert!(setting.is_some(), "Should find system setting");

        let setting = setting.unwrap();
        assert_eq!(setting.name, "Quick Summary");
        assert_eq!(setting.source, SettingSource::System);
    }

    #[tokio::test]
    async fn test_save_user_setting() {
        let temp_dir = TempDir::new().unwrap();
        let repo = AsyncDirStartSessionSettingRepository::new(Some(temp_dir.path()))
            .await
            .unwrap();

        let user_setting = StartSessionSetting::new_support_agent(
            uuid::Uuid::new_v4().to_string(),
            "My Custom Setting",
            SupportAgentType::Custom,
        );

        // Save user setting
        repo.save(&user_setting).await.unwrap();

        // Verify it was saved
        let loaded = repo.find_by_id(&user_setting.id).await.unwrap();
        assert!(loaded.is_some());
        let loaded = loaded.unwrap();
        assert_eq!(loaded.name, "My Custom Setting");
        assert_eq!(loaded.source, SettingSource::User);
    }

    #[tokio::test]
    async fn test_cannot_save_system_setting() {
        let temp_dir = TempDir::new().unwrap();
        let repo = AsyncDirStartSessionSettingRepository::new(Some(temp_dir.path()))
            .await
            .unwrap();

        let mut system_setting = StartSessionSetting::new_support_agent(
            "setting-quick-summary",
            "Modified Summary",
            SupportAgentType::Summary,
        );
        system_setting.source = SettingSource::System;

        // Attempt to save system setting should fail
        let result = repo.save(&system_setting).await;
        assert!(result.is_err(), "Should not allow saving system settings");
    }

    #[tokio::test]
    async fn test_cannot_delete_system_setting() {
        let temp_dir = TempDir::new().unwrap();
        let repo = AsyncDirStartSessionSettingRepository::new(Some(temp_dir.path()))
            .await
            .unwrap();

        // Attempt to delete system setting should fail
        let result = repo.delete("setting-quick-summary").await;
        assert!(result.is_err(), "Should not allow deleting system settings");
    }

    #[tokio::test]
    async fn test_delete_user_setting() {
        let temp_dir = TempDir::new().unwrap();
        let repo = AsyncDirStartSessionSettingRepository::new(Some(temp_dir.path()))
            .await
            .unwrap();

        let user_setting = StartSessionSetting::new(uuid::Uuid::new_v4().to_string(), "To Delete");

        // Save
        repo.save(&user_setting).await.unwrap();

        // Verify exists
        assert!(repo.find_by_id(&user_setting.id).await.unwrap().is_some());

        // Delete
        repo.delete(&user_setting.id).await.unwrap();

        // Verify deleted
        assert!(repo.find_by_id(&user_setting.id).await.unwrap().is_none());
    }
}
