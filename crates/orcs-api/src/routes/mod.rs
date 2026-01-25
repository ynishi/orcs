//! API Routes
//!
//! Organized by resource:
//! - `/api/sessions` - Session management
//! - `/api/workspaces` - Workspace management
//! - `/api/personas` - Persona management

pub mod personas;
pub mod sessions;
pub mod workspaces;

use axum::Router;
use crate::AppState;

/// Build the complete API router
pub fn api_router() -> Router<AppState> {
    Router::new()
        .nest("/sessions", sessions::router())
        .nest("/workspaces", workspaces::router())
        .nest("/personas", personas::router())
}
