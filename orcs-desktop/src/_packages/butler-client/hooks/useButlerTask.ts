/**
 * useButlerTask Hook
 *
 * React hook for executing and monitoring Butler tasks.
 */

import { useState, useCallback } from 'react';
import { getButlerService } from '../ButlerService';
import {
  ButlerTaskRequest,
  ButlerTaskResponse,
  ButlerTaskProgress,
  ButlerTaskStatus,
} from '../types';

export function useButlerTask() {
  const [isLoading, setIsLoading] = useState(false);
  const [progress, setProgress] = useState<ButlerTaskProgress | null>(null);
  const [response, setResponse] = useState<ButlerTaskResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  const service = getButlerService();

  const executeTask = useCallback(
    async (request: ButlerTaskRequest) => {
      setIsLoading(true);
      setError(null);
      setProgress(null);
      setResponse(null);

      try {
        const result = await service.executeTask(request);
        setResponse(result);

        if (result.status === ButlerTaskStatus.Failed) {
          setError(result.error || 'Task failed');
        }

        return result;
      } catch (err) {
        const errorMessage = err instanceof Error ? err.message : String(err);
        setError(errorMessage);
        throw err;
      } finally {
        setIsLoading(false);
      }
    },
    [service]
  );

  const subscribeToProgress = useCallback(
    (taskId: string) => {
      const unsubscribe = service.onProgress(taskId, (progressUpdate) => {
        setProgress(progressUpdate);
      });
      return unsubscribe;
    },
    [service]
  );

  return {
    executeTask,
    subscribeToProgress,
    isLoading,
    progress,
    response,
    error,
  };
}
