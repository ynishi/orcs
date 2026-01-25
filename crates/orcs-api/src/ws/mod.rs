//! WebSocket Module for Real-time Dialogue
//!
//! Provides WebSocket endpoints for streaming dialogue responses.
//!
//! ## Protocol
//!
//! ### Client → Server (ClientEvent)
//! ```json
//! {"type": "input", "content": "Hello", "attachments": []}
//! {"type": "cancel"}
//! {"type": "ping"}
//! ```
//!
//! ### Server → Client (ServerEvent)
//! ```json
//! {"type": "connected", "session_id": "...", "user_id": "..."}
//! {"type": "chunk", "author": "Mai", "author_id": "mai-001", "content": "Hello"}
//! {"type": "message_complete", "author": "Mai", "message_id": "...", "full_content": "..."}
//! {"type": "turn_complete", "turn_id": "..."}
//! {"type": "error", "code": "...", "message": "..."}
//! {"type": "pong"}
//! ```

mod bus;
mod events;
mod handler;

pub use bus::EventBus;
pub use events::{ClientEvent, ServerEvent};
pub use handler::ws_dialogue_handler;
