/**
 * Message categorization utilities
 *
 * Maps MessageType to ColorCategory for Index Seals display
 */

import { ColorCategory } from '@ambient-ui';
import { MessageType } from '../types/message';

/**
 * Get default ColorCategory for a given MessageType
 */
export function getDefaultCategoryForMessageType(type: MessageType): ColorCategory {
  switch (type) {
    case 'error':
      return ColorCategory.Error;

    case 'task':
    case 'command':
      return ColorCategory.Completed;

    case 'thinking':
      return ColorCategory.WIP;

    case 'system':
    case 'shell_output':
      return ColorCategory.System;

    case 'user':
    case 'ai':
    default:
      return ColorCategory.Summary;
  }
}

/**
 * Auto-categorize message based on content keywords
 * Falls back to MessageType-based categorization
 */
export function autoCategorizeMessage(text: string, type: MessageType): ColorCategory {
  const lowerContent = text.toLowerCase();

  // Error indicators (highest priority)
  if (
    lowerContent.includes('error') ||
    lowerContent.includes('failed') ||
    lowerContent.includes('exception') ||
    lowerContent.includes('エラー') ||
    lowerContent.includes('失敗')
  ) {
    return ColorCategory.Error;
  }

  // Completion indicators
  if (
    lowerContent.includes('completed') ||
    lowerContent.includes('success') ||
    lowerContent.includes('done') ||
    lowerContent.includes('完了') ||
    lowerContent.includes('成功')
  ) {
    return ColorCategory.Completed;
  }

  // WIP indicators
  if (
    lowerContent.includes('draft') ||
    lowerContent.includes('wip') ||
    lowerContent.includes('in progress') ||
    lowerContent.includes('作業中') ||
    lowerContent.includes('進行中')
  ) {
    return ColorCategory.WIP;
  }

  // Default to MessageType-based categorization
  return getDefaultCategoryForMessageType(type);
}
