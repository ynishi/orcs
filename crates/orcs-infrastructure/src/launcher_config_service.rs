//! Launcher config service implementation.
//!
//! This module provides a service for managing the global LauncherConfig,
//! which is persisted as a single JSON file in the preferences directory.
//!
//! # Architecture
//!
//! ```text
//! pref_dir/
//! └── launcher_config.json  (single file)
//! ```

use crate::dto::create_launcher_config_migrator;
use crate::paths::{OrcsPaths, ServiceType};
use orcs_core::error::{OrcsError, Result};
use orcs_core::launcher::{LauncherConfig, LauncherSlot};
use std::path::Path;
use std::sync::Arc;
use tokio::sync::Mutex;
use version_migrate::{FileStorage, FileStorageStrategy, FormatStrategy, LoadBehavior};

/// Repository trait for LauncherConfig persistence.
#[async_trait::async_trait]
pub trait LauncherConfigRepository: Send + Sync {
    /// Get the current launcher config.
    async fn get_config(&self) -> Result<LauncherConfig>;

    /// Save the entire launcher config.
    async fn save_config(&self, config: &LauncherConfig) -> Result<()>;

    /// Get a specific slot by ID.
    async fn get_slot(&self, slot_id: &str) -> Result<Option<LauncherSlot>>;

    /// Update a specific slot.
    async fn update_slot(&self, slot: LauncherSlot) -> Result<()>;

    /// Remove a slot by ID.
    async fn remove_slot(&self, slot_id: &str) -> Result<()>;
}

/// FileStorage-based LauncherConfig service.
///
/// Manages the global launcher configuration as a single JSON file.
/// Uses in-memory caching with FileStorage for persistence.
#[derive(Clone)]
pub struct LauncherConfigService {
    /// Cached config loaded from storage.
    config: Arc<Mutex<LauncherConfig>>,
    /// FileStorage instance for persistence.
    storage: Arc<Mutex<FileStorage>>,
}

impl LauncherConfigService {
    /// Creates a new LauncherConfigService with default paths.
    pub async fn new() -> Result<Self> {
        Self::with_base_dir(None).await
    }

    /// Creates a new LauncherConfigService with a custom base directory (for testing).
    ///
    /// # Arguments
    ///
    /// * `base_dir` - Optional base directory. If None, uses the default system path.
    pub async fn with_base_dir(base_dir: Option<&Path>) -> Result<Self> {
        use std::fs;

        // Get file path for LauncherConfig via centralized path management
        let orcs_paths = OrcsPaths::new(base_dir);
        let path_type = orcs_paths.get_path(ServiceType::LauncherConfig)?;
        let file_path = path_type.into_path_buf(); // launcher_config.json

        // Ensure parent directory exists
        if let Some(parent) = file_path.parent() {
            fs::create_dir_all(parent)
                .map_err(|e| OrcsError::io(format!("Failed to create parent directory: {}", e)))?;
        }

        // Setup migrator
        let migrator = create_launcher_config_migrator();

        // Setup storage strategy: JSON format, SaveIfMissing with default value
        let default_config = serde_json::to_value(LauncherConfig::default()).map_err(|e| {
            OrcsError::Config(format!("Failed to serialize default LauncherConfig: {}", e))
        })?;

        let strategy = FileStorageStrategy::new()
            .with_format(FormatStrategy::Json)
            .with_load_behavior(LoadBehavior::SaveIfMissing)
            .with_default_value(default_config);

        // Create FileStorage (automatically loads or creates with default)
        let storage = FileStorage::new(file_path, migrator, strategy)?;
        let storage = Arc::new(Mutex::new(storage));

        // Load initial config from storage
        let initial_config = {
            let storage_lock = storage.lock().await;
            let configs: Vec<LauncherConfig> = storage_lock.query("launcher_config")?;
            configs.into_iter().next().unwrap_or_default()
        };

        Ok(Self {
            config: Arc::new(Mutex::new(initial_config)),
            storage,
        })
    }

