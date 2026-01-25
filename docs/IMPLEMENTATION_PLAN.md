# ORCS Web API Implementation Plan

## Overview

Supabase Auth + Shuttle (Axum) による Web API 実装計画。

**Branch**: `feat/web-api`
**Worktree**: `/Users/yutakanishimura/projects/orcs-web-api`

---

## Phase 0: Project Setup

### 0.1 Create orcs-api crate
```
crates/orcs-api/
├── Cargo.toml
└── src/
    ├── main.rs
    └── lib.rs
```

**Dependencies**:
```toml
[dependencies]
# Shuttle
shuttle-axum = "0.57"
shuttle-runtime = "0.57"

# Axum
axum = { version = "0.8", features = ["ws"] }
axum-extra = { version = "0.10", features = ["typed-header"] }
tower = "0.5"
tower-http = { version = "0.6", features = ["cors", "trace"] }

# Auth
axum-jwt-auth = "0.5"
jsonwebtoken = "9"

# Supabase
postgrest = "1.6"

# Async
tokio = { version = "1", features = ["full"] }

# Serde
serde = { version = "1", features = ["derive"] }
serde_json = "1"

# Existing ORCS crates
orcs-core = { path = "../orcs-core" }
orcs-application = { path = "../orcs-application" }
orcs-interaction = { path = "../orcs-interaction" }
```

### 0.2 Add to workspace
```toml
# Cargo.toml (workspace)
members = [
    # ...existing
    "crates/orcs-api",
]
```

### 0.3 Basic Axum server
```rust
// src/main.rs
use axum::{Router, routing::get};
use shuttle_axum::ShuttleAxum;

#[shuttle_runtime::main]
async fn main() -> ShuttleAxum {
    let app = Router::new()
        .route("/health", get(|| async { "OK" }));
    Ok(app.into())
}
```

**Deliverable**: `cargo build -p orcs-api` passes

---

## Phase 1: Authentication

### 1.1 JWT Claims structure
```rust
// src/auth/claims.rs
#[derive(Debug, Deserialize)]
pub struct SupabaseClaims {
    pub sub: String,           // User UUID
    pub email: Option<String>,
    pub role: String,          // "authenticated"
    pub aud: String,
    pub exp: i64,
    pub iat: i64,
    pub app_metadata: Option<serde_json::Value>,
    pub user_metadata: Option<serde_json::Value>,
}
```

### 1.2 JWT Middleware
```rust
// src/auth/middleware.rs
use axum_jwt_auth::{JwtAuth, RemoteJwksDecoder};

pub async fn create_jwt_decoder(supabase_project_ref: &str) -> RemoteJwksDecoder {
    let jwks_url = format!(
        "https://{}.supabase.co/auth/v1/.well-known/jwks.json",
        supabase_project_ref
    );
    RemoteJwksDecoder::new(&jwks_url)
        .with_audience("authenticated")
        .build()
        .await
        .expect("Failed to create JWKS decoder")
}
```

### 1.3 Supabase Client (Service Role)
```rust
// src/supabase/client.rs
use postgrest::Postgrest;

pub struct SupabaseClient {
    pub rest: Postgrest,
}

impl SupabaseClient {
    pub fn new(url: &str, service_role_key: &str) -> Self {
        let rest = Postgrest::new(format!("{}/rest/v1", url))
            .insert_header("apikey", service_role_key)
            .insert_header("Authorization", format!("Bearer {}", service_role_key));
        Self { rest }
    }
}
```

**Deliverable**: Protected route returns 401 without token, 200 with valid Supabase JWT

---

## Phase 2: Core APIs

### 2.1 API State
```rust
// src/state.rs
pub struct ApiState {
    pub supabase: Arc<SupabaseClient>,
    pub session_usecase: Arc<SessionUseCase>,
    pub persona_repository: Arc<dyn PersonaRepository>,
    // ... from orcs-desktop AppState
}
```

### 2.2 Sessions API

| Endpoint | Method | Handler |
|----------|--------|---------|
| `/api/sessions` | GET | list_sessions |
| `/api/sessions` | POST | create_session |
| `/api/sessions/:id` | GET | get_session |
| `/api/sessions/:id` | DELETE | delete_session |
| `/api/sessions/:id/input` | POST | handle_input |

### 2.3 Workspaces API

| Endpoint | Method | Handler |
|----------|--------|---------|
| `/api/workspaces` | GET | list_workspaces |
| `/api/workspaces` | POST | create_workspace |
| `/api/workspaces/:id` | GET | get_workspace |

### 2.4 Personas API

| Endpoint | Method | Handler |
|----------|--------|---------|
| `/api/personas` | GET | get_personas |
| `/api/personas/:id` | GET | get_persona |

**Deliverable**: CRUD operations work via REST API

---

## Phase 3: Real-time Dialogue

