//! Butler Task Management

use crate::types::*;
use uuid::Uuid;

/// Butler task executor trait
#[async_trait::async_trait]
pub trait TaskExecutor: Send + Sync {
    async fn execute(&self, request: &ButlerTaskRequest) -> anyhow::Result<serde_json::Value>;
}

/// Butler task with metadata
#[derive(Debug)]
pub struct ButlerTask {
    pub id: Uuid,
    pub request: ButlerTaskRequest,
    pub status: ButlerTaskStatus,
    pub progress: u8,
    pub started_at: Option<chrono::DateTime<chrono::Utc>>,
    pub completed_at: Option<chrono::DateTime<chrono::Utc>>,
}

impl ButlerTask {
    pub fn new(request: ButlerTaskRequest) -> Self {
        Self {
            id: Uuid::new_v4(),
            request,
            status: ButlerTaskStatus::Pending,
            progress: 0,
            started_at: None,
            completed_at: None,
        }
    }

    pub fn start(&mut self) {
        self.status = ButlerTaskStatus::Running;
        self.started_at = Some(chrono::Utc::now());
    }

    pub fn complete(&mut self) {
        self.status = ButlerTaskStatus::Completed;
        self.progress = 100;
        self.completed_at = Some(chrono::Utc::now());
    }

    pub fn fail(&mut self) {
        self.status = ButlerTaskStatus::Failed;
        self.completed_at = Some(chrono::Utc::now());
    }

    pub fn update_progress(&mut self, progress: u8, message: Option<String>) {
        self.progress = progress.min(100);
        // In a real implementation, emit progress event here
        if let Some(msg) = message {
            tracing::debug!("Task {} progress: {}% - {}", self.id, progress, msg);
        }
    }
}
