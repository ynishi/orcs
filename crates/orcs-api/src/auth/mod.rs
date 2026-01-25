//! Authentication module for ORCS API
//!
//! Provides Supabase JWT authentication using the extractor pattern.
//!
//! ## Usage
//!
//! ```rust,ignore
//! use orcs_api::auth::{AuthUser, JwtConfig, JwtState};
//!
//! // Setup
//! let jwt_config = JwtConfig::new("secret", "project-ref");
//! let app = Router::new()
//!     .route("/protected", get(protected_handler))
//!     .with_state(JwtState(Arc::new(jwt_config)));
//!
//! // In handler
//! async fn protected_handler(user: AuthUser) -> impl IntoResponse {
//!     format!("Hello, user {}", user.id)
//! }
//! ```

mod claims;
mod extractor;

pub use claims::SupabaseClaims;
pub use extractor::{AuthError, AuthUser, JwtConfig, JwtState};