### 3.1 WebSocket Handler
```rust
// src/ws/dialogue.rs
pub async fn ws_dialogue_handler(
    ws: WebSocketUpgrade,
    State(state): State<ApiState>,
    Path(session_id): Path<String>,
    JwtAuth(claims): JwtAuth<SupabaseClaims>,
) -> impl IntoResponse {
    ws.on_upgrade(move |socket| {
        handle_dialogue(socket, state, session_id, claims.sub)
    })
}
```

### 3.2 Event Bus
```rust
// src/events/bus.rs
pub struct EventBus {
    sessions: DashMap<String, broadcast::Sender<DialogueEvent>>,
}

impl EventBus {
    pub fn subscribe(&self, session_id: &str) -> broadcast::Receiver<DialogueEvent> {
        // ...
    }

    pub fn publish(&self, session_id: &str, event: DialogueEvent) {
        // ...
    }
}
```

### 3.3 Streaming Protocol
```json
// Client → Server
{ "type": "input", "content": "Hello", "attachments": [] }

// Server → Client
{ "type": "chunk", "author": "Mai", "content": "Hi there..." }
{ "type": "final" }
{ "type": "error", "message": "..." }
```

**Deliverable**: WebSocket dialogue works end-to-end

---

## Phase 4: Shuttle Deployment

### 4.1 Secrets Configuration
```toml
# Secrets.toml
SUPABASE_URL = "https://xxx.supabase.co"
SUPABASE_SERVICE_ROLE_KEY = "eyJ..."
SUPABASE_PROJECT_REF = "xxx"
```

### 4.2 Shuttle Runtime Integration
```rust
#[shuttle_runtime::main]
async fn main(
    #[shuttle_runtime::Secrets] secrets: shuttle_runtime::SecretStore,
) -> ShuttleAxum {
    let supabase_url = secrets.get("SUPABASE_URL").unwrap();
    let service_key = secrets.get("SUPABASE_SERVICE_ROLE_KEY").unwrap();
    let project_ref = secrets.get("SUPABASE_PROJECT_REF").unwrap();

    // Initialize state with secrets
    // ...
}
```

### 4.3 CORS Configuration
```rust
let cors = CorsLayer::new()
    .allow_origin(Any)  // Or specific origins
    .allow_methods([Method::GET, Method::POST, Method::PUT, Method::DELETE])
    .allow_headers(Any);
```

**Deliverable**: `shuttle deploy` succeeds, API accessible at `*.shuttle.app`

---

## Phase 5: Database Migration (Optional)

### 5.1 Supabase Schema
```sql
-- sessions table
CREATE TABLE sessions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id),
    workspace_id UUID,
    title TEXT NOT NULL,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now(),
    data JSONB NOT NULL  -- Session state
);

-- Enable RLS
ALTER TABLE sessions ENABLE ROW LEVEL SECURITY;

-- Policy: users can only access their own sessions
CREATE POLICY "Users can access own sessions"
    ON sessions FOR ALL
    USING (auth.uid() = user_id);
```

### 5.2 Repository Abstraction
```rust
// New trait for storage backend
#[async_trait]
pub trait SessionStorage {
    async fn get(&self, user_id: &str, session_id: &str) -> Result<Session>;
    async fn list(&self, user_id: &str) -> Result<Vec<Session>>;
    async fn save(&self, session: &Session) -> Result<()>;
    async fn delete(&self, user_id: &str, session_id: &str) -> Result<()>;
}

// Implementations
pub struct FileSessionStorage { /* existing */ }
pub struct SupabaseSessionStorage { /* new */ }
```

---

## Task Checklist

### Phase 0: Setup
- [ ] Create `crates/orcs-api` directory structure
- [ ] Add Cargo.toml with dependencies
- [ ] Add to workspace members
- [ ] Implement basic health check endpoint
- [ ] Verify `cargo build -p orcs-api`

### Phase 1: Auth
- [ ] Define SupabaseClaims struct
- [ ] Implement JWT middleware with axum-jwt-auth
- [ ] Create SupabaseClient for service role access
- [ ] Add protected route test endpoint

### Phase 2: APIs
- [ ] Implement ApiState
- [ ] Sessions API (5 endpoints)
- [ ] Workspaces API (3 endpoints)
- [ ] Personas API (2 endpoints)
- [ ] Error handling (ApiError type)

### Phase 3: WebSocket
- [ ] WebSocket upgrade handler
- [ ] EventBus for session events
- [ ] DialogueEvent serialization
- [ ] Integration with InteractionManager

### Phase 4: Deploy
- [ ] Secrets.toml configuration
- [ ] Shuttle runtime integration
- [ ] CORS configuration
- [ ] Test deployment to shuttle.app

---

## Notes

- **File-based storage**: Keep for MVP, add Supabase later
- **CLI backends**: ClaudeCli, GeminiCli, CodexCli are Desktop-only
- **API backends**: ClaudeApi, GeminiApi, OpenAiApi, KaibaApi work on Web
- **Kaiba RAG**: Already API-based, no changes needed
