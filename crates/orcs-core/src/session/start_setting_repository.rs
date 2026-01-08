//! Start session setting repository trait.
//!
//! Defines the interface for start session setting persistence operations.

use super::start_setting::StartSessionSetting;
use crate::error::Result;

/// An abstract repository for managing start session setting persistence.
///
/// This trait defines the contract for persisting and retrieving start session settings,
/// decoupling the application's core logic from the specific storage mechanism.
///
/// # Implementation Notes
///
/// Implementations should handle:
/// - Schema versioning and migrations
/// - UUID validation
/// - Concurrent access if needed
/// - System settings (read-only) vs User settings (read-write)
#[async_trait::async_trait]
pub trait StartSessionSettingRepository: Send + Sync {
    /// Finds a start session setting by its ID.
    ///
    /// # Arguments
    ///
    /// * `setting_id` - The ID of the setting to find
    ///
    /// # Returns
    ///
    /// - `Ok(Some(StartSessionSetting))`: Setting found
    /// - `Ok(None)`: Setting not found
    /// - `Err(OrcsError)`: Error occurred during retrieval
    async fn find_by_id(&self, setting_id: &str) -> Result<Option<StartSessionSetting>>;

    /// Saves a start session setting to storage.
    ///
    /// # Arguments
    ///
    /// * `setting` - The setting to save
    ///
    /// # Returns
    ///
    /// - `Ok(())`: Setting saved successfully
    /// - `Err(OrcsError)`: Error occurred during save
    ///
    /// # Notes
    ///
    /// System settings should not be saved/modified. Implementations should
    /// return an error if attempting to save a System setting.
    async fn save(&self, setting: &StartSessionSetting) -> Result<()>;

    /// Deletes a start session setting from storage.
    ///
    /// # Arguments
    ///
    /// * `setting_id` - The ID of the setting to delete
    ///
    /// # Returns
    ///
    /// - `Ok(())`: Setting deleted successfully (or didn't exist)
    /// - `Err(OrcsError)`: Error occurred during deletion
    ///
    /// # Notes
    ///
    /// System settings should not be deleted. Implementations should
    /// return an error if attempting to delete a System setting.
    async fn delete(&self, setting_id: &str) -> Result<()>;

    /// Retrieves all start session settings from storage.
    ///
    /// This includes both system-provided default settings and user-created
    /// custom settings.
    ///
    /// # Returns
    ///
    /// - `Ok(Vec<StartSessionSetting>)`: All stored settings
    /// - `Err(OrcsError)`: Error if retrieval fails
    async fn get_all(&self) -> Result<Vec<StartSessionSetting>>;
}
