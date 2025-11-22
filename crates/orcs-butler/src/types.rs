//! Butler Type Definitions

use serde::{Deserialize, Serialize};
use uuid::Uuid;

/// Butler task types
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "snake_case")]
pub enum ButlerTaskType {
    GenerateReport,
    AnalyzeFiles,
    MonitorStatus,
    RunTests,
    Custom,
}

/// Butler task request
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ButlerTaskRequest {
    #[serde(rename = "type")]
    pub task_type: ButlerTaskType,
    pub payload: serde_json::Value,
    #[serde(default)]
    pub priority: Option<u8>,
}

/// Butler task status
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "lowercase")]
pub enum ButlerTaskStatus {
    Pending,
    Running,
    Completed,
    Failed,
    Cancelled,
}

/// Butler task progress
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ButlerTaskProgress {
    pub task_id: String,
    pub status: ButlerTaskStatus,
    pub progress: u8, // 0-100
    pub message: Option<String>,
    pub started_at: Option<chrono::DateTime<chrono::Utc>>,
    pub completed_at: Option<chrono::DateTime<chrono::Utc>>,
}

/// Butler task response
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ButlerTaskResponse {
    pub task_id: String,
    pub status: ButlerTaskStatus,
    pub result: Option<serde_json::Value>,
    pub error: Option<String>,
    pub metadata: Option<serde_json::Value>,
}

impl ButlerTaskResponse {
    pub fn success(task_id: String, result: serde_json::Value) -> Self {
        Self {
            task_id,
            status: ButlerTaskStatus::Completed,
            result: Some(result),
            error: None,
            metadata: None,
        }
    }

    pub fn error(task_id: String, error: String) -> Self {
        Self {
            task_id,
            status: ButlerTaskStatus::Failed,
            result: None,
            error: Some(error),
            metadata: None,
        }
    }
}

/// Butler report structure
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ButlerReport {
    pub id: Uuid,
    pub task_type: ButlerTaskType,
    pub summary: String,
    pub details: serde_json::Value,
    pub created_at: chrono::DateTime<chrono::Utc>,
    pub actionable: bool,
}
