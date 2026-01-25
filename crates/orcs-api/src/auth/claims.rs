//! JWT Claims for Supabase Auth
//!
//! Supabase Auth tokens contain these standard and custom claims.

use serde::{Deserialize, Serialize};

/// JWT Claims from Supabase Auth
///
/// Example token payload:
/// ```json
/// {
///   "aud": "authenticated",
///   "exp": 1234567890,
///   "iat": 1234567890,
///   "iss": "https://<project>.supabase.co/auth/v1",
///   "sub": "user-uuid",
///   "email": "user@example.com",
///   "role": "authenticated",
///   "app_metadata": { "provider": "google" },
///   "user_metadata": { "name": "User Name" }
/// }
/// ```
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SupabaseClaims {
    /// Audience - typically "authenticated"
    pub aud: String,

    /// Expiration time (Unix timestamp)
    pub exp: i64,

    /// Issued at (Unix timestamp)
    pub iat: i64,

    /// Issuer - Supabase project URL
    pub iss: String,

    /// Subject - User UUID
    pub sub: String,

    /// User email (optional)
    pub email: Option<String>,

    /// User role - typically "authenticated"
    pub role: String,

    /// App metadata (provider info, etc.)
    #[serde(default)]
    pub app_metadata: serde_json::Value,

    /// User metadata (name, avatar, etc.)
    #[serde(default)]
    pub user_metadata: serde_json::Value,
}

impl SupabaseClaims {
    /// Get the user ID (UUID)
    pub fn user_id(&self) -> &str {
        &self.sub
    }

    /// Get the user email if available
    pub fn email(&self) -> Option<&str> {
        self.email.as_deref()
    }

    /// Check if the token is expired
    pub fn is_expired(&self) -> bool {
        let now = chrono::Utc::now().timestamp();
        self.exp < now
    }
}
