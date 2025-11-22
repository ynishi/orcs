/**
 * Butler Service
 *
 * Client service for interacting with Butler Agent backend.
 */

import { invoke } from '@tauri-apps/api/core';
import { listen, UnlistenFn } from '@tauri-apps/api/event';
import {
  ButlerTaskRequest,
  ButlerTaskResponse,
  ButlerTaskProgress,
  ButlerTaskStatus,
} from './types';

export class ButlerService {
  private progressListeners: Map<string, (progress: ButlerTaskProgress) => void> = new Map();
  private unlistenFn?: UnlistenFn;

  constructor() {
    this.setupProgressListener();
  }

  /**
   * Execute a Butler task
   */
  async executeTask(request: ButlerTaskRequest): Promise<ButlerTaskResponse> {
    try {
      const response = await invoke<ButlerTaskResponse>('execute_butler_task', {
        task: request,
      });
      return response;
    } catch (error) {
      return {
        taskId: 'error',
        status: ButlerTaskStatus.Failed,
        error: String(error),
      };
    }
  }

  /**
   * Cancel a running task
   */
  async cancelTask(taskId: string): Promise<boolean> {
    try {
      await invoke('cancel_butler_task', { taskId });
      return true;
    } catch (error) {
      console.error('Failed to cancel task:', error);
      return false;
    }
  }

  /**
   * Get task status
   */
  async getTaskStatus(taskId: string): Promise<ButlerTaskProgress | null> {
    try {
      const progress = await invoke<ButlerTaskProgress>('get_butler_task_status', {
        taskId,
      });
      return progress;
    } catch (error) {
      console.error('Failed to get task status:', error);
      return null;
    }
  }

  /**
   * Setup progress event listener
   */
  private async setupProgressListener() {
    this.unlistenFn = await listen<ButlerTaskProgress>(
      'butler-task-progress',
      (event) => {
        const progress = event.payload;
        const listener = this.progressListeners.get(progress.taskId);
        if (listener) {
          listener(progress);
        }
      }
    );
  }

  /**
   * Subscribe to task progress
   */
  onProgress(taskId: string, callback: (progress: ButlerTaskProgress) => void) {
    this.progressListeners.set(taskId, callback);
    return () => this.progressListeners.delete(taskId);
  }

  /**
   * Cleanup listeners
   */
  destroy() {
    if (this.unlistenFn) {
      this.unlistenFn();
    }
    this.progressListeners.clear();
  }
}

// Singleton instance
let butlerServiceInstance: ButlerService | null = null;

export function getButlerService(): ButlerService {
  if (!butlerServiceInstance) {
    butlerServiceInstance = new ButlerService();
  }
  return butlerServiceInstance;
}
