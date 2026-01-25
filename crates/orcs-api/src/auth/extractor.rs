//! JWT Authentication Extractor for Axum
//!
//! Provides `AuthUser` extractor that validates Supabase JWT tokens.

use axum::{
    extract::{FromRef, FromRequestParts},
    http::{header::AUTHORIZATION, request::Parts, StatusCode},
    response::{IntoResponse, Response},
    Json,
};
use jsonwebtoken::{decode, DecodingKey, Validation, Algorithm};
use serde_json::json;
use std::sync::Arc;

use super::claims::SupabaseClaims;

/// JWT configuration for token validation
#[derive(Clone)]
pub struct JwtConfig {
    /// Supabase JWT secret (from project settings)
    pub jwt_secret: String,
    /// Expected audience (typically "authenticated")
    pub audience: String,
    /// Expected issuer (Supabase project URL)
    pub issuer: String,
}

impl JwtConfig {
    /// Create a new JWT config from Supabase project settings
    pub fn new(jwt_secret: impl Into<String>, project_ref: impl AsRef<str>) -> Self {
        let project_ref = project_ref.as_ref();
        Self {
            jwt_secret: jwt_secret.into(),
            audience: "authenticated".to_string(),
            issuer: format!("https://{}.supabase.co/auth/v1", project_ref),
        }
    }

    /// Create from environment variables
    ///
    /// Expects:
    /// - `SUPABASE_JWT_SECRET`
    /// - `SUPABASE_PROJECT_REF`
    pub fn from_env() -> Result<Self, std::env::VarError> {
        let jwt_secret = std::env::var("SUPABASE_JWT_SECRET")?;
        let project_ref = std::env::var("SUPABASE_PROJECT_REF")?;
        Ok(Self::new(jwt_secret, project_ref))
    }

    /// Validate a JWT token and extract claims
    pub fn validate_token(&self, token: &str) -> Result<SupabaseClaims, AuthError> {
        let mut validation = Validation::new(Algorithm::HS256);
        validation.set_audience(&[&self.audience]);
        validation.set_issuer(&[&self.issuer]);

        let key = DecodingKey::from_secret(self.jwt_secret.as_bytes());

        let token_data = decode::<SupabaseClaims>(token, &key, &validation)
            .map_err(|e| AuthError::InvalidToken(e.to_string()))?;

        Ok(token_data.claims)
    }
}

/// Authenticated user extracted from JWT
#[derive(Debug, Clone)]
pub struct AuthUser {
    /// User UUID from Supabase
    pub id: String,
    /// User email (if available)
    pub email: Option<String>,
    /// Full claims (for additional metadata)
    pub claims: SupabaseClaims,
}

impl AuthUser {
    fn from_claims(claims: SupabaseClaims) -> Self {
        Self {
            id: claims.sub.clone(),
            email: claims.email.clone(),
            claims,
        }
    }
}

/// Authentication errors
#[derive(Debug)]
pub enum AuthError {
    /// Missing Authorization header
    MissingToken,
    /// Invalid token format (not Bearer)
    InvalidFormat,
    /// Token validation failed
    InvalidToken(String),
}

impl IntoResponse for AuthError {
    fn into_response(self) -> Response {
        let (status, message) = match self {
            AuthError::MissingToken => (
                StatusCode::UNAUTHORIZED,
                "Missing Authorization header",
            ),
            AuthError::InvalidFormat => (
                StatusCode::UNAUTHORIZED,
                "Invalid Authorization header format. Expected: Bearer <token>",
            ),
            AuthError::InvalidToken(_) => (
                StatusCode::UNAUTHORIZED,
                "Invalid or expired token",
            ),
        };

        let body = Json(json!({
            "error": message,
            "code": status.as_u16(),
        }));

        (status, body).into_response()
    }
}

/// State wrapper for JWT config
#[derive(Clone)]
pub struct JwtState(pub Arc<JwtConfig>);

impl<S> FromRequestParts<S> for AuthUser
where
    S: Send + Sync,
    JwtState: FromRef<S>,
{
    type Rejection = AuthError;

    async fn from_request_parts(parts: &mut Parts, state: &S) -> Result<Self, Self::Rejection> {
        // Extract JWT config from state
        let jwt_state = JwtState::from_ref(state);

        // Get Authorization header
        let auth_header = parts
            .headers
            .get(AUTHORIZATION)
            .ok_or(AuthError::MissingToken)?
            .to_str()
            .map_err(|_| AuthError::InvalidFormat)?;

        // Extract Bearer token
        let token = auth_header
            .strip_prefix("Bearer ")
            .ok_or(AuthError::InvalidFormat)?;

        // Validate token
        let claims = jwt_state.0.validate_token(token)?;

        Ok(AuthUser::from_claims(claims))
    }
}
