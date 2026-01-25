//! WebSocket Event Types
//!
//! Events sent between client and server over WebSocket.

use serde::{Deserialize, Serialize};

/// Events sent from client to server
#[derive(Debug, Clone, Deserialize)]
#[serde(tag = "type", rename_all = "snake_case")]
pub enum ClientEvent {
    /// Send user input to the dialogue
    Input {
        content: String,
        #[serde(default)]
        attachments: Vec<String>,
    },
    /// Cancel the current operation
    Cancel,
    /// Ping for keepalive
    Ping,
}

/// Events sent from server to client
#[derive(Debug, Clone, Serialize)]
#[serde(tag = "type", rename_all = "snake_case")]
pub enum ServerEvent {
    /// Connection established
    Connected {
        session_id: String,
        user_id: String,
    },
    /// Streaming content chunk from persona
    Chunk {
        author: String,
        author_id: String,
        content: String,
        #[serde(skip_serializing_if = "Option::is_none")]
        message_id: Option<String>,
    },
    /// Message completed
    MessageComplete {
        author: String,
        author_id: String,
        message_id: String,
        full_content: String,
    },
    /// Dialogue turn completed (all personas responded)
    TurnComplete {
        turn_id: String,
    },
    /// Error occurred
    Error {
        code: String,
        message: String,
    },
    /// Pong response to ping
    Pong,
    /// Session state update
    StateUpdate {
        participants: Vec<String>,
        message_count: usize,
    },
}

impl ServerEvent {
    /// Create a connected event
    pub fn connected(session_id: impl Into<String>, user_id: impl Into<String>) -> Self {
        Self::Connected {
            session_id: session_id.into(),
            user_id: user_id.into(),
        }
    }

    /// Create a chunk event
    pub fn chunk(
        author: impl Into<String>,
        author_id: impl Into<String>,
        content: impl Into<String>,
    ) -> Self {
        Self::Chunk {
            author: author.into(),
            author_id: author_id.into(),
            content: content.into(),
            message_id: None,
        }
    }

    /// Create a message complete event
    pub fn message_complete(
        author: impl Into<String>,
        author_id: impl Into<String>,
        message_id: impl Into<String>,
        full_content: impl Into<String>,
    ) -> Self {
        Self::MessageComplete {
            author: author.into(),
            author_id: author_id.into(),
            message_id: message_id.into(),
            full_content: full_content.into(),
        }
    }

    /// Create an error event
    pub fn error(code: impl Into<String>, message: impl Into<String>) -> Self {
        Self::Error {
            code: code.into(),
            message: message.into(),
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_client_event_deserialization() {
        let json = r#"{"type": "input", "content": "Hello", "attachments": []}"#;
        let event: ClientEvent = serde_json::from_str(json).unwrap();
        match event {
            ClientEvent::Input { content, .. } => assert_eq!(content, "Hello"),
            _ => panic!("Wrong event type"),
        }
    }

    #[test]
    fn test_server_event_serialization() {
        let event = ServerEvent::chunk("Mai", "mai-001", "Hello there!");
        let json = serde_json::to_string(&event).unwrap();
        assert!(json.contains("\"type\":\"chunk\""));
        assert!(json.contains("\"author\":\"Mai\""));
    }

    #[test]
    fn test_ping_pong() {
        let ping = r#"{"type": "ping"}"#;
        let event: ClientEvent = serde_json::from_str(ping).unwrap();
        assert!(matches!(event, ClientEvent::Ping));

        let pong = ServerEvent::Pong;
        let json = serde_json::to_string(&pong).unwrap();
        assert!(json.contains("\"type\":\"pong\""));
    }
}
