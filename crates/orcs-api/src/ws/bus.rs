//! Event Bus for Session Events
//!
//! Manages pub/sub for real-time events per session.

use std::collections::HashMap;
use std::sync::Arc;
use tokio::sync::{broadcast, RwLock};

use super::events::ServerEvent;

/// Capacity for each session's event channel
const CHANNEL_CAPACITY: usize = 100;

/// Event bus for managing session event channels
#[derive(Debug, Clone)]
pub struct EventBus {
    /// Map of session_id -> broadcast sender
    channels: Arc<RwLock<HashMap<String, broadcast::Sender<ServerEvent>>>>,
}

impl Default for EventBus {
    fn default() -> Self {
        Self::new()
    }
}

impl EventBus {
    /// Create a new event bus
    pub fn new() -> Self {
        Self {
            channels: Arc::new(RwLock::new(HashMap::new())),
        }
    }

    /// Subscribe to events for a session
    ///
    /// Creates the channel if it doesn't exist.
    pub async fn subscribe(&self, session_id: &str) -> broadcast::Receiver<ServerEvent> {
        let mut channels = self.channels.write().await;

        if let Some(sender) = channels.get(session_id) {
            sender.subscribe()
        } else {
            let (sender, receiver) = broadcast::channel(CHANNEL_CAPACITY);
            channels.insert(session_id.to_string(), sender);
            receiver
        }
    }

    /// Publish an event to a session
    ///
    /// Returns the number of receivers that received the event.
    /// Returns 0 if no subscribers exist.
    pub async fn publish(&self, session_id: &str, event: ServerEvent) -> usize {
        let channels = self.channels.read().await;

        if let Some(sender) = channels.get(session_id) {
            sender.send(event).unwrap_or(0)
        } else {
            0
        }
    }

    /// Remove a session's channel (cleanup)
    pub async fn remove_session(&self, session_id: &str) {
        let mut channels = self.channels.write().await;
        channels.remove(session_id);
    }

    /// Get the number of active sessions
    pub async fn session_count(&self) -> usize {
        let channels = self.channels.read().await;
        channels.len()
    }

    /// Check if a session has any subscribers
    pub async fn has_subscribers(&self, session_id: &str) -> bool {
        let channels = self.channels.read().await;
        if let Some(sender) = channels.get(session_id) {
            sender.receiver_count() > 0
        } else {
            false
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[tokio::test]
    async fn test_subscribe_and_publish() {
        let bus = EventBus::new();
        let session_id = "test-session";

        // Subscribe
        let mut rx = bus.subscribe(session_id).await;

        // Publish
        let event = ServerEvent::Pong;
        let count = bus.publish(session_id, event).await;
        assert_eq!(count, 1);

        // Receive
        let received = rx.recv().await.unwrap();
        assert!(matches!(received, ServerEvent::Pong));
    }

    #[tokio::test]
    async fn test_multiple_subscribers() {
        let bus = EventBus::new();
        let session_id = "test-session";

        let mut rx1 = bus.subscribe(session_id).await;
        let mut rx2 = bus.subscribe(session_id).await;

        let event = ServerEvent::Pong;
        let count = bus.publish(session_id, event).await;
        assert_eq!(count, 2);

        assert!(matches!(rx1.recv().await.unwrap(), ServerEvent::Pong));
        assert!(matches!(rx2.recv().await.unwrap(), ServerEvent::Pong));
    }

    #[tokio::test]
    async fn test_no_subscribers() {
        let bus = EventBus::new();
        let event = ServerEvent::Pong;
        let count = bus.publish("nonexistent", event).await;
        assert_eq!(count, 0);
    }

    #[tokio::test]
    async fn test_session_cleanup() {
        let bus = EventBus::new();
        let session_id = "test-session";

        let _rx = bus.subscribe(session_id).await;
        assert_eq!(bus.session_count().await, 1);

        bus.remove_session(session_id).await;
        assert_eq!(bus.session_count().await, 0);
    }
}
