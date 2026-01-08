//! Session domain module.
//!
//! This module contains all session-related domain models, repository interfaces,
//! and management logic.
//!
//! # Module Structure
//!
//! - `model`: Core session domain model (`Session`)
//! - `message`: Conversation message types (`MessageRole`, `ConversationMessage`)
//! - `app_mode`: Session state types (`AppMode`, `Plan`)
//! - `user_input`: User input types (`UserInput`)
//! - `repository`: Repository trait for session persistence
//!
//! # Usage
//!
//! ```ignore
//! use orcs_core::session::{Session, SessionRepository, SessionManager};
//! use orcs_core::session::{MessageRole, ConversationMessage};
//! use orcs_core::session::{AppMode, Plan, UserInput};
//! ```

mod app_mode;
mod event;
mod interaction_manager_trait;
mod message;
mod model;
mod repository;
mod start_setting;
mod start_setting_repository;
mod user_input;

// Re-export public API
pub use app_mode::{AppMode, ConversationMode, Plan};
pub use event::{ModeratorAction, SessionEvent};
pub use interaction_manager_trait::InteractionManagerTrait;
pub use message::{
    ConversationMessage, ErrorSeverity, MessageMetadata, MessageRole, SystemEventType,
};
pub use model::{
    AutoChatConfig, ContextMode, PLACEHOLDER_WORKSPACE_ID, SandboxState, Session, StopCondition,
};
pub use repository::SessionRepository;
pub use start_setting::{
    get_default_settings, SessionExecutionMode, SettingSource, StartSessionSetting,
    SupportAgentBackend, SupportAgentConfig, SupportAgentType,
};
pub use start_setting_repository::StartSessionSettingRepository;
pub use user_input::UserInput;
