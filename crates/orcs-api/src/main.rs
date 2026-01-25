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
//! - `GET /health` - Health check (public)
//! - `GET /version` - API version (public)
//! - `GET /api/me` - Current user info (protected)
//! - `GET /api/sessions` - List sessions (protected)
//! - `WS /api/ws/dialogue/:session_id` - Real-time dialogue (protected)

pub mod auth;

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

/// Application state
#[derive(Clone)]
pub struct AppState {
    /// JWT configuration for token validation
    pub jwt: JwtState,
}

// Implement FromRequestParts for JwtState via AppState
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
        "status": "ok"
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
fn api_router() -> Router<AppState> {
    Router::new()
        .route("/me", get(me))
    // TODO: Add more protected routes
    // .nest("/sessions", sessions::router())
    // .nest("/workspaces", workspaces::router())
    // .nest("/personas", personas::router())
}

/// Build the complete application router
fn app_router(state: AppState) -> Router {
    Router::new()
        .merge(public_router())
        .nest("/api", api_router())
        .with_state(state)
}

#[shuttle_runtime::main]
async fn main(
    #[shuttle_runtime::Secrets] secrets: shuttle_runtime::SecretStore,
) -> ShuttleAxum {
    // Load JWT configuration from secrets
    let jwt_secret = secrets
        .get("SUPABASE_JWT_SECRET")
        .unwrap_or_else(|| "development-secret-key-min-32-chars!!".to_string());
    let project_ref = secrets
        .get("SUPABASE_PROJECT_REF")
        .unwrap_or_else(|| "localhost".to_string());

    let jwt_config = JwtConfig::new(jwt_secret, project_ref);

    // Build application state
    let state = AppState {
        jwt: JwtState(Arc::new(jwt_config)),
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
}
