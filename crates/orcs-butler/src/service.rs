//! Butler Service Implementation

use crate::task::*;
use crate::types::*;
use std::collections::HashMap;
use std::sync::Arc;
use tokio::sync::RwLock;
use uuid::Uuid;

/// Butler service for managing async tasks
pub struct ButlerService {
    tasks: Arc<RwLock<HashMap<Uuid, ButlerTask>>>,
    executor: Arc<dyn TaskExecutor>,
}

impl ButlerService {
    pub fn new(executor: Arc<dyn TaskExecutor>) -> Self {
        Self {
            tasks: Arc::new(RwLock::new(HashMap::new())),
            executor,
        }
    }

    /// Execute a Butler task asynchronously
    pub async fn execute_task(
        &self,
        request: ButlerTaskRequest,
    ) -> anyhow::Result<ButlerTaskResponse> {
        let mut task = ButlerTask::new(request.clone());
        let task_id = task.id;

        // Store task
        {
            let mut tasks = self.tasks.write().await;
            tasks.insert(task_id, task);
        }

        // Start execution
        {
            let mut tasks = self.tasks.write().await;
            if let Some(task) = tasks.get_mut(&task_id) {
                task.start();
            }
        }

        // Execute in background
        let executor = self.executor.clone();
        let tasks_ref = self.tasks.clone();

        tokio::spawn(async move {
            match executor.execute(&request).await {
                Ok(result) => {
                    let mut tasks = tasks_ref.write().await;
                    if let Some(task) = tasks.get_mut(&task_id) {
                        task.complete();
                    }
                    ButlerTaskResponse::success(task_id.to_string(), result)
                }
                Err(e) => {
                    let mut tasks = tasks_ref.write().await;
                    if let Some(task) = tasks.get_mut(&task_id) {
                        task.fail();
                    }
                    ButlerTaskResponse::error(task_id.to_string(), e.to_string())
                }
            }
        });

        // Return immediate response with task ID
        Ok(ButlerTaskResponse {
            task_id: task_id.to_string(),
            status: ButlerTaskStatus::Running,
            result: None,
            error: None,
            metadata: None,
        })
    }

    /// Get task status
    pub async fn get_task_status(&self, task_id: Uuid) -> Option<ButlerTaskProgress> {
        let tasks = self.tasks.read().await;
        tasks.get(&task_id).map(|task| ButlerTaskProgress {
            task_id: task.id.to_string(),
            status: task.status.clone(),
            progress: task.progress,
            message: None,
            started_at: task.started_at,
            completed_at: task.completed_at,
        })
    }

    /// Cancel a running task
    pub async fn cancel_task(&self, task_id: Uuid) -> bool {
        let mut tasks = self.tasks.write().await;
        if let Some(task) = tasks.get_mut(&task_id) {
            if task.status == ButlerTaskStatus::Running
                || task.status == ButlerTaskStatus::Pending
            {
                task.status = ButlerTaskStatus::Cancelled;
                task.completed_at = Some(chrono::Utc::now());
                return true;
            }
        }
        false
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    struct MockExecutor;

    #[async_trait::async_trait]
    impl TaskExecutor for MockExecutor {
        async fn execute(
            &self,
            _request: &ButlerTaskRequest,
        ) -> anyhow::Result<serde_json::Value> {
            Ok(serde_json::json!({"result": "success"}))
        }
    }

    #[tokio::test]
    async fn test_execute_task() {
        let executor = Arc::new(MockExecutor);
        let service = ButlerService::new(executor);

        let request = ButlerTaskRequest {
            task_type: ButlerTaskType::GenerateReport,
            payload: serde_json::json!({}),
            priority: None,
        };

        let response = service.execute_task(request).await.unwrap();
        assert_eq!(response.status, ButlerTaskStatus::Running);
    }
}
