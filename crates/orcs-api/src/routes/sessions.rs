//! Sessions API
//!
//! Endpoints:
//! - `GET /api/sessions` - List user's sessions
//! - `POST /api/sessions` - Create a new session
//! - `GET /api/sessions/:id` - Get session details
//! - `DELETE /api/sessions/:id` - Delete a session
//! - `POST /api/sessions/:id/input` - Send input to session

use axum::{
    extract::{Path, State},
    routing::{get, post},
    Json, Router,
};
use serde::{Deserialize, Serialize};

use crate::{auth::AuthUser, error::{ApiError, ApiResult}, AppState};

/// Session summary for list view
#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct SessionSummary {
    pub id: String,
    pub title: String,
    pub workspace_id: Option<String>,
    pub created_at: String,
    pub updated_at: String,
    pub is_favorite: bool,
    pub is_archived: bool,
}

/// Full session details
#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct SessionDetail {
    pub id: String,
    pub title: String,
    pub workspace_id: Option<String>,
    pub created_at: String,
    pub updated_at: String,
    pub is_favorite: bool,
    pub is_archived: bool,
    pub participants: Vec<String>,
    pub message_count: usize,
}

/// Request to create a new session
#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct CreateSessionRequest {
    pub workspace_id: Option<String>,
    pub title: Option<String>,
}

/// Request to send input to a session
#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SessionInputRequest {
    pub content: String,
    #[serde(default)]
    pub attachments: Vec<String>,
}

/// Response for session input
#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct SessionInputResponse {
    pub session_id: String,
    pub message_id: String,
    pub status: String,
}

/// List all sessions for the authenticated user
async fn list_sessions(
    user: AuthUser,
    State(_state): State<AppState>,
) -> ApiResult<Json<Vec<SessionSummary>>> {
    // TODO: Implement with actual repository
    // For now, return empty list
    tracing::info!("list_sessions called for user: {}", user.id);

    Ok(Json(vec![]))
}

/// Create a new session
async fn create_session(
    user: AuthUser,
    State(_state): State<AppState>,
    Json(req): Json<CreateSessionRequest>,
) -> ApiResult<Json<SessionDetail>> {
    tracing::info!("create_session called for user: {}, workspace: {:?}", user.id, req.workspace_id);

    // TODO: Implement with actual repository
    let session = SessionDetail {
        id: uuid::Uuid::new_v4().to_string(),
        title: req.title.unwrap_or_else(|| "New Session".to_string()),
        workspace_id: req.workspace_id,
        created_at: chrono::Utc::now().to_rfc3339(),
        updated_at: chrono::Utc::now().to_rfc3339(),
        is_favorite: false,
        is_archived: false,
        participants: vec![],
        message_count: 0,
    };

    Ok(Json(session))
}

/// Get session details
async fn get_session(
    user: AuthUser,
    State(_state): State<AppState>,
    Path(session_id): Path<String>,
) -> ApiResult<Json<SessionDetail>> {
    tracing::info!("get_session called for user: {}, session: {}", user.id, session_id);

    // TODO: Implement with actual repository
    Err(ApiError::NotFound(format!("Session {} not found", session_id)))
}

/// Delete a session
async fn delete_session(
    user: AuthUser,
    State(_state): State<AppState>,
    Path(session_id): Path<String>,
) -> ApiResult<Json<serde_json::Value>> {
    tracing::info!("delete_session called for user: {}, session: {}", user.id, session_id);

    // TODO: Implement with actual repository
    Ok(Json(serde_json::json!({
        "deleted": true,
        "id": session_id
    })))
}

/// Send input to a session (non-streaming)
async fn session_input(
    user: AuthUser,
    State(_state): State<AppState>,
    Path(session_id): Path<String>,
    Json(req): Json<SessionInputRequest>,
) -> ApiResult<Json<SessionInputResponse>> {
    tracing::info!(
        "session_input called for user: {}, session: {}, content_len: {}",
        user.id, session_id, req.content.len()
    );

    // TODO: Implement with InteractionManager
    // For real-time streaming, use WebSocket instead

    Ok(Json(SessionInputResponse {
        session_id,
        message_id: uuid::Uuid::new_v4().to_string(),
        status: "queued".to_string(),
    }))
}

/// Build the sessions router
pub fn router() -> Router<AppState> {
    Router::new()
        .route("/", get(list_sessions).post(create_session))
        .route("/:id", get(get_session).delete(delete_session))
        .route("/:id/input", post(session_input))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_session_summary_serialization() {
        let summary = SessionSummary {
            id: "test-id".to_string(),
            title: "Test Session".to_string(),
            workspace_id: Some("ws-1".to_string()),
            created_at: "2024-01-01T00:00:00Z".to_string(),
            updated_at: "2024-01-01T00:00:00Z".to_string(),
            is_favorite: false,
            is_archived: false,
        };

        let json = serde_json::to_string(&summary).unwrap();
        assert!(json.contains("testId") == false); // camelCase
        assert!(json.contains("workspaceId"));
    }
}
