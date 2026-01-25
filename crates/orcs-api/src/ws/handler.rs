//! WebSocket Handler for Dialogue Streaming
//!
//! Handles real-time bidirectional communication for dialogue sessions.

use axum::{
    extract::{
        ws::{Message, WebSocket, WebSocketUpgrade},
        Path, State,
    },
    response::IntoResponse,
};
use futures::{SinkExt, StreamExt};

use crate::auth::AuthUser;
use crate::AppState;

use super::bus::EventBus;
use super::events::{ClientEvent, ServerEvent};

/// WebSocket upgrade handler for dialogue
pub async fn ws_dialogue_handler(
    ws: WebSocketUpgrade,
    State(state): State<AppState>,
    Path(session_id): Path<String>,
    user: AuthUser,
) -> impl IntoResponse {
    tracing::info!(
        "WebSocket upgrade requested for session: {}, user: {}",
        session_id,
        user.id
    );

    ws.on_upgrade(move |socket| handle_socket(socket, state, session_id, user))
}

/// Handle an established WebSocket connection
async fn handle_socket(socket: WebSocket, state: AppState, session_id: String, user: AuthUser) {
    let (mut sender, mut receiver) = socket.split();

    // Subscribe to session events
    let mut event_rx = state.event_bus.subscribe(&session_id).await;

    // Send connected event
    let connected = ServerEvent::connected(&session_id, &user.id);
    if let Ok(json) = serde_json::to_string(&connected) {
        if sender.send(Message::Text(json.into())).await.is_err() {
            tracing::warn!("Failed to send connected event");
            return;
        }
    }

    tracing::info!(
        "WebSocket connected: session={}, user={}",
        session_id,
        user.id
    );

    // Spawn task to forward server events to client
    let mut send_task = tokio::spawn(async move {
        while let Ok(event) = event_rx.recv().await {
            match serde_json::to_string(&event) {
                Ok(json) => {
                    if sender.send(Message::Text(json.into())).await.is_err() {
                        break;
                    }
                }
                Err(e) => {
                    tracing::error!("Failed to serialize event: {}", e);
                }
            }
        }
    });

    // Handle incoming client messages
    let event_bus = state.event_bus.clone();
    let session_id_for_recv = session_id.clone();
    let user_id = user.id.clone();

    let mut recv_task = tokio::spawn(async move {
        while let Some(Ok(msg)) = receiver.next().await {
            match msg {
                Message::Text(text) => {
                    match serde_json::from_str::<ClientEvent>(&text) {
                        Ok(event) => {
                            handle_client_event(
                                event,
                                &session_id_for_recv,
                                &user_id,
                                &event_bus,
                            )
                            .await;
                        }
                        Err(e) => {
                            tracing::warn!("Invalid client event: {}", e);
                            let error = ServerEvent::error("invalid_event", e.to_string());
                            let _ = event_bus.publish(&session_id_for_recv, error).await;
                        }
                    }
                }
                Message::Close(_) => {
                    tracing::info!("Client closed connection");
                    break;
                }
                Message::Ping(data) => {
                    // Axum handles pong automatically
                    tracing::trace!("Received ping: {:?}", data);
                }
                _ => {}
            }
        }
    });

    // Wait for either task to complete
    tokio::select! {
        _ = &mut send_task => {
            recv_task.abort();
        }
        _ = &mut recv_task => {
            send_task.abort();
        }
    }

    tracing::info!(
        "WebSocket disconnected: session={}, user={}",
        session_id,
        user.id
    );
}

/// Handle a client event
async fn handle_client_event(
    event: ClientEvent,
    session_id: &str,
    user_id: &str,
    event_bus: &EventBus,
) {
    match event {
        ClientEvent::Input { content, attachments } => {
            tracing::info!(
                "Received input: session={}, user={}, content_len={}, attachments={}",
                session_id,
                user_id,
                content.len(),
                attachments.len()
            );

            // TODO: Integrate with InteractionManager
            // For now, echo back a mock response

            // Simulate streaming response
            let mock_response = format!("I received your message: \"{}\"", content);
            let chunks: Vec<&str> = mock_response.split_whitespace().collect();

            for (i, chunk) in chunks.iter().enumerate() {
                let event = ServerEvent::Chunk {
                    author: "Mai".to_string(),
                    author_id: "mai-001".to_string(),
                    content: if i == 0 {
                        chunk.to_string()
                    } else {
                        format!(" {}", chunk)
                    },
                    message_id: Some(format!("msg-{}", uuid::Uuid::new_v4())),
                };
                event_bus.publish(session_id, event).await;

                // Small delay to simulate streaming
                tokio::time::sleep(tokio::time::Duration::from_millis(50)).await;
            }

            // Send message complete
            let complete = ServerEvent::message_complete(
                "Mai",
                "mai-001",
                format!("msg-{}", uuid::Uuid::new_v4()),
                mock_response,
            );
            event_bus.publish(session_id, complete).await;

            // Send turn complete
            let turn_complete = ServerEvent::TurnComplete {
                turn_id: uuid::Uuid::new_v4().to_string(),
            };
            event_bus.publish(session_id, turn_complete).await;
        }

        ClientEvent::Cancel => {
            tracing::info!("Cancel requested: session={}", session_id);
            // TODO: Implement cancellation
            let error = ServerEvent::error("not_implemented", "Cancel not yet implemented");
            event_bus.publish(session_id, error).await;
        }

        ClientEvent::Ping => {
            event_bus.publish(session_id, ServerEvent::Pong).await;
        }
    }
}
