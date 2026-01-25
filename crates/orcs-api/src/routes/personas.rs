//! Personas API
//!
//! Endpoints:
//! - `GET /api/personas` - List available personas
//! - `GET /api/personas/:id` - Get persona details

use axum::{
    extract::{Path, State},
    routing::get,
    Json, Router,
};
use serde::Serialize;

use crate::{auth::AuthUser, error::{ApiError, ApiResult}, AppState};

/// Persona summary for list view
#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct PersonaSummary {
    pub id: String,
    pub name: String,
    pub role: String,
    pub icon: String,
    pub base_color: String,
    pub is_builtin: bool,
}

/// Full persona details
#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct PersonaDetail {
    pub id: String,
    pub name: String,
    pub role: String,
    pub background: String,
    pub communication_style: String,
    pub icon: String,
    pub base_color: String,
    pub backend: String,
    pub is_builtin: bool,
    pub is_web_compatible: bool,
}

/// List all available personas
async fn list_personas(
    user: AuthUser,
    State(_state): State<AppState>,
) -> ApiResult<Json<Vec<PersonaSummary>>> {
    tracing::info!("list_personas called for user: {}", user.id);

    // TODO: Implement with actual repository
    // For now, return some default personas

    let personas = vec![
        PersonaSummary {
            id: "mai".to_string(),
            name: "Mai".to_string(),
            role: "Senior Software Engineer".to_string(),
            icon: "🤖".to_string(),
            base_color: "#3b82f6".to_string(),
            is_builtin: true,
        },
        PersonaSummary {
            id: "alex".to_string(),
            name: "Alex".to_string(),
            role: "Technical Architect".to_string(),
            icon: "🏗️".to_string(),
            base_color: "#10b981".to_string(),
            is_builtin: true,
        },
        PersonaSummary {
            id: "sam".to_string(),
            name: "Sam".to_string(),
            role: "Product Manager".to_string(),
            icon: "📊".to_string(),
            base_color: "#f59e0b".to_string(),
            is_builtin: true,
        },
    ];

    Ok(Json(personas))
}

/// Get persona details
async fn get_persona(
    user: AuthUser,
    State(_state): State<AppState>,
    Path(persona_id): Path<String>,
) -> ApiResult<Json<PersonaDetail>> {
    tracing::info!("get_persona called for user: {}, persona: {}", user.id, persona_id);

    // TODO: Implement with actual repository
    // Check if web-compatible backend

    match persona_id.as_str() {
        "mai" => Ok(Json(PersonaDetail {
            id: "mai".to_string(),
            name: "Mai".to_string(),
            role: "Senior Software Engineer".to_string(),
            background: "10+ years of experience in distributed systems and API design".to_string(),
            communication_style: "Clear, concise, and technically precise".to_string(),
            icon: "🤖".to_string(),
            base_color: "#3b82f6".to_string(),
            backend: "claude_api".to_string(),
            is_builtin: true,
            is_web_compatible: true,
        })),
        _ => Err(ApiError::NotFound(format!("Persona {} not found", persona_id))),
    }
}

/// Build the personas router
pub fn router() -> Router<AppState> {
    Router::new()
        .route("/", get(list_personas))
        .route("/:id", get(get_persona))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_persona_summary_serialization() {
        let summary = PersonaSummary {
            id: "mai".to_string(),
            name: "Mai".to_string(),
            role: "Engineer".to_string(),
            icon: "🤖".to_string(),
            base_color: "#3b82f6".to_string(),
            is_builtin: true,
        };

        let json = serde_json::to_string(&summary).unwrap();
        assert!(json.contains("isBuiltin"));
        assert!(json.contains("baseColor"));
    }

    #[test]
    fn test_persona_detail_web_compatible() {
        let detail = PersonaDetail {
            id: "mai".to_string(),
            name: "Mai".to_string(),
            role: "Engineer".to_string(),
            background: "Expert".to_string(),
            communication_style: "Clear".to_string(),
            icon: "🤖".to_string(),
            base_color: "#3b82f6".to_string(),
            backend: "claude_api".to_string(),
            is_builtin: true,
            is_web_compatible: true,
        };

        // claude_api is web compatible
        assert!(detail.is_web_compatible);
    }
}