    /// Internal helper to save the current cached config to storage.
    async fn persist_config(&self, config: LauncherConfig) -> Result<()> {
        // Update in-memory cache first
        {
            let mut config_lock = self.config.lock().await;
            *config_lock = config.clone();
        }

        // Save to file storage in blocking context
        let storage = self.storage.clone();
        let config_for_save = config;
        tokio::task::spawn_blocking(move || {
            let mut storage = storage.blocking_lock();
            storage
                .update_and_save("launcher_config", vec![config_for_save])
                .map_err(|e| OrcsError::internal(format!("Failed to save launcher_config: {}", e)))
        })
        .await
        .map_err(|e| OrcsError::internal(format!("Failed to join task: {}", e)))??;

        Ok(())
    }
}

#[async_trait::async_trait]
impl LauncherConfigRepository for LauncherConfigService {
    async fn get_config(&self) -> Result<LauncherConfig> {
        Ok(self.config.lock().await.clone())
    }

    async fn save_config(&self, config: &LauncherConfig) -> Result<()> {
        self.persist_config(config.clone()).await
    }

    async fn get_slot(&self, slot_id: &str) -> Result<Option<LauncherSlot>> {
        let config = self.config.lock().await;
        Ok(config.get_slot(slot_id).cloned())
    }

    async fn update_slot(&self, slot: LauncherSlot) -> Result<()> {
        let mut config = self.config.lock().await.clone();
        config.set_slot(slot);
        self.persist_config(config).await
    }

    async fn remove_slot(&self, slot_id: &str) -> Result<()> {
        let mut config = self.config.lock().await.clone();
        config.remove_slot(slot_id);
        self.persist_config(config).await
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use tempfile::TempDir;

    #[tokio::test]
    async fn test_launcher_config_service_creation() {
        let temp_dir = TempDir::new().unwrap();
        let service = LauncherConfigService::with_base_dir(Some(temp_dir.path()))
            .await
            .unwrap();

        let config = service.get_config().await.unwrap();
        // Should have default slots
        assert_eq!(config.slots.len(), 5);
        assert_eq!(config.max_visible_slots, 5);
    }

    #[tokio::test]
    async fn test_save_and_load_config() {
        let temp_dir = TempDir::new().unwrap();
        let service = LauncherConfigService::with_base_dir(Some(temp_dir.path()))
            .await
            .unwrap();

        // Modify and save config
        let mut config = service.get_config().await.unwrap();
        config.max_visible_slots = 3;
        config.global_shortcut = Some("Cmd+Shift+L".to_string());
        service.save_config(&config).await.unwrap();

        // Create new service instance to verify persistence
        let service2 = LauncherConfigService::with_base_dir(Some(temp_dir.path()))
            .await
            .unwrap();
        let loaded_config = service2.get_config().await.unwrap();

        assert_eq!(loaded_config.max_visible_slots, 3);
        assert_eq!(
            loaded_config.global_shortcut,
            Some("Cmd+Shift+L".to_string())
        );
    }

    #[tokio::test]
    async fn test_get_slot() {
        let temp_dir = TempDir::new().unwrap();
        let service = LauncherConfigService::with_base_dir(Some(temp_dir.path()))
            .await
            .unwrap();

        // Default config has slot "1"
        let slot = service.get_slot("1").await.unwrap();
        assert!(slot.is_some());
        assert_eq!(slot.unwrap().slash_command_name, "review");

        // Non-existent slot
        let slot = service.get_slot("non-existent").await.unwrap();
        assert!(slot.is_none());
    }

    #[tokio::test]
    async fn test_update_slot() {
        let temp_dir = TempDir::new().unwrap();
        let service = LauncherConfigService::with_base_dir(Some(temp_dir.path()))
            .await
            .unwrap();

        // Update existing slot
        let new_slot = LauncherSlot::new("1", "custom-command");
        service.update_slot(new_slot).await.unwrap();

        let slot = service.get_slot("1").await.unwrap().unwrap();
        assert_eq!(slot.slash_command_name, "custom-command");
    }

    #[tokio::test]
    async fn test_remove_slot() {
        let temp_dir = TempDir::new().unwrap();
        let service = LauncherConfigService::with_base_dir(Some(temp_dir.path()))
            .await
            .unwrap();

        // Remove slot
        service.remove_slot("1").await.unwrap();

        let slot = service.get_slot("1").await.unwrap();
        assert!(slot.is_none());

        let config = service.get_config().await.unwrap();
        assert_eq!(config.slots.len(), 4); // Was 5, now 4
    }
}
