# @butler-client

Butler Client SDK for ORCS Symbiotic Stream UI.

Client library for interacting with the Butler Agent - an asynchronous task executor that handles background processing without blocking the main workflow.

## Features

- **Async Task Execution**: Execute long-running tasks in the background
- **Progress Monitoring**: Real-time progress updates via events
- **Actionable UI**: Pre-built components for displaying results
- **Type-safe API**: Full TypeScript support
- **React Hooks**: Easy integration with React components

## Usage

### Executing Tasks

```tsx
import { useButlerTask, ButlerTaskType } from '@butler-client';

function MyComponent() {
  const { executeTask, isLoading, response, error } = useButlerTask();

  const handleGenerateReport = async () => {
    const result = await executeTask({
      type: ButlerTaskType.GenerateReport,
      payload: {
        sessionId: 'abc-123',
        format: 'markdown',
      },
    });
    console.log(result);
  };

  return (
    <button onClick={handleGenerateReport} disabled={isLoading}>
      {isLoading ? 'Generating...' : 'Generate Report'}
    </button>
  );
}
```

### Monitoring Progress

```tsx
import { useButlerTask } from '@butler-client';

function TaskWithProgress() {
  const { executeTask, subscribeToProgress, progress } = useButlerTask();

  useEffect(() => {
    const unsubscribe = subscribeToProgress('task-id-123');
    return unsubscribe;
  }, []);

  return (
    <div>
      <p>Progress: {progress?.progress ?? 0}%</p>
      <p>Status: {progress?.status}</p>
    </div>
  );
}
```

### Displaying Reports

```tsx
import { ButlerReportCard } from '@butler-client';

<ButlerReportCard
  report={{
    id: '1',
    taskType: ButlerTaskType.GenerateReport,
    summary: 'Analysis complete',
    details: { findings: [...] },
    createdAt: new Date(),
    actionable: true,
  }}
  onApply={() => console.log('Apply')}
  onCopy={() => console.log('Copy')}
  onRetry={() => console.log('Retry')}
  onSaveTemplate={() => console.log('Save')}
/>
```

### Direct Service Usage

```tsx
import { getButlerService } from '@butler-client';

const service = getButlerService();

// Execute task
const response = await service.executeTask({
  type: ButlerTaskType.RunTests,
  payload: { suite: 'integration' },
});

// Subscribe to progress
const unsubscribe = service.onProgress('task-id', (progress) => {
  console.log(`Progress: ${progress.progress}%`);
});

// Cancel task
await service.cancelTask('task-id');

// Cleanup
service.destroy();
```

## Task Types

- **GenerateReport**: Generate analysis reports
- **AnalyzeFiles**: Analyze file contents
- **MonitorStatus**: Monitor system status
- **RunTests**: Execute test suites
- **Custom**: Custom task types

## Task Status

- **Pending**: Queued for execution
- **Running**: Currently executing
- **Completed**: Successfully completed
- **Failed**: Execution failed
- **Cancelled**: Cancelled by user

## Backend Integration

This client requires corresponding Tauri commands:

```rust
#[tauri::command]
async fn execute_butler_task(task: ButlerTaskRequest) -> Result<ButlerTaskResponse> {
    // Implementation
}

#[tauri::command]
async fn cancel_butler_task(task_id: String) -> Result<()> {
    // Implementation
}

#[tauri::command]
async fn get_butler_task_status(task_id: String) -> Result<ButlerTaskProgress> {
    // Implementation
}
```

And event emission for progress:

```rust
app.emit("butler-task-progress", progress)?;
```

## Dependencies

- `@tauri-apps/api`: ^2
- `@ambient-ui`: For color categories
- `react`: ^19.1.0

## Development Rules

- All exports MUST go through `index.ts` (Public API)
- Butler tasks should be non-blocking and report progress
- Error handling must be robust - never crash the UI
- Progress updates should be throttled to avoid overwhelming the UI
