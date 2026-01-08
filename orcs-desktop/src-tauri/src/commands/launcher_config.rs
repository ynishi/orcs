//! Tauri commands for LauncherConfig management.

use orcs_core::launcher::{LauncherConfig, LauncherSlot};
use orcs_infrastructure::LauncherConfigRepository;
use tauri::State;

use crate::app::AppState;

/// Gets the current launcher config
#[tauri::command]
pub async fn get_launcher_config(state: State<'_, AppState>) -> Result<LauncherConfig, String> {
    state
        .launcher_config_service
        .get_config()
        .await
        .map_err(|e| e.to_string())
}

/// Saves the entire launcher config
#[tauri::command]
pub async fn save_launcher_config(
    config: LauncherConfig,
    state: State<'_, AppState>,
) -> Result<(), String> {
    state
        .launcher_config_service
        .save_config(&config)
        .await
        .map_err(|e| e.to_string())
}

/// Gets a specific launcher slot by ID
#[tauri::command]
pub async fn get_launcher_slot(
    slot_id: String,
    state: State<'_, AppState>,
) -> Result<Option<LauncherSlot>, String> {
    state
        .launcher_config_service
        .get_slot(&slot_id)
        .await
        .map_err(|e| e.to_string())
}

/// Updates a specific launcher slot
#[tauri::command]
pub async fn update_launcher_slot(
    slot: LauncherSlot,
    state: State<'_, AppState>,
) -> Result<(), String> {
    state
        .launcher_config_service
        .update_slot(slot)
        .await
        .map_err(|e| e.to_string())
}

/// Removes a launcher slot by ID
#[tauri::command]
pub async fn remove_launcher_slot(
    slot_id: String,
    state: State<'_, AppState>,
) -> Result<(), String> {
    state
        .launcher_config_service
        .remove_slot(&slot_id)
        .await
        .map_err(|e| e.to_string())
}
