/**
 * Butler Client Type Definitions
 *
 * Types for interacting with the Butler Agent (async task executor).
 */

/**
 * Butler task types
 */
export enum ButlerTaskType {
  GenerateReport = 'generate_report',
  AnalyzeFiles = 'analyze_files',
  MonitorStatus = 'monitor_status',
  RunTests = 'run_tests',
  Custom = 'custom',
}

/**
 * Butler task request
 */
export interface ButlerTaskRequest {
  type: ButlerTaskType;
  payload: Record<string, unknown>;
  priority?: number;
}

/**
 * Butler task status
 */
export enum ButlerTaskStatus {
  Pending = 'pending',
  Running = 'running',
  Completed = 'completed',
  Failed = 'failed',
  Cancelled = 'cancelled',
}

/**
 * Butler task progress
 */
export interface ButlerTaskProgress {
  taskId: string;
  status: ButlerTaskStatus;
  progress: number; // 0-100
  message?: string;
  startedAt?: Date;
  completedAt?: Date;
}

/**
 * Butler task response
 */
export interface ButlerTaskResponse {
  taskId: string;
  status: ButlerTaskStatus;
  result?: unknown;
  error?: string;
  metadata?: {
    duration?: number;
    [key: string]: unknown;
  };
}

/**
 * Butler report structure
 */
export interface ButlerReport {
  id: string;
  taskType: ButlerTaskType;
  summary: string;
  details: unknown;
  createdAt: Date;
  actionable?: boolean;
}
