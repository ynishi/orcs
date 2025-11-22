/**
 * Searchable Trait Implementation Helpers
 */

import { Searchable, SearchMetadata } from '../types';

/**
 * Create a searchable implementation for an entity
 */
export function createSearchable(
  getContent: () => string,
  getMetadata: () => SearchMetadata
): Searchable {
  return {
    getSearchContent: getContent,
    getSearchMetadata: getMetadata,
  };
}

/**
 * Extract keywords from content
 */
export function extractKeywords(content: string, limit: number = 10): string[] {
  // Simple keyword extraction (can be enhanced with NLP)
  const words = content
    .toLowerCase()
    .replace(/[^\w\s]/g, '')
    .split(/\s+/)
    .filter((word) => word.length > 3);

  // Get unique words
  const uniqueWords = Array.from(new Set(words));

  // Return top N words
  return uniqueWords.slice(0, limit);
}
