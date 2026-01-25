//! Workspaces API
//!
//! Endpoints:
//! - `GET /api/workspaces` - List user's workspaces
//! - `POST /api/workspaces` - Create a new workspace
//! - `GET /api/workspaces/:id` - Get workspace details

use axum::{
    extract::{Path, State},
    routing::get,
    Json, Router,
};
use serde::{Deserialize, Serialize};

use crate::{auth::AuthUser, error::{ApiError, ApiResult}, AppState};

/// Workspace summary for list view
#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct WorkspaceSummary {
    pub id: String,
    pub name: String,
    pub description: Option<String>,
    pub created_at: String,
    pub is_favorite: bool,
    pub session_count: usize,
}

/// Full workspace details
#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct WorkspaceDetail {
    pub id: String,
    pub name: String,
    pub description: Option<String>,
    pub root_path: Option<String>,
    pub created_at: String,
    pub updated_at: String,
    pub is_favorite: bool,
    pub session_count: usize,
    pub file_count: usize,
}

/// Request to create a new workspace
#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct CreateWorkspaceRequest {
    pub name: String,
    pub description: Option<String>,
}

/// List all workspaces for the authenticated user
async fn list_workspaces(
    user: AuthUser,
    State(_state): State<AppState>,
) -> ApiResult<Json<Vec<WorkspaceSummary>>> {
    tracing::info!("list_workspaces called for user: {}", user.id);

    // TODO: Implement with actual repository
    Ok(Json(vec![]))
}

/// Create a new workspace
async fn create_workspace(
    user: AuthUser,
    State(_state): State<AppState>,
    Json(req): Json<CreateWorkspaceRequest>,
) -> ApiResult<Json<WorkspaceDetail>> {
    tracing::info!("create_workspace called for user: {}, name: {}", user.id, req.name);

    // TODO: Implement with actual repository
    let workspace = WorkspaceDetail {
        id: uuid::Uuid::new_v4().to_string(),
        name: req.name,
        description: req.description,
        root_path: None,
        created_at: chrono::Utc::now().to_rfc3339(),
        updated_at: chrono::Utc::now().to_rfc3339(),
        is_favorite: false,
        session_count: 0,
        file_count: 0,
    };

    Ok(Json(workspace))
}

/// Get workspace details
async fn get_workspace(
    user: AuthUser,
    State(_state): State<AppState>,
    Path(workspace_id): Path<String>,
) -> ApiResult<Json<WorkspaceDetail>> {
    tracing::info!("get_workspace called for user: {}, workspace: {}", user.id, workspace_id);

    // TODO: Implement with actual repository
    Err(ApiError::NotFound(format!("Workspace {} not found", workspace_id)))
}

/// Build the workspaces router
pub fn router() -> Router<AppState> {
    Router::new()
        .route("/", get(list_workspaces).post(create_workspace))
        .route("/:id", get(get_workspace))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_workspace_summary_serialization() {
        let summary = WorkspaceSummary {
            id: "ws-1".to_string(),
            name: "My Workspace".to_string(),
            description: Some("Test workspace".to_string()),
            created_at: "2024-01-01T00:00:00Z".to_string(),
            is_favorite: true,
            session_count: 5,
        };

        let json = serde_json::to_string(&summary).unwrap();
        assert!(json.contains("sessionCount"));
        assert!(json.contains("isFavorite"));
    }
}
