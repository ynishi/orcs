//! ORCS Web API Server
//!
//! Shuttle + Axum based HTTP API for ORCS (Orchestrated Reasoning & Collaboration System).
//!
//! ## Architecture
//!
//! - Authentication: Supabase Auth (JWT via HS256)
//! - Database: Supabase PostgreSQL (via service role key)
//! - Deployment: Shuttle.rs
//!
//! ## Endpoints
//!
//! ### Public
//! - `GET /health` - Health check
//! - `GET /version` - API version
//!
//! ### Protected (requires JWT)
//! - `GET /api/me` - Current user info
//! - `GET /api/sessions` - List sessions
//! - `POST /api/sessions` - Create session
//! - `GET /api/sessions/:id` - Get session
//! - `DELETE /api/sessions/:id` - Delete session
//! - `POST /api/sessions/:id/input` - Send input
//! - `GET /api/workspaces` - List workspaces
//! - `POST /api/workspaces` - Create workspace
//! - `GET /api/workspaces/:id` - Get workspace
//! - `GET /api/personas` - List personas
//! - `GET /api/personas/:id` - Get persona
//! - `WS /api/ws/dialogue/:session_id` - Real-time dialogue streaming

pub mod auth;
pub mod error;
pub mod routes;
pub mod ws;

use std::sync::Arc;

use axum::{
    routing::get,
    response::IntoResponse,
    http::StatusCode,
    Json, Router,
};
use serde_json::json;
use shuttle_axum::ShuttleAxum;
use tower_http::cors::{Any, CorsLayer};
use tower_http::trace::TraceLayer;

use auth::{AuthUser, JwtConfig, JwtState};
use ws::EventBus;

/// Application state
#[derive(Clone)]
pub struct AppState {
    /// JWT configuration for token validation
    pub jwt: JwtState,
    /// Event bus for WebSocket pub/sub
    pub event_bus: EventBus,
    // TODO: Add repositories and services
    // pub session_repository: Arc<dyn SessionRepository>,
    // pub persona_repository: Arc<dyn PersonaRepository>,
    // pub workspace_repository: Arc<dyn WorkspaceRepository>,
}

// Implement FromRef for JwtState extraction
impl axum::extract::FromRef<AppState> for JwtState {
    fn from_ref(state: &AppState) -> Self {
        state.jwt.clone()
    }
}

/// Health check endpoint (public)
async fn health() -> impl IntoResponse {
    (StatusCode::OK, "OK")
}

/// API version info (public)
async fn version() -> impl IntoResponse {
    Json(json!({
        "name": "orcs-api",
        "version": env!("CARGO_PKG_VERSION"),
        "status": "ok",
        "endpoints": {
            "sessions": "/api/sessions",
            "workspaces": "/api/workspaces",
            "personas": "/api/personas",
            "websocket": "/api/ws/dialogue/:session_id"
        }
    }))
}

/// Current user info (protected)
async fn me(user: AuthUser) -> impl IntoResponse {
    Json(json!({
        "id": user.id,
        "email": user.email,
        "role": user.claims.role,
    }))
}

/// Build the public router (no auth required)
fn public_router() -> Router<AppState> {
    Router::new()
        .route("/health", get(health))
        .route("/version", get(version))
}

/// Build the protected API router (auth required)
fn protected_api_router() -> Router<AppState> {
    Router::new()
        .route("/me", get(me))
        .nest("/sessions", routes::sessions::router())
        .nest("/workspaces", routes::workspaces::router())
        .nest("/personas", routes::personas::router())
        // WebSocket endpoint
        .route("/ws/dialogue/:session_id", get(ws::ws_dialogue_handler))
}

/// Build the complete application router
fn app_router(state: AppState) -> Router {
    Router::new()
        .merge(public_router())
        .nest("/api", protected_api_router())
        .with_state(state)
}

#[shuttle_runtime::main]
async fn main(
    #[shuttle_runtime::Secrets] secrets: shuttle_runtime::SecretStore,
) -> ShuttleAxum {
    // Initialize tracing
    tracing::info!("Starting ORCS API server...");

    // Load JWT configuration from secrets
    let jwt_secret = secrets
        .get("SUPABASE_JWT_SECRET")
        .unwrap_or_else(|| "development-secret-key-min-32-chars!!".to_string());
    let project_ref = secrets
        .get("SUPABASE_PROJECT_REF")
        .unwrap_or_else(|| "localhost".to_string());

    tracing::info!("Configured for Supabase project: {}", project_ref);

    let jwt_config = JwtConfig::new(jwt_secret, project_ref);

    // Build application state
    let state = AppState {
        jwt: JwtState(Arc::new(jwt_config)),
        event_bus: EventBus::new(),
    };

    // CORS configuration
    let cors = CorsLayer::new()
        .allow_origin(Any)
        .allow_methods(Any)
        .allow_headers(Any);

    // Build the application
    let app = app_router(state)
        .layer(cors)
        .layer(TraceLayer::new_for_http());

    tracing::info!("ORCS API server ready");

    Ok(app.into())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_jwt_config_creation() {
        let config = JwtConfig::new("secret", "my-project");
        assert_eq!(config.audience, "authenticated");
        assert_eq!(config.issuer, "https://my-project.supabase.co/auth/v1");
    }

    #[test]
    fn test_app_state_clone() {
        let jwt_config = JwtConfig::new("secret", "test");
        let state = AppState {
            jwt: JwtState(Arc::new(jwt_config)),
            event_bus: EventBus::new(),
        };
        let _cloned = state.clone();
    }
}
