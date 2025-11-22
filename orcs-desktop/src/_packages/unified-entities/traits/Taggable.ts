/**
 * Taggable Trait Implementation Helpers
 */

import { ColorCategory } from '@ambient-ui';
import { Taggable } from '../types';

/**
 * Create a taggable implementation for an entity
 */
export function createTaggable(
  tags: string[],
  colorCategory: ColorCategory,
  onTagsChange: (tags: string[]) => void,
  onCategoryChange: (category: ColorCategory) => void
): Taggable {
  return {
    getTags: () => tags,
    addTag: (tag: string) => {
      if (!tags.includes(tag)) {
        onTagsChange([...tags, tag]);
      }
    },
    removeTag: (tag: string) => {
      onTagsChange(tags.filter((t) => t !== tag));
    },
    getColorCategory: () => colorCategory,
    setColorCategory: (category: ColorCategory) => {
      onCategoryChange(category);
    },
  };
}

/**
 * Automatically categorize content based on keywords
 */
export function autoCategorize(content: string): ColorCategory {
  const lowerContent = content.toLowerCase();

  // Error indicators
  if (
    lowerContent.includes('error') ||
    lowerContent.includes('failed') ||
    lowerContent.includes('exception')
  ) {
    return ColorCategory.Error;
  }

  // Completion indicators
  if (
    lowerContent.includes('completed') ||
    lowerContent.includes('success') ||
    lowerContent.includes('done')
  ) {
    return ColorCategory.Completed;
  }

  // WIP indicators
  if (
    lowerContent.includes('draft') ||
    lowerContent.includes('wip') ||
    lowerContent.includes('in progress')
  ) {
    return ColorCategory.WIP;
  }

  // Summary indicators
  if (
    lowerContent.includes('summary') ||
    lowerContent.includes('documentation') ||
    lowerContent.includes('note')
  ) {
    return ColorCategory.Summary;
  }

  // Default to summary
  return ColorCategory.Summary;
}
