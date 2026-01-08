//! Tauri commands for StartSessionSetting management.

use orcs_core::session::StartSessionSetting;
use tauri::State;

use crate::app::AppState;

/// Gets all start session settings (system + user)
#[tauri::command]
pub async fn list_start_session_settings(
    state: State<'_, AppState>,
) -> Result<Vec<StartSessionSetting>, String> {
    state
        .start_session_setting_repository
        .get_all()
        .await
        .map_err(|e| e.to_string())
}

/// Gets a specific start session setting by ID
#[tauri::command]
pub async fn get_start_session_setting(
    setting_id: String,
    state: State<'_, AppState>,
) -> Result<Option<StartSessionSetting>, String> {
    state
        .start_session_setting_repository
        .find_by_id(&setting_id)
        .await
        .map_err(|e| e.to_string())
}

/// Saves a user start session setting (create or update)
#[tauri::command]
pub async fn save_start_session_setting(
    setting: StartSessionSetting,
    state: State<'_, AppState>,
) -> Result<(), String> {
    state
        .start_session_setting_repository
        .save(&setting)
        .await
        .map_err(|e| e.to_string())
}

/// Deletes a user start session setting by ID
#[tauri::command]
pub async fn delete_start_session_setting(
    setting_id: String,
    state: State<'_, AppState>,
) -> Result<(), String> {
    state
        .start_session_setting_repository
        .delete(&setting_id)
        .await
        .map_err(|e| e.to_string())
}
